/* Tempo : contenus de l'espace rugby (séances de conditioning, routines de prévention, exercices techniques, périodes).
   Repères pour un joueur amateur adulte. Tout se fait sans douleur : en cas de blessure, voir un professionnel de santé. */
(function () {
  "use strict";

  /* ---------- Outils pour écrire les séances minutées ---------- */
  // Une étape : { t: titre, sub: précision, sec: durée (0 = l'utilisateur passe à la suite), k: "work" | "rest" | "prep" | "ex" }
  const W = (sec, t, sub) => ({ t, sub: sub || "", sec, k: "work" });
  const R = (sec, t, sub) => ({ t: t || "Récupération", sub: sub || "", sec, k: "rest" });
  const P = (sec, sub) => ({ t: "Préparez-vous", sub: sub || "", sec, k: "prep" });
  function reps(n, work, rest, t, sub, restT) {
    const out = [];
    for (let i = 1; i <= n; i++) {
      out.push(W(work, t, (sub ? sub + " · " : "") + i + " / " + n));
      if (i < n && rest) out.push(R(rest, restT));
    }
    return out;
  }
  function blocks(nb, between, make) {
    let out = [];
    for (let b = 1; b <= nb; b++) {
      out = out.concat(make(b));
      if (b < nb) out.push(R(between, "Récupération entre blocs", "Bloc " + b + " terminé, marchez et buvez"));
    }
    return out;
  }
  const warm = (min) => [W(min * 60, "Échauffement", "Footing léger, montées de genoux, talons-fesses, pas chassés, 3 accélérations progressives")];

  /* ---------- Conditioning : séances sur le terrain ---------- */
  // per : périodes conseillées (pre, saison, treve, inter) ; g : avants (fwd), arrières (back) ou tous ; rpe : effort ressenti attendu
  const COND = [
    {
      id: "c1515", px: "sprint", name: "Intermittent 15-15", min: 30, rpe: 8, per: ["pre", "treve"], g: "all",
      goal: "Puissance aérobie : répéter des efforts intenses avec peu de récupération, comme dans un match.",
      setup: "Terrain plat, deux plots écartés de la distance à courir en 15 s (repère : 55 à 70 m selon votre niveau).",
      tips: ["Courez à une allure que vous pouvez tenir sur tous les fractions : le dernier doit être aussi rapide que le premier.", "Récupération passive (debout, en marchant) pendant les 15 s.", "Si vous ne tenez pas la distance sur 3 fractions de suite, raccourcissez de 5 m."],
      steps: () => warm(10).concat([P(15)], blocks(2, 180, (b) => reps(16, 15, 15, "Courez", "Bloc " + b))),
    },
    {
      id: "crsa", px: "sprint", name: "Sprints répétés (RSA)", min: 35, rpe: 9, per: ["pre", "saison", "treve"], g: "all",
      goal: "Enchaîner des sprints courts avec une récupération incomplète : la qualité clé pour rester rapide en fin de match.",
      setup: "Deux plots à 30 m. Départ arrêté. Après chaque sprint, revenez en marchant au plot de départ.",
      tips: ["Sprintez à fond à chaque fois : c'est la vitesse qui compte, pas la fatigue.", "Si votre temps chute beaucoup, allongez la récupération entre séries.", "Hors période de match : J-4 au plus tard."],
      steps: () => warm(12).concat([P(15)], blocks(3, 240, (b) => reps(6, 5, 20, "Sprint 30 m", "Série " + b, "Retour en marchant"))),
    },
    {
      id: "c3030", px: "jog", name: "Endurance 30-30", min: 35, rpe: 7, per: ["pre", "inter", "treve"], g: "all",
      goal: "Construire la base d'endurance avant la saison, sans les risques d'un long footing pour les gros gabarits.",
      setup: "Terrain ou piste. 30 s vite (environ 90 % de votre vitesse maximale aérobie), 30 s en trottinant.",
      tips: ["Le trot doit rester un vrai trot : ne vous arrêtez pas.", "Avants lourds : commencez par 2 × 8 min, puis montez à 2 × 10 min."],
      steps: () => warm(10).concat([P(15)], blocks(2, 180, (b) => reps(10, 30, 30, "Courez vite", "Bloc " + b, "Trottinez"))),
    },
    {
      id: "cjeu", px: "dive", name: "Blocs de jeu (simulation de match)", min: 30, rpe: 9, per: ["pre", "saison"], g: "fwd",
      goal: "Reproduire une séquence de jeu : sprints courts, plongeons au sol et relevés, plaquages simulés, sans pause.",
      setup: "Une zone de 20 m. Pendant chaque bloc : sprint 10 m, plongeon au sol, relevé, sprint retour 10 m, 3 pas chassés, et on recommence.",
      tips: ["Relevez-vous le plus vite possible : c'est l'action la plus répétée par un avant en match.", "Gardez de la qualité : si vous ne pouvez plus vous relever vite, la séance est finie."],
      steps: () => warm(12).concat([P(15)], reps(6, 75, 60, "Bloc de jeu", "Sprints, plongeon, relevé, sans pause", "Récupération active")),
    },
    {
      id: "cvit", px: "sprint", name: "Vitesse maximale", min: 30, rpe: 6, per: ["pre", "saison", "treve"], g: "back",
      goal: "Devenir plus rapide : peu de sprints, à fond, avec une récupération complète.",
      setup: "Zone d'élan de 20 m puis 20 m chronométrés à vitesse maximale (40 m au total).",
      tips: ["Il faut être frais : pas le lendemain d'un match ni d'une grosse séance de jambes.", "Récupération complète : si vous êtes encore essoufflé, attendez.", "Possible à J-2 ou J-3, en petite quantité (4 sprints)."],
      steps: () => warm(15).concat([P(15)], reps(6, 8, 120, "Sprint 40 m", "Élan 20 m, puis à fond 20 m", "Récupération complète")),
    },
    {
      id: "cappuis", px: "cut", name: "Appuis et changements de direction", min: 25, rpe: 7, per: ["pre", "saison", "treve"], g: "back",
      goal: "Crochets, freinages et réaccélérations : ce qui fait la différence en un contre un.",
      setup: "Test « 5-0-5 » : sprint 10 m, demi-tour sur une ligne, 5 m retour. Alternez le pied d'appui du demi-tour à chaque passage.",
      tips: ["Abaissez votre centre de gravité avant d'appuyer.", "Pied extérieur bien planté, regard vers la nouvelle direction."],
      steps: () => warm(12).concat([P(15)], blocks(2, 180, (b) => reps(5, 6, 45, "5-0-5", "Série " + b + ", appui " + (b === 1 ? "droit" : "gauche")))),
    },
    {
      id: "ctempo", px: "jog", name: "Tempo runs (récupération active)", min: 25, rpe: 4, per: ["saison", "treve", "inter"], g: "all",
      goal: "Entretenir l'endurance sans fatigue : idéal à J+2 ou en semaine légère.",
      setup: "Longueur de terrain (environ 100 m) à allure facile mais déliée, retour en marchant.",
      tips: ["Vous devez pouvoir parler pendant la course.", "Bon moment pour faire la routine de prévention ischios juste après."],
      steps: () => warm(5).concat([P(10)], reps(12, 20, 40, "100 m souple", "", "Retour en marchant")),
    },
  ];

  /* ---------- Prévention : routines courtes ---------- */
  // Exercices : n (nom), dose, sec (durée minutée, sinon 0 = passer à la suite), cue (conseil), ex (exercice du carnet, pour la fiche illustrée)
  const PREV = [
    {
      id: "pisch", name: "Ischios", min: 12, zone: "Arrière de la cuisse", why: "La blessure musculaire la plus fréquente au rugby, surtout chez les arrières lors des sprints.",
      ex: [
        { px: "nordic", mu: "Ischios", mu2: "", n: "Nordic curl", dose: "3 séries de 5", sec: 0, ex: "Nordic curl", cue: "Descendez le plus lentement possible, dos et hanches alignés. Freinez avec les mains en bas." },
        { px: "bridge1", mu: "Fessiers", mu2: "Ischios", n: "Pont fessier une jambe", dose: "3 × 10 par jambe", sec: 0, ex: "Pont fessier une jambe", cue: "Talon au sol, poussez avec la fesse, bassin bien droit." },
        { px: "sldl", mu: "Ischios", mu2: "Fessiers", n: "Soulevé de terre une jambe", dose: "3 × 8 par jambe", sec: 0, ex: "Soulevé de terre une jambe", cue: "Dos plat, hanche en arrière, genou d'appui légèrement fléchi." },
        { px: "slider", mu: "Ischios", mu2: "Fessiers", n: "Glissade ischios (serviette au sol)", dose: "2 × 10", sec: 0, cue: "En pont, talons sur une serviette, ramenez puis éloignez les pieds en gardant les fesses hautes." },
      ],
    },
    {
      id: "padd", name: "Adducteurs et aine", min: 10, zone: "Intérieur de la cuisse", why: "Les pubalgies et les lésions d'adducteurs touchent beaucoup les joueurs qui changent souvent de direction.",
      ex: [
        { px: "copenhague", mu: "Adducteurs", mu2: "", n: "Copenhague (gauche)", dose: "20 s", sec: 20, ex: "Copenhague", cue: "Genou du dessus sur le banc pour débuter, puis le pied pour progresser. Corps bien aligné." },
        { px: "copenhague", mu: "Adducteurs", mu2: "", n: "Copenhague (droite)", dose: "20 s", sec: 20, ex: "Copenhague", cue: "Même chose de l'autre côté." },
        { px: "rest", n: "Repos", dose: "30 s", sec: 30, rest: 1 },
        { px: "copenhague", mu: "Adducteurs", mu2: "", n: "Copenhague (gauche)", dose: "20 s", sec: 20, ex: "Copenhague", cue: "" },
        { px: "copenhague", mu: "Adducteurs", mu2: "", n: "Copenhague (droite)", dose: "20 s", sec: 20, ex: "Copenhague", cue: "" },
        { px: "squeeze", mu: "Adducteurs", mu2: "", n: "Serrer un ballon entre les genoux", dose: "5 × 10 s", sec: 0, cue: "Allongé, genoux fléchis, serrez fort 10 s, relâchez 10 s." },
        { px: "sidelunge", mu: "Adducteurs", mu2: "Fessiers, Quadriceps", n: "Fente latérale", dose: "2 × 8 par côté", sec: 0, ex: "Fente latérale", cue: "Descendez sur une jambe, l'autre tendue, dos droit." },
      ],
    },
    {
      id: "pepa", name: "Épaules", min: 12, zone: "Épaules et omoplates", why: "Les plaquages et les chutes sollicitent beaucoup l'épaule : une coiffe solide la protège.",
      ex: [
        { px: "extrot", mu: "Épaules", mu2: "", n: "Rotation externe à l'élastique", dose: "3 × 15 par bras", sec: 0, ex: "Rotation externe poulie", cue: "Coude collé au corps, serviette roulée sous le bras, mouvement lent." },
        { px: "ytw", mu: "Épaules", mu2: "Dos", n: "Y-T-W allongé sur le ventre", dose: "2 × 8 de chaque lettre", sec: 0, ex: "Y-raise incliné", cue: "Pouces vers le haut, serrez les omoplates, sans charge au début." },
        { px: "scap", mu: "Épaules", mu2: "Pecs", n: "Pompes scapulaires", dose: "2 × 12", sec: 0, cue: "Bras tendus en planche, rapprochez puis écartez les omoplates sans plier les coudes." },
        { px: "shtap", mu: "Abdos", mu2: "Épaules", n: "Planche avec touchers d'épaule", dose: "3 × 30 s", sec: 30, cue: "Bassin immobile, pieds écartés pour être plus stable." },
        { px: "rest", n: "Repos", dose: "20 s", sec: 20, rest: 1 },
        { px: "shtap", mu: "Abdos", mu2: "Épaules", n: "Planche avec touchers d'épaule", dose: "30 s", sec: 30, cue: "" },
        { px: "rest", n: "Repos", dose: "20 s", sec: 20, rest: 1 },
        { px: "shtap", mu: "Abdos", mu2: "Épaules", n: "Planche avec touchers d'épaule", dose: "30 s", sec: 30, cue: "" },
      ],
    },
    {
      id: "pnuq", name: "Nuque", min: 8, zone: "Cou", g: "fwd", why: "Mêlée, rucks, plaquages : un cou fort encaisse mieux les chocs. Indispensable pour les avants.",
      warn: "Toujours progressif et sans douleur. Si vous avez déjà eu un problème de cervicales, demandez d'abord l'avis d'un kiné.",
      ex: [
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie avant", dose: "3 × 10 s", sec: 10, cue: "Main sur le front, poussez la tête contre la main sans bouger. Force moyenne (50 %)." },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie arrière", dose: "10 s", sec: 10, cue: "Mains derrière la tête, même principe." },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie côté gauche", dose: "10 s", sec: 10, cue: "Main sur la tempe gauche." },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie côté droit", dose: "10 s", sec: 10, cue: "Main sur la tempe droite." },
        { px: "rest", n: "Repos", dose: "30 s", sec: 30, rest: 1 },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie avant", dose: "10 s", sec: 10, cue: "" },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie arrière", dose: "10 s", sec: 10, cue: "" },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie côté gauche", dose: "10 s", sec: 10, cue: "" },
        { px: "neck", mu: "Trapèzes", mu2: "", n: "Isométrie côté droit", dose: "10 s", sec: 10, cue: "" },
        { px: "shrug", mu: "Trapèzes", mu2: "", n: "Haussements d'épaules", dose: "3 × 12", sec: 0, ex: "Shrugs haltères", cue: "Montez les épaules vers les oreilles, tenez 1 s en haut." },
      ],
    },
    {
      id: "pchev", name: "Chevilles et genoux", min: 10, zone: "Chevilles, genoux", why: "Entorses et ligaments du genou : l'équilibre et la réception des sauts réduisent nettement le risque.",
      ex: [
        { px: "balance", mu: "Mollets", mu2: "Quadriceps", n: "Équilibre sur une jambe (gauche)", dose: "30 s", sec: 30, cue: "Genou légèrement fléchi. Trop facile ? Fermez les yeux ou tenez-vous sur un coussin." },
        { px: "balance", mu: "Mollets", mu2: "Quadriceps", n: "Équilibre sur une jambe (droite)", dose: "30 s", sec: 30, cue: "" },
        { px: "jumpsquat", mu: "Quadriceps", mu2: "Fessiers, Mollets", n: "Réceptions de saut amorties", dose: "3 × 5", sec: 0, ex: "Squat sauté", cue: "Atterrissez en silence, genoux dans l'axe des pieds, jamais vers l'intérieur." },
        { px: "calf", mu: "Mollets", mu2: "", n: "Mollets excentriques sur une marche", dose: "3 × 12", sec: 0, ex: "Mollets une jambe", cue: "Montez sur deux pieds, redescendez lentement sur un seul." },
        { px: "tibial", mu: "Tibias", mu2: "", n: "Tibial raise", dose: "2 × 15", sec: 0, ex: "Tibial raise", cue: "Dos au mur, talons en avant, relevez la pointe des pieds." },
      ],
    },
    {
      id: "ptronc", name: "Gainage rugby", min: 10, zone: "Tronc", why: "Un tronc solide transmet la force au contact et protège le bas du dos.",
      ex: [
        { px: "plank", mu: "Abdos", mu2: "Épaules", n: "Planche", dose: "40 s", sec: 40, ex: "Gainage", cue: "Corps aligné, serrez les fesses et le ventre." },
        { px: "sideplank", mu: "Abdos", mu2: "Fessiers", n: "Planche latérale (gauche)", dose: "30 s", sec: 30, ex: "Gainage latéral", cue: "" },
        { px: "sideplank", mu: "Abdos", mu2: "Fessiers", n: "Planche latérale (droite)", dose: "30 s", sec: 30, ex: "Gainage latéral", cue: "" },
        { px: "rest", n: "Repos", dose: "20 s", sec: 20, rest: 1 },
        { px: "deadbug", mu: "Abdos", mu2: "", n: "Dead bug", dose: "40 s", sec: 40, ex: "Dead bug", cue: "Bas du dos collé au sol, mouvement lent." },
        { px: "birddog", mu: "Lombaires", mu2: "Fessiers, Épaules", n: "Bird dog", dose: "40 s", sec: 40, ex: "Bird dog", cue: "Bras et jambe opposés, sans bouger le bassin." },
        { px: "rest", n: "Repos", dose: "20 s", sec: 20, rest: 1 },
        { px: "pallof", mu: "Abdos", mu2: "", n: "Pallof press (élastique)", dose: "2 × 10 par côté", sec: 0, ex: "Pallof press", cue: "Résistez à la rotation : rien ne doit tourner." },
      ],
    },
    {
      id: "pact", name: "Activation avant match", min: 12, zone: "Tout le corps", when: "match", why: "À faire avant l'échauffement collectif, ou seul avant un entraînement.",
      ex: [
        { px: "jog", mu: "", mu2: "", n: "Footing léger", dose: "3 min", sec: 180, cue: "Très facile, pour monter la température." },
        { px: "lunge", mu: "Quadriceps", mu2: "Fessiers", n: "Fentes marchées avec rotation", dose: "45 s", sec: 45, ex: "Fentes marchées", cue: "Tournez le buste du côté de la jambe avant." },
        { px: "hipopen", mu: "Fessiers", mu2: "Adducteurs", n: "Ouvertures de hanches", dose: "45 s", sec: 45, cue: "En marchant, genou levé puis ouvert vers l'extérieur." },
        { px: "squatbw", mu: "Quadriceps", mu2: "Fessiers", n: "Squats au poids du corps", dose: "10", sec: 0, ex: "Squat gobelet", cue: "" },
        { px: "highknees", mu: "Quadriceps", mu2: "Mollets", n: "Montées de genoux, talons-fesses", dose: "1 min", sec: 60, cue: "" },
        { px: "sprint", mu: "", mu2: "", n: "Accélérations progressives", dose: "4 × 30 m", sec: 0, cue: "De 60 à 90 % de votre vitesse." },
        { px: "pogo", mu: "Mollets", mu2: "", n: "Sauts sur place", dose: "2 × 5", sec: 0, ex: "Squat sauté", cue: "Réactifs, peu de temps au sol." },
      ],
    },
    {
      id: "precup", name: "Récupération (lendemain de match)", min: 25, zone: "Tout le corps", when: "j1", why: "Bouger doucement aide à récupérer plus vite qu'un repos complet.",
      ex: [
        { px: "bike", mu: "", mu2: "", n: "Vélo, natation ou marche", dose: "15 min", sec: 900, cue: "Très facile : vous devez pouvoir chanter." },
        { px: "hipflex", mu: "Quadriceps", mu2: "", n: "Étirement des fléchisseurs de hanche", dose: "40 s par côté", sec: 80, cue: "En fente, genou arrière au sol, poussez le bassin en avant." },
        { px: "hamstr", mu: "Ischios", mu2: "", n: "Étirement des ischios", dose: "40 s par côté", sec: 80, cue: "Doux, sans forcer." },
        { px: "calfstr", mu: "Mollets", mu2: "", n: "Étirement des mollets", dose: "40 s par côté", sec: 80, cue: "" },
        { px: "child", mu: "Lombaires", mu2: "Dos", n: "Dos : posture de l'enfant", dose: "1 min", sec: 60, cue: "Respirez lentement par le ventre." },
        { px: "breathe", mu: "", mu2: "", n: "Respiration lente", dose: "2 min", sec: 120, cue: "Inspirez 4 s, expirez 6 s." },
      ],
    },
  ];

  /* ---------- Technique : exercices ---------- */
  // th : thème ; who : solo, duo, groupe ; g : avants, arrières ou tous
  const THEMES = [["passe", "Passes"], ["feinte", "Feintes et évitements"], ["plaquage", "Plaquage"], ["ruck", "Ruck et grattage"], ["melee", "Mêlée"], ["touche", "Touche"], ["pied", "Jeu au pied"]];
  const WHO = [["solo", "Seul"], ["duo", "À deux"], ["groupe", "En groupe"]];
  const TECH = [
    // Passes
    { id: "t-mur", px: "passwall", th: "passe", who: "solo", g: "all", name: "Passe vissée contre un mur", min: 10,
      goal: "Une passe vissée longue et précise des deux côtés.", setup: "Un mur et un ballon, à 4 ou 5 m. Visez une cible à hauteur de poitrine.",
      dose: "3 × 20 passes de chaque main, en reculant d'un pas toutes les 10 passes.",
      keys: ["Mains en W, ballon tenu devant vous, pas contre le ventre.", "La main arrière pousse et fait tourner le ballon, la main avant le guide.", "Finissez les bras tendus, doigts vers la cible.", "Les hanches restent face au jeu, seuls les bras et les épaules tournent."],
      errors: ["Lancer le ballon en arc au lieu de le pousser tendu.", "Regarder le ballon au lieu de la cible."] },
    { id: "t-course", px: "passrun", th: "passe", who: "duo", g: "all", name: "Passes en course à deux", min: 12,
      goal: "Passer vite sans ralentir et sans dériver.", setup: "Deux joueurs à 5 m l'un de l'autre, sur 40 m.",
      dose: "10 allers-retours, en changeant de côté à chaque fois.",
      keys: ["Courez droit, la course ne dérive pas vers le receveur.", "Le receveur montre ses mains en cible, côté ballon.", "Passez devant le receveur, dans sa course, pas sur lui.", "Attrapez et passez en deux pas maximum."],
      errors: ["Ralentir pour faire la passe.", "Passer en arrière de la course du receveur."] },
    { id: "t-pop", px: "pop", th: "passe", who: "groupe", g: "all", name: "Passe courte (pop) et passe sautée", min: 15,
      goal: "Choisir et réussir la bonne passe selon la défense.", setup: "Trois ou quatre joueurs en ligne, 5 m d'écart. Un plot pour chaque défenseur imaginaire.",
      dose: "8 passages avec passe courte, 8 avec passe sautée, puis 8 au choix à l'appel du dernier joueur.",
      keys: ["Passe courte : ballon lâché dans la course du soutien, à hauteur de poitrine, presque sans élan.", "Passe sautée : on vise le joueur extérieur, le joueur sauté reste dans sa course pour fixer.", "Le soutien arrive lancé, à un ou deux mètres du porteur."],
      errors: ["Passe courte flottante qui arrive trop tôt.", "Joueur sauté qui s'arrête et ne fixe plus personne."] },
    // Feintes
    { id: "t-dummy", px: "dummy", th: "feinte", who: "duo", g: "all", name: "Feinte de passe", min: 10,
      goal: "Faire croire à une passe pour percer l'intervalle.", setup: "Porteur, receveur à 5 m, un plot ou un défenseur entre les deux.",
      dose: "4 séries de 6 feintes, de chaque côté.",
      keys: ["Regard et épaules vers le receveur, bras qui amorcent vraiment la passe.", "Gardez le ballon à deux mains pendant le geste.", "Accélérez juste après la feinte, dans l'intervalle.", "Le receveur doit appeler le ballon pour que la feinte soit crédible."],
      errors: ["Feinte trop rapide que personne ne voit.", "Ralentir après la feinte."] },
    { id: "t-crochet", px: "sidestep", th: "feinte", who: "solo", g: "back", name: "Crochet (changement d'appui)", min: 10,
      goal: "Éliminer un défenseur en un contre un.", setup: "Une ligne de 4 plots espacés de 5 m en zigzag.",
      dose: "8 passages, en changeant de pied de départ.",
      keys: ["Arrivez vite, raccourcissez vos foulées juste avant l'appui.", "Plantez le pied extérieur, genou fléchi, centre de gravité bas.", "Poussez fort et réaccélérez dans la nouvelle direction.", "Ballon tenu du côté opposé au défenseur."],
      errors: ["Appui trop loin du corps : on glisse.", "Rester droit et lent à la sortie."] },
    { id: "t-cadrage", px: "handoff", th: "feinte", who: "duo", g: "back", name: "Cadrage-débordement", min: 12,
      goal: "Fixer le défenseur vers l'intérieur puis le déborder à l'extérieur.", setup: "Un attaquant et un défenseur dans un couloir de 10 m de large.",
      dose: "10 duels, en alternant attaquant et défenseur.",
      keys: ["Attaquez l'épaule intérieure du défenseur pour le fixer.", "Quand il se décale vers vous, accélérez vers l'extérieur.", "Le raffût (main tendue) protège la fin du débordement."],
      errors: ["Partir trop tôt vers l'extérieur : le défenseur glisse avec vous."] },
    // Plaquage
    { id: "t-plaq", px: "tackle", th: "plaquage", who: "duo", g: "all", name: "Plaquage progressif en sécurité", min: 15,
      goal: "Plaquer efficacement en protégeant sa tête.", setup: "Sur herbe ou tapis. Progression : à genoux, puis accroupi, puis en marchant, puis en trottinant.",
      dose: "5 plaquages de chaque épaule à chaque étape. Passez à l'étape suivante seulement si la technique est propre.",
      keys: ["Tête du côté, derrière le porteur : « joue contre la fesse ». Jamais la tête devant.", "Les yeux restent ouverts, menton levé, dos plat.", "Contact avec l'épaule, bras qui serrent fort autour des cuisses.", "Pieds qui continuent de pousser après le contact."],
      errors: ["Tête baissée ou placée devant le porteur : dangereux.", "Plaquer seulement avec les bras."],
      warn: "Toujours encadré et progressif. Arrêtez au moindre choc à la tête." },
    { id: "t-releve", px: "dive", th: "plaquage", who: "solo", g: "all", name: "Chute et relevé rapide", min: 8,
      goal: "Se relever vite après un plaquage pour revenir en défense.", setup: "Une zone de 10 m sur herbe.",
      dose: "4 séries de 5 : plongeon au sol, relevé, sprint 5 m.",
      keys: ["Roulez sur l'épaule en tombant, pas sur le coude.", "Relevez-vous en poussant sur les mains et en ramenant un pied sous vous.", "Regard vers le jeu dès que vous êtes debout."],
      errors: ["Rester au sol pour souffler."] },
    // Ruck
    { id: "t-presente", px: "present", th: "ruck", who: "duo", g: "all", name: "Présenter le ballon au sol", min: 10,
      goal: "Garder le ballon pour son équipe après un contact.", setup: "Un porteur, un partenaire qui le plaque doucement, un bouclier si possible.",
      dose: "4 séries de 6 présentations, des deux côtés.",
      keys: ["Tombez sur le côté, dos vers l'adversaire, corps entre le ballon et lui.", "Placez le ballon loin derrière vous, bras tendu (placement long).", "Ne le lâchez qu'une fois posé, puis protégez-le avec le corps."],
      errors: ["Tomber face à l'adversaire.", "Garder le ballon contre soi : pénalité pour « tenu »."] },
    { id: "t-deblayage", px: "cleanout", th: "ruck", who: "duo", g: "fwd", name: "Déblayage (nettoyage du ruck)", min: 12,
      goal: "Écarter un adversaire au-dessus du ballon.", setup: "Un partenaire tient un bouclier au-dessus d'un ballon au sol.",
      dose: "4 séries de 5 entrées, avec 30 s de pause.",
      keys: ["Entrez par la porte : derrière le dernier pied de votre joueur au sol, dans l'axe.", "Bas, dos plat, épaules plus basses que les hanches de l'adversaire, tête haute.", "Liez-vous avec les bras, poussez vers l'avant et vers le haut.", "Petits pas rapides, ne plongez pas."],
      errors: ["Entrer sur le côté : pénalité.", "Tête plus basse que les hanches."] },
    { id: "t-gratte", px: "jackal", th: "ruck", who: "duo", g: "fwd", name: "Grattage (gratter le ballon)", min: 10,
      goal: "Récupérer le ballon au sol juste après un plaquage.", setup: "Un porteur au sol avec le ballon, vous arrivez en défense.",
      dose: "4 séries de 5, en changeant de côté d'arrivée.",
      keys: ["Arrivez sur vos pieds, au-dessus du ballon, avant le soutien adverse.", "Hanches basses, épaules au-dessus du ballon, jambes larges.", "Mains sur le ballon tout de suite, tirez vers vous.", "Restez sur vos appuis : genoux au sol = pénalité."],
      errors: ["Arriver par le côté.", "Poser les mains au sol pour s'appuyer."] },
    // Mêlée
    { id: "t-posture", px: "scrumpose", th: "melee", who: "solo", g: "fwd", name: "Position de mêlée", min: 8,
      goal: "Trouver la position solide et sans danger pour le dos et la nuque.", setup: "Devant un miroir ou filmé de profil.",
      dose: "5 tenues de 20 s, 30 s de pause.",
      keys: ["Pieds écartés largeur d'épaules, sur l'avant des pieds.", "Genoux fléchis, hanches à peu près à hauteur des épaules.", "Dos plat, tête haute, regard devant, menton levé.", "Gainage serré : ventre et fesses contractés."],
      errors: ["Dos rond.", "Tête baissée : risque pour la nuque."] },
    { id: "t-mur-melee", px: "scrumwall", th: "melee", who: "solo", g: "fwd", name: "Poussée isométrique contre un mur", min: 8,
      goal: "Renforcer la position de poussée.", setup: "Épaules contre un mur rembourré, ou mains contre un mur pour débuter.",
      dose: "6 poussées de 8 s, 40 s de pause.",
      keys: ["Gardez la position de mêlée pendant toute la poussée.", "Poussez avec les jambes, pas avec le dos.", "Montée progressive de la force, jamais d'à-coup."],
      errors: ["Laisser les hanches tomber en fin de poussée."] },
    { id: "t-lier", px: "bind", th: "melee", who: "duo", g: "fwd", name: "Liaison à deux : « flexion, lier, jeu »", min: 12,
      goal: "Apprendre l'entrée en mêlée en sécurité.", setup: "Deux joueurs de gabarit proche, un entraîneur qui donne les ordres.",
      dose: "6 entrées, sans poussée puis avec poussée légère.",
      keys: ["Flexion : chacun en position, à une longueur de bras.", "Lier : on attrape le maillot de l'autre au dos ou sur le côté.", "Jeu : on avance doucement, épaules contre épaules, dos plats.", "On arrête dès qu'un joueur tombe ou que la tête descend."],
      errors: ["Charger à l'impact.", "Se lier au cou ou au bras."],
      warn: "Uniquement encadré par un entraîneur, entre joueurs de gabarit proche." },
    // Touche
    { id: "t-lancer", px: "throwin", th: "touche", who: "solo", g: "fwd", name: "Lancer en touche (talonneur)", min: 12,
      goal: "Un lancer droit et précis à différentes distances.", setup: "Une cible en hauteur (barre, poteau, filet) à 5, 10 et 15 m.",
      dose: "3 × 10 lancers par distance.",
      keys: ["Pieds parallèles ou un pied légèrement devant, bien stables.", "Ballon au-dessus de la tête, coudes vers l'avant.", "Extension complète des bras, doigts qui donnent la rotation.", "Le corps suit le ballon vers la cible."],
      errors: ["Lancer de côté : le ballon n'arrive pas droit."] },
    { id: "t-saut", px: "lift", th: "touche", who: "groupe", g: "fwd", name: "Saut et lift en touche", min: 15,
      goal: "Gagner son ballon en touche.", setup: "Un sauteur, deux lifteurs, un lanceur.",
      dose: "10 sauts sans ballon, puis 10 avec ballon.",
      keys: ["Sauteur : flexion rapide, saut vertical, bras tendus vers le ballon.", "Lifteurs : saisissent au-dessus du genou et sous les fesses, poussent vers le haut.", "On redescend le sauteur ensemble, en douceur."],
      errors: ["Lever trop tard : le sauteur retombe avant le ballon."],
      warn: "Uniquement encadré, avec un apprentissage progressif du lift." },
    // Jeu au pied
    { id: "t-punt", px: "punt", th: "pied", who: "solo", g: "back", name: "Coup de pied de dégagement", min: 12,
      goal: "Un dégagement long et en touche.", setup: "Un ballon, un terrain, un repère à 25 m.",
      dose: "3 × 10 coups de pied, de chaque pied si possible.",
      keys: ["Lâchez le ballon, ne le jetez pas : il doit tomber droit sur le pied.", "Frappez avec le cou-de-pied, pointe tendue.", "Jambe d'appui stable, buste légèrement en arrière.", "Finissez la jambe haute, dans la direction visée."],
      errors: ["Lancer le ballon en l'air avant de frapper."] },
    { id: "t-rasant", px: "grubber", th: "pied", who: "solo", g: "back", name: "Coup de pied rasant et par-dessus", min: 10,
      goal: "Passer derrière une défense qui monte vite.", setup: "Des plots en ligne à 5 m comme défenseurs.",
      dose: "10 rasants, 10 par-dessus, en courant.",
      keys: ["Rasant : ballon lâché presque au sol, frappé avec la pointe pour qu'il roule et rebondisse.", "Par-dessus : petit coup de pied léger juste au-dessus des défenseurs.", "Courez après votre ballon tout de suite."],
      errors: ["Frapper trop fort : le ballon sort ou va à l'arrière adverse."] },
    { id: "t-reception", px: "highball", th: "pied", who: "duo", g: "all", name: "Réception de ballon haut", min: 10,
      goal: "Capter une chandelle sous pression.", setup: "Un partenaire tape des chandelles de 15 à 25 m de haut.",
      dose: "15 réceptions, puis 10 avec un partenaire qui court vers vous.",
      keys: ["Appelez fort : « à moi ».", "Placez-vous de profil, un genou levé pour vous protéger.", "Mains en panier, bras vers le ciel, puis ballon serré contre la poitrine.", "Gardez les yeux sur le ballon jusqu'aux mains."],
      errors: ["Rester face au ballon, bras tendus : le ballon rebondit sur la poitrine."] },
  ];

  /* ---------- Périodes de la saison ---------- */
  const PERIODS = [
    { id: "pre", name: "Pré-saison", len: "6 à 8 semaines avant le premier match",
      goal: "Construire la force et l'endurance qui vous porteront toute la saison.",
      muscu: "3 séances par semaine : force maximale (squat, développé, tractions) et puissance (sauts, épaulé).", tpl: "rugby-pre",
      cond: "2 séances : endurance 30-30 au début, puis 15-15 et sprints répétés.",
      notes: ["Augmentez la charge progressivement : pas plus de 10 à 15 % par semaine.", "Faites vos tests physiques au début et à la fin.", "Commencez la prévention dès maintenant : c'est là qu'elle protège le plus."] },
    { id: "saison", name: "En saison", len: "De septembre à mai",
      goal: "Garder la force et la fraîcheur pour être au mieux le jour du match.",
      muscu: "2 séances par semaine, loin du match : force à J+2, puissance courte à J-3 ou J-4.", tpl: "rugby-saison",
      cond: "1 séance courte (sprints répétés ou vitesse) si les entraînements du club ne suffisent pas.",
      notes: ["Le match compte comme la plus grosse séance de la semaine.", "Rien d'intense la veille du match.", "Après un gros match, une semaine allégée vaut mieux qu'une blessure."] },
    { id: "treve", name: "Trêve", len: "1 à 3 semaines sans match (fêtes, pause du championnat)",
      goal: "Récupérer, puis reprendre un peu de volume pour la seconde partie de saison.",
      muscu: "2 à 3 séances : on peut remonter la force, qui baisse en saison.", tpl: "rugby-pre",
      cond: "2 séances : 15-15 et sprints répétés, pour revenir prêt.",
      notes: ["Une semaine plus calme d'abord, surtout si vous avez des petites douleurs.", "Bonne période pour refaire les tests."] },
    { id: "inter", name: "Intersaison", len: "Juin à juillet",
      goal: "Couper avec le rugby, soigner les bobos, garder une base.",
      muscu: "1 à 2 séances légères, en variant (haltères, poids du corps).", tpl: "maison",
      cond: "Autres sports (vélo, natation, tennis…) et un peu d'endurance 30-30.",
      notes: ["2 à 3 semaines de vraie coupure font du bien.", "Profitez-en pour travailler un point faible (mobilité, technique, gainage)."] },
  ];

  /* ---------- Semaine type (utilisée par rugby.js et par la page Programme) ---------- */
  const FWD = ["pil", "tal", "l2", "l3a", "l3c"];
  const group = (D) => (D.poste ? (FWD.includes(D.poste) ? "fwd" : "back") : "fwd");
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

  window.TempoRugbyData = { COND, PREV, TECH, THEMES, WHO, PERIODS, planDay };
})();
