/**
 * Simulation de trajets dans Bruxelles par la route de l'écran chauffeur (/api/conduite), en mode démo.
 * Aucun vrai e-mail : lancer le serveur sans SENDGRID_API_KEY (les e-mails sont écrits dans ses logs).
 *
 *   npm run dev -- -p 3300           (base de démo)
 *   npm run simulate:trip            (BASE_URL=http://localhost:3300 par défaut)
 *
 * Le serveur n'accepte qu'un démarrage antidaté de 5 min et aucun point futur : la simulation se déroule donc
 * en temps réel (environ 14 min, dont la coupure de 10 min ; SIM_GAP_MIN=4 pour un essai plus court).
 *
 * Scénario 1 — le fondateur (compte admin) :
 *   « Créer mon véhicule de test », campagne de test refusée sur le véhicule d'un propriétaire, un seul trajet
 *   ouvert par compte, trajet avec 2 arrêts, coupure (km estimés à part), rechargement en plein trajet,
 *   objectif atteint, vue marque avec le tracé, suppression limitée au véhicule de test.
 * Scénario 2 — le prestataire démo (Karim, V001, vraie campagne Brasserie Nova) :
 *   sécurité (rôle, origine, IDOR entre prestataire et admin), démarrage antidaté borné, vitesse impossible,
 *   point futur sans blocage, Traccar sans double comptage, km du jour.
 */

const BASE = (process.env.BASE_URL ?? "http://localhost:3300").replace(/\/$/, "");
const GAP_MIN = Number(process.env.SIM_GAP_MIN ?? 10);
const ADMIN = "adsmove_demo=admin";
const KARIM = "adsmove_demo=prestataire";
const BRAND = "adsmove_demo=marque";

let fails = 0;
const check = (name, cond, extra = "") => {
  if (!cond) fails++;
  console.log(`${cond ? "OK  " : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const iso = (ms) => new Date(ms).toISOString();

/* ---------- Règles de km (copie de src/lib/trip-math.ts) ---------- */
const rad = (x) => (x * Math.PI) / 180;
function hav(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
function stepKm(a, b) {
  const gapMin = (new Date(b.t) - new Date(a.t)) / 60_000;
  const km = hav(a, b);
  return gapMin > 0 && gapMin <= 30 && km / (gapMin / 60) <= 150 && km >= 0.03 ? km : 0;
}
/** Km mesurés attendus : même chaîne que le serveur, coupée à chaque reprise et à chaque coupure. */
const expectedKm = (segments) => segments.reduce((km, seg) => km + seg.slice(1).reduce((a, p, i) => a + stepKm(seg[i], p), 0), 0);

/* ---------- Itinéraire : un point toutes les 10 s ---------- */
const BXL = {
  midi: [50.8357, 4.3355], lemonnier: [50.8418, 4.3437], bourse: [50.8483, 4.3497], rogier: [50.8556, 4.3586],
  nord: [50.8603, 4.3615], schaerbeek: [50.8676, 4.3737], meiser: [50.8538, 4.3964], montgomery: [50.8382, 4.4082],
  cinquantenaire: [50.8402, 4.393], schuman: [50.8427, 4.3804], luxembourg: [50.8387, 4.3732], trone: [50.8403, 4.3647],
  louise: [50.8275, 4.358], flagey: [50.8275, 4.372],
};
/** n points (un toutes les 10 s à partir de t0 + 10 s) le long des repères, à vitesse constante. */
function drive(stops, kmh, t0, n) {
  const legs = stops.slice(1).map((b, i) => ({ a: { lat: stops[i][0], lng: stops[i][1] }, b: { lat: b[0], lng: b[1] } }));
  const pts = [];
  let li = 0;
  let f = 0;
  for (let i = 1; i <= n && li < legs.length; i++) {
    let step = (kmh * 10) / 3600; // km parcourus en 10 s
    while (li < legs.length && step > 0) {
      const len = hav(legs[li].a, legs[li].b);
      const left = len * (1 - f);
      if (step < left) { f += step / len; step = 0; } else { step -= left; li++; f = 0; }
    }
    const L = legs[Math.min(li, legs.length - 1)];
    const ff = li >= legs.length ? 1 : f;
    pts.push({ lat: +(L.a.lat + (L.b.lat - L.a.lat) * ff).toFixed(6), lng: +(L.a.lng + (L.b.lng - L.a.lng) * ff).toFixed(6), t: iso(t0 + i * 10_000), speed: kmh, acc: 8 });
  }
  return pts;
}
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
async function sendPoints(cookie, tripId, pts) {
  let last;
  for (let i = 0; i < pts.length; i += 30) {
    last = await api(cookie, { action: "points", tripId, points: pts.slice(i, i + 30) });
    if (last.status !== 200) throw new Error(`points ${last.status} ${JSON.stringify(last.data)}`);
  }
  return last.data;
}
/** Soumet un formulaire « server action » du back-office comme un navigateur sans JavaScript. */
async function submitForm(cookie, pagePath, testId, fields) {
  const html = await (await fetch(`${BASE}${pagePath}`, { headers: { cookie } })).text();
  const m = new RegExp(`<form[^>]*data-testid="${testId}"[^>]*>([\\s\\S]*?)</form>`).exec(html);
  if (!m) return `formulaire ${testId} absent`;
  const fd = new FormData();
  for (const [, name, value] of m[1].matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/g)) fd.append(name, value ?? "");
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  const res = await fetch(`${BASE}${pagePath}`, { method: "POST", headers: { cookie, origin: BASE }, body: fd, redirect: "manual" });
  return decodeURIComponent(res.headers.get("location") ?? res.headers.get("x-action-redirect") ?? "");
}
const testObjective = (totals) => totals?.objectives.find((o) => o.isTest && o.type === "km");

async function createMyTestVehicle() {
  const loc = await submitForm(ADMIN, "/admin/campagnes", "my-test-vehicle-form", {});
  const code = /Véhicule de test (V\d+) créé/.exec(loc)?.[1];
  const v = (await state(ADMIN)).data?.vehicles?.find((x) => x.code === code);
  return { loc, v };
}
async function createTestCampaign(vehicleId) {
  const loc = await submitForm(ADMIN, "/admin/campagnes", "test-campaign-form", { vehicleId, kmTarget: "5" });
  return { loc, campaignId: /\/admin\/campagnes\/([0-9a-f-]{36})\?ok=/.exec(loc)?.[1] };
}

async function scenarioFounder(karimV001) {
  console.log(`\n— Scénario 1 : fondateur (admin), « Créer mon véhicule de test », 2 arrêts, coupure de ${GAP_MIN} min, rechargement —`);
  const A = await createMyTestVehicle();
  check("« Créer mon véhicule de test »", !!A.v, A.loc.slice(0, 90));
  const refused = await submitForm(ADMIN, "/admin/campagnes", "test-campaign-form", { vehicleId: karimV001, kmTarget: "5" });
  check("campagne de test refusée sur le véhicule d'un propriétaire (V001)", refused.includes("err=") && !/\?ok=/.test(refused), refused.slice(0, 120));
  const campA = await createTestCampaign(A.v.id);
  check("campagne de test créée sur mon véhicule de test", !!campA.campaignId, campA.loc.slice(0, 90));

  const s0 = await state(ADMIN);
  check("l'admin ne voit que des véhicules de test (pas V001)", !s0.data.vehicles.some((v) => v.code === "V001"), s0.data.vehicles.map((v) => v.code).join(", "));
  const before = (await state(ADMIN, `?vehicle=${A.v.id}`)).data.totals;
  check("objectif de test « à faire » avant le trajet", testObjective(before)?.done === 0, JSON.stringify(testObjective(before)));

  // Un seul trajet ouvert par compte, même en appuyant sur deux véhicules en même temps.
  const B = await createMyTestVehicle();
  const campB = await createTestCampaign(B.v.id);
  const race = await Promise.all([A.v.id, B.v.id].map((vehicleId) => api(ADMIN, { action: "start", vehicleId })));
  check("deux Démarrer simultanés sur deux véhicules : un seul trajet", race.filter((r) => r.status === 200).length === 1 && race.some((r) => r.status === 409), race.map((r) => r.status).join(", "));
  for (const r of race) if (r.data?.trip?.id) await api(ADMIN, { action: "end", tripId: r.data.trip.id });

  // Trajet complet (temps réel)
  const t0 = Date.now() - 4.5 * 60_000;
  const start = await api(ADMIN, { action: "start", vehicleId: A.v.id, at: iso(t0) });
  check("trajet démarré", start.status === 200 && start.data.trip?.status === "en-cours", String(start.status));
  const tripId = start.data.trip.id;
  const seg1 = drive([BXL.midi, BXL.lemonnier, BXL.bourse, BXL.rogier, BXL.nord], 55, t0, 24);
  await sendPoints(ADMIN, tripId, seg1);
  const stop1 = Date.now();
  let r = await api(ADMIN, { action: "stop", tripId, at: iso(stop1) });
  check("arrêt 1 (GPS coupé)", r.data?.trip?.status === "en-arret");
  await sleep(5_000);
  const resume1 = Date.now();
  r = await api(ADMIN, { action: "resume", tripId, at: iso(resume1) });
  check("reprise 1", r.data?.trip?.status === "en-cours");
  await sleep(65_000);
  const seg2 = drive([BXL.nord, BXL.schaerbeek, BXL.meiser], 45, resume1, 6);
  await sendPoints(ADMIN, tripId, seg2);
  console.log(`     … coupure du suivi : ${GAP_MIN} min sans point (app en arrière-plan)`);
  await sleep(GAP_MIN * 60_000 + 65_000);
  const afterGap = endOf(seg2) + GAP_MIN * 60_000;
  const seg3 = drive([BXL.montgomery, BXL.cinquantenaire, BXL.schuman], 45, afterGap - 10_000, 6);
  seg3[0].gap = true; // l'écran signale le retour de l'arrière-plan
  await sendPoints(ADMIN, tripId, seg3);
  const stop2 = Date.now();
  await api(ADMIN, { action: "stop", tripId, at: iso(stop2) });

  const reload = await state(ADMIN, "?route=1");
  const t = reload.data?.trip;
  check("rechargement : trajet retrouvé, en arrêt", t?.id === tripId && t?.status === "en-arret", t?.status);
  check("rechargement : 2 arrêts mémorisés", t?.stopCount === 2, String(t?.stopCount));
  check("rechargement : tracé renvoyé", (reload.data?.route?.length ?? 0) >= 30, `${reload.data?.route?.length} points`);
  const gapDist = hav(seg2.at(-1), seg3[0]);
  check(`coupure : suivi interrompu ≈ ${GAP_MIN} min`, Math.abs((t?.untrackedSeconds ?? 0) - GAP_MIN * 60) <= 15, `${t?.untrackedSeconds} s`);
  check("coupure : km estimés = vol d'oiseau × 1,3, à part", Math.abs((t?.kmEstimated ?? 0) - gapDist * 1.3) < 0.01, `${t?.kmEstimated?.toFixed(2)} km estimés`);

  await sleep(5_000);
  const resume2 = Date.now();
  await api(ADMIN, { action: "resume", tripId, at: iso(resume2) });
  await sleep(65_000);
  // Reprise là où le segment 3 s'est arrêté : le véhicule n'a pas bougé pendant l'arrêt.
  const seg4 = drive([[seg3.at(-1).lat, seg3.at(-1).lng], BXL.schuman, BXL.luxembourg, BXL.trone, BXL.louise], 45, resume2, 6);
  await sendPoints(ADMIN, tripId, seg4);
  const endAt = Date.now();
  const end = await api(ADMIN, { action: "end", tripId, at: iso(endAt) });
  const fin = end.data?.trip;
  check("trajet terminé", fin?.status === "termine");
  const expected = expectedKm([seg1, seg2, seg3, seg4]);
  check("km mesurés du trajet = calcul du navigateur", Math.abs(fin.kmMeasured - expected) < 0.01, `${fin.kmMeasured.toFixed(2)} km (attendu ${expected.toFixed(2)})`);
  const startedAt = new Date(fin.startedAt).getTime();
  const drive_s = (stop1 - startedAt + (stop2 - resume1) - GAP_MIN * 60_000 + (endAt - resume2)) / 1000;
  check("temps de conduite sans arrêts ni coupure", Math.abs(fin.drivingSeconds - drive_s) <= 3, `${Math.round(fin.drivingSeconds)} s (attendu ${Math.round(drive_s)})`);
  check("temps d'arrêt mesuré", Math.abs(fin.stopSeconds - (resume1 - stop1 + resume2 - stop2) / 1000) <= 3, `${fin.stopSeconds} s`);
  const after = end.data.totals;
  check("km du jour (mesurés) = km du trajet", Math.abs(after.kmToday - before.kmToday - fin.kmMeasured) < 0.05, `${before.kmToday.toFixed(1)} → ${after.kmToday.toFixed(1)} km`);
  check("km estimés du jour à part", Math.abs(after.kmEstimatedToday - fin.kmEstimated) < 0.01);
  check("objectif de test « Rouler 5 km » atteint", testObjective(after)?.done >= 5, JSON.stringify(testObjective(after)));

  const html = await (await fetch(`${BASE}/marque/apercu/${campA.campaignId}`, { headers: { cookie: ADMIN } })).text();
  check("vue marque : lecture seule + mention test", html.includes("brand-preview-banner") && html.includes("brand-test-tag"));
  check("vue marque : le tracé du trajet est sur la carte", html.includes(String(seg1[0].lat)) && html.includes(String(seg4.at(-1).lng)));
  check("vue marque : suivi interrompu mentionné", html.includes("Suivi interrompu"));
  const refusedView = await fetch(`${BASE}/marque/apercu/${campA.campaignId}`, { headers: { cookie: KARIM }, redirect: "manual" });
  check("vue marque refusée à un prestataire", [302, 303, 307].includes(refusedView.status), String(refusedView.status));
  return { tripId, campA: campA.campaignId, vehicleA: A.v.id, campB: campB.campaignId, vehicleB: B.v.id };
}

async function scenarioKarim(founder) {
  console.log("\n— Scénario 2 : prestataire démo (Karim, V001, vraie campagne Brasserie Nova) —");
  check("sans session : 401", (await state("")).status === 401);
  check("compte marque : 403", (await state(BRAND)).status === 403);
  let r = await api(KARIM, { action: "start", vehicleId: founder.vehicleA });
  check("IDOR : Karim démarre le véhicule de test de l'admin → 404", r.status === 404, String(r.status));
  r = await api(KARIM, { action: "end", tripId: founder.tripId });
  check("IDOR : Karim termine le trajet de l'admin → 404", r.status === 404, String(r.status));
  r = await api(KARIM, { action: "start", vehicleId: founder.vehicleA }, { origin: "https://exemple-malveillant.test" });
  check("autre origine : 403", r.status === 403, String(r.status));
  const nonJson = await fetch(`${BASE}/api/conduite`, { method: "POST", headers: { cookie: KARIM, origin: BASE, "content-type": "text/plain" }, body: "{}" });
  check("corps non JSON : 415", nonJson.status === 415, String(nonJson.status));

  const s0 = await state(KARIM);
  const v = s0.data.vehicles.find((x) => x.code === "V001");
  check("Karim roule pour sa vraie campagne seulement", v?.campaigns.length === 1 && !v.campaigns[0].isTest, v?.campaigns.map((c) => c.brand).join(", "));
  const before = s0.data.totals;

  // Démarrage antidaté de 2 h : ramené à 5 min ; les points d'il y a 2 h sont refusés.
  const start = await api(KARIM, { action: "start", vehicleId: v.id, at: iso(Date.now() - 2 * 3_600_000) });
  check("trajet démarré par Karim", start.status === 200, String(start.status));
  const tripId = start.data.trip.id;
  check("démarrage antidaté borné à 5 min", Date.now() - new Date(start.data.trip.startedAt).getTime() <= 5 * 60_000 + 2_000, start.data.trip.startedAt);
  const old = await api(KARIM, { action: "points", tripId, points: drive([BXL.midi, BXL.nord], 140, Date.now() - 2 * 3_600_000, 30) });
  check("points d'il y a 2 h refusés (km bornés par le temps réel)", old.data?.stored === 0, `stored ${old.data?.stored}`);

  // L'admin ne peut ni voir ni toucher le trajet de Karim.
  const adminView = await state(ADMIN);
  check("l'admin ne voit pas V001", !adminView.data.vehicles.some((x) => x.code === "V001"));
  r = await api(ADMIN, { action: "start", vehicleId: v.id });
  check("l'admin ne peut pas démarrer V001 → 404", r.status === 404, String(r.status));
  r = await api(ADMIN, { action: "points", tripId, points: [{ lat: 50.85, lng: 4.36, t: iso(Date.now()) }] });
  check("l'admin ne peut pas écrire dans le trajet de Karim → 404", r.status === 404, String(r.status));
  r = await api(ADMIN, { action: "end", tripId });
  check("l'admin ne peut pas terminer le trajet de Karim → 404", r.status === 404, String(r.status));

  const t0 = Date.now() - 4 * 60_000;
  const pts = drive([BXL.louise, BXL.trone, BXL.luxembourg, BXL.schuman], 40, t0, 22);
  const half = Math.floor(pts.length / 2);
  await sendPoints(KARIM, tripId, pts.slice(0, half));
  const tr = await fetch(`${BASE}/api/traccar/osmand?id=am-demo-karim01&lat=50.84&lon=4.37&timestamp=${Math.floor(new Date(pts[half - 1].t).getTime() / 1000) + 3}&speed=10`);
  const trBody = await tr.json().catch(() => null);
  check("Traccar ignoré pendant que l'écran envoie", tr.status === 200 && trBody?.stored === 0, JSON.stringify(trBody));
  await sendPoints(KARIM, tripId, pts.slice(half));

  const last = pts.at(-1);
  const jump = await api(KARIM, { action: "points", tripId, points: [{ lat: last.lat + 0.09, lng: last.lng, t: iso(endOf(pts) + 10_000) }] });
  check("vitesse impossible (> 200 km/h) : point rejeté", jump.data?.stored === 0, `stored ${jump.data?.stored}`);
  const future = await api(KARIM, { action: "points", tripId, points: [{ lat: last.lat, lng: last.lng, t: iso(Date.now() + 4.5 * 60_000) }] });
  await sleep(1_500);
  const nextPt = await api(KARIM, { action: "points", tripId, points: [{ lat: last.lat, lng: last.lng, t: iso(Date.now()) }] });
  check("point futur (+4,5 min) recalé, sans bloquer le suivant", future.data?.stored === 1 && nextPt.data?.stored === 1 && new Date(future.data?.trip?.lastPointAt).getTime() <= Date.now(), `${future.data?.stored} puis ${nextPt.data?.stored}`);

  const end = await api(KARIM, { action: "end", tripId });
  const fin = end.data.trip;
  const expected = expectedKm([pts]);
  check("km du trajet de Karim = calcul du navigateur", Math.abs(fin.kmMeasured - expected) < 0.01, `${fin.kmMeasured.toFixed(2)} km`);
  const after = end.data.totals;
  check("km du jour de V001 augmentent du trajet", Math.abs(after.kmToday - before.kmToday - fin.kmMeasured) < 0.05, `${before.kmToday.toFixed(1)} → ${after.kmToday.toFixed(1)} km`);
  const prest = await (await fetch(`${BASE}/prestataire`, { headers: { cookie: KARIM } })).text();
  check("espace prestataire : état honnête du suivi", !prest.includes("Suivi actif") && prest.includes("Prêt — appuyez sur Démarrer"));
  return after;
}

async function cleanup(founder, karimAfter) {
  console.log("\n— Nettoyage : suppression limitée aux données de test —");
  let loc = await submitForm(ADMIN, `/admin/campagnes/${founder.campA}`, "test-campaign-delete-form", {});
  check("campagne de test supprimée", loc.includes("ok="), loc.slice(0, 90));
  const a = (await state(ADMIN, `?vehicle=${founder.vehicleA}`)).data.totals;
  check("km de test effacés pour le véhicule de test", a.kmToday === 0 && a.kmEstimatedToday === 0, `${a.kmToday} / ${a.kmEstimatedToday}`);
  const k = (await state(KARIM)).data.totals;
  check("km réels de Karim intacts", Math.abs(k.kmToday - karimAfter.kmToday) < 0.001, `${k.kmToday.toFixed(1)} km`);
  loc = await submitForm(ADMIN, `/admin/campagnes/${founder.campB}`, "test-campaign-delete-form", {});
  for (const id of [founder.vehicleA, founder.vehicleB]) {
    const html = await (await fetch(`${BASE}/admin/campagnes`, { headers: { cookie: ADMIN } })).text();
    const m = new RegExp(`<form[^>]*>(?:(?!</form>)[\\s\\S])*?name="vehicleId" value="${id}"[\\s\\S]*?</form>`).exec(html);
    if (!m) continue;
    const fd = new FormData();
    for (const [, n, val] of m[0].matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/g)) fd.append(n, val ?? "");
    await fetch(`${BASE}/admin/campagnes`, { method: "POST", headers: { cookie: ADMIN, origin: BASE }, body: fd, redirect: "manual" });
  }
  const left = (await state(ADMIN)).data.vehicles.filter((x) => [founder.vehicleA, founder.vehicleB].includes(x.id));
  check("véhicules de test supprimés", left.length === 0, left.map((x) => x.code).join(", "));
}

try {
  const health = await fetch(`${BASE}/api/health`).catch(() => null);
  if (!health?.ok) throw new Error(`serveur injoignable sur ${BASE} (lancez « npm run dev -- -p 3300 »)`);
  const karimV001 = (await state(KARIM)).data.vehicles.find((x) => x.code === "V001").id;
  const founder = await scenarioFounder(karimV001);
  const karimAfter = await scenarioKarim(founder);
  await cleanup(founder, karimAfter);
  console.log(fails ? `\n${fails} échec(s)` : "\nTout est vert. Les e-mails « [Test] Objectif atteint » sont dans les logs du serveur ([email:dry-run]).");
  process.exit(fails ? 1 : 0);
} catch (e) {
  console.error(e);
  process.exit(1);
}
