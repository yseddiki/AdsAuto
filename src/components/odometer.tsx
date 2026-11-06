/**
 * Compteur kilométrique façon odomètre : cases encre, chiffres blancs tabulaires.
 * Les chiffres défilent une seule fois au chargement (CSS pur, voir .odo-strip dans globals.css),
 * animation coupée si l'utilisateur a demandé moins de mouvement.
 */
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function Odometer({ value, digits = 6, label }: { value: number; digits?: number; label: string }) {
  const safe = Math.max(0, Math.min(Math.round(value), 10 ** digits - 1));
  const chars = String(safe).padStart(digits, "0").split("");

  return (
    <div role="img" aria-label={label} className="flex items-end gap-3">
      <div aria-hidden="true" className="flex gap-[0.08em] font-display text-[clamp(52px,7.2vw,96px)] leading-none font-bold tabular-nums">
        {chars.map((c, i) => (
          <span key={i} className="relative block h-[1.18em] w-[0.72em] overflow-hidden rounded-[4px] bg-ink text-paper">
            <span
              className="odo-strip absolute inset-x-0 top-[0.09em] flex flex-col items-center"
              style={{ "--d": Number(c), "--t": `${0.9 + i * 0.18}s` } as React.CSSProperties}
            >
              {DIGITS.map((d) => (
                <span key={d} className="block h-[1em] leading-none">{d}</span>
              ))}
            </span>
          </span>
        ))}
      </div>
      <span aria-hidden="true" className="pb-1 font-display text-3xl font-bold text-ink">km</span>
    </div>
  );
}
