"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { DURATIONS, GOALS, MIXES, WRAPS, type QuoteRequest } from "@/lib/quote";
import { readSourceTags, type SourceTags } from "@/lib/utm";

type Errors = Partial<Record<keyof QuoteRequest | "form", string>>;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`choice ${on ? "choice-on" : "choice-off"}`}
    >
      {children}
    </button>
  );
}

function Step({ n, title, children, error }: { n: number; title: string; children: React.ReactNode; error?: string }) {
  return (
    <fieldset className="flex flex-col gap-3.5 border-t border-ink pt-5 pb-3">
      <legend className="float-left mb-1 flex w-full items-baseline gap-3 font-display text-2xl font-bold">
        <span className="text-brand tabular-nums">{String(n).padStart(2, "0")}</span>
        {title}
      </legend>
      {children}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
    </fieldset>
  );
}

const INCLUDED = ["Suivi GPS de chaque véhicule (app du chauffeur ou boîtier, selon la formule)", "Tableau de bord en temps réel", "Rapport par e-mail chaque lundi", "Pose, photos de contrôle et retrait"];

export function QuoteForm({ cities, vehicleId }: { cities: readonly string[]; vehicleId?: string }) {
  const [goal, setGoal] = useState<QuoteRequest["goal"]>("local");
  const [selected, setSelected] = useState<string[]>(["Bruxelles"]);
  const [count, setCount] = useState(10);
  const [duration, setDuration] = useState<QuoteRequest["duration"]>("3 mois");
  const [mix, setMix] = useState<QuoteRequest["mix"]>("Mixte");
  const [wrap, setWrap] = useState<QuoteRequest["wrap"]>("Flocage complet");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const tags = useRef<SourceTags>({});

  // Provenance (utm_source, utm_campaign, utm_content) du lien qui a amené le visiteur.
  useEffect(() => {
    tags.current = readSourceTags();
  }, []);

  const toggleCity = (c: string) => setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      goal,
      cities: selected,
      count,
      duration,
      mix,
      wrap,
      vehicleId,
      company: fd.get("company"),
      name: fd.get("name"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      notes: fd.get("notes"),
      website: fd.get("website"),
      utmSource: tags.current.utmSource,
      utmCampaign: tags.current.utmCampaign,
      utmContent: tags.current.utmContent,
    };
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch("/api/devis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!json.ok) {
        setErrors(json.errors ?? { form: "Une erreur est survenue." });
        setStatus("idle");
        return;
      }
      setStatus("done");
    } catch {
      setErrors({ form: "Connexion impossible. Réessayez dans un instant." });
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-start gap-4 rounded-[8px] border border-line p-8 sm:p-10">
        <span className="inline-flex size-12 items-center justify-center rounded-[4px] bg-ok-soft text-ok"><CheckIcon size={28} /></span>
        <h2 className="h-display text-4xl">Demande envoyée.</h2>
        <p className="max-w-xl text-lg text-muted">
          Merci ! Vous recevez une confirmation par e-mail. Nous revenons vers vous sous 24 h avec une proposition de flotte, d&apos;objectifs et de prix, et le contrat à signer en ligne.
        </p>
        <Link href="/vehicules" className="btn btn-dark">Parcourir les véhicules</Link>
      </div>
    );
  }

  const goalLabel = GOALS.find((g) => g.id === goal)?.label;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-wrap items-start gap-x-12 gap-y-8">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-8">
        <Step n={1} title="Votre objectif" error={errors.goal}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2.5">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={goal === g.id}
                onClick={() => setGoal(g.id)}
                className={`flex flex-col gap-1 rounded-[4px] border-2 p-4 text-left ${goal === g.id ? "border-brand bg-brand-soft" : "border-line bg-paper hover:border-ink"}`}
              >
                <strong>{g.label}</strong>
                <span className="text-sm text-muted">{g.hint}</span>
              </button>
            ))}
          </div>
        </Step>

        <Step n={2} title="Vos zones" error={errors.cities}>
          <span className="text-[15px] text-muted">Plusieurs choix possibles. Vous pourrez préciser des communes ou des trajets de A à B ensuite.</span>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <Chip key={c} on={selected.includes(c)} onClick={() => toggleCity(c)}>{c}</Chip>
            ))}
          </div>
        </Step>

        <Step n={3} title="Votre flotte" error={errors.count ?? errors.duration ?? errors.mix ?? errors.wrap}>
          <div className="flex flex-wrap items-end gap-6">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold" id="count-label">Nombre de véhicules</span>
              <div className="flex items-center gap-2" role="group" aria-labelledby="count-label">
                <button type="button" onClick={() => setCount((n) => Math.max(1, n - 1))} aria-label="Retirer un véhicule" className="size-11 rounded-[4px] border border-line bg-paper text-2xl hover:border-ink">−</button>
                <span className="min-w-14 text-center font-display text-[32px] font-bold tabular-nums" aria-live="polite">{count}</span>
                <button type="button" onClick={() => setCount((n) => Math.min(200, n + 1))} aria-label="Ajouter un véhicule" className="size-11 rounded-[4px] border border-line bg-paper text-2xl hover:border-ink">+</button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Durée</span>
              <div className="flex flex-wrap gap-2">{DURATIONS.map((d) => <Chip key={d} on={duration === d} onClick={() => setDuration(d)}>{d}</Chip>)}</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Type de véhicules</span>
            <div className="flex flex-wrap gap-2">{MIXES.map((m) => <Chip key={m} on={mix === m} onClick={() => setMix(m)}>{m}</Chip>)}</div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Flocage</span>
            <div className="flex flex-wrap gap-2">{WRAPS.map((w) => <Chip key={w} on={wrap === w} onClick={() => setWrap(w)}>{w}</Chip>)}</div>
          </div>
        </Step>

        <Step n={4} title="Vos coordonnées">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
            <label className="label">Entreprise<input name="company" required autoComplete="organization" className="field" aria-invalid={!!errors.company} />{errors.company && <span className="text-danger">{errors.company}</span>}</label>
            <label className="label">Nom et prénom<input name="name" required autoComplete="name" className="field" aria-invalid={!!errors.name} />{errors.name && <span className="text-danger">{errors.name}</span>}</label>
            <label className="label">E-mail professionnel<input name="email" type="email" required autoComplete="email" className="field" aria-invalid={!!errors.email} />{errors.email && <span className="text-danger">{errors.email}</span>}</label>
            <label className="label">Téléphone<input name="phone" type="tel" autoComplete="tel" className="field" /></label>
          </div>
          <label className="label">
            Objectifs particuliers (facultatif)
            <textarea name="notes" rows={3} placeholder="ex. passer devant nos 4 magasins chaque jour, trajet Bruxelles → Louvain…" className="field resize-y py-2.5" />
          </label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        </Step>
      </div>

      <aside className="sticky top-6 flex min-w-0 flex-[1_1_340px] flex-col gap-[18px] rounded-[8px] bg-ink p-6 text-paper sm:p-7">
        <h2 className="font-display text-2xl font-bold">Votre campagne</h2>
        <dl className="flex flex-col gap-3 text-[15px]">
          {[
            ["Objectif", goalLabel],
            ["Zones", selected.length ? selected.join(", ") : "À choisir"],
            ["Flotte", `${count} véhicule${count > 1 ? "s" : ""}, ${mix.toLowerCase()}`],
            ["Durée", duration],
            ["Flocage", wrap],
            ...(vehicleId ? [["Véhicule repéré", vehicleId]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-ink-line pb-3 last:border-0 last:pb-0">
              <dt className="text-line">{k}</dt>
              <dd className="text-right font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2.5 border-t border-ink-line pt-4 text-[15px]">
          <span className="font-semibold">Toujours inclus</span>
          {INCLUDED.map((t) => (
            <span key={t} className="flex gap-2"><CheckIcon className="mt-0.5 shrink-0 text-paper" />{t}</span>
          ))}
        </div>
        <div className="flex flex-col gap-0.5 border-t border-ink-line pt-4"><span className="text-[14px] text-line">Prix</span><span className="font-display text-[30px] leading-8 font-bold">Sur devis</span><span className="text-[14px] text-line">Réponse sous 24 h</span></div>
        {errors.form && <p className="rounded-[4px] bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{errors.form}</p>}
        <button type="submit" disabled={status === "sending"} className="btn btn-lg btn-primary disabled:opacity-60">
          {status === "sending" ? "Envoi…" : "Envoyer ma demande"}
        </button>
        <span className="text-[13px] text-line">Ensuite : votre contrat avec les objectifs vous est envoyé pour signature électronique.</span>
        <span className="text-[13px] text-line">
          Vos coordonnées servent uniquement à répondre à cette demande. <Link href="/confidentialite" className="underline hover:text-paper">Confidentialité</Link>
        </span>
      </aside>
    </form>
  );
}
