import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { SPACES_CONFIGURED } from "./config";

/**
 * Stockage des fichiers (contrats PDF, photos de véhicules) :
 * - DigitalOcean Spaces (compatible S3) quand SPACES_* est renseigné ;
 * - sinon le disque local (.data/uploads), pour le développement.
 * Les fichiers sont privés : ils sont servis par l'application après contrôle d'accès.
 */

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
  if (SPACES_CONFIGURED) {
    await s3().send(new PutObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key, Body: body, ContentType: contentType, ACL: "private" }));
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
    if (SPACES_CONFIGURED) {
      const res = await s3().send(new GetObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key }));
      return res.Body ? await res.Body.transformToByteArray() : null;
    }
    return new Uint8Array(await fs.readFile(localPath(key)));
  } catch {
    return null;
  }
}

/** URL temporaire (Spaces) pour un téléchargement direct ; null en stockage local. */
export async function signedUrl(key: string, seconds = 300) {
  assertKey(key);
  if (!SPACES_CONFIGURED) return null;
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key }), { expiresIn: seconds });
}
