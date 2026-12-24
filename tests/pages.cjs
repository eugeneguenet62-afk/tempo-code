/* Tempo : vérifie chaque page sur téléphone, sur ordinateur et avec les animations réduites.
   - rien ne déborde (scrollWidth === clientWidth) ;
   - aucune erreur JavaScript ni erreur dans la console ;
   - la barre principale a bien ses 4 onglets (Aujourd'hui, Programme, Repas, Progrès).
   Usage : npm run serve (dans un autre terminal), puis npm run test:pages
   Adresse testée : BASE (par défaut http://127.0.0.1:3140). */
const { chromium, devices } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:3140";
const PAGES = ["index", "programme", "progres", "bienvenue", "carnet", "musculation", "exercices-3d", "carnet-course", "plan-entrainement", "allure", "zones-cardiaques", "tests", "rugby", "multisport", "nutrition", "calories", "compte", "apropos", "confidentialite", "mentions-legales", "404"];
const NO_NAV = new Set(["bienvenue"]); // parcours d'accueil : volontairement sans barre
(async () => {
  const b = await chromium.launch();
  const bad = [];
  const modes = [["téléphone", { ...devices["iPhone 13"] }], ["ordinateur", { viewport: { width: 1280, height: 800 } }], ["animations réduites", { viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }]];
  for (const [mode, opt] of modes) {
    const c = await b.newContext({ ...opt, serviceWorkers: "block" });
    const p = await c.newPage();
    p.on("pageerror", (e) => bad.push(`${mode} ${p.url()} : ${e.message}`));
    p.on("console", (m) => m.type() === "error" && !/gstatic|googleapis|Failed to load resource/.test(m.text()) && bad.push(`${mode} ${p.url()} : ${m.text()}`));
    await p.route(/gstatic|googleapis|cloudflareinsights/, (r) => r.abort());
    for (const pg of PAGES) {
      await p.goto(`${BASE}/${pg}`);
      await p.waitForTimeout(400);
      const [sw, cw, tabs] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.querySelectorAll(".gnav a").length]);
      if (sw !== cw) bad.push(`${mode} ${pg} : déborde (${sw} > ${cw})`);
      if (!NO_NAV.has(pg) && tabs !== 4) bad.push(`${mode} ${pg} : ${tabs} onglets dans la barre au lieu de 4`);
    }
    await c.close();
  }
  await b.close();
  if (bad.length) { console.log("Problèmes :\n- " + bad.join("\n- ")); process.exit(1); }
  console.log(`OK : ${PAGES.length} pages × ${modes.length} affichages, rien ne déborde, aucune erreur.`);
})();
