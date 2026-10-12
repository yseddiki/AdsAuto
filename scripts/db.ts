/**
 * Outils base de données en ligne de commande.
 *   npm run db:migrate   → applique les migrations (DATABASE_URL, ou PGlite local)
 *   npm run db:seed      → charge les données de démonstration si la base est vide
 */
import path from "node:path";
import * as schema from "../src/lib/db/schema";
import { seedDemoIfEmpty } from "../src/lib/db/seed";

async function main() {
  const cmd = process.argv[2];
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const url = process.env.DATABASE_URL;
  let db: any;
  let close: () => Promise<void>;
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const postgres = (await import("postgres")).default;
    const ssl = /sslmode=(require|verify)/.test(url) || process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined;
    const client = postgres(url, { max: 1, ssl });
    db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    close = () => client.end();
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
    (await import("node:fs")).mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    close = () => client.close();
  }
  console.log("Migrations appliquées.");
  if (cmd === "seed") {
    await seedDemoIfEmpty(db);
    console.log("Données de démonstration prêtes.");
  }
  await close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
