/* Tempo : page « Progrès ». Régularité (tous sports), meilleures séries de musculation, kilomètres,
   et, en affichage complet, la charge d'entraînement. Tout est calculé à partir des carnets ; rien n'est écrit,
   sauf le choix de l'affichage (simple ou complet). */
(function () {
  "use strict";
  const TS = window.TempoStore, SW = window.TempoSemaine, CH = window.TempoCharge;
  const view = document.getElementById("sw-view");
  if (!TS || !SW || !view) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString("fr-FR");
  const dk = SW.dk;
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const e1 = (kg, r) => (r > 0 && kg > 0 ? (r === 1 ? kg : kg * (1 + r / 30)) : 0);

  function weeks(n) {
    const m0 = monday(new Date()), W = [];
    for (let i = n - 1; i >= 0; i--) { const a = new Date(m0); a.setDate(m0.getDate() - 7 * i); const b = new Date(a); b.setDate(a.getDate() + 7); W.push({ a, b, ak: dk(a), bk: dk(b), n: 0, km: 0 }); }
    return W;
  }

  function data() {
    const F = TS.get("carnet-fonte-v1") || {}, C = TS.get("tempo-course-v1") || {}, M = TS.get("tempo-multi-v1") || {};
    const W = weeks(8);
    const lifts = F.sessions || [], runs = (C.sessions || []).filter((r) => r.type !== "marche"), multi = M.sessions || [];
    lifts.forEach((s) => { const k = dk(new Date(s.date)); W.forEach((w) => { if (k >= w.ak && k < w.bk) w.n++; }); });
    runs.forEach((r) => W.forEach((w) => { if (r.date >= w.ak && r.date < w.bk) { w.n++; w.km += +r.dist || 0; } }));
    multi.forEach((x) => W.forEach((w) => { if (x.date >= w.ak && x.date < w.bk) w.n++; }));
    // Semaines d'affilée avec au moins une séance (la semaine en cours compte si elle a déjà une séance)
    let streak = 0;
    for (let i = W.length - 1; i >= 0; i--) { if (W[i].n) streak++; else if (i === W.length - 1) continue; else break; }
    // Meilleure série par exercice (charge, sinon répétitions), avec la date du record
    const best = {};
    lifts.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((s) => (s.exercises || []).forEach((e) => (e.sets || []).forEach((x) => {
      const k = e.exId || e.name, cur = best[k];
      const v = x.kg > 0 ? e1(x.kg, x.reps) : x.sec ? x.sec / 1000 : (x.reps || 0) / 1000;
      if (!cur || v > cur.v + 1e-6) best[k] = { name: e.name, kg: x.kg || 0, reps: x.reps, sec: x.sec, v, date: s.date, first: !cur, e1: x.kg > 0 ? e1(x.kg, x.reps) : 0 };
    })));
    const recs = Object.values(best).filter((r) => !r.first).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
    const tops = Object.values(best).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
    const longest = runs.reduce((a, r) => (!a || +r.dist > +a.dist ? r : a), null);
    const total = { lifts: lifts.length, runs: runs.length, multi: multi.length, km: runs.reduce((t, r) => t + (+r.dist || 0), 0) };
    const body = (F.body || []).filter((b) => b.kg).sort((a, b) => (a.date < b.date ? -1 : 1));
    return { W, streak, recs, tops, longest, total, body, F };
  }

  const bars = (W, key, unit) => {
    const max = Math.max(1, ...W.map((w) => w[key]));
    return `<div class="pg-bars" role="img" aria-label="${unit} par semaine, 8 dernières semaines">${W.map((w, i) => `<span class="${i === W.length - 1 ? "now" : ""}"><i style="height:${Math.max(w[key] ? 8 : 2, Math.round((w[key] / max) * 100))}%"></i><small>${i === W.length - 1 ? "cette sem." : w.a.getDate() + "/" + (w.a.getMonth() + 1)}</small></span>`).join("")}</div>`;
  };
  const setTxt = (r) => (r.kg > 0 ? `${n1(r.kg)} kg × ${r.reps}` : r.sec ? `${r.sec} s` : `${r.reps} fois`);

  function render() {
    const D = data(), simple = SW.simple(), T = D.total;
    const any = T.lifts + T.runs + T.multi;
    let h = "";
    if (!any) {
      h = `<section class="sw-sec"><div class="sw-today sw-empty"><span class="sw-eyebrow">Progrès</span><b class="sw-title">Vos progrès apparaîtront ici</b><p>Dès votre première séance : régularité, meilleures séries, kilomètres. Tout se remplit tout seul.</p><a class="sw-go" href="${SW.today().todo ? SW.today().todo.href : "bienvenue.html"}">Faire ma première séance</a></div></section>`;
    } else {
      const thisW = D.W[D.W.length - 1].n, A = SW.accueil(), goal = A ? A.per : ((D.F.settings || {}).goal || 0);
      h += `<section class="sw-sec"><div class="sw-h"><h2>Régularité</h2></div>
        <div class="pg-tiles"><div><small>Cette semaine</small><b>${thisW}${goal ? `<span> / ${goal}</span>` : ""}</b><span>séance${thisW > 1 ? "s" : ""}</span></div><div><small>D'affilée</small><b>${D.streak}</b><span>semaine${D.streak > 1 ? "s" : ""} active${D.streak > 1 ? "s" : ""}</span></div><div><small>Au total</small><b>${any}</b><span>séance${any > 1 ? "s" : ""} notée${any > 1 ? "s" : ""}</span></div></div>
        ${bars(D.W, "n", "Séances")}
        <p class="sw-p">${D.streak >= 3 ? "Belle régularité : c'est elle qui fait progresser, bien plus que l'intensité." : thisW ? "Chaque séance compte. Gardez le rythme la semaine prochaine." : "Pas encore de séance cette semaine : la suivante est dans votre programme."}</p></section>`;
      if (T.lifts) {
        const list = D.recs.length ? D.recs : D.tops;
        h += `<section class="sw-sec"><div class="sw-h"><h2>${D.recs.length ? "Derniers records" : "Meilleures séries"}</h2><a class="sw-meta" href="carnet.html">Carnet →</a></div>
          <ul class="pg-list">${list.map((r) => `<li><span><b>${esc(r.name)}</b><small>${new Date(r.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</small></span><span class="pg-v">${setTxt(r)}${!simple && r.e1 ? `<small>max estimé ${n1(r.e1)} kg</small>` : ""}</span></li>`).join("")}</ul>
          ${D.recs.length ? "" : `<p class="sw-p">Battez une de ces séries (plus lourd ou plus de répétitions) et elle s'affichera ici comme record.</p>`}</section>`;
      }
      if (T.runs) {
        h += `<section class="sw-sec"><div class="sw-h"><h2>Course à pied</h2><a class="sw-meta" href="carnet-course.html">Carnet →</a></div>
          <div class="pg-tiles"><div><small>Cette semaine</small><b>${n1(D.W[D.W.length - 1].km)}</b><span>km</span></div><div><small>Au total</small><b>${n1(T.km)}</b><span>km en ${T.runs} sortie${T.runs > 1 ? "s" : ""}</span></div>${D.longest ? `<div><small>Plus longue</small><b>${n1(+D.longest.dist)}</b><span>km</span></div>` : ""}</div>
          ${bars(D.W, "km", "Kilomètres")}</section>`;
      }
      if (D.body.length > 1) {
        const a = D.body[0], b = D.body[D.body.length - 1], d = b.kg - a.kg;
        h += `<section class="sw-sec"><div class="sw-h"><h2>Poids</h2><a class="sw-meta" href="carnet.html">Corps →</a></div><div class="pg-tiles"><div><small>Aujourd'hui</small><b>${n1(b.kg)}</b><span>kg</span></div><div><small>Depuis le ${new Date(a.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</small><b>${d > 0 ? "+" : d < 0 ? "−" : ""}${n1(Math.abs(d))}</b><span>kg</span></div></div></section>`;
      }
      if (!simple && CH) {
        const a = CH.acwr(CH.entries(TS));
        h += `<section class="sw-sec"><div class="sw-h"><h2>Charge d'entraînement</h2><a class="sw-meta" href="multisport.html">Détail →</a></div>
          ${a.enough && a.zone ? `<div class="pg-charge" style="--z:${a.zone.color}"><b>${esc(a.zone.label)}</b><p>${esc(a.zone.text)}</p><small>Vos 7 derniers jours comparés à vos 4 dernières semaines : ${a.ratio.toFixed(2).replace(".", ",")}</small></div>` : `<p class="sw-p">Il faut environ 3 semaines de séances notées pour comparer votre semaine à vos habitudes.</p>`}</section>`;
      }
    }
    h += `<section class="sw-sec pg-mode"><div class="sw-h"><h2>Affichage</h2></div><p class="sw-p">L'affichage simple garde l'essentiel et cache les indicateurs pour sportifs confirmés (charge d'entraînement, charge maximale estimée…).</p>
      <div class="sw-seg" role="group" aria-label="Affichage">${[["simple", "Simple"], ["complet", "Complet"]].map(([v, l]) => `<button type="button" data-mode="${v}" aria-pressed="${(simple ? "simple" : "complet") === v}">${l}</button>`).join("")}</div></section>`;
    view.innerHTML = h;
  }

  view.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) { SW.setMode(b.dataset.mode); render(); } });
  render();
  ["carnet-fonte-v1", "tempo-course-v1", "tempo-multi-v1"].forEach((k) => TS.watch(k, render));
})();
