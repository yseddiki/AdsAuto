"use client";

import { MIN_PLACEMENTS, placementsFor, type PlacementId, type VehicleTypeId } from "@/lib/vehicle-options";

/**
 * Choix des emplacements de flocage sur un schéma du véhicule vu de dessus, flancs et arrière dépliés.
 * Le schéma (au trait, langage « plaque ») est une aide au doigt et à la souris ; les cases à cocher placées dessous
 * portent le même état et servent au clavier et aux lecteurs d'écran.
 */

type Zone = { id: PlacementId; d: string; x: number; y: number; rotate?: number };
type Diagram = {
  height: number;
  zones: Zone[];
  /** Parties non floquables (toit, pare-brise) : tracé gris, non cliquable. */
  body: string[];
  /** Traits de détail (pare-brise, séparation des portes). */
  lines: string[];
  /** Passages de roue, sur le bord extérieur des flancs. */
  wheels: string[];
  roof: { x: number; y: number };
};

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
/** Avant arrondi (capot, cabine). */
const front = (x: number, y: number, w: number, h: number, r: number) => `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
/** Arrière arrondi (coffre). */
const back = (x: number, y: number, w: number, h: number, r: number) => `M${x} ${y}H${x + w}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}Z`;
const wheelLeft = (x: number, cy: number, r = 20) => `M${x} ${cy - r}A${r} ${r} 0 0 1 ${x} ${cy + r}Z`;
const wheelRight = (x: number, cy: number, r = 20) => `M${x} ${cy - r}A${r} ${r} 0 0 0 ${x} ${cy + r}Z`;

/**
 * Largeur commune : 320 unités. Chaque zone fait au moins 60 unités de côté : elle garde 44 px au doigt tant que le schéma
 * est affiché sur au moins ~235 px de large (soit une échelle ≥ 0,74), y compris dans une carte à marges sur un écran de 375 px.
 */
const DIAGRAMS: Record<VehicleTypeId, Diagram> = {
  voiture: {
    height: 352,
    zones: [
      { id: "capot", d: front(105, 20, 110, 80, 28), x: 160, y: 66 },
      { id: "flanc-gauche", d: rect(20, 40, 72, 286), x: 64, y: 183, rotate: -90 },
      { id: "flanc-droit", d: rect(228, 40, 72, 286), x: 256, y: 183, rotate: 90 },
      { id: "vitre-arriere", d: rect(105, 206, 110, 60), x: 160, y: 241 },
      { id: "arriere", d: back(105, 272, 110, 64, 24), x: 160, y: 309 },
    ],
    body: [rect(105, 104, 110, 96)],
    lines: ["M105 134H215"],
    wheels: [wheelLeft(20, 95), wheelLeft(20, 271), wheelRight(300, 95), wheelRight(300, 271)],
    roof: { x: 160, y: 172 },
  },
  camionnette: {
    height: 440,
    zones: [
      { id: "capot", d: front(105, 20, 110, 60, 24), x: 160, y: 57 },
      { id: "flanc-gauche", d: rect(20, 34, 72, 256), x: 64, y: 162, rotate: -90 },
      { id: "flanc-droit", d: rect(228, 34, 72, 256), x: 256, y: 162, rotate: 90 },
      // Vitre au-dessus des portes arrière, sans chevauchement : chaque zone reste une cible distincte au doigt.
      { id: "vitre-arriere", d: rect(105, 296, 110, 60), x: 160, y: 331 },
      { id: "arriere", d: back(105, 362, 110, 62, 10), x: 160, y: 398 },
    ],
    body: [rect(105, 84, 110, 206)],
    lines: ["M105 110H215"],
    wheels: [wheelLeft(20, 82), wheelLeft(20, 246), wheelRight(300, 82), wheelRight(300, 246)],
    roof: { x: 160, y: 195 },
  },
  camion: {
    height: 392,
    zones: [
      { id: "capot", d: front(115, 20, 90, 60, 20), x: 160, y: 55 },
      { id: "flanc-gauche", d: rect(16, 120, 74, 182), x: 62, y: 211, rotate: -90 },
      { id: "flanc-droit", d: rect(230, 120, 74, 182), x: 258, y: 211, rotate: 90 },
      { id: "arriere", d: rect(100, 310, 120, 64), x: 160, y: 347 },
    ],
    body: [rect(115, 84, 90, 30), rect(100, 120, 120, 182)],
    lines: [],
    wheels: [wheelLeft(16, 150), wheelLeft(16, 268), wheelRight(304, 150), wheelRight(304, 268)],
    roof: { x: 160, y: 215 },
  },
};

export function PlacementPicker({
  type,
  value,
  onChange,
  error,
  name = "placements",
  idPrefix = "placements",
}: {
  type: VehicleTypeId;
  value: readonly string[];
  onChange: (next: PlacementId[]) => void;
  error?: string;
  /** Nom des cases à cocher (envoyées telles quelles par un formulaire multipart). */
  name?: string;
  idPrefix?: string;
}) {
  const list = placementsFor(type);
  const diagram = DIAGRAMS[type];
  const selected = list.filter((p) => value.includes(p.id)).map((p) => p.id);
  const all = selected.length === list.length;
  const enough = selected.length >= MIN_PLACEMENTS;
  // Toujours dans l'ordre du schéma (de l'avant vers l'arrière), quel que soit l'ordre des clics.
  const toggle = (id: PlacementId) => onChange(list.map((p) => p.id).filter((x) => (x === id ? !selected.includes(x) : selected.includes(x))));

  return (
    <fieldset className="flex min-w-0 flex-col gap-4" aria-describedby={`${idPrefix}-count${error ? ` ${idPrefix}-err` : ""}`} data-testid={`${idPrefix}-picker`}>
      <legend className="mb-1 text-[15px] font-semibold">Où acceptez-vous un flocage&nbsp;?</legend>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={`${idPrefix}-count`} aria-live="polite" className={`tag ${enough ? "bg-ok-soft text-ok" : "bg-concrete text-ink"}`} data-testid={`${idPrefix}-count`}>
          {selected.length} sélectionné{selected.length > 1 ? "s" : ""} · {MIN_PLACEMENTS} minimum
        </span>
        <button
          type="button"
          onClick={() => onChange(all ? [] : list.map((p) => p.id))}
          aria-pressed={all}
          className={`choice px-3 ${all ? "choice-on" : "choice-off"}`}
          data-testid={`${idPrefix}-all`}
        >
          Tout le véhicule
        </button>
      </div>

      {/* Schéma : aide visuelle au doigt ; l'équivalent accessible est la liste de cases à cocher juste dessous. */}
      <div className="rounded-[4px] border border-line bg-paper px-1 py-3">
        <svg
          viewBox={`0 0 320 ${diagram.height}`}
          className="mx-auto block w-full max-w-[340px] touch-manipulation select-none"
          aria-hidden="true"
          focusable="false"
          data-testid={`${idPrefix}-diagram`}
          data-type={type}
        >
          <text x="160" y="12" textAnchor="middle" className="fill-muted text-[11px] font-semibold">Avant</text>
          {diagram.body.map((d) => <path key={d} d={d} className="fill-concrete stroke-line" strokeWidth="1.5" />)}
          <text x={diagram.roof.x} y={diagram.roof.y} textAnchor="middle" className="fill-muted text-[11px]">Toit</text>
          {diagram.zones.map((z) => {
            const on = selected.includes(z.id);
            const p = list.find((x) => x.id === z.id);
            if (!p) return null;
            return (
              <g key={z.id} onClick={() => toggle(z.id)} className="cursor-pointer" data-testid={`${idPrefix}-zone-${z.id}`} data-on={on}>
                <path d={z.d} strokeWidth="2" strokeLinejoin="round" className={on ? "fill-brand stroke-brand" : "fill-paper stroke-ink"} />
                <text
                  x={z.x}
                  y={z.y}
                  textAnchor="middle"
                  transform={z.rotate ? `rotate(${z.rotate} ${z.x} ${z.y})` : undefined}
                  className={`pointer-events-none text-[14px] font-bold ${on ? "fill-paper" : "fill-ink"}`}
                >
                  {on ? `✓ ${p.short}` : p.short}
                </text>
              </g>
            );
          })}
          {diagram.lines.map((d) => <path key={d} d={d} fill="none" className="pointer-events-none stroke-line" strokeWidth="1.5" />)}
          {diagram.wheels.map((d) => <path key={d} d={d} className="pointer-events-none fill-ink" />)}
        </svg>
      </div>

      <ul className="flex flex-col gap-2">
        {list.map((p) => {
          const on = selected.includes(p.id);
          return (
            <li key={p.id}>
              <label
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-[4px] border px-3 py-2.5 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-band ${on ? "border-brand bg-brand-soft" : "border-line bg-paper hover:border-ink"}`}
              >
                <input type="checkbox" name={name} value={p.id} checked={on} onChange={() => toggle(p.id)} className="mt-0.5 size-5 shrink-0 accent-brand" data-testid={`${idPrefix}-box-${p.id}`} />
                <span className="flex min-w-0 flex-col">
                  <span className="text-[15px] font-semibold">{p.label}</span>
                  <span className="text-[13px] font-normal text-muted">{p.visibility}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error && <span id={`${idPrefix}-err`} className="text-sm font-semibold text-danger" role="alert">{error}</span>}
    </fieldset>
  );
}
