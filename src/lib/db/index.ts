import "server-only";
import path from "node:path";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type DB = PostgresJsDatabase<typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/**
 * Connexion à la base :
 * - DATABASE_URL défini → Postgres (DigitalOcean en production) ;
 * - sinon → PGlite, un Postgres embarqué (dossier .data/pglite) pour le développement.
 * Les migrations sont appliquées au premier accès ; en mode démo, une base vide reçoit les données d'exemple.
 */
async function connect(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  let db: DB;
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const postgres = (await import("postgres")).default;
    const ssl = /sslmode=(require|verify)/.test(url) || process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined;
    const client = postgres(url, { max: Number(process.env.DATABASE_POOL_SIZE ?? 5), ssl });
    db = drizzle(client, { schema });
    if (process.env.DATABASE_AUTO_MIGRATE !== "false") await migrate(db, { migrationsFolder: MIGRATIONS });
  } else {
    if (process.env.NODE_ENV === "production") {
      console.warn("[db] DATABASE_URL absent : base embarquée sur le disque local, EFFACÉE à chaque déploiement. Reliez une base Postgres.");
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
    if (dir !== "memory") (await import("node:fs")).mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir === "memory" ? undefined : dir);
    const lite = drizzle(client, { schema });
    await migrate(lite, { migrationsFolder: MIGRATIONS });
    db = lite as unknown as DB;
  }

  const { DEMO_MODE } = await import("../config");
  if (DEMO_MODE) {
    const { seedDemoIfEmpty } = await import("./seed");
    await seedDemoIfEmpty(db);
  }
  return db;
}

const g = globalThis as unknown as { __adsmoveDb?: Promise<DB> };

export function getDb(): Promise<DB> {
  if (!g.__adsmoveDb) {
    g.__adsmoveDb = connect().catch((err) => {
      g.__adsmoveDb = undefined;
      throw err;
    });
  }
  return g.__adsmoveDb;
}

export { schema };
