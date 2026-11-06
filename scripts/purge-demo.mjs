/**
 * Supprime les données de démonstration et garde les vraies (comptes créés via Auth0).
 *   1. Mettre NEXT_PUBLIC_DEMO_MODE=false sur DigitalOcean (sinon une base vide est re-remplie).
 *   2. npm run db:purge-demo -- --confirm     (avec DATABASE_URL de production)
 *
 * Données de démo = comptes « demo|… », marques sans compte réel, prestataires sans compte,
 * prospects / floqueurs aux adresses « .example », propositions « demo-… »,
 * et tout ce qui leur est rattaché (véhicules, campagnes, contrats, positions, documents des propriétaires…).
 */
import fs from "node:fs";
import path from "node:path";

const confirm = process.argv.includes("--confirm");
const url = process.env.DATABASE_URL;

const SQL = {
  count: `
    select
      (select count(*) from vehicles v left join providers p on p.id = v.provider_id left join users u on u.id = p.user_id
        where p.id is null or p.user_id is null or u.auth_sub like 'demo|%')::int as vehicles,
      (select count(*) from campaigns c join brands b on b.id = c.brand_id left join users u on u.id = b.owner_user_id
        where b.owner_user_id is null or u.auth_sub like 'demo|%')::int as campaigns`,
  purge: [
    // Outil de vente : prospects, propositions et floqueurs d'exemple (adresses en .example, jeton « demo-… »)
    `delete from proposals where token like 'demo-%' or prospect_id in (select id from prospects where email like '%.example' or brand_id in (select b.id from brands b left join users u on u.id = b.owner_user_id where b.owner_user_id is null or u.auth_sub like 'demo|%'))`,
    `delete from prospects where email like '%.example' or brand_id in (select b.id from brands b left join users u on u.id = b.owner_user_id where b.owner_user_id is null or u.auth_sub like 'demo|%')`,
    `delete from wrappers where email like '%.example'`,
    // Documents des propriétaires de démo : fichiers en base (stockage « database ») puis lignes.
    // Avec Spaces, les objets docs/<prestataire>/… de démo sont à supprimer dans le bucket.
    `delete from stored_files where key in (select file_key from provider_documents where file_key is not null and (provider_id in (select p.id from providers p left join users u on u.id = p.user_id where p.user_id is null or u.auth_sub like 'demo|%') or vehicle_id in (select v.id from vehicles v left join providers p on p.id = v.provider_id left join users u on u.id = p.user_id where p.id is null or p.user_id is null or u.auth_sub like 'demo|%')))`,
    `delete from provider_documents where provider_id in (select p.id from providers p left join users u on u.id = p.user_id where p.user_id is null or u.auth_sub like 'demo|%') or vehicle_id in (select v.id from vehicles v left join providers p on p.id = v.provider_id left join users u on u.id = p.user_id where p.id is null or p.user_id is null or u.auth_sub like 'demo|%')`,
    `delete from campaigns where brand_id in (select b.id from brands b left join users u on u.id = b.owner_user_id where b.owner_user_id is null or u.auth_sub like 'demo|%')`,
    `delete from brands where id in (select b.id from brands b left join users u on u.id = b.owner_user_id where b.owner_user_id is null or u.auth_sub like 'demo|%')`,
    `delete from vehicles where id in (select v.id from vehicles v left join providers p on p.id = v.provider_id left join users u on u.id = p.user_id where p.id is null or p.user_id is null or u.auth_sub like 'demo|%')`,
    `delete from providers where id in (select p.id from providers p left join users u on u.id = p.user_id where p.user_id is null or u.auth_sub like 'demo|%')`,
    `delete from users where auth_sub like 'demo|%'`,
  ],
};

let query, close;
if (url) {
  const postgres = (await import("postgres")).default;
  const ssl = /sslmode=(require|verify)/.test(url) || process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined;
  const sql = postgres(url, { max: 1, ssl });
  query = async (q) => sql.unsafe(q);
  close = () => sql.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  if (!fs.existsSync(dir)) throw new Error(`Pas de base locale dans ${dir}`);
  const db = new PGlite(dir);
  query = async (q) => (await db.query(q)).rows;
  close = () => db.close();
}

const [before] = await query(SQL.count);
console.log(`Données de démonstration trouvées : ${before.vehicles} véhicules, ${before.campaigns} campagnes.`);
if (!confirm) {
  console.log("Rien n'a été supprimé. Relancez avec --confirm pour supprimer.");
} else {
  for (const q of SQL.purge) await query(q);
  const [after] = await query(SQL.count);
  console.log(`Supprimé. Restant (démo) : ${after.vehicles} véhicules, ${after.campaigns} campagnes.`);
}
await close();
