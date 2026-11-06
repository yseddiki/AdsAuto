import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { PlateTag } from "@/components/vehicle-card";
import { getDb, schema as s } from "@/lib/db";
import { providerDocumentsForAdmin } from "@/lib/documents";
import { Flash, PageHead, Pill, Section, dateFr } from "../../ui";
import { DocumentCard } from "../document-card";

export const metadata: Metadata = { title: "Fiche propriétaire" };
export const dynamic = "force-dynamic";

const VEHICLE_STATUS: Record<string, { label: string; cls: string }> = {
  disponible: { label: "Disponible", cls: "bg-ok-soft text-ok" },
  "en-campagne": { label: "En campagne", cls: "bg-brand-soft text-brand" },
  bientot: { label: "Bientôt libre", cls: "bg-line-soft text-muted" },
  "en-verification": { label: "À vérifier", cls: "bg-danger-soft text-danger" },
  refuse: { label: "Refusé", cls: "bg-line-soft text-muted" },
};

export default async function AdminOwner({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { id } = await params;
  const { ok, err } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const p = await db.query.providers.findFirst({ where: eq(s.providers.id, id), with: { user: true } });
  if (!p) notFound();
  const { vehicles, slots, summary, reviewers } = await providerDocumentsForAdmin(p.id);
  const back = `/admin/proprietaires/${p.id}`;
  const identity = slots[0]!;

  return (
    <>
      <PageHead
        eyebrow="Propriétaire"
        title={`${p.firstName} ${p.lastName}`}
        actions={<Link href="/admin/proprietaires" className="btn btn-outline-dark min-h-10 px-4 text-sm">Tous les propriétaires</Link>}
      >
        {p.company ? `${p.company} · ` : ""}inscrit le {dateFr(p.createdAt)} · {summary.verified} / {summary.total} documents vérifiés
      </PageHead>
      <Flash ok={ok?.slice(0, 200)} err={err?.slice(0, 300)} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Section title="Identité et contact">
          <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-2.5 text-sm">
            <dt className="text-muted">Prénom</dt><dd className="font-semibold">{p.firstName}</dd>
            <dt className="text-muted">Nom</dt><dd className="font-semibold">{p.lastName}</dd>
            <dt className="text-muted">Entreprise</dt><dd>{p.company ?? "—"}</dd>
            <dt className="text-muted">E-mail</dt><dd><a href={`mailto:${p.email}`} className="link">{p.email}</a></dd>
            <dt className="text-muted">Téléphone</dt><dd>{p.phone ? <a href={`tel:${p.phone}`} className="link">{p.phone}</a> : "—"}</dd>
            <dt className="text-muted">Compte</dt>
            <dd>{p.user ? <>Inscrit ({p.user.email}){p.user.email.toLowerCase() !== p.email.toLowerCase() ? " · adresse de connexion différente" : ""}</> : "Sans compte (ajouté par Ads Auto)"}</dd>
          </dl>
        </Section>

        <Section title="Véhicules" description={vehicles.length ? `${vehicles.length} véhicule${vehicles.length > 1 ? "s" : ""}` : undefined}>
          {vehicles.length === 0 ? (
            <p className="text-sm text-muted">Aucun véhicule inscrit.</p>
          ) : (
            <ul className="flex flex-col">
              {vehicles.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3 first:border-0 first:pt-0">
                  <Link href={`/admin/vehicules/${v.code}`} className="flex items-center gap-3 hover:underline">
                    <PlateTag code={v.code} />
                    <span><strong>{v.model}</strong>{v.plate ? <span className="text-muted"> · {v.plate}</span> : null}</span>
                  </Link>
                  <Pill cls={VEHICLE_STATUS[v.status]!.cls}>{VEHICLE_STATUS[v.status]!.label}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section
        title="Documents"
        id="documents"
        description="Aperçus réservés à Ads Auto. La pièce d'identité est supprimée du stockage dès votre décision (ou 30 jours après l'envoi) ; un document refusé aussi. Le propriétaire est prévenu par e-mail."
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-bold tracking-[0.04em] text-muted uppercase">Personne</h3>
          <DocumentCard slot={identity} back={back} reviewers={reviewers} />
        </div>
        {vehicles
          .filter((v) => v.status !== "refuse")
          .map((v) => (
            <div key={v.id} className="flex flex-col gap-3">
              <h3 className="text-sm font-bold tracking-[0.04em] text-muted uppercase">{v.code} · {v.model}{v.plate ? ` · ${v.plate}` : ""}</h3>
              <div className="grid gap-3 xl:grid-cols-2">
                {slots.filter((x) => x.vehicle?.id === v.id).map((x) => <DocumentCard key={x.kind} slot={x} back={back} reviewers={reviewers} />)}
              </div>
            </div>
          ))}
      </Section>
    </>
  );
}
