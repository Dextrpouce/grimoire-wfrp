// Sauvegarde en ligne via Firebase (offre gratuite « Spark », sans carte bancaire).
// Chaque personnage est un document : users/{uid}/characters/{id}
// La connexion Google reste active d'une session à l'autre : la synchro est automatique.
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1';

let fb = null;       // modules Firebase chargés
let app = null;
let auth = null;
let db = null;
let readyPromise = null;

export function isConfigured(config) {
  return !!(config && config.apiKey && config.projectId);
}

// Charge Firebase et attend de savoir si l'utilisateur est déjà connecté
export function init(config) {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
      import(`${SDK}/firebase-firestore.js`),
    ]);
    fb = { ...appMod, ...authMod, ...fsMod };
    app = fb.initializeApp(config);
    auth = fb.getAuth(app);
    db = fb.getFirestore(app);
    await new Promise((resolve) => { const off = fb.onAuthStateChanged(auth, () => { off(); resolve(); }); });
  })().catch((e) => { readyPromise = null; throw e; });
  return readyPromise;
}

export const user = () => auth?.currentUser || null;

export function onUserChange(fn) {
  if (auth) fb.onAuthStateChanged(auth, fn);
}

// L'interface fournit une fenêtre de connexion (Google, ou e-mail + mot de passe) qui se résout
// une fois connecté et échoue avec le code « auth/popup-closed-by-user » si on la ferme.
let loginUI = null;
export const setLoginUI = (fn) => { loginUI = fn; };

// Doit suivre un geste de l'utilisateur
export async function signIn() {
  if (loginUI) return loginUI();
  return signInGoogle();
}

export async function signInGoogle() {
  const provider = new fb.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await fb.signInWithPopup(auth, provider);
}

export async function signInEmail(email, password) {
  await fb.signInWithEmailAndPassword(auth, email.trim(), password);
}

// Le pseudo devient le nom affiché aux autres membres du groupe
export async function signUpEmail(email, password, name) {
  const cred = await fb.createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name && name.trim()) await fb.updateProfile(cred.user, { displayName: name.trim() });
}

export async function resetPassword(email) {
  auth.languageCode = 'fr';
  await fb.sendPasswordResetEmail(auth, email.trim());
}

export async function signOut() {
  if (auth) await fb.signOut(auth);
}

function col() {
  const u = user();
  if (!u) throw Object.assign(new Error('Non connecté'), { auth: true });
  return fb.collection(db, 'users', u.uid, 'characters');
}

// Récupère tout ce qui est en ligne : { characters: {id: perso}, deleted: {id: date} }
export async function pull() {
  const snap = await fb.getDocs(col());
  const characters = {};
  const deleted = {};
  snap.forEach((d) => {
    const v = d.data();
    if (v.deleted) deleted[d.id] = v.updatedAt || 0;
    else if (v.json) characters[d.id] = JSON.parse(v.json);
  });
  return { characters, deleted };
}

// ----- Bibliothèques partagées : careers/{id} et talents/{id} -----
// Lisibles par tout joueur connecté, modifiables seulement par leur auteur.
export async function pullLib(col) {
  const snap = await fb.getDocs(fb.collection(db, col));
  const out = {};
  snap.forEach((d) => { out[d.id] = { ...d.data(), id: d.id }; });
  return out;
}

export async function saveLib(col, tpl) {
  const u = user();
  const data = { ...tpl, authorUid: u.uid, authorName: u.displayName || u.email || '' };
  delete data.dirty; delete data.id;
  await fb.setDoc(fb.doc(db, col, tpl.id), data);
  return data;
}

export async function deleteLib(col, id) {
  await fb.deleteDoc(fb.doc(db, col, id));
}

// ----- Groupe partagé : groups/{code} -----
// Un document par groupe : membres + état (caisse, dettes, matériel…) en JSON + journal.
// Toute modification passe par une transaction : deux joueurs peuvent écrire en même temps sans rien perdre.
const groupDoc = (id) => fb.doc(db, 'groups', id);
const who = () => { const u = user(); if (!u) throw Object.assign(new Error('Non connecté'), { auth: true }); return u; };

export async function createGroup(id, name, state) {
  const u = who();
  await fb.setDoc(groupDoc(id), {
    name, owner: u.uid, members: [u.uid], memberNames: { [u.uid]: u.displayName || u.email || 'Joueur' },
    json: JSON.stringify(state), updatedAt: Date.now(), createdAt: Date.now(),
  });
}

// Rejoindre : on s'ajoute seulement à la liste des membres
export async function joinGroup(id) {
  const u = who();
  return fb.runTransaction(db, async (tx) => {
    const snap = await tx.get(groupDoc(id));
    if (!snap.exists()) throw new Error('Code de groupe inconnu');
    const d = snap.data();
    if (!d.members.includes(u.uid)) {
      tx.update(groupDoc(id), { members: [...d.members, u.uid], memberNames: { ...d.memberNames, [u.uid]: u.displayName || u.email || 'Joueur' } });
    }
    return d.name;
  });
}

// Ligne du journal des modifications. key : les corrections répétées d'un même texte par la même personne
// (dans le quart d'heure) remplacent la ligne précédente au lieu d'en ajouter une à chaque pause de frappe.
export function logEntry(log, e) {
  const last = log[0];
  const entry = { id: Math.random().toString(36).slice(2, 10), ...e };
  if (!entry.cat) delete entry.cat;
  if (!entry.key) delete entry.key;
  if (e.key && last?.key === e.key && last.who === e.who && Math.abs(e.date - last.date) < 15 * 60e3) return [{ ...last, ...entry, id: last.id }, ...log.slice(1)];
  return [entry, ...log].sort((a, b) => b.date - a.date).slice(0, 400);
}

// fn(state) modifie l'état et renvoie le texte du journal (ou null pour annuler)
// date = moment réel de la modification (elle a pu attendre hors ligne avant d'être envoyée)
export async function updateGroup(id, fn, author, date = Date.now()) {
  who();
  return fb.runTransaction(db, async (tx) => {
    const snap = await tx.get(groupDoc(id));
    if (!snap.exists()) throw new Error('Groupe introuvable');
    const state = JSON.parse(snap.data().json || '{}');
    // fn renvoie le texte du journal, ou (journal de campagne) { text, changed, cat, key }
    const r = fn(state);
    const res = typeof r === 'string' || !r ? { text: r || '', changed: !!r } : r;
    if (!res.changed && !res.text) return false;
    if (res.text) state.log = logEntry(state.log || [], { date, who: author, text: res.text, cat: res.cat, key: res.key });
    tx.update(groupDoc(id), { json: JSON.stringify(state), updatedAt: Date.now() });
    return true;
  });
}

// Suit le groupe en direct ; renvoie la fonction pour arrêter
export function watchGroup(id, onData, onError) {
  return fb.onSnapshot(groupDoc(id), (snap) => {
    if (!snap.exists()) { onError?.(new Error('Groupe introuvable')); return; }
    const d = snap.data();
    onData({ id, name: d.name, owner: d.owner || null, memberIds: d.members || [], members: d.memberNames || {}, state: JSON.parse(d.json || '{}'), updatedAt: d.updatedAt || 0 });
  }, (e) => onError?.(e));
}

export async function leaveGroup(id) {
  const u = who();
  await fb.runTransaction(db, async (tx) => {
    const snap = await tx.get(groupDoc(id));
    if (!snap.exists()) return;
    const d = snap.data();
    const names = { ...d.memberNames }; delete names[u.uid];
    tx.update(groupDoc(id), { members: d.members.filter((m) => m !== u.uid), memberNames: names });
  });
}

// Envoie les personnages modifiés depuis la dernière synchro
export async function push(characters, deleted, since) {
  const c = col();
  const batch = fb.writeBatch(db);
  let n = 0;
  for (const ch of Object.values(characters)) {
    if ((ch.updatedAt || 0) <= since) continue;
    batch.set(fb.doc(c, ch.id), { json: JSON.stringify(ch), name: ch.name, updatedAt: ch.updatedAt || Date.now(), deleted: false });
    n++;
  }
  for (const [id, ts] of Object.entries(deleted)) {
    if (ts <= since) continue;
    batch.set(fb.doc(c, id), { deleted: true, updatedAt: ts });
    n++;
  }
  if (n) await batch.commit();
  return n;
}

// ----- Images et croquis du journal du groupe : groups/{code}/media/{id} -----
// Trop lourds pour le document du groupe (1 Mo au plus) : un document chacun, sous le groupe.
// Même règle Firestore que le journal de Dragonbane (même projet Firebase) : réservée aux membres du groupe.
// Croquis : chaque trait est une chaîne JSON du tableau « strokes » ; ajouter/retirer un trait
// (arrayUnion / arrayRemove) ne touche pas aux traits des autres joueurs.
const mediaDoc = (g, id) => fb.doc(db, 'groups', g, 'media', id);
const fromMedia = (id, d) => ({ id, image: d.image || '', strokes: (d.strokes || []).map((x) => JSON.parse(x)) });
export async function getMedia(g, id) {
  who();
  const snap = await fb.getDoc(mediaDoc(g, id));
  return snap.exists() ? fromMedia(id, snap.data()) : null;
}
export async function setMedia(g, id, m) {
  who();
  await fb.setDoc(mediaDoc(g, id), { kind: m.image ? 'image' : 'sketch', image: m.image || '', strokes: (m.strokes || []).map((x) => JSON.stringify(x)), updatedAt: Date.now() });
}
export async function editStrokes(g, id, mode, strokes) {
  who();
  const v = mode === 'clear' ? [] : mode === 'add' ? fb.arrayUnion(...strokes.map((x) => JSON.stringify(x))) : fb.arrayRemove(...strokes.map((x) => JSON.stringify(x)));
  // setDoc + merge : marche aussi si la page de croquis n'a pas encore été créée en ligne
  await fb.setDoc(mediaDoc(g, id), { kind: 'sketch', strokes: v, updatedAt: Date.now() }, { merge: true });
}
export function watchMedia(g, id, onData, onError) {
  return fb.onSnapshot(mediaDoc(g, id), (snap) => { if (snap.exists()) onData(fromMedia(id, snap.data())); }, (e) => onError?.(e));
}
export async function deleteMedia(g, id) { who(); await fb.deleteDoc(mediaDoc(g, id)); }

// Carte de campagne : {id} (description) + {id}_p0, _p1… (image découpée, 1 Mo par document au plus)
const MAP_PART = 900000;
export async function putMapImage(g, id, data) {
  who();
  const n = Math.ceil(data.length / MAP_PART);
  for (let i = 0; i < n; i++) await fb.setDoc(mediaDoc(g, `${id}_p${i}`), { kind: 'mappart', data: data.slice(i * MAP_PART, (i + 1) * MAP_PART) });
  await fb.setDoc(mediaDoc(g, id), { kind: 'mapimg', parts: n, updatedAt: Date.now() });
}
export async function getMapImage(g, id) {
  who();
  const meta = await fb.getDoc(mediaDoc(g, id));
  if (!meta.exists()) return null;
  const n = meta.data().parts || 0;
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => fb.getDoc(mediaDoc(g, `${id}_p${i}`))));
  return parts.map((x) => x.data()?.data || '').join('') || null;
}
export async function deleteMapImage(g, id) {
  who();
  const meta = await fb.getDoc(mediaDoc(g, id));
  const n = meta.exists() ? meta.data().parts || 0 : 0;
  for (let i = 0; i < n; i++) await fb.deleteDoc(mediaDoc(g, `${id}_p${i}`));
  await fb.deleteDoc(mediaDoc(g, id));
}
