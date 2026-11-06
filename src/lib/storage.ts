import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { SPACES_CONFIGURED } from "./config";

/**
 * Stockage des fichiers (contrats PDF, photos de véhicules, visuels, preuves de pose) :
 * - DigitalOcean Spaces (compatible S3) quand SPACES_* est renseigné ;
 * - sinon la base Postgres (DATABASE_URL) : le disque d'App Platform est effacé à chaque
 *   déploiement, la base non. Suffisant pour démarrer ; passer à Spaces quand le volume grandit ;
 * - sinon le disque local (.data/uploads), pour le développement.
 * Les fichiers sont privés : ils sont servis par l'application après contrôle d'accès.
 */

type Backend = "spaces" | "database" | "disk";
const FORCED = process.env.FILE_STORAGE; // « spaces », « database » ou « disk » pour forcer un stockage
export const STORAGE_BACKEND: Backend =
  FORCED === "spaces" || FORCED === "database" || FORCED === "disk" ? FORCED : SPACES_CONFIGURED ? "spaces" : process.env.DATABASE_URL ? "database" : "disk";

async function filesTable() {
  const { getDb, schema } = await import("./db");
  return { db: await getDb(), t: schema.storedFiles };
}

let client: S3Client | null = null;
function s3() {
  if (!client) {
    client = new S3Client({
      endpoint: process.env.SPACES_ENDPOINT,
      region: process.env.SPACES_REGION ?? "us-east-1",
      credentials: { accessKeyId: process.env.SPACES_KEY!, secretAccessKey: process.env.SPACES_SECRET! },
      forcePathStyle: false,
    });
  }
  return client;
}

const LOCAL_ROOT = path.join(process.cwd(), ".data", "uploads");

function localPath(key: string) {
  const p = path.normalize(path.join(LOCAL_ROOT, key));
  if (!p.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Chemin de fichier invalide");
  return p;
}

export function assertKey(key: string) {
  if (!/^[a-z0-9][a-z0-9/_.-]{0,200}$/i.test(key) || key.includes("..")) throw new Error("Clé de fichier invalide");
  return key;
}

export async function putFile(key: string, body: Uint8Array, contentType: string) {
  assertKey(key);
  if (STORAGE_BACKEND === "spaces") {
    await s3().send(new PutObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key, Body: body, ContentType: contentType, ACL: "private" }));
  } else if (STORAGE_BACKEND === "database") {
    const { db, t } = await filesTable();
    await db
      .insert(t)
      .values({ key, contentType, size: body.byteLength, data: body })
      .onConflictDoUpdate({ target: t.key, set: { contentType, size: body.byteLength, data: body } });
  } else {
    const p = localPath(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, body);
  }
  return key;
}

export async function getFile(key: string): Promise<Uint8Array | null> {
  assertKey(key);
  try {
    if (STORAGE_BACKEND === "spaces") {
      const res = await s3().send(new GetObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key }));
      return res.Body ? await res.Body.transformToByteArray() : null;
    }
    if (STORAGE_BACKEND === "database") {
      const { db, t } = await filesTable();
      const { eq } = await import("drizzle-orm");
      const [row] = await db.select({ data: t.data }).from(t).where(eq(t.key, key)).limit(1);
      return row ? new Uint8Array(row.data) : null;
    }
    return new Uint8Array(await fs.readFile(localPath(key)));
  } catch {
    return null;
  }
}

/**
 * Supprime définitivement un fichier (documents des propriétaires : RGPD, minimisation).
 * Un fichier déjà absent n'est pas une erreur ; toute autre erreur est remontée pour que l'appelant réessaie.
 */
export async function deleteFile(key: string) {
  assertKey(key);
  if (STORAGE_BACKEND === "spaces") {
    await s3().send(new DeleteObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key }));
  } else if (STORAGE_BACKEND === "database") {
    const { db, t } = await filesTable();
    const { eq } = await import("drizzle-orm");
    await db.delete(t).where(eq(t.key, key));
  } else {
    try {
      await fs.unlink(localPath(key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }
}

/** URL temporaire (Spaces) pour un téléchargement direct ; null en stockage local. */
export async function signedUrl(key: string, seconds = 300) {
  assertKey(key);
  if (STORAGE_BACKEND !== "spaces") return null;
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key }), { expiresIn: seconds });
}
