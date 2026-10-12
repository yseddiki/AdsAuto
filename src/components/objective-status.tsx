import type { Objective } from "@/lib/types";
import { isReached, objectiveProgress } from "@/lib/format";
import { FlagIcon } from "./icons";

export type ObjState = "atteint" | "en-cours" | "en-retard";

export function objectiveState(o: Objective): ObjState {
  if (isReached(o)) return "atteint";
  return objectiveProgress(o) < 50 ? "en-retard" : "en-cours";
}

const STYLE: Record<ObjState, { label: string; pill: string; bar: string }> = {
  atteint: { label: "Atteint", pill: "bg-route-soft text-route", bar: "bg-route" },
  "en-cours": { label: "En cours", pill: "bg-signal-soft text-signal-ink", bar: "bg-signal" },
  "en-retard": { label: "En retard", pill: "bg-danger-soft text-danger", bar: "bg-danger" },
};

export function StatusPill({ o }: { o: Objective }) {
  const s = STYLE[objectiveState(o)];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${s.pill}`}>
      {objectiveState(o) === "atteint" && <FlagIcon size={14} />}
      {s.label}
    </span>
  );
}

export function ProgressBar({ o, height = 8 }: { o: Objective; height?: number }) {
  const pct = objectiveProgress(o);
  return (
    <div className="rounded-full bg-line-soft" style={{ height }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${o.label} : ${pct} %`}>
      <div className={`rounded-full ${STYLE[objectiveState(o)].bar}`} style={{ width: `${pct}%`, height }} />
    </div>
  );
}
