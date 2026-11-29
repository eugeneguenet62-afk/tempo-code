/* Tempo : espace rugby. Semaine type autour du match, périodes de la saison, conditioning minuté,
   routines de prévention et exercices techniques.
   Données : « tempo-rugby-v1 » = { poste, match (0 = lundi … 6 = dimanche, null = pas de match), club: [jours], period, done: [{ id, date, k, ref }] }.
   Les séances minutées terminées peuvent être notées dans le carnet multisport (« tempo-multi-v1 »). */
(function () {
  "use strict";
  const KEY = "tempo-rugby-v1", MULTI = "tempo-multi-v1";
  const TS = window.TempoStore, RD = window.TempoRugbyData;
  const { COND, PREV, TECH, THEMES, WHO, PERIODS } = RD;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dk = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => dk(new Date());
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const DSHORT = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const wd = (d) => (d.getDay() + 6) % 7; // 0 = lundi
  const POSTES = [["pil", "Pilier"], ["tal", "Talonneur"], ["l2", "Deuxième ligne"], ["l3a", "Troisième ligne aile"], ["l3c", "Troisième ligne centre"], ["dm", "Demi de mêlée"], ["do", "Demi d'ouverture"], ["ce", "Centre"], ["ai", "Ailier"], ["ar", "Arrière"]];
  const FWD = ["pil", "tal", "l2", "l3a", "l3c"];

  // Emplacement d'une animation en pixels (dessinée par labo.js) ; vide et masqué sans elle
  const px = (move, size, mu, sec) => `<span class="rg-px ${size || "s"}" data-move="${esc(move)}"${mu ? ` data-work="${esc(mu)}"` : ""}${sec ? ` data-sec="${esc(sec)}"` : ""} aria-hidden="true"></span>`;
  // Animation d'une étape de séance minutée
  function stepPx(st, c) {
    if (st.px) return st.px;
    if (st.k === "prep") return "ready";
    if (st.k === "rest") return /march|active/i.test(st.t + " " + st.sub) ? "walk" : /trott/i.test(st.t) ? "jog" : "rest";
    if (/échauffement/i.test(st.t)) return "jog";
    return c ? c.px : "jog";
  }
  const C = (id) => COND.find((x) => x.id === id);
  const PV = (id) => PREV.find((x) => x.id === id);
  const PER = (id) => PERIODS.find((x) => x.id === id) || PERIODS[1];
  const stepsMin = (steps) => Math.round(steps.reduce((a, s) => a + (s.sec || 0), 0) / 60);
  const prevMin = (r) => r.min;

  /* ---------- Réglages ---------- */
  function guessPoste() {
    const m = TS.get(MULTI);
    const s = ((m && m.sessions) || []).find((x) => x.sport === "rugby" && x.poste);
    return s ? s.poste : null;
  }
  function guessPeriod() {
    const mo = new Date().getMonth(); // 0 = janvier
    if (mo === 5 || mo === 6) return "inter";
    if (mo === 7) return "pre";
    return "saison";
  }
  function load() {
    const d = TS.get(KEY) || {};
    return {
      poste: d.poste || guessPoste() || "",
      match: d.match === undefined ? 5 : d.match,
      club: Array.isArray(d.club) ? d.club : [1, 3],
      period: d.period || guessPeriod(),
      done: Array.isArray(d.done) ? d.done : [],
      set: !!d.set,
    };
  }
  const save = (d) => TS.set(KEY, d);
  const group = (D) => (D.poste ? (FWD.includes(D.poste) ? "fwd" : "back") : "fwd");
  const posteName = (p) => (POSTES.find((x) => x[0] === p) || [, ""])[1];

  const UI = Object.assign({ tab: "semaine", day: 0, th: "", who: "", openTech: null }, (() => { try { return JSON.parse(sessionStorage.getItem("tempo-rugby-ui")) || {}; } catch (_) { return {}; } })());
  UI.day = 0;
  const saveUI = () => { try { sessionStorage.setItem("tempo-rugby-ui", JSON.stringify({ tab: UI.tab, th: UI.th, who: UI.who })); } catch (_) {} };

  /* ---------- Semaine type ---------- */
  // Une action : { k: "cond" | "prev" | "tech" | "muscu" | "club" | "match" | "rest" | "other", id, th, label, opt }
  const A = {
    cond: (id, opt) => ({ k: "cond", id, opt }),
    prev: (id, opt) => ({ k: "prev", id, opt }),
    tech: (th, label) => ({ k: "tech", th, label }),
    muscu: (label) => ({ k: "muscu", label }),
    club: () => ({ k: "club" }),
    match: () => ({ k: "match" }),
    rest: (label) => ({ k: "rest", label }),
    other: (label) => ({ k: "other", label }),
  };

  // Jour de la semaine (0 = lundi) → { tag, title, why, acts }
  function planDay(D, w) {
    const g = group(D), fwd = g === "fwd", club = D.club.includes(w);
    const clubAct = club ? [A.club()] : [];
    if (D.period === "saison" && D.match != null) {
      const off = (w - D.match + 7) % 7; // jours après le match
      const J = off === 0 ? "Match" : off <= 2 ? "J+" + off : "J-" + (7 - off);
      if (off === 0) return { tag: "Match", J, title: "Jour de match", why: "Activation 1 h 30 avant le coup d'envoi, puis échauffement avec l'équipe. Notez votre match après coup pour suivre votre charge.", acts: [A.prev("pact"), A.match()] };
      if (off === 1) return { tag: "Récup", J, title: "Récupération", why: "Bouger doucement aide à éliminer la fatigue du match. Pas de course intense, pas de musculation lourde.", acts: [A.prev("precup")] };
      if (off === 2) return { tag: "Force", J, title: club ? "Entraînement et force" : "Force", why: "Le corps a récupéré du gros du match : c'est le meilleur jour de la semaine pour la séance de force.", acts: clubAct.concat([A.muscu("Séance de force (programme « Rugby : en saison », séance A)"), A.prev("pisch")]) };
      if (off === 6) return { tag: "Léger", J, title: club ? "Mise en place" : "Repos ou activation", why: "Veille de match : rien de fatigant. Un peu de technique ou de vitesse très courte, sinon repos.", acts: club ? clubAct : [A.tech(fwd ? "touche" : "passe", fwd ? "10 min de technique (touche ou passes)" : "10 min de passes"), A.rest("Ou repos complet")] };
      if (off === 5) return { tag: "Vitesse", J, title: club ? "Entraînement" : "Vitesse et technique", why: "Avant-veille : des efforts courts et vifs, du ballon, mais pas de fatigue.", acts: clubAct.concat(fwd ? [A.tech("ruck", "Technique ruck ou mêlée, 15 min"), A.prev("pnuq")] : [A.cond("cvit", "4 sprints seulement"), A.tech("pied", "Jeu au pied, 10 min")]) };
      if (off === 4) return { tag: "Puissance", J, title: club ? "Entraînement et puissance" : "Puissance", why: "À J-3, une séance de muscu courte et explosive (sauts, épaulé, charges moyennes rapides), sans aller à l'échec.", acts: clubAct.concat([A.muscu("Séance de puissance (programme « Rugby : en saison », séance B)"), A.prev(fwd ? "pepa" : "padd")]) };
      // off === 3 → J-4
      return { tag: club ? "Club" : "Physique", J, title: club ? "Entraînement au club" : "Conditioning", why: club ? "L'entraînement du club suffit souvent. Ajoutez 10 min de prévention après." : "Le jour pour le travail physique intense : il reste assez de temps pour récupérer avant le match.", acts: club ? clubAct.concat([A.prev("ptronc")]) : [A.cond(fwd ? "cjeu" : "crsa"), A.prev("ptronc")] };
    }
    if (D.period === "pre") {
      const P = [
        { tag: "Force", title: "Force", acts: [A.muscu("Séance 1 du programme « Rugby : pré-saison »"), A.prev("pisch")] },
        { tag: "Physique", title: "Endurance", acts: [A.cond("c3030"), A.tech(fwd ? "melee" : "passe")] },
        { tag: "Puissance", title: "Puissance", acts: [A.muscu("Séance 2 du programme « Rugby : pré-saison »"), A.prev("pepa")] },
        { tag: "Physique", title: "Intermittent", acts: [A.cond("c1515"), A.prev("padd")] },
        { tag: "Force", title: "Force et prévention", acts: [A.muscu("Séance 3 du programme « Rugby : pré-saison »"), A.prev(fwd ? "pnuq" : "pchev")] },
        { tag: "Physique", title: "Sprints et jeu", acts: [A.cond(fwd ? "cjeu" : "crsa"), A.tech(fwd ? "ruck" : "feinte")] },
        { tag: "Repos", title: "Repos", acts: [A.rest("Repos complet, ou une activité douce (vélo, natation)")] },
      ][w];
      if (club && P.tag !== "Repos") P.acts = clubAct.concat(P.acts.filter((a) => a.k !== "cond"));
      return Object.assign({ J: "", why: "Pré-saison : on construit. Gardez au moins un jour entre deux séances de jambes lourdes." }, P);
    }
    if (D.period === "treve") {
      const P = [
        { tag: "Repos", title: "Repos actif", acts: [A.prev("precup")] },
        { tag: "Force", title: "Force", acts: [A.muscu("Séance de force (programme « Rugby : pré-saison »)"), A.prev("pisch")] },
        { tag: "Physique", title: "Intermittent", acts: [A.cond("c1515")] },
        { tag: "Force", title: "Force et prévention", acts: [A.muscu("Deuxième séance de force"), A.prev("padd")] },
        { tag: "Physique", title: "Sprints répétés", acts: [A.cond("crsa"), A.prev("ptronc")] },
        { tag: "Technique", title: "Technique", acts: [A.tech(fwd ? "ruck" : "passe")] },
        { tag: "Repos", title: "Repos", acts: [A.rest("Repos complet")] },
      ][w];
      if (club && P.tag !== "Repos") P.acts = clubAct.concat(P.acts);
      return Object.assign({ J: "", why: "Trêve : récupérez d'abord, puis remettez du volume pour la reprise." }, P);
    }
    if (D.period === "inter") {
      const P = [
        { tag: "Autre", title: "Autre sport", acts: [A.other("Vélo, natation, tennis… ce qui vous fait plaisir, 45 min")] },
        { tag: "Force", title: "Musculation légère", acts: [A.muscu("Une séance légère (programme « À la maison » par exemple)"), A.prev("pepa")] },
        { tag: "Repos", title: "Repos", acts: [A.rest("Repos")] },
        { tag: "Physique", title: "Endurance", acts: [A.cond("c3030")] },
        { tag: "Mobilité", title: "Mobilité", acts: [A.prev("precup"), A.prev("ptronc")] },
        { tag: "Autre", title: "Autre sport", acts: [A.other("Une activité en extérieur")] },
        { tag: "Repos", title: "Repos", acts: [A.rest("Repos")] },
      ][w];
      return Object.assign({ J: "", why: "Intersaison : coupez avec le rugby, gardez une base, soignez les petits bobos." }, P);
    }
    // En saison sans jour de match connu
    const P = [
      { tag: "Récup", title: "Récupération", acts: [A.prev("precup")] },
      { tag: "Force", title: "Force", acts: [A.muscu("Séance A du programme « Rugby : en saison »"), A.prev("pisch")] },
      { tag: "Physique", title: "Conditioning", acts: [A.cond(fwd ? "cjeu" : "crsa")] },
      { tag: "Puissance", title: "Puissance", acts: [A.muscu("Séance B du programme « Rugby : en saison »"), A.prev("padd")] },
      { tag: "Léger", title: "Technique", acts: [A.tech(fwd ? "ruck" : "passe")] },
      { tag: "Repos", title: "Repos", acts: [A.rest("Repos")] },
      { tag: "Repos", title: "Repos", acts: [A.rest("Repos")] },
    ][w];
    if (club && P.tag !== "Repos") P.acts = clubAct.concat(P.acts.filter((a) => a.k !== "cond"));
    return Object.assign({ J: "", why: "Indiquez votre jour de match pour une semaine calée dessus." }, P);
  }

  /* ---------- Rendu ---------- */
  const ic = (p) => `<svg class="j-i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I = {
    semaine: ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h2M14 14h2"/>'),
    saison: ic('<path d="M4 18c3-8 13-8 16 0"/><path d="M12 6v4M5 9l2 2M19 9l-2 2"/>'),
    cond: ic('<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>'),
    prev: ic('<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    tech: ic('<ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)"/><path d="M9.5 14.5l5-5M10 11l3 3"/>'),
    tests: ic('<path d="M4 19h16M6 16l4-5 3 3 5-7"/><circle cx="18" cy="7" r="1.5"/>'),
  };
  const TABS = ["semaine", "saison", "cond", "prev", "tech"];
  // Lien direct vers un onglet : rugby.html#technique, #prevention…
  const HASH = { semaine: "semaine", saison: "saison", physique: "cond", prevention: "prev", technique: "tech" };
  const hashOf = (k) => Object.keys(HASH).find((h) => HASH[h] === k);
  { const h = HASH[location.hash.slice(1)]; if (h) UI.tab = h; }
  if (!TABS.includes(UI.tab)) UI.tab = "semaine";
  function render() {
    const tabs = [["semaine", "Semaine", I.semaine], ["saison", "Saison", I.saison], ["cond", "Physique", I.cond], ["prev", "Prévention", I.prev], ["tech", "Technique", I.tech]];
    $("#j-tabs").innerHTML = tabs.map(([k, l, i]) => `<button class="j-tab" data-a="tab" data-k="${k}" ${UI.tab === k ? 'aria-current="page"' : ""}>${i}<span>${l}</span></button>`).join("") +
      `<a class="j-tab" href="tests.html">${I.tests}<span>Tests</span></a>`;
    // l'onglet actif reste visible quand la barre défile (petits écrans)
    const cur = $("#j-tabs [aria-current]"), row = $("#j-tabs");
    if (cur && row.scrollWidth > row.clientWidth) row.scrollLeft = cur.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2;
    $("#j-view").innerHTML = { semaine: viewWeek, saison: viewSeason, cond: viewCond, prev: viewPrev, tech: viewTech }[UI.tab]();
  }

  // Séances de rugby de la semaine en cours (carnet multisport)
  function weekStats() {
    const m = TS.get(MULTI), now = new Date();
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - wd(now));
    const from = dk(mon);
    const L = ((m && m.sessions) || []).filter((s) => s.date >= from && s.date <= today());
    const rug = L.filter((s) => s.sport === "rugby");
    const charge = Math.round(L.reduce((a, s) => a + ((s.dur || 0) / 60) * (s.rpe || 5), 0));
    return { n: rug.length, matchs: rug.filter((s) => s.kind === "match").length, min: Math.round(rug.reduce((a, s) => a + (s.dur || 0), 0) / 60), charge, all: L.length };
  }

  function actRow(a, D, date) {
    const done = D.done.some((x) => x.date === date && x.k === a.k && x.ref === (a.id || a.th || ""));
    const chk = done ? `<span class="rg-done" aria-label="Fait">Fait</span>` : "";
    if (a.k === "cond") { const c = C(a.id); return `<div class="rg-act">${px(c.px)}<span class="rg-k">Physique</span><span class="rg-n"><b>${esc(c.name)}</b><small>${stepsMin(c.steps())} min · effort ${c.rpe}/10${a.opt ? " · " + esc(a.opt) : ""}</small></span>${chk}<button type="button" class="j-btn sm" data-a="cond" data-id="${c.id}">Voir</button></div>`; }
    if (a.k === "prev") { const r = PV(a.id), e0 = r.ex[0]; return `<div class="rg-act">${px(e0.px, "s", e0.mu, e0.mu2)}<span class="rg-k">Prévention</span><span class="rg-n"><b>${esc(r.name)}</b><small>${prevMin(r)} min · ${esc(r.zone)}</small></span>${chk}<button type="button" class="j-btn sm" data-a="prev" data-id="${r.id}">Voir</button></div>`; }
    if (a.k === "tech") { const t = THEMES.find((x) => x[0] === a.th), d0 = TECH.find((x) => x.th === a.th); return `<div class="rg-act">${px(d0 ? d0.px : "passwall")}<span class="rg-k">Technique</span><span class="rg-n"><b>${esc(a.label || t[1])}</b><small>${esc(t[1])}</small></span><button type="button" class="j-btn sm" data-a="go-tech" data-th="${a.th}">Exercices</button></div>`; }
    if (a.k === "muscu") return `<div class="rg-act">${px(/puissance/i.test(a.label) ? "clean" : "squat", "s", /puissance/i.test(a.label) ? "Corps entier" : "Quadriceps", "Fessiers")}<span class="rg-k">Musculation</span><span class="rg-n"><b>${esc(a.label)}</b><small>Dans votre carnet de musculation</small></span><a class="j-btn sm" href="carnet.html#programme">Carnet</a></div>`;
    if (a.k === "club") return `<div class="rg-act">${px("passrun")}<span class="rg-k">Club</span><span class="rg-n"><b>Entraînement au club</b><small>Pensez à le noter pour suivre votre charge</small></span><a class="j-btn sm" href="multisport.html">Noter</a></div>`;
    if (a.k === "match") return `<div class="rg-act">${px("tackle")}<span class="rg-k">Match</span><span class="rg-n"><b>Noter le match</b><small>Minutes jouées, poste, plaquages, essais</small></span><a class="j-btn sm" href="multisport.html">Noter</a></div>`;
    return `<div class="rg-act">${px(a.k === "rest" ? "breathe" : "bike")}<span class="rg-k">${a.k === "rest" ? "Repos" : "Libre"}</span><span class="rg-n"><b>${esc(a.label)}</b></span></div>`;
  }

  function viewWeek() {
    const D = load(), g = group(D), per = PER(D.period);
    let h = "";
    if (!D.set) h += `<section class="rg-setup"><div class="j-h3">Pour commencer</div><p class="j-muted" style="margin:0">Dites-nous votre poste, votre jour de match et vos entraînements au club : la semaine s'organise autour.</p><button type="button" class="j-btn primary" data-a="settings">Régler ma semaine</button></section>`;
    const now = new Date();
    const days = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    const sel = days[Math.min(6, Math.max(0, UI.day))];
    h += `<section class="rg-week">
      <div class="rg-wtop"><div><span class="rg-eyebrow">${esc(per.name)}${D.poste ? " · " + esc(posteName(D.poste)) : " · " + (g === "fwd" ? "avants" : "arrières")}</span><div class="j-h3" style="margin:2px 0 0">${D.period === "saison" && D.match != null ? "Match le " + DAYS[D.match].toLowerCase() : "Semaine type"}</div></div><button type="button" class="j-btn sm" data-a="settings">Régler</button></div>
      <div class="rg-days" role="tablist" aria-label="Jours">${days.map((d, i) => { const p = planDay(D, wd(d)); return `<button type="button" role="tab" class="rg-day t-${esc(p.tag.toLowerCase())}" data-a="day" data-i="${i}" aria-selected="${i === UI.day}"><span class="rg-dn">${i === 0 ? "Auj." : DSHORT[wd(d)]}</span><span class="rg-dj">${esc(p.J || String(d.getDate()))}</span><span class="rg-dt">${esc(p.tag)}</span></button>`; }).join("")}</div>`;
    const p = planDay(D, wd(sel)), date = dk(sel);
    h += `<div class="rg-plan"><div class="rg-ph"><b>${DAYS[wd(sel)]}${p.J ? " · " + esc(p.J) : ""}</b><span>${esc(p.title)}</span></div><p class="j-muted" style="margin:0">${esc(p.why)}</p>
      <div class="rg-acts">${p.acts.map((a) => actRow(a, D, date)).join("")}</div></div></section>`;
    const st = weekStats();
    h += `<section><div class="j-h3">Cette semaine</div><div class="j-tiles rg-tiles">
      <div><div class="j-v">${st.n}</div><div class="j-muted">séance${st.n > 1 ? "s" : ""} de rugby${st.matchs ? ` dont ${st.matchs} match${st.matchs > 1 ? "s" : ""}` : ""}</div></div>
      <div><div class="j-v">${st.min}<small> min</small></div><div class="j-muted">de rugby</div></div>
      <div><div class="j-v">${st.charge}</div><div class="j-muted">points de charge, tous sports</div></div></div>
      <div class="j-row"><a class="j-btn sm" href="multisport.html">Carnet multisport</a><a class="j-btn sm" href="tests.html">Tests physiques</a></div></section>`;
    return h;
  }

  function viewSeason() {
    const D = load();
    return `<section class="rg-intro"><p style="margin:0">La préparation change au fil de l'année. Choisissez votre période : la semaine type s'adapte.</p></section>` +
      PERIODS.map((p) => `<section class="rg-per${D.period === p.id ? " cur" : ""}">
        <div class="rg-wtop"><div><div class="j-h2" style="margin:0">${esc(p.name)}</div><span class="j-muted">${esc(p.len)}</span></div>${D.period === p.id ? `<span class="rg-cur">Période actuelle</span>` : `<button type="button" class="j-btn sm" data-a="period" data-id="${p.id}">Choisir</button>`}</div>
        <div class="rg-perb">${px({ pre: "squat", saison: "tackle", treve: "sprint", inter: "bike" }[p.id], "m")}<p style="margin:0"><b>${esc(p.goal)}</b></p></div>
        <dl class="rg-dl"><div><dt>Musculation</dt><dd>${esc(p.muscu)}</dd></div><div><dt>Physique</dt><dd>${esc(p.cond)}</dd></div></dl>
        <ul class="rg-ul">${p.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></section>`).join("");
  }

  const badge = (g) => (g === "fwd" ? `<span class="rg-badge">Avants</span>` : g === "back" ? `<span class="rg-badge">Arrières</span>` : "");
  function viewCond() {
    const D = load(), g = group(D);
    const L = COND.slice().sort((a, b) => (b.per.includes(D.period) - a.per.includes(D.period)) || ((b.g === g) - (a.g === g)));
    return `<section class="rg-intro"><p style="margin:0">Séances sur le terrain avec un chrono qui annonce les efforts et les récupérations. Il vous faut un terrain, des plots, et un téléphone avec le son.</p></section>` +
      `<section class="rg-list">${L.map((c) => `<button type="button" class="rg-card has-px" data-a="cond" data-id="${c.id}">${px(c.px, "m")}
        <span class="rg-ct"><b>${esc(c.name)}</b>${badge(c.g)}${c.per.includes(D.period) ? `<span class="rg-badge on">Pour votre période</span>` : ""}</span>
        <span class="j-muted">${esc(c.goal)}</span>
        <span class="rg-meta"><span>${stepsMin(c.steps())} min</span><span>effort ${c.rpe}/10</span></span></button>`).join("")}</section>`;
  }
  function viewPrev() {
    const D = load(), g = group(D);
    const L = PREV.slice().sort((a, b) => ((b.g === g) - (a.g === g)));
    return `<section class="rg-intro"><p style="margin:0">Des routines de 8 à 12 minutes. Deux ou trois par semaine, après l'entraînement ou à la maison, réduisent nettement le risque de blessure.</p></section>` +
      `<section class="rg-list">${L.map((r) => `<button type="button" class="rg-card has-px" data-a="prev" data-id="${r.id}">${px(r.ex[0].px, "m", r.ex[0].mu, r.ex[0].mu2)}
        <span class="rg-ct"><b>${esc(r.name)}</b>${badge(r.g)}</span>
        <span class="j-muted">${esc(r.why)}</span>
        <span class="rg-meta"><span>${prevMin(r)} min</span><span>${esc(r.zone)}</span><span>${r.ex.filter((e) => !e.rest).length} exercices</span></span></button>`).join("")}</section>`;
  }
  function techItem(t, D, g) {
    const open = UI.openTech === t.id;
    const done = D.done.filter((x) => x.k === "tech" && x.ref === t.id).length;
    return `<article class="rg-tech${open ? " open" : ""}"><button type="button" class="rg-tb" data-a="tech-open" data-id="${t.id}" aria-expanded="${open}">${open ? "" : px(t.px)}
      <span class="rg-ct"><b>${esc(t.name)}</b>${t.g !== "all" && t.g !== g ? badge(t.g) : ""}</span>
      <span class="rg-meta"><span>${esc((WHO.find((w) => w[0] === t.who) || [])[1])}</span><span>${t.min} min</span>${done ? `<span>fait ${done} fois</span>` : ""}</span></button>
      ${open ? `<div class="rg-td">
        <div class="rg-hero">${px(t.px, "l")}</div>
        <p style="margin:0"><b>${esc(t.goal)}</b></p>
        <dl class="rg-dl"><div><dt>Mise en place</dt><dd>${esc(t.setup)}</dd></div><div><dt>Volume</dt><dd>${esc(t.dose)}</dd></div></dl>
        <div><div class="rg-eyebrow">Points clés</div><ul class="rg-ul">${t.keys.map((k) => `<li>${esc(k)}</li>`).join("")}</ul></div>
        <div><div class="rg-eyebrow">Erreurs fréquentes</div><ul class="rg-ul rg-err">${t.errors.map((k) => `<li>${esc(k)}</li>`).join("")}</ul></div>
        ${t.warn ? `<p class="rg-warn">${esc(t.warn)}</p>` : ""}
        <div class="j-row"><button type="button" class="j-btn primary sm" data-a="tech-done" data-id="${t.id}">Je l'ai fait</button></div></div>` : ""}</article>`;
  }
  function viewTech() {
    const D = load(), g = group(D);
    let L = TECH.filter((t) => (!UI.th || t.th === UI.th) && (!UI.who || t.who === UI.who));
    L = L.slice().sort((a, b) => ((b.g === g || b.g === "all") - (a.g === g || a.g === "all")));
    const chip = (a, v, cur, label) => `<button type="button" class="rg-chip" data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${esc(label)}</button>`;
    let h = `<section class="rg-filters"><div class="rg-chips" role="group" aria-label="Thème">${chip("th", "", UI.th, "Tout")}${THEMES.map(([k, l]) => chip("th", k, UI.th, l)).join("")}</div>
      <div class="rg-chips" role="group" aria-label="Avec qui">${chip("who", "", UI.who, "Seul ou à plusieurs")}${WHO.map(([k, l]) => chip("who", k, UI.who, l)).join("")}</div></section>`;
    if (!L.length) return h + `<section class="j-empty"><b>Aucun exercice</b><span>Essayez un autre thème ou « Seul ou à plusieurs ».</span></section>`;
    const groups = THEMES.filter(([k]) => L.some((t) => t.th === k));
    h += groups.map(([k, l]) => `<section class="rg-tsec"><div class="j-h3">${esc(l)}</div>${L.filter((t) => t.th === k).map((t) => techItem(t, D, g)).join("")}</section>`).join("");
    return h;
  }

  /* ---------- Fenêtres ---------- */
  const sheetEl = () => $("#r-sheet");
  function sheet(html, cls) {
    const s = sheetEl();
    s.innerHTML = `<div class="j-panel${cls ? " " + cls : ""}" role="dialog" aria-modal="true">${html}</div>`;
    s.hidden = false;
    const f = s.querySelector("[data-focus], button, input");
    if (f) f.focus({ preventScroll: true });
  }
  function closeSheet() { stopTimer(); sheetEl().hidden = true; sheetEl().innerHTML = ""; }
  let toastT;
  function toast(m) { const t = $("#r-toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3000); }
  const head = (title) => `<div class="rg-sh"><div class="j-h2">${esc(title)}</div><button type="button" class="j-btn sm" data-a="close">Fermer</button></div>`;

  function settings() {
    const D = load();
    const dayBtn = (a, i, on) => `<button type="button" class="rg-chip" data-a="${a}" data-v="${i}" aria-pressed="${on}">${DSHORT[i]}</button>`;
    sheet(`${head("Ma semaine de rugby")}
      <label class="j-f">Poste<select id="r-poste"><option value="">Je ne sais pas / plusieurs</option><optgroup label="Avants">${POSTES.filter((p) => FWD.includes(p[0])).map((p) => `<option value="${p[0]}" ${D.poste === p[0] ? "selected" : ""}>${p[1]}</option>`).join("")}</optgroup><optgroup label="Arrières">${POSTES.filter((p) => !FWD.includes(p[0])).map((p) => `<option value="${p[0]}" ${D.poste === p[0] ? "selected" : ""}>${p[1]}</option>`).join("")}</optgroup></select></label>
      <div class="j-f"><span>Jour de match habituel</span><div class="rg-chips" id="r-match">${[0, 1, 2, 3, 4, 5, 6].map((i) => dayBtn("s-match", i, D.match === i)).join("")}<button type="button" class="rg-chip" data-a="s-match" data-v="" aria-pressed="${D.match == null}">Pas de match</button></div></div>
      <div class="j-f"><span>Entraînements au club</span><div class="rg-chips" id="r-club">${[0, 1, 2, 3, 4, 5, 6].map((i) => dayBtn("s-club", i, D.club.includes(i))).join("")}</div></div>
      <label class="j-f">Période<select id="r-period">${PERIODS.map((p) => `<option value="${p.id}" ${D.period === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
      <div class="j-row end"><button type="button" class="j-btn" data-a="close">Annuler</button><button type="button" class="j-btn primary" data-a="s-save">Enregistrer</button></div>`);
  }
  function saveSettings() {
    const D = load(), s = sheetEl();
    D.poste = $("#r-poste", s).value;
    const m = s.querySelector('#r-match [aria-pressed="true"]');
    D.match = m && m.dataset.v !== "" ? +m.dataset.v : null;
    D.club = Array.from(s.querySelectorAll('#r-club [aria-pressed="true"]')).map((b) => +b.dataset.v);
    D.period = $("#r-period", s).value;
    D.set = true;
    save(D);
    closeSheet(); render(); toast("Semaine enregistrée");
  }

  function openCond(id) {
    const c = C(id), steps = c.steps();
    const work = steps.filter((s) => s.k === "work").length - 1;
    sheet(`${head(c.name)}
      <div class="rg-hero">${px(c.px, "l")}</div>
      <p style="margin:0"><b>${esc(c.goal)}</b></p>
      <div class="rg-meta big"><span>${stepsMin(steps)} min</span><span>effort ${c.rpe}/10</span><span>${work} efforts</span></div>
      <dl class="rg-dl"><div><dt>Mise en place</dt><dd>${esc(c.setup)}</dd></div></dl>
      <div><div class="rg-eyebrow">Conseils</div><ul class="rg-ul">${c.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
      <div class="j-row end"><button type="button" class="j-btn" data-a="close">Plus tard</button><button type="button" class="j-btn primary" data-a="run" data-k="cond" data-id="${c.id}" data-focus>Lancer le chrono</button></div>`);
  }
  function openPrev(id) {
    const r = PV(id);
    sheet(`${head(r.name)}
      <p style="margin:0">${esc(r.why)}</p>
      ${r.warn ? `<p class="rg-warn">${esc(r.warn)}</p>` : ""}
      <ol class="rg-ex">${r.ex.filter((e) => !e.rest).filter((e, i, a) => a.findIndex((x) => x.n === e.n) === i).map((e) => `<li>${px(e.px, "s", e.mu, e.mu2)}<span class="rg-exn"><b>${esc(e.n)}</b><span class="rg-dose">${esc(e.dose)}</span>${e.cue ? `<small>${esc(e.cue)}</small>` : ""}</span></li>`).join("")}</ol>
      <div class="j-row end"><button type="button" class="j-btn" data-a="close">Plus tard</button><button type="button" class="j-btn primary" data-a="run" data-k="prev" data-id="${r.id}" data-focus>Commencer la routine</button></div>`);
  }

  /* ---------- Chrono guidé ---------- */
  let T = null; // { k, id, name, steps, i, left, end, paused, start, raf, rpe }
  let audio = null, lock = null, sound = true;
  try { sound = localStorage.getItem("tempo-rugby-sound") !== "0"; } catch (_) {}
  function beep(f, dur, vol) {
    if (!sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; o.type = "square";
      g.gain.setValueAtTime(vol || 0.08, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch (_) {}
  }
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (_) {} };
  async function keepAwake() { try { if ("wakeLock" in navigator && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => (lock = null)); } } catch (_) {} }
  function stopTimer() {
    if (!T) return;
    cancelAnimationFrame(T.raf); clearInterval(T.iv);
    T = null;
    try { lock && lock.release(); } catch (_) {}
    lock = null;
  }
  // Routine : un exercice en « 3 × 10 » devient 3 séries à valider, avec 45 s de repos entre elles
  function prevSteps(r) {
    const out = [];
    r.ex.forEach((e) => {
      if (e.rest) return out.push({ t: "Repos", sub: "", sec: e.sec, k: "rest", px: "rest" });
      const sub = e.dose + (e.cue ? " · " + e.cue : "");
      const look = { px: e.px, mu: e.mu, mu2: e.mu2 };
      if (e.sec) return out.push(Object.assign({ t: e.n, sub, sec: e.sec, k: "work" }, look));
      const m = String(e.dose).match(/^(\d+)\s*(?:séries|×)/);
      const n = m ? Math.min(6, +m[1]) : 1;
      for (let i = 1; i <= n; i++) {
        out.push(Object.assign({ t: e.n, sub, sec: 0, k: "ex", set: i, sets: n }, look));
        if (i < n) out.push({ t: "Repos", sub: "Avant la série " + (i + 1), sec: 45, k: "rest", px: "rest" });
      }
    });
    return out;
  }
  function run(k, id) {
    const src = k === "cond" ? C(id) : PV(id);
    const steps = k === "cond" ? src.steps() : prevSteps(src);
    stopTimer();
    T = { k, id, name: src.name, steps, i: 0, left: 0, end: 0, paused: false, start: Date.now(), raf: 0, iv: 0, lastBeep: -1 };
    T.src = k === "cond" ? src : null;
    sheet(`<div class="rg-sh"><div class="j-h2">${esc(src.name)}</div><button type="button" class="j-btn sm" data-a="stop">Arrêter</button></div><div class="rg-stage" id="r-stage"></div><div id="r-run" class="rg-run"></div>`, "rg-timer");
    keepAwake();
    enter(0);
    T.iv = setInterval(tick, 200);
  }
  function enter(i) {
    if (!T) return;
    T.i = i;
    const s = T.steps[i];
    if (!s) return finish();
    T.left = s.sec || 0;
    T.end = s.sec ? Date.now() + s.sec * 1000 : 0;
    T.lastBeep = -1;
    // l'animation ne change que si le mouvement change (sinon elle repartirait à chaque seconde)
    const stage = $("#r-stage"), look = stepPx(s, T.src) + "|" + (s.mu || "");
    if (stage && stage.dataset.look !== look) { stage.dataset.look = look; stage.innerHTML = px(stepPx(s, T.src), "l", s.mu, s.mu2); }
    if (i > 0) { beep(s.k === "work" ? 880 : 520, 0.25, 0.1); buzz(s.k === "work" ? [120, 60, 120] : 200); }
    draw();
  }
  function tick() {
    if (!T || T.paused || !T.end) return;
    const left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000));
    if (left !== T.left) {
      T.left = left;
      if (left > 0 && left <= 3 && T.lastBeep !== left) { T.lastBeep = left; beep(660, 0.12, 0.06); }
      if (left === 0) return enter(T.i + 1);
      draw();
    }
  }
  function draw() {
    const box = $("#r-run"); if (!box || !T) return;
    const s = T.steps[T.i], next = T.steps.slice(T.i + 1).find((x) => x.k !== "rest") || null;
    const total = T.steps.length, pct = Math.round((T.i / total) * 100);
    const lab = { work: "Effort", rest: "Récupération", prep: "Départ", ex: "Exercice" }[s.k];
    box.className = "rg-run k-" + s.k + (T.paused ? " paused" : "");
    box.innerHTML = `<div class="rg-phase">${lab}</div>
      <div class="rg-step">${esc(s.t)}</div>
      ${s.sub ? `<div class="rg-sub">${esc(s.sub)}</div>` : ""}
      <div class="rg-count${s.sec ? "" : " sets"}" aria-live="off">${s.sec ? mmss(T.left) : s.sets > 1 ? s.set + "/" + s.sets : "1/1"}</div>${s.sec ? "" : `<div class="rg-next">${s.sets > 1 ? "Série " + s.set + " sur " + s.sets : "Une série"}</div>`}
      <div class="rg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <div class="rg-next">${next ? "Ensuite : " + esc(next.t) : "Dernière étape"}</div>
      <div class="j-row rg-ctrl">
        ${s.sec ? `<button type="button" class="j-btn" data-a="pause">${T.paused ? "Reprendre" : "Pause"}</button>` : ""}
        <button type="button" class="j-btn ${s.sec ? "" : "primary"}" data-a="skip">${s.sec ? "Passer" : "Série faite"}</button>
        <button type="button" class="j-btn sm rg-snd" data-a="sound" aria-pressed="${sound}">${sound ? "Son activé" : "Son coupé"}</button>
      </div>`;
  }
  function finish() {
    if (!T) return;
    const dur = Math.round((Date.now() - T.start) / 1000), t = T;
    stopTimer();
    beep(990, 0.4, 0.1); buzz([200, 100, 200, 100, 300]);
    const D = load();
    D.done.push({ id: uid(), date: today(), k: t.k, ref: t.id, dur });
    D.done = D.done.slice(-300);
    save(D);
    const src = t.k === "cond" ? C(t.id) : PV(t.id);
    const rpe = t.k === "cond" ? src.rpe : 4;
    sheet(`${head("Bravo")}
      <p style="margin:0"><b>${esc(src.name)}</b> terminé en ${Math.max(1, Math.round(dur / 60))} min.</p>
      <label class="j-f">Effort ressenti : <output id="r-rpe-o">${rpe}</output> / 10<input type="range" id="r-rpe" min="1" max="10" value="${rpe}"></label>
      <p class="j-muted" style="margin:0">Notez la séance dans votre carnet multisport : elle comptera dans votre charge d'entraînement.</p>
      <div class="j-row end"><button type="button" class="j-btn" data-a="close">Ne pas noter</button><button type="button" class="j-btn primary" data-a="log" data-k="${t.k}" data-id="${t.id}" data-dur="${dur}">Noter dans le carnet</button></div>`);
    render();
  }
  function logSession(k, id, dur, rpe, focus) {
    const m = Object.assign({ sessions: [], settings: {} }, TS.get(MULTI) || {});
    const src = k === "cond" ? C(id) : k === "prev" ? PV(id) : TECH.find((x) => x.id === id);
    m.sessions = (m.sessions || []).concat([{ id: uid(), at: Date.now(), date: today(), sport: "rugby", dur: Math.max(60, Math.round(dur / 60) * 60), rpe: rpe, kind: "train", format: "xv", focus: focus, note: (k === "prev" ? "Prévention : " : "") + src.name }]);
    TS.set(MULTI, m);
  }

  /* ---------- Actions ---------- */
  const act = {
    tab(b) { UI.tab = b.dataset.k; UI.openTech = null; saveUI(); try { history.replaceState(null, "", "#" + hashOf(UI.tab)); } catch (_) {} render(); window.scrollTo({ top: 0 }); },
    day(b) { UI.day = +b.dataset.i; render(); },
    settings, close: closeSheet,
    "s-match"(b) { b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); },
    "s-club"(b) { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); },
    "s-save": saveSettings,
    period(b) { const D = load(); D.period = b.dataset.id; D.set = true; save(D); render(); toast("Période : " + PER(D.period).name); },
    cond(b) { openCond(b.dataset.id); },
    prev(b) { openPrev(b.dataset.id); },
    "go-tech"(b) { UI.tab = "tech"; UI.th = b.dataset.th; UI.who = ""; saveUI(); render(); window.scrollTo({ top: 0 }); },
    th(b) { UI.th = b.dataset.v; UI.openTech = null; saveUI(); render(); },
    who(b) { UI.who = b.dataset.v; UI.openTech = null; saveUI(); render(); },
    "tech-open"(b) { UI.openTech = UI.openTech === b.dataset.id ? null : b.dataset.id; render(); },
    "tech-done"(b) {
      const t = TECH.find((x) => x.id === b.dataset.id), D = load();
      D.done.push({ id: uid(), date: today(), k: "tech", ref: t.id, dur: t.min * 60 }); D.done = D.done.slice(-300); save(D);
      render();
      sheet(`${head("C'est noté")}<p style="margin:0"><b>${esc(t.name)}</b> ajouté à votre suivi.</p><p class="j-muted" style="margin:0">Vous l'avez fait pendant une séance à part ? Notez-la dans le carnet multisport pour qu'elle compte dans votre charge.</p>
        <div class="j-row end"><button type="button" class="j-btn" data-a="close">Ça suffit</button><button type="button" class="j-btn primary" data-a="log" data-k="tech" data-id="${t.id}" data-dur="${t.min * 60}" data-rpe="4">Noter ${t.min} min de technique</button></div>`);
    },
    run(b) { run(b.dataset.k, b.dataset.id); },
    stop() { if (T && T.i > 0 && !confirmStop()) return; closeSheet(); },
    pause() { if (!T) return; if (T.paused) { T.end = Date.now() + T.left * 1000; T.paused = false; } else { T.paused = true; } draw(); },
    skip() { if (T) enter(T.i + 1); },
    sound() { sound = !sound; try { localStorage.setItem("tempo-rugby-sound", sound ? "1" : "0"); } catch (_) {} draw(); },
    log(b) {
      const k = b.dataset.k, r = $("#r-rpe");
      const rpe = r ? +r.value : +(b.dataset.rpe || 4);
      logSession(k, b.dataset.id, +b.dataset.dur, rpe, k === "tech" ? ["tech"] : ["phys"]);
      closeSheet(); toast("Séance notée dans le carnet multisport");
    },
  };
  // Arrêt en cours de séance : un second appui confirme (pas de fenêtre du navigateur)
  let stopAsk = 0;
  function confirmStop() {
    if (Date.now() - stopAsk < 3000) return true;
    stopAsk = Date.now();
    toast("Touchez encore « Arrêter » pour quitter la séance");
    return false;
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]");
    if (!b || !b.closest("#j-view, #j-tabs, #r-sheet")) return;
    const f = act[b.dataset.a];
    if (f) f(b);
  });
  document.addEventListener("input", (e) => { if (e.target.id === "r-rpe") { const o = $("#r-rpe-o"); if (o) o.textContent = e.target.value; } });
  sheetEl().addEventListener("click", (e) => { if (e.target === sheetEl() && !T) closeSheet(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheetEl().hidden && !T) closeSheet(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && T) { keepAwake(); tick(); } });
  TS.watch(KEY, () => { if (sheetEl().hidden) render(); });
  TS.watch(MULTI, () => { if (sheetEl().hidden) render(); });
  render();
  window.TempoRugby = { planDay, load };
})();
