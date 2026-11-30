import type { Metadata } from "next";
import Link from "next/link";
import { todayBrussels } from "@/lib/format";
import { isLeadDue, LEAD_KM_RANGES, LEAD_SECTORS, LEAD_STATUS, LEAD_STATUSES, labelOf, sourceLabel } from "@/lib/owner-leads";
import { PLACEMENT_IDS, PLACEMENT_LABEL, VEHICLE_TYPES, colorLabel, placementLabels, vehicleTypeLabel } from "@/lib/vehicle-options";
import { Empty, Flash, PageHead, Pill, Section, Stat, dateFr, dateTimeFr } from "../ui";
import { listOptOuts } from "@/lib/optouts";
import { updateOwnerLead } from "./actions";
import { applyFilters, filtersQuery, loadLeads, readFilters, sourceOptions, type OwnerLead } from "./filters";

export const metadata: Metadata = { title: "Candidats propriétaires" };
export const dynamic = "force-dynamic";

/** Conversion par vague d'e-mails (utm_campaign) : combien de candidats, combien sont allés jusqu'au compte. */
function byCampaign(leads: OwnerLead[]) {
  const map = new Map<string, { n: number; account: number; validated: number }>();
  for (const l of leads) {
    const key = l.utmCampaign ?? (l.utmSource || l.ref ? "(sans campagne)" : "Direct");
    const row = map.get(key) ?? { n: 0, account: 0, validated: 0 };
    row.n += 1;
    if (l.status === "compte-cree" || l.status === "vehicule-valide") row.account += 1;
    if (l.status === "vehicule-valide") row.validated += 1;
    map.set(key, row);
  }
  return [...map.entries()].sort((a, b) => b[1].n - a[1].n);
}

export default async function OwnerLeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const f = readFilters(sp);
  const ok = typeof sp.ok === "string" ? sp.ok.slice(0, 200) : undefined;
  const err = typeof sp.err === "string" ? sp.err.slice(0, 200) : undefined;
  const today = todayBrussels();
  const [all, optouts] = await Promise.all([loadLeads(), listOptOuts()]);
  const opposed = new Set(optouts.map((o) => o.email));
  const rows = applyFilters(all, f);
  const count = (st: string) => all.filter((l) => l.status === st).length;
  const due = all.filter((l) => isLeadDue(l, today)).length;
  const campaigns = byCampaign(all);
  const keep = filtersQuery(f).slice(1);

  const tabs = [
    { key: "", label: "En cours", n: all.filter((l) => l.status !== "ecarte").length },
    ...LEAD_STATUSES.map((st) => ({ key: st, label: LEAD_STATUS[st].label, n: count(st) })),
    { key: "tous", label: "Tous", n: all.length },
  ];

  return (
    <>
      <PageHead
        eyebrow="Offre"
        title="Candidats propriétaires"
        actions={
          <a href={`/admin/candidats/export${filtersQuery(f)}`} className="btn btn-outline-dark" data-testid="leads-export">
            Exporter en CSV
          </a>
        }
      >
        Les pré-inscriptions du formulaire de /proprietaires, sans compte. Appelez les nouveaux, notez la suite, et voyez quelle vague d&apos;e-mails a
        converti. Un candidat qui crée son compte avec la même adresse passe seul à «&nbsp;Compte créé&nbsp;».
      </PageHead>
      <Flash ok={ok} err={err} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat tone="signal" label="Nouveaux à appeler" value={count("nouveau")} href="/admin/candidats?statut=nouveau" />
        <Stat label="À recontacter aujourd'hui" value={due} hint="Date du prochain contact atteinte" />
        <Stat label="Comptes créés" value={count("compte-cree") + count("vehicule-valide")} hint={`${all.length} candidat(s) au total`} />
        <Stat tone="dark" label="Véhicules validés" value={count("vehicule-valide")} />
      </div>

      <div className="flex flex-col gap-3">
        <nav aria-label="Filtrer par statut" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {tabs.map((t) => {
            const active = f.statut === t.key;
            return (
              <Link
                key={t.key || "open"}
                href={`/admin/candidats${filtersQuery({ ...f, statut: t.key as typeof f.statut })}`}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap ${active ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink"}`}
                data-testid={`leads-tab-${t.key || "open"}`}
              >
                {t.label}
                <span className={`tabular-nums ${active ? "text-paper" : "text-muted"}`}>{t.n}</span>
              </Link>
            );
          })}
        </nav>
        <form className="flex flex-wrap items-end gap-2" role="search" data-testid="leads-filters">
          {f.statut && <input type="hidden" name="statut" value={f.statut} />}
          <label className="label text-sm">
            Secteur
            <select name="secteur" defaultValue={f.secteur} className="field min-h-10 text-sm">
              <option value="">Tous</option>
              {LEAD_SECTORS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
          <label className="label text-sm">
            Type
            <select name="type" defaultValue={f.type} className="field min-h-10 text-sm" data-testid="leads-type">
              <option value="">Tous</option>
              {VEHICLE_TYPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
          <label className="label text-sm">
            Emplacement accepté
            <select name="emplacement" defaultValue={f.emplacement} className="field min-h-10 text-sm" data-testid="leads-placement">
              <option value="">Tous</option>
              {PLACEMENT_IDS.map((id) => <option key={id} value={id}>{PLACEMENT_LABEL[id]}</option>)}
            </select>
          </label>
          <label className="label text-sm">
            Commune
            <input name="commune" defaultValue={f.commune} placeholder="ex. Liège, 1070" className="field min-h-10 w-44 text-sm" />
          </label>
          <label className="label text-sm">
            Source
            <select name="source" defaultValue={f.source} className="field min-h-10 max-w-64 text-sm" data-testid="leads-source">
              <option value="">Toutes</option>
              {sourceOptions(all).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <button className="btn btn-dark min-h-10 px-4 text-sm">Filtrer</button>
          {(f.secteur || f.commune || f.source || f.type || f.emplacement) && (
            <Link href={`/admin/candidats${filtersQuery({ ...f, secteur: "", commune: "", source: "", type: "", emplacement: "" })}`} className="min-h-10 px-2 text-sm font-semibold leading-10 underline">
              Effacer
            </Link>
          )}
        </form>
      </div>

      <Section title={`${rows.length} candidat${rows.length > 1 ? "s" : ""}`}>
        {rows.length === 0 ? (
          <Empty>{all.length === 0 ? "Aucune pré-inscription pour l'instant. Le lien à mettre dans les e-mails : /proprietaires?utm_source=email&utm_campaign=…#inscription" : "Aucun candidat dans ce filtre."}</Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-line-soft" data-testid="leads-list">
            {rows.map((l) => {
              const late = isLeadDue(l, today) && l.nextContactOn !== today;
              const isDue = l.nextContactOn === today;
              return (
                <li key={l.id} id={`c-${l.id}`} className="grid scroll-mt-6 gap-4 py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" data-testid="lead-row">
                  <div className="flex min-w-0 flex-col gap-1.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-base">{l.fullName}</strong>
                      {l.company && <span className="text-muted">· {l.company}</span>}
                      <Pill cls={LEAD_STATUS[l.status].cls} testId="lead-status">{LEAD_STATUS[l.status].label}</Pill>
                      {opposed.has(l.email.toLowerCase()) && <Pill cls="bg-danger-soft text-danger" testId="lead-optout">Liste d&apos;opposition</Pill>}
                    </div>
                    <div className="flex flex-wrap gap-x-3">
                      <a href={`tel:${l.phone}`} className="font-semibold underline">{l.phone}</a>
                      <a href={`mailto:${l.email}`} className="underline">{l.email}</a>
                    </div>
                    <div>
                      {l.vehicleCount} × {vehicleTypeLabel(l.vehicleType).toLowerCase()} · {labelOf(LEAD_KM_RANGES, l.kmPerDay)} par jour ·{" "}
                      {labelOf(LEAD_SECTORS, l.sector)} · <strong>{l.locality}</strong>
                    </div>
                    {/* Véhicule décrit à l'inscription (absent des fiches reçues avant l'inscription par emplacements). */}
                    {(l.vehicleMake || l.vehicleModel) && (
                      <div data-testid="lead-vehicle">
                        <strong>{[l.vehicleMake, l.vehicleModel].filter(Boolean).join(" ")}</strong>
                        {l.vehicleColor ? ` · ${colorLabel(l.vehicleColor).toLowerCase()}` : ""}
                      </div>
                    )}
                    {l.placements && l.placements.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5" data-testid="lead-placements">
                        <span className="text-muted">Flocage accepté&nbsp;:</span>
                        {placementLabels(l.placements, l.vehicleType).map((p) => <span key={p} className="tag bg-concrete text-ink">{p}</span>)}
                      </div>
                    )}
                    <div className="text-muted">
                      Reçu le {dateFr(l.createdAt, { day: "numeric", month: "short", year: "numeric" })} · Source&nbsp;: <span className="font-semibold text-ink" data-testid="lead-source">{sourceLabel(l)}</span>
                    </div>
                    {l.events.length > 0 && (
                      <details className="text-muted" data-testid="lead-events">
                        <summary className="cursor-pointer font-semibold">Journal automatique ({l.events.length})</summary>
                        <ul className="mt-1 flex flex-col gap-1 border-l-2 border-line pl-3 text-xs">
                          {[...l.events].reverse().map((e, i) => (
                            <li key={`${e.at}-${i}`} className="break-words">
                              {dateTimeFr(new Date(e.at))} · {e.text}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {l.providerId && (
                      <Link href={`/admin/proprietaires/${l.providerId}`} className="self-start font-semibold text-brand underline">
                        Voir la fiche propriétaire
                      </Link>
                    )}
                    {l.nextContactOn && (
                      <div className={late ? "font-semibold text-danger" : isDue ? "font-semibold text-brand" : "text-muted"}>
                        Prochain contact&nbsp;: {late ? "en retard, " : isDue ? "aujourd'hui, " : ""}
                        {dateFr(l.nextContactOn, { day: "numeric", month: "short" })}
                      </div>
                    )}
                  </div>
                  <form action={updateOwnerLead} className="flex flex-col gap-2" data-testid="lead-update">
                    <input type="hidden" name="leadId" value={l.id} />
                    <input type="hidden" name="filters" value={keep} />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="label text-sm">
                        Statut
                        <select name="status" defaultValue={l.status} className="field min-h-10 text-sm">
                          {LEAD_STATUSES.map((st) => <option key={st} value={st}>{LEAD_STATUS[st].label}</option>)}
                        </select>
                      </label>
                      <label className="label text-sm">
                        Prochain contact
                        <input type="date" name="nextContactOn" defaultValue={l.nextContactOn ?? ""} className="field min-h-10 text-sm" />
                      </label>
                    </div>
                    <label className="label text-sm">
                      Note
                      <textarea name="note" rows={2} defaultValue={l.note ?? ""} maxLength={4000} placeholder="ex. rappeler après 17 h, 2 camionnettes Renault Master" className="field resize-y py-2 text-sm" />
                    </label>
                    <button className="btn btn-outline-dark min-h-9 self-start px-3 text-sm">Enregistrer</button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title="Par vague d'e-mails" description="Regroupé par utm_campaign. « Comptes » compte les candidats passés à « Compte créé » ou « Véhicule validé ».">
        {campaigns.length === 0 ? (
          <p className="text-sm text-muted">Rien à afficher pour l&apos;instant.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm" data-testid="leads-campaigns">
              <thead>
                <tr className="text-left text-muted"><th className="py-2">Campagne</th><th className="text-right">Candidats</th><th className="text-right">Comptes</th><th className="text-right">Véhicules validés</th></tr>
              </thead>
              <tbody>
                {campaigns.map(([name, c]) => (
                  <tr key={name} className="border-t border-line-soft">
                    <td className="py-2.5 font-semibold">{name}</td>
                    <td className="text-right tabular-nums">{c.n}</td>
                    <td className="text-right tabular-nums">{c.account}</td>
                    <td className="text-right tabular-nums">{c.validated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      <Section
        title="Liste d'opposition"
        id="opposition"
        description="Adresses désinscrites via /desinscription : plus aucun e-mail commercial (art. XII.13 CDE). Croisez tout fichier de prospection avec cette liste avant un envoi."
        actions={<a href="/admin/candidats/opposition" className="btn btn-outline-dark min-h-10 px-3 text-sm" data-testid="optouts-export">Exporter en CSV</a>}
      >
        {optouts.length === 0 ? (
          <p className="text-sm text-muted">Aucune désinscription pour l&apos;instant.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm" data-testid="optouts-table">
              <thead>
                <tr className="text-left text-muted"><th className="py-2">E-mail</th><th>Demande</th><th>Source</th><th>Accusé de réception</th></tr>
              </thead>
              <tbody>
                {optouts.slice(0, 200).map((o) => (
                  <tr key={o.email} className="border-t border-line-soft">
                    <td className="py-2.5 font-semibold">{o.email}</td>
                    <td>{dateFr(o.createdAt, { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td>{o.source === "lien" ? "Lien de l'e-mail" : "Formulaire"}</td>
                    <td>{o.ackSentAt ? dateFr(o.ackSentAt, { day: "numeric", month: "short", year: "numeric" }) : <span className="text-danger">Non envoyé</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {optouts.length > 200 && <p className="pt-2 text-sm text-muted">{optouts.length} adresses au total : l&apos;export CSV contient la liste complète.</p>}
          </div>
        )}
      </Section>
    </>
  );
}
