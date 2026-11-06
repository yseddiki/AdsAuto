import type { Objective } from "@/lib/types";
import { isReached, objectiveProgress } from "@/lib/format";
import { FlagIcon } from "./icons";

export type ObjState = "atteint" | "en-cours" | "en-retard";

export function objectiveState(o: Objective): ObjState {
  if (isReached(o)) return "atteint";
  return objectiveProgress(o) < 50 ? "en-retard" : "en-cours";
}

const STYLE: Record<ObjState, { label: string; pill: string; bar: string }> = {
  atteint: { label: "Atteint", pill: "bg-ok-soft text-ok", bar: "bg-ok" },
  "en-cours": { label: "En cours", pill: "bg-band-soft text-band", bar: "bg-ink" },
  "en-retard": { label: "En retard", pill: "bg-danger-soft text-danger", bar: "bg-danger" },
};

export function StatusPill({ o }: { o: Objective }) {
  const s = STYLE[objectiveState(o)];
  return (
    <span className={`tag ${s.pill}`}>
      {objectiveState(o) === "atteint" && <FlagIcon size={14} />}
      {s.label}
    </span>
  );
}

export function ProgressBar({ o, height = 8 }: { o: Objective; height?: number }) {
  const pct = objectiveProgress(o);
  return (
    <div className="bg-concrete" style={{ height }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${o.label} : ${pct} %`}>
      <div className={`${STYLE[objectiveState(o)].bar}`} style={{ width: `${pct}%`, height }} />
    </div>
  );
}
