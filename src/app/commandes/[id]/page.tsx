import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CheckIcon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { COMPANY, DEMO_MODE, STRIPE_CONFIGURED, exclAndIncl, vatTerms } from "@/lib/config";
import { markCampaignPaid } from "@/lib/contracts";
import { getDb, schema as s } from "@/lib/db";
import { frDay } from "@/lib/format";
import { PLANS, euro, orderTotals } from "@/lib/plans";
import { stripe } from "@/lib/stripe";
import { startPayment, uploadArtwork } from "../actions";
import { WRAP_STATUS } from "@/lib/wrapping";

export const metadata: Metadata = { title: "Ma commande" };
export const dynamic = "force-dynamic";

type StepState = "done" | "current" | "todo";

function StepRow({ n, title, state, children }: { n: number; title: string; state: StepState; children?: React.ReactNode }) {
  return (
    <li className={`flex gap-4 rounded-lg border p-5 ${state === "current" ? "border-brand bg-brand-soft" : "border-line bg-paper"}`}>
      <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg font-display text-lg font-extrabold ${state === "done" ? "bg-ok text-white" : state === "current" ? "bg-brand text-paper" : "bg-line-soft text-muted"}`}>
        {state === "done" ? <CheckIcon size={20} /> : n}
      </span>
      <div className="flex flex-1 flex-col gap-2">
        <strong className={`text-lg ${state === "todo" ? "text-muted" : ""}`}>{title}</strong>
        {children}
      </div>
    </li>
  );
}

export default async function CommandePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paiement?: string; session_id?: string; visuels?: string }> }) {
  const { id } = await params;
  const { paiement, session_id, visuels } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=/commandes/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const where = user.role === "admin" ? eq(s.campaigns.id, id) : and(eq(s.campaigns.id, id), eq(s.campaigns.brandId, user.brandId ?? "00000000-0000-0000-0000-000000000000"));
  let camp = await db.query.campaigns.findFirst({ where, with: { brand: true } });
  if (!camp || !camp.plan) notFound();

  // Retour de Stripe : on vérifie la session nous-mêmes (le webhook fait de même en parallèle).
  if (paiement === "ok" && session_id && STRIPE_CONFIGURED && camp.paymentStatus !== "paye") {
    const sess = await stripe().checkout.sessions.retrieve(session_id);
    if (sess.metadata?.campaign_id === camp.id && sess.payment_status === "paid") {
      await markCampaignPaid(camp.id, { stripeSubscriptionId: typeof sess.subscription === "string" ? sess.subscription : sess.subscription?.id, stripeCheckoutSessionId: sess.id });
      camp = (await db.query.campaigns.findFirst({ where, with: { brand: true } }))!;
    }
  }

  const contract = await db.query.contracts.findFirst({ where: and(eq(s.contracts.campaignId, camp.id), eq(s.contracts.kind, "marque")) });
  const plan = PLANS[camp.plan ?? "essentiel"];
  const t = orderTotals({ ...plan, monthlyPriceCents: camp.monthlyPriceCents ?? plan.monthlyPriceCents }, camp.vehicleCount, camp.months);
  const signed = contract?.status === "signe";
  const paid = camp.paymentStatus === "paye";
  const live = camp.status === "active" || camp.status === "terminee";
  const fleet = await db
    .select({ l: s.campaignVehicles, v: s.vehicles })
    .from(s.campaignVehicles)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
    .where(eq(s.campaignVehicles.campaignId, camp.id));
  const posedCount = fleet.filter((f) => f.l.wrapStatus === "pose" || f.l.wrapStatus === "retire").length;

  return (
    <>
      <SiteHeader />
      <main className="container-page flex flex-wrap items-start gap-8 pt-12 pb-24">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="eyebrow text-brand">Commande {camp.contractRef}</span>
            <h1 className="h-display text-[clamp(30px,3.6vw,46px)] leading-[1.05]">{live ? "Votre campagne roule." : signed && paid ? "Merci ! Nous préparons vos véhicules." : "Plus que quelques minutes."}</h1>
          </div>

          {paiement === "annule" && <p className="rounded-lg bg-danger-soft p-3 text-sm font-semibold text-danger">Paiement interrompu : vous pouvez le relancer ci-dessous.</p>}
          {paiement === "indisponible" && (
            <p className="rounded-lg bg-danger-soft p-3 text-sm font-semibold text-danger">
              La formule {plan.name} n&apos;est pas encore disponible : cette commande ne peut pas être payée. Écrivez-nous à {COMPANY.email}, nous vous
              proposons la formule {PLANS.essentiel.name}.
            </p>
          )}
          {paiement === "virement" && (
            <p className="rounded-lg bg-brand-soft p-3 text-sm text-brand">Le paiement en ligne n&apos;est pas encore activé : nous vous envoyons la facture par e-mail, à régler par virement.</p>
          )}

          <ol className="flex flex-col gap-3">
            <StepRow n={1} title="Signer le contrat" state={signed ? "done" : contract?.status === "a-signer" ? "current" : "todo"}>
              {contract && (
                <div className="flex flex-wrap items-center gap-3">
                  {contract.status === "a-signer" && <Link href={`/contrats/${contract.id}/signer`} prefetch={false} className="btn btn-dark">Lire et signer</Link>}
                  {contract.status === "refuse" && <span className="font-semibold text-danger">Signature refusée. Contactez-nous à {COMPANY.email}.</span>}
                  <a href={`/contrats/${contract.id}/pdf`} className="text-sm font-semibold text-brand underline">{signed ? "Télécharger le contrat signé" : "Voir le contrat (PDF)"}</a>
                  {signed && contract.signedAt && <span className="text-sm text-muted">Signé le {contract.signedAt.toLocaleDateString("fr-BE")}</span>}
                </div>
              )}
            </StepRow>
            <StepRow n={2} title="Payer le premier mois" state={paid ? "done" : signed ? "current" : "todo"}>
              {signed && !paid && camp.status === "a-payer" && (
                <form action={startPayment} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="campaignId" value={camp.id} />
                  <button className="btn btn-primary font-bold">
                    {STRIPE_CONFIGURED ? `Payer ${euro(t.monthlyTtc)} / mois` : DEMO_MODE ? "Payer (démonstration)" : "Recevoir la facture"}
                  </button>
                  <span className="text-sm text-muted">Carte, Bancontact ou domiciliation SEPA · résiliable à l&apos;échéance</span>
                </form>
              )}
              {paid && camp.paidAt && <span className="text-sm text-muted">Paiement reçu le {camp.paidAt.toLocaleDateString("fr-BE")}. Prélèvement mensuel automatique.</span>}
            </StepRow>
            <StepRow n={3} title="Flocage et installation du suivi" state={live ? "done" : signed && paid ? "current" : "todo"}>
              <div id="flocage" className="flex scroll-mt-6 flex-col gap-3 text-sm">
                {signed && paid && !live && (
                  <span>
                    Nous plaçons les véhicules et envoyons notre floqueur.
                    {camp.wrapDeadline && <> Pose au plus tard le <strong>{frDay(camp.wrapDeadline, { day: "numeric", month: "long" })}</strong>.</>}
                    {camp.vehicleCount > 0 && <> · {posedCount}/{camp.vehicleCount} véhicule{camp.vehicleCount > 1 ? "s" : ""} floqué{posedCount > 1 ? "s" : ""}.</>}
                  </span>
                )}
                {fleet.length > 0 && (
                  <ul className="flex flex-col gap-2">
                    {fleet.map(({ l, v }) => (
                      <li key={v.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper p-2.5">
                        <strong>{v.model}</strong>
                        <span className="text-muted">{v.city}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${WRAP_STATUS[l.wrapStatus].cls}`}>{WRAP_STATUS[l.wrapStatus].label}</span>
                        {l.wrapStatus === "planifie" && l.wrapScheduledAt && <span className="text-muted">le {l.wrapScheduledAt.toLocaleDateString("fr-BE", { day: "numeric", month: "long", timeZone: "Europe/Brussels" })}</span>}
                        {l.wrapPhotoKeys.slice(0, 4).map((k) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <a key={k} href={`/fichiers/${k}`} target="_blank"><img src={`/fichiers/${k}`} alt={`Photo de pose, ${v.model}`} className="size-12 rounded-[4px] object-cover" /></a>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
                {!live && signed && (
                  <div className="flex flex-col gap-2 rounded-lg border border-line bg-paper p-3">
                    <strong>Vos visuels</strong>
                    {camp.artworkKeys.length > 0 ? (
                      <ul className="flex flex-wrap gap-2">
                        {camp.artworkKeys.map((k) => <li key={k}><a href={`/fichiers/${k}`} className="underline">{k.split("/").pop()}</a></li>)}
                      </ul>
                    ) : (
                      <span className="text-muted">Logo vectoriel (AI, PDF, SVG en PDF) et visuel souhaité. Notre graphiste vous envoie une maquette à valider.</span>
                    )}
                    {visuels === "ok" && <span role="status" className="font-semibold text-ok">Fichiers bien reçus, merci !</span>}
                    {visuels && visuels !== "ok" && <span role="alert" className="font-semibold text-danger">{visuels}</span>}
                    <form action={uploadArtwork} className="flex flex-wrap items-center gap-2" data-testid="artwork-form">
                      <input type="hidden" name="campaignId" value={camp.id} />
                      <input type="file" name="files" multiple required accept=".pdf,.ai,.eps,.png,.jpg,.jpeg,.webp,.zip,application/pdf,image/png,image/jpeg,image/webp,application/zip,application/postscript" className="max-w-full text-sm" data-testid="artwork-input" />
                      <button className="btn btn-dark min-h-10 px-4 text-sm">Envoyer</button>
                    </form>
                    <span className="text-xs text-muted">25 Mo max par fichier. Plus lourd ? <a href={`mailto:${COMPANY.email}?subject=Visuels ${camp.contractRef}`} className="underline">Envoyez un lien de téléchargement</a>.</span>
                  </div>
                )}
              </div>
            </StepRow>
            <StepRow n={4} title="Campagne en route" state={live ? "current" : "todo"}>
              {live && <Link href="/marque" className="btn btn-dark self-start">Ouvrir le tableau de bord</Link>}
            </StepRow>
          </ol>
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 rounded-lg bg-ink p-6 text-paper">
          <h2 className="font-display text-xl font-extrabold">{camp.brand.name}</h2>
          {[
            ["Formule", plan.name],
            ["Suivi", plan.trackingLabel],
            ["Véhicules", `${camp.vehicleCount} · ${(camp.vehicleMix ?? "").toLowerCase()}`],
            ["Zones", camp.cities.join(", ")],
            ["Durée", `${camp.months} mois`],
            ["Par mois", exclAndIncl(euro(t.monthlyHt), euro(t.monthlyTtc))],
            ...(vatTerms().notice ? [["TVA", vatTerms().notice!]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-[#2F333B] pb-2.5 text-sm">
              <span className="text-line">{k}</span>
              <span className="text-right font-bold">{v}</span>
            </div>
          ))}
          {camp.preferredVehicleCodes.length > 0 && <span className="text-xs text-line">Véhicules souhaités : {camp.preferredVehicleCodes.join(", ")}</span>}
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
