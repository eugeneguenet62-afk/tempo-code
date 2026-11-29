/* Tempo : « Programme sur mesure » du carnet de musculation (fonction Cloudflare Pages, adresse /api/programme).
   - Réservé aux personnes connectées (jeton Firebase vérifié comme pour /api/repas).
   - La personne décrit ce qu'elle veut travailler ; l'IA répond et construit un programme
     uniquement avec les exercices du carnet (la liste est envoyée par l'app, filtrée selon le matériel).
   - Rien n'est stocké ici. La clé reste secrète côté serveur : ANTHROPIC_API_KEY. */
import { verifyFirebase } from "./repas.js";

const MODEL = "claude-sonnet-5-5";
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const SYSTEM = `Tu es le coach de préparation physique de Tempo, une application française de suivi sportif.
Une personne décrit ce qu'elle veut travailler (par exemple : préparer un Hyrox, uniquement les jambes, prendre du muscle, perdre du poids, revenir après une pause).
Tu lui réponds et tu construis un programme de musculation réaliste, sûr et progressif.

Règles :
- Réponds en français simple, en vouvoyant. La « reponse » fait 3 à 5 phrases : ce que tu as compris de la demande, la logique du programme, et un conseil important (alimentation, récupération, course à pied pour l'Hyrox…).
- Utilise UNIQUEMENT des exercices de la liste fournie, en recopiant leur nom exactement. N'invente aucun exercice.
- Respecte le niveau, le matériel, le nombre de séances par semaine et la durée d'une séance (45 min : 4 exercices ; 1 h : 5 ; 1 h 15 : 6 à 7).
- Donne autant de séances différentes que de séances par semaine, sauf si une rotation de 2 ou 3 séances a plus de sens (dis-le alors dans la réponse).
- « reps » est court : « 8-12 », « 5 », « 30-45 s », « 20 m », « 250 m ». Pas de phrase.
- Les phases couvrent toute la durée demandée (court terme : 4 semaines ; moyen terme : 8 à 12 ; long terme : environ 6 mois), avec une progression claire et des semaines plus légères sur le long terme.
- Si la demande est risquée (douleur, blessure, perte de poids extrême, objectif irréaliste), dis-le avec tact et propose une version prudente ; en cas de douleur, conseille de voir un professionnel de santé.
- Si la demande n'a rien à voir avec le sport, propose un programme de remise en forme et dis-le simplement.`;

const TOOL = {
  name: "proposer_programme",
  description: "Propose la réponse du coach et le programme d'entraînement.",
  input_schema: {
    type: "object",
    properties: {
      reponse: { type: "string" },
      titre: { type: "string", description: "Titre court du programme, 2 à 5 mots." },
      duree_semaines: { type: "integer" },
      seances_par_semaine: { type: "integer" },
      repos_s: { type: "integer", description: "Repos conseillé entre les séries, en secondes." },
      phases: { type: "array", items: { type: "object", properties: { semaines: { type: "string", description: "Ex. « Semaines 1 à 4 »" }, nom: { type: "string" }, objectif: { type: "string", description: "1 à 2 phrases concrètes." } }, required: ["semaines", "nom", "objectif"] } },
      seances: {
        type: "array",
        items: {
          type: "object",
          properties: {
            nom: { type: "string" },
            exercices: { type: "array", items: { type: "object", properties: { nom: { type: "string" }, series: { type: "integer" }, reps: { type: "string" } }, required: ["nom", "series", "reps"] } },
          },
          required: ["nom", "exercices"],
        },
      },
      conseils: { type: "array", items: { type: "string" }, description: "2 ou 3 conseils courts." },
    },
    required: ["reponse", "titre", "duree_semaines", "seances_par_semaine", "phases", "seances", "conseils"],
  },
};

const str = (x, n) => String(x == null ? "" : x).replace(/[\u0000-\u001f]/g, " ").slice(0, n);

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY) return json(503, { error: "not_configured" });
  if ((+request.headers.get("content-length") || 0) > 40_000) return json(413, { error: "too_large" });
  const uid = await verifyFirebase((request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")).catch(() => null);
  if (!uid) return json(401, { error: "not_signed_in" });

  let b;
  try { b = await request.json(); } catch (_) { return json(400, { error: "bad_request" }); }
  const text = str(b.text, 500).trim();
  if (!text) return json(400, { error: "empty" });
  const names = (Array.isArray(b.exercises) ? b.exercises : []).slice(0, 260).map((x) => str(x, 60)).filter(Boolean);
  if (names.length < 10) return json(400, { error: "no_exercises" });
  const weeks = Math.max(2, Math.min(52, Math.round(+b.weeks || 10)));
  const per = Math.max(1, Math.min(7, Math.round(+b.per || 3)));
  const len = [45, 60, 75].includes(+b.len) ? +b.len : 60;
  const level = { deb: "débutant (moins de 6 mois)", int: "intermédiaire (6 mois à 2 ans)", conf: "confirmé (plus de 2 ans)" }[b.level] || "intermédiaire";
  const horizon = { court: "court terme", moyen: "moyen terme", long: "long terme" }[b.horizon] || "moyen terme";

  const user = `Demande de la personne : « ${text} »
Durée souhaitée : ${horizon} (environ ${weeks} semaines, sauf si la demande précise une date)
Séances par semaine : ${per}
Durée d'une séance : ${len} min
Matériel : ${str(b.gear, 40)}
Niveau : ${level}

Exercices disponibles (noms exacts) :
${names.join(" ; ")}`;

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: env.ANTHROPIC_MODEL_PROGRAMME || MODEL, max_tokens: 3000, system: SYSTEM, tools: [TOOL], tool_choice: { type: "tool", name: TOOL.name }, messages: [{ role: "user", content: user }] }),
  });
  if (!r.ok) return json(r.status === 429 ? 429 : 502, { error: r.status === 429 ? "busy" : "ai_error" });
  const out = await r.json();
  const call = (out.content || []).find((c) => c.type === "tool_use");
  if (!call) return json(502, { error: "ai_error" });
  const ok = new Set(names.map((n) => n.toLowerCase()));
  const d = call.input || {};
  return json(200, {
    reponse: str(d.reponse, 1200),
    titre: str(d.titre, 60),
    duree_semaines: Math.max(1, Math.min(52, Math.round(+d.duree_semaines || weeks))),
    seances_par_semaine: Math.max(1, Math.min(7, Math.round(+d.seances_par_semaine || per))),
    repos_s: Math.max(30, Math.min(300, Math.round(+d.repos_s || 90))),
    phases: (d.phases || []).slice(0, 6).map((p) => ({ semaines: str(p.semaines, 30), nom: str(p.nom, 40), objectif: str(p.objectif, 300) })),
    seances: (d.seances || []).slice(0, 7).map((s) => ({
      nom: str(s.nom, 40),
      exercices: (s.exercices || []).filter((x) => ok.has(str(x.nom, 60).toLowerCase())).slice(0, 9)
        .map((x) => ({ nom: str(x.nom, 60), series: Math.max(1, Math.min(8, Math.round(+x.series || 3))), reps: str(x.reps, 20) })),
    })).filter((s) => s.exercices.length),
    conseils: (d.conseils || []).slice(0, 4).map((x) => str(x, 200)),
  });
}
