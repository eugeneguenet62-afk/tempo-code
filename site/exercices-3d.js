/* Tempo : page « Exercices en 3D ». Liste par muscle, recherche, et la visionneuse (3d/visionneuse.js). */
import { monter, EXOS } from "./3d/visionneuse.js";
const $ = (i) => document.getElementById(i), liste = window.TempoExercices.list.filter((e) => EXOS[e.id]), groupes = [...new Set(liste.map((e) => e.muscle))];
const net = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe");
let filtre = "Tous", cur = null, vue = null;

function filtres() { $("x3-filtre").replaceChildren(...["Tous", ...groupes].map((g) => { const b = document.createElement("button"); b.type = "button"; b.textContent = g; b.setAttribute("aria-pressed", g === filtre); b.onclick = () => { filtre = g; filtres(); noms(); }; return b; })); }
function noms() {
  const mots = net($("x3-q").value.trim()).split(/\s+/).filter(Boolean), r = liste.filter((e) => (filtre === "Tous" || e.muscle === filtre) && mots.every((m) => net([e.name, e.muscle, e.equip].join(" ")).includes(m))), f = document.createDocumentFragment(); let g = "";
  for (const e of r) {
    if (e.muscle !== g) { g = e.muscle; const h = document.createElement("h2"); h.textContent = `${g} (${r.filter((x) => x.muscle === g).length})`; f.append(h); }
    const b = document.createElement("button"), s = document.createElement("small"); b.type = "button"; b.dataset.id = e.id; b.append(e.name, s); s.textContent = e.equip || ""; if (e.id === cur) b.setAttribute("aria-current", "true"); b.onclick = () => aller(e.id, true); f.append(b);
  }
  if (!r.length) { const p = document.createElement("p"); p.textContent = "Aucun exercice trouvé. Essayez un autre mot, ou « Tous »."; f.append(p); }
  $("x3-noms").replaceChildren(f);
}
function aller(id, clic) {
  const e = liste.find((x) => x.id === id) || liste.find((x) => x.id === "squat"); cur = e.id;
  $("x3-nom").textContent = e.name; $("x3-tip").textContent = e.tip || ""; $("x3-reps").textContent = e.reps || "";
  for (const b of $("x3-noms").querySelectorAll("button")) b.dataset.id === cur ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current");
  vue?.choisir(cur);
  if (clic) { history.replaceState(null, "", "#" + cur); if (matchMedia("(max-width: 860px)").matches) $("x3-scene").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
}
$("x3-q").oninput = noms;
addEventListener("hashchange", () => aller(location.hash.slice(1)));
filtres(); aller(location.hash.slice(1)); noms();
{ const n = $("x3-noms"), b = n.querySelector("[aria-current]"); if (b && n.scrollHeight > n.clientHeight) n.scrollTop = b.offsetTop - n.clientHeight / 2; }
vue = await monter($("x3-vue"), cur); vue?.choisir(cur);
