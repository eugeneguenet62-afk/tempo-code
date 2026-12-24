/* Aides pour écrire les poses : tout est en mètres, l'athlète fait 1,75 m et regarde vers +z. */
export const R = Math.PI / 180;
/* point du buste : al = distance depuis les hanches vers la tête, fr = vers l'avant */
export const tp = (P, x, al, fr) => { const a = P.r[0] * R; return [x, P.p[1] + al * Math.cos(a) - fr * Math.sin(a), P.p[2] + al * Math.sin(a) + fr * Math.cos(a)]; };
export const mir = (o) => { const r = {}; for (const k in o) r[k] = Array.isArray(o[k]) ? [-o[k][0], o[k][1], o[k][2]] : o[k]; return r; };
export const pied = (x = .13, z = 0, o = {}) => ({ f: [x, .072, z], ...o });
export const deb = (o = {}) => ({ p: [0, .940, 0], r: [2, 0, 0], jG: pied(), ...o });
export const PRO = [-1, 0, 0], SUP = [1, 0, 0], NEU = [0, 0, 1];
export const barre = (m, c = [.5, -.5, -1], o = {}) => ({ m, g: PRO, c, ...o });
/* allongé ou assis contre un dossier incliné de a degrés (0 à plat, 90 assis) ; charnière du banc à la hauteur h */
export const couche = (a, { h = .44, z = 0, s = -3, n = 6, jambes, ...o } = {}) => { const A = a * R, u = .10 * Math.max(0, Math.sin(A)); return { p: [0, h + .115 * Math.cos(A) + u * Math.sin(A), z + .115 * Math.sin(A) - u * Math.cos(A)], r: [a - 90, 0, 0], s, n, jG: jambes || { f: [.25 - .08 * Math.sin(A), .072, z + (a > 60 ? .56 : .44)], o: 12, k: [.12, 1, .5] }, ...o }; };
/* coussin plaqué contre le buste : fr négatif = dans le dos */
export const coussin = (P, al, fr, len = .6, w = .3, ep = .06, m) => ["bloc", { p: tp(P, 0, al, fr + Math.sign(fr) * ep / 2), t: [w, len, ep], rx: P.r[0], ...(m ? { m } : {}) }];
export const pose2 = (a, b, x = {}) => ({ k: [a, b], ...x });
/* bras croisés sur la poitrine, mains derrière la tête, bras le long du corps, mains aux hanches */
export const CROISE = { aG: { rep: "b", m: [-.10, 1.33, .165], d: [-1, .45, -.15], g: [.4, 1, .1], c: [.6, -1, .4] }, aD: { rep: "b", m: [.10, 1.30, .185], d: [1, .45, -.15], g: [-.4, 1, .1], c: [-.6, -1, .4] } };
export const NUQUE = { aG: { rep: "t", m: [.075, 1.64, -.055], d: [-.8, .35, -.45], g: [-.2, -1, 0], c: [1, .1, -.1], o: .25 } };
export const LONG = { aG: { u: [.16, -1, .0], v: [.07, -1, .16], g: NEU, o: .4 } };
export const HANCHES = { aG: { rep: "p", m: [.165, 1.02, .02], d: [-.35, -.55, .75], g: [-.2, .8, .5], c: [1, .1, -.45], o: .3 } };
export const solMain = (x, z, y = .012, o = {}) => ({ m: [x, y, z], d: [-.08, 0, 1], g: [-1, 0, -.08], c: [.7, .4, -1], ...o });
export const ORTEILS = (x, z, y = .155) => ({ f: [x, y, z], d: [0, -1, .22], up: [0, .22, 1], tb: -62, k: [0, -1, .3] });
/* petite barre tenue à deux mains, dépassement e */
export const barrette = (e = .06, m = "acier") => ["tige", { a: (J) => J.mainL.clone().addScaledVector(J.mainL.clone().sub(J.mainR).normalize(), e), b: (J) => J.mainR.clone().addScaledVector(J.mainR.clone().sub(J.mainL).normalize(), e), r: .0145, m }];
export const mid = (J) => J.mainL.clone().add(J.mainR).multiplyScalar(.5);
/* montant vertical d'un coussin jusqu'au sol */
export const montant = (p, z = p[2], r = .03) => ["tige", { a: p, b: [p[0], .02, z], r }];
export const socle = (z0, z1, w = .5) => ["bloc", { p: [0, .025, (z0 + z1) / 2], t: [.07, .05, Math.abs(z1 - z0)], m: "cadre" }];
export const pieds = (z, w = .5) => ["bloc", { p: [0, .025, z], t: [w, .05, .07], m: "cadre" }];
export const siege = (P, h, w = .36) => ["bloc", { p: [0, h - .035, P.p[2] + .06], t: [w, .07, .38], rx: 0 }];
