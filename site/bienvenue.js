/* Tempo : parcours d'accueil (bienvenue.html).
   Trois questions (objectif, niveau, rythme et lieu), puis une première séance prête, guidée pas à pas,
   et un écran de fin qui propose de garder ses progrès avec un compte.
   À la fin, la séance est notée dans le bon carnet (musculation, course ou multisport) et le programme
   est installé dans le carnet de musculation. Sans compte, rien n'est gardé après la visite (comme partout). */
(function () {
  "use strict";
  const TS = window.TempoStore;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dk = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const gid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const DL = ["L", "M", "M", "J", "V", "S", "D"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KEY = "tempo-accueil-v1"; // réponses du parcours (pour reprendre là où on en était)

  /* ---------- Questions ---------- */
  const ic = (p) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const GOALS = [
    { id: "forme", t: "Me remettre en forme", d: "Retrouver de l'énergie, bouger régulièrement", i: ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>') },
    { id: "poids", t: "Perdre du poids", d: "Bouger plus et mieux manger", i: ic('<path d="M12 4v16M5 8h14M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z"/>') },
    { id: "muscle", t: "Me muscler", d: "Gagner en force, me sculpter", i: ic('<path d="M3 12h2M19 12h2M6 8v8M18 8v8M8 10v4M16 10v4M8 12h8"/>') },
    { id: "courir", t: "Courir", d: "Mon premier 5 km… ou plus loin", i: ic('<circle cx="13" cy="4" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-3h4l2 4 3 1"/>') },
    { id: "sport", t: "Progresser dans mon sport", d: "Rugby, foot, vélo, natation…", i: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>') },
  ];
  const LEVELS = [
    { id: 1, t: "Je ne fais pas de sport en ce moment", d: "On part en douceur, sans matériel." },
    { id: 2, t: "J'en fais un peu, sans régularité", d: "On vous aide à tenir le rythme." },
    { id: 3, t: "Je m'entraîne déjà", d: "On vous aide à progresser et à suivre vos records." },
  ];
  const PLACES = [
    { id: "maison", t: "À la maison", d: "Sans matériel, dans votre salon" },
    { id: "salle", t: "En salle", d: "Des machines simples, guidées pas à pas" },
    { id: "dehors", t: "Dehors", d: "Marche rapide, puis course en douceur" },
  ];
  const MIN = { 1: 25, 2: 30, 3: 40 };

  /* ---------- Exercices du parcours (noms simples, conseils, animation en pixels) ---------- */
  // sec : durée (exercice minuté) ; reps : répétitions ; easy : version plus facile ; lib : nom dans la bibliothèque du carnet
  const EX = {
    warm: { w: 1, n: "Échauffement en douceur", sec: 300, px: "highknees", how: "Marchez sur place, roulez les épaules, montez doucement les genoux. Vous devez pouvoir parler." },
    warmrun: { w: 1, n: "Marche rapide", sec: 300, px: "walk", how: "Marchez d'un bon pas, en balançant les bras. C'est votre échauffement." },
    cool: { w: 1, n: "Retour au calme", sec: 180, px: "breathe", how: "Respirez lentement, étirez doucement les cuisses, les mollets et le dos. Sans forcer." },
    squat: { n: "Squats lents", reps: 10, px: "squatbw", mu: "Quadriceps", mu2: "Fessiers", how: "Pieds écartés comme vos épaules. Descendez comme pour vous asseoir, puis remontez doucement." },
    wallpush: { n: "Pompes contre un mur", reps: 8, px: "pushup", mu: "Pecs", mu2: "Triceps, Épaules", how: "Mains sur le mur à hauteur d'épaules, corps bien droit. Approchez la poitrine du mur, puis repoussez." },
    kneeplank: { n: "Gainage sur les genoux", sec: 20, px: "plank", mu: "Abdos", how: "Sur les avant-bras et les genoux, le dos droit comme une planche. Respirez normalement." },
    bridge: { n: "Pont fessier", reps: 12, px: "bridge", mu: "Fessiers", mu2: "Ischios", lib: "Pont fessier", how: "Allongé sur le dos, pieds à plat. Montez les hanches en serrant les fesses, puis redescendez lentement." },
    lunge: { n: "Fentes arrière", reps: 8, px: "lunge", mu: "Quadriceps", mu2: "Fessiers", lib: "Fentes arrière", how: "Un grand pas en arrière, descendez le genou vers le sol, puis revenez. Alternez les jambes." },
    pushup: { n: "Pompes", reps: 8, px: "pushup", mu: "Pecs", mu2: "Triceps, Épaules", lib: "Pompes", easy: "sur les genoux", how: "Mains sous les épaules, corps aligné. Descendez la poitrine près du sol, puis poussez. Trop dur : sur les genoux." },
    plank: { n: "Gainage", sec: 30, px: "plank", mu: "Abdos", lib: "Gainage", how: "Sur les avant-bras et la pointe des pieds, le corps bien aligné. Serrez le ventre et les fesses." },
    superman: { n: "Superman", reps: 10, px: "superman", mu: "Lombaires", mu2: "Fessiers", lib: "Superman", how: "Allongé sur le ventre, levez en même temps les bras et les jambes, tenez une seconde, redescendez." },
    knees: { n: "Montées de genoux", sec: 30, px: "highknees", mu: "Quadriceps", how: "Sur place, montez les genoux à hauteur des hanches, à votre rythme." },
    climber: { n: "Mountain climbers", sec: 30, px: "climber", mu: "Abdos", mu2: "Épaules", lib: "Mountain climbers", how: "En position de pompe, ramenez un genou puis l'autre vers la poitrine, à votre rythme." },
    jumpsq: { n: "Squats sautés", reps: 10, px: "jumpsquat", mu: "Quadriceps", mu2: "Fessiers, Mollets", lib: "Squat sauté", how: "Descendez en squat puis sautez, et atterrissez en douceur, genoux souples." },
    birddog: { n: "Bird dog", reps: 10, px: "birddog", mu: "Lombaires", mu2: "Fessiers", lib: "Bird dog", how: "À quatre pattes, tendez un bras et la jambe opposée, sans bouger le dos. Alternez." },
    // En salle : machines guidées
    legpress: { n: "Presse à cuisses", reps: 12, px: "legpress", mu: "Quadriceps", mu2: "Fessiers", lib: "Presse à cuisses", kg: true, how: "Dos bien calé, pieds largeur d'épaules. Pliez les genoux vers la poitrine, puis poussez sans verrouiller." },
    chestpress: { n: "Développé machine", reps: 12, px: "dbbench", mu: "Pecs", mu2: "Triceps", lib: "Développé machine convergente", kg: true, how: "Assis, poignées à hauteur de poitrine. Poussez devant vous, puis revenez lentement." },
    latpull: { n: "Tirage vertical", reps: 12, px: "latpull", mu: "Dos", mu2: "Biceps", lib: "Tirage vertical", kg: true, how: "Tirez la barre vers le haut de la poitrine en sortant la poitrine, puis remontez lentement." },
    row: { n: "Rowing machine", reps: 12, px: "cablerow", mu: "Dos", mu2: "Biceps", lib: "Rowing machine", kg: true, how: "Dos droit, tirez les poignées vers le ventre en serrant les omoplates." },
    legcurl: { n: "Leg curl", reps: 12, px: "legcurl", mu: "Ischios", lib: "Leg curl assis", kg: true, how: "Pliez les genoux contre le boudin, puis revenez lentement." },
    // Course : marche et course en alternance
    runwalk: { n: "Course douce et marche", px: "jog", intervals: true, how: "Courez lentement, assez pour pouvoir parler, puis marchez. Le chrono vous dit quand changer." },
  };

  /* ---------- Programme selon les réponses ---------- */
  function program(A) {
    const lv = A.level, bonus = A.bonus || 0, wk = Math.max(1, Math.min(4, A.week || 1)), up = [0, 2, 3, 4][wk - 1], gym = A.place === "salle", run = A.goal === "courir" || (A.place === "dehors" && A.goal !== "muscle" && A.goal !== "sport");
    const reps = (k, add = 0) => Object.assign({}, EX[k], EX[k].reps ? { reps: Math.max(4, EX[k].reps + (lv - 1) * 2 + add + bonus * 2 + up) } : {}, EX[k].sec && EX[k].sec <= 60 ? { sec: Math.max(10, EX[k].sec + (lv - 1) * 10 + bonus * 5 + up * 5) } : {});
    const sets = lv === 3 ? 4 : 3;
    const S = (title, list) => ({ title, items: list.map((x) => Object.assign({ sets: x.sec > 60 || x.intervals ? 1 : sets }, x)) });
    let sessions;
    if (run) {
      // Marche / course : de 1 min à 3 min de course selon le niveau, 6 fois
      const runMin = lv === 1 ? 1 : lv === 2 ? 2 : 4, walkMin = lv === 3 ? 1 : 2, rounds = Math.max(4, (lv === 3 ? 5 : 6) + bonus);
      // Progression sur 4 semaines : 30 s de course en plus chaque semaine
      const runSec = runMin * 60 + (wk - 1) * 30, mn = (x) => (x % 60 ? Math.floor(x / 60) + " min " + (x % 60) : x / 60 + " min");
      const rw = Object.assign({}, EX.runwalk, { rounds, runSec, walkSec: walkMin * 60, sub: `${rounds} fois : ${mn(runSec)} de course, ${walkMin} min de marche` });
      const renfo = gym ? [reps("legpress"), reps("legcurl"), reps("plank")] : [reps("squat"), reps("lunge"), reps("kneeplank")];
      sessions = [
        S(lv === 1 ? "Premiers pas en courant" : "Course en alternance", [EX.warmrun, rw, EX.cool]),
        S("Renforcement du coureur", [EX.warm, ...renfo, reps("bridge"), EX.cool]),
        S("Course en alternance", [EX.warmrun, Object.assign({}, rw, { rounds: rounds + 1, sub: `${rounds + 1} fois : ${mn(runSec)} de course, ${walkMin} min de marche` }), EX.cool]),
      ];
    } else if (gym) {
      const extra = A.goal === "poids" ? [reps("knees")] : [];
      sessions = [
        S("Découverte des machines", [EX.warm, reps("legpress"), reps("chestpress"), reps("latpull"), reps("plank"), ...extra, EX.cool]),
        S("Corps entier B", [EX.warm, reps("legcurl"), reps("row"), reps("lunge"), reps("bridge"), ...extra, EX.cool]),
        S("Corps entier C", [EX.warm, reps("legpress"), reps("chestpress"), reps("row"), reps("superman"), EX.cool]),
      ];
    } else {
      const push = lv === 1 ? "wallpush" : "pushup", core = lv === 1 ? "kneeplank" : "plank";
      const cardio = A.goal === "poids" || A.goal === "sport" ? [reps(lv === 1 ? "knees" : "climber")] : [];
      const power = A.goal === "sport" || (A.goal === "muscle" && lv === 3) ? [reps("jumpsq")] : [];
      sessions = [
        S(lv === 1 ? "Remise en route" : "Corps entier", [EX.warm, reps("squat"), reps(push), reps(core), ...cardio, EX.cool]),
        S("Jambes et dos", [EX.warm, reps("lunge"), reps("bridge"), reps("superman"), ...power, EX.cool]),
        S("Haut du corps et gainage", [EX.warm, reps(push), reps("birddog"), reps(core), ...cardio, EX.cool]),
      ];
    }
    return { sessions, min: MIN[lv], run, week: wk };
  }

  // Jours prévus cette semaine, à partir d'aujourd'hui : bien espacés
  function plannedDays(n) {
    const step = n <= 2 ? 3 : n === 3 ? 2 : 1.5;
    const out = [];
    for (let i = 0; i < n; i++) out.push(Math.round(i * step));
    return out.filter((x) => x < 7);
  }

  /* ---------- État ---------- */
  const st = Object.assign({ step: 0, goal: null, level: null, per: 3, place: null }, (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })());
  if (st.step >= 5) st.step = 4; // une séance interrompue repart de l'écran « programme prêt »
  // Retour depuis « Aujourd'hui » ou « Programme » : on reprend les réponses gardées dans le carnet
  const ACC = (() => { const F = TS.get("carnet-fonte-v1") || {}; return (F.settings || {}).accueil || null; })();
  const again = !!(ACC && /#seance/.test(location.hash));
  const wanted = again ? decodeURIComponent((location.hash.match(/#seance=(.+)$/) || [])[1] || "") : ""; // séance demandée par son nom (depuis le carnet)
  const weekOf = (start) => { if (!start) return 1; const d = Math.floor((new Date(dk(new Date()) + "T12:00") - new Date(start + "T12:00")) / 864e5); return Math.max(1, Math.floor(d / 7) + 1); };
  if (again) { Object.assign(st, { goal: ACC.goal, level: ACC.level, per: ACC.per, place: ACC.place, bonus: ACC.bonus || 0, week: Math.min(4, weekOf(ACC.start)), step: 4 }); history.replaceState(null, "", location.pathname); }
  const idxNow = () => {
    if (!again || !ACC) return 0;
    if (wanted) { const i = program(st).sessions.findIndex((x) => x.title === wanted); if (i >= 0) return i; }
    return ACC.n || 0;
  };
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ step: st.step, goal: st.goal, level: st.level, per: st.per, place: st.place })); } catch (_) {} };
  const app = $("#bv-app");
  const px = (move, size, mu, mu2) => `<span class="rg-px ${size || "m"}" data-move="${esc(move)}"${mu ? ` data-work="${esc(mu)}"` : ""}${mu2 ? ` data-sec="${esc(mu2)}"` : ""} aria-hidden="true"></span>`;

  function bar(n) {
    return `<div class="bv-top"><button type="button" class="bv-back" data-b="back" aria-label="Retour">${ic('<path d="M15 6l-6 6 6 6"/>')}</button>
      <div class="bv-prog" role="progressbar" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${n}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div><span class="bv-count">${n} / 3</span></div>`;
  }
  const opt = (k, v, cur, inner) => `<button type="button" class="bv-opt" data-b="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${inner}</button>`;

  function render(focus) {
    const s = st.step;
    let h = "";
    if (s === 0) {
      h = `<section class="bv-screen bv-hello">
        <div class="bv-art">${px("jog", "xl")}<div class="bv-chips"><span>Bouger</span><span>Mieux manger</span><span>Tenir dans la durée</span></div></div>
        <h1 class="bv-h1">Bougez à votre rythme.</h1>
        <p class="bv-lead">Trois questions, et on vous prépare votre première séance. Moins d'une minute.</p>
        <div class="bv-foot"><button type="button" class="bv-cta" data-b="next">Commencer</button>
        <p class="bv-small">Gratuit · sans inscription · sans publicité</p>
        <p class="bv-small"><a href="compte.html">J'ai déjà un compte</a> · <a href="index.html">Découvrir Tempo d'abord</a></p></div></section>`;
    } else if (s === 1) {
      h = `<section class="bv-screen">${bar(1)}<h1 class="bv-h2">Qu'est-ce qui vous amène ?</h1>
        <div class="bv-list">${GOALS.map((g) => opt("goal", g.id, st.goal, `<span class="bv-ic">${g.i}</span><span><b>${esc(g.t)}</b><small>${esc(g.d)}</small></span>`)).join("")}</div>
        <p class="bv-small bv-end">Un seul choix. Vous pourrez en ajouter plus tard.</p></section>`;
    } else if (s === 2) {
      const g = GOALS.find((x) => x.id === st.goal);
      h = `<section class="bv-screen">${bar(2)}<span class="bv-tag">${esc(g ? g.t : "")}</span><h1 class="bv-h2">Où en êtes-vous aujourd'hui ?</h1>
        <div class="bv-list">${LEVELS.map((l) => (st.goal === "courir" && l.id === 1 ? Object.assign({}, l, { d: "On part en douceur : marche et course alternées." }) : l)).map((l) => opt("level", l.id, st.level, `<span><span class="bv-lv">${[1, 2, 3].map((i) => `<i class="${i <= l.id ? "on" : ""}"></i>`).join("")}</span><b>${esc(l.t)}</b><small>${esc(l.d)}</small></span>`)).join("")}</div>
        <p class="bv-small bv-end">Pas de mauvaise réponse : Tempo s'ajuste après chaque séance.</p></section>`;
    } else if (s === 3) {
      const strong = st.goal === "muscle" || st.goal === "sport";
      const places = (st.goal === "courir" ? PLACES.slice().sort((a) => (a.id === "dehors" ? -1 : 1)) : PLACES).map((p) => (p.id === "dehors" && strong ? Object.assign({}, p, { d: "Au parc, au poids du corps" }) : p));
      h = `<section class="bv-screen">${bar(3)}<h1 class="bv-h2">Combien de fois par semaine ?</h1>
        <div class="bv-per">${[2, 3, 4].map((n) => opt("per", n, st.per, `<b>${n}</b><small>fois</small>`)).join("")}</div>
        <p class="bv-small">Environ ${MIN[st.level || 1]} minutes par séance.</p>
        <h2 class="bv-h3">Où préférez-vous bouger ?</h2>
        <div class="bv-list">${places.map((p) => opt("place", p.id, st.place, `<span><b>${esc(p.t)}</b><small>${esc(p.d)}</small></span>`)).join("")}</div>
        <div class="bv-foot"><button type="button" class="bv-cta" data-b="next" ${st.place ? "" : "disabled"}>Voir ma première séance</button><p class="bv-small">Vous pourrez tout changer plus tard.</p></div></section>`;
    } else if (s === 4) {
      const P = program(st), first = P.sessions[idxNow() % P.sessions.length], now = new Date();
      const plan = again && ACC.days ? [0, 1, 2, 3, 4, 5, 6].filter((o) => o === 0 || ACC.days.includes((new Date(now.getFullYear(), now.getMonth(), now.getDate() + o).getDay() + 6) % 7)) : plannedDays(st.per);
      const nextDays = plan.slice(1).map((o) => DAYS[new Date(now.getFullYear(), now.getMonth(), now.getDate() + o).getDay()]);
      const place = PLACES.find((p) => p.id === st.place);
      const dose = (x) => (x.intervals ? `${x.rounds} × ${x.runSec % 60 ? Math.floor(x.runSec / 60) + " min " + (x.runSec % 60) : x.runSec / 60 + " min"} de course` : x.sec ? (x.sets > 1 ? `${x.sets} × ${x.sec} s` : x.sec >= 60 ? `${Math.round(x.sec / 60)} min` : `${x.sec} s`) : `${x.sets} × ${x.reps}`);
      h = `<section class="bv-screen bv-ready">
        <div class="bv-date">${esc(now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" }))}</div>
        <h1 class="bv-h2">${again ? "Votre séance du jour." : "Votre programme est prêt."}</h1>
        <p class="bv-lead">${st.per} séances par semaine, ${esc(place ? place.t.toLowerCase() : "")}. ${again ? "C'est parti quand vous voulez." : "On commence aujourd'hui ?"}</p>
        <article class="bv-card">
          <div class="bv-cardh"><div><span class="bv-eyebrow">Semaine ${Math.min(4, st.week || 1)} sur 4 · séance ${idxNow() + 1}</span><h2>${esc(first.title)}</h2><small>${st.place === "salle" ? "Machines guidées" : P.run ? "En extérieur" : "Sans matériel"} · ${st.level === 1 ? "facile" : st.level === 2 ? "modéré" : "soutenu"}</small></div><span class="bv-min">${P.min} min</span></div>
          <ul class="bv-exl">${first.items.map((x) => `<li>${px(x.px, "s", x.mu, x.mu2)}<span>${esc(x.n)}</span><span class="bv-dose">${esc(dose(x))}</span></li>`).join("")}</ul>
          <button type="button" class="bv-cta" data-b="go">${ic('<path d="M8 5l11 7-11 7z"/>')}C'est parti</button>
        </article>
        <article class="bv-card bv-week"><b>Votre semaine</b>
          <div class="bv-wk">${[0, 1, 2, 3, 4, 5, 6].map((off) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off); return `<span class="${off === 0 ? "today" : plan.includes(off) ? "plan" : ""}"><small>${off === 0 ? "Auj." : DL[(d.getDay() + 6) % 7]}</small><i></i></span>`; }).join("")}</div>
          <p class="bv-small">${nextDays.length ? `Prochaines séances ${nextDays.join(nextDays.length > 2 ? ", " : " et ").replace(/, ([^,]*)$/, " et $1")}.` : "Votre prochaine séance arrive la semaine prochaine."}</p></article>
        <p class="bv-small bv-end"><button type="button" class="bv-link" data-b="restart">Modifier mes réponses</button>${again ? ' · <a href="programme.html">Voir ma semaine</a>' : ""}</p></section>`;
    }
    app.innerHTML = h;
    app.dataset.step = String(s);
    if (focus !== false) { const f = app.querySelector(".bv-h1, .bv-h2"); if (f) { f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); } }
    window.scrollTo(0, 0);
  }

  /* ---------- Séance guidée ---------- */
  let R = null; // { P, i (exercice), set, phase: "do"|"rest"|"timer", reps, done: [], start, t }
  let tick = 0, audio = null;
  function beep(f, d) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.07, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + d); } catch (_) {} }
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (_) {} };
  let wake = null;
  async function keepAwake() { try { if ("wakeLock" in navigator && !wake) wake = await navigator.wakeLock.request("screen"); } catch (_) {} }

  function startSession() {
    const P = program(st);
    R = { P, s: P.sessions[idxNow() % P.sessions.length], i: 0, set: 1, phase: "do", reps: null, log: [], start: Date.now(), end: 0, round: 1, runPhase: "run" };
    st.step = 5; keep();
    keepAwake();
    enterEx(0);
  }
  function cur() { return R.s.items[R.i]; }
  function enterEx(i) {
    R.i = i; R.set = 1; R.reps = null;
    const x = cur();
    if (!x) return finish();
    R.log[i] = R.log[i] || { x, sets: [] };
    if (x.intervals) { R.round = 1; R.runPhase = "run"; R.phase = "ready"; }
    else R.phase = x.sec ? "ready" : "do";
    draw(true);
  }
  function timerStart(sec) { R.tStart = Date.now(); R.end = Date.now() + sec * 1000; clearInterval(tick); tick = setInterval(onTick, 250); }
  /** Ajoute le temps du chrono en cours au temps couru ou marché (pour estimer la distance). */
  function account() {
    if (!R || R.phase !== "timer" || !R.tStart) return;
    const x = cur(), el = Math.max(0, (Math.min(Date.now(), R.end) - R.tStart) / 1000);
    R.tStart = 0;
    if (x && x.intervals) { if (R.runPhase === "run") R.runS = (R.runS || 0) + el; else R.walkS = (R.walkS || 0) + el; }
    else if (x && x.px === "walk") R.walkS = (R.walkS || 0) + el;
  }
  function left() { return Math.max(0, Math.ceil((R.end - Date.now()) / 1000)); }
  let lastLeft = -1;
  function onTick() {
    if (!R) return clearInterval(tick);
    const l = left();
    if (l !== lastLeft) { lastLeft = l; if (l > 0 && l <= 3) beep(660, 0.1); const c = $("#bv-count"); if (c) c.textContent = mmss(l); }
    if (l > 0) return;
    clearInterval(tick); account(); beep(880, 0.3); buzz([150, 80, 150]);
    const x = cur();
    if (R.phase === "rest") { R.phase = x.sec ? "ready" : "do"; return draw(); }
    if (R.phase === "timer") {
      if (x.intervals) {
        if (R.runPhase === "run") { R.runPhase = "walk"; timerStart(x.walkSec); R.phase = "timer"; return draw(); }
        R.log[R.i].sets.push({ sec: x.runSec });
        if (R.round < x.rounds) { R.round++; R.runPhase = "run"; timerStart(x.runSec); R.phase = "timer"; return draw(); }
        return enterEx(R.i + 1);
      }
      R.log[R.i].sets.push({ sec: x.sec });
      return afterSet();
    }
  }
  const mmss = (s) => (s >= 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : String(s));
  function afterSet() {
    const x = cur();
    if (R.set < x.sets) { R.set++; R.phase = "rest"; timerStart(45); beep(520, 0.2); return draw(); }
    enterEx(R.i + 1);
  }

  function draw(newEx) {
    const x = cur(), n = R.s.items.length;
    const segs = R.s.items.map((_, k) => `<i class="${k < R.i ? "on" : k === R.i ? "cur" : ""}"></i>`).join("");
    let body = "", btn = "", links = "";
    const target = R.reps != null ? R.reps : x.reps;
    if (R.phase === "rest") {
      body = `<div class="bv-set bv-rest"><span class="bv-eyebrow">Bien joué !</span><b>Soufflez <span id="bv-count">${left()}</span> s</b><small>Ensuite : série ${R.set} sur ${x.sets}</small></div>`;
      btn = `<button type="button" class="bv-cta ghost" data-b="skip-rest">Je suis prêt</button>`;
    } else if (x.intervals) {
      const running = R.runPhase === "run";
      body = `<div class="bv-set"><span class="bv-eyebrow">Tour ${R.round} sur ${x.rounds}</span><b>${R.phase === "ready" ? esc(x.sub) : running ? "Courez doucement" : "Marchez"}</b>${R.phase === "timer" ? `<span class="bv-big" id="bv-count">${mmss(left())}</span>` : ""}</div>`;
      btn = R.phase === "ready" ? `<button type="button" class="bv-cta" data-b="timer">Démarrer</button>` : `<button type="button" class="bv-cta ghost" data-b="next-ex">Arrêter ici et passer à la suite</button>`;
    } else if (x.sec) {
      body = `<div class="bv-set"><span class="bv-eyebrow">${x.sets > 1 ? `Série ${R.set} sur ${x.sets}` : "Une fois"}</span><b>${x.sec >= 60 ? Math.round(x.sec / 60) + " min" : x.sec + " secondes"}</b>${R.phase === "timer" ? `<span class="bv-big" id="bv-count">${mmss(left())}</span>` : ""}${dots(x)}</div>`;
      btn = R.phase === "ready" ? `<button type="button" class="bv-cta" data-b="timer">Démarrer</button>` : `<button type="button" class="bv-cta ghost" data-b="timer-done">C'est fait</button>`;
      if (x.sets > 1 && R.phase === "ready") links = `<button type="button" class="bv-link" data-b="easier">Trop dur ? Tenez ${Math.max(10, Math.round(x.sec * 0.6))} s</button>`;
    } else {
      body = `<div class="bv-set"><span class="bv-eyebrow">Série ${R.set} sur ${x.sets}</span><b>${target} répétitions${x.kg ? " · charge légère" : ""}</b>${dots(x)}</div>`;
      btn = `<button type="button" class="bv-cta" data-b="set-done">Série terminée</button>`;
      links = `<button type="button" class="bv-link" data-b="easier">Trop dur ? Faites-en ${Math.max(3, Math.round(target * 0.6))}</button>`;
    }
    const howOpen = R.how === R.i;
    app.dataset.step = "5";
    const html = `<section class="bv-screen bv-run">
      <div class="bv-top"><button type="button" class="bv-back" data-b="quit" aria-label="Quitter la séance">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button><div class="bv-prog many">${segs}</div><span class="bv-count">${R.i + 1} / ${n}</span></div>
      <div class="bv-stage" id="bv-stage"></div>
      <h1 class="bv-h2">${esc(x.n)}</h1>
      <p class="bv-lead">${esc(x.how)}</p>
      ${howOpen ? `<div class="bv-how">${x.mu ? `<p><b>Muscles travaillés</b> : ${esc(x.mu)}${x.mu2 ? ", et un peu " + esc(x.mu2.toLowerCase()) : ""}. Ils apparaissent en rouge sur l'animation.</p>` : ""}<p><b>Le bon rythme</b> : lent et contrôlé, en soufflant pendant l'effort. Arrêtez si vous avez mal (une gêne articulaire n'est pas normale).</p>${x.easy ? `<p><b>Plus facile</b> : ${esc(x.easy)}.</p>` : ""}</div>` : ""}
      <div class="bv-dock">${body}
      <div class="bv-foot">${btn}<div class="bv-links">${links}<button type="button" class="bv-link" data-b="how">${howOpen ? "Masquer les conseils" : "Voir comment faire"}</button><button type="button" class="bv-link" data-b="next-ex">Exercice suivant</button></div></div></div></section>`;
    const mv = x.intervals && R.phase === "timer" && R.runPhase === "walk" ? "walk" : x.px;
    const stageKey = mv + "|" + R.i;
    const old = $("#bv-stage");
    const kept = old && old.dataset.key === stageKey ? old.firstElementChild : null; // on garde la même animation (pas de redémarrage)
    app.innerHTML = html;
    const stg = $("#bv-stage");
    stg.dataset.key = stageKey;
    if (kept) stg.append(kept); else stg.innerHTML = px(mv, "l", x.mu, x.mu2);
    if (newEx) { const f = app.querySelector(".bv-h2"); if (f) { f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); } window.scrollTo(0, 0); }
  }
  const dots = (x) => (x.sets > 1 ? `<span class="bv-dots">${Array.from({ length: x.sets }, (_, k) => `<i class="${k < R.set - 1 ? "on" : k === R.set - 1 ? "cur" : ""}"></i>`).join("")}</span>` : "");

  /* ---------- Fin de séance ---------- */
  function finish() {
    clearInterval(tick);
    try { wake && wake.release(); } catch (_) {} wake = null;
    const mins = Math.max(1, Math.round((Date.now() - R.start) / 60000));
    R.mins = mins;
    st.step = 6; keep();
    const signed = !!(TS.account && TS.account.current && TS.account.current());
    const per = st.per, first = !(ACC && ACC.n);
    const W = window.TempoSemaine ? window.TempoSemaine.week(7) : null;
    const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const F0 = TS.get("carnet-fonte-v1") || {}, wk = (F0.sessions || []).filter((x) => new Date(x.date) >= mon && /parcours d'accueil/.test(x.note || "")).length;
    const nWeek = Math.min(per, wk + 1);
    app.dataset.step = "6";
    app.innerHTML = `<section class="bv-screen bv-done">
      <div class="bv-check">${ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</div>
      <h1 class="bv-h1 c">${first ? "Première séance faite !" : "Séance faite !"}</h1>
      <p class="bv-lead c">${first ? "Le plus dur, c'est de commencer. Vous venez de le faire." : nWeek >= per ? "Objectif de la semaine atteint. Bravo." : "Une de plus. La régularité fait tout."}</p>
      <div class="bv-tiles"><div><small>Durée</small><b>${mins} min</b></div><div><small>Cette semaine</small><b>${nWeek} sur ${per}</b></div></div>
      ${R.P.run ? `<label class="bv-card bv-dist"><b>Distance estimée</b><small>Calculée d'après vos temps de course et de marche. Corrigez-la si votre montre indique autre chose.</small><span class="bv-inp"><input id="bv-km" inputmode="decimal" value="${String(estKm()).replace(".", ",")}" aria-label="Distance en kilomètres"> km</span></label>` : ""}
      <div class="bv-card"><b>Comment c'était ?</b><div class="bv-feel" role="group" aria-label="Ressenti">${[["facile", "Facile"], ["bien", "Juste bien"], ["dur", "Difficile"]].map(([v, l]) => `<button type="button" data-b="feel" data-v="${v}" aria-pressed="${(R.feel || "bien") === v}">${l}</button>`).join("")}</div>
        <p class="bv-small">Tempo ajuste la prochaine séance selon votre réponse.</p></div>
      ${cycleCard()}${profileCard()}
      ${signed ? `<div class="bv-foot"><button type="button" class="bv-cta" data-b="save" data-go="carnet">Voir ma semaine</button></div>`
        : `<div class="bv-card bv-acc"><b>Gardez cette séance et vos progrès</b><p class="bv-small">Un compte gratuit, en 30 secondes. Retrouvez tout sur votre téléphone et votre ordinateur. Sans compte, elle sera effacée à la fermeture du site.</p>
          <button type="button" class="bv-cta light" data-b="google">${GLOGO}Continuer avec Google</button>
          <a class="bv-link" href="compte.html" data-b="save-link">Créer un compte avec mon e-mail</a>
          <button type="button" class="bv-link" data-b="save" data-go="carnet">Plus tard</button></div>`}
    </section>`;
    $(".bv-h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
    beep(990, 0.4); buzz([200, 100, 300]);
  }
  const GLOGO = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.4 0 20.1 0 24s1 7.6 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.4 0-11.7-4.1-13.6-9.7l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

  /** Fin du cycle de 4 semaines : monter d'un niveau ou recommencer. */
  function cycleCard() {
    if (!ACC || weekOf(ACC.start) < 4) return "";
    const top = (ACC.level || 1) >= 3;
    return `<div class="bv-card bv-cycle"><b>Quatre semaines bouclées, ou presque</b><p class="bv-small">${top ? "Vous êtes au niveau le plus soutenu : Tempo peut relancer un cycle un peu plus dur." : "Vous avez pris le rythme. Le niveau au-dessus vous attend, avec des séances un peu plus longues."}</p>
      <div class="bv-feel bv-two" role="group" aria-label="Suite du programme">${[["up", top ? "Un cycle plus dur" : "Passer au niveau au-dessus"], ["again", "Refaire ce cycle"]].map(([v, l]) => `<button type="button" data-b="cycle" data-v="${v}" aria-pressed="${R.cycle === v}">${l}</button>`).join("")}</div></div>`;
  }
  /** Profil : demandé ici, à la fin d'une séance, plutôt qu'un formulaire avant de commencer. */
  function profileCard() {
    const P = TS.profile ? TS.profile() : {};
    if (P.age && P.cm && P.kg && P.sex) return "";
    const f = (id, label, unit, ph, v) => `<label class="bv-pf"><span>${label}</span><span class="bv-inp"><input id="${id}" inputmode="numeric" placeholder="${ph}" value="${v || ""}" aria-label="${label}"> ${unit}</span></label>`;
    return `<div class="bv-card bv-prof"><b>Pour des conseils à votre mesure</b><p class="bv-small">Facultatif. Tempo s'en sert pour vos besoins en repas et vos calories. Modifiable à tout moment dans « Mon profil ».</p>
      <div class="bv-feel bv-two" role="group" aria-label="Sexe">${[["h", "Homme"], ["f", "Femme"]].map(([v, l]) => `<button type="button" data-b="sex" data-v="${v}" aria-pressed="${(R.sex || P.sex) === v}">${l}</button>`).join("")}</div>
      <div class="bv-pfs">${f("bv-age", "Âge", "ans", "45", P.age)}${f("bv-cm", "Taille", "cm", "175", P.cm)}${f("bv-kg", "Poids", "kg", "78", P.kg)}</div></div>`;
  }
  /** Distance estimée : course douce (7,5 à 9,5 km/h selon le niveau) et marche rapide (5,5 km/h). */
  function estKm() {
    const v = { 1: 7.5, 2: 8, 3: 9.5 }[st.level] || 8;
    return Math.max(0.1, Math.round((((R.runS || 0) * v + (R.walkS || 0) * 5.5) / 3600) * 10) / 10);
  }
  /** Enregistre la séance dans le bon carnet et installe le programme. */
  function save() {
    if (!R || R.saved) return;
    R.saved = true;
    const now = new Date(), feel = R.feel || "bien", rpe = { facile: 4, bien: 6, dur: 8 }[feel];
    if (R.P.run) {
      const run = R.log.find((l) => l && l.x.intervals);
      const kmIn = $("#bv-km"), km = kmIn ? parseFloat(String(kmIn.value).replace(",", ".")) : NaN;
      const C = Object.assign({ sessions: [], gear: [], settings: {} }, TS.get("tempo-course-v1") || {});
      const dist = km > 0 ? Math.round(km * 100) / 100 : estKm();
      C.sessions = C.sessions.concat([{ id: gid(), at: R.start, date: dk(now), type: "ef", dist, dur: R.mins * 60, dplus: null, fc: null, rpe, gear: "", note: R.s.title + (run && run.sets.length ? ` : ${run.sets.length} tours course et marche` : "") + " (parcours d'accueil)" }]);
      TS.set("tempo-course-v1", C);
    }
    // Carnet de musculation : programme (si le carnet est vide) + séance de renforcement
    const F = TS.get("carnet-fonte-v1") || {};
    const settings = Object.assign({ rest: 60, goal: st.per }, F.settings || {});
    const lib = window.TempoExercices ? window.TempoExercices.list : [];
    const toEx = (x) => { const e = x.lib && lib.find((l) => l.name === x.lib); return { id: e ? e.id : "acc-" + x.n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-"), name: e ? e.name : x.n, muscle: e ? e.muscle : x.mu || "", sets: x.sets, reps: x.sec ? x.sec + " s" : String(x.reps) }; };
    const strength = (s) => s.items.filter((x) => !x.intervals && !x.w);
    const hadProgram = F.program && F.program.days && F.program.days.some((d) => d.exercises && d.exercises.length);
    let program = F.program;
    if (!hadProgram) {
      const colors = ["red", "blue", "yellow"];
      program = { days: R.P.sessions.map((s, i) => ({ id: "acc-" + (i + 1), name: s.title, color: colors[i % 3], exercises: strength(s).map(toEx) })).filter((d) => d.exercises.length) };
      Object.assign(settings, { level: st.level === 3 ? "int" : "deb", goal: st.per, rest: st.level === 3 ? 75 : 60, tpl: "accueil", onboarded: 1, emptyDays: 1 });
      // Ressenti : Tempo ajuste la prochaine séance (2 répétitions de plus ou de moins)
      if (feel !== "bien") program.days.forEach((d) => d.exercises.forEach((e) => { const n = parseInt(e.reps, 10); if (n > 0) e.reps = /s$/.test(e.reps) ? Math.max(10, n + (feel === "facile" ? 10 : -10)) + " s" : String(Math.max(4, n + (feel === "facile" ? 2 : -2))); }));
    }
    const done = R.log.filter((l) => l && l.sets.length && !l.x.intervals && !l.x.w);
    const sessions = (F.sessions || []).slice();
    if (done.length) {
      sessions.push({
        id: gid(), date: new Date(R.start).toISOString(), dayId: ((program.days || []).find((d) => d.name === R.s.title) || {}).id || null, dayName: R.s.title, color: (((program.days || []).find((d) => d.name === R.s.title)) || {}).color || "red", duration: R.mins, rpe, note: (ACC && ACC.n ? "Séance guidée" : "Première séance") + " (parcours d'accueil)",
        exercises: done.map((l) => { const e = toEx(l.x); return Object.assign({ exId: e.id, name: e.name, muscle: e.muscle }, l.x.sec ? { mode: "time", sets: l.sets.map((s) => ({ kg: 0, sec: s.sec })) } : { sets: l.sets.map((s) => ({ kg: 0, reps: s.reps })) }); }),
      });
    }
    // Profil (si la personne l'a rempli)
    if (TS.setProfile && $(".bv-prof")) {
      const num = (id) => { const v = parseFloat(String(($("#" + id) || {}).value || "").replace(",", ".")); return v > 0 ? String(v) : ""; };
      const P0 = (TS.profile && TS.profile().raw) || {}, patch = {};
      if (R.sex) patch["n-sex"] = R.sex;
      [["n-age", "bv-age"], ["n-cm", "bv-cm"], ["n-kg", "bv-kg"]].forEach(([k, id]) => { const v = num(id); if (v) patch[k] = v; });
      if (Object.keys(patch).length) {
        if (!P0["n-act"]) patch["n-act"] = st.level === 1 ? "1.3" : st.per >= 4 ? "1.55" : "1.375";
        if (!P0["n-goal"]) patch["n-goal"] = st.goal === "poids" ? "cut" : st.goal === "muscle" ? "bulk" : "keep";
        TS.setProfile(patch);
      }
    }
    // La semaine type : jours choisis, ordre des séances, progression selon le ressenti
    const prev = settings.accueil || {};
    const same = prev.goal === st.goal && prev.level === st.level && prev.place === st.place && prev.per === st.per;
    const startDow = (now.getDay() + 6) % 7;
    settings.accueil = {
      goal: st.goal, level: st.level, per: st.per, place: st.place, run: !!R.P.run,
      days: same && Array.isArray(prev.days) ? prev.days : plannedDays(st.per).map((o) => (startDow + o) % 7).sort(),
      seq: R.P.sessions.map((x) => ({ t: x.title, k: x.items.some((y) => y.intervals) ? "run" : "muscu", min: R.P.min })),
      n: (same ? prev.n || 0 : 0) + 1,
      bonus: Math.max(-2, Math.min(4, (same ? prev.bonus || 0 : 0) + (feel === "facile" ? 1 : feel === "dur" ? -1 : 0))),
      start: prev.start || dk(now),
    };
    // Fin de cycle : niveau au-dessus (ou cycle plus dur), ou même cycle recommencé
    if (R.cycle) {
      const a = settings.accueil, tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
      if (R.cycle === "up") { if (a.level < 3) { a.level++; a.bonus = 0; } else a.bonus = Math.min(4, a.bonus + 2); }
      a.start = dk(tomorrow); a.n = 0;
    }
    if (!settings.jours) settings.jours = settings.accueil.days;
    settings.goal = st.per;
    TS.set("carnet-fonte-v1", Object.assign({}, F, { program, sessions, body: F.body || [], settings }));
    try { sessionStorage.removeItem(KEY); } catch (_) {}
  }

  /* ---------- Actions ---------- */
  app.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-b]");
    if (!b) return;
    const a = b.dataset.b;
    if (a === "next") { st.step++; keep(); render(); }
    else if (a === "back") { st.step = Math.max(0, st.step - 1); keep(); render(); }
    else if (a === "goal") { st.goal = b.dataset.v; if (st.goal === "courir" && !st.place) st.place = "dehors"; st.step = 2; keep(); setTimeout(render, reduce ? 0 : 160); markPressed(b); }
    else if (a === "level") { st.level = +b.dataset.v; st.step = 3; keep(); setTimeout(render, reduce ? 0 : 160); markPressed(b); }
    else if (a === "per") { st.per = +b.dataset.v; keep(); render(false); }
    else if (a === "place") { st.place = b.dataset.v; keep(); render(false); }
    else if (a === "restart") { st.step = 1; keep(); render(); }
    else if (a === "go") startSession();
    else if (a === "set-done") { const x = cur(); R.log[R.i].sets.push({ reps: R.reps != null ? R.reps : x.reps }); beep(740, 0.12); afterSet(); }
    else if (a === "easier") { const x = cur(); if (x.sec) { const s2 = Math.max(10, Math.round(x.sec * 0.6)); R.s.items[R.i] = Object.assign({}, x, { sec: s2 }); } else R.reps = Math.max(3, Math.round((R.reps != null ? R.reps : x.reps) * 0.6)); draw(); }
    else if (a === "timer") { const x = cur(); R.phase = "timer"; lastLeft = -1; timerStart(x.intervals ? x.runSec : x.sec); beep(880, 0.15); draw(); }
    else if (a === "timer-done") { clearInterval(tick); account(); const x = cur(); R.log[R.i].sets.push({ sec: Math.max(1, x.sec - left()) }); afterSet(); }
    else if (a === "skip-rest") { clearInterval(tick); const x = cur(); R.phase = x.sec ? "ready" : "do"; draw(); }
    else if (a === "next-ex") { clearInterval(tick); account(); enterEx(R.i + 1); }
    else if (a === "how") { R.how = R.how === R.i ? null : R.i; draw(); }
    else if (a === "quit") {
      if (b.dataset.sure) { clearInterval(tick); R = null; st.step = 4; keep(); render(); return; }
      b.dataset.sure = "1"; b.setAttribute("aria-label", "Touchez encore pour quitter la séance");
      toast("Touchez encore la croix pour quitter la séance");
      setTimeout(() => { delete b.dataset.sure; }, 3000);
    }
    else if (a === "cycle" || a === "sex") { R[a] = b.dataset.v; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }
    else if (a === "feel") { R.feel = b.dataset.v; app.querySelectorAll('[data-b="feel"]').forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }
    else if (a === "save") { save(); location.href = "programme.html"; }
    else if (a === "save-link") { save(); }
    else if (a === "google") {
      save();
      b.disabled = true;
      try { await TS.account.google(); toast("Compte créé : votre séance est gardée"); setTimeout(() => (location.href = "programme.html"), 900); }
      catch (err) { b.disabled = false; toast(err && err.code === "auth/popup-blocked" ? "La fenêtre Google a été bloquée : autorisez-la, ou créez un compte avec votre e-mail" : "Connexion Google annulée"); }
    }
  });
  function markPressed(b) { b.parentNode.querySelectorAll(".bv-opt").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }
  let toastT;
  function toast(m) { const t = $("#bv-toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && R && R.phase !== "do") { keepAwake(); onTick(); } });

  render(false);
  window.TempoAccueil = { program, plannedDays };
})();
