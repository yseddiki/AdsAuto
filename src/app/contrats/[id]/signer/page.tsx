import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentUser } from "@/lib/auth";
import { DOCUSIGN_CONFIGURED } from "@/lib/config";
import { getContractFor, startDocusignSigning } from "@/lib/contracts";
import { SignForm } from "./sign-form";

export const metadata: Metadata = { title: "Signer le contrat" };
export const dynamic = "force-dynamic";

export default async function SignerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=/contrats/${id}/signer`);
  const c = await getContractFor(user, id);
  if (!c) notFound();
  const back = c.kind === "marque" ? `/commandes/${c.campaignId}` : "/prestataire";
  if (c.status !== "a-signer") redirect(back);

  // DocuSign configuré : on ouvre directement la signature DocuSign (intégrée, retour sur /contrats/[id]/retour).
  if (DOCUSIGN_CONFIGURED) {
    let url: string | null = null;
    let error: string | null = null;
    try {
      url = await startDocusignSigning(c);
    } catch (e) {
      console.error("[docusign]", e);
      error = "La signature DocuSign est momentanément indisponible. Réessayez dans quelques minutes.";
    }
    if (url) redirect(url);
    return (
      <>
        <SiteHeader />
        <main className="container-page py-16"><p className="rounded-xl bg-danger-soft p-4 font-semibold text-danger">{error}</p></main>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="container-page flex flex-wrap items-start gap-6 pt-10 pb-20">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-3">
          <span className="eyebrow text-signal-ink">Contrat {c.reference}</span>
          <h1 className="h-display text-[clamp(28px,3.4vw,42px)] leading-[1.05]">Relisez et signez</h1>
          <iframe src={`/contrats/${c.id}/pdf`} title={`Contrat ${c.reference}`} className="h-[70vh] min-h-[480px] w-full rounded-2xl border border-line bg-raised" />
          <a href={`/contrats/${c.id}/pdf`} className="text-sm font-semibold text-signal-ink underline">Ouvrir le PDF dans un nouvel onglet</a>
        </div>
        <div className="card sticky top-6 flex min-w-0 flex-[1_1_320px] flex-col gap-4 rounded-[20px] p-6">
          <h2 className="font-display text-xl font-extrabold">Signature électronique</h2>
          <p className="text-sm text-muted">
            Votre signature est enregistrée avec la date, l&apos;heure et votre adresse IP, et un certificat est ajouté au PDF signé.
          </p>
          <SignForm contractId={c.id} signerName={c.signerName} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
