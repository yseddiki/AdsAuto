"use client";

import { useActionState, useMemo, useState } from "react";
import { CheckIcon } from "@/components/icons";
import { vatTerms, type VatRegime } from "@/lib/config";
import { DEFAULT_PLAN, MONTH_OPTIONS, PLAN_IN_DEVELOPMENT, euro, orderTotals, type Plan, type PlanId } from "@/lib/plans";
import { MIXES, WRAPS } from "@/lib/quote";
import { createOrder, type OrderState } from "./actions";

/** Jamais de voiture ici : la page ne transmet que les camionnettes et les camions. */
type V = { code: string; label: string; city: string; kind: "van" | "truck" | "car" };

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={`min-h-11 rounded-full border px-[18px] text-[15px] font-semibold transition-colors ${on ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink"}`}>
      {children}
    </button>
  );
}

function Step({ n, title, children, error }: { n: number; title: string; children: React.ReactNode; error?: string }) {
  return (
    <fieldset className="card flex flex-col gap-3.5 p-6">
      <legend className="float-left mb-1 flex w-full items-center gap-3 font-display text-xl font-extrabold">
        <span className="inline-flex size-8 items-center justify-center rounded-[4px] bg-brand text-base text-paper">{n}</span>
        {title}
      </legend>
      {children}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
    </fieldset>
  );
}

export function OrderForm({
  plans,
  cities,
  vehicles,
  initialVehicle,
  initialPlan,
  vatRegime,
  brand,
}: {
  plans: Plan[];
  cities: readonly string[];
  vehicles: V[];
  initialVehicle?: string;
  initialPlan?: PlanId;
  /** Régime TVA (COMPANY_VAT_REGIME), lu par la page serveur : le navigateur n'y a pas accès. */
  vatRegime: VatRegime;
  brand: { name: string; vatNumber: string; address: string; signer: string };
}) {
  const initialCity = vehicles.find((v) => v.code === initialVehicle)?.city ?? "Bruxelles";
  const [planId, setPlanId] = useState<PlanId>(initialPlan ?? DEFAULT_PLAN);
  const [count, setCount] = useState(initialVehicle ? 1 : 5);
  const [months, setMonths] = useState<number>(3);
  const [selCities, setSelCities] = useState<string[]>([initialCity]);
  const [mix, setMix] = useState<string>("Mixte");
  const [wrap, setWrap] = useState<string>("Flocage complet");
  const [preferred, setPreferred] = useState<string[]>(initialVehicle ? [initialVehicle] : []);
  const [state, action, pending] = useActionState<OrderState, FormData>(createOrder, undefined);
  // Champs contrôlés : React vide les formulaires après chaque envoi, même en cas d'erreur.
  const [company, setCompany] = useState(brand.name);
  const [vatNumber, setVatNumber] = useState(brand.vatNumber);
  const [address, setAddress] = useState(brand.address);
  const [signer, setSigner] = useState(brand.signer);
  const err = state?.errors ?? {};

  const plan = plans.find((p) => p.id === planId)!;
  const vat = vatTerms(vatRegime);
  const t = orderTotals(plan, count, months, vat.rate);
  const candidates = useMemo(
    () => vehicles.filter((v) => selCities.includes(v.city) && (mix === "Mixte" || (mix === "Camionnettes" ? v.kind === "van" : v.kind === "truck"))),
    [vehicles, selCities, mix],
  );
  const toggle = (list: string[], set: (v: string[]) => void, x: string) => set(list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  return (
    <form action={action} className="flex flex-wrap items-start gap-6">
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="vehicleCount" value={count} />
      <input type="hidden" name="months" value={months} />
      <input type="hidden" name="mix" value={mix} />
      <input type="hidden" name="wrap" value={wrap} />
      {selCities.map((c) => <input key={c} type="hidden" name="cities" value={c} />)}
      {preferred.map((c) => <input key={c} type="hidden" name="preferred" value={c} />)}

      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
        <Step n={1} title="Votre formule" error={err.plan}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
            {plans.map((p) =>
              p.available ? (
              <button key={p.id} type="button" aria-pressed={planId === p.id} onClick={() => setPlanId(p.id)} className={`flex flex-col gap-2 rounded-lg border-2 p-5 text-left ${planId === p.id ? "border-brand bg-brand-soft" : "border-line bg-paper hover:border-ink"}`}>
                <span className="flex items-baseline justify-between gap-2">
                  <strong className="font-display text-xl">{p.name}</strong>
                  <span className="font-bold">{euro(p.monthlyPriceCents)}<span className="text-sm font-normal text-muted"> /véh./mois{vat.excl ? ` ${vat.excl}` : ""}</span></span>
                </span>
                <span className="text-sm text-muted">{p.tagline}</span>
                <ul className="mt-1 flex flex-col gap-1.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2"><CheckIcon size={16} className="mt-0.5 shrink-0 text-ok" />{f}</li>
                  ))}
                </ul>
              </button>
              ) : (
                <div key={p.id} className="flex flex-col gap-2 rounded-lg border-2 border-dashed border-line bg-concrete p-5 text-left" aria-disabled="true" data-testid={`plan-${p.id}-dev`}>
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong className="font-display text-xl text-muted">{p.name}</strong>
                    <span className="tag bg-band-soft text-band">{PLAN_IN_DEVELOPMENT}</span>
                  </span>
                  <span className="text-sm text-muted">{p.tagline}. Pas encore disponible à la commande.</span>
                  <a href="/devis" className="link self-start text-sm">Être prévenu</a>
                </div>
              ),
            )}
          </div>
        </Step>

        <Step n={2} title="Vos zones et vos véhicules" error={err.cities ?? err.vehicleCount}>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => <Chip key={c} on={selCities.includes(c)} onClick={() => toggle(selCities, setSelCities, c)}>{c}</Chip>)}
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold" id="count-l">Nombre de véhicules</span>
              <div className="flex items-center gap-2" role="group" aria-labelledby="count-l">
                <button type="button" onClick={() => setCount((n) => Math.max(1, n - 1))} aria-label="Retirer un véhicule" className="size-11 rounded-[4px] border border-line bg-paper text-2xl">−</button>
                <span className="min-w-14 text-center font-display text-[32px] font-extrabold" aria-live="polite">{count}</span>
                <button type="button" onClick={() => setCount((n) => Math.min(200, n + 1))} aria-label="Ajouter un véhicule" className="size-11 rounded-[4px] border border-line bg-paper text-2xl">+</button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Type</span>
              <div className="flex flex-wrap gap-2">{MIXES.map((m) => <Chip key={m} on={mix === m} onClick={() => setMix(m)}>{m}</Chip>)}</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Flocage</span>
            <div className="flex flex-wrap gap-2">{WRAPS.map((w) => <Chip key={w} on={wrap === w} onClick={() => setWrap(w)}>{w}</Chip>)}</div>
          </div>
          <details className="rounded-lg border border-line p-4" open={Boolean(initialVehicle)}>
            <summary className="cursor-pointer font-semibold">Choisir des véhicules précis (facultatif) · {preferred.length} sélectionné{preferred.length > 1 ? "s" : ""}</summary>
            <p className="mt-2 text-sm text-muted">Sinon, nous sélectionnons pour vous les meilleurs véhicules dans vos zones.</p>
            <div className="mt-3 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2 overflow-y-auto">
              {candidates.length === 0 && <span className="text-sm text-muted">Aucun véhicule libre pour ces critères : nous en recrutons pour vous.</span>}
              {candidates.map((v) => (
                <label key={v.code} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm ${preferred.includes(v.code) ? "border-ink bg-line-soft" : "border-line"}`}>
                  <input type="checkbox" checked={preferred.includes(v.code)} onChange={() => toggle(preferred, setPreferred, v.code)} className="size-4 accent-ink" />
                  <span><strong>{v.code}</strong> · {v.label}</span>
                </label>
              ))}
            </div>
          </details>
        </Step>

        <Step n={3} title="Durée" error={err.months}>
          <div className="flex flex-wrap gap-2">
            {MONTH_OPTIONS.map((m) => <Chip key={m} on={months === m} onClick={() => setMonths(m)}>{m} mois</Chip>)}
          </div>
        </Step>

        <Step n={4} title="Votre société (pour le contrat)">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
            <label className="label">Raison sociale<input name="company" value={company} onChange={(e) => setCompany(e.target.value)} className="field" autoComplete="organization" />{err.company && <span className="text-danger">{err.company}</span>}</label>
            <label className="label">N° d&apos;entreprise / TVA<input name="vatNumber" value={vatNumber} onChange={(e) => setVatNumber(e.target.value)} placeholder="BE0123.456.789" className="field" /></label>
            <label className="label sm:col-span-2">Adresse du siège<input name="address" value={address} onChange={(e) => setAddress(e.target.value)} className="field" autoComplete="street-address" />{err.address && <span className="text-danger">{err.address}</span>}</label>
            <label className="label sm:col-span-2">Nom du signataire<input name="signerName" value={signer} onChange={(e) => setSigner(e.target.value)} className="field" autoComplete="name" />{err.signerName && <span className="text-danger">{err.signerName}</span>}</label>
          </div>
        </Step>
      </div>

      <aside className="sticky top-6 flex min-w-0 flex-[1_1_340px] flex-col gap-4 rounded-lg bg-ink p-7 text-paper">
        <h2 className="font-display text-[22px] font-extrabold">Récapitulatif</h2>
        <dl className="flex flex-col gap-3 text-[15px]">
          {[
            ["Formule", plan.name],
            ["Suivi", plan.trackingLabel],
            ["Véhicules", `${count} · ${mix.toLowerCase()}`],
            ["Zones", selCities.join(", ") || "À choisir"],
            ["Durée", `${months} mois`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-[#2F333B] pb-3">
              <dt className="text-line">{k}</dt>
              <dd className="text-right font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-1 rounded-lg bg-ink-2 p-4 text-sm">
          {vat.franchise ? (
            <>
              <div className="mt-1 flex items-baseline justify-between"><span className="font-bold">Par mois</span><span className="font-display text-[28px] font-extrabold text-paper">{euro(t.monthlyTtc)}</span></div>
              <span className="text-xs text-line">{vat.notice}</span>
            </>
          ) : (
            <>
              <div className="flex justify-between"><span className="text-line">Par mois {vat.excl}</span><span>{euro(t.monthlyHt)}</span></div>
              <div className="flex justify-between"><span className="text-line">TVA {Math.round(vat.rate * 100)} %</span><span>{euro(t.monthlyVat)}</span></div>
              <div className="mt-1 flex items-baseline justify-between"><span className="font-bold">Par mois {vat.incl}</span><span className="font-display text-[28px] font-extrabold text-paper">{euro(t.monthlyTtc)}</span></div>
            </>
          )}
          <span className="text-xs text-line">Flocage, pose, retrait et suivi inclus · {months} mois minimum</span>
        </div>
        {err.form && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{err.form}</p>}
        <button type="submit" disabled={pending} className="btn btn-lg btn-primary font-bold disabled:opacity-60">{pending ? "Préparation du contrat…" : "Continuer vers le contrat"}</button>
        <span className="text-[13px] text-line">Étape suivante : vous relisez et signez le contrat en ligne, puis vous payez le premier mois.</span>
      </aside>
    </form>
  );
}
