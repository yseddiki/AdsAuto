import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

/* Barlow (signalétique routière, identité « la plaque ») auto-hébergée par next/font :
   aucune requête vers Google côté visiteur. Variables reprises par --font-sans / --font-display. */
const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-barlow" });
const barlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800"], display: "swap", variable: "--font-barlow-condensed" });

const DESCRIPTION =
  "Ads Auto floque les camionnettes d'artisans et les camions de déménagement qui roulent déjà en Belgique. GPS sur chaque véhicule, objectifs dans le contrat, rapport chaque lundi.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Ads Auto, la pub qui roule", template: "%s | Ads Auto" },
  description: DESCRIPTION,
  applicationName: "Ads Auto",
  openGraph: {
    siteName: "Ads Auto",
    locale: "fr_BE",
    type: "website",
    title: "Ads Auto, la pub qui roule",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Ads Auto, la pub qui roule", description: DESCRIPTION },
  // Plaque carrée Ads Auto : .ico pour les navigateurs qui le demandent, SVG net partout ailleurs, PNG pour l'iPhone.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  formatDetection: { telephone: false },
  // Web app installée sur l'écran d'accueil de l'iPhone : plein écran, barre d'état sombre, titre court.
  appleWebApp: { capable: true, title: "Ads Auto", statusBarStyle: "black-translucent" },
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = { themeColor: "#16181D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr-BE" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
