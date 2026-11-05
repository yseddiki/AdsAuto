/** Illustrations vectorielles de la charte : camionnette et camion de déménagement, vue de côté. */

type Wrap = { label: string; fill: string; text: string } | "placeholder" | null;

function Wheel({ cx, cy, rim = "#DAD8D0" }: { cx: number; cy: number; rim?: string }) {
  return (
    <>
      <circle cx={cx} cy={cy} r="16" fill="#15171C" />
      <circle cx={cx} cy={cy} r="6" fill={rim} />
    </>
  );
}

/** Taille du nom floqué : 16 jusqu'à 12 caractères, puis réduite pour tenir sur le panneau (minimum 10). */
function labelSize(label: string) {
  return label.length <= 12 ? 16 : Math.max(10, Math.floor((16 * 12) / label.length));
}

export function VanArt({ wrap = null, className, label }: { wrap?: Wrap; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 260 130" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect x="8" y="14" width="168" height="86" rx="10" fill="#FFFFFF" stroke="#15171C" strokeWidth="3" />
      {wrap === "placeholder" && (
        <>
          <rect x="22" y="28" width="140" height="58" rx="6" fill="#FFF1CC" stroke="#FFB81C" strokeWidth="2.5" strokeDasharray="7 5" />
          <text x="92" y="62" textAnchor="middle" style={{ fontFamily: "var(--font-display)" }} fontWeight="900" fontSize="14" fill="#8A5A00" textLength="116" lengthAdjust="spacingAndGlyphs">VOTRE MARQUE ICI</text>
        </>
      )}
      {wrap && wrap !== "placeholder" && (
        <>
          <rect x="22" y="28" width="140" height="58" rx="6" fill={wrap.fill} />
          <text x="92" y="63" textAnchor="middle" style={{ fontFamily: "var(--font-display)" }} fontWeight="900" fontSize={labelSize(wrap.label)} fill={wrap.text} textLength={Math.min(120, wrap.label.length * labelSize(wrap.label) * 0.625)} lengthAdjust="spacingAndGlyphs">{wrap.label}</text>
        </>
      )}
      <path d="M176 38 H214 Q224 38 230 48 L246 76 Q250 82 250 90 V100 H176 Z" fill="#FFFFFF" stroke="#15171C" strokeWidth="3" strokeLinejoin="round" />
      <path d="M184 46 H212 Q218 46 222 52 L234 74 H184 Z" fill="#CFE3F5" stroke="#15171C" strokeWidth="2" strokeLinejoin="round" />
      <Wheel cx={56} cy={102} />
      <Wheel cx={210} cy={102} />
      <rect x="240" y="82" width="10" height="6" rx="2" fill="#FFB81C" />
    </svg>
  );
}

export function TruckArt({ className, label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 260 130" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect x="8" y="0" width="172" height="100" rx="8" fill="#FFFFFF" stroke="#15171C" strokeWidth="3" />
      <path d="M180 34 H218 Q228 34 234 44 L248 72 Q252 80 252 88 V100 H180 Z" fill="#FFFFFF" stroke="#15171C" strokeWidth="3" strokeLinejoin="round" />
      <path d="M188 42 H216 Q222 42 226 48 L238 70 H188 Z" fill="#CFE3F5" stroke="#15171C" strokeWidth="2" />
      <Wheel cx={48} cy={104} />
      <Wheel cx={88} cy={104} />
      <Wheel cx={216} cy={104} />
    </svg>
  );
}

export function LaneDash({ count = 3, w = 14, h = 4, gap = 4, className }: { count?: number; w?: number; h?: number; gap?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex ${className ?? ""}`} style={{ gap }}>
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className="rounded-full bg-signal" style={{ width: w, height: h }} />
      ))}
    </span>
  );
}
