import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Postgres embarqué (dev) et client Postgres : chargés tels quels côté serveur.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Visuels de la marque et photos de pose envoyés par formulaire (actions serveur).
  experimental: { serverActions: { bodySizeLimit: "60mb" } },
};

export default nextConfig;
