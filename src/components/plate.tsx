/**
 * Plaque belge, motif signature de l'identité Ads Auto (team/brand.md, « la plaque ») :
 * fond blanc, bord et caractères bordeaux, bande bleue « B ». Elle remplace toute illustration
 * de véhicule : la charte n'autorise que de vraies photos. Lisible sur fond clair comme sur l'encre.
 */
const SIZES = {
  md: "text-[26px]",
  lg: "text-[clamp(30px,4.4vw,48px)]",
  xl: "text-[clamp(64px,11vw,132px)]",
} as const;

export function Plate({ text, size = "lg", className = "", label }: { text: string; size?: keyof typeof SIZES; className?: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-flex max-w-full items-stretch overflow-hidden rounded-[0.16em] border-[0.08em] border-brand bg-paper leading-none ${SIZES[size]} ${className}`}
    >
      <span className="flex w-[2.1em] shrink-0 items-end justify-center bg-band pb-[0.25em] text-[0.3em] font-bold text-paper">B</span>
      <span className="min-w-0 truncate px-[0.32em] py-[0.16em] font-display font-bold tracking-[0.05em] text-brand uppercase tabular-nums">{text}</span>
    </span>
  );
}
