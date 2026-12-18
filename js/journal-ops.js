// Journal de campagne : toutes les modifications sont des « opérations » (données simples).
// Les mêmes servent pour le journal personnel (dans la fiche) et pour celui du groupe partagé
// (envoyées dans une transaction Firebase, comme la caisse). s = objet qui porte { journal: [], npcs: [] }.
// Chaque opération renvoie une ligne de journal { text } (vide = rien à noter) et changed: true si l'état a changé.
// Lieux importants : s.lieux (le champ texte « places » d'une session reste pour les notes libres).
// Jeu sans réseau : une modification peut partir des heures plus tard. Chaque texte modifié porte sa valeur
// de départ (base) : si un autre joueur a changé le même texte entre-temps, les deux versions sont gardées.
const fail = (msg) => { throw Object.assign(new Error(msg), { invalid: true }); };
const FIELDS = ['title', 'date', 'summary', 'places', 'loot', 'npcs'];
const NPC_FIELDS = ['name', 'role', 'place', 'attitude', 'notes', 'photo', 'portrait'];
const PLACE_FIELDS = ['name', 'kind', 'where', 'notes', 'photo', 'npcIds', 'done']; // done : lieu terminé (grisé sur la carte)
// Deux versions d'un texte : celle déjà enregistrée (theirs), puis la mienne
export function mergeText(theirs, mine, line = false, who = '') {
  const t = (theirs || '').trim(); const m = (mine || '').trim();
  if (!t || t === m || m.includes(t)) return mine;
  if (!m || t.includes(m)) return theirs;
  return line ? `${t} / ${m}` : `${t}

— Version de ${who || 'un autre joueur'} :
${m}`;
}
// Valeur à écrire : la mienne, ou les deux si le texte a changé ailleurs depuis ma valeur de départ
const NO_MERGE = ['date', 'attitude', 'kind', 'photo', 'portrait', 'npcIds', 'done'];
function resolve(now, base, mine, field, by, line) {
  if (base === undefined || NO_MERGE.includes(field)) return mine;
  const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
  if (same(now, base) || same(now, mine) || typeof now !== 'string' || typeof mine !== 'string') return mine;
  return mergeText(now, mine, line, by);
}
const short = (t) => ((t || '').length > 60 ? `${t.slice(0, 57)}…` : t || '');
const LABEL = { title: 'titre', date: 'date', summary: 'résumé', places: 'notes de lieux', loot: 'butin', npcs: 'notes PNJ' };
// Historique : chaque ligne porte son type (session, pnj, lieu, piste) pour les filtres de l'historique.
// key : les corrections répétées d'un même champ par la même personne sont regroupées.

export function applyJournalOp(s, op) {
  s.journal ??= []; s.npcs ??= []; s.lieux ??= [];
  const ses = (id) => s.journal.find((x) => x.id === id) || fail('Session introuvable (supprimée ?)');
  const npc = (id) => s.npcs.find((x) => x.id === id) || fail('PNJ introuvable (supprimé ?)');
  const lieu = (id) => s.lieux.find((x) => x.id === id) || fail('Lieu introuvable (supprimé ?)');
  const nextN = () => s.journal.reduce((m, x) => Math.max(m, +x.n || 0), 0) + 1;
  const cat = op.t.startsWith('j:npc') ? 'pnj' : op.t.startsWith('j:place') || op.t === 'j:map' || op.t === 'j:pin' ? 'lieu' : op.t.startsWith('j:todo') ? 'piste' : 'session';
  const ok = (text = '', key) => ({ text, changed: true, cat, ...(key ? { key } : {}) });
  // Dernier auteur d'un champ (journal partagé : op.by et op.at sont ajoutés par l'appli)
  const mark = (o, f) => { if (op.by) o.ed = { ...(o.ed || {}), [f]: { by: op.by, at: op.at || Date.now() } }; };
  switch (op.t) {
    case 'j:new': {
      // Numéro recalculé ici : deux joueurs qui créent une session en même temps ont chacun la leur
      const x = { title: '', summary: '', npcs: '', places: '', loot: '', todos: [], npcIds: [], sketch: null, ...op.session, n: nextN() };
      s.journal.unshift(x);
      return ok(`Session ${x.n}${x.title ? ` « ${x.title} »` : ''} ouverte`);
    }
    case 'j:set': {
      if (!FIELDS.includes(op.field)) fail('Champ inconnu');
      const x = ses(op.sid);
      const value = resolve(x[op.field] ?? '', op.base, op.value, op.field, op.by, op.field === 'title');
      if ((x[op.field] ?? '') === value) return { text: '' };
      x[op.field] = value; mark(x, op.field);
      return ok(op.field === 'title' ? `Session ${x.n} renommée « ${short(op.value)} »` : `Session ${x.n} : ${LABEL[op.field]} modifié`, `${op.sid}|${op.field}`);
    }
    case 'j:del': {
      const x = ses(op.sid);
      s.journal = s.journal.filter((y) => y !== x);
      return ok(`Session ${x.n}${x.title ? ` « ${short(x.title)} »` : ''} supprimée`);
    }
    case 'j:todoAdd': {
      const x = ses(op.sid); (x.todos ||= []).push(op.todo);
      return ok(`Piste (S${x.n}) : ${short(op.todo.t)}`);
    }
    case 'j:todoSet': {
      const x = ses(op.sid); const t = (x.todos || []).find((y) => y.id === op.tid) || fail('Piste introuvable');
      const doneChanged = op.v.done !== undefined && !!op.v.done !== !!t.done;
      Object.assign(t, op.v);
      if (op.v.t !== undefined) t.t = resolve(t.t ?? '', op.base, op.v.t, 't', op.by, true);
      return doneChanged ? ok(`Piste ${t.done ? 'terminée' : 'rouverte'} : ${short(t.t)}`) : ok(`Piste modifiée (S${x.n}) : ${short(t.t)}`, `t|${op.tid}`);
    }
    case 'j:todoDel': {
      const x = ses(op.sid); const t = (x.todos || []).find((y) => y.id === op.tid);
      x.todos = (x.todos || []).filter((y) => y.id !== op.tid);
      return ok(`Piste retirée (S${x.n}) : ${short(t?.t)}`);
    }
    case 'j:npcAdd': {
      // Même nom déjà connu (autre joueur plus rapide) : on relie celui qui existe
      const same = s.npcs.find((y) => y.id === op.npc.id || (y.name || '').trim().toLowerCase() === (op.npc.name || '').trim().toLowerCase());
      const n = same || op.npc;
      if (!same) s.npcs.push(n);
      if (op.sid) { const x = ses(op.sid); x.npcIds ||= []; if (!x.npcIds.includes(n.id)) x.npcIds.push(n.id); }
      return ok(same ? (op.sid ? `${n.name} ajouté à la session ${ses(op.sid).n}` : '') : `Nouveau PNJ : ${n.name}${op.sid ? ` (session ${ses(op.sid).n})` : ''}`);
    }
    case 'j:npcSet': {
      const n = npc(op.nid);
      for (const k of Object.keys(op.v)) if (NPC_FIELDS.includes(k)) n[k] = resolve(n[k], op.base?.[k], op.v[k], k, op.by, k !== 'notes');
      mark(n, 'fiche');
      return ok(`PNJ ${n.name} : fiche modifiée`, `n|${op.nid}`);
    }
    case 'j:npcDel': {
      const n = npc(op.nid);
      s.npcs = s.npcs.filter((y) => y !== n);
      s.journal.forEach((x) => { x.npcIds = (x.npcIds || []).filter((id) => id !== n.id); });
      s.lieux.forEach((l) => { if (l.npcIds?.includes(n.id)) l.npcIds = l.npcIds.filter((id) => id !== n.id); });
      return ok(`PNJ supprimé : ${n.name}`);
    }
    // PNJ présent (on: true) ou non dans un lieu, depuis la fiche du PNJ
    case 'j:npcPlace': {
      const n = npc(op.nid); const l = lieu(op.pid); const ids = l.npcIds || [];
      if (ids.includes(n.id) === !!op.on) return { text: '' };
      l.npcIds = op.on ? [...ids, n.id] : ids.filter((id) => id !== n.id);
      return ok(op.on ? `${n.name} : se trouve à ${l.name}` : `${n.name} : n’est plus à ${l.name}`);
    }
    // Mort d'un PNJ : dead, circonstances (deathNote) et session (deathSid) ; dead: false le ramène à la vie
    case 'j:npcDeath': {
      const n = npc(op.nid);
      const was = !!n.dead;
      n.dead = !!op.dead;
      if (n.dead) { n.deathNote = op.note || ''; n.deathSid = op.sid || ''; } else { delete n.deathNote; delete n.deathSid; }
      mark(n, 'fiche');
      const x = n.dead && n.deathSid ? s.journal.find((y) => y.id === n.deathSid) : null;
      if (n.dead && !was) return ok(`💀 ${n.name} est mort${x ? ` (session ${x.n})` : ''}${n.deathNote ? ` : ${short(n.deathNote)}` : ''}`);
      if (!n.dead && was) return ok(`${n.name} n’est plus mort`);
      return ok(`PNJ ${n.name} : circonstances de la mort modifiées`, `n|${op.nid}`);
    }
    case 'j:npcLink': {
      const x = ses(op.sid); npc(op.nid); x.npcIds ||= [];
      if (x.npcIds.includes(op.nid)) return { text: '' };
      x.npcIds.push(op.nid);
      return ok(`${npc(op.nid).name} ajouté à la session ${x.n}`);
    }
    case 'j:npcUnlink': {
      const x = ses(op.sid); x.npcIds = (x.npcIds || []).filter((id) => id !== op.nid);
      return ok(`${s.npcs.find((n) => n.id === op.nid)?.name || 'PNJ'} retiré de la session ${x.n}`);
    }
    case 'j:placeAdd': {
      const same = s.lieux.find((y) => y.id === op.place.id || (y.name || '').trim().toLowerCase() === (op.place.name || '').trim().toLowerCase());
      const l = same || op.place;
      if (!same) s.lieux.push(l);
      if (op.sid) { const x = ses(op.sid); x.placeIds ||= []; if (!x.placeIds.includes(l.id)) x.placeIds.push(l.id); }
      return ok(same ? (op.sid ? `${l.name} ajouté à la session ${ses(op.sid).n}` : '') : `Nouveau lieu : ${l.name}${op.sid ? ` (session ${ses(op.sid).n})` : ''}`);
    }
    case 'j:placeSet': {
      const l = lieu(op.pid);
      for (const k of Object.keys(op.v)) if (PLACE_FIELDS.includes(k)) l[k] = resolve(l[k], op.base?.[k], op.v[k], k, op.by, k !== 'notes');
      mark(l, 'fiche');
      return ok(`Lieu ${l.name} : fiche modifiée`, `l|${op.pid}`);
    }
    case 'j:placeDel': {
      const l = lieu(op.pid);
      s.lieux = s.lieux.filter((y) => y !== l);
      s.journal.forEach((x) => { x.placeIds = (x.placeIds || []).filter((id) => id !== l.id); });
      return ok(`Lieu supprimé : ${l.name}`);
    }
    case 'j:placeLink': {
      const x = ses(op.sid); lieu(op.pid); x.placeIds ||= [];
      if (x.placeIds.includes(op.pid)) return { text: '' };
      x.placeIds.push(op.pid);
      return ok(`${lieu(op.pid).name} ajouté à la session ${x.n}`);
    }
    case 'j:placeUnlink': {
      const x = ses(op.sid); x.placeIds = (x.placeIds || []).filter((id) => id !== op.pid);
      return ok(`${s.lieux.find((l) => l.id === op.pid)?.name || 'Lieu'} retiré de la session ${x.n}`);
    }
    // Carte de campagne : { img, w, h } (l'image est rangée à part) ; chaque lieu peut y avoir son épingle (pin : x, y de 0 à 1)
    case 'j:map': {
      s.map = op.map ? { img: op.map.img, w: +op.map.w, h: +op.map.h } : null;
      if (!op.map) s.lieux.forEach((l) => { delete l.pin; });
      return ok(op.map ? 'Carte de la campagne ajoutée' : 'Carte de la campagne retirée');
    }
    case 'j:pin': {
      const l = lieu(op.pid);
      if (op.pin) l.pin = { x: Math.min(1, Math.max(0, +op.pin.x)), y: Math.min(1, Math.max(0, +op.pin.y)) }; else delete l.pin;
      return ok(op.pin ? `${l.name} placé sur la carte` : `${l.name} retiré de la carte`, `p|${op.pid}`);
    }
    case 'j:sketch': { const x = ses(op.sid); x.sketch = op.mid; return ok(`Session ${x.n} : page de croquis ajoutée`); }
    // Verser un journal personnel dans celui du groupe (les sessions déjà présentes sont ignorées)
    case 'j:import': {
      const had = new Set(s.journal.map((x) => x.id));
      const add = (op.journal || []).filter((x) => !had.has(x.id)).sort((a, b) => (a.n || 0) - (b.n || 0));
      const renumber = s.journal.length > 0;
      for (const x of add) { s.journal.push(renumber ? { ...x, n: nextN() } : { ...x }); }
      s.journal.sort((a, b) => (b.n || 0) - (a.n || 0) || String(a.id).localeCompare(String(b.id)));
      const known = new Set(s.npcs.map((n) => n.id));
      const npcs = (op.npcs || []).filter((n) => !known.has(n.id));
      s.npcs.push(...npcs);
      const knownL = new Set(s.lieux.map((l) => l.id));
      const lieux = (op.lieux || []).filter((l) => !knownL.has(l.id));
      s.lieux.push(...lieux);
      if (!add.length && !npcs.length && !lieux.length) return { text: '' };
      return ok(`Journal versé : ${add.length} session${add.length > 1 ? 's' : ''}, ${npcs.length} PNJ, ${lieux.length} lieu${lieux.length > 1 ? 'x' : ''}`);
    }
    default: fail('Opération inconnue');
  }
  return { text: '' };
}
