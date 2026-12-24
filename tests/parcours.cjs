/* Tempo : parcours d'accueil de bout en bout, dans un navigateur sans compte (rien n'est envoyé nulle part).
   1. Débutant, « Me remettre en forme », à la maison : 3 questions → séance guidée → profil → semaine.
   2. Coureur : la séance est notée dans le carnet de course, avec une distance estimée.
   3. Fin de cycle (4 semaines) : « Passer au niveau au-dessus » monte bien le niveau.
   4. Rugby : la semaine de la page Programme reprend celle de la page Rugby ; séance oubliée signalée.
   5. Exercices en 3D : la page suit l'exercice choisi ; la fiche du carnet passe en 3D (ou l'explique si l'appareil ne peut pas).
   Usage : npm run serve (dans un autre terminal), puis npm run test:parcours */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:3140";
const bad = [];
const check = (ok, msg) => { if (!ok) bad.push(msg); };

async function newPage(b, w = 390, h = 844) {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  const p = await c.newPage();
  p.on("pageerror", (e) => bad.push(`${p.url()} : ${e.message}`));
  await p.route(/gstatic|googleapis|cloudflareinsights/, (r) => r.abort());
  return p;
}
async function answer(p, goal, level, place) {
  await p.goto(`${BASE}/bienvenue`, { waitUntil: "networkidle" });
  await p.click("[data-b=next]");
  await p.click(`[data-b=goal][data-v=${goal}]`); await p.waitForTimeout(250);
  await p.click(`[data-b=level][data-v="${level}"]`); await p.waitForTimeout(250);
  await p.click(`[data-b=place][data-v=${place}]`);
  await p.click("[data-b=next]");
}
async function runSession(p) {
  await p.click("[data-b=go]");
  for (let n = 0; n < 80 && !(await p.$(".bv-done")); n++) {
    if (await p.$("[data-b=skip-rest]")) { await p.click("[data-b=skip-rest]"); continue; }
    if (await p.$("[data-b=set-done]")) { await p.click("[data-b=set-done]"); continue; }
    if (await p.$("[data-b=timer]")) { await p.click("[data-b=timer]"); await p.waitForTimeout(150); if (await p.$("[data-b=timer-done]")) { await p.click("[data-b=timer-done]"); continue; } }
    await p.click("[data-b=next-ex]");
  }
  check(!!(await p.$(".bv-done")), "la séance guidée n'arrive pas à l'écran de fin");
}
const noOverflow = async (p, where) => { const [a, b] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); check(a === b, `${where} : déborde (${a} > ${b})`); };

(async () => {
  const b = await chromium.launch();

  // 1. Débutant à la maison
  let p = await newPage(b);
  await answer(p, "forme", 1, "maison");
  check(/Votre programme est prêt/.test(await p.textContent(".bv-h2")), "écran « programme prêt » absent");
  await noOverflow(p, "programme prêt");
  await runSession(p);
  await p.click("[data-b=sex][data-v=h]"); await p.fill("#bv-age", "45"); await p.fill("#bv-cm", "178"); await p.fill("#bv-kg", "86");
  await p.click(".bv-acc [data-b=save]"); await p.waitForURL(/programme/);
  const prof = await p.evaluate(() => TempoStore.profile());
  check(prof.age === 45 && prof.kg === 86, "le profil saisi en fin de séance n'est pas enregistré");
  check(await p.evaluate(() => document.documentElement.classList.contains("simple")), "un débutant devrait être en affichage simple");
  check((await p.textContent(".sw-week")).includes("Remise en route"), "la séance faite n'apparaît pas dans « Ma semaine »");
  await p.goto(`${BASE}/index`, { waitUntil: "networkidle" });
  check(await p.isVisible("#h-day"), "l'accueil n'affiche pas la séance du jour");

  // 3. Fin de cycle, sur la même visite
  await p.evaluate(() => { const F = TempoStore.get("carnet-fonte-v1"); const d = new Date(); d.setDate(d.getDate() - 25); F.settings.accueil.start = d.toISOString().slice(0, 10); TempoStore.set("carnet-fonte-v1", F); });
  await p.goto(`${BASE}/bienvenue#seance`, { waitUntil: "networkidle" });
  check(/Semaine 4 sur 4/.test(await p.textContent(".bv-eyebrow")), "la progression sur 4 semaines n'est pas affichée");
  await runSession(p);
  await p.click("[data-b=cycle][data-v=up]");
  await p.click(".bv-acc [data-b=save]"); await p.waitForURL(/programme/);
  check((await p.evaluate(() => TempoStore.get("carnet-fonte-v1").settings.accueil.level)) === 2, "« Passer au niveau au-dessus » ne monte pas le niveau");
  await p.context().close();

  // 2. Coureur
  p = await newPage(b, 1280, 600);
  await answer(p, "courir", 2, "dehors");
  await runSession(p);
  check(!!(await p.inputValue("#bv-km")), "pas de distance estimée pour la course");
  await p.click(".bv-acc [data-b=save]"); await p.waitForURL(/programme/);
  const runs = await p.evaluate(() => (TempoStore.get("tempo-course-v1") || {}).sessions || []);
  check(runs.length === 1 && runs[0].dist > 0, "la course n'est pas notée dans le carnet de course");
  await p.context().close();

  // 4. Rugby et séance oubliée
  p = await newPage(b);
  await p.goto(`${BASE}/rugby`, { waitUntil: "networkidle" });
  await p.evaluate(() => {
    TempoStore.set("tempo-rugby-v1", { set: true, poste: "pil", match: 3, club: [0, 2], period: "saison", done: [] });
    TempoStore.set("carnet-fonte-draft", { id: "d", dayName: "Poussée", start: Date.now() - 5 * 864e5, exercises: [] });
  });
  await p.goto(`${BASE}/programme`, { waitUntil: "networkidle" });
  const wk = await p.textContent(".sw-week");
  check(/Jour de match/.test(wk) && /Récupération/.test(wk), "la semaine rugby de Programme ne reprend pas celle de la page Rugby");
  await p.goto(`${BASE}/carnet`, { waitUntil: "networkidle" });
  check(!!(await p.$(".stale")), "la séance oubliée depuis 5 jours n'est pas signalée");
  await p.context().close();

  // 5. Exercices en 3D
  const pret = (sel) => p.waitForSelector(`${sel} canvas, ${sel}[data-erreur]`, { timeout: 60000 }).catch(() => bad.push(`3D : rien ne s'affiche dans ${sel}`));
  p = await newPage(b);
  await p.goto(`${BASE}/exercices-3d#curl-barre`); await pret("#x3-vue");
  check((await p.textContent("#x3-nom")) === "Curl barre", "la page 3D n'ouvre pas l'exercice de l'adresse");
  await p.fill("#x3-q", "souleve roumain"); await p.click("#x3-noms button >> nth=0");
  check(/roumain/.test(await p.textContent("#x3-nom")) && /#souleve-de-terre-roumain/.test(p.url()), "la recherche de la page 3D ne change pas d'exercice");
  await noOverflow(p, "exercices en 3D");
  await p.goto(`${BASE}/carnet#programme`, { waitUntil: "networkidle" });
  if (await p.isVisible("#sheet [data-a=close]")) await p.click("#sheet [data-a=close] >> nth=0");
  await p.evaluate(() => document.querySelectorAll("#view details").forEach((d) => { d.open = true; }));
  await p.click("[data-a=pex-add] >> nth=0"); await p.fill("#xp-q", "crunch"); await p.click(".xp-open >> nth=0");
  await p.click("#xf-3d-go"); await pret(".xf-3d > div");
  await p.context().close();

  await b.close();
  if (bad.length) { console.log("Problèmes :\n- " + bad.join("\n- ")); process.exit(1); }
  console.log("OK : parcours débutant, coureur, fin de cycle, rugby, séance oubliée et exercices en 3D.");
})();
