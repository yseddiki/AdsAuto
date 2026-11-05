import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

const base = SITE_URL.replace(/\/$/, "");

/** Espaces connectés, parcours de commande et API : rien à indexer. */
const PRIVATE = [
  "/admin",
  "/marque",
  "/prestataire",
  "/commander",
  "/commandes",
  "/contrats",
  "/proposition",
  "/flocage",
  "/fichiers",
  "/espace",
  "/inscription",
  "/connexion",
  "/apercu-emails",
  "/auth",
  "/api",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
