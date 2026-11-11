/**
 * Simulation de trajets dans Bruxelles par la route de l'écran chauffeur (/api/conduite), en mode démo.
 * Aucun vrai e-mail : lancer le serveur sans SENDGRID_API_KEY (les e-mails sont écrits dans ses logs).
 *
 *   npm run dev -- -p 3300           (base de démo)
 *   npm run simulate:trip            (BASE_URL=http://localhost:3300 par défaut)
 *
 * Scénario 1 — le fondateur (compte admin) avec un « véhicule de test à mon nom » :
 *   campagne de test créée par le formulaire du back-office, trajet avec 2 arrêts, une coupure de 10 min
 *   (km estimés à part), un rechargement de la page en plein trajet (l'état revient du serveur), fin, objectif atteint,
 *   tableau de bord « vu comme la marque » avec le tracé.
 * Scénario 2 — le prestataire démo (Karim, V001) : sécurité de la route (IDOR, origine, rôle), campagne de test
 *   sur son véhicule, trajet, km du jour, objectif de test atteint, Traccar ignoré pendant que l'écran envoie.
 */

const BASE = (process.env.BASE_URL ?? "http://localhost:3300").replace(/\/$/, "");
const ADMIN = "adsmove_demo=admin";
const KARIM = "adsmove_demo=prestataire";
const BRAND = "adsmove_demo=marque";

let fails = 0;
const check = (name, cond, extra = "") => {
  if (!cond) fails++;
  console.log(`${cond ? "OK  " : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
};

/* ---------- Règles de km (copie de src/lib/trip-math.ts) ---------- */
const R = 6371;
const rad = (x) => (x * Math.PI) / 180;
function hav(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function stepKm(a, b) {
  const gapMin = (new Date(b.t) - new Date(a.t)) / 60_000;
  const km = hav(a, b);
  return gapMin > 0 && gapMin <= 30 && km / (gapMin / 60) <= 150 && km >= 0.03 ? km : 0;
}

/* ---------- Itinéraire : points toutes les 10 s le long de repères bruxellois ---------- */
const BXL = {
  midi: [50.8357, 4.3355],
  lemonnier: [50.8418, 4.3437],
  bourse: [50.8483, 4.3497],
  rogier: [50.8556, 4.3586],
  nord: [50.8603, 4.3615],
  schaerbeek: [50.8676, 4.3737],
  meiser: [50.8538, 4.3964],
  montgomery: [50.8382, 4.4082],
  cinquantenaire: [50.8402, 4.393],
  schuman: [50.8427, 4.3804],
  luxembourg: [50.8387, 4.3732],
  trone: [50.8403, 4.3647],
  louise: [50.8275, 4.358],
  flagey: [50.8275, 4.372],
};
/** Points de a vers b à vitesse constante (km/h), un toutes les 10 s, à partir de l'instant t0 (ms). */
function leg(from, to, kmh, t0) {
  const a = { lat: from[0], lng: from[1] };
  const b = { lat: to[0], lng: to[1] };
  const dist = hav(a, b);
  const n = Math.max(2, Math.ceil(((dist / kmh) * 3600) / 10));
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    pts.push({ lat: +(a.lat + (b.lat - a.lat) * f).toFixed(6), lng: +(a.lng + (b.lng - a.lng) * f).toFixed(6), t: new Date(t0 + i * 10_000).toISOString(), speed: kmh, acc: 8 });
  }
  return pts;
}
const route = (stops, kmh, t0) => {
  let t = t0;
  const out = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const p = leg(stops[i], stops[i + 1], kmh, t);
    out.push(...p);
    t = new Date(p.at(-1).t).getTime();
  }
  return out;
};
const endOf = (pts) => new Date(pts.at(-1).t).getTime();

/* ---------- HTTP ---------- */
async function api(cookie, body, extraHeaders = {}) {
  const res = await fetch(`${BASE}/api/conduite`, { method: "POST", headers: { "content-type": "application/json", cookie, origin: BASE, ...extraHeaders }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
}
async function state(cookie, query = "") {
  const res = await fetch(`${BASE}/api/conduite${query}`, { headers: { cookie } });
  return { status: res.status, data: await res.json().catch(() => null) };
}
/** Envoi par lots de 30 points (comme l'écran, toutes les ~20 s). */
async function sendPoints(cookie, tripId, pts) {
  let last;
  for (let i = 0; i < pts.length; i += 30) {
    last = await api(cookie, { action: "points", tripId, points: pts.slice(i, i + 30) });
    if (last.status !== 200) throw new Error(`points ${last.status} ${JSON.stringify(last.data)}`);
  }
  return last.data;
}
/** Soumet un formulaire « server action » du back-office comme le ferait le navigateur sans JavaScript. */
async function submitForm(cookie, pagePath, testId, fields) {
  const html = await (await fetch(`${BASE}${pagePath}`, { headers: { cookie } })).text();
  const m = new RegExp(`<form[^>]*data-testid="${testId}"[^>]*>([\\s\\S]*?)</form>`).exec(html);
  if (!m) throw new Error(`formulaire ${testId} introuvable sur ${pagePath}`);
  const fd = new FormData();
  for (const [, name, value] of m[1].matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/g)) fd.append(name, value ?? "");
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  const res = await fetch(`${BASE}${pagePath}`, { method: "POST", headers: { cookie, origin: BASE }, body: fd, redirect: "manual" });
  return res.headers.get("location") ?? res.headers.get("x-action-redirect") ?? "";
}
const hiddenValue = (html, testId, name) => {
  const m = new RegExp(`<form[^>]*data-testid="${testId}"[^>]*>([\\s\\S]*?)</form>`).exec(html);
  return m ? new RegExp(`name="${name.replace(/\$/g, "\\$")}" value="([^"]*)"`).exec(m[1])?.[1] ?? null : null;
};
const testObjective = (totals) => totals?.objectives.find((o) => o.isTest && o.type === "km");

/** Km mesurés attendus : même chaîne que le serveur, coupée au début de chaque segment et à chaque coupure. */
function expectedKm(segments) {
  let km = 0;
  for (const seg of segments) for (let i = 1; i < seg.length; i++) km += stepKm(seg[i - 1], seg[i]);
  return km;
}

async function scenarioFounder() {
  console.log("\n— Scénario 1 : fondateur (admin), véhicule de test à son nom, 2 arrêts, coupure de 10 min, rechargement —");
  const loc = await submitForm(ADMIN, "/admin/campagnes", "test-campaign-form", { vehicleId: "nouveau", kmTarget: "5" });
  const campaignId = /\/admin\/campagnes\/([0-9a-f-]{36})/.exec(loc)?.[1];
  check("campagne de test créée depuis le back-office", !!campaignId, loc);

  const s0 = await state(ADMIN);
  const vehicle = s0.data?.vehicles?.find((v) => v.campaigns.some((c) => c.id === campaignId));
  check("le véhicule de test apparaît sur l'écran chauffeur de l'admin", !!vehicle, vehicle?.code);
  const before = (await state(ADMIN, `?vehicle=${vehicle.id}`)).data.totals;
  check("objectif de test « à faire » avant le trajet", testObjective(before)?.done === 0, JSON.stringify(testObjective(before)));

  const t0 = Date.now() - 100 * 60_000;
  const start = await api(ADMIN, { action: "start", vehicleId: vehicle.id, at: new Date(t0).toISOString() });
  check("trajet démarré", start.status === 200 && start.data.trip?.status === "en-cours", String(start.status));
  const tripId = start.data.trip.id;

  // Segment 1 : Midi → Bourse → Rogier
  const seg1 = route([BXL.midi, BXL.lemonnier, BXL.bourse, BXL.rogier], 22, t0);
  await sendPoints(ADMIN, tripId, seg1);
  // Arrêt 1 : livraison de 6 min (GPS coupé)
  let r = await api(ADMIN, { action: "stop", tripId, at: new Date(endOf(seg1) + 5_000).toISOString() });
  check("arrêt 1", r.data?.trip?.status === "en-arret");
  const resume1 = endOf(seg1) + 6 * 60_000;
  r = await api(ADMIN, { action: "resume", tripId, at: new Date(resume1).toISOString() });
  check("reprise 1", r.data?.trip?.status === "en-cours");
  // Segment 2 : Rogier → Nord → Schaerbeek, puis coupure de 10 min (app en arrière-plan), puis Meiser → Montgomery
  const seg2 = route([BXL.rogier, BXL.nord, BXL.schaerbeek], 25, resume1);
  const afterGap = endOf(seg2) + 10 * 60_000;
  const seg3 = route([BXL.meiser, BXL.montgomery, BXL.cinquantenaire], 25, afterGap - 10_000);
  seg3[0].gap = true; // l'écran signale le retour de l'arrière-plan
  await sendPoints(ADMIN, tripId, [...seg2, ...seg3]);
  // Arrêt 2
  await api(ADMIN, { action: "stop", tripId, at: new Date(endOf(seg3) + 5_000).toISOString() });

  // Rechargement de la page en plein trajet : tout revient du serveur.
  const reload = await state(ADMIN, "?route=1");
  const t = reload.data?.trip;
  check("rechargement : trajet retrouvé, en arrêt", t?.id === tripId && t?.status === "en-arret", t?.status);
  check("rechargement : 2 arrêts mémorisés", t?.stopCount === 2, String(t?.stopCount));
  check("rechargement : tracé renvoyé", (reload.data?.route?.length ?? 0) > 50, `${reload.data?.route?.length} points`);
  const gapDist = hav({ lat: seg2.at(-1).lat, lng: seg2.at(-1).lng }, { lat: seg3[0].lat, lng: seg3[0].lng });
  check("coupure de 10 min : suivi interrompu ≈ 10 min", Math.abs((t?.untrackedSeconds ?? 0) - 600) <= 15, `${t?.untrackedSeconds} s`);
  check("coupure : km estimés = vol d'oiseau × 1,3, à part", Math.abs((t?.kmEstimated ?? 0) - gapDist * 1.3) < 0.01, `${t?.kmEstimated?.toFixed(2)} km estimés`);

  const resume2 = endOf(seg3) + 8 * 60_000;
  await api(ADMIN, { action: "resume", tripId, at: new Date(resume2).toISOString() });
  const seg4 = route([BXL.cinquantenaire, BXL.schuman, BXL.luxembourg, BXL.trone, BXL.louise], 24, resume2);
  await sendPoints(ADMIN, tripId, seg4);
  const end = await api(ADMIN, { action: "end", tripId, at: new Date(endOf(seg4) + 5_000).toISOString() });
  const fin = end.data?.trip;
  check("trajet terminé", fin?.status === "termine");

  const expected = expectedKm([seg1, seg2, seg3, seg4]);
  check("km mesurés du trajet = calcul du navigateur", Math.abs(fin.kmMeasured - expected) < 0.01, `${fin.kmMeasured.toFixed(2)} km (attendu ${expected.toFixed(2)})`);
  const drive = (endOf(seg1) + 5_000 - t0) + (endOf(seg3) + 5_000 - resume1) - 600_000 + (endOf(seg4) + 5_000 - resume2);
  check("temps de conduite sans les arrêts ni la coupure", Math.abs(fin.drivingSeconds - drive / 1000) <= 2, `${Math.round(fin.drivingSeconds / 60)} min`);
  check("temps d'arrêt = 6 + 8 min (moins 2 × 5 s)", Math.abs(fin.stopSeconds - (14 * 60 - 10)) <= 2, `${fin.stopSeconds} s`);
  check("tracé du trajet renvoyé à la fin", (end.data?.route?.length ?? 0) > 100);

  const after = end.data.totals;
  check("km du jour (mesurés) = km du trajet", Math.abs(after.kmToday - before.kmToday - fin.kmMeasured) < 0.05, `${before.kmToday.toFixed(1)} → ${after.kmToday.toFixed(1)} km`);
  check("km estimés du jour à part", Math.abs(after.kmEstimatedToday - fin.kmEstimated) < 0.01);
  check("objectif de test « Rouler 5 km » atteint", testObjective(after)?.done >= 5, JSON.stringify(testObjective(after)));

  // Tableau de bord vu comme la marque : tracé du jour, mention test, km mesurés seulement.
  const html = await (await fetch(`${BASE}/marque/apercu/${campaignId}`, { headers: { cookie: ADMIN } })).text();
  check("vue marque : bandeau lecture seule + mention test", html.includes("brand-preview-banner") && html.includes("brand-test-tag"));
  check("vue marque : le tracé du trajet est sur la carte", html.includes(String(seg1[0].lat)) && html.includes(String(seg4.at(-1).lng)));
  check("vue marque : suivi interrompu mentionné", html.includes("Suivi interrompu"));
  const refused = await fetch(`${BASE}/marque/apercu/${campaignId}`, { headers: { cookie: KARIM }, redirect: "manual" });
  check("vue marque refusée à un prestataire", refused.status === 307 || refused.status === 303 || refused.status === 302, String(refused.status));
  return { tripId, vehicleId: vehicle.id, campaignId };
}

async function scenarioKarim(founder) {
  console.log("\n— Scénario 2 : prestataire démo (Karim, V001), sécurité, campagne de test, trajet —");
  // Sécurité de la route
  check("sans session : 401", (await state("")).status === 401);
  check("compte marque : 403", (await state(BRAND)).status === 403);
  let r = await api(KARIM, { action: "start", vehicleId: founder.vehicleId });
  check("IDOR : démarrer avec le véhicule d'un autre → 404", r.status === 404, String(r.status));
  r = await api(KARIM, { action: "points", tripId: founder.tripId, points: [{ lat: 50.85, lng: 4.35, t: new Date().toISOString() }] });
  check("IDOR : écrire dans le trajet d'un autre → 404", r.status === 404, String(r.status));
  r = await api(KARIM, { action: "end", tripId: founder.tripId });
  check("IDOR : terminer le trajet d'un autre → 404", r.status === 404, String(r.status));
  r = await api(KARIM, { action: "start", vehicleId: founder.vehicleId }, { origin: "https://exemple-malveillant.test" });
  check("autre origine : 403", r.status === 403, String(r.status));
  const nonJson = await fetch(`${BASE}/api/conduite`, { method: "POST", headers: { cookie: KARIM, origin: BASE, "content-type": "text/plain" }, body: "{}" });
  check("corps non JSON : 415", nonJson.status === 415, String(nonJson.status));

  // Campagne de test sur V001 depuis la fiche véhicule
  const page = await (await fetch(`${BASE}/admin/vehicules/V001`, { headers: { cookie: ADMIN } })).text();
  const v001 = hiddenValue(page, "vehicle-test-campaign-form", "vehicleId");
  if (v001) {
    const loc = await submitForm(ADMIN, "/admin/vehicules/V001", "vehicle-test-campaign-form", { kmTarget: "5" });
    check("campagne de test créée pour V001", /\/admin\/campagnes\/[0-9a-f-]{36}/.test(loc), loc);
  }
  const s0 = await state(KARIM);
  const v = s0.data.vehicles.find((x) => x.code === "V001");
  check("Karim voit « Vous roulez pour » Brasserie Nova et Marque test", v?.campaigns.some((c) => c.isTest) && v?.campaigns.some((c) => !c.isTest), v?.campaigns.map((c) => c.brand).join(", "));
  const before = s0.data.totals;
  const objBefore = testObjective(before);
  check("objectif de test de V001 pas encore compté", (objBefore?.done ?? 0) === 0, JSON.stringify(objBefore));

  // Trajet récent (les positions de démo de V001 datent d'il y a au moins 10 min) : 6 min, ~3,5 km.
  const t0 = Date.now() - 7 * 60_000;
  const start = await api(KARIM, { action: "start", vehicleId: v.id, at: new Date(t0).toISOString() });
  check("trajet démarré par Karim", start.status === 200, String(start.status));
  const tripId = start.data.trip.id;
  const pts = route([BXL.louise, BXL.trone, BXL.luxembourg, BXL.schuman], 32, t0);
  const half = Math.floor(pts.length / 2);
  await sendPoints(KARIM, tripId, pts.slice(0, half));
  // Traccar Client envoie en même temps : ignoré tant que l'écran chauffeur envoie (pas de double comptage).
  const tr = await fetch(`${BASE}/api/traccar/osmand?id=am-demo-karim01&lat=50.84&lon=4.37&timestamp=${Math.floor(new Date(pts[half - 1].t).getTime() / 1000) + 3}&speed=10`);
  const trBody = await tr.json().catch(() => null);
  check("Traccar ignoré pendant que l'écran envoie", tr.status === 200 && trBody?.stored === 0, JSON.stringify(trBody));
  await sendPoints(KARIM, tripId, pts.slice(half));
  const end = await api(KARIM, { action: "end", tripId });
  const fin = end.data.trip;
  const expected = expectedKm([pts]);
  check("km du trajet de Karim = calcul du navigateur", Math.abs(fin.kmMeasured - expected) < 0.01, `${fin.kmMeasured.toFixed(2)} km`);
  const after = end.data.totals;
  check("km du jour de V001 augmentent du trajet", Math.abs(after.kmToday - before.kmToday - fin.kmMeasured) < 0.05, `${before.kmToday.toFixed(1)} → ${after.kmToday.toFixed(1)} km`);
  check("objectif de test de V001 atteint", testObjective(after)?.done >= testObjective(after)?.target, JSON.stringify(testObjective(after)));
  const prest = await (await fetch(`${BASE}/prestataire`, { headers: { cookie: KARIM } })).text();
  check("espace prestataire : état honnête du suivi (plus de « Suivi actif »)", !prest.includes("Suivi actif") && prest.includes("Prêt — appuyez sur Démarrer"));
}

try {
  const health = await fetch(`${BASE}/api/health`).catch(() => null);
  if (!health?.ok) throw new Error(`serveur injoignable sur ${BASE} (lancez « npm run dev -- -p 3300 »)`);
  const founder = await scenarioFounder();
  await scenarioKarim(founder);
  console.log(fails ? `\n${fails} échec(s)` : "\nTout est vert. Les e-mails « [Test] Objectif atteint » sont dans les logs du serveur ([email:dry-run]).");
  process.exit(fails ? 1 : 0);
} catch (e) {
  console.error(e);
  process.exit(1);
}
