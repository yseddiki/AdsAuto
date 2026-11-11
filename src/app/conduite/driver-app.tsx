"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { DriveMap } from "@/components/drive-map";
import { Plate } from "@/components/plate";
import {
  GAP_FLAG_MIN_S,
  HEARTBEAT_S,
  MAX_ACCURACY_M,
  SEND_MIN_STEP_KM,
  countedStepKm,
  formatChrono,
  formatClock,
  formatDuration,
  haversineKm,
  kmFmt,
} from "@/lib/trip-math";
import type { DayObjective, DriverVehicle, TripState, TripSummary } from "@/lib/trips";
import type { LatLng } from "@/lib/types";
import { enableAppTracking } from "../actions";

/* ---------------- File d'envoi locale (survit à la fermeture de la page) ---------------- */

type QPoint = { k: "p"; lat: number; lng: number; t: string; speed?: number; acc?: number; gap?: boolean };
type QAction = { k: "a"; action: "stop" | "resume" | "end"; at: string };
type Box = { tripId: string; items: (QPoint | QAction)[]; lastAck?: QPoint | null };
const BOX_KEY = "adsauto-conduite-envoi";
const HIDDEN_KEY = "adsauto-conduite-cache";
const GUIDE_KEY = "adsauto-conduite-guide-v1";

function readBox(): Box | null {
  try {
    const raw = localStorage.getItem(BOX_KEY);
    return raw ? (JSON.parse(raw) as Box) : null;
  } catch {
    return null;
  }
}
function writeBox(b: Box | null) {
  try {
    if (b) localStorage.setItem(BOX_KEY, JSON.stringify(b));
    else localStorage.removeItem(BOX_KEY);
  } catch {
    /* stockage plein ou privé : l'envoi direct continue */
  }
}

const toPt = (p: { lat: number; lng: number; t: string }) => ({ lat: p.lat, lng: p.lng, recordedAt: new Date(p.t) });
/** Km des points pas encore confirmés par le serveur (même règle que le serveur). */
function pendingKm(box: Box | null) {
  if (!box) return 0;
  let last = box.lastAck ?? null;
  let km = 0;
  for (const it of box.items) {
    if (it.k !== "p") {
      last = null;
      continue;
    }
    if (last && !it.gap) km += countedStepKm(toPt(last), toPt(it));
    last = it;
  }
  return km;
}

const hm = (d: Date | string) => new Date(d).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }).replace(":", " h ");

type Snapshot = {
  trip: TripState | null;
  route?: LatLng[];
  totals: { kmToday: number; kmWeek: number; kmEstimatedToday: number; kmEstimatedWeek: number; objectives: DayObjective[] } | null;
};
type ApiResult = { ok: boolean; status: number; data: (Snapshot & { error?: string }) | null };

async function api(body: unknown, keepalive = false): Promise<ApiResult> {
  try {
    const res = await fetch("/api/conduite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive, credentials: "same-origin" });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

type WakeLockLike = { release: () => Promise<void> };

/* ---------------- Écran ---------------- */

export function DriverApp({ vehicles, trips, firstName, role, siteUrl }: { vehicles: DriverVehicle[]; trips: TripSummary[]; firstName: string; role: "prestataire" | "admin"; siteUrl: string }) {
  const router = useRouter();
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? "");
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [uiStatus, setUiStatus] = useState<"idle" | "en-cours" | "en-arret" | "fin">("idle");
  const [gpsOn, setGpsOn] = useState(false);
  const [route, setRoute] = useState<LatLng[]>([]);
  const [position, setPosition] = useState<LatLng | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gpsIssue, setGpsIssue] = useState<null | "refuse" | "faible" | "indisponible">(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState({ count: 0, km: 0 });
  const [online, setOnline] = useState(true);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [recap, setRecap] = useState<{ trip: TripState; route: LatLng[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [guide, setGuide] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);

  const watchRef = useRef<number | null>(null);
  const wakeRef = useRef<WakeLockLike | null>(null);
  const lastSentRef = useRef<QPoint | null>(null);
  const lastFixAtRef = useRef(0);
  const gapRef = useRef(false);
  const flushingRef = useRef(false);
  const statusRef = useRef(uiStatus);
  statusRef.current = uiStatus;
  const gpsOnRef = useRef(gpsOn);
  gpsOnRef.current = gpsOn;

  const vehicle = vehicles.find((v) => v.id === (snap?.trip?.vehicleId ?? vehicleId)) ?? vehicles[0];
  const trip = snap?.trip ?? null;

  const refreshPending = useCallback(() => {
    const b = readBox();
    setPending({ count: b?.items.filter((x) => x.k === "p").length ?? 0, km: pendingKm(b) });
  }, []);

  /* ----- Écran allumé (Screen Wake Lock), repli silencieux ----- */
  const requestWake = useCallback(async () => {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLockLike> } }).wakeLock;
      if (wl && !wakeRef.current) wakeRef.current = await wl.request("screen");
    } catch {
      /* non disponible : l'aide rappelle de garder l'écran allumé */
    }
  }, []);
  const releaseWake = useCallback(() => {
    wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
  }, []);

  /* ----- Envoi : points par lots, puis actions, dans l'ordre ----- */
  const applySnap = useCallback((data: Snapshot | null) => {
    if (!data) return;
    setSnap((prev) => ({ ...prev, ...data, route: data.route ?? prev?.route }));
    const b = readBox();
    // L'état affiché suit le serveur dès qu'aucune action n'attend d'être envoyée.
    if (!b?.items.some((x) => x.k === "a") && data.trip && data.trip.status !== "termine") setUiStatus(data.trip.status);
  }, []);

  const flush = useCallback(async () => {
    if (flushingRef.current) return;
    flushingRef.current = true;
    try {
      for (let guard = 0; guard < 50; guard++) {
        const box = readBox();
        if (!box || !box.tripId || !box.items.length) break;
        const head = box.items[0]!;
        if (head.k === "p") {
          const batch: QPoint[] = [];
          for (const it of box.items) {
            if (it.k !== "p" || batch.length >= 300) break;
            batch.push(it);
          }
          const r = await api({ action: "points", tripId: box.tripId, points: batch.map(({ k: _k, ...p }) => p) }, batch.length < 150);
          if (r.ok || r.status === 422) {
            const cur = readBox();
            if (cur && cur.tripId === box.tripId) writeBox({ ...cur, items: cur.items.slice(batch.length), lastAck: batch.at(-1) ?? cur.lastAck });
            if (r.ok) applySnap(r.data);
          } else if (r.status === 404 || r.status === 409) {
            writeBox(null);
            break;
          } else {
            if (r.status === 0) setOnline(false);
            break;
          }
        } else {
          const r = await api({ action: head.action, tripId: box.tripId, at: head.at });
          if (r.ok || r.status === 404 || r.status === 409) {
            const cur = readBox();
            if (cur && cur.tripId === box.tripId) writeBox({ ...cur, items: cur.items.slice(1), lastAck: null });
            if (r.ok && r.data) {
              applySnap(r.data);
              if (head.action === "end" && r.data.trip) {
                setRecap({ trip: r.data.trip, route: r.data.route ?? [] });
                writeBox(null);
                router.refresh();
              }
            }
            if (!r.ok && head.action === "end") writeBox(null);
          } else {
            if (r.status === 0) setOnline(false);
            break;
          }
        }
        setOnline(true);
      }
    } finally {
      flushingRef.current = false;
      refreshPending();
    }
  }, [applySnap, refreshPending, router]);

  const enqueue = useCallback(
    (item: QPoint | QAction) => {
      const b = readBox();
      if (!b) return;
      writeBox({ ...b, items: [...b.items, item].slice(-20_000) });
      refreshPending();
    },
    [refreshPending],
  );

  /* ----- GPS du téléphone : seulement pendant un trajet ----- */
  const onPosition = useCallback(
    (pos: GeolocationPosition) => {
      const { latitude: lat, longitude: lng, accuracy: acc } = pos.coords;
      lastFixAtRef.current = Date.now();
      setPosition([lat, lng]);
      setAccuracy(Math.round(acc));
      if (pos.coords.speed != null && pos.coords.speed >= 0) setSpeed(Math.round(pos.coords.speed * 3.6));
      if (acc > MAX_ACCURACY_M) {
        setGpsIssue("faible");
        return;
      }
      setGpsIssue(null);
      if (statusRef.current !== "en-cours") return;
      const p: QPoint = { k: "p", lat, lng, t: new Date(pos.timestamp || Date.now()).toISOString(), acc: Math.round(acc) };
      if (pos.coords.speed != null && pos.coords.speed >= 0) p.speed = Math.round(pos.coords.speed * 36) / 10;
      const last = lastSentRef.current;
      if (last && !gapRef.current) {
        const d = haversineKm(last, p);
        const dtH = (new Date(p.t).getTime() - new Date(last.t).getTime()) / 3_600_000;
        if (dtH <= 0 || d < SEND_MIN_STEP_KM) return; // bruit GPS : le serveur ne compterait pas ce pas
        if (d / dtH > 180) return; // saut aberrant
        if (pos.coords.speed == null) setSpeed(Math.round(d / dtH));
      }
      if (gapRef.current) {
        p.gap = true;
        gapRef.current = false;
      }
      lastSentRef.current = p;
      enqueue(p);
      setRoute((r) => [...r, [lat, lng] as LatLng].slice(-3000));
    },
    [enqueue],
  );

  const startGps = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGpsIssue("indisponible");
      return false;
    }
    if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = navigator.geolocation.watchPosition(
      onPosition,
      (e) => setGpsIssue(e.code === e.PERMISSION_DENIED ? "refuse" : "indisponible"),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 30_000 },
    );
    setGpsOn(true);
    return true;
  }, [onPosition]);

  const stopGps = useCallback(() => {
    if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    setGpsOn(false);
    setSpeed(null);
  }, []);

  /* ----- Chargement : on retrouve le trajet en cours depuis le serveur ----- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/conduite?route=1${vehicleId ? `&vehicle=${vehicleId}` : ""}`, { cache: "no-store" });
        const data = (await res.json()) as Snapshot;
        if (cancelled) return;
        setSnap(data);
        const t = data.trip;
        const box = readBox();
        if (t) {
          setVehicleId(t.vehicleId);
          setRoute(data.route ?? []);
          if (!box || box.tripId !== t.id) writeBox({ tripId: t.id, items: [], lastAck: null });
          setUiStatus(box?.items.some((x) => x.k === "a" && x.action === "stop") ? "en-arret" : t.status === "termine" ? "idle" : t.status);
          if (t.status === "en-cours") {
            // Page rouverte (iOS l'a fermée, téléphone redémarré…) : le suivi reprend sur un appui.
            gapRef.current = true;
            setNotice(`Le suivi s'est arrêté${t.lastPointAt ? ` à ${hm(t.lastPointAt)}` : ""} (application fermée). Appuyez sur « Reprendre le suivi » ou terminez le trajet.`);
          }
        } else if (!box?.items.length) {
          writeBox(null);
        }
        // Sinon : trajet clôturé entre-temps, la file restante est envoyée (le serveur refuse ce qui ne compte plus).
      } catch {
        setOnline(false);
      } finally {
        if (!cancelled) {
          setLoaded(true);
          refreshPending();
          void flush();
        }
      }
    })();
    try {
      if (!localStorage.getItem(GUIDE_KEY)) setGuide(0);
    } catch {
      /* rien */
    }
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      cancelled = true;
    };
    // Une seule fois au chargement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----- Minuterie : chrono, envoi toutes les 20 s, battement si le véhicule est à l'arrêt ----- */
  useEffect(() => {
    let n = 0;
    const id = window.setInterval(() => {
      setNow(Date.now());
      n++;
      const last = lastSentRef.current;
      if (
        gpsOnRef.current &&
        statusRef.current === "en-cours" &&
        last &&
        document.visibilityState === "visible" &&
        Date.now() - lastFixAtRef.current < HEARTBEAT_S * 1000 &&
        Date.now() - new Date(last.t).getTime() > HEARTBEAT_S * 1000
      ) {
        // GPS vivant mais véhicule immobile (feu rouge, bouchon) : on le signale, sinon le serveur croirait à une coupure.
        const hb: QPoint = { k: "p", lat: last.lat, lng: last.lng, t: new Date().toISOString() };
        lastSentRef.current = hb;
        enqueue(hb);
      }
      if (n % 20 === 0) void flush();
    }, 1000);
    return () => window.clearInterval(id);
  }, [enqueue, flush]);

  /* ----- Arrière-plan / écran verrouillé : pause du suivi, message au retour ----- */
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        if (gpsOnRef.current && statusRef.current === "en-cours") localStorage.setItem(HIDDEN_KEY, String(Date.now()));
        void flush();
        return;
      }
      const hiddenAt = Number(localStorage.getItem(HIDDEN_KEY) ?? 0);
      localStorage.removeItem(HIDDEN_KEY);
      if (gpsOnRef.current && statusRef.current === "en-cours") {
        if (hiddenAt && Date.now() - hiddenAt > GAP_FLAG_MIN_S * 1000) {
          setNotice(`Le suivi était en pause de ${hm(new Date(hiddenAt))} à ${hm(new Date())}. Gardez l'app ouverte pendant le trajet.`);
          gapRef.current = true;
        }
        wakeRef.current = null;
        void requestWake();
        startGps();
      }
      void flush();
    };
    const onOnline = () => {
      setOnline(true);
      void flush();
    };
    const onOffline = () => setOnline(false);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [flush, requestWake, startGps]);

  /* ----- Boutons ----- */
  async function start() {
    if (!vehicle || busy) return;
    setError(null);
    setNotice(null);
    setRecap(null);
    setBusy(true);
    void requestWake();
    startGps();
    const r = await api({ action: "start", vehicleId: vehicle.id, at: new Date().toISOString() });
    setBusy(false);
    if (!r.ok || !r.data?.trip) {
      stopGps();
      releaseWake();
      setError(r.data?.error ?? (r.status === 0 ? "Pas de réseau : impossible de démarrer. Réessayez dans un instant." : "Démarrage impossible."));
      return;
    }
    lastSentRef.current = null;
    gapRef.current = false;
    writeBox({ tripId: r.data.trip.id, items: [], lastAck: null });
    setRoute([]);
    setSnap(r.data);
    setUiStatus("en-cours");
  }

  function resumeTracking() {
    // Trajet toujours « en cours » côté serveur, GPS coupé (page rouverte) : on relance le GPS.
    setNotice(null);
    gapRef.current = true;
    lastSentRef.current = null;
    void requestWake();
    startGps();
  }

  function stop() {
    void flush();
    stopGps();
    releaseWake();
    enqueue({ k: "a", action: "stop", at: new Date().toISOString() });
    setUiStatus("en-arret");
    setNotice(null);
    void flush();
  }

  function resume() {
    lastSentRef.current = null;
    gapRef.current = false;
    void requestWake();
    startGps();
    enqueue({ k: "a", action: "resume", at: new Date().toISOString() });
    setUiStatus("en-cours");
    setNotice(null);
    void flush();
  }

  function end() {
    setConfirmEnd(false);
    stopGps();
    releaseWake();
    enqueue({ k: "a", action: "end", at: new Date().toISOString() });
    setUiStatus("fin");
    setNotice(null);
    void flush();
  }

  /* ----- Chiffres ----- */
  const status = uiStatus;
  const elapsed = trip && snap?.trip ? Math.max(0, (now - new Date(trip.asOf).getTime()) / 1000) : 0;
  const serverStatus = trip?.status;
  const drivingS = trip ? trip.drivingSeconds + (serverStatus === "en-cours" && status === "en-cours" ? elapsed : 0) : 0;
  const tripKm = (trip?.kmMeasured ?? 0) + pending.km;
  const totals = snap?.totals;
  const obj = totals?.objectives[0];
  const todayTrips = useMemo(() => trips.filter((t) => new Date(t.startedAt).toDateString() === new Date().toDateString()), [trips]);
  const todayDriving = todayTrips.reduce((a, t) => a + (t.status === "termine" ? t.drivingSeconds : 0), 0);
  const inTrip = status === "en-cours" || status === "en-arret" || status === "fin";
  const campaign = vehicle?.campaigns[0];
  const isStandalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

  if (!vehicles.length) {
    return (
      <Frame firstName={firstName}>
        <div className="card flex flex-col gap-3 p-6">
          <h1 className="font-display text-3xl font-extrabold">Pas encore de véhicule à suivre</h1>
          <p className="text-muted">
            {role === "admin"
              ? "Back-office → Campagnes → « Créer mon véhicule de test », puis sa campagne de test : votre véhicule apparaîtra ici."
              : "Ajoutez votre véhicule dans votre espace. Le suivi s'active dès que votre véhicule roule pour une marque."}
          </p>
          <Link href={role === "admin" ? "/admin/campagnes#test" : "/prestataire#ajouter"} className="btn btn-lg btn-primary font-bold">
            {role === "admin" ? "Créer une campagne de test" : "Ajouter un véhicule"}
          </Link>
        </div>
      </Frame>
    );
  }

  return (
    <Frame firstName={firstName}>
      {/* Pour qui je roule */}
      <section className="flex flex-col gap-2" aria-label="Véhicule et campagne">
        {vehicles.length > 1 && !inTrip ? (
          <label className="label text-base">
            Véhicule
            <select className="field min-h-12 text-lg font-semibold" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.model}{v.plate ? ` · ${v.plate}` : ""} ({v.code})</option>
              ))}
            </select>
          </label>
        ) : (
          <div className="flex items-center gap-3">
            <Plate text={vehicle?.plate ?? vehicle?.code ?? ""} size="md" label={`Véhicule ${vehicle?.plate ?? vehicle?.code}`} />
            <span className="text-sm text-muted">{vehicle?.model}</span>
          </div>
        )}
        <p className="text-lg leading-snug" data-testid="campaign-line">
          {campaign ? (
            <>
              Vous roulez pour <strong>{vehicle!.campaigns.map((c) => c.brand).join(" et ")}</strong>
              {campaign.isTest && <span className="tag ml-2 bg-brand-soft text-brand">Test</span>}
            </>
          ) : (
            <span className="text-muted">Pas encore de campagne pour ce véhicule : le suivi s&apos;activera avec la première marque.</span>
          )}
        </p>
      </section>

      {/* État */}
      <p role="status" className={`flex min-h-12 items-center gap-2.5 rounded-[4px] px-4 text-lg font-bold ${status === "en-cours" && gpsOn ? "bg-ok text-white" : status === "en-arret" ? "bg-ink text-paper" : "bg-concrete text-ink"}`} data-testid="drive-status">
        <span aria-hidden className={`size-3 rounded-full ${status === "en-cours" && gpsOn ? "animate-pulse bg-white" : status === "en-arret" ? "bg-paper" : "bg-muted"}`} />
        {status === "idle" && (campaign ? "Prêt : appuyez sur Démarrer" : "Pas encore de campagne")}
        {status === "en-cours" && (gpsOn ? "En trajet · GPS actif" : "Suivi en pause")}
        {status === "en-arret" && "En arrêt · GPS coupé"}
        {status === "fin" && "Trajet terminé"}
      </p>

      {notice && <p className="rounded-[4px] border-l-4 border-brand bg-brand-soft p-3 text-base font-semibold" role="alert">{notice}</p>}
      {error && <p className="rounded-[4px] bg-danger-soft p-3 text-base font-semibold text-danger" role="alert">{error}</p>}
      {gpsIssue === "refuse" && <p className="rounded-[4px] bg-danger-soft p-3 text-base font-semibold text-danger" role="alert">Localisation refusée. iPhone : Réglages → Confidentialité → Service de localisation → Safari (ou Ads Auto) → « Lorsque l&apos;app est active ».</p>}
      {gpsIssue === "faible" && status === "en-cours" && <p className="rounded-[4px] bg-concrete p-3 text-sm font-semibold">Signal GPS faible (± {accuracy} m) : les points imprécis sont ignorés.</p>}
      {!online && <p className="rounded-[4px] bg-concrete p-3 text-sm font-semibold">Pas de réseau : {pending.count} position{pending.count > 1 ? "s" : ""} en attente, envoyée{pending.count > 1 ? "s" : ""} dès le retour du réseau.</p>}

      {/* Un seul gros bouton à la fois */}
      {loaded && !recap && (
        <div className="flex flex-col gap-3">
          {status === "idle" && (
            <button type="button" onClick={start} disabled={busy || !campaign} className="btn min-h-24 w-full rounded-lg bg-brand font-display text-4xl font-extrabold text-paper hover:bg-brand-hover disabled:opacity-50" data-testid="drive-start">
              {busy ? "Démarrage…" : "Démarrer"}
            </button>
          )}
          {status === "en-cours" && gpsOn && (
            <button type="button" onClick={stop} className="btn min-h-24 w-full rounded-lg bg-ink font-display text-4xl font-extrabold text-paper hover:bg-ink-2" data-testid="drive-stop">
              Arrêt
            </button>
          )}
          {status === "en-cours" && !gpsOn && (
            <button type="button" onClick={resumeTracking} className="btn min-h-24 w-full rounded-lg bg-brand font-display text-3xl font-extrabold text-paper hover:bg-brand-hover" data-testid="drive-resume-tracking">
              Reprendre le suivi
            </button>
          )}
          {status === "en-arret" && (
            <button type="button" onClick={resume} className="btn min-h-24 w-full rounded-lg bg-brand font-display text-4xl font-extrabold text-paper hover:bg-brand-hover" data-testid="drive-resume">
              Reprendre
            </button>
          )}
          {(status === "en-cours" || status === "en-arret") && (
            <button type="button" onClick={() => setConfirmEnd(true)} className="btn btn-outline-dark min-h-14 w-full text-xl font-bold" data-testid="drive-end">
              Terminer
            </button>
          )}
          {status === "fin" && <p className="text-center text-muted">Envoi du trajet…{pending.count ? ` (${pending.count} positions en attente de réseau)` : ""}</p>}
        </div>
      )}

      {/* Trois chiffres */}
      {!recap && (
        <dl className="grid grid-cols-3 gap-2" aria-label="Chiffres du trajet">
          <Figure label={inTrip ? "Km du trajet" : "Km aujourd'hui"} value={kmFmt(inTrip ? tripKm : totals?.kmToday ?? 0)} testId="fig-km" />
          <Figure label="Conduite" value={inTrip ? formatChrono(drivingS) : formatDuration(todayDriving)} testId="fig-drive" />
          <Figure
            label="Objectif du jour"
            value={obj ? (obj.done >= obj.target ? "Atteint" : `${obj.done}/${obj.target}${obj.unit === "km" ? " km" : ""}`) : "—"}
            tone={obj && obj.done >= obj.target ? "ok" : undefined}
            testId="fig-objective"
          />
        </dl>
      )}
      {!recap && inTrip && (trip?.kmEstimated ?? 0) > 0 && (
        <p className="-mt-2 text-sm text-muted">+ {kmFmt(trip!.kmEstimated)} km estimés pendant le suivi interrompu (non comptés pour les objectifs).</p>
      )}

      {/* Récapitulatif de fin */}
      {recap && <Recap trip={recap.trip} route={recap.route} onClose={() => { setRecap(null); setUiStatus("idle"); setRoute([]); }} />}

      {/* Carte : dépliable */}
      {!recap && (
        <section className="flex flex-col gap-2">
          <button type="button" onClick={() => setShowMap((x) => !x)} aria-expanded={showMap} className="btn btn-outline-dark min-h-12 w-full justify-between text-base">
            <span>{showMap ? "Masquer la carte" : "Voir la carte"}</span>
            <span aria-hidden>{showMap ? "▴" : "▾"}</span>
          </button>
          {showMap && (
            <>
              <DriveMap route={route.length ? route : snap?.route ?? []} position={position} follow={status === "en-cours"} height={260} />
              <p className="text-sm text-muted">
                {speed != null && status === "en-cours" ? `${speed} km/h · ` : ""}
                {accuracy != null ? `précision ± ${accuracy} m` : "Position affichée pendant le trajet"}
              </p>
            </>
          )}
        </section>
      )}

      <p className="text-sm text-muted">Gardez l&apos;app ouverte, téléphone sur support. Le GPS ne tourne que pendant un trajet démarré, jamais en dehors.</p>

      {/* Écrans secondaires, repliés */}
      <div className="flex flex-col divide-y divide-line rounded-lg border border-line bg-paper">
        <Fold title="Mes trajets">
          <History trips={trips} totals={totals ?? null} />
        </Fold>
        <Fold title="Suivi écran verrouillé (Traccar Client)">
          <TraccarHelp vehicle={vehicle!} siteUrl={siteUrl} role={role} />
        </Fold>
        <Fold title="Aide">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-base">
            <li><strong>Démarrer</strong> au départ, <strong>Arrêt</strong> pour une livraison ou une pause (le GPS se coupe, la batterie se repose), <strong>Reprendre</strong> en repartant, <strong>Terminer</strong> à la fin.</li>
            <li>Une page web n&apos;a pas de GPS quand l&apos;écran est verrouillé : l&apos;app garde l&apos;écran allumé pendant la conduite. Si le suivi s&apos;interrompt, les km sont <strong>estimés</strong> à part et ne comptent pas pour les objectifs.</li>
            <li>Sans réseau, les positions sont gardées sur le téléphone et envoyées au retour du réseau.</li>
            <li>Vous avez fermé l&apos;app pendant un trajet ? Rouvrez-la : le trajet vous attend.</li>
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/conduite/installer" className="btn btn-outline-dark min-h-12">Installer sur l&apos;écran d&apos;accueil</Link>
            <button type="button" className="btn btn-outline-dark min-h-12" onClick={() => setGuide(0)}>Revoir le guide</button>
          </div>
        </Fold>
      </div>

      {/* Confirmation : seulement pour Terminer */}
      {confirmEnd && (
        <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="fin-titre">
          <div className="flex w-full max-w-md flex-col gap-4 rounded-lg bg-paper p-6">
            <h2 id="fin-titre" className="font-display text-3xl font-extrabold">Terminer le trajet ?</h2>
            <p className="text-lg">{kmFmt(tripKm)} km · {formatClock(drivingS)} de conduite</p>
            <button type="button" onClick={end} className="btn min-h-16 w-full bg-brand text-2xl font-bold text-paper hover:bg-brand-hover" data-testid="drive-end-confirm">Oui, terminer</button>
            <button type="button" onClick={() => setConfirmEnd(false)} className="btn btn-outline-dark min-h-14 w-full text-xl">Continuer le trajet</button>
          </div>
        </div>
      )}

      {/* Guide du premier lancement : 3 écrans */}
      {guide !== null && (
        <Guide
          step={guide}
          standalone={isStandalone}
          onNext={() => setGuide((g) => (g === null ? null : g + 1))}
          onDone={() => {
            try {
              localStorage.setItem(GUIDE_KEY, "1");
            } catch {
              /* rien */
            }
            setGuide(null);
          }}
        />
      )}
    </Frame>
  );
}

/* ---------------- Morceaux d'écran ---------------- */

function Frame({ firstName, children }: { firstName: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/adsauto-plaque.svg" alt="Ads Auto" width={104} height={29} className="block h-auto w-[104px]" />
        <span className="text-sm text-line">Bonjour {firstName}</span>
      </header>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-5 px-4 py-5 text-[17px]">{children}</main>
    </div>
  );
}

function Figure({ label, value, tone, testId }: { label: string; value: string; tone?: "ok"; testId?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 rounded-lg border px-2 py-3 ${tone === "ok" ? "border-ok bg-ok-soft" : "border-line bg-paper"}`}>
      <dt className="text-[13px] leading-tight font-semibold text-muted">{label}</dt>
      {/* Taille qui suit la largeur (375 px : ~22 px) : « 10:05:09 » ou « 1 234,5 » tiennent sur une ligne dans la colonne. */}
      <dd className={`font-display text-[clamp(20px,6vw,30px)] leading-none font-extrabold whitespace-nowrap tabular-nums ${tone === "ok" ? "text-ok" : "text-ink"}`} data-testid={testId}>{value}</dd>
    </div>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-4 text-base font-bold">
        {title}
        <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

function Recap({ trip, route, onClose }: { trip: TripState; route: LatLng[]; onClose: () => void }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border-2 border-ok bg-ok-soft p-4" data-testid="drive-recap">
      <h2 className="font-display text-3xl font-extrabold">Trajet terminé</h2>
      <dl className="grid grid-cols-2 gap-3">
        <Line label="Km mesurés" value={`${kmFmt(trip.kmMeasured)} km`} strong />
        <Line label="Conduite" value={formatDuration(trip.drivingSeconds)} strong />
        <Line label="Arrêts" value={trip.stopCount ? `${trip.stopCount} · ${formatDuration(trip.stopSeconds)}` : "Aucun"} />
        <Line label="Horaire" value={`${hm(trip.startedAt)} → ${trip.endedAt ? hm(trip.endedAt) : "…"}`} />
        {trip.untrackedSeconds > 0 && <Line label="Suivi interrompu" value={`${formatDuration(trip.untrackedSeconds)} · ≈ ${kmFmt(trip.kmEstimated)} km estimés`} />}
      </dl>
      {trip.gaps.length > 0 && (
        <p className="text-sm">Le suivi était en pause : {trip.gaps.map((g) => `${hm(g.from)} → ${hm(g.to)}`).join(", ")}. Ces km estimés ne comptent pas pour les objectifs.</p>
      )}
      {route.length >= 2 && <DriveMap route={route} position={null} follow={false} height={220} />}
      <button type="button" onClick={onClose} className="btn min-h-14 w-full bg-ink text-xl font-bold text-paper hover:bg-ink-2">OK</button>
    </section>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex flex-col">
      <dt className="text-[13px] font-semibold text-muted">{label}</dt>
      <dd className={strong ? "font-display text-2xl font-extrabold tabular-nums" : "font-semibold"}>{value}</dd>
    </div>
  );
}

function History({ trips, totals }: { trips: TripSummary[]; totals: Snapshot["totals"] }) {
  const today = new Date().toDateString();
  const groups = [
    { title: "Aujourd'hui", list: trips.filter((t) => new Date(t.startedAt).toDateString() === today) },
    { title: "Plus tôt cette semaine", list: trips.filter((t) => new Date(t.startedAt).toDateString() !== today) },
  ];
  return (
    <div className="flex flex-col gap-4">
      {totals && (
        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-concrete p-3">
          <Line label="Aujourd'hui (mesurés)" value={`${kmFmt(totals.kmToday)} km`} strong />
          <Line label="Cette semaine (mesurés)" value={`${kmFmt(totals.kmWeek)} km`} strong />
          {(totals.kmEstimatedToday > 0 || totals.kmEstimatedWeek > 0) && (
            <>
              <Line label="Estimés aujourd'hui" value={`≈ ${kmFmt(totals.kmEstimatedToday)} km`} />
              <Line label="Estimés cette semaine" value={`≈ ${kmFmt(totals.kmEstimatedWeek)} km`} />
            </>
          )}
        </dl>
      )}
      <p className="text-sm text-muted">Les km mesurés sont ceux que voit la marque. Les km estimés (suivi interrompu) sont seulement pour vous.</p>
      {totals && totals.objectives.length > 1 && (
        <ul className="flex flex-col gap-1 text-sm">
          {totals.objectives.map((o) => (
            <li key={o.id} className="flex justify-between gap-2">
              <span>{o.label}{o.isTest ? " (test)" : ""}</span>
              <strong className={o.done >= o.target ? "text-ok" : ""}>{o.done >= o.target ? "Atteint" : `${o.done} / ${o.target} ${o.unit}`}</strong>
            </li>
          ))}
        </ul>
      )}
      {groups.map((g) =>
        g.list.length ? (
          <div key={g.title} className="flex flex-col gap-2">
            <h3 className="font-bold">{g.title}</h3>
            <ul className="flex flex-col divide-y divide-line-soft">
              {g.list.map((t) => (
                <li key={t.id} className="flex flex-col py-2 text-[15px]">
                  <span className="flex justify-between gap-2">
                    <strong>{new Date(t.startedAt).toLocaleDateString("fr-BE", { weekday: "short", day: "numeric", timeZone: "Europe/Brussels" })} · {hm(t.startedAt)}{t.endedAt ? ` → ${hm(t.endedAt)}` : " · en cours"}</strong>
                    <strong className="tabular-nums">{kmFmt(t.kmMeasured)} km</strong>
                  </span>
                  <span className="text-muted">
                    {formatDuration(t.drivingSeconds)} de conduite · {t.stopCount ? `${t.stopCount} arrêt${t.stopCount > 1 ? "s" : ""} (${formatDuration(t.stopSeconds)})` : "sans arrêt"}
                    {t.untrackedSeconds > 0 ? ` · suivi interrompu ${formatDuration(t.untrackedSeconds)}, ≈ ${kmFmt(t.kmEstimated)} km estimés` : ""}
                    {t.autoClosed ? " · clôturé automatiquement" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      {!trips.length && <p className="text-muted">Aucun trajet cette semaine.</p>}
    </div>
  );
}

function TraccarHelp({ vehicle, siteUrl, role }: { vehicle: DriverVehicle; siteUrl: string; role: "prestataire" | "admin" }) {
  const [origin, setOrigin] = useState(siteUrl);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/api/traccar/osmand`;
  const id = vehicle.trackingMode === "app" ? vehicle.trackingDeviceId : null;
  return (
    <div className="flex flex-col gap-3 text-base">
      <p>En option, gratuite : l&apos;app <strong>Traccar Client</strong> continue le suivi écran verrouillé. Quand Ads Auto est ouverte, c&apos;est elle qui compte ; Traccar prend le relais quand l&apos;écran est éteint, sans compter deux fois.</p>
      {id ? (
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li>Installez <strong>Traccar Client</strong> (App Store ou Google Play).</li>
          <li>Adresse du serveur : <code className="rounded bg-concrete px-1.5 py-0.5 break-all select-all">{url}</code> <CopyButton text={url} label="Copier" doneLabel="Copié ✓" className="btn btn-outline-dark ml-1 min-h-12 px-3 text-sm" /></li>
          <li>Identifiant de l&apos;appareil : <code className="rounded bg-concrete px-1.5 py-0.5 font-bold select-all">{id}</code> <CopyButton text={id} label="Copier" doneLabel="Copié ✓" className="btn btn-outline-dark ml-1 min-h-12 px-3 text-sm" /></li>
          <li>Précision « haute », fréquence 30 s, puis activez le service. Démarrez toujours vos trajets ici.</li>
        </ol>
      ) : role === "prestataire" ? (
        <form action={enableAppTracking}>
          <input type="hidden" name="vehicleId" value={vehicle.id} />
          <button className="btn btn-dark min-h-12">Obtenir mon identifiant Traccar</button>
        </form>
      ) : (
        <p className="text-muted">Pas d&apos;identifiant pour ce véhicule : générez-le dans le back-office (Véhicules → suivi GPS).</p>
      )}
    </div>
  );
}

function Guide({ step, standalone, onNext, onDone }: { step: number; standalone: boolean; onNext: () => void; onDone: () => void }) {
  const steps = [
    {
      title: "Autorisez la localisation",
      body: "Le GPS du téléphone compte vos kilomètres, seulement pendant un trajet démarré.",
      action: (
        <button
          type="button"
          className="btn min-h-16 w-full bg-brand text-xl font-bold text-paper hover:bg-brand-hover"
          onClick={() => navigator.geolocation?.getCurrentPosition(() => onNext(), () => onNext(), { enableHighAccuracy: true, timeout: 15_000 })}
        >
          Autoriser
        </button>
      ),
    },
    {
      title: "Ajoutez l'app à l'écran d'accueil",
      body: standalone
        ? "C'est déjà fait : l'app s'ouvre en plein écran."
        : "iPhone : dans Safari, touchez Partager (le carré avec une flèche) puis « Sur l'écran d'accueil ». Android : menu ⋮ puis « Installer l'application ».",
      action: (
        <button type="button" className="btn min-h-16 w-full bg-brand text-xl font-bold text-paper hover:bg-brand-hover" onClick={onNext}>
          Suivant
        </button>
      ),
    },
    {
      title: "Téléphone sur support, app ouverte",
      body: "Écran verrouillé ou autre app = pas de GPS. L'app garde l'écran allumé pendant la conduite. Appuyez sur Arrêt pour une pause.",
      action: (
        <button type="button" className="btn min-h-16 w-full bg-brand text-xl font-bold text-paper hover:bg-brand-hover" onClick={onDone}>
          C&apos;est parti
        </button>
      ),
    },
  ];
  const s = steps[Math.min(step, steps.length - 1)]!;
  return (
    <div className="fixed inset-0 z-[2100] flex flex-col justify-end bg-ink/70 p-4 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-labelledby="guide-titre">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-lg bg-paper p-6">
        <span className="text-sm font-semibold text-muted">Étape {Math.min(step, 2) + 1} sur 3</span>
        <h2 id="guide-titre" className="font-display text-3xl font-extrabold">{s.title}</h2>
        <p className="text-lg">{s.body}</p>
        {s.action}
        <button type="button" className="min-h-12 text-base font-semibold text-muted underline" onClick={onDone}>Passer</button>
      </div>
    </div>
  );
}
