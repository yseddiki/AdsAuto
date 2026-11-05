"use server";

import { redirect } from "next/navigation";
import { completeWrap, getWrapJobByToken } from "@/lib/wrapping";

/** Le floqueur valide la pose depuis sa fiche, avec 2 à 6 photos. */
export async function completeWrapByToken(fd: FormData) {
  const token = typeof fd.get("token") === "string" ? String(fd.get("token")).slice(0, 60) : "";
  const job = await getWrapJobByToken(token);
  if (!job) redirect("/");
  const photos = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const back = (q: string) => redirect(`/flocage/${token}?${q}`);
  if (photos.length < 2) back(`err=${encodeURIComponent("Ajoutez au moins 2 photos (côtés et arrière du véhicule).")}`);
  const res = await completeWrap(job.campaign.id, job.vehicle.id, photos, job.wrapper?.company ? `${job.wrapper.name} (${job.wrapper.company})` : job.wrapper?.name ?? "Floqueur");
  if ("error" in res) back(`err=${encodeURIComponent(res.error!)}`);
  back("ok=1");
}
