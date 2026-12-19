// Arène du groupe : classements, distinctions de séance et trophées tournants.
// Chaque personnage envoie au groupe un résumé de ses stats (state.board[idPersonnage]) ;
// tout le reste se calcule ici à partir de ces résumés, de la même façon sur tous les appareils.
import * as T from './trophies.js';
import { toSC } from './group.js';

const n = (v) => +v || 0;
const STAT_KEYS = ['rolls', 'ok', 'crit', 'fumble', 'hits', 'casts', 'prayers', 'major', 'downed', 'luckSave', 'bestSL'];
const pick = (o = {}) => Object.fromEntries(STAT_KEYS.filter((k) => n(o[k])).map((k) => [k, n(o[k])]));

// Résumé envoyé au groupe (sans « at » : sert aussi à savoir s'il a changé)
export function entryOf(c, who) {
  const tr = c.trophies || {};
  const got = Object.keys(tr.got || {}).map(T.byId).filter(Boolean);
  const tiers = { bronze: 0, silver: 0, gold: 0 };
  got.forEach((t) => { tiers[t.tier]++; });
  const days = {};
  Object.keys(tr.days || {}).sort().slice(-30).forEach((d) => { const v = pick(tr.days[d]); if (Object.keys(v).length) days[d] = v; });
  return {
    cid: c.id, name: c.name || 'Sans nom', who: who || '',
    xp: n(c.xp?.total), sc: toSC(c.money), got: got.length, tiers,
    // Trophées obtenus : { id: date } (0 = déjà obtenu à l'arrivée des trophées), pour les comparer entre joueurs
    ids: Object.fromEntries(got.map((t) => [t.id, tr.got[t.id].old ? 0 : n(tr.got[t.id].at)])),
    stats: pick(tr.stats), lastAt: { ...(tr.stats?.lastAt || {}) }, bestSLAt: n(tr.stats?.bestSLAt), since: n(tr.since),
    days,
  };
}

const entries = (board) => Object.values(board || {}).filter((e) => e && e.cid);
const rate = (s) => (n(s.rolls) ? n(s.ok) / n(s.rolls) : 0);

// ---------- Classements (depuis toujours) ----------
export const RANKINGS = [
  { id: 'trophies', ico: '🏆', name: 'Trophées', val: (e) => n(e.got) + n(e.tiers?.gold) / 100, fmt: (e) => `${n(e.got)} (${n(e.tiers?.gold)} or)` },
  { id: 'xp', ico: '📈', name: 'XP gagnée', val: (e) => n(e.xp), fmt: (e) => `${n(e.xp)} XP` },
  { id: 'crit', ico: '🍀', name: 'Réussites critiques', val: (e) => n(e.stats?.crit) },
  { id: 'fumble', ico: '💀', name: 'Maladresses', val: (e) => n(e.stats?.fumble) },
  { id: 'rate', ico: '☀️', name: 'Taux de réussite', min: 30, val: (e) => (n(e.stats?.rolls) >= 30 ? rate(e.stats) : 0), fmt: (e) => `${Math.round(rate(e.stats) * 100)} % (${n(e.stats?.rolls)} tests)`, note: 'au moins 30 tests' },
  { id: 'bestSL', ico: '🎯', name: 'Meilleurs DR', val: (e) => n(e.stats?.bestSL), fmt: (e) => `+${n(e.stats?.bestSL)} DR` },
  { id: 'hits', ico: '⚔️', name: 'Attaques réussies', val: (e) => n(e.stats?.hits) },
  { id: 'casts', ico: '🔮', name: 'Sorts lancés', val: (e) => n(e.stats?.casts) },
  { id: 'rolls', ico: '🎲', name: 'Tests lancés', val: (e) => n(e.stats?.rolls) },
  { id: 'awards', ico: '🎖️', name: 'Distinctions de séance', val: (e, b) => awardCount(b, e.cid) },
];

// Tri : meilleure valeur, puis nom (toujours le même ordre partout) ; rang partagé en cas d'égalité
export function ranking(board, id) {
  const r = RANKINGS.find((x) => x.id === id) || RANKINGS[0];
  const list = entries(board).map((e) => ({ e, v: r.val(e, board) })).filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v || a.e.name.localeCompare(b.e.name, 'fr') || a.e.cid.localeCompare(b.e.cid));
  let rank = 0; let prev = null;
  list.forEach((x, i) => { if (x.v !== prev) { rank = i + 1; prev = x.v; } x.rank = rank; x.text = r.fmt ? r.fmt(x.e) : String(x.v); });
  return { r, list };
}

// ---------- Distinctions de séance ----------
// Pour une séance (jour), le meilleur de la table dans chaque domaine ; égalité : tous la reçoivent
export const AWARDS = [
  { id: 'crit', ico: '🍀', name: 'Main de Ranald', desc: 'le plus de réussites critiques', val: (d) => n(d.crit) },
  { id: 'fumble', ico: '🐈‍⬛', name: 'Chat noir', desc: 'le plus de maladresses', val: (d) => n(d.fumble) },
  { id: 'hits', ico: '🪓', name: 'Boucher d’Altdorf', desc: 'le plus d’attaques réussies', val: (d) => n(d.hits) },
  { id: 'casts', ico: '🔮', name: 'Tisse-Vents', desc: 'le plus de sorts lancés', val: (d) => n(d.casts) },
  { id: 'bestSL', ico: '🎯', name: 'Coup de maître', desc: 'le meilleur DR', val: (d) => n(d.bestSL), unit: (v) => `+${v} DR` },
  { id: 'rate', ico: '☀️', name: 'Favori des dieux', desc: 'le meilleur taux de réussite, sur 10 tests au moins', val: (d) => (n(d.rolls) >= 10 ? rate(d) : 0), unit: (v) => `${Math.round(v * 100)} %` },
  { id: 'luckSave', ico: '🪙', name: 'Veinard', desc: 'le plus de jets sauvés par la Chance', val: (d) => n(d.luckSave) },
  { id: 'downed', ico: '🩸', name: 'Souffre-douleur', desc: 'le plus souvent à 0 Blessure', val: (d) => n(d.downed) },
  { id: 'rolls', ico: '🎲', name: 'Lance-dés', desc: 'le plus de tests lancés', val: (d) => n(d.rolls) },
];
// Jours de séance connus du groupe, du plus récent au plus ancien
export const sessionDays = (board) => [...new Set(entries(board).flatMap((e) => Object.keys(e.days || {})))].sort().reverse();

export function sessionAwards(board, day) {
  const here = entries(board).filter((e) => e.days?.[day] && n(e.days[day].rolls) + n(e.days[day].downed) > 0);
  return AWARDS.map((a) => {
    const best = Math.max(0, ...here.map((e) => a.val(e.days[day])));
    const who = best > 0 ? here.filter((e) => a.val(e.days[day]) === best).sort((x, y) => x.name.localeCompare(y.name, 'fr')) : [];
    return { a, best, who, text: a.unit ? a.unit(best) : String(best) };
  }).filter((x) => x.who.length);
}
// Classement complet d'une séance pour une distinction (tous ceux qui ont joué ce jour-là)
export function awardRanking(board, day, id) {
  const a = AWARDS.find((x) => x.id === id);
  if (!a) return { a: null, list: [] };
  const here = entries(board).filter((e) => e.days?.[day] && n(e.days[day].rolls) + n(e.days[day].downed) > 0);
  const list = here.map((e) => ({ e, v: a.val(e.days[day]), d: e.days[day] }))
    .sort((x, y) => y.v - x.v || x.e.name.localeCompare(y.e.name, 'fr') || x.e.cid.localeCompare(y.e.cid));
  let rank = 0; let prev = null;
  list.forEach((x, i) => { if (x.v !== prev) { rank = i + 1; prev = x.v; } x.rank = x.v > 0 ? rank : null; x.text = x.v > 0 ? (a.unit ? a.unit(x.v) : String(x.v)) : '—'; });
  return { a, list };
}
// Toutes les distinctions d'un personnage : { id: nombre }
export function awardsOf(board, cid) {
  const out = {};
  for (const d of sessionDays(board)) for (const x of sessionAwards(board, d)) if (x.who.some((e) => e.cid === cid)) out[x.a.id] = (out[x.a.id] || 0) + 1;
  return out;
}
const awardCount = (board, cid) => Object.values(awardsOf(board, cid)).reduce((t, v) => t + v, 0);

// ---------- Trophées tournants : un seul détenteur à la fois ----------
// Au meilleur du groupe. Égalité : le premier à avoir atteint ce nombre le garde (il faut le dépasser pour le prendre).
// lastAt[k] = moment du dernier ajout, donc celui où le compteur a atteint sa valeur actuelle.
const most = (k, label) => ({ best: (e) => n(e.stats?.[k]), at: (e) => n(e.lastAt?.[k]) || Infinity, fmt: (v) => `${v} ${label}` });
export const ROTATING = [
  { id: 'chat', ico: '🐈‍⬛', name: 'Le Chat noir', desc: 'À qui a fait le plus de maladresses. Il faut le dépasser pour le prendre.', ...most('fumble', 'maladresse(s)') },
  { id: 'trefle', ico: '🍀', name: 'Le Trèfle de Ranald', desc: 'À qui a fait le plus de réussites critiques. Il faut le dépasser pour le prendre.', ...most('crit', 'critique(s)') },
  { id: 'pelle', ico: '⚰️', name: 'La Pelle de Morr', desc: 'À qui est tombé le plus souvent à 0 Blessure. Il faut le dépasser pour la prendre.', ...most('downed', 'fois à 0') },
  { id: 'baton', ico: '⚡', name: 'Le Bâton foudroyé', desc: 'À qui a tiré le plus d’incidents majeurs. Il faut le dépasser pour le prendre.', ...most('major', 'incident(s)') },
  { id: 'couronne', ico: '🎯', name: 'La Couronne du tireur', desc: 'Au record de DR du groupe. Il faut le battre pour la prendre.', best: (e) => n(e.stats?.bestSL), at: (e) => n(e.bestSLAt) || Infinity, fmt: (v) => `+${v} DR` },
  { id: 'bourse', ico: '💰', name: 'La Bourse d’or', desc: 'Au plus riche du groupe (argent sur soi).', best: (e) => n(e.sc), fmt: (v) => `${Math.floor(v / 240)} CO` },
  { id: 'laurier', ico: '🌿', name: 'Le Laurier de Sigmar', desc: 'À qui a gagné le plus d’XP.', best: (e) => n(e.xp), fmt: (v) => `${v} XP` },
  { id: 'coupe', ico: '🏆', name: 'La Grande Coupe', desc: 'À qui a le plus de trophées.', best: (e) => n(e.got) + n(e.tiers?.gold) / 100, fmt: (v) => `${Math.floor(v)} trophées` },
];

// Classement complet d'un trophée tournant : le premier le détient. at = moment où la valeur a été atteinte (si connu)
export function rotRanking(board, id) {
  const r = ROTATING.find((x) => x.id === id);
  if (!r) return [];
  const when = (e) => (r.at ? r.at(e) : Infinity);
  const list = entries(board).filter((e) => r.best(e) > 0).sort((a, b) => {
    const d = when(a) - when(b);
    return r.best(b) - r.best(a) || (Number.isNaN(d) ? 0 : d) || a.name.localeCompare(b.name, 'fr') || a.cid.localeCompare(b.cid);
  });
  let rank = 0; let prev = null;
  return list.map((e, i) => {
    const v = r.best(e);
    if (v !== prev) { rank = i + 1; prev = v; }
    const at = when(e);
    return { e, v, rank, text: r.fmt(v), at: Number.isFinite(at) ? at : 0 };
  });
}
export function holders(board) {
  const out = {};
  for (const r of ROTATING) {
    const top = rotRanking(board, r.id)[0];
    if (top) out[r.id] = top;
  }
  return out;
}
