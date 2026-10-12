/**
 * Applique les migrations (dossier drizzle/) sur DATABASE_URL.
 * Utilisé par le job « migrate » DigitalOcean avant chaque déploiement : npm run db:migrate
 * Sans DATABASE_URL, migre la base locale PGlite (.data/pglite).
 */
import fs from "node:fs";
import path from "node:path";

const migrationsFolder = path.join(process.cwd(), "drizzle");
const url = process.env.DATABASE_URL;

if (url) {
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const postgres = (await import("postgres")).default;
  const ssl = /sslmode=(require|verify)/.test(url) || process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined;
  const client = postgres(url, { max: 1, ssl });
  await migrate(drizzle(client), { migrationsFolder });
  await client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  fs.mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  await migrate(drizzle(client), { migrationsFolder });
  await client.close();
}
console.log("Migrations appliquées.");
