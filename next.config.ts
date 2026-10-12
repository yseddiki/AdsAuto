import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Postgres embarqué (dev) et client Postgres : chargés tels quels côté serveur.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
};

export default nextConfig;
