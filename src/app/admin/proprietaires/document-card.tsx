import { DOC_KINDS, DOC_STATE_ADMIN, type DocSlot } from "@/lib/documents";
import { Pill, dateTimeFr } from "../ui";
import { reviewDocumentAction } from "./actions";

const REASONS = [
  "Numéro de registre national lisible : masquez-le et renvoyez le document.",
  "Document illisible ou flou.",
  "Document expiré.",
  "Le nom ne correspond pas au titulaire du véhicule.",
  "La plaque ne correspond pas au véhicule inscrit.",
  "Document incomplet : envoyez les deux faces.",
];

const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(n / 1024))} Ko`);

/** Un document attendu : état, aperçu (servi par /documents/<id>, admin seulement) et décision. */
export function DocumentCard({ slot, back, reviewers }: { slot: DocSlot; back: string; reviewers: Map<string, string> }) {
  const { kind, doc, state, vehicle } = slot;
  const st = DOC_STATE_ADMIN[state];
  const isId = kind === "piece-identite";
  const url = doc ? `/documents/${doc.id}` : null;
  const listId = `motifs-${doc?.id ?? kind}`;
  const testId = `admin-doc-${kind}${vehicle ? `-${vehicle.code}` : ""}`;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-line p-4" data-testid={testId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <strong>{DOC_KINDS[kind].label}{vehicle ? <span className="font-normal text-muted"> · {vehicle.code} {vehicle.plate ?? ""}</span> : null}</strong>
          {doc && (
            <span className="text-xs text-muted">
              Envoyé {dateTimeFr(doc.uploadedAt)} · {doc.contentType === "application/pdf" ? "PDF" : "image"} · {kb(doc.size)}
            </span>
          )}
        </div>
        <Pill cls={st.cls} testId={`${testId}-state`}>{st.label}</Pill>
      </div>

      {!doc && <p className="text-sm text-muted">Pas encore envoyé par le propriétaire.</p>}

      {doc && doc.status !== "a-verifier" && (
        <p className="text-sm">
          {doc.status === "verifie" ? "Vérifié" : "Refusé"}
          {doc.reviewedAt ? ` le ${dateTimeFr(doc.reviewedAt)}` : " automatiquement"}
          {doc.reviewedBy ? ` par ${reviewers.get(doc.reviewedBy) ?? "un administrateur"}` : ""}
          {doc.refusalReason ? <> · <span className="text-danger">{doc.refusalReason}</span></> : null}
          {doc.fileDeletedAt ? <span className="text-muted"> · fichier supprimé le {dateTimeFr(doc.fileDeletedAt)}</span> : null}
        </p>
      )}

      {doc?.fileKey && url && (
        <div className="flex flex-col gap-2">
          {doc.contentType === "application/pdf" ? (
            <object data={url} type="application/pdf" className="h-[480px] w-full rounded-[4px] border border-line bg-concrete" aria-label={`Aperçu : ${DOC_KINDS[kind].label}`}>
              <p className="p-4 text-sm">Aperçu indisponible dans ce navigateur. <a href={url} target="_blank" rel="noopener" className="link">Ouvrir le PDF</a></p>
            </object>
          ) : (
            // Aperçu privé : fichier servi après contrôle du rôle (pas de next/image, pas de cache).
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={`Aperçu : ${DOC_KINDS[kind].label}`} className="max-h-[480px] w-full rounded-[4px] border border-line bg-concrete object-contain" />
          )}
          <a href={url} target="_blank" rel="noopener" className="link self-start text-sm">Ouvrir dans un nouvel onglet</a>
        </div>
      )}

      {doc?.status === "a-verifier" && doc.fileKey && (
        <div className="flex flex-col gap-3 rounded-lg bg-concrete p-3">
          <p className="text-xs text-muted">
            {isId
              ? "Contrôlez que le nom correspond au titulaire du certificat d'immatriculation et que le numéro de registre national est masqué. Vérifier ou refuser supprime le fichier aussitôt."
              : "Contrôlez la plaque, le nom du titulaire et la validité. Vérifié : gardé pendant la collaboration. Refusé : fichier supprimé."}
          </p>
          <form action={reviewDocumentAction}>
            <input type="hidden" name="docId" value={doc.id} />
            <input type="hidden" name="back" value={back} />
            <button name="decision" value="verifie" className="btn btn-dark min-h-10 w-full px-4 text-sm sm:w-auto" data-testid={`${testId}-verify`}>
              Vérifier
            </button>
          </form>
          <form action={reviewDocumentAction} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="docId" value={doc.id} />
            <input type="hidden" name="back" value={back} />
            <label className="label min-w-0 flex-1 text-sm">
              Motif du refus (envoyé au propriétaire)
              <input name="reason" list={listId} required minLength={3} maxLength={500} className="field min-h-10 text-sm" placeholder="ex. Numéro de registre national lisible" />
            </label>
            <datalist id={listId}>{REASONS.map((r) => <option key={r} value={r} />)}</datalist>
            <button name="decision" value="refuse" className="btn btn-outline-dark min-h-10 px-4 text-sm" data-testid={`${testId}-refuse`}>
              Refuser
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
