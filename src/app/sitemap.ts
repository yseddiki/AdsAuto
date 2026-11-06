import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

const base = SITE_URL.replace(/\/$/, "");

const ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/vehicules", changeFrequency: "daily", priority: 0.9 },
  { path: "/proprietaires", changeFrequency: "monthly", priority: 0.9 },
  { path: "/devis", changeFrequency: "monthly", priority: 0.8 },
  { path: "/demo", changeFrequency: "monthly", priority: 0.8 },
  { path: "/mentions-legales", changeFrequency: "yearly", priority: 0.2 },
  { path: "/conditions-generales", changeFrequency: "yearly", priority: 0.3 },
  { path: "/confidentialite", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map((r) => ({ url: `${base}${r.path === "/" ? "" : r.path}`, lastModified, changeFrequency: r.changeFrequency, priority: r.priority }));
}
