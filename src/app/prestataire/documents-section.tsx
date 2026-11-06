import Link from "next/link";
import { CameraIcon, FileIcon } from "@/components/icons";
import { DOC_KINDS, DOC_STATE, ID_RETENTION_DAYS, documentSlots, listProviderDocuments, summarize, type DocSlot, type SlotVehicle } from "@/lib/documents";
import { deleteProviderDocument, uploadProviderDocument } from "./actions";
import { DocumentSubmit } from "./document-submit";

const day = (d: Date) => d.toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Brussels" });

/** « Mes documents » : pièce d'identité, puis certificat d'immatriculation et assurance de chaque véhicule. */
export async function DocumentsSection({ providerId, vehicles, ok, err }: { providerId: string; vehicles: SlotVehicle[]; ok?: string; err?: string }) {
  const slots = documentSlots(vehicles, await listProviderDocuments(providerId));
  const sum = summarize(slots);
  const identity = slots[0]!;
  const byVehicle = vehicles.filter((v) => v.status !== "refuse").map((v) => ({ v, slots: slots.filter((x) => x.vehicle?.id === v.id) }));
  const todo = sum.missing + sum.refused;

  return (
    <section id="documents" className="card flex scroll-mt-6 flex-col gap-5 rounded-lg p-5 sm:p-6" aria-labelledby="documents-title" data-testid="provider-documents">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="documents-title" className="font-display text-[22px] font-extrabold">Mes documents</h2>
          <span className="text-sm text-muted">{sum.verified} / {sum.total} vérifiés{todo ? ` · ${todo} à envoyer` : ""}</span>
        </div>
        <p className="text-sm text-muted">
          Ils nous servent à vérifier que vous êtes bien le titulaire (ou l&apos;utilisateur autorisé) du véhicule et qu&apos;il est assuré. Seule
          l&apos;équipe Ads Auto les voit : jamais les marques, jamais les floqueurs.{" "}
          <Link href="/confidentialite#documents" className="link">Ce que nous gardons et combien de temps</Link>
        </p>
      </div>

      {ok && (
        <p role="status" className="rounded-lg bg-ok-soft p-3 text-sm font-semibold text-ok">
          {ok === "supprime" ? "Document supprimé de nos serveurs." : "Document reçu : nous le vérifions sous 48 h et vous prévenons par e-mail."}
        </p>
      )}
      {err && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm font-semibold text-danger">{err}</p>}

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-bold tracking-[0.04em] text-muted uppercase">Vous</h3>
        <Slot slot={identity} />
      </div>

      {byVehicle.map(({ v, slots: vs }) => (
        <div key={v.id} className="flex flex-col gap-3">
          <h3 className="text-sm font-bold tracking-[0.04em] text-muted uppercase">
            {v.model}{v.plate ? ` · ${v.plate}` : ""} <span className="font-normal normal-case">({v.code})</span>
          </h3>
          {vs.map((x) => <Slot key={x.kind} slot={x} />)}
        </div>
      ))}
      {byVehicle.length === 0 && <p className="text-sm text-muted">Ajoutez un véhicule ci-dessous : vous pourrez ensuite envoyer son certificat d&apos;immatriculation et son attestation d&apos;assurance.</p>}
    </section>
  );
}

function Slot({ slot }: { slot: DocSlot }) {
  const { kind, doc, state, vehicle } = slot;
  const isId = kind === "piece-identite";
  const st = DOC_STATE[state];
  const canSend = state === "a-envoyer" || state === "refuse";
  const testId = `doc-${kind}${vehicle ? `-${vehicle.code}` : ""}`;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-line p-4" data-testid={testId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <strong>{DOC_KINDS[kind].label}</strong>
          <span className="text-[13px] text-muted">{DOC_KINDS[kind].hint}</span>
        </div>
        <span className={`tag ${st.cls}`} data-testid={`${testId}-state`}>{st.label}</span>
      </div>

      {doc && state === "refuse" && doc.refusalReason && (
        <p className="rounded-[4px] bg-danger-soft px-3 py-2 text-sm"><strong className="text-danger">Motif :</strong> {doc.refusalReason}</p>
      )}
      {doc && state === "a-verifier" && <p className="text-sm text-muted">Envoyé le {day(doc.uploadedAt)}. Vérification sous 48 h.</p>}
      {doc && state === "verifie" && (
        <p className="text-sm text-muted">
          Vérifié le {day(doc.reviewedAt ?? doc.uploadedAt)}.{isId ? " Le fichier a été supprimé de nos serveurs : nous gardons seulement la date du contrôle." : ""}
        </p>
      )}

      {isId && canSend && <IdentityNotice />}

      {canSend ? (
        <UploadForm kind={kind} vehicleId={vehicle?.id ?? null} label={state === "refuse" ? "Envoyer un nouveau document" : "Envoyer"} />
      ) : (
        doc?.fileKey && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <a href={`/documents/${doc.id}`} target="_blank" rel="noopener" className="btn btn-outline-dark min-h-11 px-4 text-sm">
                <FileIcon /> Voir le fichier
              </a>
              <form action={deleteProviderDocument}>
                <input type="hidden" name="docId" value={doc.id} />
                <DocumentSubmit label={isId ? "Retirer" : "Supprimer"} pendingLabel="Suppression…" variant="outline" />
              </form>
            </div>
            <details className="group rounded-lg bg-concrete p-3">
              <summary className="cursor-pointer text-sm font-semibold">Remplacer par un autre fichier</summary>
              <div className="mt-3 flex flex-col gap-3">
                {isId && <IdentityNotice />}
                <UploadForm kind={kind} vehicleId={vehicle?.id ?? null} label="Remplacer" />
              </div>
            </details>
          </div>
        )
      )}
    </article>
  );
}

/** Rappel obligatoire avant l'envoi d'une pièce d'identité belge (registre national : loi du 8 août 1983). */
function IdentityNotice() {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border-l-4 border-brand bg-brand-soft p-3 text-sm" data-testid="id-notice">
      <strong>Avant d&apos;envoyer : masquez le numéro de registre national</strong>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Le <strong>numéro de registre national</strong> (11 chiffres, au format 00.00.00-000.00) ne doit pas être lisible : nous n&apos;avons pas le
          droit de l&apos;utiliser. Cachez-le avec un papier au moment de la photo. Un document où il est lisible sera refusé et supprimé.
        </li>
        <li>Vous pouvez aussi masquer votre photo : nous n&apos;en avons pas besoin. Nom, prénom et date de validité suffisent.</li>
        <li>Nous comparons votre nom à celui du certificat d&apos;immatriculation, puis le fichier est supprimé : dès la vérification, et au plus tard {ID_RETENTION_DAYS} jours après l&apos;envoi.</li>
      </ul>
    </div>
  );
}

function UploadForm({ kind, vehicleId, label }: { kind: string; vehicleId: string | null; label: string }) {
  const isId = kind === "piece-identite";
  return (
    <form action={uploadProviderDocument} className="flex flex-col gap-3">
      <input type="hidden" name="kind" value={kind} />
      {vehicleId && <input type="hidden" name="vehicleId" value={vehicleId} />}
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-line bg-concrete p-4 text-center hover:border-ink">
        <CameraIcon size={24} />
        <span className="font-semibold">Prendre une photo ou choisir un fichier</span>
        <span className="text-xs text-muted">Photo (JPG, PNG, WEBP) ou PDF · 10 Mo maximum</span>
        <input type="file" name="file" accept="image/*,application/pdf" required className="w-full max-w-xs text-sm" />
      </label>
      {isId && (
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="masked" required className="mt-0.5 size-5 shrink-0 accent-ink" />
          <span>J&apos;ai masqué le numéro de registre national sur le document.</span>
        </label>
      )}
      <DocumentSubmit label={label} />
    </form>
  );
}
