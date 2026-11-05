import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

/* Polices auto-hébergées par next/font (aucune requête vers Google côté visiteur).
   Exposées en variables CSS, reprises par --font-display / --font-sans dans globals.css. */
const archivo = Archivo({ subsets: ["latin"], weight: ["600", "700", "800", "900"], display: "swap", variable: "--font-archivo" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-inter" });

const DESCRIPTION =
  "Adsmove floque les camionnettes d'artisans et les camions de déménagement qui roulent déjà en Belgique. GPS sur chaque véhicule, objectifs dans le contrat, rapport chaque lundi.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Adsmove — La pub qui roule", template: "%s · Adsmove" },
  description: DESCRIPTION,
  applicationName: "Adsmove",
  openGraph: {
    siteName: "Adsmove",
    locale: "fr_BE",
    type: "website",
    title: "Adsmove — La pub qui roule",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Adsmove — La pub qui roule", description: DESCRIPTION },
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#15171C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr-BE" className={`${archivo.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
