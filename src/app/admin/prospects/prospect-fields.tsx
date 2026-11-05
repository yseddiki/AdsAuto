import { CITIES } from "@/lib/config";
import { SECTORS, SOURCES } from "@/lib/sales";

type P = Partial<{
  company: string;
  sector: string | null;
  city: string | null;
  contactName: string | null;
  contactRole: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  source: string;
  budgetCents: number | null;
  nextAction: string | null;
  nextActionOn: string | null;
  notes: string | null;
}>;

/** Champs d'une fiche prospect (création et modification). */
export function ProspectFields({ p = {}, compact = false }: { p?: P; compact?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <label className="label">
        Entreprise *
        <input name="company" required defaultValue={p.company ?? ""} className="field" autoComplete="organization" placeholder="ex. Boulangerie Dewaele" />
      </label>
      <label className="label">
        Secteur
        <select name="sector" defaultValue={p.sector ?? ""} className="field">
          <option value="">—</option>
          {SECTORS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="label">
        Ville
        <input name="city" list="prospect-cities" defaultValue={p.city ?? ""} className="field" placeholder="Bruxelles" />
        <datalist id="prospect-cities">
          {CITIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <label className="label">
        Contact
        <input name="contactName" defaultValue={p.contactName ?? ""} className="field" placeholder="Prénom Nom" />
      </label>
      <label className="label">
        Fonction
        <input name="contactRole" defaultValue={p.contactRole ?? ""} className="field" placeholder="ex. Responsable marketing" />
      </label>
      <label className="label">
        E-mail
        <input name="email" type="email" defaultValue={p.email ?? ""} className="field" />
      </label>
      <label className="label">
        Téléphone
        <input name="phone" type="tel" defaultValue={p.phone ?? ""} className="field" />
      </label>
      {!compact && (
        <>
          <label className="label">
            Site web
            <input name="website" defaultValue={p.website ?? ""} className="field" placeholder="https://" />
          </label>
          <label className="label">
            Origine
            <select name="source" defaultValue={p.source ?? "prospection"} className="field">
              {Object.entries(SOURCES).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </label>
          <label className="label">
            Budget mensuel estimé (€)
            <input name="budget" inputMode="decimal" defaultValue={p.budgetCents ? String(p.budgetCents / 100) : ""} className="field" placeholder="ex. 1500" />
          </label>
        </>
      )}
      <label className="label">
        Prochaine action
        <input name="nextAction" defaultValue={p.nextAction ?? ""} className="field" placeholder="ex. Appeler pour un rendez-vous" />
      </label>
      <label className="label">
        Le
        <input name="nextActionOn" type="date" defaultValue={p.nextActionOn ?? ""} className="field" />
      </label>
      {!compact && (
        <label className="label sm:col-span-2 xl:col-span-3">
          Notes
          <textarea name="notes" rows={3} defaultValue={p.notes ?? ""} className="field resize-y py-2.5" placeholder="Contexte, besoins, décideurs, objections…" />
        </label>
      )}
    </div>
  );
}
