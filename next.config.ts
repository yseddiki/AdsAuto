import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
/** Identifiant du build (commit si fourni par la plateforme), repris dans le nom du cache du service worker. */
const BUILD_ID = process.env.ADSAUTO_BUILD_ID ?? process.env.COMMIT_SHA ?? process.env.SOURCE_VERSION ?? Date.now().toString(36);

const nextConfig: NextConfig = {
  env: { ADSAUTO_BUILD_ID: BUILD_ID },
  poweredByHeader: false,
  // Postgres embarqué (dev) et client Postgres : chargés tels quels côté serveur.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Visuels de la marque et photos de pose envoyés par formulaire (actions serveur).
  // En local seulement : le tunnel HTTPS (npm run tunnel, *.trycloudflare.com) pour tester l'écran chauffeur sur un téléphone.
  experimental: { serverActions: { bodySizeLimit: "60mb", ...(isDev ? { allowedOrigins: ["*.trycloudflare.com"] } : {}) } },
  ...(isDev ? { allowedDevOrigins: ["*.trycloudflare.com"] } : {}),
  // En-têtes de sécurité (RGPD art. 32 : mesures techniques appropriées).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Géolocalisation autorisée pour notre seule origine (écran chauffeur /conduite), jamais pour un cadre tiers.
          { key: "Permissions-Policy", value: "geolocation=(self), microphone=(), camera=(), payment=(), usb=(), interest-cohort=()" },
        ],
      },
      {
        // Service worker : toujours relu (mise à jour immédiate), portée racine.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
