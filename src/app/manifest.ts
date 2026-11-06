import type { MetadataRoute } from "next";

/** Manifeste web : nom et icônes quand le site est ajouté à l'écran d'accueil (Android, Chrome). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ads Auto, la pub qui roule",
    short_name: "Ads Auto",
    start_url: "/",
    display: "browser",
    background_color: "#FFFFFF",
    theme_color: "#16181D",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
