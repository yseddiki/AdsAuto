import type { MetadataRoute } from "next";

/**
 * Manifeste web : l'écran chauffeur s'installe sur l'écran d'accueil (iPhone, Android) et s'ouvre en plein écran.
 * start_url : /conduite (un compte marque y est renvoyé vers son tableau de bord).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/conduite",
    name: "Ads Auto, la pub qui roule",
    short_name: "Ads Auto",
    description: "Démarrez vos trajets, le GPS du téléphone compte vos kilomètres.",
    lang: "fr-BE",
    start_url: "/conduite",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF",
    theme_color: "#16181D",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
