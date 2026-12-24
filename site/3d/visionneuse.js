/* Tempo : visionneuse 3D d'un exercice, partagée par la page « Exercices en 3D » et les fiches du carnet.
   Une seule scène par page : la même toile passe d'un emplacement à l'autre (les données ne se chargent qu'une fois).
   Usage : const v = await monter(element, "squat"); v.choisir("curl-barre"); */
import { charge } from "./moteur.js";
import { Scene } from "./scene.js";
import { EXOS, MUSCLES } from "./exos.js";
export { EXOS, MUSCLES };

const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
let scene = null, attente = null, toile = null, cur = null, hote = null, lecture = !calme, lent = false, muscles = true, temps = 0, sale = true, boucle = false;
const q = (s) => hote.querySelector(s);

const HTML = `<div class="lb-v3-vue"><div class="lb-v3-etat" role="status"><b>0 %</b><span>L'athlète se prépare</span></div></div>
<div class="lb-v3-key"></div>
<div class="lb-v3-bar">
  <button type="button" class="lb-v3-lire" data-v3="lire"></button>
  <span class="lb-v3-grp" role="group" aria-label="Angle de vue"><button type="button" data-az="0">Face</button><button type="button" data-az="90">Profil</button><button type="button" data-az="180">Dos</button></span>
  <span class="lb-v3-grp"><button type="button" data-v3="lent">Ralenti</button><button type="button" data-v3="muscles">Muscles</button></span>
</div>`;

function etats() {
  q("[data-v3=lire]").textContent = lecture ? "Pause" : "Lire";
  q("[data-v3=lent]").setAttribute("aria-pressed", lent);
  q("[data-v3=muscles]").setAttribute("aria-pressed", muscles);
}
function angles(b) { for (const x of hote.querySelectorAll("[data-az]")) x.setAttribute("aria-pressed", x === b); }
function colorer() { const x = EXOS[cur]; scene.ath.muscles(muscles ? x.prim : [], muscles ? x.sec : []); sale = true; }

function toucher(c) {
  const P = new Map(); let ecart = 0;
  c.onpointerdown = (e) => { P.set(e.pointerId, e); c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => {
    const a = P.get(e.pointerId); if (!a) return; P.set(e.pointerId, e);
    if (P.size === 1) { scene.az -= (e.clientX - a.clientX) * .45; if (e.pointerType === "mouse") scene.el = Math.max(-5, Math.min(75, scene.el + (e.clientY - a.clientY) * .3)); angles(null); }
    else { const [m, n] = [...P.values()], d = Math.hypot(m.clientX - n.clientX, m.clientY - n.clientY); if (ecart) zoom(d / ecart); ecart = d; }
    sale = true;
  };
  c.onpointerup = c.onpointercancel = (e) => { P.delete(e.pointerId); ecart = 0; };
  // molette seule : la page défile ; pincement au pavé tactile (ctrl) : zoom
  c.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .01)); }, { passive: false });
}
function zoom(f) { scene.zoom = Math.max(.7, Math.min(3, scene.zoom * f)); sale = true; }

function preparer(vu) {
  attente ??= charge(import.meta.url, (p) => vu(p)).then((a) => {
    toile = document.createElement("canvas"); toile.setAttribute("role", "img");
    scene = new Scene(toile, a, { ombre: matchMedia("(max-width: 820px)").matches ? 1024 : 2048 }); toucher(toile);
    new ResizeObserver(cadrer).observe(toile);
  }).catch((e) => { attente = null; throw e; });
  return attente;
}
function cadrer() { const r = toile.getBoundingClientRect(); if (r.width > 10 && r.height > 10) { scene.taille(Math.round(r.width), Math.round(r.height)); sale = true; } }

function tourner() {
  if (boucle) return; boucle = true; let av = performance.now(), lents = 0, dpr = scene.r.getPixelRatio();
  requestAnimationFrame(function tour(now) {
    if (!toile.isConnected) { boucle = false; return; } // fiche fermée : plus rien ne tourne
    requestAnimationFrame(tour); const dt = Math.min(.1, (now - av) / 1000); av = now;
    if (lecture) temps += dt * (lent ? .4 : 1); if ((!lecture && !sale) || !visible()) return;
    sale = false; scene.dessine(temps);
    if (lecture) { lents = dt > .04 ? lents + 1 : Math.max(0, lents - 1); if (lents > 40 && dpr > .8) { dpr = Math.max(.8, dpr * .8); scene.r.setPixelRatio(dpr); cadrer(); lents = 0; } } // appareil lent : image un peu moins fine
  });
}
const visible = () => { const r = toile.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

function choisir(id) {
  if (!EXOS[id]) return false; cur = id; const x = EXOS[id], k = q(".lb-v3-key"), nom = ((window.TempoExercices || {}).byId || (() => null))(id)?.name || id;
  k.replaceChildren(...[["k1", x.prim], ["k2", x.sec]].filter(([, l]) => l.length).map(([c, l]) => { const s = document.createElement("span"), i = document.createElement("i"); i.className = c; s.append(i, l.map((m) => MUSCLES[m]).join(", ") + (c === "k1" ? "" : " (aide)")); return s; }));
  if (scene) { scene.charger(x); toile.setAttribute("aria-label", nom + " : mouvement en 3D"); temps = lecture ? 0 : scene.D * .25; angles(null); colorer(); }
  return true;
}

export async function monter(el, id) {
  hote = el; el.classList.add("lb-v3"); el.innerHTML = HTML; etats(); choisir(id);
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b || !scene) return;
    if (b.dataset.az) { scene.az = +b.dataset.az; scene.el = 6; angles(b); sale = true; }
    if (b.dataset.v3 === "lire") lecture = !lecture; if (b.dataset.v3 === "lent") lent = !lent; if (b.dataset.v3 === "muscles") { muscles = !muscles; colorer(); }
    if (b.dataset.v3) etats();
  };
  try {
    await preparer((p) => { const b = hote.querySelector(".lb-v3-etat b"); if (b) b.textContent = p + " %"; });
    if (hote !== el || !el.isConnected) return null; // fiche refermée ou changée pendant le chargement
    q(".lb-v3-vue").replaceChildren(toile); cadrer(); choisir(cur); tourner();
  } catch (err) {
    console.warn("3D indisponible :", err); const s = q(".lb-v3-etat"); if (s) s.textContent = "La 3D ne peut pas s'afficher sur cet appareil. Essayez avec un navigateur à jour."; q(".lb-v3-bar").hidden = true; el.dataset.erreur = "1";
  }
  return { choisir };
}
