"use client";

import { useId, useState } from "react";
import { TruckArt, VanArt } from "@/components/illustrations";
import { EARNINGS_MODEL, KM_PER_WEEK, estimateEarnings, type VehicleKind } from "./earnings";

const nf = new Intl.NumberFormat("fr-BE", { maximumFractionDigits: 0 });
const factorFmt = new Intl.NumberFormat("fr-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const KINDS: { id: VehicleKind; hint: string }[] = [
  { id: "camionnette", hint: "Utilitaire jusqu'à 3,5 t" },
  { id: "camion", hint: "Caisse de déménagement, porteur" },
];

export function EarningsSimulator({ cities, ctaHref, ctaLabel }: { cities: string[]; ctaHref: string; ctaLabel: string }) {
  const uid = useId();
  const [kind, setKind] = useState<VehicleKind>("camionnette");
  const [city, setCity] = useState(cities[0] ?? "Bruxelles");
  const [km, setKm] = useState<number>(KM_PER_WEEK.default);

  const est = estimateEarnings(kind, city, km);
  const fill = ((km - KM_PER_WEEK.min) / (KM_PER_WEEK.max - KM_PER_WEEK.min)) * 100;

  return (
    <div className="grid overflow-hidden rounded-[24px] border border-line bg-raised lg:grid-cols-[1.1fr_1fr]" data-testid="earnings-simulator">
      {/* Réglages */}
      <form className="flex flex-col gap-8 p-6 sm:p-9" onSubmit={(e) => e.preventDefault()} aria-label="Paramètres de l'estimation">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">Votre véhicule</legend>
          <div className="grid grid-cols-2 gap-3">
            {KINDS.map((k) => (
              <label
                key={k.id}
                className="group relative flex cursor-pointer flex-col gap-2 rounded-2xl border-2 border-line bg-surface p-4 transition-[border-color,background-color,box-shadow] duration-200 hover:border-muted-dark has-[:checked]:border-asphalt has-[:checked]:bg-raised has-[:checked]:shadow-[0_10px_24px_rgba(21,23,28,0.10)] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal"
              >
                <input
                  type="radio"
                  name={`${uid}-kind`}
                  value={k.id}
                  checked={kind === k.id}
                  onChange={() => setKind(k.id)}
                  className="sr-only"
                  data-testid={`simulator-kind-${k.id}`}
                />
                {k.id === "camionnette" ? <VanArt className="h-auto w-full max-w-[150px]" /> : <TruckArt className="h-auto w-full max-w-[150px]" />}
                <span className="font-display text-lg font-extrabold leading-tight">{EARNINGS_MODEL[k.id].label}</span>
                <span className="text-[13px] leading-snug text-muted">{k.hint}</span>
                <span
                  aria-hidden="true"
                  className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full border-2 border-line bg-raised transition-colors group-has-[:checked]:border-asphalt group-has-[:checked]:bg-asphalt"
                >
                  <span className="size-1.5 rounded-full bg-signal opacity-0 transition-opacity group-has-[:checked]:opacity-100" />
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="label">
          Ville où vous roulez le plus
          <select className="field" value={city} onChange={(e) => setCity(e.target.value)} data-testid="simulator-city">
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={`${uid}-km`} className="text-sm font-semibold">Kilomètres par semaine</label>
            <span className="font-display text-2xl font-black tabular-nums" aria-hidden="true">{nf.format(km)} km</span>
          </div>
          <input
            id={`${uid}-km`}
            type="range"
            min={KM_PER_WEEK.min}
            max={KM_PER_WEEK.max}
            step={KM_PER_WEEK.step}
            value={km}
            onChange={(e) => setKm(Number(e.target.value))}
            aria-valuetext={`${nf.format(km)} kilomètres par semaine`}
            data-testid="simulator-km"
            style={{ background: `linear-gradient(to right, var(--color-asphalt) ${fill}%, var(--color-line) ${fill}%)` }}
            className="h-2 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-asphalt [&::-moz-range-thumb]:bg-signal [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-asphalt [&::-webkit-slider-thumb]:bg-signal [&::-webkit-slider-thumb]:shadow-[0_2px_8px_rgba(21,23,28,0.25)] [&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:cursor-grabbing"
          />
          <div className="flex justify-between text-xs text-muted" aria-hidden="true">
            <span>{KM_PER_WEEK.min} km</span>
            <span>Livreur : 800+</span>
            <span>{nf.format(KM_PER_WEEK.max)} km</span>
          </div>
          <p className="text-sm text-muted">Soit environ {nf.format(est.monthlyKm)} km par mois.</p>
        </div>
      </form>

      {/* Résultat */}
      <div className="relative flex flex-col gap-6 bg-asphalt p-6 text-surface sm:p-9">
        <div className="flex flex-col gap-2">
          <span className="eyebrow text-signal">Estimation mensuelle</span>
          <output htmlFor={`${uid}-km`} aria-live="polite" className="flex flex-col gap-1" data-testid="simulator-result">
            <span className="font-display text-[clamp(44px,7vw,64px)] leading-none font-black tracking-[-0.03em] tabular-nums">
              {nf.format(est.low)}<span className="text-muted-dark"> – </span>{nf.format(est.high)}&nbsp;€
            </span>
            <span className="text-line">par mois, pour ce véhicule</span>
          </output>
        </div>

        <dl className="flex flex-col divide-y divide-asphalt-2 rounded-2xl bg-asphalt-2/60 text-[15px]">
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-line">Base {EARNINGS_MODEL[kind].label.toLowerCase()}</dt>
            <dd className="font-semibold tabular-nums">{nf.format(est.base)} €</dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-line">Bonus kilomètres <span className="text-muted-dark">({nf.format(est.monthlyKm)} km)</span></dt>
            <dd className="font-semibold tabular-nums">+ {nf.format(est.kmBonus)} €</dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-line">Demande des marques à {city}</dt>
            <dd className="text-right font-semibold">
              {est.demand.label} <span className="text-muted-dark tabular-nums">× {factorFmt.format(est.demand.factor)}</span>
            </dd>
          </div>
        </dl>

        <p className="text-[15px] text-line">
          Sur une campagne de 6 mois&nbsp;: <strong className="text-signal tabular-nums">{nf.format(est.low * 6)} à {nf.format(est.high * 6)} €</strong>, sans changer vos trajets.
        </p>

        <a href={ctaHref} className="btn btn-lg btn-signal mt-auto font-bold" data-testid="simulator-cta">{ctaLabel}</a>

        <p className="text-xs leading-relaxed text-muted-dark">
          Estimation indicative et prudente, montant brut par véhicule. Le montant réel est fixé pour chaque campagne dans la convention que vous signez
          avant le flocage&nbsp;; vous êtes libre de l&apos;accepter ou non.
        </p>
      </div>
    </div>
  );
}
