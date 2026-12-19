// Dés 3D : les dés roulent et rebondissent sur l'écran, avec une vraie physique (three.js pour l'image, cannon-es pour la physique).
// Le résultat est tiré AVANT par l'appli : la physique fait rouler les dés, puis le dessin de chaque dé est tourné
// (par une rotation qui laisse sa forme identique) pour que la face du dessus montre la valeur tirée.
// Tout le lancer est calculé d'avance (quelques ms), puis rejoué à l'écran.
// Bibliothèques dans js/vendor (chargées seulement si les dés 3D sont activés), gardées hors ligne par le service worker.
// Réglage : Menu ⋮ › Ambiance › Dés 3D (activé par défaut), mémorisé sur l'appareil.
import * as snd from './sound.js';

const KEY = 'whfrp4.dice3d';
let THREE, CANNON, RoomEnvironment;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let webgl = null;
export function supported() {
  if (webgl == null) {
    try { const c = document.createElement('canvas'); webgl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { webgl = false; }
  }
  return webgl;
}
export const setting = () => localStorage.getItem(KEY) !== 'off';
export const setSetting = (on) => { localStorage.setItem(KEY, on ? 'on' : 'off'); if (on) preload(); };
export const enabled = () => setting() && supported() && !reducedMotion();
// Dés que l'on sait dessiner : d4, d6, d8, d10 (et dizaines du d100), d12, d20 ; au plus 6 à la fois
export const canRoll = (dice) => dice?.length > 0 && dice.length <= 6 && dice.every((d) => d.tens || [4, 6, 8, 10, 12, 20].includes(d.sides));

// Les bibliothèques (~1 Mo) : chargées une fois, en arrière-plan, pour que le premier lancer parte tout de suite
let loading = null;
export function preload() { return enabled() ? load() : Promise.resolve(false); }
function load() {
  loading ||= Promise.all([import('./vendor/three.module.min.js'), import('./vendor/cannon-es.js'), import('./vendor/RoomEnvironment.js')])
    .then(([t, c, r]) => { THREE = t; CANNON = c; RoomEnvironment = r.RoomEnvironment; return true; })
    .catch((e) => { loading = null; throw e; });
  return loading;
}

// ---------- Formes ----------
const SIZES = { 4: 1.45, 6: 1.25, 8: 1.3, 10: 1.05, 12: 1.1, 20: 1.25 };
const STYLE = { // jeu « Classique » : couleur du dé, des chiffres, des arêtes, pour chaque dé
  4: ['#2f6b46', '#f3e6cb', 'rgba(0,20,8,.5)'],
  6: ['#ece0c4', '#2a1e16', 'rgba(80,60,30,.4)'],
  8: ['#2f5d7c', '#f3e6cb', 'rgba(0,10,25,.5)'],
  10: ['#7d1616', '#f3e6cb', 'rgba(30,0,0,.55)'],
  tens: ['#c99a3e', '#2a1407', 'rgba(70,40,10,.55)'],
  12: ['#6b4a2b', '#f3e6cb', 'rgba(30,15,5,.5)'],
  20: ['#1f1b19', '#ebc675', 'rgba(0,0,0,.6)'],
};
// Matières et jeux de dés prêts à l'emploi (Menu ⋮ › Ambiance › Mes dés ; choix gardé dans le personnage : c.dice3d)
export const MATS = { smooth: 'Lisse', marble: 'Marbre', wood: 'Bois', bone: 'Os', stone: 'Pierre', warp: 'Malepierre', metal: 'Métal', resin: 'Résine translucide', glass: 'Verre' };
export const SETS = [
  { set: 'classic', name: 'Classique', mat: 'smooth' }, // une couleur par sorte de dé
  { set: 'morr', name: 'Os de Morr', mat: 'bone', body: '#e3d3ab', ink: '#2b1b10' },
  { set: 'warp', name: 'Jade de Ghyran', mat: 'resin', body: '#2e8a38', ink: '#d2ff70', glow: true },
  { set: 'male', name: 'Malepierre', mat: 'warp', body: '#1e261b', ink: '#b8ff4c', glow: true }, // pierre du Chaos : noire, veinée de vert qui luit
  { set: 'dwarf', name: 'Laiton nain', mat: 'metal', body: '#d6a94c', ink: '#2a1606' },
  { set: 'sigmar', name: 'Verre de Sigmar', mat: 'glass', body: '#6f9cc4', ink: '#f6c650' },
  { set: 'khorne', name: 'Sang de Khorne', mat: 'resin', body: '#7c0d0d', ink: '#f2dca2' },
  { set: 'athel', name: "Bois d'Athel Loren", mat: 'wood', body: '#7a4a22', ink: '#f3e6cb' },
  { set: 'tilea', name: 'Marbre de Tilée', mat: 'marble', body: '#ebe5d8', ink: '#2a2420' },
  { set: 'karak', name: 'Pierre de Karak', mat: 'stone', body: '#6a6762', ink: '#efe6cf' },
];
export const defaultLook = () => ({ ...SETS[0] });

const hexRgb = (h) => { const n = parseInt(String(h || '#888888').slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
// Apparence d'un dé : matière, couleurs (le d100 peut avoir des dizaines d'une autre couleur)
function styleFor(key, look) {
  const l = look && MATS[look.mat] ? look : defaultLook();
  const tens = key === 'tens';
  let body = l.body, ink = l.ink, edge;
  if (tens && l.tensBody) { body = l.tensBody; ink = l.tensInk || ink; }
  if (!body) { [body, , edge] = STYLE[key]; ink ||= STYLE[key][1]; } // Classique : la couleur de chaque dé
  else if (!ink) ink = lum(hexRgb(body)) > 0.5 ? '#2a1e16' : '#f3e6cb';
  if (!edge) { const c = mix(hexRgb(body), [0, 0, 0], 0.6); edge = l.mat === 'glass' ? `rgba(${mix(hexRgb(body), [20, 40, 70], 0.5).map(Math.round).join(',')},.7)` : `rgba(${c.map(Math.round).join(',')},.55)`; }
  return { mat: l.mat, body, ink, edge, glow: !!l.glow, classic: !l.body && !(tens && l.tensBody) };
}

function shapeVerts(sides) {
  const v3 = (a) => new THREE.Vector3(...a);
  const uniq = (geo) => {
    const a = geo.attributes.position, pts = Array.from({ length: a.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(a, i));
    return pts.filter((p, i) => pts.findIndex((q) => q.distanceToSquared(p) < 1e-8) === i);
  };
  if (sides === 4) return [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(v3);
  if (sides === 6) return [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => v3([x, y, z]))));
  if (sides === 8) return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v3);
  if (sides === 12) return uniq(new THREE.DodecahedronGeometry(1, 0));
  if (sides === 20) return uniq(new THREE.IcosahedronGeometry(1, 0));
  // d10 : trapézoèdre pentagonal, anneau en zigzag (hauteur calculée pour des faces planes) et deux pointes
  const c = Math.cos(Math.PI / 5), zig = (1 - c) / (1 + c), V = [];
  for (let i = 0; i < 10; i++) { const b = i * Math.PI / 5; V.push(new THREE.Vector3(Math.cos(b), i % 2 ? -zig : zig, Math.sin(b))); }
  return [...V, v3([0, 1, 0]), v3([0, -1, 0])];
}

// Faces d'un polyèdre convexe : plans qui laissent tous les sommets du même côté ; sommets en sens trigonométrique vus de dehors
function hullFaces(V) {
  const planes = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    const n = new THREE.Vector3().subVectors(V[j], V[i]).cross(new THREE.Vector3().subVectors(V[k], V[i]));
    if (n.lengthSq() < 1e-10) continue;
    n.normalize();
    let d = n.dot(V[i]); if (d < 0) { n.negate(); d = -d; }
    if (V.some((v) => n.dot(v) > d + 1e-5) || planes.some((p) => p.n.dot(n) > 0.9999)) continue;
    planes.push({ n, d });
  }
  return planes.map(({ n, d }) => {
    const idx = V.map((v, i) => i).filter((i) => Math.abs(n.dot(V[i]) - d) < 1e-5);
    const c = idx.reduce((s, i) => s.add(V[i]), new THREE.Vector3()).divideScalar(idx.length);
    const u = V[idx[0]].clone().sub(c).normalize(), w = n.clone().cross(u);
    const ang = (i) => { const p = V[i].clone().sub(c); return Math.atan2(p.dot(w), p.dot(u)); };
    idx.sort((a, b) => ang(a) - ang(b));
    return { idx, n, c };
  });
}

// Rotations qui laissent le dé identique à lui-même (12 pour le d4… 60 pour le d12 et le d20)
function rotations(V) {
  const a = V[0], b = V.find((v) => Math.abs(v.clone().normalize().dot(a.clone().normalize())) < 0.99);
  const frame = (p, q) => { const x = p.clone().normalize(), z = p.clone().cross(q).normalize(); return new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z); };
  const inv = frame(a, b).invert(), out = [];
  for (const a2 of V) for (const b2 of V) {
    if (a2 === b2 || Math.abs(a2.length() - a.length()) > 1e-4 || Math.abs(b2.length() - b.length()) > 1e-4 || Math.abs(a2.dot(b2) - a.dot(b)) > 1e-4) continue;
    const q = new THREE.Quaternion().setFromRotationMatrix(frame(a2, b2).multiply(inv));
    if (!V.every((v) => { const w = v.clone().applyQuaternion(q); return V.some((u) => u.distanceToSquared(w) < 1e-6); })) continue;
    if (!out.some((o) => Math.abs(o.dot(q)) > 0.9999)) out.push(q);
  }
  return out;
}

// La forme d'un dé, construite une fois : géométrie, valeurs, symétries, dessin de chaque face, forme pour la physique
const SHAPES = {};
function dieShape(key) {
  if (SHAPES[key]) return SHAPES[key];
  const tens = key === 'tens', sides = tens ? 10 : key, n = sides, zero = sides === 10;
  let V = shapeVerts(sides);
  const r = Math.max(...V.map((v) => v.length()));
  V = V.map((v) => v.multiplyScalar(SIZES[sides] / r));
  const faces = hullFaces(V);
  // Direction de lecture : la face du dessus ; le d4 se lit en bas (la face posée sur la table)
  const read = sides === 4 ? faces.map((f) => f.n.clone().negate()) : faces.map((f) => f.n);
  // Valeurs : faces opposées qui font n + 1 (0–9 pour le d10)
  const vals = new Array(read.length).fill(0);
  let lo = 1, hi = n;
  read.forEach((d, i) => {
    if (vals[i]) return;
    const o = read.findIndex((e, j) => !vals[j] && j !== i && e.dot(d) < -0.999);
    vals[i] = lo++; if (o >= 0) vals[o] = hi--;
  });
  if (zero) vals.forEach((v, i) => (vals[i] = v - 1));
  const label = (v) => (tens ? String(v * 10).padStart(2, '0') : String(v));

  const pos = [], nor = [], uv = [], ups = [], draws = [];
  faces.forEach((f, fi) => {
    const P = f.idx.map((i) => V[i]), nrm = f.n, c = f.c, k = P.length;
    // axe « haut » du dessin : de la ceinture vers la pointe (d10), vers un bord (carrés), vers un sommet (le reste)
    let up, apex = 0;
    if (sides === 10) { apex = P.reduce((b, p, i) => (p.distanceTo(c) > P[b].distanceTo(c) ? i : b), 0); up = P[apex].clone().sub(P[(apex + 2) % 4]); }
    else if (k === 4) up = P[0].clone().add(P[1]).multiplyScalar(0.5).sub(c);
    else up = P[0].clone().sub(c);
    up.normalize(); ups.push(up);
    const right = up.clone().cross(nrm);
    const q = P.map((p) => { const d = p.clone().sub(c); return [d.dot(right), d.dot(up)]; });
    const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]);
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const m = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
    const toUV = ([x, y]) => [0.5 + (x - cx) / m * 0.48, 0.5 + (y - cy) / m * 0.48];
    const U = q.map(toUV), C = toUV([0, 0]);
    for (let i = 1; i < k - 1; i++) for (const j of [0, i, i + 1]) { pos.push(P[j].x, P[j].y, P[j].z); nor.push(nrm.x, nrm.y, nrm.z); uv.push(...U[j]); }
    let marks;
    if (sides === 4) {
      // le long de chaque arête, la valeur de la face voisine, pied du chiffre vers l'arête :
      // posé sur une face, les trois faces visibles montrent la même valeur en bas
      marks = f.idx.map((vi, j) => {
        const vj = f.idx[(j + 1) % k], g = faces.findIndex((h, hi2) => hi2 !== fi && h.idx.includes(vi) && h.idx.includes(vj));
        const mid = [(U[j][0] + U[(j + 1) % k][0]) / 2, (U[j][1] + U[(j + 1) % k][1]) / 2];
        return { text: String(vals[g]), at: [C[0] + (mid[0] - C[0]) * 0.5, C[1] + (mid[1] - C[1]) * 0.5], toward: C, scale: 0.7 };
      });
    } else {
      const v = vals[fi];
      let at = C;
      if (sides === 10) { // chiffre dans la partie large de la face, comme sur un vrai d10
        const s = [(U[(apex + 1) % 4][0] + U[(apex + 3) % 4][0]) / 2, (U[(apex + 1) % 4][1] + U[(apex + 3) % 4][1]) / 2];
        at = [s[0] * 0.74 + U[apex][0] * 0.26, s[1] * 0.74 + U[apex][1] * 0.26];
      }
      marks = [{ text: label(v), at, scale: 1, pips: sides === 6 ? v : 0, under: !tens && (v === 6 || v === 9) && n > 6 }];
    }
    draws.push({ U, C, marks });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  let o = 0; faces.forEach((f, i) => { const cnt = (f.idx.length - 2) * 3; g.addGroup(o, cnt, i); o += cnt; });
  return (SHAPES[key] = {
    key, sides, zero, read, vals, sym: rotations(V), g, ups, draws, verts: V, normals: faces.map((f) => f.n),
    rest: faces[0].n.dot(faces[0].c), // hauteur du centre quand le dé est posé à plat
    cverts: V.map((v) => new CANNON.Vec3(v.x, v.y, v.z)), cfaces: faces.map((f) => f.idx),
  });
}

// Un dé prêt à dessiner : sa forme et ses matières (une par face) pour une apparence ; les derniers servis restent en mémoire
const TYPES = new Map();
function dieType(key, look) {
  const st = styleFor(key, look), id = `${key}|${JSON.stringify(st)}`;
  if (TYPES.has(id)) { const t = TYPES.get(id); TYPES.delete(id); TYPES.set(id, t); return t; }
  const sh = dieShape(key);
  const t = { ...sh, mats: sh.draws.map((d, i) => faceMaterial(sh.sides, st, d, i)) };
  TYPES.set(id, t);
  if (TYPES.size > 28) { const [old, o] = TYPES.entries().next().value; TYPES.delete(old); o.mats.forEach((m) => { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }); }
  return t;
}

function faceMaterial(sides, st, d, i) {
  const tex = (mode) => {
    const t = new THREE.CanvasTexture(faceCanvas(sides, st, d, i, mode));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const see = st.mat === 'glass' || st.mat === 'resin';
  const p = { map: tex('color') };
  if (st.glow || st.mat === 'warp') Object.assign(p, { emissiveMap: tex('glow'), emissive: new THREE.Color('#fff'), emissiveIntensity: 1.6 });
  else if (see) Object.assign(p, { emissive: new THREE.Color(st.body), emissiveIntensity: st.mat === 'glass' ? 0.04 : 0.18 }); // éclairé de l'intérieur
  // résine et verre : légèrement transparents (l'appli se devine au travers), faces avant seulement (pas de chiffres à l'envers vus au travers)
  if (see) Object.assign(p, { transparent: true, side: THREE.FrontSide });
  const M = {
    smooth: { roughness: sides === 20 ? 0.25 : 0.32, metalness: 0.08 },
    marble: { roughness: 0.16, metalness: 0, clearcoat: 0.6 },
    wood: { roughness: 0.62, metalness: 0 },
    bone: { roughness: 0.5, metalness: 0 },
    stone: { roughness: 0.85, metalness: 0 },
    warp: { roughness: 0.45, metalness: 0.1, clearcoat: 0.35 },
    metal: { roughness: 0.2, metalness: 1, envMapIntensity: 3.2 },
    resin: { roughness: 0.2, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.08, envMapIntensity: 0.9 },
    glass: { roughness: 0.15, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.05, envMapIntensity: 0.9 },
  }[st.mat];
  return 'clearcoat' in M ? new THREE.MeshPhysicalMaterial({ ...p, ...M }) : new THREE.MeshStandardMaterial({ ...p, ...M });
}

// Bruit doux (pour dessiner marbre, bois, os, pierre…), toujours le même pour une graine donnée
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => { let t = 0, a = 0.5, f = 1; for (let o = 0; o < 4; o++) { t += a * noise(x * f, y * f, s + o * 17); f *= 2; a *= 0.5; } return t / 0.9375; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Le fond d'une face dans sa matière (128 px, agrandi ensuite)
const WARP = [140, 255, 60]; // vert de la malepierre
const warpVein = (p, q, seed) => {
  const n = fbm(p * 1.4, q * 1.4, seed), w = Math.abs(Math.sin((p * 0.7 + q) * 1.8 + n * 8)), w2 = Math.abs(Math.sin((p - q * 0.5) * 2.6 + n * 6));
  return Math.min(1, Math.max(0, 1 - w * 9) + Math.max(0, 1 - w2 * 14) * 0.6 + Math.max(0, n - 0.72) * 2);
};
// mask : seulement ce qui luit (veines de malepierre), sur fond noir
function matCanvas(mat, body, seed, mask = false) {
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'), img = x.createImageData(N, N), D = img.data, c = hexRgb(body);
  const dark = mix(c, [0, 0, 0], 0.55), light = mix(c, [255, 255, 255], 0.45);
  const vein = lum(c) > 0.5 ? mix(c, [60, 58, 60], 0.75) : light;
  const ox = hash(seed, 1, 9) * 10, oy = hash(seed, 2, 9) * 10;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const p = i / N * 4 + ox, q = j / N * 4 + oy;
    let col = c, a = 1;
    if (mat === 'warp') {
      const v = warpVein(p, q, seed), n = fbm(p * 3, q * 3, seed + 4);
      col = mask ? WARP.map((k) => k * v) : mix(mix(dark, light, n * 0.45), WARP, v * 0.85);
    } else if (mat === 'marble') {
      const n = fbm(p * 1.3, q * 1.3, seed), w = Math.abs(Math.sin((p + q * 0.6) * 1.6 + n * 7));
      col = mix(mix(c, light, n * 0.25), vein, Math.min(1, Math.max(0, 1 - w * 4) * 0.85 + Math.max(0, 1 - w * 12) * 0.4));
    } else if (mat === 'wood') {
      const r = Math.hypot(p - ox - 6, (q - oy) * 0.18) * 5 + fbm(p, q * 3, seed) * 2.5, f = r - Math.floor(r);
      const ring = smooth(0, 0.18, f) * (1 - smooth(0.55, 1, f));
      col = mix(mix(c, light, 0.12), mix(c, [0, 0, 0], 0.72), (1 - ring) * 0.6 + fbm(p * 0.4, q * 24, seed + 3) * 0.3);
    } else if (mat === 'bone') {
      const n = fbm(p * 1.8, q * 1.8, seed);
      col = mix(c, mix(c, [120, 90, 50], 0.6), n * 0.4);
      if (noise(p * 28, q * 28, seed + 5) > 0.93) col = mix(col, dark, 0.35);
    } else if (mat === 'stone') {
      const n = fbm(p * 2.5, q * 2.5, seed), g = noise(p * 36, q * 36, seed + 7);
      col = mix(dark, light, n * 0.7 + 0.1);
      col = g > 0.82 ? mix(col, light, 0.5) : g < 0.12 ? mix(col, dark, 0.5) : mix(col, c, 0.4);
    } else if (mat === 'metal') {
      col = mix(c, light, fbm(p * 0.5, q * 26, seed) * 0.3);
    } else if (mat === 'resin' || mat === 'glass') { // volutes légères dans la masse
      const n = fbm(p * 0.9, q * 0.9, seed), s = Math.abs(Math.sin(p * 1.2 + n * 5));
      col = mix(c, light, (1 - s) * (mat === 'glass' ? 0.1 : 0.16));
    }
    const k = (j * N + i) * 4;
    D[k] = col[0]; D[k + 1] = col[1]; D[k + 2] = col[2]; D[k + 3] = a * 255;
  }
  x.putImageData(img, 0, 0);
  return cv;
}

// Dessin d'une face : fond, arêtes, chiffres ; mode « glow » : seulement les chiffres, en blanc sur noir (chiffres lumineux)
function faceCanvas(sides, st, d, fi, mode) {
  const { U, C, marks } = d;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const x = cv.getContext('2d'), px = ([u, v]) => [u * S, (1 - v) * S];
  const [gx, gy] = px(C);
  const glow = mode === 'glow', ink = st.ink;
  if (glow) {
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
    if (st.mat === 'warp') x.drawImage(matCanvas('warp', st.body, sides * 31 + fi, true), 0, 0, S, S);
    if (!st.glow) return cv; // seulement les veines
  }
  else {
    if (st.mat === 'smooth') { x.fillStyle = st.body; x.fillRect(0, 0, S, S); }
    else { x.imageSmoothingQuality = 'high'; x.drawImage(matCanvas(st.mat, st.body, sides * 31 + fi), 0, 0, S, S); }
    const poly = (k) => { x.beginPath(); U.forEach((p, i) => { const [a, b] = px(p); (i ? x.lineTo : x.moveTo).call(x, gx + (a - gx) * k, gy + (b - gy) * k); }); x.closePath(); };
    if (st.mat === 'glass' || st.mat === 'resin') {
      const glass = st.mat === 'glass', c = hexRgb(st.body), rgb = (v, a) => `rgba(${v.map(Math.round).join(',')},${a})`;
      const deep = glass ? mix(c, [5, 20, 55], 0.72) : mix(c, [0, 0, 0], 0.55), core = mix(c, [255, 255, 255], glass ? 0.3 : 0.3);
      const grd = x.createRadialGradient(gx, gy, 4, gx, gy, S * 0.62);
      grd.addColorStop(0, rgb(core, glass ? 0.5 : 0.75)); grd.addColorStop(0.4, rgb(c, 0)); grd.addColorStop(1, rgb(deep, glass ? 1 : 0.85));
      x.fillStyle = grd; x.fillRect(0, 0, S, S);
      if (glass) { poly(0.7); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 2.5; x.stroke(); } // arête vue au travers
      const sh = x.createLinearGradient(0, 0, S, S); // éclat
      sh.addColorStop(0.28, 'rgba(255,255,255,0)'); sh.addColorStop(0.36, `rgba(255,255,255,${glass ? 0.3 : 0.14})`); sh.addColorStop(0.44, 'rgba(255,255,255,0)');
      x.fillStyle = sh; x.fillRect(0, 0, S, S);
      // transparence : plus forte au centre de la face, presque opaque vers les bords ; arêtes et chiffres restent pleins (dessinés après)
      const al = x.createRadialGradient(gx, gy, 4, gx, gy, S * 0.6);
      al.addColorStop(0, `rgba(0,0,0,${glass ? 0.5 : 0.66})`); al.addColorStop(1, `rgba(0,0,0,${glass ? 0.88 : 0.94})`);
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = al; x.fillRect(0, 0, S, S);
      x.globalCompositeOperation = 'source-over';
    } else {
      const grd = x.createRadialGradient(gx, gy, 10, gx, gy, S * 0.6);
      grd.addColorStop(0, 'rgba(255,255,255,.10)'); grd.addColorStop(1, 'rgba(0,0,0,.14)');
      x.fillStyle = grd; x.fillRect(0, 0, S, S);
    }
    poly(1);
    x.strokeStyle = st.edge; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke();
  }
  // rayon du cercle inscrit (en pixels) : donne la taille des chiffres
  const P = U.map(px);
  const inr = Math.min(...P.map((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs((gx - a[0]) * dy - (gy - a[1]) * dx) / Math.hypot(dx, dy); }));
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const m of marks) {
    const [lx, ly] = px(m.at);
    if (m.pips) {
      const g = inr * 0.52, r = inr * 0.17;
      const L = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
        5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[m.pips];
      x.fillStyle = m.pips === 1 && st.classic && !glow ? '#8c1c1c' : ink;
      const ring = !glow && (st.mat === 'glass' || st.mat === 'resin');
      if (ring) { x.strokeStyle = lum(hexRgb(st.ink)) > 0.5 ? 'rgba(20,10,5,.7)' : 'rgba(255,250,240,.7)'; x.lineWidth = Math.max(3, r * 0.35); }
      for (const [a, b] of L) { x.beginPath(); x.arc(lx + a * g, ly + b * g, m.pips === 1 ? r * 1.5 : r, 0, 7); if (ring) x.stroke(); x.fill(); }
      continue;
    }
    const fs = sides === 10 ? (m.text.length > 1 ? 54 : 70) : inr * (m.text.length > 1 ? 0.95 : 1.15) * m.scale;
    x.save(); x.translate(lx, ly);
    if (m.toward) { const [tx, ty] = px(m.toward); x.rotate(Math.atan2(tx - lx, -(ty - ly))); }
    x.font = `900 ${Math.round(fs)}px Cinzel, Georgia, serif`;
    if (!glow && (st.mat === 'glass' || st.mat === 'resin')) {
      x.strokeStyle = lum(hexRgb(st.ink)) > 0.5 ? 'rgba(20,10,5,.7)' : 'rgba(255,250,240,.7)';
      x.lineWidth = Math.max(3, fs * 0.09); x.lineJoin = 'round'; x.strokeText(m.text, 0, fs * 0.04);
    }
    x.fillText(m.text, 0, fs * 0.04);
    if (m.under && sides === 10) { x.beginPath(); x.arc(fs * 0.42, fs * 0.3, fs * 0.08, 0, 7); x.fill(); } // « 6. » et « 9. »
    else if (m.under) x.fillRect(-fs * 0.22, fs * 0.46, fs * 0.44, Math.max(4, fs * 0.08));
    x.restore();
  }
  return cv;
}

// ---------- Scène (créée au premier lancer) ----------
let renderer, scene, camera, sun, floor, layer, hint, shown = [];
let bounds = { x: 5, zMin: -5, zMax: 5 };
const draw = () => renderer.render(scene, camera);

// Scène éclairée (reflets d'une pièce, lumière chaude d'en haut), pour le lancer et pour l'aperçu
function stage(r) {
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  const sc = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(r);
  sc.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  sc.environmentIntensity = 0.55;
  sc.add(new THREE.HemisphereLight(0xfff0d8, 0x2a160e, 0.8));
  const sn = new THREE.DirectionalLight(0xffe2b8, 2.4);
  sn.position.set(-6, 20, 7);
  sc.add(sn);
  return { scene: sc, sun: sn };
}

function setup() {
  if (renderer) return;
  // Calque plein écran : une <dialog> ouverte en modale passe au-dessus de la fenêtre de lancer
  layer = document.createElement('dialog');
  layer.className = 'dice3d';
  layer.innerHTML = '<div class="d3-hint" hidden>Un dé est cassé : tape sur la table</div>';
  hint = layer.querySelector('.d3-hint');
  document.body.append(layer);
  // après l'arrêt, toucher l'écran fait disparaître les dés tout de suite ; Échap ne coupe pas un lancer en cours
  layer.addEventListener('pointerdown', () => { if (!busy) layer.close(); });
  layer.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  layer.prepend(renderer.domElement);
  ({ scene, sun } = stage(renderer));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);
  camera = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
}

function layout() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // le plus petit côté de l'écran fait ~11 unités (un dé en fait ~2,4)
  const d = 11 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect));
  const tilt = THREE.MathUtils.degToRad(22);
  camera.position.set(0, d * Math.cos(tilt), d * Math.sin(tilt));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // bords visibles de la table : murs invisibles
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const at = (nx, ny) => { ray.setFromCamera(new THREE.Vector2(nx, ny), camera); return ray.ray.intersectPlane(plane, hit).clone(); };
  const bl = at(-1, -1), tl = at(-1, 1);
  bounds = { x: Math.min(Math.abs(bl.x) - 1.2, 12), zMin: Math.max(tl.z + 1.2, -10), zMax: bl.z - 1.2 };
}

// ---------- Physique ----------
const HZ = 60, SUB = 2, G = 55;
function simulate(types) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0) });
  world.allowSleep = true;
  const mDie = new CANNON.Material(), mFloor = new CANNON.Material(), mWall = new CANNON.Material();
  world.addContactMaterial(new CANNON.ContactMaterial(mDie, mFloor, { friction: 0.35, restitution: 0.3 }));
  world.addContactMaterial(new CANNON.ContactMaterial(mDie, mWall, { friction: 0, restitution: 0.55 }));
  // presque pas de frottement entre dés : un dé qui en touche un autre glisse au lieu de rester appuyé
  world.addContactMaterial(new CANNON.ContactMaterial(mDie, mDie, { friction: 0.01, restitution: 0.45 }));
  const wall = (pos, rotY, mat, rotX = 0) => {
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), material: mat });
    b.position.set(...pos); b.quaternion.setFromEuler(rotX, rotY, 0); world.addBody(b);
  };
  wall([0, 0, 0], 0, mFloor, -Math.PI / 2);
  wall([-bounds.x, 0, 0], Math.PI / 2, mWall);
  wall([bounds.x, 0, 0], -Math.PI / 2, mWall);
  wall([0, 0, bounds.zMin], 0, mWall);
  wall([0, 0, bounds.zMax], Math.PI, mWall);

  const side = Math.random() < 0.5 ? -1 : 1, hits = [], frames = [];
  const bodies = types.map((t, i) => {
    const b = new CANNON.Body({ mass: 1, material: mDie, shape: new CANNON.ConvexPolyhedron({ vertices: t.cverts, faces: t.cfaces.map((f) => [...f]) }),
      linearDamping: 0.1, angularDamping: { 12: 0.1, 20: 0.12 }[t.sides] || 0.05, sleepSpeedLimit: 0.12, sleepTimeLimit: 0.3 });
    // départ : en coin pour 1 ou 2 dés ; à partir de 3, en rangées de 3 et en escalier dans l'air (aucun ne touche un autre)
    const many = types.length > 2, col = i % 3, row = Math.floor(i / 3), cols = Math.min(3, types.length);
    if (many) b.position.set(-bounds.x + 2 + (col + 0.5) * (2 * bounds.x - 4) / cols, 3 + col * 2 + row + Math.random() * 0.5, bounds.zMax - 2 - row * 2.6 - Math.random() * 0.4);
    else b.position.set(side * Math.max(0, bounds.x - 1.8 - i * 2.4), 3 + Math.random() * 2 + i * 0.6, bounds.zMax - 2 - Math.random() * 0.5);
    b.quaternion.setFromEuler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3);
    const sp = many ? 0.6 : 1;
    b.velocity.set(many ? (Math.random() - 0.5) * 6 : -side * (8 + Math.random() * 6), 2 + Math.random() * 3, -sp * (7 + Math.random() * 6));
    b.angularVelocity.set((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 70);
    let last = -10;
    b.addEventListener('collide', (e) => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (v > 1.2 && frames.length - last > 3) { hits.push({ f: frames.length, v, die: e.body.mass > 0 }); last = frames.length; }
    });
    world.addBody(b);
    return b;
  });
  const snap = () => frames.push(bodies.map((b) => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]));
  snap();
  // face lue de chaque dé ; « à plat » = à 4° près et posé sur la table (sinon il est cassé : appuyé sur un autre dé ou un bord)
  const q = new THREE.Quaternion();
  const reading = (b, i) => {
    q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    let best = 0, dot = -2;
    types[i].read.forEach((n, f) => { const d = n.clone().applyQuaternion(q).y; if (d > dot) { dot = d; best = f; } });
    return { face: best, ok: dot > 0.9975 && Math.abs(b.position.y - types[i].rest) < 0.06 };
  };
  let still = 0, slow = HZ * 3;
  const knocks = [];
  while (frames.length < HZ * 12) {
    // après 3 s, on freine de plus en plus : un dé qui roule sans fin finit par se poser
    if (frames.length > slow) bodies.forEach((b) => { b.angularDamping = Math.min(0.45, b.angularDamping + 0.006); b.linearDamping = Math.min(0.6, b.linearDamping + 0.01); });
    for (let s = 0; s < SUB; s++) world.step(1 / (HZ * SUB));
    snap();
    // arrêté = tous les dés presque immobiles pendant 6 images
    const calm = bodies.every((b) => b.sleepState === CANNON.Body.SLEEPING || (b.velocity.lengthSquared() < 0.01 && b.angularVelocity.lengthSquared() < 0.02));
    if (!calm) { still = 0; continue; }
    if (++still <= 6) continue;
    // un dé est cassé : le joueur donnera un coup sur la table (la lecture attend son toucher ici) et tous les dés sautent
    if (bodies.every((b, i) => reading(b, i).ok) || knocks.length >= 3) break;
    knocks.push(frames.length - 1); still = 0; slow = frames.length + HZ;
    bodies.forEach((b) => {
      b.wakeUp(); b.angularDamping = 0.1; b.linearDamping = 0.1;
      b.velocity.set((Math.random() - 0.5) * 7, 6 + Math.random() * 2, (Math.random() - 0.5) * 7);
      b.angularVelocity.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 16);
    });
  }
  return { ...trim(frames, hits, knocks), landed: bodies.map(reading) };
}
// Retire les images où plus rien ne bouge (avant chaque coup et à la fin) : le résultat s'affiche dès l'arrêt visible
function trim(frames, hits, knocks) {
  const moved = (a, b) => a.some((p, d) => { const e = b[d]; return Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) > 0.004 || Math.abs(p[3] - e[3]) + Math.abs(p[4] - e[4]) + Math.abs(p[5] - e[5]) + Math.abs(p[6] - e[6]) > 0.003; });
  const out = [], map = [], nk = [];
  let start = 0;
  for (const end of [...knocks, frames.length - 1]) {
    let last = end;
    while (last > start && !moved(frames[last - 1], frames[last])) last--;
    last = Math.min(end, last + 2);
    for (let i = start; i <= end; i++) { if (i <= last) out.push(frames[i]); map[i] = out.length - 1; }
    out[out.length - 1] = frames[end];
    if (end !== frames.length - 1) nk.push(out.length - 1);
    start = end + 1;
  }
  return { frames: out, knocks: nk, hits: hits.map((h) => ({ ...h, f: map[Math.min(h.f, frames.length - 1)] })).filter((h, i, a) => !i || h.f !== a[i - 1].f) };
}
// On préfère un lancer sans dé cassé (calcul refait, invisible) ; au bout de ~250 ms, celui qui demande le moins de coups
function throwDice(types) {
  const t0 = performance.now();
  let best = null, sim;
  for (let k = 0; k < 8; k++) {
    sim = simulate(types);
    if (sim.landed.every((l) => l.ok)) {
      if (!sim.knocks.length) return sim;
      if (!best || sim.knocks.length < best.knocks.length) best = sim;
    }
    if (best && performance.now() - t0 > 250) break;
  }
  return best || sim;
}
// rotation de symétrie qui amène la valeur voulue là où la physique a posé la face lue
function offsetFor(t, value, landedFace) {
  const from = t.vals.indexOf(value), to = t.read[landedFace];
  return t.sym.find((q) => t.read[from].clone().applyQuaternion(q).dot(to) > 0.999) || t.sym[0];
}

// ---------- Lecture du lancer ----------
let qa, qb;
function pose(sim, meshes, offsets, f) {
  const i = Math.min(Math.floor(f), sim.frames.length - 1), j = Math.min(i + 1, sim.frames.length - 1), a = f - i;
  meshes.forEach((m, d) => {
    const s = sim.frames[i][d], e = sim.frames[j][d];
    m.position.set(s[0] + (e[0] - s[0]) * a, s[1] + (e[1] - s[1]) * a, s[2] + (e[2] - s[2]) * a);
    qa.set(s[3], s[4], s[5], s[6]); qb.set(e[3], e[4], e[5], e[6]);
    m.quaternion.slerpQuaternions(qa, qb, a).multiply(offsets[d]);
  });
}

// Toucher pendant le lancer : passe à la fin ; dé cassé : toucher la table la fait trembler
function play(sim, meshes, offsets) {
  return new Promise((done) => {
    let t0 = 0, h = 0, k = 0, skip = false, waiting = null;
    const end = sim.frames.length - 1;
    const onTap = (e) => {
      e.preventDefault();
      if (waiting) { const go = waiting; waiting = null; go(); } else skip = true;
    };
    layer.addEventListener('pointerdown', onTap);
    const knock = () => {
      hint.hidden = true;
      layer.animate([{ transform: 'none' }, { transform: 'translate(-7px,5px)' }, { transform: 'translate(6px,-4px)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
      snd.thump();
      navigator.vibrate?.(70);
    };
    const finish = () => { layer.removeEventListener('pointerdown', onTap); hint.hidden = true; pose(sim, meshes, offsets, end); draw(); done(); };
    const tick = (now) => {
      if (!layer.open) { finish(); return; }
      if (skip) { finish(); return; }
      t0 ||= now;
      const f = (now - t0) / 1000 * HZ;
      if (k < sim.knocks.length && f >= sim.knocks[k]) {
        pose(sim, meshes, offsets, sim.knocks[k]); draw();
        hint.hidden = false;
        new Promise((go) => { waiting = go; }).then(() => {
          if (!skip) knock();
          t0 = performance.now() - sim.knocks[k++] / HZ * 1000;
          requestAnimationFrame(tick);
        });
        return;
      }
      pose(sim, meshes, offsets, f); draw();
      while (h < sim.hits.length && sim.hits[h].f <= f) { const x = sim.hits[h++]; snd.hit(x.v, x.die); }
      if (f < end) requestAnimationFrame(tick); else finish();
    };
    requestAnimationFrame(tick);
  });
}

// ---------- Arrivée : les dés volent jusqu'à leur case dans la fenêtre, puis y restent en image ----------
// Orientation d'arrivée : le dé garde sa face du dessus et tourne sur lui-même pour que le chiffre se lise droit
function uprightQ(t, q, value) {
  const Y = new THREE.Vector3(0, 1, 0);
  let a;
  if (t.sides === 4) { // le d4 se lit en bas : une face de côté tournée vers le joueur
    const side = t.normals.map((n) => n.clone().applyQuaternion(q)).filter((n) => n.y > -0.9)
      .reduce((b, n) => (Math.atan2(Math.abs(n.x), n.z) < Math.atan2(Math.abs(b.x), b.z) ? n : b));
    a = -Math.atan2(side.x, side.z);
  } else {
    const u = t.ups[t.vals.indexOf(value)].clone().applyQuaternion(q);
    a = Math.PI - Math.atan2(u.x, u.z); // haut du chiffre vers le haut de l'écran
  }
  return new THREE.Quaternion().setFromAxisAngle(Y, a).multiply(q);
}
// Position et taille pour que le dé tienne dans la case (rect, en pixels de l'écran)
function slotPose(t, q, rect, cr) {
  const ray = new THREE.Raycaster(), p = new THREE.Vector3(), w = new THREE.Vector3();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  let ax = cx, ay = cy, s = 0.3;
  for (let it = 0; it < 4; it++) {
    ray.setFromCamera(new THREE.Vector2((ax - cr.left) / cr.width * 2 - 1, -((ay - cr.top) / cr.height) * 2 + 1), camera);
    ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -t.rest * s), p);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const v of t.verts) {
      w.copy(v).multiplyScalar(s).applyQuaternion(q).add(p).project(camera);
      const x = cr.left + (w.x + 1) / 2 * cr.width, y = cr.top + (1 - w.y) / 2 * cr.height;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (it === 3) break;
    ax += cx - (x0 + x1) / 2; ay += cy - (y0 + y1) / 2; // le dessin du dé centré dans la case
    s *= Math.min(rect.width, rect.height) * FIT / Math.max(x1 - x0, y1 - y0);
  }
  return { p: p.clone(), s, q };
}
// le dé déborde un peu de sa case (chiffres plus lisibles) ; la photo prend ce débord
const FIT = 1.12, PAD = 0.16;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
function fly(meshes, types, values, els) {
  const cv = renderer.domElement, cr = cv.getBoundingClientRect();
  // sans l'animation d'entrée du dé dessiné (il arrive petit et tourné) : la case à sa vraie taille
  els.forEach((e) => { e.classList.add('d3'); e.style.visibility = 'hidden'; });
  // une animation qui change la taille ou la place d'une case (transform) est finie tout de suite ; l'ouverture de la carte (clip-path) continue
  document.getAnimations().forEach((an) => {
    const t = an.effect?.target;
    if (t instanceof Element && els.some((e) => t.contains(e)) && an.effect.getKeyframes().some((k) => 'transform' in k || 'scale' in k || 'translate' in k)) an.finish();
  });
  const rects = els.map((e) => e.getBoundingClientRect());
  if (rects.some((r) => r.width < 8 || r.bottom < 0 || r.top > innerHeight)) { els.forEach((e) => (e.style.visibility = '')); return Promise.resolve(false); }
  const from = meshes.map((m) => ({ p: m.position.clone(), q: m.quaternion.clone() }));
  const to = meshes.map((m, i) => slotPose(types[i], uprightQ(types[i], m.quaternion, values[i]), rects[i], cr));
  layer.classList.add('fly');
  const D = 620, GAP = 70, total = D + GAP * (meshes.length - 1);
  return new Promise((done) => {
    let t0 = 0;
    const tick = (now) => {
      t0 ||= now;
      const t = now - t0;
      meshes.forEach((m, i) => {
        const e = ease(Math.min(1, Math.max(0, (t - i * GAP) / D))), a = from[i], b = to[i];
        m.position.lerpVectors(a.p, b.p, e);
        m.position.y += Math.sin(Math.PI * e) * 2.2; // petit saut en l'air
        m.scale.setScalar(1 + (b.s - 1) * e);
        m.quaternion.slerpQuaternions(a.q, b.q, e);
      });
      floor.material.opacity = 0.45 * (1 - Math.min(1, t / total)); // l'ombre s'efface avec la table
      draw();
      if (t < total && layer.open) { requestAnimationFrame(tick); return; }
      // photo de chaque dé arrivé, prise sur l'image de l'écran, qui remplace le dé dessiné
      // en double définition au moins, pour une image nette
      floor.visible = false;
      if (renderer.getPixelRatio() < 2) renderer.setPixelRatio(2);
      draw();
      const k = cv.width / cr.width;
      els.forEach((e, i) => {
        const r = rects[i], c = document.createElement('canvas'), x = r.left - r.width * PAD, y = r.top - r.height * PAD, w = r.width * (1 + 2 * PAD), h = r.height * (1 + 2 * PAD);
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.style.inset = `${-PAD * 100}%`; c.style.width = c.style.height = `${(1 + 2 * PAD) * 100}%`;
        c.getContext('2d').drawImage(cv, (x - cr.left) * k, (y - cr.top) * k, w * k, h * k, 0, 0, c.width, c.height);
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', e.textContent.trim());
        e.replaceChildren(c);
        e.style.visibility = '';
      });
      floor.visible = true; floor.material.opacity = 0.45;
      done(true);
    };
    requestAnimationFrame(tick);
  });
}

// ---------- Lancer ----------
// dice : [{ sides: 4|6|8|10|12|20, value }] ; dizaines du d100 : { tens: true, value: 0–9 } ; d10 : 10 (ou 0) = face « 0 ».
// slots (facultatif) : appelé à l'arrêt des dés ; affiche le résultat et rend les cases des dés (un élément par dé, dans l'ordre).
// Les dés y volent puis y restent en image. Sans cases, le calque s'efface tout seul.
// Rend une promesse résolue à la fin.
let busy = false;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// look : l'apparence des dés (c.dice3d du personnage ; Classique sinon).
export async function roll(dice, slots, look) {
  if (busy || !canRoll(dice)) throw new Error('dice3d: lancer impossible');
  busy = true;
  try {
    await preload();
    setup();
    qa ||= new THREE.Quaternion(); qb ||= new THREE.Quaternion();
    layer.classList.remove('out', 'fly');
    if (!layer.open) layer.showModal();
    layout();
    const types = dice.map((d) => dieType(d.tens ? 'tens' : d.sides, look));
    const values = dice.map((d, i) => (types[i].zero ? (+d.value || 0) % 10 : +d.value));
    const sim = throwDice(types);
    shown.forEach((m) => scene.remove(m));
    shown = types.map((t) => { const m = new THREE.Mesh(t.g, t.mats); m.castShadow = true; scene.add(m); return m; });
    const offsets = types.map((t, i) => offsetFor(t, values[i], sim.landed[i].face));
    await play(sim, shown, offsets);
    snd.land(dice.length);
    if (slots) {
      await wait(200); // les dés restent un instant sur la table
      let els = null;
      try { els = await slots(); } catch { els = null; }
      els = els?.length === dice.length ? [...els] : null;
      els?.forEach((e) => { e.classList.add('d3'); e.style.visibility = 'hidden'; }); // les dés dessinés attendent les dés 3D
      await wait(260); // la carte du résultat s'ouvre, puis les dés y volent
      if (els && layer.open && await fly(shown, types, values, els)) { layer.close(); return; }
      els?.forEach((e) => { e.classList.remove('d3'); e.style.visibility = ''; });
    }
    // les dés restent un instant sous les yeux, puis le calque s'efface
    setTimeout(() => {
      layer.classList.add('out');
      setTimeout(() => { if (layer.classList.contains('out')) layer.close(); }, 350);
    }, 900);
  } finally {
    busy = false;
  }
}

// ---------- Aperçu (Mes dés) : quelques dés qui tournent sur eux-mêmes ----------
// canvas : où dessiner ; rend { set(look), stop() }.
export async function preview(canvas, look) {
  await load();
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const { scene: sc } = stage(r);
  const keys = [6, 'tens', 10, 20], cam = new THREE.PerspectiveCamera(30, 1, 0.5, 100);
  const meshes = keys.map((k, i) => {
    const m = new THREE.Mesh(dieShape(k).g, dieType(k, look).mats);
    m.position.set((i - (keys.length - 1) / 2) * 2.9, 0, 0);
    m.rotation.set(0.5 + i, i * 1.7, 0.3);
    sc.add(m);
    return m;
  });
  let run = true, last = 0;
  const size = () => {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 120;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    // tous les dés dans le cadre, quelle que soit la largeur
    const fit = Math.max(3.2 / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))), 12.6 / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
    cam.position.set(0, fit * 0.42, fit);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  };
  size();
  const tick = (now) => {
    if (!run) return;
    if (!canvas.isConnected) { stop(); return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    meshes.forEach((m, i) => { m.rotation.y += dt * (0.5 + i * 0.12); m.rotation.x += dt * (0.25 - i * 0.04); });
    if (canvas.clientWidth && Math.abs(canvas.clientWidth - r.domElement.width / r.getPixelRatio()) > 1) size();
    r.render(sc, cam);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const stop = () => { if (!run) return; run = false; sc.environment?.dispose(); r.dispose(); r.forceContextLoss(); };
  return { set: (l) => meshes.forEach((m, i) => { m.material = dieType(keys[i], l).mats; }), stop };
}
