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
export function preload() {
  if (!enabled()) return Promise.resolve(false);
  loading ||= Promise.all([import('./vendor/three.module.min.js'), import('./vendor/cannon-es.js'), import('./vendor/RoomEnvironment.js')])
    .then(([t, c, r]) => { THREE = t; CANNON = c; RoomEnvironment = r.RoomEnvironment; return true; })
    .catch((e) => { loading = null; throw e; });
  return loading;
}

// ---------- Formes ----------
const SIZES = { 4: 1.45, 6: 1.25, 8: 1.3, 10: 1.05, 12: 1.1, 20: 1.25 };
const STYLE = { // couleur du dé, des chiffres, des arêtes
  4: ['#2f6b46', '#f3e6cb', 'rgba(0,20,8,.5)'],
  6: ['#ece0c4', '#2a1e16', 'rgba(80,60,30,.4)'],
  8: ['#2f5d7c', '#f3e6cb', 'rgba(0,10,25,.5)'],
  10: ['#7d1616', '#f3e6cb', 'rgba(30,0,0,.55)'],
  tens: ['#c99a3e', '#2a1407', 'rgba(70,40,10,.55)'],
  12: ['#6b4a2b', '#f3e6cb', 'rgba(30,15,5,.5)'],
  20: ['#1f1b19', '#ebc675', 'rgba(0,0,0,.6)'],
};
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

// Un type de dé, construit une fois : géométrie, textures des faces, valeurs, symétries, forme pour la physique
const TYPES = {};
function dieType(key) {
  if (TYPES[key]) return TYPES[key];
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
  const [body, ink, edge] = STYLE[key];
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const pos = [], nor = [], uv = [], mats = [], ups = [];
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
    mats.push(new THREE.MeshStandardMaterial({ map: faceTexture(sides, body, ink, edge, U, C, marks, aniso), roughness: sides === 20 ? 0.25 : 0.32, metalness: 0.08 }));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  let o = 0; faces.forEach((f, i) => { const cnt = (f.idx.length - 2) * 3; g.addGroup(o, cnt, i); o += cnt; });
  return (TYPES[key] = {
    sides, zero, read, vals, sym: rotations(V), g, mats, ups, verts: V, normals: faces.map((f) => f.n),
    rest: faces[0].n.dot(faces[0].c), // hauteur du centre quand le dé est posé à plat
    cverts: V.map((v) => new CANNON.Vec3(v.x, v.y, v.z)), cfaces: faces.map((f) => f.idx),
  });
}

function faceTexture(sides, body, ink, edge, U, C, marks, aniso) {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const x = cv.getContext('2d'), px = ([u, v]) => [u * S, (1 - v) * S];
  x.fillStyle = body; x.fillRect(0, 0, S, S);
  const [gx, gy] = px(C), grd = x.createRadialGradient(gx, gy, 10, gx, gy, S * 0.6);
  grd.addColorStop(0, 'rgba(255,255,255,.10)'); grd.addColorStop(1, 'rgba(0,0,0,.14)');
  x.fillStyle = grd; x.fillRect(0, 0, S, S);
  x.beginPath(); U.forEach((p, i) => (i ? x.lineTo : x.moveTo).apply(x, px(p))); x.closePath();
  x.strokeStyle = edge; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke();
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
      x.fillStyle = m.pips === 1 ? '#8c1c1c' : ink;
      for (const [a, b] of L) { x.beginPath(); x.arc(lx + a * g, ly + b * g, m.pips === 1 ? r * 1.5 : r, 0, 7); x.fill(); }
      continue;
    }
    const fs = sides === 10 ? (m.text.length > 1 ? 54 : 70) : inr * (m.text.length > 1 ? 0.95 : 1.15) * m.scale;
    x.save(); x.translate(lx, ly);
    if (m.toward) { const [tx, ty] = px(m.toward); x.rotate(Math.atan2(tx - lx, -(ty - ly))); }
    x.font = `900 ${Math.round(fs)}px Cinzel, Georgia, serif`;
    x.fillText(m.text, 0, fs * 0.04);
    if (m.under && sides === 10) { x.beginPath(); x.arc(fs * 0.42, fs * 0.3, fs * 0.08, 0, 7); x.fill(); } // « 6. » et « 9. »
    else if (m.under) x.fillRect(-fs * 0.22, fs * 0.46, fs * 0.44, Math.max(4, fs * 0.08));
    x.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
  return tex;
}

// ---------- Scène (créée au premier lancer) ----------
let renderer, scene, camera, sun, floor, layer, hint, shown = [];
let bounds = { x: 5, zMin: -5, zMax: 5 };
const draw = () => renderer.render(scene, camera);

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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  layer.prepend(renderer.domElement);
  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x2a160e, 0.8));
  sun = new THREE.DirectionalLight(0xffe2b8, 2.4);
  sun.position.set(-6, 20, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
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
export async function roll(dice, slots) {
  if (busy || !canRoll(dice)) throw new Error('dice3d: lancer impossible');
  busy = true;
  try {
    await preload();
    setup();
    qa ||= new THREE.Quaternion(); qb ||= new THREE.Quaternion();
    layer.classList.remove('out', 'fly');
    if (!layer.open) layer.showModal();
    layout();
    const types = dice.map((d) => dieType(d.tens ? 'tens' : d.sides));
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
