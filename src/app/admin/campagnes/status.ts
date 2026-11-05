/** Libellés des statuts de campagne et de paiement (back-office). */
export const CAMPAIGN_STATUS: Record<string, { label: string; cls: string; step: number }> = {
  brouillon: { label: "Brouillon", cls: "bg-line-soft text-muted", step: 0 },
  "a-signer": { label: "Contrat à signer", cls: "bg-line-soft text-asphalt", step: 1 },
  "a-payer": { label: "À payer", cls: "bg-signal-soft text-signal-ink", step: 2 },
  "en-preparation": { label: "Véhicules & flocage", cls: "bg-signal text-asphalt", step: 3 },
  active: { label: "Active", cls: "bg-route-soft text-route", step: 4 },
  terminee: { label: "Terminée", cls: "bg-line-soft text-muted", step: 5 },
  annulee: { label: "Annulée", cls: "bg-danger-soft text-danger", step: 0 },
};
export const PAY: Record<string, string> = { "en-attente": "Paiement en attente", paye: "Payé", impaye: "Impayé", annule: "Abonnement arrêté" };
