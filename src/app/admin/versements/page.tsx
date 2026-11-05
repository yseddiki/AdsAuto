import type { Metadata } from "next";
import Link from "next/link";
import { frDay, todayBrussels } from "@/lib/format";
import { computePayouts, listPayouts, monthEnd, monthStart, previousMonth } from "@/lib/payouts";
import { generatePayoutsAction, markPayoutPaidAction } from "../actions";
import { Empty, Flash, PageHead, Pill, Section, Stat, dateFr, money } from "../ui";

export const metadata: Metadata = { title: "Versements" };
export const dynamic = "force-dynamic";

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<{ mois?: string; ok?: string; err?: string }> }) {
  const { mois, ok, err } = await searchParams;
  const current = monthStart();
  const month = mois && /^\d{4}-\d{2}-01$/.test(mois) ? mois : previousMonth(current);
  const finished = monthEnd(month) < todayBrussels();
  const [due, recorded, open] = await Promise.all([computePayouts(month), listPayouts(month), listPayouts()]);
  const toPay = open.filter((r) => r.p.status === "a-payer");
  const recordedKeys = new Set(recorded.map((r) => `${r.p.campaignId}|${r.p.vehicleId}`));
  const notRecorded = due.filter((d) => !recordedKeys.has(`${d.campaignId}|${d.vehicleId}`));
  const months = Array.from({ length: 6 }, (_, i) => {
    let m = current;
    for (let k = 0; k < i; k++) m = previousMonth(m);
    return m;
  });

  return (
    <>
      <PageHead eyebrow="Propriétaires" title="Versements">
        Chaque mois, chaque propriétaire reçoit le montant fixé dans sa convention, au prorata des jours où son véhicule a roulé floqué.
      </PageHead>
      <Flash ok={ok} err={err} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <Stat tone={toPay.length ? "signal" : "default"} label="À virer (tous mois)" value={money(toPay.reduce((a, r) => a + r.p.amountCents, 0))} hint={`${toPay.length} versement(s)`} />
        <Stat label={`Dû pour ${frDay(month, { month: "long" })}`} value={money(due.reduce((a, d) => a + d.amountCents, 0))} hint={`${due.length} véhicule(s)${finished ? "" : " · mois en cours"}`} />
        <Stat tone="dark" label="Déjà versé ce mois-là" value={money(recorded.filter((r) => r.p.status === "paye").reduce((a, r) => a + r.p.amountCents, 0))} />
      </div>

      <nav aria-label="Choisir le mois" className="flex flex-wrap gap-1.5">
        {months.map((m) => (
          <Link key={m} href={`/admin/versements?mois=${m}`} aria-current={m === month ? "page" : undefined} className={`flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold capitalize ${m === month ? "border-asphalt bg-asphalt text-surface" : "border-line bg-raised hover:border-asphalt"}`}>
            {frDay(m, { month: "long", year: "numeric" })}
          </Link>
        ))}
      </nav>

      <Section
        title={`Versements de ${frDay(month, { month: "long", year: "numeric" })}`}
        actions={
          notRecorded.length > 0 && finished ? (
            <form action={generatePayoutsAction}>
              <input type="hidden" name="month" value={month} />
              <button className="btn btn-signal font-bold" data-testid="payouts-generate">Préparer {notRecorded.length} versement(s)</button>
            </form>
          ) : undefined
        }
        description={finished ? undefined : "Mois en cours : montants provisoires, à préparer une fois le mois terminé."}
      >
        {recorded.length === 0 && due.length === 0 ? (
          <Empty>Aucun véhicule floqué en campagne ce mois-là.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm" data-testid="payouts-table">
              <thead><tr className="text-left text-muted"><th className="py-2">Propriétaire</th><th>Véhicule · campagne</th><th>Jours</th><th>Montant</th><th>Statut</th><th /></tr></thead>
              <tbody>
                {recorded.map(({ p, provider, vehicle, brand, campaign }) => (
                  <tr key={p.id} className="border-t border-line-soft align-top">
                    <td className="py-3"><strong>{provider.company ?? `${provider.firstName} ${provider.lastName}`}</strong><div className="text-muted">{provider.email}</div></td>
                    <td className="py-3">{vehicle.code} · {vehicle.model}<div className="text-muted">{brand.name} · {campaign.contractRef}</div></td>
                    <td className="py-3 tabular-nums">{p.days}</td>
                    <td className="py-3 font-bold tabular-nums">{money(p.amountCents)}</td>
                    <td className="py-3">{p.status === "paye" ? <Pill cls="bg-route-soft text-route">Payé le {dateFr(p.paidAt, { day: "numeric", month: "short" })}</Pill> : <Pill cls="bg-signal-soft text-signal-ink">À virer</Pill>}{p.paymentRef && <div className="text-xs text-muted">{p.paymentRef}</div>}</td>
                    <td className="py-3">
                      {p.status === "a-payer" && (
                        <form action={markPayoutPaidAction} className="flex gap-1.5">
                          <input type="hidden" name="payoutId" value={p.id} />
                          <input type="hidden" name="month" value={month} />
                          <label className="sr-only" htmlFor={`ref-${p.id}`}>Communication du virement</label>
                          <input id={`ref-${p.id}`} name="ref" placeholder="Communication" defaultValue={`Adsmove ${campaign.contractRef} ${month.slice(0, 7)}`} className="field min-h-9 w-52 py-1 text-sm" />
                          <button className="btn btn-dark min-h-9 px-3 text-sm">Viré</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
                {notRecorded.map((d) => (
                  <tr key={`${d.campaignId}-${d.vehicleId}`} className="border-t border-line-soft align-top text-muted">
                    <td className="py-3"><strong className="text-asphalt">{d.provider}</strong><div>{d.providerEmail}</div></td>
                    <td className="py-3">{d.vehicle}<div>{d.brand} · {d.contractRef}</div></td>
                    <td className="py-3 tabular-nums">{d.days}/{d.daysInMonth}</td>
                    <td className="py-3 tabular-nums">{money(d.amountCents)}<div className="text-xs">sur {money(d.monthlyCents)}/mois</div></td>
                    <td className="py-3"><Pill cls="bg-line-soft text-muted">{finished ? "À préparer" : "Provisoire"}</Pill></td>
                    <td />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
