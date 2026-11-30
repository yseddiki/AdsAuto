"use client";

import { useActionState, useMemo, useState } from "react";
import { vatTerms, type VatRegime } from "@/lib/config";
import { saveProposal, type ProposalFormState } from "../../actions";

type PlanOpt = { id: "essentiel" | "pro"; name: string; tagline: string; priceCents: number };
/** `kindLabel` : Voiture, Camionnette ou Camion ; `placements` : libellés des emplacements de flocage acceptés (vide si non renseigné). */
type VehicleOpt = { code: string; model: string; city: string; kind: "van" | "truck" | "car"; kindLabel: string; placements: string[]; kmPerWeek: number; surfaceM2: number; owner: string };
type ProspectOpt = { id: string; company: string; contactName: string | null; email: string | null; city: string | null };

const eur = (cents: number) => new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(cents / 100);
const nf = new Intl.NumberFormat("fr-BE");

export function ProposalBuilder(props: {
  prospects: ProspectOpt[];
  initialProspectId?: string;
  plans: PlanOpt[];
  cities: readonly string[];
  vehicles: VehicleOpt[];
  months: readonly number[];
  mixes: readonly string[];
  wraps: readonly string[];
  contactsPerKm: number;
  vatRegime: VatRegime;
}) {
  const vat = vatTerms(props.vatRegime);
  const [state, action, pending] = useActionState<ProposalFormState, FormData>(saveProposal, undefined);
  const initial = props.prospects.find((p) => p.id === props.initialProspectId);
  const [prospectId, setProspectId] = useState(initial?.id ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [contactName, setContactName] = useState(initial?.contactName ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [plan, setPlan] = useState<"essentiel" | "pro">(props.plans[0]?.id ?? "essentiel");
  const [count, setCount] = useState(3);
  const [months, setMonths] = useState(3);
  const listPrice = props.plans.find((p) => p.id === plan)!.priceCents;
  const [price, setPrice] = useState(String(listPrice / 100));
  const [priceTouched, setPriceTouched] = useState(false);
  const [cities, setCities] = useState<string[]>(initial?.city && props.cities.includes(initial.city) ? [initial.city] : ["Bruxelles"]);
  const [picked, setPicked] = useState<string[]>([]);
  const [title, setTitle] = useState(initial ? `${initial.company} en mouvement` : "");
  const [message, setMessage] = useState("");
  const err = (k: string) => state?.errors?.[k] && <span className="text-sm font-semibold text-danger">{state.errors[k]}</span>;

  const priceCents = Math.round(Number(price.replace(",", ".")) * 100) || 0;
  const monthlyHt = priceCents * count;
  const discount = listPrice > 0 ? Math.round((1 - priceCents / listPrice) * 100) : 0;
  const pickedVehicles = props.vehicles.filter((v) => picked.includes(v.code));
  const weekly = pickedVehicles.reduce((a, v) => a + v.kmPerWeek, 0) + Math.max(0, count - pickedVehicles.length) * 450;
  const kmMonth = Math.round((weekly * 52) / 12);
  const candidates = useMemo(() => props.vehicles.filter((v) => cities.includes(v.city)), [props.vehicles, cities]);

  const choosePlan = (id: "essentiel" | "pro") => {
    setPlan(id);
    if (!priceTouched) setPrice(String(props.plans.find((p) => p.id === id)!.priceCents / 100));
  };
  const chooseProspect = (id: string) => {
    setProspectId(id);
    const p = props.prospects.find((x) => x.id === id);
    if (p) {
      setCompany(p.company);
      setContactName(p.contactName ?? "");
      setEmail(p.email ?? "");
      if (!title) setTitle(`${p.company} en mouvement`);
      if (p.city && props.cities.includes(p.city)) setCities((c) => (c.includes(p.city!) ? c : [...c, p.city!]));
    }
  };
  const toggleCity = (c: string) => setCities((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  const toggleVehicle = (code: string) => setPicked((xs) => (xs.includes(code) ? xs.filter((x) => x !== code) : [...xs, code]));

  return (
    <form action={action} className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]" data-testid="proposal-builder">
      <div className="flex min-w-0 flex-col gap-6">
        {state?.errors?.form && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm font-semibold text-danger">{state.errors.form}</p>}

        <fieldset className="card flex flex-col gap-4 p-5 sm:p-6">
          <legend className="sr-only">Client</legend>
          <h2 className="font-display text-xl font-extrabold">1 · Pour qui</h2>
          <label className="label">
            Prospect
            <select name="prospectId" value={prospectId} onChange={(e) => chooseProspect(e.target.value)} className="field" data-testid="builder-prospect">
              <option value="">— Sans fiche prospect —</option>
              {props.prospects.map((p) => (
                <option key={p.id} value={p.id}>{p.company}{p.contactName ? ` · ${p.contactName}` : ""}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="label">Entreprise *<input name="company" value={company} onChange={(e) => setCompany(e.target.value)} className="field" required aria-invalid={!!state?.errors?.company} />{err("company")}</label>
            <label className="label">Contact<input name="contactName" value={contactName} onChange={(e) => setContactName(e.target.value)} className="field" /></label>
            <label className="label">E-mail d&apos;envoi<input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" aria-invalid={!!state?.errors?.email} />{err("email")}</label>
          </div>
        </fieldset>

        <fieldset className="card flex flex-col gap-4 p-5 sm:p-6">
          <legend className="sr-only">Offre</legend>
          <h2 className="font-display text-xl font-extrabold">2 · L&apos;offre</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Formule">
            {props.plans.map((p) => (
              <label key={p.id} className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 p-4 transition-colors ${plan === p.id ? "border-brand bg-brand-soft" : "border-line hover:border-ink"}`}>
                <input type="radio" name="plan" value={p.id} checked={plan === p.id} onChange={() => choosePlan(p.id)} className="sr-only" />
                <span className="flex items-baseline justify-between gap-2"><strong>{p.name}</strong><span className="text-sm text-muted">tarif {eur(p.priceCents)}</span></span>
                <span className="text-sm text-muted">{p.tagline}</span>
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="label">
              Véhicules
              <input name="vehicleCount" type="number" min={1} max={200} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))} className="field" data-testid="builder-count" />
              {err("vehicleCount")}
            </label>
            <label className="label">
              Durée
              <select name="months" value={months} onChange={(e) => setMonths(Number(e.target.value))} className="field">
                {props.months.map((m) => (
                  <option key={m} value={m}>{m} mois</option>
                ))}
              </select>
            </label>
            <label className="label">
              Prix / véhicule / mois (€{vat.excl ? ` ${vat.excl}` : ""})
              <input
                name="price"
                inputMode="decimal"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setPriceTouched(true);
                }}
                className="field"
                data-testid="builder-price"
                aria-describedby="price-hint"
              />
              <span id="price-hint" className={`text-xs font-normal ${discount > 0 ? "text-brand" : discount < 0 ? "text-ok" : "text-muted"}`}>
                {discount > 0 ? `Remise de ${discount} % sur le tarif` : discount < 0 ? `${-discount} % au-dessus du tarif` : "Tarif public"}
              </span>
              {err("price")}
            </label>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">Zones</legend>
            <div className="flex flex-wrap gap-2">
              {props.cities.map((c) => (
                <label key={c} className={`flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold ${cities.includes(c) ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
                  <input type="checkbox" name="cities" value={c} checked={cities.includes(c)} onChange={() => toggleCity(c)} className="sr-only" />
                  {c}
                </label>
              ))}
            </div>
            {err("cities")}
          </fieldset>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="label">Type de véhicules<select name="mix" defaultValue="Mixte" className="field">{props.mixes.map((m) => <option key={m}>{m}</option>)}</select></label>
            <label className="label">Flocage<select name="wrap" defaultValue="Flocage complet" className="field">{props.wraps.map((w) => <option key={w}>{w}</option>)}</select></label>
            <label className="label">Valable<select name="validDays" defaultValue="15" className="field"><option value="7">7 jours</option><option value="15">15 jours</option><option value="30">30 jours</option><option value="45">45 jours</option></select></label>
          </div>
        </fieldset>

        <fieldset className="card flex flex-col gap-4 p-5 sm:p-6">
          <legend className="sr-only">Véhicules mis en avant</legend>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold">3 · Véhicules à montrer <span className="text-base font-semibold text-muted">(facultatif)</span></h2>
            <span className="text-sm text-muted">{picked.length} / {count} choisis</span>
          </div>
          <p className="text-sm text-muted">Montrer de vrais véhicules rend la proposition concrète. Les autres seront choisis après signature.</p>
          {err("vehicles")}
          {pickedVehicles.some((v) => v.kind === "car") && (
            <p role="note" className="rounded-lg border-l-4 border-brand bg-brand-soft p-3 text-sm" data-testid="proposal-car-warning">
              <strong>Prix voiture non fixé par la finance.</strong> Cette proposition contient une voiture : vérifiez le prix mensuel avec la finance
              avant de l&apos;envoyer.
            </p>
          )}
          {candidates.length === 0 ? (
            <p className="rounded-lg bg-concrete p-3 text-sm text-muted">Aucun véhicule disponible dans ces zones pour l&apos;instant.</p>
          ) : (
            <ul className="grid max-h-[420px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {candidates.map((v) => {
                const on = picked.includes(v.code);
                return (
                  <li key={v.code}>
                    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${on ? "border-ink bg-line-soft" : "border-line hover:border-ink"}`}>
                      <input type="checkbox" name="vehicles" value={v.code} checked={on} onChange={() => toggleVehicle(v.code)} className="mt-0.5 size-4 accent-[#16181D]" />
                      <span className="flex flex-col">
                        <strong>{v.code} · {v.model}</strong>
                        {v.kind === "car" && <span className="tag self-start bg-brand-soft text-brand">Prix voiture non fixé par la finance</span>}
                        <span className="text-muted">{v.kindLabel} · {v.city} · ~{nf.format(v.kmPerWeek)} km/sem. · {v.surfaceM2} m² · {v.owner}</span>
                        {v.placements.length > 0 && <span className="text-xs text-muted">Emplacements : {v.placements.join(", ")}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </fieldset>

        <fieldset className="card flex flex-col gap-4 p-5 sm:p-6">
          <legend className="sr-only">Message</legend>
          <h2 className="font-display text-xl font-extrabold">4 · Le message</h2>
          <label className="label">Titre *<input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} className="field" placeholder="ex. Brasserie Nova roule dans tout Bruxelles" aria-invalid={!!state?.errors?.title} />{err("title")}</label>
          <label className="label">
            Mot personnel (en tête de la proposition et de l&apos;e-mail)
            <textarea
              name="message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="field resize-y py-2.5"
              placeholder={`Bonjour ${contactName || "…"},\n\nSuite à notre échange, voici comment ${company || "votre marque"} peut être vue chaque jour sur les routes de ${cities.slice(0, 2).join(" et ") || "votre ville"}…`}
            />
          </label>
        </fieldset>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-6" aria-label="Récapitulatif">
        <div className="flex flex-col gap-3 rounded-lg bg-ink p-6 text-paper" data-testid="builder-summary">
          <span className="eyebrow text-paper">Récapitulatif</span>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[44px] leading-none font-extrabold tracking-[-0.03em]" data-testid="builder-monthly">{eur(monthlyHt)}</span>
            <span className="text-line">{vat.excl ? `${vat.excl} / mois` : "/ mois"}</span>
          </div>
          <span className="text-sm text-line">
            {vat.franchise
              ? `${eur(monthlyHt * months)} sur ${months} mois · ${vat.notice}`
              : `${eur(Math.round(monthlyHt * (1 + vat.rate)))} ${vat.incl} · ${eur(monthlyHt * months)} ${vat.excl} sur ${months} mois`}
          </span>
          <dl className="mt-2 grid grid-cols-2 gap-3 border-t border-ink-2 pt-4 text-sm">
            <div><dt className="text-muted-dark">Km / mois</dt><dd className="font-display text-xl font-extrabold">~{nf.format(kmMonth)}</dd></div>
            <div><dt className="text-muted-dark">Contacts / mois</dt><dd className="font-display text-xl font-extrabold">~{nf.format(kmMonth * props.contactsPerKm)}</dd></div>
            <div><dt className="text-muted-dark">Coût / 1 000 contacts</dt><dd className="font-display text-xl font-extrabold">{kmMonth ? eur(Math.round((monthlyHt / (kmMonth * props.contactsPerKm)) * 1000)) : "—"}</dd></div>
            <div><dt className="text-muted-dark">Zones</dt><dd className="font-semibold">{cities.join(", ") || "—"}</dd></div>
          </dl>
          <p className="text-xs text-muted-dark">Estimation : {props.contactsPerKm} personnes exposées par km en ville, {picked.length ? "km habituels des véhicules choisis" : "450 km/semaine par véhicule"}.</p>
        </div>
        <button type="submit" disabled={pending} className="btn btn-lg btn-primary font-bold disabled:opacity-60" data-testid="builder-save">
          {pending ? "Enregistrement…" : "Enregistrer et voir l'aperçu"}
        </button>
        <p className="text-center text-xs text-muted">Rien n&apos;est envoyé à ce stade : vous relisez la page client avant l&apos;envoi.</p>
      </aside>
    </form>
  );
}
