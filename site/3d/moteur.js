/* Athlète Tempo : squelette, solveur de pose et peau souple.
   Repère : mètres, y vers le haut, l'athlète regarde vers +z, sa gauche est du côté +x. */
import * as T from "../vendor/three.module.min.js";
const V = (a) => new T.Vector3(a[0], a[1], a[2]), Q = () => new T.Quaternion(), rad = Math.PI / 180;
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const perp = (a, d) => { const r = a.clone().addScaledVector(d, -a.dot(d)); if (r.lengthSq() < 1e-8) { r.copy(Math.abs(d.y) < .9 ? Y : Z); r.addScaledVector(d, -r.dot(d)); } return r.normalize(); };
const m4 = new T.Matrix4();
/* rotation dont le premier axe suit d et le deuxième a (rendu perpendiculaire) */
const fr = (d, a) => { d = d.clone().normalize(); a = perp(a, d); return Q().setFromRotationMatrix(m4.makeBasis(d, a, new T.Vector3().crossVectors(d, a))); };
const inv = (q) => q.clone().invert(), mul = (a, b) => a.clone().multiply(b), rot = (ax, deg) => Q().setFromAxisAngle(ax.clone().normalize(), deg * rad);
const app = (q, v) => v.clone().applyQuaternion(q);
const swing = (a, b) => Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
const twist = (q, d) => { const p = perp(new T.Vector3(.3, .7, .2), d), r = perp(app(q, p), d); return Math.atan2(d.dot(new T.Vector3().crossVectors(p, r)), p.dot(r)) / rad; };
const mirV = (v) => new T.Vector3(-v.x, v.y, v.z), mirQ = (q) => new T.Quaternion(q.x, -q.y, -q.z, q.w);

/* ---------- interpolation des poses ---------- */
const DIR = new Set(["u", "v", "g", "c", "d", "k", "up"]);
const slerp = (a, b, t) => { const A = V(a).normalize(), B = V(b).normalize(), w = Math.acos(clamp(A.dot(B), -1, 1)); if (w < 1e-4 || w > 3.13) return A.lerp(B, t).normalize().toArray(); const s = Math.sin(w); return A.multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(B, Math.sin(t * w) / s).toArray(); };
export function mix(a, b, t, key) {
  if (a === undefined) return typeof b === "number" ? b * t : b;
  if (b === undefined) return typeof a === "number" ? a * (1 - t) : a;
  if (typeof a === "number") return a + (b - a) * t;
  if (typeof a === "string" || typeof a === "boolean") return t < .5 ? a : b;
  if (Array.isArray(a)) return DIR.has(key) ? slerp(a, b, t) : a.map((x, i) => x + (b[i] - x) * t);
  const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = mix(a[k], b[k], t, k); return o;
}
/* passage par une pose intermédiaire « via » à mi-course */
function mixQ(a, m, b, t, key) {
  if (typeof b === "number") { m ??= (a + b) / 2; return a * (2 * t * t - 3 * t + 1) + m * (4 * t - 4 * t * t) + b * (2 * t * t - t); }
  if (Array.isArray(b)) { const r = b.map((x, i) => mixQ(a[i], m ? m[i] : undefined, x, t)); return r; }
  if (b && typeof b === "object") { const o = {}; for (const k of Object.keys(b)) o[k] = mixQ(a?.[k] ?? b[k], m?.[k], b[k], t, k); return o; }
  return t < .5 ? a : b;
}
const cubic = (p0, p1, p2, p3, t) => .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
function mix4(a, b, c, d, t, key) {
  if (typeof b === "number") return cubic(a ?? b, b, c ?? b, d ?? c ?? b, t);
  if (Array.isArray(b)) return b.map((x, i) => cubic((a ?? b)[i], x, (c ?? b)[i], (d ?? c ?? b)[i], t));
  if (b && typeof b === "object") { const o = {}; for (const k of Object.keys(b)) o[k] = mix4(a?.[k], b[k], c?.[k], d?.[k], t, k); return o; }
  return b;
}
/* un exercice : k = poses, t = [durée du trajet vers la pose suivante, pause à l'arrivée] ; fluide = mouvement continu */
const PRET = new WeakSet();
/* complète les poses : une clé présente dans une seule pose reçoit ailleurs sa valeur naturelle, sinon le mouvement saute */
export function prepare(ex) {
  if (PRET.has(ex)) return ex; PRET.add(ex); const L = ex.via ? [...ex.k, ex.via] : ex.k, mi = (o) => { const r = {}; for (const k in o) r[k] = Array.isArray(o[k]) ? [-o[k][0], o[k][1], o[k][2]] : o[k]; return r; };
  ex.k = ex.k.map((p) => ({ ...p })); if (ex.via) ex.via = { ...ex.via }; const K = ex.via ? [...ex.k, ex.via] : ex.k; ex.alertes = [];
  for (const [g, d] of [["aG", "aD"], ["jG", "jD"]]) if (K.some((p) => p[d])) for (const p of K) if (!p[d]) p[d] = mi(p[g] || { f: [.13, .072, 0] });
  for (const m of ["aG", "aD", "jG", "jD"]) { const P = K.filter((p) => p[m]); if (!P.length) continue; const cles = new Set(P.flatMap((p) => Object.keys(p[m]))), sg = m[1] === "D" ? -1 : 1;
    if ((cles.has("u") && P.some((p) => !p[m].u)) || (m[0] === "a" && cles.has("d") && P.some((p) => !p[m].d)) || new Set(P.map((p) => p[m].rep)).size > 1) ex.alertes.push(m + " : poses de natures différentes");
    for (const p of P) { const o = p[m] = { ...p[m] }, a = (o.o ?? 10) * rad; for (const c of cles) if (o[c] === undefined) { if (m[0] === "j") { if (c === "d") o.d = [sg * Math.sin(a), 0, Math.cos(a)]; else if (c === "up") o.up = [0, 1, 0]; else if (c === "k") o.k = [sg * Math.sin(a), .25, Math.cos(a)]; else if (c === "tb") o.tb = o.l || 0; else if (c === "l" || c === "t") o[c] = 0; else if (c === "e") o.e = 15; } else { if (c === "c") o.c = [sg * .25, -.3, -1]; else if (c === "g") o.g = [0, 0, 1]; else if (c === "o") o.o = o.d ? .12 : 1; else if (c === "w") o.w = 0; } } } }
  return ex;
}
export function pose(ex, time) {
  prepare(ex);
  const k = ex.k, n = k.length, t = ex.t || (n === 1 ? [[3, 0]] : [[1.5, .25], [1.1, .45]]);
  if (n === 1) { const s = Math.sin(time * 1.9) * .5; return Object.assign({}, k[0], { s: (k[0].s || 0) + s * (ex.souffle ?? .8) }); }
  const D = k.map((_, i) => t[i % t.length]), tot = D.reduce((s, d) => s + d[0] + d[1], 0); let x = ((time % tot) + tot) % tot;
  for (let i = 0; i < n; i++) {
    const [d, p] = D[i];
    if (x < d + p) { const w = Math.min(1, x / d), e = w * w * w * (w * (w * 6 - 15) + 10); if (ex.via) return mixQ(k[0], ex.via, k[1], i ? 1 - e : e); return ex.fluide ? mix4(k[(i + n - 1) % n], k[i], k[(i + 1) % n], k[(i + 2) % n], w) : mix(k[i], k[(i + 1) % n], w * w * w * (w * (w * 6 - 15) + 10)); }
    x -= d + p;
  }
  return k[0];
}
export const duree = (ex) => { const n = ex.k.length, t = ex.t || (n === 1 ? [[3, 0]] : [[1.5, .25], [1.1, .45]]); return ex.k.reduce((s, _, i) => s + t[i % t.length][0] + t[i % t.length][1], 0); };

/* ---------- squelette au repos ---------- */
export class Squelette {
  constructor(bones) {
    this.noms = bones.map((b) => b[0]); this.H = {}; this.E = {}; bones.forEach(([n, h, t]) => { this.H[n] = V(h); this.E[n] = V(t); });
    const H = this.H, h = (n) => H[n + ".L"];
    this.C0 = new T.Vector3(0, h("upperleg01").y, h("upperleg01").z);
    const S = h("upperarm01"), E = h("lowerarm01"), W = h("wrist"), kn = h("finger3-1").clone().add(h("finger4-1")).multiplyScalar(.5);
    const d = E.clone().sub(S), f = W.clone().sub(E), bk = E.clone().sub(S.clone().add(W).multiplyScalar(.5)), hd = kn.clone().sub(W).normalize(), g = perp(h("finger2-1").clone().sub(h("finger5-1")), hd);
    this.bras = { S, E, W, d, f, L1: d.length(), L2: f.length(), Fu: inv(fr(d, bk)), Ff: inv(fr(f, bk)), hd, g, Fh: inv(fr(hd, g)), Hl: kn.distanceTo(W) };
    const hp = h("upperleg01"), k = h("lowerleg01"), a = h("foot"), u = k.clone().sub(hp), v = a.clone().sub(k);
    this.jambe = { h: hp, k, a, u, v, L1: u.length(), L2: v.length(), Fu: inv(fr(u, Z)), Fv: inv(fr(v, Z)) };
    this.q = {}; this.p = {}; this.J = {}; this.err = [];
  }
  resous(P) {
    const H = this.H, q = this.q, p = this.p, J = this.J; this.err = []; const r = P.r || [0, 0, 0];
    const pel = Q().setFromEuler(new T.Euler(r[0] * rad, (r[1] || 0) * rad, (r[2] || 0) * rad, "YXZ")), C = V(P.p || [0, .943, 0]);
    const at = (rq, c0, c, n) => app(rq, H[n].clone().sub(c0)).add(c);
    q.root = pel; p.root = at(pel, this.C0, C, "root"); J.bassin = C.clone();
    /* colonne */
    const w = [.10, .24, .26, .22, .18], ch = ["spine05", "spine04", "spine03", "spine02", "spine01"]; let cq = pel.clone(), cp = at(pel, this.C0, C, "spine05");
    ch.forEach((n, i) => { p[n] = cp.clone(); cq = mul(cq, Q().setFromEuler(new T.Euler((P.s || 0) * w[i] * rad, (P.st || 0) * w[i] * rad, (P.sl || 0) * w[i] * rad, "YXZ"))); q[n] = cq.clone(); const nx = ch[i + 1] || "neck01"; cp.add(app(cq, H[nx].clone().sub(H[n]))); });
    ["neck01", "neck02", "neck03", "head"].forEach((n, i, l) => { p[n] = cp.clone(); const x = [.25, .25, .25, .25][i]; cq = mul(cq, Q().setFromEuler(new T.Euler((P.n || 0) * x * rad, (P.nt || 0) * x * rad, (P.nl || 0) * x * rad, "YXZ"))); q[n] = cq.clone(); if (l[i + 1]) cp.add(app(cq, H[l[i + 1]].clone().sub(H[n]))); });
    J.tete = at(q.head, H.head, p.head, "head").add(app(q.head, new T.Vector3(0, .09, .02)));
    J.buste = { q: q.spine01, p: p.spine01, h: H.spine01 }; J.pelvis = { q: pel, p: C, h: this.C0 };
    J.crane = { q: q.head, p: p.head, h: H.head }; this.bras_(P, P.aG, "L"); this.bras_(P, P.aD || P.aG, "R", !P.aD); this.jambe_(P, P.jG, "L"); this.jambe_(P, P.jD || P.jG, "R", !P.jD);
    return this;
  }
  /* tout est résolu comme un côté gauche ; le côté droit passe par un miroir */
  repere(rep) { return rep === "b" ? this.J.buste : rep === "p" ? this.J.pelvis : rep === "t" ? this.J.crane : null; }
  lire(sp, key, R, sym, dir) { if (!sp[key]) return null; let v = V(sp[key]); const rp = this.repere(sp.rep); if (R && sym) v = mirV(v); if (rp) v = dir ? app(rp.q, v) : app(rp.q, v.sub(rp.h)).add(rp.p); return R ? mirV(v) : v; }
  bras_(P, sp, s, sym) {
    const R = s === "R", b = this.bras, H = this.H, bq = R ? mirQ(this.q.spine01) : this.q.spine01, bp = R ? mirV(this.p.spine01) : this.p.spine01, L = (n) => H[n + ".L"];
    const put = (n, qq, pp) => { this.q[n + "." + s] = R ? mirQ(qq) : qq; this.p[n + "." + s] = R ? mirV(pp) : pp.clone(); };
    const ch = (v) => app(bq, v.clone().sub(H.spine01)).add(bp), rd = (k, d) => this.lire(sp, k, R, sym, d);
    const S1 = ch(b.S), m = rd("m"), u = rd("u", 1), dl = app(inv(bq), (m ? m.clone().sub(S1) : u.clone()).normalize());
    const el = Math.acos(clamp(-dl.y, -1, 1)) / rad, hs = v0(sp.h, P.h) + Math.max(0, el - 55) * .27 - 2, re = v0(sp.re, P.re) - 14 * Math.max(0, dl.z) * ss(el, 30, 80) + 10 * Math.max(0, -dl.z);
    const cq = mul(bq, Q().setFromEuler(new T.Euler(0, re * rad, hs * rad, "YZX"))), c0 = ch(L("clavicle")); put("clavicle", cq, c0);
    const s0 = c0.clone().add(app(cq, L("shoulder01").clone().sub(L("clavicle")))); const part = Q().slerpQuaternions(cq, mul(swing(app(cq, b.d), app(bq, dl)), cq), .22); put("shoulder01", part, s0);
    const S = s0.clone().add(app(part, L("upperarm01").clone().sub(L("shoulder01")))); 
    let g = (rd("g", 1) || new T.Vector3(0, 0, 1)).normalize(), c = (rd("c", 1) || new T.Vector3(.25, -.3, -1)).normalize(), E, W, hd, d1, f1; const dd = rd("d", 1), plat = !!dd, ho = plat && !sp.poing, po = ho ? .012 : .031, pl = ho ? .075 : .086;
    const palm = () => new T.Vector3().crossVectors(hd, g).normalize();
    if (u) { d1 = u.normalize(); f1 = rd("v", 1).normalize(); E = S.clone().addScaledVector(d1, b.L1); W = E.clone().addScaledVector(f1, b.L2); const bend = d1.clone().sub(f1); if (bend.length() > .06) c = bend.clone().normalize().lerp(c, 1 - ss(bend.length(), .06, .35)).normalize(); hd = plat ? dd.clone().normalize() : perp(f1, g); if (sp.w) hd.applyQuaternion(rot(g, -sp.w)); }
    else {
      f1 = m.clone().sub(S).normalize(); hd = plat ? dd.clone().normalize() : perp(f1, g);
      for (let i = 0; i < 18; i++) {
        W = m.clone().addScaledVector(hd, -pl).addScaledVector(palm(), -po); const D = W.clone().sub(S); let l = D.length(); const mx = (b.L1 + b.L2) * .9985; if (l > mx) { if (i === 17 && l - mx > .012) this.err.push("bras " + s + " trop court de " + Math.round((l - mx) * 100) + " cm"); W = S.clone().addScaledVector(D, mx / l); l = mx; D.multiplyScalar(mx / D.length()); }
        const n = D.normalize(), a = (b.L1 ** 2 - b.L2 ** 2 + l * l) / (2 * l), hh = Math.sqrt(Math.max(0, b.L1 ** 2 - a * a)); E = S.clone().addScaledVector(n, a).addScaledVector(perp(c, n), hh); d1 = E.clone().sub(S).normalize(); f1 = W.clone().sub(E).normalize(); if (!plat && i < 17) hd = perp(hd.clone().multiplyScalar(i < 3 ? .25 : 1).add(perp(f1, g)), g);
      }
      c = perp(c, W.clone().sub(S).normalize());
    }
    if (plat) g = perp(g, hd);
    const wa = Math.acos(clamp(f1.dot(hd), -1, 1)) / rad; if (wa > (plat ? 100 : 60)) this.err.push("poignet " + s + " plié à " + Math.round(wa) + "°");
    const Du = mul(fr(d1, c), b.Fu), sw = mul(swing(app(part, b.d), d1), part), tw = twist(mul(Du, inv(sw)), d1);
    const D1 = mul(rot(d1, tw * .3), sw), D2 = mul(rot(d1, tw * .75), sw); put("upperarm01", D1, S); put("upperarm02", D2, S.clone().add(app(D1, L("upperarm02").clone().sub(L("upperarm01")))));
    const Df = mul(fr(f1, c), b.Ff), Dh = mul(fr(hd, g), b.Fh), t2 = twist(mul(Dh, inv(Df)), f1), F1 = mul(rot(f1, t2 * .28), Df), F2 = mul(rot(f1, t2 * .72), Df);
    put("lowerarm01", F1, E); put("lowerarm02", F2, E.clone().add(app(F1, L("lowerarm02").clone().sub(L("lowerarm01"))))); put("wrist", Dh, W);
    const cu = sp.o ?? (ho ? .12 : 1), A = [[46, 66, 52], [38, 66, 48], [46, 66, 52], [32, 68, 48]], third = new T.Vector3().crossVectors(hd, g);
    for (let i = 1; i <= 5; i++) { let cq2 = Dh, pp = W.clone().add(app(Dh, L(`finger${i}-1`).clone().sub(b.W)));
      for (let j = 1; j <= 3; j++) { const n = `finger${i}-${j}`; cq2 = i > 1 ? mul(rot(g, -A[i - 2][j - 1] * cu), cq2) : mul(rot(g.clone().multiplyScalar(-.27).addScaledVector(hd, .90).addScaledVector(third, .35), [42, 14, 30][j - 1] * cu), cq2); put(n, cq2, pp); const nx = j < 3 ? L(`finger${i}-${j + 1}`) : null; if (nx) pp = pp.clone().add(app(cq2, nx.clone().sub(L(n)))); } }
    const G = W.clone().addScaledVector(hd, pl).addScaledVector(palm(), po), o = R ? mirV : (v) => v.clone();
    if (m && G.distanceTo(m) > .015) this.err.push("main " + s + " à " + Math.round(G.distanceTo(m) * 100) + " cm");
    this.J["epaule" + s] = o(S); this.J["coude" + s] = o(E); this.J["poignet" + s] = o(W); this.J["main" + s] = o(G); this.J["axe" + s] = o(g); this.J["paume" + s] = o(palm()); this.J["doigts" + s] = o(hd); this.J["avb" + s] = o(f1);
  }
  jambe_(P, sp, s, sym) {
    const R = s === "R", j = this.jambe, H = this.H, pq = R ? mirQ(this.q.root) : this.q.root, C = R ? mirV(this.J.bassin) : this.J.bassin, L = (n) => H[n + ".L"]; sp = sp || { f: [.13, .072, 0] };
    const put = (n, qq, pp) => { this.q[n + "." + s] = R ? mirQ(qq) : qq; this.p[n + "." + s] = R ? mirV(pp) : pp.clone(); }, rd = (k, d) => this.lire(sp, k, R, sym, d);
    const hip = app(pq, j.h.clone().sub(this.C0)).add(C), o = (sp.o ?? 10) * rad; let toe = new T.Vector3(Math.sin(o), 0, Math.cos(o)), up = Y.clone(), k = rd("k", 1) || (sp.u ? app(pq, Z) : sp.d && Math.abs(V(sp.d).normalize().y) > .9 ? new T.Vector3(0, -1, .3) : new T.Vector3(Math.sin(o), 0, Math.cos(o)).addScaledVector(Y, .25)), u1, v1, K, A;
    if (sp.u) { u1 = rd("u", 1).normalize(); v1 = rd("v", 1).normalize(); K = hip.clone().addScaledVector(u1, j.L1); A = K.clone().addScaledVector(v1, j.L2); const b = u1.clone().sub(v1); if (b.length() > .06) k = b.normalize().lerp(k.clone().normalize(), 1 - ss(b.length(), .06, .35)); }
    else {
      A = rd("f"); if (sp.d) { toe = rd("d", 1).normalize(); up = perp(rd("up", 1) || Y, toe); }
      if (sp.t) { const ax = new T.Vector3().crossVectors(up, toe); toe.applyQuaternion(rot(ax, -sp.t)); up.applyQuaternion(rot(ax, -sp.t)); }
      if (sp.l) { const ax = new T.Vector3().crossVectors(up, toe), ball = A.clone().addScaledVector(toe, .143).addScaledVector(up, -.052), rr = rot(ax, sp.l); A = ball.clone().add(app(rr, A.clone().sub(ball))); toe.applyQuaternion(rr); up.applyQuaternion(rr); }
      const D = A.clone().sub(hip); let l = D.length(); const mx = (j.L1 + j.L2) * .9992; if (l > mx) { if (l - mx > .012) this.err.push("jambe " + s + " trop courte de " + Math.round((l - mx) * 100) + " cm"); A = hip.clone().addScaledVector(D, mx / l); l = mx; }
      const n = D.normalize(), a = (j.L1 ** 2 - j.L2 ** 2 + l * l) / (2 * l), hh = Math.sqrt(Math.max(0, j.L1 ** 2 - a * a)); k = perp(k, n); K = hip.clone().addScaledVector(n, a).addScaledVector(k, hh); u1 = K.clone().sub(hip).normalize(); v1 = A.clone().sub(K).normalize();
    }
    if (sp.u || sp.e !== undefined) { const e = (sp.e ?? 15) * rad, kp = perp(k, v1); toe = kp.clone().multiplyScalar(Math.cos(e)).addScaledVector(v1, Math.sin(e)); up = v1.clone().multiplyScalar(-Math.cos(e)).addScaledVector(kp, Math.sin(e)); }
    const Dt = mul(fr(u1, k), j.Fu), sw = mul(swing(app(pq, j.u), u1), pq), tw = twist(mul(Dt, inv(sw)), u1), D1 = mul(rot(u1, tw * .45), sw), Ds = mul(fr(v1, k), j.Fv), Ft = mul(fr(toe, up), inv(fr(Z, Y))), t2 = twist(mul(Ft, inv(Ds)), v1);
    put("pelvis", Q().slerpQuaternions(pq, D1, .12), app(pq, L("pelvis").clone().sub(this.C0)).add(C));
    put("upperleg01", Q().slerpQuaternions(pq, D1, .8), hip); put("upperleg02", Dt, hip.clone().add(app(Dt, L("upperleg02").clone().sub(j.h)))); put("lowerleg01", Ds, K); const S2 = mul(rot(v1, clamp(t2, -40, 40) * .4), Ds); put("lowerleg02", S2, K.clone().add(app(Ds, L("lowerleg02").clone().sub(j.k)))); put("foot", Ft, A);
    const tb = sp.tb ?? (sp.l ? sp.l : 0), tq = tb ? mul(rot(new T.Vector3().crossVectors(up, toe), -tb), Ft) : Ft; put("toe", tq, A.clone().add(app(Ft, L("toe").clone().sub(j.a))));
    const o2 = R ? mirV : (v) => v.clone(); this.J["hanche" + s] = o2(hip); this.J["genou" + s] = o2(K); this.J["cheville" + s] = o2(A); this.J["pointe" + s] = o2(toe); this.J["dessus" + s] = o2(up); this.J["avant" + s] = o2(perp(k, v1)); this.J["bout" + s] = o2(A.clone().addScaledVector(toe, .17).addScaledVector(up, -.045));
  }
}
const v0 = (a, b) => a ?? b ?? 0;

/* ---------- peau, vêtements, muscles colorés ---------- */
/* données : squelette (JSON) et maillage (compressé ; lisible aussi si le serveur l'a déjà décompressé) */
export async function charge(base, vu = () => {}) {
  const lire = async (nom) => { const r = await fetch(new URL(nom, base)); if (!r.ok) throw new Error(nom + " : " + r.status); return r; };
  const maille = async () => {
    const r = await lire("athlete.bin.gz"), l = r.body.getReader(), k = []; let n = 0;
    for (;;) { const { done, value } = await l.read(); if (done) break; k.push(value); n += value.length; vu(Math.min(99, Math.round(n / 1430000 * 100))); }
    const o = new Uint8Array(n); let i = 0; for (const x of k) { o.set(x, i); i += x.length; }
    return o[0] === 0x1f && o[1] === 0x8b ? new Response(new Blob([o]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : o.buffer;
  };
  const [hd, bin] = await Promise.all([lire("athlete.json").then((r) => r.json()), maille()]);
  return new Athlete(hd, bin);
}
export class Athlete {
  constructor(hd, bin) {
    this.sq = new Squelette(hd.bones); this.groupes = hd.groupes; this.objet = new T.Group(); this.act = { value: new Float32Array(15) }; this.sec = { value: new Float32Array(15) };
    this.os = hd.bones.map(([n]) => { const b = new T.Bone(); b.name = n; this.objet.add(b); return b; });
    const sk = new T.Skeleton(this.os, hd.bones.map(([, h]) => new T.Matrix4().makeTranslation(-h[0], -h[1], -h[2]))), size = hd.hi.map((x, i) => x - hd.lo[i]);
    const M = { peau: { roughness: .54, metalness: 0 }, tissu: { roughness: .86, side: T.DoubleSide }, cheveux: { roughness: .78 }, oeil: { roughness: .12 }, chaussure: { roughness: .62 } };
    for (const p of hd.parts) {
      const g = new T.BufferGeometry(), at = (A, o, n, d, norm) => new T.BufferAttribute(new A(bin, o, n * d), d, norm);
      const pos = at(Uint16Array, p.pos, p.nv, 3, false), xyz = new Float32Array(p.nv * 3); for (let i = 0; i < xyz.length; i++) xyz[i] = pos.array[i] / 65535 * size[i % 3] + hd.lo[i % 3];
      g.setAttribute("position", new T.BufferAttribute(xyz, 3)); g.setAttribute("normal", at(Int8Array, p.nor, p.nv, 4, true)); g.setAttribute("couleur", at(Uint8Array, p.col, p.nv, 4, true)); g.setAttribute("skinIndex", at(Uint8Array, p.si, p.nv, 4, false)); g.setAttribute("skinWeight", at(Uint8Array, p.sw, p.nv, 4, true)); g.setAttribute("muscle", at(Uint8Array, p.mi, p.nv, 4, false));
      g.setIndex(new T.BufferAttribute(new (p.i32 ? Uint32Array : Uint16Array)(bin, p.idx, p.nf * 3), 1));
      const mat = new T.MeshStandardMaterial(M[p.name]); this.teinte(mat, p.name); const me = new T.SkinnedMesh(g, mat); me.bind(sk, new T.Matrix4()); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; this.objet.add(me); this[p.name] = me;
    }
  }
  teinte(mat, nom) {
    mat.customProgramCacheKey = () => "tempo-" + nom;
    mat.onBeforeCompile = (s) => {
      s.uniforms.uAct = this.act; s.uniforms.uSec = this.sec;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 couleur;attribute vec4 muscle;uniform float uAct[15];uniform float uSec[15];varying vec3 vCou;varying vec2 vMus;varying vec3 vRep;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCou=couleur.rgb;vRep=position;int m0=int(muscle.x+.5),m1=int(muscle.y+.5);vMus=vec2(uAct[m0]*muscle.z+uAct[m1]*muscle.w,uSec[m0]*muscle.z+uSec[m1]*muscle.w)/255.;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vCou;varying vec2 vMus;varying vec3 vRep;
float ha(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float no(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
vec3 co=vCou*vCou;` + (nom === "peau" ? `float n1=no(vRep*38.),n2=no(vRep*420.),n3=no(vRep*9.);co*=1.+(n1-.5)*.10+(n2-.5)*.13+(n3-.5)*.10;co.r*=1.+(n3-.5)*.06;float ch=1.-smoothstep(.2075,.2085,vRep.y);co=mix(co,vec3(.80,.80,.82)*(.93+.07*sin(atan(vRep.x-sign(vRep.x)*.18,vRep.z)*70.))*(1.-.12*smoothstep(.196,.197,vRep.y)),ch);` : nom === "tissu" ? `if(vRep.y>.979)co*=.62;if(vRep.y<.803)co*=.8;co*=.86+.28*no(vRep*vec3(900.,260.,900.));` : nom === "oeil" ? `co*=.62;` : nom === "cheveux" ? `co*=.55+.9*no(vRep*vec3(520.,90.,520.));` : ``) + `
float a=smoothstep(.12,.80,vMus.x),b=smoothstep(.12,.80,vMus.y)*(1.-a);float fi=${nom === "peau" ? "1.+(no(vRep*vec3(260.,38.,260.))-.5)*.35" : "1."};
co=mix(co,vec3(.98,.33,.05)*fi,b*.62);co=mix(co,vec3(.80,.028,.018)*fi,a*.86);diffuseColor.rgb=co;`);
    };
  }
  muscles(prim, sec) { this.groupes.forEach((g, i) => { this.act.value[i] = prim.includes(g) ? 1 : 0; this.sec.value[i] = !prim.includes(g) && sec.includes(g) ? 1 : 0; }); }
  poser(P) { const s = this.sq.resous(P); this.os.forEach((b) => { const q = s.q[b.name], p = s.p[b.name]; if (!q || !p) throw new Error("os sans pose : " + b.name); b.quaternion.copy(q); b.position.copy(p); }); this.objet.updateMatrixWorld(true); return s; }
}
export { T, V, perp, fr, rot, app };
