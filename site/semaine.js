/* Tempo : « Ma semaine », commune à tous les sports, et la séance du jour.
   Réunit ce qui est prévu et ce qui est fait sur 7 jours, à partir d'aujourd'hui :
   - le programme du parcours d'accueil (réglages du carnet : settings.accueil) ou la rotation du carnet de musculation ;
   - le plan de course (tempo-plan-v1) ;
   - le rugby (jour de match et entraînements du club, tempo-rugby-v1) ;
   - les séances notées dans les carnets (musculation, course, autres sports).
   Gère aussi l'affichage simple (débutant) : la classe « simple » sur <html> masque les indicateurs avancés.
   Rien n'est écrit ici, sauf le choix de l'affichage et les jours d'entraînement (réglages du carnet). */
(function () {
  "use strict";
  const TS = window.TempoStore;
  if (!TS || window.TempoSemaine) return;
  const dk = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dow = (d) => (d.getDay() + 6) % 7; // 0 = lundi
  const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const PATTERN = { 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  const COL = { muscu: "var(--c-muscu)", course: "var(--c-course)", rugby: "#e0a46e", sport: "var(--c-cardio)", run: "var(--c-course)" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fonte = () => TS.get("carnet-fonte-v1") || {};
  const accueil = () => { const s = fonte().settings || {}; return s.accueil && Array.isArray(s.accueil.days) ? s.accueil : null; };

  /* ---------- Affichage simple ---------- */
  function simple() {
    const s = fonte().settings || {};
    if (s.mode === "simple") return true;
    if (s.mode === "complet") return false;
    const a = s.accueil;
    return !!(a && a.level && a.level <= 2) || s.level === "deb";
  }
  function setMode(m) {
    const F = fonte();
    TS.set("carnet-fonte-v1", Object.assign({}, F, { settings: Object.assign({}, F.settings || {}, { mode: m }) }));
    applyMode();
  }
  function applyMode() { document.documentElement.classList.toggle("simple", simple()); }

  /* ---------- Jours d'entraînement de musculation ---------- */
  function muscuDays() {
    const F = fonte(), s = F.settings || {};
    if (Array.isArray(s.jours) && s.jours.length) return s.jours.slice().sort();
    return PATTERN[Math.max(1, Math.min(7, +s.goal || 3))];
  }
  function setMuscuDays(days) {
    const F = fonte();
    const st = Object.assign({}, F.settings || {}, { jours: days.slice().sort(), goal: days.length || (F.settings || {}).goal });
    if (st.accueil) st.accueil = Object.assign({}, st.accueil, { days: days.slice().sort(), per: days.length || st.accueil.per });
    TS.set("carnet-fonte-v1", Object.assign({}, F, { settings: st }));
  }

  /* ---------- Semaine ---------- */
  function done(from, n) {
    const out = {}, end = new Date(from); end.setDate(end.getDate() + n);
    const put = (k, it) => { (out[k] = out[k] || []).push(it); };
    const F = fonte();
    (F.sessions || []).forEach((s) => { const d = new Date(s.date); if (d >= from && d < end) put(dk(d), { k: "muscu", t: s.dayName || "Musculation", sub: (s.exercises || []).length + " exercices", href: "carnet.html", done: true, acc: /parcours d'accueil/.test(s.note || "") }); });
    const C = TS.get("tempo-course-v1") || {};
    (C.sessions || []).forEach((r) => { if (r.date >= dk(from) && r.date < dk(end)) put(r.date, { k: "course", t: r.type === "marche" ? "Marche" : /parcours d'accueil/.test(r.note || "") ? (r.note.split(/ :| \(/)[0] || "Course") : "Course", sub: (String(r.dist || "").replace(".", ",") || "?") + " km", href: "carnet-course.html", done: true, acc: /parcours d'accueil/.test(r.note || "") }); });
    const M = TS.get("tempo-multi-v1") || {}, CH = window.TempoCharge;
    (M.sessions || []).forEach((x) => { if (x.date >= dk(from) && x.date < dk(end)) put(x.date, { k: x.sport === "rugby" ? "rugby" : "sport", t: CH ? CH.sportOf(x.sport).name : "Autre sport", sub: x.dur ? Math.round(x.dur / 60) + " min" : "", href: "multisport.html", done: true, acc: /parcours d'accueil|marche et course douce/.test(x.note || "") }); });
    return out;
  }

  /** 7 jours à partir d'aujourd'hui : [{ date, label, today, items: [{ k, t, sub, href, done, planned }] }] */
  function week(n) {
    n = n || 7;
    const from = new Date(); from.setHours(0, 0, 0, 0);
    const D = done(from, n), A = accueil(), F = fonte();
    const days = [];
    for (let i = 0; i < n; i++) {
      const d = new Date(from); d.setDate(from.getDate() + i);
      days.push({ date: dk(d), d, wd: dow(d), label: i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : DAYS[dow(d)], short: i === 0 ? "Auj." : DAYS[dow(d)].slice(0, 3) + ".", today: i === 0, items: (D[dk(d)] || []).slice() });
    }
    // Programme du parcours d'accueil, sinon rotation du carnet de musculation
    if (A && A.seq && A.seq.length) {
      let idx = A.n || 0;
      days.forEach((day) => {
        if (!A.days.includes(day.wd)) return;
        const did = day.items.some((x) => x.acc || x.k === "muscu" || (A.run && x.k === "course"));
        if (did) { day.items.forEach((x) => { if (x.acc) x.plan = true; }); return; }
        const s = A.seq[idx % A.seq.length]; idx++;
        day.items.unshift({ k: s.k === "run" ? "course" : "muscu", t: s.t, sub: s.min + " min · guidée", href: "bienvenue.html#seance=" + encodeURIComponent(s.t), planned: true, first: day.today });
      });
    } else {
      const P = (F.program && F.program.days) || [];
      if (P.length && ((F.sessions || []).length || (F.settings || {}).onboarded)) {
        const last = (F.sessions || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
        let i = last ? (P.findIndex((d) => d.id === last.dayId) + 1) : 0;
        const md = muscuDays();
        days.forEach((day) => {
          if (!md.includes(day.wd)) return;
          if (day.items.some((x) => x.k === "muscu")) return;
          const p = P[((i % P.length) + P.length) % P.length]; i++;
          day.items.unshift({ k: "muscu", t: p.name, sub: p.exercises.length ? p.exercises.length + " exercices" : "Séance à construire", href: "carnet.html#seance", planned: true });
        });
      }
    }
    // Plan de course
    const PL = TS.get("tempo-plan-v1");
    if (PL && Array.isArray(PL.weeks) && PL.raceDate >= days[0].date) {
      const all = [].concat(...PL.weeks.map((w) => w.sessions || []));
      days.forEach((day) => {
        const s = all.find((x) => x.date === day.date);
        if (!s || /repos/i.test(s.text || "")) return;
        const ran = day.items.find((x) => x.k === "course" && x.done);
        if (ran) { ran.plan = true; return; }
        day.items.push({ k: "course", t: "Course du plan", sub: s.text, href: "carnet-course.html", planned: true, done: !!(PL.done && PL.done[day.date]) });
      });
    }
    // Rugby (une fois la semaine réglée dans l'espace rugby) : la même semaine type que la page Rugby
    const R = TS.get("tempo-rugby-v1"), RD = window.TempoRugbyData;
    if (R && R.set) {
      const D = { poste: R.poste || "", match: R.match === undefined ? 5 : R.match, club: Array.isArray(R.club) ? R.club : [1, 3], period: R.period || "saison" };
      days.forEach((day) => {
        if (day.items.some((x) => x.k === "rugby" && x.done)) return;
        if (RD && RD.planDay) {
          const p = RD.planDay(D, day.wd);
          if (!p || p.tag === "Repos") return;
          day.items.push({ k: "rugby", t: p.title, sub: (p.J && p.J !== p.tag ? p.J + " · " : "") + p.tag, href: "rugby.html#semaine", planned: true });
        } else if (D.match != null && D.period === "saison" && day.wd === D.match) day.items.push({ k: "rugby", t: "Match", sub: "Noter le match ensuite", href: "rugby.html#semaine", planned: true });
        else if (D.club.includes(day.wd)) day.items.push({ k: "rugby", t: "Entraînement au club", sub: "+ 10 min de prévention", href: "rugby.html#semaine", planned: true });
      });
    }
    return days;
  }

  /** Séance du jour : la première chose prévue et pas faite ; sinon ce qui est fait et la prochaine. */
  function today() {
    const W = week(7), d0 = W[0];
    const todo = d0.items.find((x) => x.planned && !x.done);
    const did = d0.items.filter((x) => x.done);
    let next = null;
    for (const d of W.slice(1)) { const x = d.items.find((y) => y.planned && !y.done); if (x) { next = Object.assign({ when: d.label }, x); break; } }
    const any = W.some((d) => d.items.length) || !!accueil() || !!((fonte().program || {}).days || []).length;
    return { todo, did, next, any, week: W };
  }

  /* ---------- Affichage ---------- */
  const ICON = {
    muscu: '<path d="M2.5 12h19"/><rect x="5" y="7" width="3" height="10" rx="1"/><rect x="16" y="7" width="3" height="10" rx="1"/>',
    course: '<circle cx="14.5" cy="4.5" r="2"/><path d="m8 21 2.6-5.4 2.9 2.4V22M6.5 11.5l2.6-3.2 3.4.6 2.4 3.3 3 .8M10.6 15.6l1.4-5.4"/>',
    rugby: '<ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)"/><path d="M9.5 14.5l5-5M10 11l3 3"/>',
    sport: '<circle cx="12" cy="12" r="8.5"/><path d="M5 8.5c3 1.5 4.5 4 4.5 7.5M19 15.5c-3-1.5-4.5-4-4.5-7.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  };
  const ic = (k, s) => `<svg viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ICON.sport}</svg>`;
  const KIND = { muscu: "Musculation", course: "Course", rugby: "Rugby", sport: "Sport" };

  /** Carte « Aujourd'hui » : une seule action. */
  function todayCard() {
    const T = today();
    if (!T.any) return `<div class="sw-today sw-empty"><span class="sw-eyebrow">Aujourd'hui</span><b class="sw-title">Pas encore de programme</b><p>Trois questions et votre première séance est prête, guidée pas à pas.</p><a class="sw-go" href="bienvenue.html">Commencer</a></div>`;
    if (T.todo) {
      const x = T.todo;
      return `<div class="sw-today" style="--k:${COL[x.k]}"><span class="sw-eyebrow">${ic(x.k, 16)}Aujourd'hui · ${KIND[x.k]}</span><b class="sw-title">${esc(x.t)}</b><p>${esc(x.sub || "")}</p><a class="sw-go" href="${x.href}">${x.k === "rugby" ? "Voir ma journée" : x.href.includes("course") ? "Voir ma séance" : "Commencer la séance"}</a>${T.next ? `<small class="sw-next">Ensuite : ${esc(T.next.when.toLowerCase())}, ${esc(T.next.t)}</small>` : ""}</div>`;
    }
    if (T.did.length) {
      return `<div class="sw-today sw-ok"><span class="sw-eyebrow">${ic("check", 16)}Aujourd'hui · c'est fait</span><b class="sw-title">${esc(T.did.map((x) => x.t).join(" + "))}</b><p>${T.next ? `Prochaine séance ${esc(T.next.when.toLowerCase())} : ${esc(T.next.t)}.` : "Profitez-en pour récupérer."}</p><a class="sw-go ghost" href="progres.html">Voir mes progrès</a></div>`;
    }
    return `<div class="sw-today sw-rest"><span class="sw-eyebrow">Aujourd'hui · repos</span><b class="sw-title">Jour de récupération</b><p>${T.next ? `Prochaine séance ${esc(T.next.when.toLowerCase())} : ${esc(T.next.t)}.` : "Rien n'est prévu cette semaine."} Envie de bouger quand même ? Une marche de 20 minutes compte aussi.</p><a class="sw-go ghost" href="programme.html">Voir ma semaine</a></div>`;
  }

  /** Liste « Ma semaine ». */
  function weekList(W) {
    W = W || week(7);
    return `<ol class="sw-week">${W.map((d) => `<li class="${d.today ? "is-today" : ""}${d.items.length ? "" : " is-rest"}"><span class="sw-day"><b>${esc(d.label)}</b><small>${d.d.getDate()}</small></span><span class="sw-items">${d.items.length ? d.items.map((x) => `<a class="sw-it${x.done ? " done" : ""}" style="--k:${COL[x.k]}" href="${x.href}">${ic(x.done ? "check" : x.k, 16)}<span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span></a>`).join("") : `<span class="sw-rest">Repos</span>`}</span></li>`).join("")}</ol>`;
  }

  window.TempoSemaine = { week, today, todayCard, weekList, simple, setMode, applyMode, muscuDays, setMuscuDays, accueil, PATTERN, DAYS, dk, dow };
  applyMode();
  TS.watch && TS.watch("carnet-fonte-v1", applyMode);
})();
