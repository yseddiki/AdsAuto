"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CameraIcon, CheckIcon } from "@/components/icons";
import { PlacementPicker } from "@/components/placement-picker";
import { VEHICLE_COLORS, VEHICLE_MAKES, VEHICLE_TYPES, placementsFor, vehicleColorOf, vehicleTypeOf, type PlacementId, type VehicleTypeId } from "@/lib/vehicle-options";

type Errors = Record<string, string>;

/** Données de la pré-inscription rattachée au compte, pour pré-remplir le formulaire. */
export type VehiclePrefill = { type: string; make: string | null; model: string | null; color: string | null; placements: string[] };

export function AddVehicleForm({ prefill }: { prefill?: VehiclePrefill | null }) {
  const [type, setType] = useState<VehicleTypeId>(vehicleTypeOf(prefill?.type) ?? "camionnette");
  const [placements, setPlacements] = useState<PlacementId[]>(() => placementsFor(vehicleTypeOf(prefill?.type) ?? "camionnette").map((p) => p.id).filter((id) => prefill?.placements.includes(id)));
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const router = useRouter();

  /** Changer de type garde les emplacements qui existent encore sur le nouveau schéma. */
  function chooseType(id: string) {
    const next = vehicleTypeOf(id);
    if (!next) return;
    setType(next);
    setPlacements((cur) => placementsFor(next).map((p) => p.id).filter((p) => cur.includes(p)));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("gpsConsent", fd.get("gpsConsent") === "on" ? "true" : "false");
    const photos = fd.getAll("photos").filter((f) => f instanceof File && f.size > 0) as File[];
    if (photos.length > 4) return setErrors({ photos: "4 photos maximum." });
    if (photos.some((f) => f.size > 10 * 1024 * 1024)) return setErrors({ photos: "10 Mo maximum par photo." });
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch("/api/vehicules", { method: "POST", body: fd });
      const json = await res.json();
      if (!json.ok) {
        setErrors(json.errors ?? { form: "Une erreur est survenue." });
        setStatus("idle");
        return;
      }
      setStatus("done");
      router.refresh();
    } catch {
      setErrors({ form: "Connexion impossible. Réessayez dans un instant." });
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="flex items-center gap-4 rounded-lg bg-ok-soft p-6" data-testid="vehicle-done">
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg bg-ok text-white"><CheckIcon size={26} /></span>
        <div className="flex flex-col">
          <strong className="text-lg">Véhicule envoyé pour vérification</strong>
          <span className="text-muted">Il apparaîtra dans la galerie dès qu&apos;Ads Auto l&apos;aura vérifié, sous 48 h.</span>
        </div>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <span className="font-semibold text-danger">{errors[k]}</span>;

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
      {prefill && (
        <p className="col-span-full rounded-[4px] bg-concrete px-3 py-2 text-sm" data-testid="vehicle-prefilled">
          Pré-rempli avec votre pré-inscription. Vérifiez, puis ajoutez la plaque et les photos.
        </p>
      )}
      <label className="label">Type
        <select name="kind" className="field" value={type} onChange={(e) => chooseType(e.target.value)} data-testid="vehicle-kind">
          {VEHICLE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        {err("kind")}
      </label>
      <label className="label">Marque
        <input name="make" list="vehicle-makes" autoComplete="off" maxLength={40} defaultValue={prefill?.make ?? ""} placeholder="ex. Renault" className="field" aria-invalid={!!errors.make} data-testid="vehicle-make" />
        {err("make")}
      </label>
      <datalist id="vehicle-makes">{VEHICLE_MAKES.map((m) => <option key={m} value={m} />)}</datalist>
      <label className="label">Modèle
        <input name="model" maxLength={60} defaultValue={prefill?.model ?? ""} placeholder={type === "voiture" ? "ex. Clio" : type === "camion" ? "ex. Daily 20 m³" : "ex. Master"} className="field" aria-invalid={!!errors.model} data-testid="vehicle-model" />
        {err("model")}
      </label>
      <label className="label">Plaque d&apos;immatriculation<input name="plate" placeholder="1-ABC-123" className="field uppercase" aria-invalid={!!errors.plate} data-testid="vehicle-plate" />{err("plate")}</label>
      <label className="label">Couleur
        <select name="color" className="field" defaultValue={vehicleColorOf(prefill?.color) ?? "blanc"} data-testid="vehicle-color">
          {VEHICLE_COLORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        {err("color")}
      </label>
      <label className="label">Zone de travail principale<input name="zone" placeholder="ex. Bruxelles, Ixelles" className="field" aria-invalid={!!errors.zone} data-testid="vehicle-zone" />{err("zone")}</label>
      <label className="label">Km par semaine (estimation)
        <select name="km" className="field" defaultValue="300 à 800 km"><option>Moins de 300 km</option><option>300 à 800 km</option><option>Plus de 800 km</option></select>{err("km")}
      </label>
      <label className="label">Activité<input name="trade" placeholder="ex. plombier, déménageur" className="field" /></label>
      <label className="label">Disponible à partir du<input name="availableFrom" type="date" className="field" /></label>
      {/* Sans cadre ni marge sur mobile : le schéma garde toute la largeur (zones ≥ 44 px à 375 px). */}
      <div className="col-span-full flex flex-col gap-2 sm:rounded-lg sm:border sm:border-line sm:p-5">
        <p className="text-sm text-muted">Touchez le schéma ou cochez la liste. Les marques choisissent parmi les emplacements que vous acceptez.</p>
        <PlacementPicker type={type} value={placements} onChange={(next) => { setPlacements(next); setErrors(({ placements: _old, ...rest }) => rest); }} error={errors.placements} idPrefix="vehicle-placements" />
      </div>
      <label className="label col-span-full items-center gap-2.5 rounded-lg border-2 border-dashed border-line bg-concrete p-6 text-center">
        <CameraIcon />
        Photos du véhicule (jusqu&apos;à 4 : avant, arrière, deux côtés)
        <span className="font-normal text-muted">JPG, PNG ou WebP, 10 Mo maximum par photo</span>
        <input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp" className="text-sm font-normal" />
        {err("photos")}
      </label>
      <label className="col-span-full flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="gpsConsent" className="mt-0.5 size-5 accent-ink" data-testid="vehicle-gps-consent" />
        <span>
          J&apos;accepte que le véhicule soit suivi par GPS pendant les campagnes, avec l&apos;application Ads Auto sur mon téléphone pendant les trajets que je démarre (et, si je l&apos;installe, l&apos;app Traccar Client).{" "}
          <Link href="/confidentialite#gps" className="link">Ce que nous gardons et combien de temps</Link>
        </span>
      </label>
      {errors.gpsConsent && <span className="col-span-full -mt-2 text-sm font-semibold text-danger">{errors.gpsConsent}</span>}
      {errors.form && <p className="col-span-full rounded-lg bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{errors.form}</p>}
      <button type="submit" disabled={status === "sending"} className="btn btn-lg btn-primary col-span-full justify-self-start font-bold disabled:opacity-60" data-testid="vehicle-submit">
        {status === "sending" ? "Envoi…" : "Mettre mon véhicule en ligne"}
      </button>
    </form>
  );
}
