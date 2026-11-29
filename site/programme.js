/* Tempo : page « Programme ». Ma semaine (tous les sports), mes jours de musculation, mes programmes. */
(function () {
  "use strict";
  const TS = window.TempoStore, SW = window.TempoSemaine;
  const view = document.getElementById("sw-view");
  if (!TS || !SW || !view) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = ["L", "M", "M", "J", "V", "S", "D"];
  const fmtDate = (k) => new Date(k + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

  function cards() {
    const F = TS.get("carnet-fonte-v1") || {}, P = (F.program && F.program.days) || [], A = SW.accueil();
    const PL = TS.get("tempo-plan-v1"), today = SW.dk(new Date());
    const R = TS.get("tempo-rugby-v1"), M = TS.get("tempo-multi-v1") || {};
    const out = [];
    const nS = (F.sessions || []).length;
    out.push({ c: "var(--c-muscu)", k: "Musculation", t: P.length ? P.map((d) => d.name).join(" · ") : nS ? nS + " séance" + (nS > 1 ? "s" : "") + " notée" + (nS > 1 ? "s" : "") : "Pas encore de séances",
      s: A && A.start ? `Semaine ${Math.min(4, Math.max(1, Math.floor((new Date(SW.dk(new Date()) + "T12:00") - new Date(A.start + "T12:00")) / 864e5 / 7) + 1))} sur 4 · ` + (A.run ? "le renforcement de votre semaine de course" : `${A.per} séances par semaine, guidées`) : !P.length && nS ? "Enregistrez vos séances habituelles dans « Programme » du carnet : elles apparaîtront dans votre semaine" : A ? (A.run ? "Le renforcement de votre semaine de course, guidé pas à pas" : `${A.per} séances par semaine, guidées pas à pas`) : P.length ? "Votre rotation, dans l'ordre" : "Choisissez un programme tout prêt ou décrivez ce que vous voulez travailler",
      href: P.length || nS ? "carnet.html#programme" : "carnet.html", cta: P.length ? "Modifier" : nS ? "Organiser" : "Choisir" });
    const plan = PL && Array.isArray(PL.weeks) && PL.raceDate >= today;
    if (A && A.run && !plan) out.push({ c: "var(--c-course)", k: "Course à pied", t: "Course en alternance", s: `Marche et course douce, guidées pas à pas. Pour viser une course datée, créez un plan.`, href: "bienvenue.html#seance", cta: "Prochaine séance" });
    else out.push({ c: "var(--c-course)", k: "Course à pied", t: plan ? `${PL.title || "Plan de course"}, le ${fmtDate(PL.raceDate)}` : "Pas de plan de course",
      s: plan ? "Vos séances apparaissent dans la semaine ci-dessus" : "Un plan daté, du premier 5 km au marathon", href: plan ? "carnet-course.html" : "plan-entrainement.html", cta: plan ? "Voir" : "Créer un plan" });
    out.push({ c: "#e0a46e", k: "Rugby", t: R && R.set ? (R.match != null ? "Semaine calée sur le match" : "Semaine type") : "Semaine autour du match",
      s: "Préparation physique, prévention, technique et tests", href: "rugby.html", cta: R && R.set ? "Voir" : "Régler" });
    const n = (M.sessions || []).length;
    out.push({ c: "var(--c-cardio)", k: "Autres sports", t: n ? n + " séance" + (n > 1 ? "s" : "") + " notée" + (n > 1 ? "s" : "") : "Vélo, natation, foot…",
      s: "Notez-les pour les voir dans votre semaine", href: "multisport.html", cta: "Ouvrir" });
    return out;
  }

  function render() {
    const W = SW.week(7), A = SW.accueil(), F = TS.get("carnet-fonte-v1") || {};
    const hasMuscu = !!(A || ((F.program && F.program.days) || []).length);
    const md = SW.muscuDays();
    view.innerHTML = `
      <section class="sw-sec" aria-label="Aujourd'hui">${SW.todayCard()}</section>
      ${W.some((d) => d.items.length) ? "" : "<!-- semaine vide -->"}<section class="sw-sec" aria-labelledby="sw-w"${W.some((d) => d.items.length) ? "" : " hidden"}><div class="sw-h"><h2 id="sw-w">Ma semaine</h2><span class="sw-meta">${W.reduce((n, d) => n + d.items.filter((x) => x.done).length, 0)} faite${W.reduce((n, d) => n + d.items.filter((x) => x.done).length, 0) > 1 ? "s" : ""} · ${W.reduce((n, d) => n + d.items.filter((x) => x.planned && !x.done).length, 0)} prévue${W.reduce((n, d) => n + d.items.filter((x) => x.planned && !x.done).length, 0) > 1 ? "s" : ""}</span></div>${SW.weekList(W)}</section>
      ${hasMuscu ? `<section class="sw-sec"><div class="sw-h"><h2>Mes jours de ${A && A.run ? "séance" : "musculation"}</h2></div><p class="sw-p">Touchez un jour pour l'ajouter ou le retirer. La semaine ci-dessus suit vos choix.</p>
        <div class="sw-days" role="group" aria-label="Jours d'entraînement">${L.map((l, i) => `<button type="button" data-d="${i}" aria-pressed="${md.includes(i)}" aria-label="${SW.DAYS[i]}">${l}</button>`).join("")}</div></section>` : ""}
      <section class="sw-sec"><div class="sw-h"><h2>Mes programmes</h2></div><div class="sw-cards">${cards().map((c) => `<a class="sw-card" href="${c.href}" style="--k:${c.c}"><span class="sw-eyebrow">${c.k}</span><b>${esc(c.t)}</b><small>${esc(c.s)}</small><span class="sw-cta">${c.cta} →</span></a>`).join("")}</div></section>
      <section class="sw-sec sw-more"><a href="bienvenue.html">Refaire le questionnaire (objectif, niveau, temps)</a><a href="carnet.html#programme">Programme sur mesure : décrivez ce que vous voulez travailler</a></section>`;
  }

  view.addEventListener("click", (e) => {
    const b = e.target.closest("[data-d]");
    if (!b) return;
    const cur = SW.muscuDays(), d = +b.dataset.d;
    const next = cur.includes(d) ? cur.filter((x) => x !== d) : cur.concat(d);
    if (!next.length) return toast("Gardez au moins un jour");
    SW.setMuscuDays(next);
  });
  let tt;
  function toast(m) { const t = document.getElementById("sw-toast"); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 2600); }

  render();
  ["carnet-fonte-v1", "tempo-course-v1", "tempo-multi-v1", "tempo-plan-v1", "tempo-rugby-v1"].forEach((k) => TS.watch(k, render));
})();
