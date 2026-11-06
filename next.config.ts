import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Postgres embarqué (dev) et client Postgres : chargés tels quels côté serveur.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Visuels de la marque et photos de pose envoyés par formulaire (actions serveur).
  experimental: { serverActions: { bodySizeLimit: "60mb" } },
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
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=(), payment=(), usb=(), interest-cohort=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
