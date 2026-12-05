// Images, croquis et carte du journal — pensé pour jouer SANS RÉSEAU.
// Tout est d'abord rangé sur l'appareil (IndexedDB) : rien n'est jamais perdu, même hors ligne.
// Journal du groupe : chaque envoi vers Firebase (groups/{code}/media) passe par une file d'attente
// gardée sur l'appareil, envoyée dans l'ordre dès que le réseau revient (comme les opérations du groupe).
// À la connexion, toutes les images du journal du groupe sont copiées sur l'appareil : on peut ensuite
// tout consulter hors ligne.
// Croquis : { id, strokes: [...] } — Image : { id, image: 'data:image/jpeg…' } — Carte : data URL (clé map:{id})
import * as cloud from './cloud.js';

const DB = 'grimoire-journal';
let dbp = null;
function idb() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('media'); r.result.createObjectStore('out', { autoIncrement: true }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function tx(store, mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode); let out;
    Promise.resolve(fn(t.objectStore(store))).then((v) => { out = v; });
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const dbGet = (k) => tx('media', 'readonly', (s) => req(s.get(k)));
const dbPut = (k, v) => tx('media', 'readwrite', (s) => { s.put(v, k); });
const dbDel = (k) => tx('media', 'readwrite', (s) => { s.delete(k); });

const mem = new Map();      // id → objet déjà lu
const loading = new Set();
let gidFn = () => null;     // code du groupe partagé (null : journal personnel, sur l'appareil seulement)
let onArrive = () => {};    // une image vient d'arriver : redessiner
let lastError = '';
let outCount = 0;           // envois en attente
export const config = ({ gid, arrive }) => { gidFn = gid; onArrive = arrive; };
export const error = () => lastError;
export const pending = () => outCount;
const errText = (e) => (e?.code === 'permission-denied' ? 'Images et croquis du groupe refusés par Firebase : ajoute la règle « media » (voir README)'
  : e?.code === 'resource-exhausted' ? 'Limite gratuite de Firebase atteinte : images et croquis partiront plus tard'
  : e?.code === 'unavailable' || !navigator.onLine ? '' : e?.message || 'Erreur');
const online = () => navigator.onLine && !!cloud.user();

// ---------- Lecture ----------
// Renvoie l'objet s'il est disponible tout de suite ; sinon le cherche (appareil, puis groupe) et appelle onArrive
export function get(id) {
  if (!id) return null;
  if (mem.has(id)) return mem.get(id);
  if (!loading.has(id)) {
    loading.add(id);
    (async () => {
      let m = await dbGet(id).catch(() => null);
      const g = gidFn();
      if (!m && g && online()) {
        m = await cloud.getMedia(g, id);
        if (m) {
          // Un trait dessiné hors ligne mais pas encore envoyé doit rester visible
          m = await withPending(g, m);
          dbPut(id, m).catch(() => {});
        }
      }
      if (m) { mem.set(id, m); onArrive(id); }
    })().catch((e) => { lastError = errText(e); }).finally(() => loading.delete(id));
  }
  return null;
}

// Lecture en attendant le résultat (appareil, puis groupe)
export async function load(id) {
  if (!id) return null;
  if (mem.has(id)) return mem.get(id);
  let m = await dbGet(id).catch(() => null);
  const g = gidFn();
  if (!m && g && online()) { m = await cloud.getMedia(g, id).catch(() => null); if (m) dbPut(id, m).catch(() => {}); }
  if (m) mem.set(id, m);
  return m;
}

// ---------- Écriture (toujours sur l'appareil d'abord) ----------
export async function put(m) {
  mem.set(m.id, m);
  await dbPut(m.id, m);
  const g = gidFn();
  if (g) await enqueue({ g, k: 'set', id: m.id, m });
}

// Croquis modifié : ev = { type: 'add', stroke } | { type: 'remove', strokes } | { type: 'clear' }
export function strokes(sk, ev) {
  mem.set(sk.id, sk);
  dbPut(sk.id, { id: sk.id, strokes: sk.strokes }).catch(() => {});
  const g = gidFn(); if (!g) return;
  enqueue({ g, k: 'strokes', id: sk.id, mode: ev.type, strokes: ev.type === 'add' ? [ev.stroke] : ev.strokes || [] });
}

export function remove(id) {
  if (!id) return;
  mem.delete(id); dbDel(id).catch(() => {});
  const g = gidFn(); if (g) enqueue({ g, k: 'del', id });
}

// Suit un croquis du groupe en direct (traits des autres joueurs) ; renvoie la fonction pour arrêter
export function watch(id, onData) {
  const g = gidFn();
  if (!g || !online()) return () => {};
  return cloud.watchMedia(g, id, async (m) => {
    const full = await withPending(g, m);
    mem.set(id, full); dbPut(id, full).catch(() => {});
    onData(full);
  }, (e) => { lastError = errText(e); });
}

// ---------- Carte de campagne (image lourde) ----------
export async function loadMap(id) {
  if (!id) return null;
  const k = `map:${id}`;
  if (mem.has(k)) return mem.get(k);
  let data = await dbGet(k).catch(() => null);
  const g = gidFn();
  if (!data && g && online()) { data = await cloud.getMapImage(g, id); if (data) dbPut(k, data).catch(() => {}); }
  if (data) mem.set(k, data);
  return data;
}
export const cachedMap = (id) => mem.get(`map:${id}`) || null;
export async function saveMap(id, data) {
  mem.set(`map:${id}`, data);
  await dbPut(`map:${id}`, data);
  const g = gidFn(); if (g) await enqueue({ g, k: 'map', id });
}
export function removeMap(id) {
  if (!id) return;
  mem.delete(`map:${id}`); dbDel(`map:${id}`).catch(() => {});
  const g = gidFn(); if (g) enqueue({ g, k: 'mapdel', id });
}

// ---------- File d'envoi (gardée sur l'appareil, même si l'appli est fermée) ----------
async function enqueue(job) {
  // La carte n'est pas recopiée dans la file : on relit l'image sur l'appareil au moment de l'envoi
  await tx('out', 'readwrite', (s) => { s.add(job); });
  outCount++;
  flush();
}
async function jobs() {
  return tx('out', 'readonly', (s) => new Promise((res, rej) => {
    const list = []; const c = s.openCursor();
    c.onsuccess = () => { const cur = c.result; if (!cur) { res(list); return; } list.push({ key: cur.key, job: cur.value }); cur.continue(); };
    c.onerror = () => rej(c.error);
  }));
}
// Traits pas encore envoyés : ajoutés (ou retirés) par-dessus la version du groupe
async function withPending(g, m) {
  const list = (await jobs().catch(() => [])).filter((x) => x.job.g === g && x.job.id === m.id && x.job.k === 'strokes');
  if (!list.length) return m;
  const key = (s) => JSON.stringify(s);
  let st = [...(m.strokes || [])];
  for (const { job } of list) {
    if (job.mode === 'clear') st = [];
    else if (job.mode === 'add') { const have = new Set(st.map(key)); st.push(...job.strokes.filter((s) => !have.has(key(s)))); }
    else { const gone = new Set(job.strokes.map(key)); st = st.filter((s) => !gone.has(key(s))); }
  }
  return { ...m, strokes: st };
}

let flushing = false; let retry = null; let notify = () => {};
export const onQueue = (fn) => { notify = fn; };
export async function flush() {
  if (flushing) return;
  const list = await jobs().catch(() => []);
  outCount = list.length;
  if (!list.length) { notify(); return; }
  if (!online()) { notify(); return; }
  flushing = true; clearTimeout(retry);
  try {
    for (const { key, job } of list) {
      try {
        if (job.k === 'set') await cloud.setMedia(job.g, job.id, job.m);
        else if (job.k === 'strokes') await cloud.editStrokes(job.g, job.id, job.mode, job.strokes);
        else if (job.k === 'del') await cloud.deleteMedia(job.g, job.id);
        else if (job.k === 'map') { const data = await dbGet(`map:${job.id}`); if (data) await cloud.putMapImage(job.g, job.id, data); }
        else if (job.k === 'mapdel') await cloud.deleteMapImage(job.g, job.id);
      } catch (e) {
        // Groupe quitté ou refus définitif : on n'insiste pas pour cet envoi ; réseau, quota : on réessaiera
        if (e?.code !== 'permission-denied' && e?.code !== 'not-found') throw e;
        lastError = errText(e);
      }
      await tx('out', 'readwrite', (s) => { s.delete(key); });
      outCount--; notify();
    }
    if (!lastError.startsWith('Images')) lastError = '';
  } catch (e) {
    lastError = errText(e);
    retry = setTimeout(flush, e?.code === 'resource-exhausted' ? 15 * 60e3 : 60e3);
  } finally { flushing = false; notify(); }
}
window.addEventListener('online', () => flush());

// ---------- Copie complète sur l'appareil (pour jouer sans réseau) ----------
// ids : toutes les images et croquis du journal du groupe ; mapId : l'image de la carte
let copying = false;
export async function copyAll(ids, mapId) {
  const g = gidFn();
  if (!g || !online() || copying) return { done: 0, missing: 0 };
  copying = true;
  let done = 0; let missing = 0;
  try {
    for (const id of ids) {
      if (!id) continue;
      const have = await dbGet(id).catch(() => null);
      // Les croquis changent (traits des autres) : toujours relus ; les images, une seule fois
      if (have && !have.strokes) { mem.set(id, have); done++; continue; }
      try {
        const m = await cloud.getMedia(g, id);
        if (m) { const full = await withPending(g, m); await dbPut(id, full); mem.set(id, full); done++; } else if (!have) missing++;
      } catch (e) { lastError = errText(e); if (have) done++; else missing++; }
    }
    if (mapId) { try { if (await loadMap(mapId)) done++; else missing++; } catch { missing++; } }
  } finally { copying = false; }
  return { done, missing };
}
// Combien des images du journal sont déjà sur l'appareil
export async function available(ids, mapId) {
  let n = 0; const all = ids.filter(Boolean);
  for (const id of all) if (mem.has(id) || await dbGet(id).catch(() => null)) n++;
  if (mapId) { all.push(mapId); if (mem.has(`map:${mapId}`) || await dbGet(`map:${mapId}`).catch(() => null)) n++; }
  return { have: n, total: all.length };
}

// Fichier image choisi → JPEG réduit (3000 px au plus, environ 2 Mo au plus) et ses dimensions (carte)
export async function readMapImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choisis une image (JPEG ou PNG). Pour un PDF, exporte d’abord la carte en image.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Image illisible')); i.src = url; });
    const k = Math.min(1, 3000 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k); const h = Math.round(img.naturalHeight * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(img, 0, 0, w, h);
    let q = 0.85; let data = cv.toDataURL('image/jpeg', q);
    while (data.length > 2_600_000 && q > 0.45) { q -= 0.1; data = cv.toDataURL('image/jpeg', q); }
    return { data, w, h };
  } finally { URL.revokeObjectURL(url); }
}

// Image (PNJ, lieu) → JPEG réduit
export function readImage(file, maxW, maxH, maxLen) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let k = Math.min(1, maxW / img.width, maxH / img.height); let data = '';
      for (let tries = 0; tries < 4; tries++) {
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        const g = cv.getContext('2d');
        g.fillStyle = '#efe4cb'; g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(img, 0, 0, cv.width, cv.height);
        let q = 0.85; data = cv.toDataURL('image/jpeg', q);
        while (data.length > maxLen && q > 0.45) { q -= 0.1; data = cv.toDataURL('image/jpeg', q); }
        if (data.length <= maxLen) break;
        k *= 0.75;
      }
      resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
    img.src = url;
  });
}

flush();
