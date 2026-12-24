# Tempo : consignes pour Claude

- Le site publié est le dossier `site/` (Cloudflare Pages, sortie `site`, commande `sh scripts/build.sh`).
  Les fonctions serveur sont dans `functions/` (Pages Functions). Adresse officielle : https://tempo-training.com.
- Cloudflare Pages sert les pages sans `.html` (`/carnet` pour `/carnet.html`) : tout code qui lit
  `location.pathname` doit accepter les deux formes.
- Interface en français, vouvoiement, langage simple. Les carnets d'une visite sans compte ne sont pas gardés.
- La présentation de l'accueil reste visible pour tout le monde, même pour un compte connecté
  (« Votre espace » vient en dessous). Ne pas la masquer pour `html.ret`.
- Barre principale (`.gnav`, recopiée dans chaque page) : Aujourd'hui (`index.html`), Programme (`programme.html`),
  Repas (`nutrition.html`), Progrès (`progres.html`). Les carnets (muscu, course, plan, autres sports, rugby, tests)
  sont sous Programme (`data-sec`) et dans le menu « Outils » ; les calculateurs (allure, charges, zones, calories)
  sont seulement dans « Outils ». `semaine.js` réunit la semaine de tous les sports et la séance du jour ;
  le parcours d'accueil (`bienvenue.html`) range ses réponses dans `carnet-fonte-v1` → `settings.accueil`.
- Affichage simple (débutant) : classe `simple` sur `<html>` (posée par `semaine.js`), réglable dans Progrès.
- `scripts/build.sh` réécrit `VERSION` dans `site/sw.js` à chaque mise en ligne ; la liste `CORE`
  est tenue à la main : y ajouter tout nouveau fichier du site.
- Dans ce dépôt, `labo-src/` est à la racine (hors du dossier publié) : `npm run build:labo`
  écrit `site/labo.js`, et `npm run serve` sert `site/` en local sur http://localhost:3140.

## Exercices en 3D

- Page `site/exercices-3d.html` et bouton « Voir en 3D » de la fiche d'un exercice (`show3D` dans `carnet.html`) : même
  visionneuse, `site/3d/visionneuse.js`, chargée seulement quand on la demande (environ 1,6 Mo). Une seule scène par page.
- Un mouvement = quelques poses clés dans `site/3d/exos-haut.js` (pecs, dos, trapèzes), `exos-bras.js` (épaules, bras, abdos,
  lombaires) ou `exos-bas.js` (jambes, corps entier), rangées par identifiant de `exercices.js`. `moteur.js` calcule bras et jambes
  à partir des mains et des pieds ; `materiel.js` dessine barres, bancs, poulies et machines ; `scene.js` cadre et éclaire.
  Repère en mètres : y vers le haut, l'athlète regarde vers +z, sa gauche est du côté +x.
- Ajouter un exercice à `exercices.js` = lui donner aussi son mouvement ; `npm run test:3d` signale les manquants et les gestes impossibles.
- Le personnage (`athlete.json`, `athlete.bin.gz`) est fabriqué par les scripts Python de `trois-d/` à partir du corps MakeHuman (CC0) :
  voir `trois-d/LISEZMOI.md`. Rouge = muscle principal, orange = muscles en aide.

## Circuit de travail (branches, aperçu, mise en ligne)

- Dépôt privé `eugeneguenet62-afk/tempo`. Trois branches :
  - `labo` : branche de travail. Chaque `git push` met à jour l'aperçu https://labo.tempo-2er.pages.dev ;
  - `main` : le site officiel https://tempo-training.com (Cloudflare Pages le publie à chaque push) ;
  - `dev` : copie de `main`, tenue identique.
- On travaille sur `labo`, on vérifie, on pousse : Eugène teste l'aperçu. Quand il dit « publie » :
  `git checkout main && git merge --ff-only labo && git push origin main && git push origin main:dev && git checkout labo`.
- Dépôt public `tempo-code` (copie sans les contenus RepDB) : après une publication,
  `sh scripts/export-public.sh ../tempo-code`, puis commit et push dans ce dépôt-là.
- Installation une fois : `npm install` puis `npx playwright install chromium`.
- Avant chaque push : `npm run serve` dans un terminal, puis `npm test` dans un autre
  (`tests/pages.cjs` : 21 pages × téléphone / ordinateur / animations réduites, débordement, erreurs, 4 onglets ;
  `tests/parcours.cjs` : questionnaire, séance guidée, profil, course, fin de cycle, rugby, séance oubliée, exercices en 3D).
  Ajouter un test quand on ajoute un écran ou un parcours.
- `labo.js` se reconstruit avec `npm run build:labo` après toute modification de `labo-src/`.
- Tester toujours dans un navigateur **sans compte** (session privée) : une séance de test faite en étant connecté,
  ou faite sans compte juste avant de se connecter, part dans le vrai compte d'Eugène.

## Données (clés de stockage, via `TempoStore`)

- `carnet-fonte-v1` : musculation `{ program.days[], sessions[], body[], settings }` ; `settings.accueil` = réponses
  et progression du parcours d'accueil `{ goal, level, per, place, run, days, seq, n, bonus, start }`.
- `carnet-fonte-draft` : séance de muscu en cours. `tempo-course-v1` : sorties de course `{ sessions[{ date, dist, dur, type, note }] }`.
- `tempo-multi-v1` : autres sports. `tempo-plan-v1` : plan de course suivi. `tempo-rugby-v1` : réglages rugby
  (la semaine type est calculée par `TempoRugbyData.planDay`, dans `rugby-data.js`). `tempo-profile-v1` : profil.
- Sans compte, tout reste dans le navigateur le temps de la visite ; avec un compte, `store.js` synchronise (Firebase).

## Sécurité et licences

- La clé de l'IA (`ANTHROPIC_API_KEY`) vit seulement dans les secrets Cloudflare : jamais dans le code, un commit ou un message.
  Elle sert à `functions/api/repas.js` (photo d'assiette) et `functions/api/programme.js` (programme sur mesure).
- Licence RepDB : citer « Exercise data by RepDB » (pages Mentions légales, Confidentialité, À propos) ;
  ne jamais publier `site/img/ex` ni `site/guides.js` dans le dépôt public.
- Ne jamais créer de compte ni saisir de mot de passe à la place d'Eugène.

## Restant à faire (côté Eugène)

- Ajouter le secret `ANTHROPIC_API_KEY` dans Cloudflare Pages, puis redéployer et vérifier la photo de repas et le programme sur mesure.
- Ajouter les domaines autorisés dans Firebase (tempo-training.com, labo.tempo-2er.pages.dev).
- Désactiver le renouvellement automatique chez Swizzonic.

# Direction artistique « Labo » de Tempo


## Principe

L'apparence de l'app vient d'une couche posée par-dessus le code : `labo.css` (chargée en dernier
sur chaque page) et `labo.js` (décor en pixels). Les sources de `labo.js` sont dans `labo-src/`.
Esprit : un instrument de mesure pour sportifs, entre outil technique et salle de muscu.
Fond noir bleuté, traits fins, étiquettes en mono, chiffres en Geist Pixel, petits athlètes en pixel art.

## Règles de travail

- Ne jamais modifier la logique pour une raison de style : scripts métier, identifiants, attributs
  `data-*` lus par le JS, appels Firebase, clés de stockage. Le style passe par `labo.css`.
- Les sélecteurs de `labo.css` commencent par `html` pour passer devant `style.css`.
  Éviter `!important`. Ranger chaque règle dans la partie commentée qui lui correspond
  (en-tête, onglets, panneaux, boutons, champs, feuilles, puis une partie par page).
- Les classes propres à la couche commencent par `lb-`.
- Après une modification de `labo-src/`, reconstruire : `npm run build:labo` (TypeScript en dépendance de dev).
- Quand `labo.css`, `labo.js` ou une police changent, changer `VERSION` dans `sw.js`.
- Ne jamais recopier une page depuis le site en ligne : Cloudflare y injecte la balise d'audience
  et le brouillage des e-mails.
- Une nouvelle page `.html` reçoit les mêmes lignes que les autres : `<link rel="stylesheet" href="labo.css">`
  juste avant `</head>`, `<script src="labo.js" defer></script>` juste avant `</body>`,
  `theme-color` à `#07080c`, préchargement de `fonts/geist-latin.woff2` et `fonts/geist-pixel-latin.woff2`.
  L'installateur du paquet « tempo-labo » le fait tout seul et peut être relancé sans risque.
- Vérifier chaque écran touché à 390 px de large et sur ordinateur : rien ne déborde
  (`scrollWidth` égal à `clientWidth`), aucune erreur ajoutée dans la console,
  et la page reste complète quand les animations sont réduites.

## Jetons (haut de `labo.css`)

| Jeton | Valeur | Usage |
|---|---|---|
| `--bg` | `#07080c` | fond de page |
| `--surface` | `#0e1017` | panneaux, cartes |
| `--field` | `#161924`, teinté à 5 % par l'accent | champs, sélecteurs |
| `--line` / `--line-strong` | `#1f2330` / `#2c3040` | traits de 1 px |
| `--ink` / `--muted` / `--dim` | `#eef0f6` / `#9095a8` / `#5d6274` | texte |
| `--accent` | teinte du sport de la page (déjà définie par l'app) | une seule couleur vive par page |
| `--radius` | `14px` | blocs ; 10 px boutons et champs ; 8 à 9 px pastilles |
| `--ease` | `cubic-bezier(.22, 1, .36, 1)` | toutes les transitions |

Ne pas inventer de nouvelle couleur : partir de ces jetons et de `color-mix()` avec `--accent`.

## Typographie

- Titres : Geist 600, interlettrage serré (`-.045em` pour h1 et h2, `-.03em` pour h3), interligne 1,02.
- Chiffres-clés (charges, temps, kcal, scores, records) : `var(--pixel)` (Geist Pixel), `tabular-nums`.
- Petites données, étiquettes, en-têtes de tableau, onglets : `var(--mono)`, 11 à 12,5 px,
  majuscules avec `letter-spacing: .06em` à `.08em`.
- Texte courant : Geist, poids 400 ; trois graisses au plus sur un écran.

## Composants

- **Panneau** : fond `--surface` avec un léger dégradé clair en haut, trait `--line`, ombre `--shadow`, rayon 14 px.
- **Bouton principal** : dégradé de l'accent (82 % mêlé de blanc en haut, accent en bas), texte `--accent-ink`,
  liseré clair intérieur, ombre colorée ; `scale(.95)` à l'appui.
- **Bouton secondaire** : fond presque transparent, liseré `--line-strong` qui prend l'accent au survol.
- **Champ** : fond `--field`, trait `--line`, focus avec bordure accent et halo de 3 px à 18 %.
  Les nombres en mono.
- **Étiquette de rubrique** : ligne mono en majuscules ; dans l'intro d'une page, pastille bordée dans l'accent.
- **Barre d'onglets du bas** : étiquettes mono, barre lumineuse de 2 px dans l'accent au-dessus de l'onglet actif.
- **Feuille du bas** : `#0d0f15`, rayon 18 px en haut, voile flouté derrière.
- **Badge en pixels** : `labo.js` place à côté du `h1` de chaque page un athlète animé, choisi par page
  dans `byPage` (sinon par sport dans `bySport`) de `labo-src/labo.ts`. Une nouvelle page s'y ajoute.

## Mouvement

- Interactions de 150 à 400 ms, avec `--ease`. Appui : `scale(.92)` à `scale(.95)`.
- Les animations en pixels tournent seulement quand elles sont visibles,
  et s'arrêtent en image fixe si `prefers-reduced-motion` est actif.
- Étincelles carrées au toucher sur les boutons et les onglets du bas (`labo.js`, liste `SPARK`).
  Hors des badges en pixels, rien de décoratif ne tourne en boucle.

## Interdits

- Pas de grille ni de quadrillage en fond de page : un seul halo discret dans la teinte de la page, en haut.
- Pas de nouvelle couleur vive en dehors de l'accent de la page.
- Pas de texte qui change selon la position du scroll.
- Pas d'ombre noire épaisse ni de rayon supérieur à 18 px.
