/* Tempo : « Programme sur mesure » du carnet de musculation.
   La personne écrit ce qu'elle veut travailler (Hyrox, jambes seulement, prise de muscle…), choisit la durée
   (court, moyen ou long terme), le nombre de séances et son matériel. Tempo répond et propose un programme.
   - Avec un compte : l'IA de Tempo (fonction /api/programme) écrit la réponse et le programme, à partir des exercices du carnet.
   - Sans compte ou sans réseau : un générateur intégré construit le programme à partir des mêmes exercices.
   Le programme choisi remplace les séances du carnet ; son plan (phases, semaines) est gardé dans les réglages. */
(function () {
  "use strict";
  const LIB = window.TempoExercices || { list: [] };
  const MG = window.TempoMuscu || null;
  const TS = window.TempoStore;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byName = (n) => LIB.list.find((e) => e.name.toLowerCase() === String(n || "").toLowerCase().trim()) || null;
  const lvOf = (e) => (MG && e ? MG.level(e) : 2);
  const dk = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  /* ---------- Matériel disponible ---------- */
  const GEAR = {
    salle: { label: "Salle complète", phrase: "en salle", ok: () => true },
    halteres: { label: "Haltères et banc", phrase: "avec des haltères et un banc", ok: (e) => ["Haltères", "Poids du corps", "Banc", "Élastique", "Kettlebell", "Lest", "Disque", "Médecine-ball", "Corde"].includes(e.equip) },
    corps: { label: "Poids du corps", phrase: "au poids du corps", ok: (e) => ["Poids du corps", "Élastique", "Corde"].includes(e.equip) },
  };
  const HORIZON = { court: { label: "Court terme", weeks: 4, sub: "4 semaines" }, moyen: { label: "Moyen terme", weeks: 10, sub: "8 à 12 semaines" }, long: { label: "Long terme", weeks: 24, sub: "6 mois" } };
  const LEN = { 45: 4, 60: 5, 75: 7 };

  /* ---------- Familles de mouvements : du meilleur choix au plus simple ---------- */
  const P = {
    squat: ["Squat", "Hack squat", "Presse à cuisses", "Squat gobelet", "Squat Smith", "Fentes bulgares", "Squat sauté"],
    squat2: ["Squat avant", "Presse à cuisses", "Pendulum squat", "Squat gobelet", "Fentes bulgares", "Squat pistol", "Squat sauté"],
    hinge: ["Soulevé de terre", "Soulevé de terre roumain", "Soulevé de terre roumain haltères", "Kettlebell swing", "Soulevé de terre une jambe", "Pont fessier une jambe"],
    hinge2: ["Soulevé de terre roumain", "Soulevé de terre roumain haltères", "Good morning", "Soulevé de terre une jambe", "Pont fessier une jambe"],
    lunge: ["Fentes bulgares", "Fentes marchées", "Fentes arrière", "Step-up", "Fente latérale"],
    lunge2: ["Fentes marchées", "Step-up", "Fentes arrière", "Fente latérale", "Fentes bulgares"],
    quad: ["Leg extension", "Sissy squat", "Chaise", "Squat sauté"],
    ham: ["Leg curl allongé", "Leg curl assis", "Nordic curl", "Glute ham raise", "Pont fessier une jambe"],
    glute: ["Hip thrust", "Hip thrust machine", "Pont fessier", "Frog pump", "Pont fessier une jambe"],
    glute2: ["Kickback poulie", "Abduction machine", "Abduction élastique", "Marche latérale élastique", "Frog pump"],
    calf: ["Mollets debout", "Mollets assis", "Mollets une jambe"],
    hpush: ["Développé couché", "Développé couché haltères", "Développé machine convergente", "Pompes", "Développé sol haltères"],
    ipush: ["Développé incliné haltères", "Développé incliné barre", "Pompes déclinées", "Pompes"],
    vpush: ["Développé militaire", "Développé haltères assis", "Développé machine épaules", "Pompes piquées"],
    hpull: ["Rowing barre", "Rowing haltère un bras", "Tirage horizontal", "Rowing machine", "Rowing inversé"],
    hpull2: ["Rowing poitrine appuyée", "Rowing haltère un bras", "Tirage horizontal", "Rowing inversé"],
    vpull: ["Tractions", "Tirage vertical", "Tractions assistées", "Rowing inversé"],
    lat: ["Élévations latérales", "Élévations latérales poulie", "Élévations latérales machine"],
    rear: ["Face pull", "Oiseau", "Reverse pec deck", "Y-raise incliné"],
    chest: ["Écarté poulie", "Pec deck", "Écarté couché haltères", "Pompes diamant"],
    bi: ["Curl barre", "Curl haltères", "Curl marteau", "Curl poulie"],
    bi2: ["Curl marteau", "Curl incliné", "Curl concentré", "Curl haltères"],
    tri: ["Extension triceps corde", "Barre au front", "Extension nuque haltère", "Dips sur banc", "Pompes diamant"],
    tri2: ["Dips", "Extension nuque haltère", "Kickback", "Dips sur banc"],
    core: ["Gainage", "Pallof press", "Dead bug", "Gainage latéral"],
    core2: ["Roue abdominale", "Relevé de jambes suspendu", "Crunch poulie", "Hollow hold", "Relevé de jambes au sol", "Bird dog"],
    power: ["Épaulé", "Kettlebell swing", "Squat sauté", "Push press", "Burpees"],
    carry: ["Farmer walk", "Pince disques"],
    sled: ["Sled push", "Farmer walk", "Fentes marchées"],
    row: ["Rameur (fractionné)", "Assault bike", "Corde à sauter", "Burpees"],
    bike: ["Assault bike", "Corde à sauter", "Burpees", "Mountain climbers"],
    wallball: ["Wall ball", "Thruster", "Squat sauté"],
    burpee: ["Burpees", "Mountain climbers"],
    prehab: ["Nordic curl", "Copenhague", "Face pull", "Pallof press"],
  };
  /** Premier exercice de la famille qui convient au matériel et au niveau, sans doublon dans la séance. */
  function pick(fam, ctx, used) {
    const list = P[fam] || [fam];
    // débutant : d'abord les exercices faciles (machines, haltères), puis les intermédiaires s'il n'y a rien d'autre
    const tries = ctx.level === "deb" ? [1, 2] : ctx.level === "conf" ? [3] : [2];
    for (const maxLv of tries)
      for (const n of list) {
        const e = byName(n);
        if (!e || used.has(e.id)) continue;
        if (!GEAR[ctx.gear].ok(e)) continue;
        if (lvOf(e) > maxLv) continue;
        used.add(e.id);
        return e;
      }
    return null;
  }

  /* ---------- Lecture de la demande ---------- */
  const has = (t, re) => re.test(t);
  function read(text) {
    const t = " " + String(text || "").toLowerCase().normalize("NFC") + " ";
    const only = has(t, /uniquement|seulement|que (les|le|la)|juste|exclusivement|rien que/);
    const f = {
      hyrox: has(t, /hyrox|crossfit|cross-fit|wod|fonctionnel|functional|deka/),
      rugby: has(t, /rugby/),
      legs: has(t, /jambe|cuisse|quadri|ischio|bas du corps|squat|mollet/),
      glutes: has(t, /fess|glute|booty|cul\b/),
      upper: has(t, /haut du corps|bras|pecs?\b|pector|épaule|epaule|biceps|triceps|torse|buste/),
      back: has(t, /\bdos\b|dorsa/) && !has(t, /mal au dos|douleur|lombalg/),
      backpain: has(t, /mal au dos|lombalg|hernie|douleur.*dos/),
      abs: has(t, /abdo|gainage|ventre|tronc|core|tablette|sangle/),
      strength: has(t, /force|plus fort|powerlift|1 ?rm|charges? lourde|max/),
      mass: has(t, /masse|muscle|prise|hypertroph|volume|gonfl|grossir|sec et|physique/),
      cut: has(t, /sèche|seche|perte de poids|perdre|maigrir|mincir|gras|affiner|tonifi|kilos?/),
      endurance: has(t, /endurance|cardio|souffle|condition|résistance|resistance|trail|marathon|semi|10 ?km|course/),
      mobility: has(t, /mobilit|souplesse|étire|etire|posture/),
      beginner: has(t, /début|debut|reprise|reprendre|jamais fait|novice/),
      home: has(t, /maison|sans matériel|sans materiel|poids du corps|chez moi|appart|hôtel|hotel/),
      only,
    };
    // Horizon et rythme écrits dans la phrase (« dans 3 mois », « 4 fois par semaine »)
    const m = t.match(/(\d+)\s*(mois|semaines?)/);
    f.weeks = m ? Math.max(2, Math.min(52, m[2].startsWith("mois") ? +m[1] * 4 : +m[1])) : null;
    const d = t.match(/(\d)\s*(fois|séances?|seances?|jours?)\s*(par|\/|pa)?\s*(semaine|sem)/);
    f.per = d ? Math.max(1, Math.min(6, +d[1])) : null;
    return f;
  }
  // Objectif principal, du plus précis au plus général
  function goalOf(f) {
    if (f.hyrox) return "hyrox";
    if (f.rugby) return "rugby";
    if (f.legs && (f.only || !f.upper) && !f.glutes) return "legs";
    if (f.glutes) return "glutes";
    if ((f.upper || f.back) && (f.only || !f.legs)) return "upper";
    if (f.backpain) return "back";
    if (f.strength) return "force";
    if (f.mass) return "masse";
    if (f.cut) return "seche";
    if (f.endurance) return "endurance";
    if (f.abs) return "abdos";
    if (f.mobility) return "mobilite";
    return "general";
  }
  const GOALS = {
    hyrox: { name: "Préparation Hyrox", px: "wallball" },
    rugby: { name: "Préparation rugby", px: "clean" },
    legs: { name: "Jambes", px: "squat" },
    glutes: { name: "Fessiers et jambes", px: "hipthrust" },
    upper: { name: "Haut du corps", px: "bench" },
    back: { name: "Dos solide", px: "birddog" },
    force: { name: "Force", px: "deadlift" },
    masse: { name: "Prise de muscle", px: "bench" },
    seche: { name: "Perte de poids et forme", px: "burpee" },
    endurance: { name: "Endurance musculaire", px: "rower" },
    abdos: { name: "Corps entier et gainage", px: "plank" },
    mobilite: { name: "Corps entier et mobilité", px: "birddog" },
    general: { name: "Remise en forme, corps entier", px: "squat" },
  };

  /* ---------- Doses selon l'objectif ---------- */
  function dose(goal, role, level) {
    const lite = level === "deb" ? 1 : 0;
    const D = {
      force: { main: [5, "3-5"], acc: [3, "6-8"], iso: [3, "8-10"], core: [3, "30-45 s"] },
      masse: { main: [4, "6-10"], acc: [3, "8-12"], iso: [3, "10-15"], core: [3, "30-45 s"] },
      seche: { main: [3, "10-12"], acc: [3, "12-15"], iso: [2, "15-20"], core: [3, "30-45 s"] },
      endurance: { main: [3, "12-15"], acc: [3, "15-20"], iso: [2, "15-20"], core: [3, "45-60 s"] },
      hyrox: { main: [4, "5-8"], acc: [3, "10-12"], iso: [3, "12-15"], core: [3, "45 s"] },
      general: { main: [3, "8-10"], acc: [3, "10-12"], iso: [2, "12-15"], core: [3, "30-45 s"] },
    };
    const g = D[goal] || D[["legs", "glutes", "upper", "abdos"].includes(goal) ? "masse" : "general"];
    const [s, r] = g[role] || g.acc;
    return { sets: Math.max(2, s - lite), reps: r };
  }
  const REST = { force: 180, masse: 105, seche: 60, endurance: 60, hyrox: 75, rugby: 150, general: 90 };

  /* ---------- Séances type : liste de [famille, rôle] ---------- */
  const DAYS = {
    general: [
      ["Corps entier A", [["squat", "main"], ["hpush", "main"], ["hpull", "acc"], ["hinge2", "acc"], ["lat", "iso"], ["core", "core"], ["bi", "iso"]]],
      ["Corps entier B", [["hinge", "main"], ["vpull", "main"], ["ipush", "acc"], ["lunge", "acc"], ["rear", "iso"], ["core2", "core"], ["tri", "iso"]]],
      ["Corps entier C", [["squat2", "main"], ["vpush", "acc"], ["hpull2", "acc"], ["glute", "acc"], ["chest", "iso"], ["core", "core"], ["calf", "iso"]]],
    ],
    legs: [
      ["Jambes : quadriceps", [["squat", "main"], ["lunge", "acc"], ["quad", "iso"], ["ham", "iso"], ["calf", "iso"], ["core", "core"], ["glute2", "iso"]]],
      ["Jambes : ischios et fessiers", [["hinge", "main"], ["glute", "acc"], ["lunge2", "acc"], ["ham", "iso"], ["calf", "iso"], ["core2", "core"], ["glute2", "iso"]]],
      ["Jambes : puissance et unilatéral", [["squat2", "main"], ["power", "acc"], ["lunge", "acc"], ["hinge2", "acc"], ["quad", "iso"], ["calf", "iso"], ["core", "core"]]],
    ],
    glutes: [
      ["Fessiers A", [["glute", "main"], ["squat", "acc"], ["hinge2", "acc"], ["glute2", "iso"], ["ham", "iso"], ["core", "core"], ["lunge", "acc"]]],
      ["Haut du corps", [["hpush", "acc"], ["vpull", "acc"], ["hpull2", "acc"], ["lat", "iso"], ["rear", "iso"], ["core2", "core"], ["tri", "iso"]]],
      ["Fessiers B", [["hinge", "main"], ["lunge2", "acc"], ["glute", "acc"], ["glute2", "iso"], ["quad", "iso"], ["calf", "iso"], ["core", "core"]]],
    ],
    upper: [
      ["Poussée (pecs, épaules, triceps)", [["hpush", "main"], ["vpush", "acc"], ["ipush", "acc"], ["lat", "iso"], ["tri", "iso"], ["chest", "iso"], ["core", "core"]]],
      ["Tirage (dos, biceps)", [["vpull", "main"], ["hpull", "acc"], ["hpull2", "acc"], ["rear", "iso"], ["bi", "iso"], ["bi2", "iso"], ["core2", "core"]]],
      ["Haut du corps complet", [["ipush", "main"], ["hpull2", "acc"], ["vpush", "acc"], ["vpull", "acc"], ["lat", "iso"], ["tri2", "iso"], ["bi2", "iso"]]],
    ],
    back: [
      ["Dos et gainage A", [["core", "core"], ["glute", "acc"], ["hpull2", "acc"], ["lunge", "acc"], ["rear", "iso"], ["core2", "core"]]],
      ["Dos et gainage B", [["hinge2", "acc"], ["vpull", "acc"], ["glute2", "iso"], ["core", "core"], ["squat", "acc"], ["core2", "core"]]],
    ],
    seche: [
      ["Circuit A", [["squat", "main"], ["hpush", "acc"], ["hpull", "acc"], ["lunge", "acc"], ["core", "core"], ["row", "acc"], ["lat", "iso"]]],
      ["Circuit B", [["hinge", "main"], ["vpull", "acc"], ["ipush", "acc"], ["glute", "acc"], ["burpee", "acc"], ["core2", "core"], ["bike", "acc"]]],
      ["Circuit C", [["squat2", "main"], ["vpush", "acc"], ["hpull2", "acc"], ["power", "acc"], ["core", "core"], ["row", "acc"], ["calf", "iso"]]],
    ],
    hyrox: [
      ["Force", [["squat", "main"], ["hinge", "main"], ["hpush", "acc"], ["hpull", "acc"], ["lunge", "acc"], ["core", "core"], ["carry", "acc"]]],
      ["Ateliers Hyrox", [["sled", "acc"], ["wallball", "acc"], ["carry", "acc"], ["lunge2", "acc"], ["burpee", "acc"], ["row", "acc"], ["core2", "core"]]],
      ["Endurance spécifique", [["row", "acc"], ["wallball", "acc"], ["bike", "acc"], ["lunge2", "acc"], ["burpee", "acc"], ["core", "core"], ["carry", "acc"]]],
      ["Force et puissance", [["squat2", "main"], ["power", "acc"], ["vpull", "acc"], ["vpush", "acc"], ["glute", "acc"], ["core2", "core"], ["calf", "iso"]]],
    ],
  };
  DAYS.force = [
    ["Force A", [["squat", "main"], ["hpush", "main"], ["hpull", "main"], ["core", "core"], ["ham", "iso"]]],
    ["Force B", [["hinge", "main"], ["vpush", "main"], ["vpull", "main"], ["lunge", "acc"], ["core2", "core"]]],
    ["Force C", [["squat2", "main"], ["ipush", "acc"], ["hpull2", "acc"], ["glute", "acc"], ["rear", "iso"], ["core", "core"]]],
  ];
  DAYS.masse = DAYS.upper.slice(0, 2).concat([["Jambes", [["squat", "main"], ["hinge2", "acc"], ["lunge", "acc"], ["quad", "iso"], ["ham", "iso"], ["calf", "iso"], ["core", "core"]]]]);
  DAYS.endurance = DAYS.seche;
  DAYS.abdos = DAYS.general.map(([n, rows]) => [n, [...rows.filter((r) => r[1] !== "core").slice(0, 3), ["core", "core"], ["core2", "core"], ...rows.filter((r) => r[1] !== "core").slice(3)]]);
  DAYS.mobilite = DAYS.general;

  // Nombre de séances par semaine → séances à créer (on alterne si besoin)
  function daysFor(goal, per) {
    const base = DAYS[goal] || DAYS.general;
    if (goal === "masse" && per >= 4) return [DAYS.upper[0], DAYS.masse[2], DAYS.upper[1], ["Jambes B", DAYS.legs[1][1]]];
    return base.slice(0, Math.max(2, Math.min(per, base.length)));
  }

  const COLORS = ["red", "blue", "yellow", "green", "steel"];
  // Doses particulières pour les ateliers et le cardio
  const SPECIAL = { "Sled push": [4, "20 m"], "Farmer walk": [3, "40 m"], "Pince disques": [3, "30 s"], "Wall ball": [4, "15-20"], "Burpees": [4, "10-15"],
    "Rameur (fractionné)": [4, "250 m"], "Assault bike": [4, "30 s"], "Corde à sauter": [4, "45 s"], "Mountain climbers": [3, "30 s"], "Fentes marchées": [3, "20 pas"] };

  function build(req) {
    const f = read(req.text);
    let goal = goalOf(f);
    const level = f.beginner ? "deb" : req.level || "int";
    const gear = f.home && req.gear === "salle" ? "corps" : req.gear;
    const per = f.per || req.per;
    const weeks = f.weeks || HORIZON[req.horizon].weeks;
    const ctx = { level, gear };
    let days;
    if (goal === "rugby" && MG) {
      const t = MG.TEMPLATES.find((x) => x.id === (weeks <= 6 ? "rugby-saison" : "rugby-pre"));
      days = t.days().map((d) => ({ name: "Rugby : " + d.name.toLowerCase(), exercises: d.exercises.filter((x) => GEAR[gear].ok(byName(x.name) || { equip: "Poids du corps" })).map((x) => ({ name: x.name, sets: x.sets, reps: x.reps })) }));
      if (days.some((d) => d.exercises.length < 3)) goal = "force";
    }
    if (!days || goal !== "rugby") {
      const n = LEN[req.len] || 5;
      days = daysFor(goal, per).map(([name, rows]) => {
        const used = new Set(), ex = [];
        for (const [fam, role] of rows) {
          if (ex.length >= n) break;
          const e = pick(fam, ctx, used);
          if (!e) continue;
          const sp = SPECIAL[e.name];
          const timed = /\d\s*(s|sec|min)\b/.test(e.reps || "");
          let d = sp ? { sets: Math.max(2, sp[0] - (level === "deb" ? 1 : 0)), reps: sp[1] } : timed ? { sets: 3, reps: e.reps } : dose(goal, role, level);
          if (!sp && !timed && role === "core") d = { sets: d.sets, reps: "10-15" };
          ex.push({ name: e.name, sets: d.sets, reps: d.reps });
        }
        return { name, exercises: ex };
      });
    }
    return { goal, f, level, gear, per, weeks, days, rest: REST[goal] || (goal === "rugby" ? 150 : 90) };
  }

  /* ---------- Phases : court, moyen ou long terme ---------- */
  function phases(goal, weeks) {
    const hy = goal === "hyrox", fo = goal === "force", ma = goal === "masse" || goal === "legs" || goal === "upper" || goal === "glutes";
    const prog = fo ? "ajoutez 2,5 kg sur les grands mouvements quand toutes les séries sont réussies" : "ajoutez une répétition par série, puis un peu de charge quand vous atteignez le haut de la fourchette";
    if (weeks <= 5) return [
      { weeks: "Semaine 1", name: "Prise en main", goal: "Charges modérées : apprenez les gestes et notez vos charges de départ. Gardez 2 à 3 répétitions en réserve." },
      { weeks: "Semaines 2 et 3", name: "Progression", goal: "À chaque séance, " + prog + "." },
      { weeks: "Semaine " + weeks, name: hy ? "Simulation" : "Bilan", goal: hy ? "Enchaînez les ateliers comme en course, avec 1 km de course (ou 4 min de vélo) entre chacun, à allure de course." : "Refaites les mêmes séances en visant vos meilleures séries : comparez avec la semaine 1 dans l'onglet Progrès." },
    ];
    if (weeks <= 14) {
      const a = Math.round(weeks * 0.4), b = Math.round(weeks * 0.8);
      return [
        { weeks: `Semaines 1 à ${a}`, name: "Base", goal: (hy ? "Force et volume d'ateliers à allure confortable. " : ma ? "Volume modéré, technique propre. " : "Construire la base, charges modérées. ") + "À chaque séance, " + prog + "." },
        { weeks: `Semaines ${a + 1} à ${b}`, name: "Développement", goal: hy ? "Plus d'intensité : ateliers enchaînés avec peu de repos, course entre les ateliers. Une séance d'endurance un peu plus longue." : fo ? "Charges plus lourdes (fourchette basse), repos complet entre les séries." : "Une série de plus sur les premiers exercices ; continuez à monter les charges." },
        { weeks: weeks - 1 > b + 1 ? `Semaines ${b + 1} à ${weeks - 1}` : `Semaine ${b + 1}`, name: hy ? "Spécifique" : "Pic", goal: hy ? "Simulations partielles : 4 ateliers et 4 km à allure de course." : "Les séances les plus lourdes : visez vos records." },
        { weeks: `Semaine ${weeks}`, name: "Récupération et bilan", goal: hy ? "Volume divisé par deux, quelques accélérations, puis la course." : "Moitié moins de séries, puis refaites vos meilleures séries pour mesurer vos progrès." },
      ];
    }
    return [
      { weeks: "Semaines 1 à 8", name: "Fondations", goal: "Technique, régularité et volume modéré. Une semaine plus légère toutes les 4 semaines (moitié moins de séries)." },
      { weeks: "Semaines 9 à 16", name: "Développement", goal: (fo ? "Charges plus lourdes sur les grands mouvements. " : hy ? "Ateliers enchaînés et course entre les ateliers. " : "Une série de plus par exercice, charges en hausse. ") + "Changez 1 ou 2 exercices d'accessoire pour garder de la variété." },
      { weeks: `Semaines 17 à ${weeks - 2}`, name: hy ? "Spécifique" : "Intensification", goal: hy ? "Simulations partielles toutes les 2 semaines, travail à allure de course." : "Moins de répétitions, plus de charge : c'est là que les records tombent." },
      { weeks: `Semaines ${weeks - 1} et ${weeks}`, name: "Affûtage et bilan", goal: "Volume réduit, intensité gardée, puis bilan de vos progrès sur 6 mois." },
    ];
  }

  function reply(P2, req) {
    const g = GOALS[P2.goal], H = P2.weeks;
    const parts = [];
    const nm = g.name.charAt(0).toLowerCase() + g.name.slice(1);
    const rot = P2.days.length < P2.per ? ` en alternant ${P2.days.length} séances` : "";
    parts.push(`Objectif compris : ${nm}, sur ${H} semaines, ${P2.per} séances par semaine${rot}, ${GEAR[P2.gear].phrase}.`);
    const why = {
      hyrox: "Le programme alterne une séance de force (pour pousser le traîneau et porter sans faiblir), une séance d'ateliers Hyrox et une séance d'endurance spécifique. Ajoutez 2 sorties de course à pied par semaine si vous le pouvez : la course représente la moitié de l'épreuve.",
      legs: "Toutes les séances visent les jambes, avec des angles différents : quadriceps, puis ischios et fessiers, puis puissance et travail sur une jambe. Gardez 48 h entre deux séances lourdes.",
      glutes: "Deux séances orientées fessiers (hip thrust, fentes, soulevé de terre roumain) et une séance pour le haut du corps, pour rester équilibré.",
      upper: "Le programme sépare poussée et tirage, puis une séance complète du haut du corps. Un peu de gainage reste conseillé pour protéger le dos.",
      back: "Des exercices doux pour renforcer le tronc et le dos, sans charge lourde sur la colonne. En cas de douleur qui persiste, demandez l'avis d'un kiné ou d'un médecin.",
      force: "Peu de répétitions, des charges lourdes et des repos longs (3 min) sur les grands mouvements : c'est ce qui fait progresser la force.",
      masse: "Entre 6 et 12 répétitions, 10 à 20 séries par muscle et par semaine. Mangez assez (protéines à chaque repas) : sans cela, le muscle ne se construit pas.",
      seche: "Des circuits avec peu de repos et du cardio en fin de séance. La perte de poids se joue surtout dans l'assiette : votre journal de nutrition peut vous aider.",
      endurance: "Des séries longues avec peu de repos pour tenir l'effort, et du cardio en fin de séance.",
      abdos: "Du gainage à chaque séance, au milieu d'exercices pour tout le corps : des abdominaux solides se construisent avec le corps entier.",
      mobilite: "Un programme corps entier avec des amplitudes complètes. Ajoutez 10 minutes d'étirements doux après chaque séance.",
      rugby: "Le programme reprend la préparation rugby de Tempo : force, puissance et prévention des blessures. Votre espace Rugby organise la semaine autour du match.",
      general: "Trois séances corps entier qui travaillent tous les grands muscles : c'est la façon la plus efficace de se remettre en forme.",
    };
    parts.push(why[P2.goal] || why.general);
    if (P2.level === "deb") parts.push("Comme vous débutez, le programme évite les exercices les plus techniques et garde un volume modéré.");
    return parts.join(" ");
  }
  const TIPS = {
    hyrox: ["Notez vos temps sur les ateliers : c'est votre meilleur repère de progrès.", "Travaillez les transitions : on perd beaucoup de temps entre la course et les ateliers."],
    force: ["Échauffez-vous avec 2 ou 3 séries de montée avant la première série lourde.", "Si une charge ne monte plus pendant 2 séances, baissez de 10 % et remontez."],
    default: ["Gardez une à deux répétitions en réserve : la technique avant la charge.", "Dormez au moins 7 heures : c'est pendant la récupération que l'on progresse."],
  };

  function localPlan(req) {
    const B = build(req);
    return {
      source: "local",
      title: GOALS[B.goal].name,
      goal: B.goal,
      px: GOALS[B.goal].px,
      reply: reply(B, req),
      weeks: B.weeks, per: B.per, rest: B.rest,
      phases: phases(B.goal, B.weeks),
      days: B.days,
      tips: (TIPS[B.goal] || []).concat(TIPS.default).slice(0, 3),
    };
  }

  /* ---------- L'IA de Tempo (avec un compte) ---------- */
  async function aiPlan(req) {
    if (!TS || !TS.account || !TS.account.current()) return null;
    const token = await TS.account.token();
    const allowed = LIB.list.filter((e) => GEAR[req.gear].ok(e)).map((e) => e.name);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000);
    try {
      const r = await fetch("/api/programme", {
        method: "POST", signal: ctrl.signal,
        headers: { "content-type": "application/json", authorization: "Bearer " + token },
        body: JSON.stringify({ text: req.text, horizon: req.horizon, weeks: HORIZON[req.horizon].weeks, per: req.per, len: req.len, gear: GEAR[req.gear].label, level: req.level, exercises: allowed }),
      });
      if (!r.ok) return null;
      return fromAi(await r.json(), req);
    } catch (_) { return null; } finally { clearTimeout(timer); }
  }
  /** Réponse de /api/programme → programme Tempo (exercices inconnus retirés ; null si inutilisable). */
  function fromAi(d, req) {
    {
      const days = (d.seances || []).map((s) => ({ name: String(s.nom || "Séance").slice(0, 40), exercises: (s.exercices || []).map((x) => { const e = byName(x.nom); return e ? { name: e.name, sets: Math.max(1, Math.min(8, Math.round(+x.series || 3))), reps: String(x.reps || "8-12").slice(0, 20) } : null; }).filter(Boolean) })).filter((s) => s.exercises.length >= 2);
      if (days.length < 1) return null;
      const g = goalOf(read(req.text));
      return {
        source: "ia", title: String(d.titre || GOALS[g].name).slice(0, 60), goal: g, px: GOALS[g].px,
        reply: String(d.reponse || "").slice(0, 900), weeks: Math.max(1, Math.min(52, Math.round(+d.duree_semaines || HORIZON[req.horizon].weeks))),
        per: Math.max(1, Math.min(7, Math.round(+d.seances_par_semaine || req.per))), rest: Math.max(30, Math.min(300, Math.round(+d.repos_s || 90))),
        phases: (d.phases || []).slice(0, 6).map((p) => ({ weeks: String(p.semaines || "").slice(0, 30), name: String(p.nom || "").slice(0, 40), goal: String(p.objectif || "").slice(0, 300) })),
        days: days.slice(0, 6), tips: (d.conseils || []).slice(0, 4).map((x) => String(x).slice(0, 200)),
      };
    }
  }

  /* ---------- Interface (dans la fenêtre du carnet) ---------- */
  let CTX = null, REQ = null, PLAN = null;
  const EXAMPLES = ["Préparer un Hyrox", "Uniquement les jambes", "Prendre du muscle en haut du corps", "Devenir plus fort au squat et au développé", "Perdre du poids", "Abdos et gainage", "À la maison sans matériel", "Préparer la saison de rugby"];
  const seg = (name, cur, opts) => `<div class="seg3" role="group" data-cp-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-cp="seg" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${esc(l)}</button>`).join("")}</div>`;
  const px = (move, size) => `<span class="rg-px ${size || "m"} cp-px" data-move="${esc(move)}" aria-hidden="true"></span>`;

  function form() {
    const R = REQ;
    CTX.sheet(`<div class="cp-head">${px("clean")}<div><div class="h2">Programme sur mesure</div><div class="muted small">Dites ce que vous voulez travailler : Tempo vous répond et prépare les séances.</div></div></div>
      <label class="f" for="cp-text">Votre objectif<textarea id="cp-text" rows="3" maxlength="500" placeholder="Ex. préparer un Hyrox dans 3 mois, uniquement les jambes, prendre du muscle au haut du corps…">${esc(R.text)}</textarea></label>
      <div class="cp-ex" role="group" aria-label="Exemples">${EXAMPLES.map((x) => `<button type="button" class="cp-chip" data-cp="ex">${esc(x)}</button>`).join("")}</div>
      <div class="cp-f"><span>Durée</span>${seg("horizon", R.horizon, Object.entries(HORIZON).map(([k, h]) => [k, h.label]))}<small class="muted">${esc(HORIZON[R.horizon].sub)}</small></div>
      <div class="cp-f"><span>Séances par semaine</span>${seg("per", R.per, [[2, "2"], [3, "3"], [4, "4"], [5, "5"]])}</div>
      <div class="cp-f"><span>Durée d'une séance</span>${seg("len", R.len, [[45, "45 min"], [60, "1 h"], [75, "1 h 15"]])}</div>
      <div class="cp-f"><span>Matériel</span>${seg("gear", R.gear, Object.entries(GEAR).map(([k, g]) => [k, g.label]))}</div>
      <div class="cp-f"><span>Niveau</span>${seg("level", R.level, MG ? Object.entries(MG.LEVELS).map(([k, l]) => [k, l.short]) : [["deb", "Débutant"], ["int", "Intermédiaire"], ["conf", "Confirmé"]])}</div>
      <div class="row"><button type="button" class="btn" data-cp="close">Annuler</button><button type="button" class="btn primary" data-cp="go">Créer mon programme</button></div>`, "cp-panel");
  }
  function loading() {
    CTX.sheet(`<div class="cp-load">${px(GOALS[goalOf(read(REQ.text))].px, "l")}<div class="h2">Le coach prépare votre programme…</div><div class="muted small">Quelques secondes.</div></div>`, "cp-panel");
  }
  function exRow(x) {
    return `<li><b>${esc(x.name)}</b><span>${x.sets} × ${esc(x.reps)}</span></li>`;
  }
  function result(P2, readOnly) {
    const src = P2.source === "ia" ? "Réponse de l'IA de Tempo" : "Réponse du générateur de Tempo";
    CTX.sheet(`<div class="cp-head">${px(P2.px || "squat")}<div><div class="h2">${esc(P2.title)}</div><div class="muted small">${P2.weeks} semaines · ${P2.per} séances par semaine · ${P2.days.length} séances différentes</div></div></div>
      <div class="cp-reply"><span class="cp-src">${src}</span><p>${esc(P2.reply)}</p></div>
      ${P2.phases.length ? `<div class="cp-sec"><div class="cp-t">Le plan</div><ol class="cp-phases">${P2.phases.map((p, i) => `<li${readOnly && i === curPhase(P2) ? ' class="cur"' : ""}><span class="cp-w">${esc(p.weeks)}</span><b>${esc(p.name)}</b><span class="muted small">${esc(p.goal)}</span></li>`).join("")}</ol></div>` : ""}
      <div class="cp-sec"><div class="cp-t">Les séances</div>${P2.days.map((d, i) => `<div class="cp-day" style="--day:var(--${COLORS[i % COLORS.length]})"><b>${esc(d.name)}</b><ul>${d.exercises.map(exRow).join("")}</ul></div>`).join("")}</div>
      ${P2.tips.length ? `<div class="cp-sec"><div class="cp-t">Conseils</div><ul class="cp-tips">${P2.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
      ${readOnly ? `<div class="row"><button type="button" class="btn" data-cp="new">Nouveau programme</button><button type="button" class="btn primary" data-cp="close">Fermer</button></div>`
        : `<p class="muted small" style="margin:0">« Utiliser ce programme » remplace vos séances actuelles. Votre historique, vos records et vos mesures sont conservés.</p>
      <div class="row"><button type="button" class="btn" data-cp="edit">Modifier ma demande</button><button type="button" class="btn primary" data-cp="use">Utiliser ce programme</button></div>`}`, "cp-panel");
  }
  function curPhase(P2) {
    const w = weekNow(P2);
    let idx = 0;
    P2.phases.forEach((p, i) => { const m = String(p.weeks).match(/(\d+)/); if (m && +m[1] <= w) idx = i; });
    return idx;
  }
  const weekNow = (P2) => (P2.start ? Math.max(1, Math.min(P2.weeks, Math.floor((Date.now() - new Date(P2.start + "T12:00")) / (7 * 864e5)) + 1)) : 1);

  async function go() {
    const t = document.getElementById("cp-text");
    REQ.text = (t ? t.value : REQ.text).trim();
    if (!REQ.text) { CTX.toast("Écrivez ce que vous voulez travailler, ou touchez un exemple"); if (t) t.focus(); return; }
    loading();
    const t0 = Date.now();
    let P2 = await aiPlan(REQ);
    if (!P2) P2 = localPlan(REQ);
    // un court instant de chargement, même hors ligne, pour voir que la demande a été lue
    const wait = 700 - (Date.now() - t0);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    PLAN = P2;
    result(P2, false);
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cp]");
    if (!b || !CTX) return;
    const a = b.dataset.cp;
    if (a === "close") CTX.close();
    else if (a === "ex") { const t = document.getElementById("cp-text"); if (t) { t.value = b.textContent; REQ.text = t.value; t.focus(); } }
    else if (a === "seg") {
      const g = b.closest("[data-cp-seg]"), k = g.dataset.cpSeg, t = document.getElementById("cp-text");
      if (t) REQ.text = t.value;
      REQ[k] = /^\d+$/.test(b.dataset.v) ? +b.dataset.v : b.dataset.v;
      form();
    }
    else if (a === "go") go();
    else if (a === "edit") form();
    else if (a === "new") { REQ.text = ""; form(); }
    else if (a === "use" && PLAN) {
      const P2 = Object.assign({}, PLAN, { start: dk(new Date()), req: REQ.text });
      CTX.apply(P2);
      CTX.close();
    }
  });
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "cp-text" && REQ) REQ.text = e.target.value; });

  window.TempoCoach = {
    /** ctx : { level, sheet(html, cls), close(), toast(msg), apply(plan) } */
    open(ctx) {
      CTX = ctx;
      REQ = REQ || { text: "", horizon: "moyen", per: 3, len: 60, gear: "salle", level: ctx.level || "int" };
      if (ctx.level && !REQ.touched) REQ.level = ctx.level;
      form();
    },
    show(ctx, plan) { CTX = ctx; REQ = REQ || { text: plan.req || "", horizon: "moyen", per: plan.per || 3, len: 60, gear: "salle", level: ctx.level || "int" }; result(plan, true); },
    weekNow, curPhase,
    /** Séances au format du carnet ({ id, name, color, exercises: [{ id, name, muscle, sets, reps }] }). */
    toDays(plan) {
      const stamp = Date.now().toString(36);
      return plan.days.map((d, i) => ({
        id: "cp-" + stamp + "-" + i, name: d.name, color: COLORS[i % COLORS.length],
        exercises: d.exercises.map((x) => { const e = byName(x.name); return { id: e ? e.id : x.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: e ? e.name : x.name, muscle: e ? e.muscle : "", sets: x.sets, reps: x.reps }; }),
      }));
    },
    phaseNow(plan) { return plan.phases[curPhase(plan)] || null; },
    // pour les tests
    _local: localPlan, _read: read, _goal: goalOf, _fromAi: fromAi,
  };
})();
