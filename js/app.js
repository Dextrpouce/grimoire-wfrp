import * as R from './rules.js';
import { store } from './store.js';
import * as cloud from './cloud.js';
import * as media from './media.js';
import * as SK from './sketch.js';
import { applyJournalOp } from './journal-ops.js';
import * as pen from './pen.js';
import * as snd from './sound.js';
import * as D3 from './dice3d.js';
import { levelUp } from './levelup.js';
import * as T from './trophies.js';
import * as AR from './arena.js';
import { group, uid as gid, toSC, fmtMoney } from './group.js';

// ================= Utilitaires =================
const $app = document.getElementById('app');
const dlg = document.getElementById('dlg');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const C = () => store.current();
const avail = (c) => (+c.xp.total || 0) - (+c.xp.spent || 0);
const fmtDate = (t) => new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });

const ICONS = {
  sheet: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7M9 9h3"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  bag: '<path d="M9 7.5h6"/><path d="M9.2 7.5C5.5 9.5 4 12.6 4 15.5 4 19 6.8 21 12 21s8-2 8-5.5c0-2.9-1.5-6-5.2-8"/><path d="M9.2 7.5 7.5 3.8c1.6.7 3 .9 4.5.9s2.9-.2 4.5-.9l-1.7 3.7"/><circle cx="12" cy="14.5" r="2.2"/>',
  up: '<path d="M12 3l7 7h-4v6H9v-6H5z"/><path d="M8 21h8"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  dots: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4"/><path d="M12 7.5V12l3 2"/>',
  eraser: '<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8z"/><path d="M9 11l5 5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v1h-3"/><path d="M17 7v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1h10v1a2 2 0 0 0 2 2"/><path d="M7 4a2 2 0 0 0-2 2v11"/><path d="M9 9h5M9 12h5"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  library: '<path d="M4 4h3v16H4zM9 4h3v16H9z"/><path d="M14.5 5.2l2.9-.8 3.6 14.6-2.9.7z"/>',
  wand: '<path d="M4 20L15 9"/><path d="M17 3v3M15.5 4.5h3M20 8v2M19 9h2M13 4v1.5M12.2 4.8h1.6"/>',
  sword: '<path d="M20 4l-.6 3.4L10 16.8 7.2 14 16.6 4.6z"/><path d="M5.2 12.4l6.4 6.4"/><path d="M8.4 15.6 4.2 19.8"/><circle cx="3.6" cy="20.4" r=".9"/>',
  die: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  skull: '<path d="M12 3a8 8 0 0 0-8 8c0 3 1.5 4.8 3 5.6V20h10v-3.4c1.5-.8 3-2.6 3-5.6a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M11 20v-2M13 20v-2"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
// Bonus ou malus venant d'un équipement (effet d'arme, d'armure ou d'objet) : la bourse de l'onglet Sac, verte si bonus, rouge si malus
const fxIcon = (v = 0) => `<svg class="i fx-ico ${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}" viewBox="0 0 24 24" aria-label="${v < 0 ? 'malus' : 'bonus'} d'équipement">${ICONS.bag}</svg>`;

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------- Trophées ----------
// Journal lu pour les trophées : celui du groupe s'il est partagé, sinon celui de la fiche
const troJournal = (c) => (group.current ? group.state : c) || {};
// Séance du journal en cours (la plus récente) : notée sur le trophée obtenu
function troSession(j) {
  const s = (j.journal || []).reduce((m, x) => (!m || (+x.n || 0) > (+m.n || 0) ? x : m), null);
  return s ? { id: s.id, n: s.n, title: s.title || '' } : null;
}
function trophyCheck(c) {
  if (!c) return false;
  const gs = group.current ? group.state : null;
  const j = gs || c;
  const changed = T.check(c, j, troSession(j));
  if (gs) { scheduleBoard(c, gs); arenaCheck(c, gs); }
  return changed;
}

// ---------- Arène du groupe : résumé envoyé, trophées tournants, distinctions de séance ----------
let boardTimer = null;
let boardFirst = true;
const playerName = () => group.current?.members?.[cloud.user()?.uid] || store.userEmail || '';
const boardSame = (a, b) => !!a && !!b && JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 });
// Au plus un envoi toutes les 15 s pendant qu'on joue (la file du groupe le garde si on est hors ligne)
function scheduleBoard(c, gs) {
  if (!c.trophies || boardSame(gs.board?.[c.id], AR.entryOf(c, playerName()))) return;
  clearTimeout(boardTimer);
  const id = c.id;
  boardTimer = setTimeout(() => {
    const cur = C();
    if (!cur || cur.id !== id || !group.current) return;
    const e = AR.entryOf(cur, playerName());
    if (boardSame(group.state.board?.[id], e)) return;
    try { group.apply({ t: 'board', e: { ...e, at: Date.now() } }, groupAuthor()); } catch { /* réessayé au prochain changement */ }
  }, boardFirst ? 2000 : 15000);
  boardFirst = false;
}
// Tableau du groupe, avec ma fiche telle qu'elle est sur cet appareil (pas besoin d'attendre l'envoi)
const arenaBoard = (c, gs) => ({ ...(gs.board || {}), ...(c?.trophies ? { [c.id]: AR.entryOf(c, playerName()) } : {}) });
function arenaCheck(c, gs) {
  const g = group.current;
  if (!g || !c?.trophies) return;
  const board = arenaBoard(c, gs);
  // Trophées tournants : annonce quand il m'arrive, petit message quand on me le prend
  const now = Object.fromEntries(Object.entries(AR.holders(board)).map(([k, x]) => [k, x.e.cid]));
  const key = `whfrp4.rot.${g.id}`;
  let prev = null;
  try { prev = JSON.parse(localStorage.getItem(key) || 'null'); } catch { prev = null; }
  if (JSON.stringify(prev) !== JSON.stringify(now)) localStorage.setItem(key, JSON.stringify(now));
  if (prev) {
    for (const r of AR.ROTATING) {
      const was = prev[r.id]; const is = now[r.id];
      if (is === was) continue;
      if (is === c.id) T.announceCustom({ ico: r.ico, name: r.name, desc: was && board[was] ? `Repris à ${board[was].name}. ${r.desc}` : r.desc, tier: 'gold', kicker: 'Trophée tournant', badge: 'Trophée tournant' });
      else if (was === c.id && is && board[is]) toast(`${board[is].name} te prend ${r.name} ${r.ico}`);
    }
  }
  // Distinctions de la séance précédente : annoncées une fois, à la première ouverture après la séance
  const today = T.sessionDay();
  const last = AR.sessionDays(board).find((d) => d < today);
  const akey = `whfrp4.awards.${g.id}.${c.id}`;
  const seen = localStorage.getItem(akey);
  if (last && seen !== last) {
    localStorage.setItem(akey, last);
    if (seen && seen < last) {
      AR.sessionAwards(board, last).filter((x) => x.who.some((e) => e.cid === c.id)).slice(0, 4)
        .forEach((x) => T.announceCustom({ ico: x.a.ico, name: x.a.name, desc: `${sessionLabel(gs, last)} : ${x.a.desc} (${x.text}).`, tier: 'silver', kicker: 'Distinction de séance', badge: 'Séance' }));
    }
  }
}
// « Séance 12 — Les égouts » si le journal a une séance à cette date, sinon la date
function sessionLabel(j, day) {
  const s = (j?.journal || []).filter((x) => x.date === day).sort((a, b) => (+b.n || 0) - (+a.n || 0))[0];
  const date = new Date(`${day}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return s ? `Séance ${s.n}${s.title ? ` — ${s.title}` : ''}` : `Séance du ${date}`;
}

const RANK_MEDALS = ['🥇', '🥈', '🥉'];
// Ex æquo : plusieurs à la même place (même valeur)
const isTie = (list, x) => x.rank != null && list.filter((y) => y.rank === x.rank).length > 1;
const tieTag = (txt = 'ex æquo') => `<span class="ar-tie">${txt}</span>`;
// Personnages de l'arène, le mien d'abord, puis par nombre de trophées
const arenaPlayers = (c, board) => Object.values(board).sort((a, b) => (b.cid === c.id) - (a.cid === c.id) || (+b.got || 0) - (+a.got || 0) || a.name.localeCompare(b.name, 'fr') || a.cid.localeCompare(b.cid));
const hasT = (e, id) => !!e.ids && id in e.ids;
const shortName = (s) => { const t = String(s || '?').trim(); return t.length > 7 ? `${t.slice(0, 6)}…` : t; };

// Tableau : une ligne par trophée, une colonne par personnage
function compareHtml(c, board) {
  const players = arenaPlayers(c, board);
  if (!players.length) return '<p class="empty">Personne pour l’instant.</p>';
  const old = players.filter((e) => !e.ids);
  const known = players.filter((e) => e.ids);
  const anyone = (t) => known.some((e) => hasT(e, t.id));
  const rows = T.TROPHIES.filter((t) => (!t.magic || anyone(t) || known.some((e) => e.cid === c.id && T.visible(c, t)) || R.isCaster(c)))
    .filter((t) => ui.arenaCmp === 'all' || (ui.arenaCmp === 'diff' ? anyone(t) && !known.every((e) => hasT(e, t.id)) : ui.arenaCmp === 'mine' ? !hasT(known.find((e) => e.cid === c.id) || {}, t.id) && anyone(t) : true));
  const fchip = (k, l) => `<button class="chip ${ui.arenaCmp === k ? 'on' : ''}" data-act="arenaCmp" data-k="${k}">${l}</button>`;
  const cell = (e, t) => {
    if (!e.ids) return '<td class="cmp-c">?</td>';
    return hasT(e, t.id) ? `<td class="cmp-c on" title="${esc(e.name)}">${T.medal(t, false, 'xs')}</td>` : '<td class="cmp-c">·</td>';
  };
  const cats = T.CATS.map(([k, label]) => {
    const list = rows.filter((t) => t.cat === k);
    if (!list.length) return '';
    return `<tr class="cmp-cat"><td colspan="${players.length + 1}">${label}</td></tr>
      ${list.map((t) => { const hidden = t.secret && !anyone(t); return `<tr><td class="cmp-t" data-act="arenaTro" data-id="${t.id}" role="button"><b>${hidden ? '???' : esc(t.name)}</b><span class="small muted">${T.TIERS[t.tier]}</span></td>${players.map((e) => cell(e, t)).join('')}</tr>`; }).join('')}`;
  }).join('');
  return `<div class="ar-chips" style="margin:0 0 8px">${fchip('all', 'Tous')}${fchip('diff', 'Différences')}${fchip('mine', 'Ce qui me manque')}</div>
    <div class="cmp-wrap"><table class="cmp">
      <tr class="cmp-head"><th></th>${players.map((e) => `<th class="${e.cid === c.id ? 'me' : ''}"><button class="cmp-p" data-act="arenaPlayer" data-id="${esc(e.cid)}"><span class="crest">${esc((e.name || '?').trim().charAt(0).toUpperCase())}</span><span>${esc(shortName(e.name))}</span><b>${e.ids ? +e.got || 0 : '?'}</b></button></th>`).join('')}</tr>
      ${cats || `<tr><td colspan="${players.length + 1}" class="empty">${ui.arenaCmp === 'mine' ? 'Tu as tout ce que les autres ont !' : 'Rien à montrer.'}</td></tr>`}
    </table></div>
    ${old.length ? `<p class="small muted" style="margin:6px 0 0">? : ${old.map((e) => esc(e.name)).join(', ')} doit ouvrir la nouvelle version de l’appli pour envoyer ses trophées.</p>` : ''}
    <p class="small muted" style="margin:6px 0 0">Touche un joueur pour voir sa vitrine, un trophée pour savoir qui l’a et depuis quand.</p>`;
}

// Classement complet d'un trophée tournant : qui le détient, qui le talonne, et l'écart
function arenaRotDialog(c, id) {
  const r = AR.ROTATING.find((x) => x.id === id); if (!r) return;
  const board = arenaBoard(c, group.state);
  const list = AR.rotRanking(board, id);
  const others = Object.values(board).filter((e) => !list.some((x) => x.e.cid === e.cid));
  const top = list[0];
  openDialog({
    title: r.name,
    body: `<div class="tro-detail">${T.medal({ tier: top ? 'gold' : '', ico: r.ico }, !top, 'big')}
      <div class="tro-cat" style="margin:0">Trophée tournant</div><p>${esc(r.desc)}</p></div>
      ${top ? `<p class="small" style="text-align:center;margin:0 0 6px">Détenu par <b>${esc(top.e.name)}</b>${list[1] ? ` · ${list[1].v === top.v ? (() => { const tied = list.filter((x) => x !== top && x.v === top.v).map((x) => `<b>${esc(x.e.name)}</b>`); return `${tied.join(', ')} ${tied.length > 1 ? 'sont' : 'est'} ex æquo, mais ${esc(top.e.name)} a atteint ce nombre en premier : il faut un de plus pour le prendre`; })() : `${esc(list[1].e.name)} est à ${esc(r.fmt(top.v - list[1].v))} derrière`}` : ''}</p>` : ''}
      ${list.map((x, i) => `<div class="ar-row rank${x.e.cid === c.id ? ' me' : ''}"><span class="ar-rank">${i === 0 ? '🏆' : x.rank === 1 ? '=' : RANK_MEDALS[x.rank - 1] || x.rank}</span>
        <span class="ar-main"><b>${esc(x.e.name)}${isTie(list, x) ? ` ${tieTag(i === 0 ? 'ex æquo · atteint en premier' : x.rank === 1 ? 'ex æquo · atteint après' : 'ex æquo')}` : ''}</b>${x.at ? `<span class="small muted">atteint le ${fmtWhen(x.at)}</span>` : ''}</span>
        <span class="ar-who"><b>${esc(x.text)}</b></span></div>`).join('') || '<p class="empty">Personne pour l’instant.</p>'}
      ${others.length ? `<p class="small muted">Pas encore : ${others.map((e) => esc(e.name)).join(', ')}</p>` : ''}
      ${!r.at ? '' : '<p class="small muted">En cas d’égalité, le premier à avoir atteint ce nombre garde le trophée.</p>'}`,
    actions: [closeBtn],
  });
}

// Classement d'une distinction pour une séance, et les chiffres de chacun ce soir-là
function arenaAwardDialog(c, id, day) {
  const board = arenaBoard(c, group.state);
  const { a, list } = AR.awardRanking(board, day, id); if (!a) return;
  const cols = [['Tests', 'rolls'], ['Réussites', 'ok'], ['🍀', 'crit'], ['💀', 'fumble'], ['⚔️', 'hits'], ['🔮', 'casts'], ['🪙', 'luckSave'], ['🩸', 'downed'], ['DR', 'bestSL']]
    .filter(([, k]) => list.some((x) => +x.d[k]));
  openDialog({
    title: a.name,
    body: `<div class="tro-detail">${T.medal({ tier: 'silver', ico: a.ico }, false, 'big')}
      <div class="tro-cat" style="margin:0">${esc(sessionLabel(group.state, day))}${day === T.sessionDay() ? ' · en cours' : ''}</div>
      <p>Pour ${esc(a.desc)}.</p></div>
      ${list.filter((x) => x.rank === 1).length > 1 ? '<p class="small" style="text-align:center;margin:0 0 6px">Ex æquo : tous reçoivent la distinction.</p>' : ''}
      ${list.map((x) => `<div class="ar-row rank${x.e.cid === c.id ? ' me' : ''}"><span class="ar-rank">${x.rank === 1 ? '🎖️' : x.rank ? RANK_MEDALS[x.rank - 1] || x.rank : '·'}</span>
        <span class="ar-main"><b>${esc(x.e.name)}${isTie(list, x) ? ` ${tieTag()}` : ''}</b></span><span class="ar-who"><b>${esc(x.text)}</b></span></div>`).join('')}
      ${cols.length ? `<h3>Les chiffres de la séance</h3><div class="cmp-wrap"><table class="ar-table small"><tr class="muted"><th></th>${cols.map(([l]) => `<th>${l}</th>`).join('')}</tr>
        ${list.map((x) => `<tr class="${x.e.cid === c.id ? 'me' : ''}"><td>${esc(x.e.name)}</td>${cols.map(([, k]) => `<td>${k === 'bestSL' ? (x.d[k] ? `+${x.d[k]}` : '—') : +x.d[k] || 0}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}`,
    actions: [closeBtn],
  });
}

const dateLong = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
// Qui a ce trophée, et depuis quand
function arenaTrophyDialog(c, id) {
  const t = T.byId(id); if (!t) return;
  const board = arenaBoard(c, group.state);
  const players = arenaPlayers(c, board).filter((e) => e.ids);
  const own = players.filter((e) => hasT(e, id)).sort((a, b) => (a.ids[id] || 0) - (b.ids[id] || 0));
  const hidden = t.secret && !own.length;
  openDialog({
    title: hidden ? 'Trophée secret' : t.name,
    body: `<div class="tro-detail">${T.medal(t, !own.length, 'big')}
      <div class="tro-cat" style="margin:0">${T.TIERS[t.tier]}${t.secret ? ' · secret' : ''}</div>
      <p>${hidden ? `<i>${esc(t.hint || '')}</i>` : esc(t.desc)}</p></div>
      <h3>Obtenu par ${own.length} / ${players.length}</h3>
      ${own.map((e, i) => `<div class="ar-row${e.cid === c.id ? ' me' : ''}"><span class="ar-rank">${i === 0 && e.ids[id] ? '🥇' : '✓'}</span><span class="ar-main"><b>${esc(e.name)}</b></span><span class="ar-who small">${e.ids[id] ? dateLong(e.ids[id]) : 'avant les trophées'}</span></div>`).join('') || '<p class="empty">Personne ne l’a encore.</p>'}
      ${players.filter((e) => !hasT(e, id)).length ? `<p class="small muted">Pas encore : ${players.filter((e) => !hasT(e, id)).map((e) => esc(e.name)).join(', ')}</p>` : ''}`,
    actions: [closeBtn],
  });
}

// Vitrine d'un autre personnage, comparée à la mienne
function arenaPlayerDialog(c, cid) {
  const board = arenaBoard(c, group.state);
  const e = board[cid]; if (!e) return;
  if (e.cid === c.id) { trophiesDialog(c); return; }
  const mine = board[c.id] || { ids: {} };
  const ids = e.ids || {};
  const list = T.TROPHIES.filter((t) => !t.magic || hasT(e, t.id) || hasT(mine, t.id) || R.isCaster(c));
  const both = list.filter((t) => hasT(e, t.id) && hasT(mine, t.id)).length;
  const onlyHim = list.filter((t) => hasT(e, t.id) && !hasT(mine, t.id)).length;
  const onlyMe = list.filter((t) => !hasT(e, t.id) && hasT(mine, t.id)).length;
  const st = e.stats || {};
  openDialog({
    title: `Trophées de ${e.name}`,
    body: `<p class="small muted" style="margin-top:0">${e.who && e.who !== e.name ? `Joué par ${esc(e.who)} · ` : ''}${+e.got || 0} trophées : ${+e.tiers?.bronze || 0} bronze, ${+e.tiers?.silver || 0} argent, ${+e.tiers?.gold || 0} or</p>
      <div class="tro-stats" style="grid-template-columns:repeat(3,1fr)">
        <div class="stat"><div class="sk">En commun</div><div class="sv">${both}</div></div>
        <div class="stat"><div class="sk">Que ${esc(shortName(e.name))}</div><div class="sv">${onlyHim}</div></div>
        <div class="stat"><div class="sk">Que toi</div><div class="sv">${onlyMe}</div></div>
      </div>
      ${!e.ids ? '<p class="small">Ce personnage doit ouvrir la nouvelle version de l’appli pour envoyer la liste de ses trophées.</p>' : ''}
      ${T.CATS.map(([k, label]) => {
        const items = list.filter((t) => t.cat === k);
        if (!items.length) return '';
        return `<div class="tro-cat">${label} <span class="small">${items.filter((t) => hasT(e, t.id)).length}/${items.length}</span></div>
          <div class="tro-grid">${items.map((t) => { const on = hasT(e, t.id); const me = hasT(mine, t.id);
            return `<button type="button" class="tro-cell ${on ? '' : 'locked'}" data-act="arenaTro" data-id="${t.id}">${T.medal(t, !on)}
              <span class="tro-n">${t.secret && !on && !me ? '???' : esc(t.name)}</span>
              <span class="cmp-me ${me ? 'on' : ''}">${on && me ? '✓ toi aussi' : me ? '✓ toi seul' : on ? 'pas toi' : ''}</span></button>`; }).join('')}</div>`;
      }).join('')}
      <h3>Statistiques</h3>
      <div class="tro-stats">
        ${[['Tests lancés', +st.rolls || 0], ['Réussites', st.rolls ? `${Math.round(((+st.ok || 0) / st.rolls) * 100)} %` : '—'], ['Meilleurs DR', st.bestSL ? `+${st.bestSL}` : '—'], ['Critiques', +st.crit || 0], ['Maladresses', +st.fumble || 0], ['Attaques réussies', +st.hits || 0], ['Sorts lancés', +st.casts || 0]]
          .map(([k, v]) => `<div class="stat"><div class="sk">${k}</div><div class="sv">${v}</div></div>`).join('')}
      </div>`,
    actions: [closeBtn],
    onOpen: (f) => f.querySelectorAll('[data-act=arenaTro]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); arenaTrophyDialog(c, b.dataset.id); })),
  });
}
function arenaCard(c) {
  const gs = group.state;
  const board = arenaBoard(c, gs);
  const n = Object.keys(board).length;
  const chip = (k, l) => `<button class="chip ${ui.arena === k ? 'on' : ''}" data-act="arenaTab" data-k="${k}">${l}</button>`;
  const me = (e) => (e.cid === c.id ? ' me' : '');
  const who = (e) => `<b>${esc(e.name)}</b>${e.who && e.who !== e.name ? ` <span class="small muted">(${esc(e.who)})</span>` : ''}`;
  let body = '';
  if (ui.arena === 'rot') {
    const h = AR.holders(board);
    // Ex æquo avec le détenteur (il garde le trophée : arrivé en premier)
    const rotTies = Object.fromEntries(AR.ROTATING.map((r) => [r.id, AR.rotRanking(board, r.id).filter((x, i) => i > 0 && x.rank === 1).map((x) => x.e.name).join(', ')]));
    body = AR.ROTATING.map((r) => {
      const x = h[r.id];
      return `<div class="ar-row tap${x ? me(x.e) : ''}" data-act="arenaRot" data-id="${r.id}" role="button">${T.medal({ tier: x ? 'gold' : '', ico: r.ico }, !x)}
        <span class="ar-main"><b>${esc(r.name)}</b><span class="small muted">${esc(r.desc)}</span></span>
        <span class="ar-who">${x ? `${who(x.e)}<span class="small">${esc(x.text)}</span>${rotTies[r.id] ? tieTag(`ex æquo avec ${esc(rotTies[r.id])}`) : ''}` : '<span class="small muted">Personne</span>'}</span><span class="ar-go">›</span></div>`;
    }).join('');
  } else if (ui.arena === 'cmp') {
    body = compareHtml(c, board);
  } else if (ui.arena === 'ses') {
    const days = AR.sessionDays(board);
    const day = days.includes(ui.arenaDay) ? ui.arenaDay : days[0];
    if (!day) body = '<p class="empty">Aucune séance pour l’instant : lancez des dés !</p>';
    else {
      const aw = AR.sessionAwards(board, day);
      const here = Object.values(board).filter((e) => e.days?.[day]).sort((a, b) => (+b.days[day].rolls || 0) - (+a.days[day].rolls || 0) || a.name.localeCompare(b.name, 'fr'));
      body = `<div class="field"><select data-act-change="arenaDay">${days.map((d) => `<option value="${d}" ${d === day ? 'selected' : ''}>${esc(sessionLabel(gs, d))}${d === T.sessionDay() ? ' (en cours)' : ''}</option>`).join('')}</select></div>
        ${day === T.sessionDay() ? '<p class="small muted" style="margin:6px 0">Séance en cours : les distinctions peuvent encore changer de main.</p>' : ''}
        ${aw.map((x) => `<div class="ar-row tap${x.who.some((e) => e.cid === c.id) ? ' me' : ''}" data-act="arenaAward" data-id="${x.a.id}" data-day="${day}" role="button">${T.medal({ tier: 'silver', ico: x.a.ico })}
          <span class="ar-main"><b>${esc(x.a.name)}</b><span class="small muted">${esc(x.a.desc)}</span></span>
          <span class="ar-who">${x.who.map((e) => `<b>${esc(e.name)}</b>`).join(', ')}<span class="small">${esc(x.text)}</span>${x.who.length > 1 ? tieTag() : ''}</span><span class="ar-go">›</span></div>`).join('') || '<p class="empty">Pas encore de distinction pour cette séance.</p>'}
        ${here.length ? `<table class="ar-table small"><tr class="muted"><th></th><th>Tests</th><th>🍀</th><th>💀</th><th>⚔️</th><th>DR</th></tr>
          ${here.map((e) => { const d = e.days[day]; return `<tr class="${me(e)}"><td>${esc(e.name)}</td><td>${+d.rolls || 0}</td><td>${+d.crit || 0}</td><td>${+d.fumble || 0}</td><td>${+d.hits || 0}</td><td>${d.bestSL ? `+${d.bestSL}` : '—'}</td></tr>`; }).join('')}</table>` : ''}`;
    }
  } else {
    const { r, list } = AR.ranking(board, ui.arenaRank);
    body = `<div class="field"><select data-act-change="arenaRank">${AR.RANKINGS.map((x) => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>${x.ico} ${esc(x.name)}</option>`).join('')}</select></div>
      ${r.note ? `<p class="small muted" style="margin:6px 0">${esc(r.note)}</p>` : ''}
      ${list.map((x) => `<div class="ar-row rank tap${me(x.e)}" data-act="arenaPlayer" data-id="${esc(x.e.cid)}" role="button"><span class="ar-rank">${RANK_MEDALS[x.rank - 1] || x.rank}</span>
        <span class="ar-main"><span>${who(x.e)}${isTie(list, x) ? ` ${tieTag()}` : ''}</span></span><span class="ar-who"><b>${esc(x.text)}</b></span>
        ${group.isAdmin && x.e.cid !== c.id ? `<button class="icon-btn" data-act="arenaDel" data-id="${esc(x.e.cid)}" aria-label="Retirer du classement">${icon('x')}</button>` : ''}</div>`).join('') || '<p class="empty">Personne pour l’instant.</p>'}`;
  }
  return `<section class="card">
    <h2>Arène</h2>
    <div class="ar-chips" style="margin-bottom:8px">${chip('rot', '🏆 Tournants')}${chip('ses', '🌙 Séance')}${chip('rank', '📊 Classements')}${chip('cmp', '🔍 Comparer')}</div>
    ${body}
    <p class="small muted" style="margin:10px 0 0">${n} personnage${n > 1 ? 's' : ''}. Chacun apparaît ici dès qu’il est ouvert sur un appareil du groupe. Une séance va jusqu’à 6 h du matin.</p>
  </section>`;
}

function commit(rerender = true) {
  trophyCheck(C());
  C().updatedAt = Date.now();
  store.save();
  if (rerender) render();
}

// ================= État de l'interface =================
const ui = {
  tab: localStorage.getItem('whfrp4.tab') || 'fiche',
  // Mode de la fiche : 'normal' (verrouillée), 'prog' (dépense d'XP), 'libre' (saisie sans coût)
  mode: 'normal',
  get levelUp() { return this.mode === 'prog'; },
  set levelUp(v) { this.mode = v ? 'prog' : 'normal'; },
  skillFilter: localStorage.getItem('whfrp4.skillFilter') || 'all',
  arena: 'rot', arenaRank: 'trophies', arenaDay: '', arenaCmp: 'all',
};

const isFree = () => ui.mode === 'libre';
const MODES = {
  normal: { label: 'Normal', icon: 'check', desc: 'Pour jouer : caractéristiques, compétences et talents sont verrouillés. Les toucher lance un test.' },
  prog: { label: 'Progression', icon: 'star', desc: 'Dépenser l’XP gagnée : les boutons + augmentent caractéristiques, compétences et talents.' },
  libre: { label: 'Libre', icon: 'edit', desc: 'Saisir un personnage déjà avancé ou corriger une erreur : tout se modifie sans coût d’XP.' },
};

const TABS = [
  ['fiche', 'Fiche', 'sheet'], ['sante', 'Combat', 'sword'], ['magie', 'Magie', 'wand'], ['sac', 'Sac', 'bag'],
  ['prog', 'Progrès', 'up'], ['carnet', 'Carnet', 'book'], ['journal', 'Journal', 'scroll'], ['groupe', 'Groupe', 'users'], ['biblio', 'Biblio', 'library'],
];

// ================= Champs de formulaire =================
const F = {
  text: (name, label, val, cls = '', attrs = '') => `<div class="field ${cls}"><label>${label}</label><input name="${name}" value="${esc(val)}" ${attrs}></div>`,
  num: (name, label, val, cls = '', attrs = '') => `<div class="field ${cls}"><label>${label}</label><input type="number" inputmode="numeric" name="${name}" value="${esc(val)}" ${attrs}></div>`,
  area: (name, label, val, cls = 'full') => `<div class="field ${cls}"><label>${label}</label><textarea name="${name}">${esc(val)}</textarea></div>`,
  select: (name, label, val, opts, cls = '') => `<div class="field ${cls}"><label>${label}</label><select name="${name}">${opts.map((o) => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('')}</select></div>`,
};
const charOpts = R.CHARS.map((c) => [c.key, `${c.key} — ${c.name}`]);
const num = (v) => (v === '' || v == null || isNaN(+v) ? 0 : +v);

// Champ lié directement au personnage (enregistré à la frappe)
const bind = (path, val, type = 'text', attrs = '') => type === 'area'
  ? `<textarea data-bind="${path}" ${attrs}>${esc(val)}</textarea>`
  : `<input data-bind="${path}" ${type === 'number' ? 'type="number" inputmode="numeric" data-num' : ''} value="${esc(val)}" ${attrs}>`;

function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
  o[keys.at(-1)] = value;
}

// ================= Dialogues =================
function openDialog({ title, body, actions = [], onOpen, cls = '' }) {
  dlg.innerHTML = `<form class="card ${cls}" autocomplete="off"><div class="dlg-body"><h2>${esc(title)}</h2>${body}</div><div class="dlg-actions">${actions.map((a, i) => a === 'spacer'
    ? '<span class="spacer"></span>'
    : `<button type="${a.primary ? 'submit' : 'button'}" class="btn ${a.cls || ''}" data-i="${i}">${a.label}</button>`).join('')}</div></form>`;
  const form = dlg.querySelector('form');
  const run = (a) => { const r = a.onClick ? a.onClick(form) : undefined; if (r !== false) dlg.close(); };
  dlg.querySelectorAll('.dlg-actions button').forEach((b) => {
    if (b.type === 'button') b.onclick = () => run(actions[b.dataset.i]);
  });
  form.onsubmit = (e) => { e.preventDefault(); const a = actions.find((x) => x.primary); if (a) run(a); };
  dlg.showModal();
  onOpen?.(form);
}
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
const cancel = { label: 'Annuler', cls: 'ghost' };

function confirmDialog(title, text, okLabel, onOk) {
  openDialog({ title, body: `<p>${text}</p>`, actions: [cancel, { label: okLabel, primary: true, onClick: onOk }] });
}

// ================= Connexion : compte Google ou e-mail + mot de passe (sans compte Google, iPad…) =================
const authErr = (e) => ({
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect',
  'auth/wrong-password': 'E-mail ou mot de passe incorrect',
  'auth/user-not-found': 'Aucun compte avec cet e-mail',
  'auth/invalid-email': 'Adresse e-mail invalide',
  'auth/missing-email': 'E-mail manquant',
  'auth/missing-password': 'Mot de passe manquant',
  'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail : connecte-toi',
  'auth/weak-password': 'Mot de passe trop court (6 caractères minimum)',
  'auth/too-many-requests': 'Trop d’essais : réessaie dans quelques minutes',
  'auth/network-request-failed': 'Pas de connexion internet',
  'auth/operation-not-allowed': 'Connexion par e-mail non activée dans Firebase (voir README)',
  'auth/popup-blocked': 'Fenêtre Google bloquée par le navigateur',
  'auth/popup-closed-by-user': 'Fenêtre Google fermée',
  'auth/cancelled-popup-request': 'Fenêtre Google fermée',
  'auth/unauthorized-domain': 'Domaine non autorisé dans Firebase (voir README)',
}[e?.code] || e?.message || 'Erreur de connexion');

function loginDialog() {
  return new Promise((resolve, reject) => {
    let mode = 'login', done = false;
    const st = { email: '', pw: '', name: '' };
    const draw = (msg = '') => {
      const isNew = mode === 'new';
      dlg.innerHTML = `<form class="card"><div class="dlg-body"><h2>${isNew ? 'Créer un compte' : 'Connexion'}</h2>
        <p class="small muted">Le compte sert à retrouver tes personnages sur tous tes appareils et à rejoindre un groupe.</p>
        ${isNew ? '' : `<button type="button" class="btn" id="lg-google" style="width:100%;justify-content:center">Continuer avec Google</button>
        <p class="small muted" style="text-align:center;margin:12px 0 4px">ou avec ton e-mail (iCloud, Gmail, Outlook…)</p>`}
        ${isNew ? `<div class="field"><label>Pseudo (affiché aux autres joueurs)</label><input id="lg-name" autocomplete="nickname" value="${esc(st.name)}"></div>` : ''}
        <div class="field"><label>E-mail</label><input id="lg-email" type="email" autocomplete="email" autocapitalize="off" value="${esc(st.email)}"></div>
        <div class="field"><label>Mot de passe${isNew ? ' (6 caractères minimum)' : ''}</label><input id="lg-pw" type="password" autocomplete="${isNew ? 'new-password' : 'current-password'}" value="${esc(st.pw)}"></div>
        ${msg ? `<p class="small" style="color:var(--blood)">${esc(msg)}</p>` : ''}
        <p class="small" style="margin-bottom:0">${isNew
          ? '<a href="#" id="lg-mode">J’ai déjà un compte</a>'
          : '<a href="#" id="lg-mode">Créer un compte</a> · <a href="#" id="lg-reset">Mot de passe oublié</a>'}</p></div>
        <div class="dlg-actions"><button type="button" class="btn ghost" id="lg-cancel">Annuler</button><button type="submit" class="btn" id="lg-ok">${isNew ? 'Créer le compte' : 'Se connecter'}</button></div></form>`;
      const $ = (id) => dlg.querySelector('#' + id);
      const keep = () => { st.email = $('lg-email').value; st.pw = $('lg-pw').value; if ($('lg-name')) st.name = $('lg-name').value; };
      const busy = (on) => dlg.querySelectorAll('button, input').forEach((el) => { if (el.id !== 'lg-cancel') el.disabled = on; });
      const run = async (fn) => {
        keep(); busy(true);
        try { await fn(); done = true; dlg.close(); resolve(); } catch (e) { busy(false); draw(authErr(e)); }
      };
      dlg.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        run(() => (isNew ? cloud.signUpEmail(st.email, st.pw, st.name) : cloud.signInEmail(st.email, st.pw)));
      };
      $('lg-cancel').onclick = () => dlg.close();
      if ($('lg-google')) $('lg-google').onclick = () => run(() => cloud.signInGoogle());
      $('lg-mode').onclick = (e) => { e.preventDefault(); keep(); mode = isNew ? 'login' : 'new'; draw(); };
      if ($('lg-reset')) $('lg-reset').onclick = async (e) => {
        e.preventDefault(); keep();
        if (!st.email.trim()) return draw('Saisis d’abord ton e-mail');
        try { await cloud.resetPassword(st.email); toast('E-mail de réinitialisation envoyé (vérifie aussi les spams)'); }
        catch (err) { draw(authErr(err)); }
      };
      (isNew ? $('lg-name') : $('lg-email')).focus();
    };
    draw();
    if (!dlg.open) dlg.showModal();
    dlg.addEventListener('close', () => {
      if (!done) reject(Object.assign(new Error('Connexion annulée'), { code: 'auth/popup-closed-by-user' }));
    }, { once: true });
  });
}
cloud.setLoginUI(loginDialog);

// ================= Talents de carrière =================
// État d'un talent de la carrière pour ce personnage (pris, maximum, coût, échelon futur)
function careerTalentState(c, entry, levelIdx) {
  const owned = R.ownedForEntry(c, entry);
  const choice = R.talentNeedsChoice(entry);
  const max = R.talentMax(c, store.findTalent(entry)?.max);
  // Talent « au choix » : chaque nouvelle précision repart de zéro
  const times = choice ? 0 : owned.reduce((n, t) => n + (+t.times || 0), 0);
  const atMax = !choice && max != null && times >= max;
  return { owned, choice, max, times, atMax, future: levelIdx + 1 > R.careerLevel(c), cost: R.talentCost(times, true, c) };
}
// Ordre d'affichage : échelon actuel, puis les précédents, puis les suivants
function careerLevelOrder(c) {
  const lvl = R.careerLevel(c);
  return [lvl - 1, ...[...Array(lvl - 1).keys()].reverse(), ...[0, 1, 2, 3].filter((i) => i >= lvl)];
}
function ownedLabel(st) {
  return st.owned.length ? `✓ ${st.owned.map((t) => `${esc(t.name)}${+t.times > 1 ? ` ×${t.times}` : ''}`).join(', ')}` : '';
}
// Ligne d'un talent de carrière dans le Progrès : nom, déjà pris, achat au prix normal
function careerTalentLine(c, e, li) {
  const st = careerTalentState(c, e, li);
  const can = !st.atMax && st.cost <= avail(c);
  return `<div class="ct-line"><button type="button" class="ct-n ct-info" data-act="careerTalentInfo" data-entry="${esc(e)}" data-l="${li}">
      <span class="ct-name">${esc(e)} <span class="ct-i" aria-hidden="true">ⓘ</span></span>${st.owned.length ? `<span class="small muted ct-own">${ownedLabel(st)}${st.atMax ? ' · maximum atteint' : ''}</span>` : ''}${talentExcerpt(e)}</button>
    ${st.atMax ? '<span class="ct-max">max</span>'
      : c.freeTalent && !st.future ? `<button class="btn small gold" data-act="takeFreeTalent" data-entry="${esc(e)}">🎁 Prendre</button>`
      : !ui.levelUp ? '' : `<button class="btn small ${can ? 'gold' : 'ghost'}" data-act="buyCareerTalent" data-entry="${esc(e)}" ${can ? '' : 'disabled'}>${icon('plus')} ${st.cost} XP</button>`}</div>`;
}
// Carte « talent offert » du Progrès, tant qu'il n'a pas été choisi
function freeTalentBanner(c) {
  if (!c.freeTalent) return '';
  return `<div class="lvl-banner" style="margin:10px 0">🎁 <span><b>Talent offert</b> pour l'arrivée à l'échelon ${c.freeTalent} : choisis-en un de cet échelon ou d'un échelon plus bas (bouton « Prendre » ci-dessous). Les autres restent à acheter avec ton XP.
    <button class="btn small gold" data-act="takeFreeTalent">Choisir</button> <button class="btn small ghost" data-act="dropFreeTalent">Déjà réglé</button></span></div>`;
}
function careerTalentPicker(c, buying, gift = false) {
  if (!c.career?.name) return '';
  const lvl = R.careerLevel(c);
  const levels = careerLevelOrder(c).map((i) => {
    const L = c.career.levels[i];
    if (!L?.talents?.length) return '';
    const rows = L.talents.map((e) => {
      const st = careerTalentState(c, e, i);
      const off = st.future || st.atMax;
      const status = st.future ? 'plus tard'
        : st.atMax ? `✓ max ${st.times}/${st.max}`
        : [ownedLabel(st), gift ? '<b>🎁 offert</b>' : buying ? `<b class="${st.cost > avail(c) ? 'bad' : ''}">${st.cost} XP</b>` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="ct-row ${off ? 'off' : ''}" data-entry="${esc(e)}" ${off ? 'disabled' : ''}>
        <span class="ct-n"><span>${esc(e)}${i + 1 === lvl ? ' <span class="career-mark" title="Un talent de l’échelon actuel est nécessaire pour le terminer">◆</span>' : ''}</span>${talentExcerpt(e)}</span>
        <span class="ct-s">${status}</span></button>`;
    }).join('');
    return `<div class="ct-level ${i + 1 > lvl ? 'future' : ''}"><div class="ct-h">Échelon ${i + 1} · ${esc(L.title || '')}${i + 1 === lvl ? ' <span class="tag">actuel</span>' : ''}</div>${rows}</div>`;
  }).join('');
  return `<div class="ct-pick">${levels}</div>
    <div class="field full" id="ctChoice" hidden><label id="ctChoiceLbl">Précision</label><input name="ctSpec" placeholder="ex. Forêts, Vue, Nobles…"></div>`;
}

// Ce que fait un talent, en deux lignes au plus (description de la bibliothèque)
function talentExcerpt(entry) {
  const d = store.findTalent(entry)?.desc;
  return d ? `<span class="ct-desc">${esc(d)}</span>` : '';
}
// Fiche d'un talent de la carrière : effet, maximum, tests, et achat si possible
function showCareerTalentInfo(c, entry, levelIdx) {
  const info = store.findTalent(entry);
  const st = careerTalentState(c, entry, levelIdx);
  const can = !st.future && !st.atMax && st.cost <= avail(c);
  openDialog({
    title: entry,
    body: `<p class="small" style="margin:0 0 8px">${[
      `Échelon ${levelIdx + 1}`,
      info?.max ? `Max : ${esc(info.max)}${st.max != null ? ` (= ${st.max} pour toi)` : ''}` : '',
      st.owned.length ? ownedLabel(st) : '',
    ].filter(Boolean).join(' · ')}</p>
      ${info?.tests && info.tests !== '-' ? `<p class="small" style="margin:0 0 8px"><b>Tests :</b> ${esc(info.tests)}</p>` : ''}
      <p style="margin:0 0 10px;white-space:pre-line">${esc(info?.desc || 'Pas encore de description dans la bibliothèque du groupe.')}</p>
      ${st.future ? '<p class="small muted" style="margin:0">Disponible à cet échelon de ta carrière.</p>'
        : st.atMax ? '<p class="small muted" style="margin:0">Maximum atteint.</p>'
        : !ui.levelUp ? `<p class="small muted" style="margin:0">Coût : ${st.cost} XP. Passe en mode progression pour l’acheter.</p>` : ''}`,
    actions: [{ label: 'Fermer', cls: 'ghost', primary: !(can && ui.levelUp) },
      ...(ui.levelUp && !st.future && !st.atMax ? [{ label: `Acheter · ${st.cost} XP`, cls: can ? 'gold' : 'ghost', primary: can,
        onClick: () => { if (!can) { toast(`Il te manque ${st.cost - avail(c)} XP`); return false; } setTimeout(() => A.buyCareerTalent({ dataset: { entry } }), 0); } }] : [])],
  });
}

// Talent en lecture seule (modes normal et progression)
function showTalentCard(c, t) {
  const info = store.findTalent(t.name);
  const max = R.talentMax(c, info?.max);
  const inC = R.talentInCareer(c, t.name);
  openDialog({
    title: t.name,
    body: `<p style="margin:0 0 8px"><b>Niveau ${+t.times || 0}</b>${max != null ? ` sur ${max} maximum` : ''}${inC ? ' · ◆ talent de carrière' : ''}</p>
      ${info?.tests && info.tests !== '-' ? `<p class="small" style="margin:0 0 8px"><b>Tests :</b> ${esc(info.tests)}</p>` : ''}
      <p style="margin:0 0 10px">${esc(t.desc || info?.desc || 'Pas de description.')}</p>
      <p class="small muted" style="margin:0">${ui.levelUp ? 'Utilise le bouton + de la Fiche pour l’augmenter.' : 'Pour le modifier, passe en mode libre (bouton en haut).'}</p>`,
    actions: [{ label: 'Fermer', cls: 'ghost', primary: true }],
  });
}

// ================= XP =================
function spend(c, cost, label, undo) {
  if (cost > avail(c)) { toast(`Il te manque ${cost - avail(c)} XP`); return false; }
  c.xp.spent = (+c.xp.spent || 0) + cost;
  c.xpLog.unshift({ id: R.uid(), date: Date.now(), kind: 'spend', amount: cost, label, undo });
  levelUp(label, undo); // effet « level up » à chaque augmentation
  T.holdFor(undo?.type === 'level' || undo?.type === 'career' ? 2400 : 1600);
  return true;
}

function gainXp(c, amount, label) {
  c.xp.total = (+c.xp.total || 0) + amount;
  c.xpLog.unshift({ id: R.uid(), date: Date.now(), kind: 'gain', amount, label: label || 'Gain d\'expérience', undo: { type: 'gain' } });
}

function undoLast(c) {
  const e = c.xpLog.find((x) => !x.undone);
  if (!e) return;
  const u = e.undo || {};
  if (e.kind === 'gain') {
    if (avail(c) < e.amount) { toast('Impossible : cet XP a déjà été dépensé'); return; }
    c.xp.total -= e.amount;
  } else {
    c.xp.spent -= e.amount;
    if (u.type === 'char') c.chars[u.key].advances = Math.max(0, c.chars[u.key].advances - 1);
    if (u.type === 'skill') { const s = c.skills.find((x) => x.id === u.id); if (s) s.advances = Math.max(0, s.advances - 1); }
    if (u.type === 'talent') {
      const i = c.talents.findIndex((t) => R.norm(t.name) === R.norm(u.name));
      if (i >= 0) { c.talents[i].times--; if (c.talents[i].times <= 0) c.talents.splice(i, 1); }
      if (u.free) c.freeTalent = u.free; // talent offert : de nouveau à choisir
    }
    if (u.type === 'spell') { const sp = c.spells.find((x) => R.norm(x.name) === R.norm(u.name)); if (sp) sp.learned = false; }
    if (u.type === 'level') { c.career.level = u.prev; c.freeTalent = u.prevFree ?? null; }
    if (u.type === 'career') { c.freeTalent = u.prevFree ?? null; c.career = u.prevCareer; c.careerHistory.pop(); if ('prevClass' in u) c.className = u.prevClass; }
  }
  e.undone = true;
  toast(`Annulé : ${e.label}`);
  commit();
}

const plusBtn = (c, cost, act, data, inCareer = true) => (cost <= avail(c)
  ? `<button class="plus ${inCareer ? '' : 'out'}" data-act="${act}" ${data} title="${inCareer ? '' : 'Hors carrière : coût doublé, seulement avec l’accord du MJ'}">${icon('plus')}${cost}</button>`
  : `<span class="cost-na" title="Il te manque ${cost - avail(c)} XP">${icon('plus')}${cost}</span>`);

// ================= Rendu =================
let welcomeOpened = false;
// Guide du joueur (aide/index.html, gardé hors ligne) : bouton « ? » en haut à droite
const helpBtn = `<a class="icon-btn" href="aide/" aria-label="Aide" title="Aide">${icon('help')}</a>`;
function renderWelcome() {
  const st = store.status;
  $app.innerHTML = `<div class="shell">
    <header class="topbar">
      <div class="who"><span class="crest">?</span><span class="who-txt"><div class="who-name">Aucun personnage</div><div class="who-sub">Crée ton premier personnage</div></span></div>
      ${helpBtn}
    <button id="syncBtn" class="icon-btn sync-${st.state}" data-act="syncNow" title="${esc(st.message)}" aria-label="Synchronisation">${icon('cloud')}<span class="sync-dot"></span></button>
      <button class="icon-btn" data-act="menu" aria-label="Menu">${icon('dots')}</button>
    </header>
    <main><section class="card welcome">
      <h2>Bienvenue</h2>
      <p>Commence par créer ton personnage : nom, race et carrière. Son schéma de carrière est chargé depuis la bibliothèque du groupe.</p>
      <button class="btn gold block" data-act="newCharacter">${icon('plus')} Créer un personnage</button>
      <p class="small muted" style="margin:14px 0 0">Tu as déjà un personnage sur un autre appareil ? Touche le <b>nuage</b> pour te connecter : il reviendra tout seul. Tu as un fichier ? Menu <b>⋮</b> › Importer.</p>
    </section></main>
  </div>`;
  // À la première ouverture sans personnage : la fenêtre de création s'ouvre directement
  if (!welcomeOpened && !dlg.open) { welcomeOpened = true; setTimeout(() => { if (!C() && !dlg.open) A.newCharacter(); }, 300); }
}

function render() {
  const c = C();
  if (!c) { renderWelcome(); return; }
  syncTableRules();
  if (ui.tab === 'magie' && !R.isCaster(c)) ui.tab = 'carnet';
  if (trophyCheck(c)) { c.updatedAt = Date.now(); store.save(); }
  const y = window.scrollY;
  $app.innerHTML = `<div class="shell ${ui.levelUp ? 'lvl' : ''} ${isFree() ? 'free' : ''}">
    ${topbar(c)}
    ${isFree() ? `<div class="lvl-banner free-banner">${icon('edit')}<span><b>Mode libre</b> — les modifications ne coûtent pas d’XP. Touche une valeur pour la changer. <button class="btn small ghost" data-act="setMode" data-m="normal">Terminer</button></span></div>` : ''}
    ${ui.levelUp ? `<div class="lvl-banner">${icon('star')}<span><b>Mode progression</b> — ${avail(c)} XP à dépenser. Les boutons <b>+</b> dorés apparaissent quand tu as assez d'XP ; les rosés sont hors carrière (coût ×2, seulement avec l’accord du MJ).</span></div>` : ''}
    <main>${VIEWS[ui.tab](c)}</main>
    <nav class="tabs">${TABS.filter(([k]) => k !== 'magie' || R.isCaster(c)).map(([k, l, i]) => `<button class="${ui.tab === k ? 'active' : ''}" data-act="tab" data-tab="${k}">${icon(i)}<span>${l}</span></button>`).join('')}</nav>
  </div>`;
  window.scrollTo(0, y);
  if (ui.tab === 'biblio' && ui.libSearch) filterLib(ui.libSearch);
  if (ui.tab === 'journal') { afterJournal(); if (ui.jSearch) filterJournal(); } else { sketchCtl = null; stopSketchWatch(); }
}

function topbar(c) {
  const lvl = R.careerLevel(c);
  const title = c.career.levels[lvl - 1]?.title;
  const sub = [c.species, c.career.name, title ? `${title} (échelon ${lvl})` : (c.career.name ? `échelon ${lvl}` : '')].filter(Boolean).join(' · ');
  const st = store.status;
  return `<header class="topbar">
    <button class="who" data-act="characters" aria-label="Changer de personnage">
      <span class="crest">${esc((c.name || '?').trim().charAt(0).toUpperCase())}</span>
      <span class="who-txt"><div class="who-name">${esc(c.name || 'Sans nom')}</div><div class="who-sub">${esc(sub || 'Touchez pour gérer vos personnages')}</div></span>
    </button>
    <button class="lvl-toggle mode-${ui.mode} ${ui.levelUp ? 'on' : ''}" data-act="modeMenu" aria-label="Mode : ${MODES[ui.mode].label}">${icon(MODES[ui.mode].icon)}<span>${ui.mode === 'libre' ? 'Libre' : `${avail(c)} XP`}</span></button>
    ${helpBtn}
    <button id="syncBtn" class="icon-btn sync-${st.state}" data-act="syncNow" title="${esc(st.message)}" aria-label="Synchronisation">${icon('cloud')}<span class="sync-dot"></span></button>
    <button class="icon-btn" data-act="menu" aria-label="Menu">${icon('dots')}</button>
  </header>`;
}

// ---------- Fiche ----------
function viewFiche(c) {
  const mv = R.movement(c);
  const chars = R.CHARS.map(({ key, name }) => {
    const ch = c.chars[key];
    const inC = R.charInCareer(c, key);
    const v = R.charValue(c, key);
    const tb = R.talentCharBonus(c, key);
    const ib = R.itemCharBonus(c, key);
    return `<div class="char ${inC ? 'career' : ''}" data-act="editChar" data-k="${key}" title="${name}${tb.value ? ` — +${tb.value} ${tb.names.join(', ')}` : ''}${ib.value ? ` — ${esc(ib.names.join(', '))}` : ''}">
      <span class="ck">${key}</span><span class="cv">${v}</span>
      <span class="cb">${ch.initial}${ch.advances ? ` + ${ch.advances}` : ''}${ch.modifier ? ` ${ch.modifier > 0 ? '+' : ''}${ch.modifier}` : ''}${tb.value ? ` <b class="tal">+${tb.value}★</b>` : ''}${ib.value ? ` <b class="tal">${ib.value > 0 ? '+' : ''}${ib.value}${fxIcon(ib.value)}</b>` : ''}</span>
      ${ui.levelUp ? plusBtn(c, R.advanceCost('char', +ch.advances || 0, inC), 'buyChar', `data-k="${key}"`, inC) : ''}
    </div>`;
  }).join('');

  let skills = [...c.skills].sort((a, b) => R.skillLabel(a).localeCompare(R.skillLabel(b), 'fr'));
  if (ui.skillFilter === 'acquired') skills = skills.filter((s) => +s.advances > 0);
  if (ui.skillFilter === 'career') skills = skills.filter((s) => R.skillInCareer(c, s));
  const hints = skillTalentHints(c);
  const skillRows = skills.map((s) => {
    const inC = R.skillInCareer(c, s);
    const adv = +s.advances || 0;
    const h = hints.get(s.id) || [];
    // Équipement : bonus sur la compétence ou sur sa caractéristique (+10 Dex pour Art) → total en couleur, « base +bonus » dessous
    const isb = R.itemSkillBonus(c, s); const icb = R.itemCharBonus(c, s.char);
    const eq = isb.value + icb.value; const total = R.skillValue(c, s);
    const st = eq
      ? `<span class="st ${eq > 0 ? 'boosted' : 'malus'}" title="${esc([...isb.names, ...icb.names.map((n) => `${n} (${s.char})`)].join(', '))}"><span>${total}</span><small>${total - eq} ${eq > 0 ? '+' : '−'}${Math.abs(eq)}${fxIcon(eq)}</small></span>`
      : `<span class="st">${total}</span>`;
    return `<div class="skill ${adv ? '' : 'zero'}" data-act="editSkill" data-id="${s.id}" role="button">
      <span class="sn"><b>${esc(R.skillLabel(s))}</b>${inC ? '<span class="career-mark">◆</span>' : ''}${h.length ? `<span class="talent-mark" title="${esc(h.map((x) => x.name).join(', '))}">★</span>` : ''}</span>
      <span class="sc">${s.char}</span><span class="sa">${adv || '–'}</span>${st}
      ${ui.levelUp ? `<span>${plusBtn(c, R.advanceCost('skill', adv, inC), 'buySkill', `data-id="${s.id}"`, inC)}</span>` : ''}
    </div>`;
  }).join('') || '<div class="empty">Aucune compétence ici.</div>';

  // Niveau d'un talent : chiffre + points du maximum (ou « / max » au-delà de 6)
  const talentLevel = (t, max, inC) => {
    const n = +t.times || 0;
    const over = max != null && n > max;
    const marks = max == null ? '' : max <= 6
      ? `<span class="tlv-pips">${Array.from({ length: max }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`
      : `<span class="tlv-of">/ ${max}</span>`;
    const tip = max != null ? `Niveau ${n} sur ${max} maximum${over ? ' : au-dessus du maximum !' : ''}` : `Niveau ${n}`;
    return `<span class="tlv ${inC ? 'gold' : ''} ${over ? 'over' : ''}" title="${tip}"><span class="tlv-k">Niv.</span><b>${n}</b>${marks}</span>`;
  };
  const talents = c.talents.map((t, i) => {
    const inC = R.talentInCareer(c, t.name);
    const info = store.findTalent(t.name);
    const max = R.talentMax(c, info?.max);
    const atMax = max != null && (+t.times || 0) >= max;
    const desc = t.desc || info?.desc || '';
    return `<div class="list-item" data-act="editTalent" data-i="${i}" role="button">
      ${talentLevel(t, max, inC)}
      <span class="li-main"><div class="li-title">${esc(t.name)}${inC ? ' <span class="career-mark" style="color:var(--gold);font-size:10px">◆</span>' : ''}</div>${desc ? `<div class="li-sub">${esc(desc)}</div>` : ''}${info?.tests && info.tests !== 'Aucun' ? `<div class="small muted">Tests : ${esc(info.tests)}</div>` : ''}</span>
      ${ui.levelUp ? (atMax ? '<span class="cost-na">max</span>' : plusBtn(c, R.talentCost(+t.times || 0, inC, c), 'buyTalent', `data-i="${i}"`, inC)) : ''}
    </div>`;
  }).join('') || '<div class="empty">Aucun talent pour l\'instant.</div>';

  return `<div class="grid three">
    <section class="card span-2" style="grid-column:1/-1">
      <h2>Caractéristiques</h2>
      <div class="chars">${chars}</div>
      <div class="stats-row">
        <div class="stat" title="${mv.fleet ? `+${mv.fleet} Pieds Légers` : ''}"><div class="sk">Mouvement</div><div class="sv">${mv.move}${mv.fleet ? '<small class="tal">★</small>' : ''}</div></div>
        <div class="stat"><div class="sk">Marche</div><div class="sv">${mv.walk}</div></div>
        <div class="stat"><div class="sk">Course</div><div class="sv">${mv.run}</div></div>
      </div>
      <p class="small muted" style="margin:10px 0 0">${isFree() ? 'Touche une caractéristique pour la modifier.' : 'Touche une caractéristique pour faire un test.'} ◆ = dans votre carrière · ★ = bonus de talent.</p>
    </section>
    <section class="card" style="grid-column: span 2">
      <h2>Compétences</h2>
      <div class="filters">
        ${[['all', 'Toutes'], ['acquired', 'Acquises'], ['career', 'Carrière ◆']].map(([k, l]) => `<button class="chip ${ui.skillFilter === k ? 'on' : ''}" data-act="skillFilter" data-f="${k}">${l}</button>`).join('')}
      </div>
      <div class="skills ${ui.levelUp ? '' : 'wide'}" style="--rows:${Math.max(1, Math.ceil(skills.length / 2))}">${skillRows}</div>
      ${ui.mode === 'normal' ? '' : `<div class="add-row"><button class="btn ghost small" data-act="addSkill">${icon('plus')} Compétence groupée ou avancée</button></div>`}
    </section>
    <section class="card">
      <h2>Talents</h2>
      ${talents}
      ${ui.mode === 'normal' ? '' : `<div class="add-row"><button class="btn ${ui.levelUp ? 'gold' : 'ghost'} small" data-act="addTalent">${icon('plus')} ${ui.levelUp ? 'Acheter un talent' : 'Ajouter un talent'}</button></div>`}
    </section>
  </div>`;
}

// ---------- Combat (ancien onglet Santé) ----------
// Gravure de Viollet-le-Duc (1874, domaine public), passée en encre sépia
// Illustration propre à la carrière quand elle existe (img/carrieres), sinon la gravure
const CAREER_FIGURES = {
  chasseur: ['chasseur'], marin: ['marin', 'batelier'], charlatan: ['charlatan'],
  sorcier: ['sorcier', 'sorciere', 'sorcier sauvage', 'sorciere de village'],
};
function figureKey(c) {
  const n = R.norm(c.career?.name);
  return Object.keys(CAREER_FIGURES).find((k) => CAREER_FIGURES[k].includes(n)) || null;
}
// L'illustration suit l'état de santé, en 4 étapes
const STAGED_FIGURES = ['charlatan', 'chasseur', 'sorcier', 'marin'];
const STAGE_LABELS = ['', 'Légèrement blessé', 'Blessé', 'Très blessé', 'À terre'];
function woundStage(c) {
  const max = R.maxWounds(c) || 1;
  const cur = Math.min(c.health.wounds ?? max, max);
  if (cur <= 0) return 4;
  const r = cur / max;
  return r > 0.5 ? 1 : r > 0.25 ? 2 : 3;
}
function figure(c) {
  const key = figureKey(c);
  if (key && STAGED_FIGURES.includes(key)) {
    const st = woundStage(c);
    return `<img class="fig career stage-${st}" src="img/carrieres/${key}-${st}.webp" alt="${esc(c.career.name)} : ${STAGE_LABELS[st]}" title="${STAGE_LABELS[st]}">`;
  }
  return key
    ? `<img class="fig career" src="img/carrieres/${key}.webp" alt="${esc(c.career.name)}" loading="lazy">`
    : '<img class="fig" src="img/armure.webp" alt="" loading="lazy">';
}

function viewSante(c) {
  const wb = R.woundsBreakdown(c);
  const max = wb.total;
  const cur = Math.min(c.health.wounds ?? max, max);
  const pct = max ? Math.max(0, cur / max * 100) : 0;
  const f = c.fate;
  const ap = R.armourPoints(c);
  const adv = +c.health.advantage || 0;
  const loc = (k) => { const l = R.LOCATIONS.find((x) => x.key === k); return `<div class="loc"><div class="lr">${l.range}</div><div class="lv">${ap[k]}</div><div class="ln">${l.name}</div></div>`; };
  const pips = (total, on, act, red = false) => total
    ? Array.from({ length: total }, (_, i) => `<button class="pip ${red ? 'red' : ''} ${i < on ? 'on' : ''}" data-act="${act}" data-n="${i}" aria-label="point ${i + 1}"></button>`).join('')
    : '<span class="small muted">—</span>';

  // Attaques : chaque arme dans l'ordre du Sac (prendre une arme en main ne la déplace pas) + les mains nues
  const weapons = [...c.weapons.map((w, i) => ({ w, i })), { w: { name: 'Mains nues', group: 'Bagarre', reach: 'Personnelle', damage: 'BF+0' }, i: -1 }];
  const tg = combatTalentGroups(c);
  const attackCard = ({ w, i }) => {
    const ws = R.weaponSkill(c, w);
    const d = R.weaponDamage(c, w);
    const bonus = [];
    if (ws.own.value) bonus.push([`${ws.own.value > 0 ? '+' : ''}${ws.own.value}`, 'arme']);
    if (R.hasQuality(w, 'acc10')) bonus.push(['+10', 'Précise']);
    if (adv) bonus.push([`+${adv * 10}`, 'Avantage']);
    const eff = ws.value + (R.hasQuality(w, 'acc10') ? 10 : 0) + adv * 10;
    const tdb = d != null ? R.talentDamageBonus(c, w) : { names: [] };
    const detail = (bonus.length
      ? `<div class="atk-bonus">${ws.base} ${bonus.map(([v, n]) => `<b>${v}</b> ${n}`).join(' ')}</div>`
      : '') + (tdb.names.length ? `<div class="atk-bonus">Dégâts : ${tdb.names.map((x) => `<b>${esc(x.split(' ')[0])}</b> ${esc(x.split(' ').slice(1).join(' '))}`).join(' ')}</div>` : '');
    // Arme pas en main : carte réduite (nom, attaque, dégâts) ; touchée, elle s'ouvre comme un tiroir pour tout consulter
    const off = i >= 0 && !R.inHand(w);
    const open = off && ui.openWeapons?.[i];
    const chevron = off ? `<button type="button" class="drawer-btn" data-act="weaponDrawer" data-i="${i}" aria-label="${open ? 'Réduire' : 'Ouvrir'}" aria-expanded="${open ? 'true' : 'false'}">${open ? '▾' : '▸'}</button>` : '';
    if (off && !open) {
      return `<div class="attack mini" data-act="weaponDrawer" data-i="${i}" role="button" aria-expanded="false">
        <div class="atk-head"><div class="li-title">${chevron}${esc(w.name)}</div>
          <span class="atk-right"><span class="mini-info">${eff} · <span class="dmg">${d != null ? d : esc(w.damage || '–')}</span></span>${handToggle(w, i)}</span></div>
      </div>`;
    }
    return `<div class="attack ${off ? 'opened' : ''}" data-act="rollAttack" data-i="${i}" role="button">
      <div class="atk-head"><div class="li-title">${chevron}${esc(w.name)}</div>${i >= 0 ? handToggle(w, i) : ''}</div>
      <div class="atk-main">
        <div class="li-sub">${esc(ws.label)}${w.reach ? ` · ${esc(w.reach)}` : ''}</div>
        ${detail}</div>
      <div class="atk-num"><span class="atk-val ${ws.trained ? '' : 'untrained'} ${eff !== ws.base ? 'boosted' : ''}">${eff}</span><span class="atk-lbl">${ws.ranged ? 'Tir' : 'Attaque'}</span></div>
      <div class="atk-num"><span class="atk-val dmg">${d != null ? d : esc(w.damage || '–')}</span><span class="atk-lbl">Dégâts</span></div>
      <span class="atk-die">${icon('die')}</span>
      ${(() => { const t = weaponTags(w) + talentTags(c, ws.ranged ? tg.ranged : tg.melee); return t ? `<div class="atk-tags">${t}</div>` : ''; })()}
    </div>`;
  };
  // Toujours l'ordre du Sac, mains nues à la fin ; les armes pas en main restent à leur place en cartes réduites
  const attacks = weapons.map(attackCard).join('');

  // Défense et ordre d'action
  const dodge = c.skills.find((s) => R.norm(s.name) === 'esquive');
  // Parade : la meilleure arme de mêlée en main, bonus Défensive (+10) compris ; sinon mains nues
  const parryW = R.parryWeapon(c);
  const melee = parryW ? R.weaponSkill(c, parryW) : R.weaponSkill(c, { group: 'Base', reach: 'Moyenne' });
  const parryDef = parryW ? R.parryBonus(parryW) : 0;
  // Esquive, Parade et Initiative dans la barre fixe, touchées pour lancer
  const ir = c.health.initRoll;
  const rollItem = (label, act, value, hint, extra = '', cls = '') => `<div class="cb-item cb-roll ${cls}" data-act="${act}" ${extra} role="button" aria-label="${label} : lancer">
      <span class="cb-k">${label}</span><b class="cb-val">${value}</b><span class="cb-hint">${hint || '&nbsp;'}</span></div>`;
  const defense = rollItem('Esquive', 'rollSkill', dodge ? R.skillValue(c, dodge) + adv * 10 : '–',
      dodge && adv ? `${R.skillValue(c, dodge)} <b>+${adv * 10}</b> Av.` : '', `data-id="${dodge?.id || ''}"`, 'cb-first')
    + rollItem('Parade', 'rollParry', melee.value + parryDef + adv * 10,
      adv || parryDef ? `${melee.value}${parryDef ? ` <b>+${parryDef}</b> Déf.` : ''}${adv ? ` <b>+${adv * 10}</b> Av.` : ''}` : '')
    + (ir
      ? rollItem('Initiative', 'initiative', ir.total, `${ir.i != null ? `I ${ir.i}` : `BI ${ir.bi}`}${ir.reflexes ? ` +${ir.reflexes}` : ''} + ${ir.die}`, '', 'init-set')
      : rollItem('Initiative', 'initiative', icon('die'), `I ${R.charValue(c, 'I')} + 1d10`));

  // Talents utiles en combat (d'après la bibliothèque)
  return `<div class="combat-bar">
      <div class="cb-item"><span class="cb-k">Blessures</span>
        <span class="cb-ctrl"><button data-act="wound" data-d="-1">−</button><b class="${cur <= 0 ? 'danger' : ''}">${cur}<small>/${max}</small></b><button data-act="wound" data-d="1">+</button></span></div>
      <div class="cb-item"><span class="cb-k">Avantage</span>
        <span class="cb-ctrl"><button data-act="adv" data-d="-1">−</button><b>${adv}</b><button data-act="adv" data-d="1">+</button></span></div>
      <div class="cb-item"><span class="cb-k">Chance</span>
        <span class="cb-ctrl"><button data-act="fortuneStep" data-d="-1" aria-label="Dépenser 1 point de Chance">−</button><b>${+f.fortune || 0}<small>/${R.maxFortune(c)}</small></b><button data-act="fortuneStep" data-d="1" aria-label="Regagner 1 point de Chance">+</button></span></div>
      ${defense}
    </div>
    <div class="grid three combat">
    <div class="stack">
      <section class="card">
        <h2>Attaques</h2>
        ${attacks}
        ${tg.general.length ? `<div class="tal-general"><span class="flabel">Général</span>${talentTags(c, tg.general)}</div>` : ''}
        ${tg.defense.length ? `<div class="tal-general"><span class="flabel">Défense</span>${talentTags(c, tg.defense)}</div>` : ''}
        <div class="add-row"><button class="btn ghost small" data-act="rollFree">${icon('die')} Autre test</button><button class="btn ghost small" data-act="rollDice">${icon('die')} Autres dés</button></div>
      </section>
    </div>
    <div class="stack">
      <section class="card wounds">
        <h2>Blessures</h2>
        <div class="big">${cur}<small> / ${max}</small></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="wound-btns">
          <button class="btn" data-act="wound" data-d="-5">−5</button><button class="btn" data-act="wound" data-d="-1">−1</button>
          <button class="btn green" data-act="wound" data-d="1">+1</button><button class="btn green" data-act="wound" data-d="5">+5</button>
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn gold" style="flex:1" data-act="damage">${icon('skull')} Encaisser un coup</button>
          <button class="btn ghost" style="flex:1" data-act="healFull">Soins complets</button>
        </div>
        <div class="breakdown">
          <div class="stat"><div class="sk">BF</div><div class="sv">${wb.sb}</div></div>
          <div class="stat"><div class="sk">BE×2</div><div class="sv">${wb.tb2}</div></div>
          <div class="stat"><div class="sk">BFM</div><div class="sv">${wb.wpb}</div></div>
          <div class="stat"><div class="sk">Robuste</div><div class="sv">${wb.hardy}</div></div>
          <div class="stat roll edit" data-act="woundsExtra" role="button" tabindex="0" aria-label="Autre bonus de Blessures : modifier"><div class="sk">Autre</div><div class="sv">${wb.extra}</div></div>
        </div>
        <div class="crits">
        ${c.health.criticals.length ? `<h3>Blessures critiques</h3>
        ${c.health.criticals.map((cr, i) => `<div class="list-item"><span class="li-main"><div class="li-title">${esc(cr.name)}</div><div class="li-sub">${esc(cr.location)}${cr.desc ? ` — ${esc(cr.desc)}` : ''}</div></span><button class="icon-btn" style="color:var(--blood)" data-act="healCrit" data-i="${i}" aria-label="Guérie">${icon('check')}</button></div>`).join('')}` : ''}
        <div class="add-row"><button class="btn ghost small" data-act="addCrit">${icon('plus')} Blessure critique</button></div>
        </div>
      </section>
      ${quickRollsCard(c, 'combat')}
      <section class="card">
        <h2>Notes de combat</h2>
        ${bind('combatNotes', c.combatNotes, 'area', 'placeholder="États en cours, effets, ennemi ciblé, rappel du MJ…" style="min-height:110px"')}
      </section>
    </div>
    <div class="stack">
      <section class="card">
        <h2>Points d'armure</h2>
        <div class="body-map ${woundStage(c) === 4 && STAGED_FIGURES.includes(figureKey(c)) ? 'down-fig' : figureKey(c) === 'sorcier' && !STAGED_FIGURES.includes('sorcier') ? 'wide-fig' : ''}">
          ${loc('tete')}${figure(c)}${loc('brasG')}
          ${loc('brasD')}${loc('corps')}
          ${loc('jambeD')}${loc('jambeG')}
          ${(() => {
            const sh = R.shield(c);
            return `<div class="loc shield-box ${sh ? '' : 'none'}" title="${sh ? `Bouclier ${sh.rating} : ${esc(sh.name)}` : 'Aucun bouclier'}">
              <div class="lr">🛡️ Bouclier</div><div class="lv">${sh ? sh.rating : '—'}</div><div class="ln">${sh ? esc(sh.name) : 'aucun'}</div></div>`;
          })()}
        </div>
        ${(c.activeSpells || []).filter((a) => +a.ap).map((a) => `<p class="small" style="margin:10px 0 0">✨ <b>${esc(a.name)}</b> : +${a.ap} PA partout${a.left != null ? ` · ${a.left} round${a.left > 1 ? 's' : ''}` : ''} <button class="btn ghost small" data-act="activeTick" data-id="${a.id}">−1 round</button></p>`).join('')}
      </section>
      <section class="card">
        <h2>Destin & Résilience</h2>
        <div class="fate-grid">
          <div class="fate-box"><div class="fk">Destin</div><div class="pips">${pips(+f.fate || 0, +f.fate || 0, 'noop')}</div></div>
          <div class="fate-box"><div class="fk">Chance${R.luckBonus(c) ? ' <span class="tal" title="Talent Chance">★</span>' : ''}</div><div class="pips">${pips(R.maxFortune(c), +f.fortune || 0, 'fortune')}</div></div>
          <div class="fate-box"><div class="fk">Résilience</div><div class="pips">${pips(+f.resilience || 0, +f.resilience || 0, 'noop', true)}</div></div>
          <div class="fate-box"><div class="fk">Détermination${R.strongMindBonus(c) ? ' <span class="tal" title="Talent Fort d\'Esprit">★</span>' : ''}</div><div class="pips">${pips(R.maxResolve(c), +f.resolve || 0, 'resolve', true)}</div></div>
        </div>
        ${f.motivation ? `<p class="small" style="margin:10px 0 0"><b>Motivation :</b> ${esc(f.motivation)}</p>` : ''}
        <div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="newSession">Nouvelle séance (Chance au max)</button></div>
        <details class="fate-help"><summary>À quoi ça sert ?</summary>
          <p><b>Chance</b> — dépense 1 point pour <b>relancer un test raté</b>, <b>ajouter +1 DR</b> à un test, ou <b>agir en premier</b> dans le round. Elle revient au maximum à chaque séance.</p>
          <p><b>Détermination</b> — dépense 1 point pour <b>ignorer la peur et la psychologie</b>, ou <b>les malus d’une blessure critique</b>, jusqu’à la fin du round suivant ; ou pour <b>retirer tes états</b> (sauf Inconscient). Tu la regagnes en agissant selon ta <b>Motivation</b>.</p>
          <p><b>Destin</b> et <b>Résilience</b> — on les <b>brûle</b>, et c’est définitif : un point de Destin pour <b>échapper à la mort</b>, un point de Résilience pour <b>échapper à une mutation</b>. Ce sont aussi les maximums de Chance et de Détermination.</p>
          <p class="small muted">Résumé : les règles complètes sont dans ton livre.</p>
        </details>
      </section>
    </div>
  </div>
  <div class="combat-end"><button class="btn ghost" data-act="adv" data-d="reset">Fin du combat · Avantage et initiative à 0</button><span class="small muted">+10 par point d'Avantage aux tests de combat (ajouté automatiquement aux jets).</span></div>`;
}

// Bulle d'effet d'une qualité, ouverte au toucher (les infobulles au survol n'existent pas sur tablette)
function showQualityPopover(anchor, q) {
  document.getElementById('qPop')?.remove();
  const pop = document.createElement('div');
  pop.id = 'qPop';
  pop.className = `q-pop ${q.kind === 'atout' ? 'pro' : 'con'}`;
  pop.innerHTML = `<b>${esc(q.name)}</b> <span class="small">(${q.kind})${q.auto ? ' · ⚙ appliqué aux jets' : ''}</span><div>${esc(q.desc)}</div>`;
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const w = Math.min(300, window.innerWidth - 24);
  pop.style.width = `${w}px`;
  pop.style.left = `${Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12))}px`;
  const below = r.bottom + 8 + pop.offsetHeight < window.innerHeight - 70;
  pop.style.top = `${below ? r.bottom + 8 : r.top - pop.offsetHeight - 8}px`;
  setTimeout(() => document.addEventListener('pointerdown', () => pop.remove(), { once: true }), 0);
}

// Dans les fenêtres d'édition : l'effet de la pastille cochée ou décochée s'affiche sous les pastilles
function wireQualityHelp(f, list) {
  const box = f.querySelector('.q-help');
  f.querySelectorAll('.q-chip input[type=checkbox]').forEach((cb) => cb.addEventListener('change', () => {
    const q = list.find((x) => x.name === cb.value);
    if (!q || !box) return;
    box.className = `q-help ${q.kind === 'atout' ? 'pro' : 'con'}`;
    box.innerHTML = `<b>${esc(q.name)}</b>${q.auto ? ' ⚙' : ''} : ${esc(q.desc)}`;
  }));
}

// Talents de combat du personnage, rangés selon ce qu'ils concernent (d'après la bibliothèque)
function combatTalentGroups(c) {
  const g = { ranged: [], melee: [], defense: [], general: [] };
  c.talents.forEach((t, i) => {
    if (!(+t.times > 0)) return;
    const info = store.findTalent(t.name);
    // Les « tests associés » priment ; la description ne sert que s'ils sont vides
    const tests = R.norm(info?.tests || '').replace(/^-$/, '');
    const txt = tests || R.norm(info?.desc || t.desc || '');
    const all = R.norm(`${info?.tests || ''} ${info?.desc || t.desc || ''}`);
    let hit = false;
    if (/\btir\b|projectile|a distance|\barc\b|arbalet|poudre noire|recharg/.test(txt)) { g.ranged.push(i); hit = true; }
    if (/melee|corps a corps|escrime|bagarre|\bcharge\b|\bchargez\b/.test(txt)) { g.melee.push(i); hit = true; }
    if (/esquive|parade|defense|bouclier|initiative|\bsurprise?\b/.test(txt)) { g.defense.push(i); hit = true; }
    if (!hit && /combat|degat|attaque|avantage|frenesie|critique/.test(all)) g.general.push(i);
  });
  return g;
}

function talentTags(c, idx) {
  if (!idx.length) return '';
  return `<div class="tal-tags">${idx.map((i) => {
    const t = c.talents[i];
    return `<span class="tal-tag" data-act="talInfo" data-i="${i}" role="button">★ ${esc(t.name)}${+t.times > 1 ? ` ${t.times}` : ''}</span>`;
  }).join('')}</div>`;
}

const stepper = (path, val) => `<span class="step"><button data-act="step" data-p="${path}" data-d="-1">−</button><span class="val">${+val || 0}</span><button data-act="step" data-p="${path}" data-d="1">+</button></span>`;

// ---------- Équipement ----------
// Objet du Sac à effets : pastille actif / rangé
const magicToggle = (o, k, i) => ((o.effects || []).some((e) => k !== 'weapons' || !R.isCombatTarget(e.target)) ? `<button class="equip-toggle ${o.magicOff ? '' : 'on'}" data-act="toggleItemMagic" data-k="${k}" data-i="${i}" aria-label="Actif (porté, en main)" title="${o.magicOff ? 'Rangé : effets non comptés' : 'Actif : effets comptés partout'}"></button>` : '');
// Combat : arme en main ou non (ses effets hors combat, Focalisation, Dex…, ne comptent qu'en main) ; change pendant le combat
const handToggle = (w, i) => `<button class="equip-toggle sm ${R.inHand(w) ? 'on' : ''}" data-act="toggleItemMagic" data-k="weapons" data-i="${i}" aria-label="${R.inHand(w) ? 'En main' : 'Pas en main'}" title="${R.inHand(w) ? 'En main' : 'Pas en main'}"></button>`;
// Badges d'une arme, d'une armure ou d'un objet (Combat et Sac), toujours dans le même ordre :
// atouts, effets positifs, défauts, effets négatifs, puis les rappels en texte ; vert si positif, rouge si négatif.
// kind : 'weapon' | 'armour' | 'item'
function objTags(o, kind = 'weapon') {
  const list = kind === 'armour' ? R.ARMOUR_QUALITIES : kind === 'weapon' ? R.WEAPON_QUALITIES : [];
  const { known, other } = list.length ? R.parseQualities(o.qualities, list) : { known: [], other: [] };
  const l = kind === 'armour' ? 'a' : 'w';
  const qual = (k) => known.filter(({ q }) => q.kind === k).map(({ q, rating }) => `<span class="q-tag ${k === 'atout' ? 'pro' : 'con'}" data-act="qInfo" data-q="${esc(q.name)}" data-l="${l}" role="button">${esc(q.name)}${rating ? ` ${rating}` : ''}</span>`).join('');
  const magic = kind === 'item' && o.magic ? '<span class="q-tag pro">🪄 Magique</span>' : '';
  const title = (e) => (kind === 'weapon' ? (R.isCombatTarget(e.target) ? 'Compté sur les jets avec cette arme' : R.inHand(o) ? 'Compté : arme en main' : 'Compté seulement en main')
    : kind === 'armour' ? (o.equipped ? 'Compté : armure portée' : 'Compté seulement si elle est portée')
    : (o.magicOff ? 'Compté seulement si l’objet est actif' : 'Compté : objet actif'));
  const fx = (pos) => (o.effects || []).filter((e) => (pos ? +e.value > 0 : +e.value < 0))
    .map((e) => `<span class="q-tag ${pos ? 'pro' : 'con'}" title="${title(e)}">${esc(R.effectLabel(e))}</span>`).join('');
  const text = other.map((x) => `<span class="q-tag">${esc(x)}</span>`).join('') + magicNotes(o).map((n) => `<span class="q-tag note">✦ ${esc(n)}</span>`).join('');
  const all = magic + qual('atout') + fx(true) + qual('défaut') + fx(false) + text;
  return all ? `<div class="q-tags">${all}</div>` : '';
}
const weaponTags = (w) => objTags(w, 'weapon');
// « Autres effets » d'un objet ou d'une arme (texte libre, non calculé), un par ligne
const magicNotes = (o) => (o.magicNotes ? o.magicNotes.split('\n').map((x) => x.trim()).filter(Boolean) : []);
function viewSac(c) {
  const enc = R.encumbrance(c);
  const ratio = enc.max ? enc.total / enc.max : 0;
  const weapons = c.weapons.map((w, i) => {
    const d = R.weaponDamage(c, w);
    return `<div class="list-item weapon" data-act="editWeapon" data-i="${i}" role="button"><span class="li-main">
      <div class="li-title">${esc(w.name)}<span class="dmg">${d != null ? `${d} <small class="muted">(${esc([w.damage, ...R.talentDamageBonus(c, w).names].join(', '))})</small>` : esc(w.damage)}</span></div>
      <div class="li-sub">${[w.group, w.reach].filter(Boolean).map(esc).join(' · ')}${w.enc ? `${w.group || w.reach ? ' · ' : ''}Enc ${w.enc}` : ''}</div>${objTags(w, 'weapon')}
    </span></div>`;
  }).join('') || '<div class="empty">Aucune arme.</div>';
  const armour = c.armour.map((a, i) => `<div class="list-item"><button class="equip-toggle ${a.equipped ? 'on' : ''}" data-act="toggleEquip" data-i="${i}" aria-label="Portée"></button>
    <span class="li-main" data-act="editArmour" data-i="${i}" role="button"><div class="li-title">${esc(a.name)} <span class="badge soft">${a.ap || 0} PA</span></div>
    <div class="li-sub">${(a.locations || []).map((k) => R.LOCATIONS.find((l) => l.key === k)?.name).filter(Boolean).join(', ') || 'Aucune localisation'}${a.enc ? ` · Enc ${a.enc}` : ''}</div>${objTags(a, 'armour')}</span></div>`).join('') || '<div class="empty">Aucune armure.</div>';
  const items = c.items.map((it, i) => `<div class="list-item">${magicToggle(it, 'items', i)}<span class="li-main" data-act="editItem" data-i="${i}" role="button"><div class="li-title">${esc(it.name)}</div><div class="li-sub">${it.enc ? `Enc ${it.enc}` : ''}${it.notes ? ` ${esc(it.notes)}` : ''}</div>${objTags(it, 'item')}</span>
    ${R.findDice(`${it.name} ${it.notes || ''}`) ? `<button class="icon-btn item-die" data-act="rollItem" data-i="${i}" aria-label="Lancer ${R.findDice(`${it.name} ${it.notes || ''}`)}">${icon('die')}</button>` : ''}
    <span class="qty"><button data-act="qty" data-i="${i}" data-d="-1">−</button><span>${it.qty ?? 1}</span><button data-act="qty" data-i="${i}" data-d="1">+</button></span></div>`).join('') || '<div class="empty">Le sac est vide.</div>';

  return `<div class="grid two">
    <div class="stack">
      <section class="card">
        <h2>Encombrement</h2>
        <div class="row between"><b style="font-family:var(--font-title);font-size:22px">${enc.total} / ${enc.max}</b><span class="small muted">Max = BF + BE${c.encExtra ? ` + ${c.encExtra}` : ''}</span></div>
        <div class="bar enc ${ratio > 1 ? 'over' : ratio > .8 ? 'warn' : ''}"><i style="width:${Math.min(100, ratio * 100)}%"></i></div>
        <div class="stats-row" style="grid-template-columns:repeat(3,1fr)">
          <div class="stat"><div class="sk">Armes</div><div class="sv">${enc.weapons}</div></div>
          <div class="stat"><div class="sk">Armure</div><div class="sv">${enc.armour}</div></div>
          <div class="stat"><div class="sk">Possessions</div><div class="sv">${enc.items}</div></div>
        </div>
        ${ratio > 1 ? '<p class="small" style="color:var(--blood);margin:10px 0 0"><b>Surchargé !</b> Mouvement et Agilité sont pénalisés.</p>' : ''}
      </section>
      <section class="card">
        <h2>Armes</h2>${weapons}
        <div class="add-row"><button class="btn ghost small" data-act="editWeapon" data-i="-1">${icon('plus')} Arme</button><button class="btn ghost small" data-act="editWeapon" data-i="-1" data-preset="shield">🛡️ Bouclier</button></div>
      </section>
      <section class="card">
        <h2>Armure</h2>${armour}
        <div class="add-row"><button class="btn ghost small" data-act="editArmour" data-i="-1">${icon('plus')} Pièce d'armure</button></div>
      </section>
    </div>
    <div class="stack">
      <section class="card">
        <h2>Richesses</h2>
        <div class="money">
          <div class="coin co"><div class="disc">CO</div>${bind('money.co', c.money.co, 'number')}<div class="small muted">Couronnes d'or</div></div>
          <div class="coin pa"><div class="disc">PA</div>${bind('money.pa', c.money.pa, 'number')}<div class="small muted">Pistoles d'argent</div></div>
          <div class="coin sc"><div class="disc">SC</div>${bind('money.sc', c.money.sc, 'number')}<div class="small muted">Sous de cuivre</div></div>
        </div>
        <div class="row" style="margin-top:12px"><button class="btn" style="flex:1" data-act="pay" data-mode="pay">Payer</button><button class="btn green" style="flex:1" data-act="pay" data-mode="gain">Recevoir</button></div>
        <p class="small muted" style="margin:8px 0 0">1 CO = 20 PA = 240 SC. La monnaie est rendue automatiquement.</p>
      </section>
      <section class="card">
        <h2>Possessions</h2>${items}
        <form class="add-row" data-form="quickItem"><input name="item" placeholder="Ajouter un objet (ex. Corde, 10 m)" style="flex:1"><button class="btn small" type="submit">${icon('plus')}</button></form>
      </section>
    </div>
  </div>`;
}

// ---------- Conseiller XP ----------
const findTalentInfo = (n) => store.findTalent(n);
function advisorData(c) {
  return { plan: R.finishLevelPlan(c, findTalentInfo), best: R.bestValueAdvice(c, findTalentInfo), warn: R.offCareerWarnings(c) };
}
function advisorItem(c, id) {
  const { plan, best } = advisorData(c);
  return [...(plan?.items || []), ...best].find((x) => x.id === id);
}
// Ce que la carte de conseil met en avant, en une phrase
function advisorTip(c, plan, best) {
  const xp = avail(c);
  const lvl = R.careerLevel(c);
  const firstOk = best.find((b) => b.cost <= xp);
  const gift = best.find((b) => b.kind === 'gift');
  const giftTip = gift ? `🎁 Choisis d’abord ton <b>talent offert</b> (suggestion : ${esc(gift.title)}). ` : '';
  return giftTip + advisorTipRest(c, plan, best, xp, lvl, firstOk && firstOk.kind === 'gift' ? best.find((b) => b.kind !== 'gift' && b.cost <= xp) : firstOk);
}
function advisorTipRest(c, plan, best, xp, lvl, firstOk) {
  if (plan && plan.complete) {
    return lvl < 4 && xp >= R.LEVEL_UP_COST ? `Ton échelon est terminé : passe à l’échelon ${lvl + 1} (<b>${R.LEVEL_UP_COST} XP</b>), dans la carte Carrière.`
      : `Ton échelon est terminé.${firstOk ? ` Bon achat du moment : <b>${esc(firstOk.buyLabel || firstOk.title)}</b> (${firstOk.cost} XP).` : ''}`;
  }
  if (plan && plan.items.length && plan.total <= xp) {
    const left = xp - plan.total;
    return `Termine ton échelon : <b>${plan.total} XP</b>, il t’en restera ${left}.${best[0] && best[0].cost > left ? ` ${esc(best[0].title)} attendra la prochaine séance.` : ''}`;
  }
  if (plan && plan.items.length) {
    return `Il te faut <b>${plan.total} XP</b> pour finir l’échelon (il t’en manque ${plan.total - xp}).${firstOk ? ` En attendant : <b>${esc(firstOk.buyLabel || firstOk.title)}</b> (${firstOk.cost} XP).` : ''}`;
  }
  return firstOk ? `Bon achat du moment : <b>${esc(firstOk.buyLabel || firstOk.title)}</b> (${firstOk.cost} XP).` : 'Gagne un peu d’XP : les conseils s’affichent selon ce que tu peux acheter.';
}
const advBuyBtn = (c, it, label = it.label || it.title) => {
  if (it.kind === 'gift') return `<button class="btn small gold adv-buy" data-act="advBuy" data-id="${esc(it.id)}" aria-label="Prendre ${esc(label)}, offert">🎁 Prendre</button>`;
  const ok = it.cost <= avail(c);
  return `<button class="btn small ${ok ? 'gold' : 'ghost'} adv-buy" data-act="advBuy" data-id="${esc(it.id)}" ${ok ? '' : 'disabled'}
    aria-label="Acheter ${esc(label)}, ${it.cost} XP" title="${ok ? '' : `Il te manque ${it.cost - avail(c)} XP`}">${it.cost} XP</button>`;
};
function viewAdvisor(c) {
  const { plan, best, warn } = advisorData(c);
  const lvl = R.careerLevel(c);
  const L = c.career.levels[lvl - 1] || {};
  const xp = avail(c);
  const p = plan?.progress;
  const line = (ok, label, value) => `<div class="adv-cond"><span>${label}</span><b class="${ok ? 'ok' : 'miss'}">${value}</b></div>`;
  const finish = plan && !plan.complete ? `
    <h3>1. Terminer l’échelon</h3>
    <p class="small muted adv-sub">${esc(c.career.name)}${L.title && R.norm(L.title) !== R.norm(c.career.name) ? ` (${esc(L.title)})` : ''}, échelon ${lvl}.${lvl < 4 ? ` Ensuite, passer à l’échelon ${lvl + 1} coûte ${R.LEVEL_UP_COST} XP.` : ''}</p>
    ${line(p.charsOk.length === p.chars.length, 'Caractéristiques de carrière', `${p.charsOk.length} sur ${p.chars.length}${p.charsOk.length < p.chars.length ? ` · manque ${p.chars.filter((k) => !p.charsOk.includes(k)).join(', ')}` : ''}`)}
    ${line(p.skillsOk.length >= p.skillsNeeded, `Compétences à ${p.need} augm.`, `${p.skillsOk.length} sur ${p.skillsNeeded}${plan.missingSkills ? ` · manque ${plan.missingSkills}` : ''}`)}
    ${p.talentsNeeded ? line(p.talentsOk.length > 0, 'Talent de l’échelon', p.talentsOk.length ? `✓ ${esc(p.talentsOk.join(', '))}` : 'à prendre') : ''}
    <div class="adv-bar" role="img" aria-label="${plan.total} XP nécessaires, ${xp} XP disponibles"><span style="width:${Math.min(100, plan.total ? Math.round((xp / plan.total) * 100) : 100)}%" class="${plan.total <= xp ? 'ok' : ''}"></span></div>
    <div class="adv-cond small"><b class="${plan.total <= xp ? 'ok' : 'miss'}">${plan.total <= xp ? 'Faisable maintenant' : `Il manque ${plan.total - xp} XP`}</b><span class="muted">coût ${plan.total} XP · tu as ${xp}</span></div>
    <div class="ct-list adv-list">${plan.items.map((it) => `<div class="ct-line"><div class="ct-n">${esc(it.label)}<div class="small muted">${it.kind === 'talent' || it.kind === 'gift' ? esc(it.detail) : `${it.from} → ${it.to} augm. · ${it.detail}`}</div>${it.kind === 'talent' || it.kind === 'gift' ? talentExcerpt(it.entry) : ''}</div>${advBuyBtn(c, it)}</div>`).join('')}</div>
    ${plan.missingSkills && plan.skillsCandidates > plan.missingSkills ? `<p class="small muted adv-note">${plan.missingSkills > 1 ? `Les ${plan.missingSkills} compétences les moins chères` : 'La compétence la moins chère'} parmi les ${plan.skillsCandidates} qui ne sont pas encore à ${p.need}.</p>` : ''}
    ${plan.skillsShort ? `<p class="small adv-note bad">Il manque ${plan.skillsShort} compétence(s) de carrière sur ta fiche : ajoute-les (mode libre) pour pouvoir terminer l’échelon.</p>` : ''}
    ${plan.items.length > 1 ? `<button class="btn block ${plan.total <= xp ? '' : 'ghost'}" data-act="advBuyAll" ${plan.total <= xp ? '' : 'disabled'}>Acheter les ${plan.items.length} · ${plan.total} XP</button>` : ''}` : '';
  const tags = { Talent: 'talent', Offert: 'talent', Sort: 'talent', Seuil: 'seuil', Comparer: 'cmp', 'Pas cher': 'cheap', Palier: 'palier' };
  const bestHtml = best.length || warn.length ? `
    <h3>${finish ? '2. ' : ''}Meilleurs rapports</h3>
    <p class="small muted adv-sub">Classés selon ce que chaque XP te rapporte.</p>
    <div class="adv-cards">${best.map((b) => `<div class="adv-card">
        <div class="adv-head"><span class="adv-tag ${tags[b.tag] || ''}">${b.tag}</span><b class="adv-title">${esc(b.title)}</b>${advBuyBtn(c, b, b.buyLabel || b.title)}</div>
        <p>${b.why}</p></div>`).join('')}
      ${warn.map((w) => `<div class="adv-card note"><div class="adv-head"><span class="adv-tag">À savoir</span><b class="adv-title">${esc(w.title)}</b></div>
        <p>Hors de ta carrière : chaque augmentation coûte <b>${w.cost} XP</b>, le double du prix normal. Fais plutôt monter ses compétences.</p></div>`).join('')}
    </div>` : '';
  if (!finish && !bestHtml && !c.career.name) return '';
  return `<section class="card advisor">
    <h2>Conseiller XP</h2>
    <div class="adv-tip"><div class="adv-tip-h">Notre conseil</div><p>${advisorTip(c, plan, best)}</p></div>
    ${finish}${bestHtml}
    ${!c.career.name ? '<p class="small muted adv-note">Renseigne ta carrière pour savoir comment terminer ton échelon.</p>' : ''}
  </section>`;
}
// Achète une suggestion : toutes les augmentations nécessaires, une par une (chacune annulable)
function buyAdvice(c, it) {
  if (it.kind === 'talent') { A.buyCareerTalent({ dataset: { entry: it.entry } }); return 'dialog'; }
  if (it.kind === 'gift') { A.takeFreeTalent({ dataset: { entry: it.entry } }); return 'dialog'; }
  if (it.kind === 'spell') { A.learnSpell({ dataset: { i: it.spellIndex } }); return 'dialog'; }
  let n = 0;
  if (it.kind === 'char') {
    const ch = c.chars[it.key]; const inC = R.charInCareer(c, it.key);
    while ((+ch.advances || 0) < it.to) {
      const cost = R.advanceCost('char', +ch.advances || 0, inC);
      if (!spend(c, cost, `${it.key} +1 (→ ${R.charValue(c, it.key) + 1})${inC ? '' : ' hors carrière'}`, { type: 'char', key: it.key })) break;
      ch.advances = (+ch.advances || 0) + 1; n++;
    }
  } else if (it.kind === 'skill') {
    const s = c.skills.find((x) => x.id === it.skillId); if (!s) return 0;
    const inC = R.skillInCareer(c, s);
    while ((+s.advances || 0) < it.to) {
      const cost = R.advanceCost('skill', +s.advances || 0, inC);
      if (!spend(c, cost, `${R.skillLabel(s)} +1 (→ ${R.skillValue(c, s) + 1})${inC ? '' : ' hors carrière'}`, { type: 'skill', id: s.id })) break;
      s.advances = (+s.advances || 0) + 1; n++;
    }
  }
  return n;
}

// ---------- Progression ----------
function viewProg(c) {
  const lvl = R.careerLevel(c);
  const L = c.career.levels[lvl - 1] || {};
  const p = R.careerProgress(c);
  const lastUndoable = c.xpLog.find((x) => !x.undone);
  const changeCost = R.careerChangeCost(p.complete);
  const hasCareer = !!c.career.name;

  const check = (ok, label) => `<div class="check ${ok ? 'done' : ''}"><span class="ok">${ok ? icon('check') : ''}</span><span>${label}</span></div>`;

  return `<div class="grid two">
    <div class="stack">
      <section class="card">
        <h2>Expérience</h2>
        <div class="xp-boxes" data-act="editXp" role="button" title="Corriger l'expérience">
          <div class="stat avail"><div class="sk">Actuelle</div><div class="sv">${avail(c)}</div></div>
          <div class="stat"><div class="sk">Dépensée</div><div class="sv">${c.xp.spent}</div></div>
          <div class="stat"><div class="sk">Totale</div><div class="sv">${c.xp.total}</div></div>
        </div>
        ${!+c.xp.spent && !c.xpLog.length ? `<p class="small muted" style="margin:8px 0 0">Personnage déjà avancé ? ${isFree() ? 'Touche les chiffres' : 'Passe en mode <b>libre</b> (bouton en haut) puis touche les chiffres'} pour saisir l’XP déjà dépensée.</p>` : ''}
        <div class="row" style="margin-top:12px">
          <button class="btn green" style="flex:1" data-act="gainXp">${icon('plus')} Gagner de l'XP</button>
          <button class="btn ${ui.levelUp ? 'ghost' : 'gold'}" style="flex:1" data-act="toggleLevelUp">${icon('star')} ${ui.levelUp ? 'Quitter la progression' : 'Mode progression'}</button>
        </div>
        ${!ui.levelUp && avail(c) > 0 ? '<p class="small muted" style="margin:8px 0 0">Le <b>Conseiller XP</b> s’affiche ici en mode progression : il te dit quoi acheter pour finir ton échelon et ce qui rapporte le plus.</p>' : ''}
      </section>
      ${ui.levelUp ? viewAdvisor(c) : ''}
      <section class="card">
        <h2>Carrière <button class="icon-btn h-act" data-act="editCareer" aria-label="Modifier">${icon('edit')}</button></h2>
        ${hasCareer ? `
          <div style="text-align:center">
            ${c.className ? `<span class="tag" style="font-family:var(--font-title);letter-spacing:.06em">${esc(c.className)}</span>` : ''}
            <div style="font-family:var(--font-title);font-weight:900;font-size:22px;color:var(--blood)">${esc(c.career.name)}</div>
            <div>${esc(L.title || '')} — <b>échelon ${lvl}</b>${L.status ? ` · Statut ${esc(L.status)}` : ''}</div>
            ${c.career.path ? `<div class="small muted">${esc(c.career.path)}</div>` : ''}
          </div>
          <h3>Pour terminer l'échelon ${lvl} (${p.need} augmentations)</h3>
          ${check(p.chars.length && p.charsOk.length === p.chars.length, `Caractéristiques de carrière : ${p.charsOk.length} / ${p.chars.length}${p.chars.length ? ` <span class="muted small">(${p.chars.join(', ')})</span>` : ''}`)}
          ${check(p.skillsOk.length >= p.skillsNeeded && p.skillsNeeded > 0, `Compétences de carrière : ${p.skillsOk.length} / ${p.skillsNeeded}`)}
          ${check(p.talentsOk.length >= p.talentsNeeded, `Talent de l'échelon : ${p.talentsOk.length ? esc(p.talentsOk.join(', ')) : `0 / ${p.talentsNeeded}`}`)}
          ${freeTalentBanner(c)}
          ${(L.talents || []).length ? `<h3>Talents de l'échelon ${lvl}</h3><div class="ct-list">${L.talents.map((e) => careerTalentLine(c, e, lvl - 1)).join('')}</div>` : ''}
          ${(() => {
            // Talents des échelons précédents : toujours dans la carrière, au prix normal
            const seen = new Set((L.talents || []).map(R.norm));
            const prev = [];
            for (let li = lvl - 2; li >= 0; li--) {
              for (const e of c.career.levels[li]?.talents || []) if (!seen.has(R.norm(e))) { seen.add(R.norm(e)); prev.push([e, li]); }
            }
            return prev.length ? `<h3>Talents des échelons précédents</h3><p class="small muted" style="margin:0 0 6px">Toujours accessibles au prix normal (dans ta carrière).</p>
              <div class="ct-list">${prev.map(([e, li]) => careerTalentLine(c, e, li)).join('')}</div>` : '';
          })()}
          <div class="row" style="margin-top:12px">
            ${lvl < 4 ? `<button class="btn gold" style="flex:1" data-act="nextLevel" ${p.complete && avail(c) >= R.LEVEL_UP_COST ? '' : 'disabled'}>Échelon ${lvl + 1} (${R.LEVEL_UP_COST} XP)</button>` : ''}
            <button class="btn ghost" style="flex:1" data-act="changeCareer" ${avail(c) >= changeCost ? '' : 'disabled'}>Changer de carrière (${changeCost} XP)</button>
          </div>
          ${!p.complete ? `<p class="small muted" style="margin:8px 0 0">Changer de carrière avant d'avoir terminé l'échelon coûte ${R.careerChangeCost(false)} XP.</p>` : ''}
        ` : `<p class="empty">Aucune carrière renseignée.</p><button class="btn block" data-act="editCareer">Renseigner ma carrière</button>
             <p class="small muted">Saisis le schéma de carrière de ton livre de règles : l'appli saura alors ce qui est « dans ta carrière » (coût normal) ou « hors carrière » (coût ×2).</p>`}
        ${c.careerHistory.length ? `<h3>Carrières précédentes</h3>${c.careerHistory.map((h) => `<div class="small">• ${esc(h.name)} — ${esc(h.title || '')} (échelon ${h.level})</div>`).join('')}` : ''}
      </section>
      <section class="card">
        <h2>Coûts en XP</h2>
        <table class="small" style="width:100%;border-collapse:collapse;text-align:center">
          <tr class="muted"><th style="text-align:left">Augmentations</th><th>Caract.</th><th>Comp.</th></tr>
          ${[0, 5, 10, 15, 20, 25, 30].map((n) => `<tr style="border-top:1px dashed var(--line)"><td style="text-align:left">${n + 1} à ${n + 5}</td><td>${R.advanceCost('char', n)}</td><td>${R.advanceCost('skill', n)}</td></tr>`).join('')}
        </table>
        <p class="small muted" style="margin:8px 0 0">Talent : ${R.houseRules(c) ? '200 XP + 100 XP par niveau déjà pris (règles de la table)' : '100 XP × nombre de fois déjà pris + 1 (règles du livre)'}. Hors carrière : coût doublé, seulement avec l’accord du MJ. Choisi dans l’onglet Groupe.</p>
      </section>
    </div>
    <div class="stack">
    ${trophyCard(c)}
    <section class="card">
      <h2>Historique de l'XP</h2>
      ${c.xpLog.map((e) => `<div class="hist ${e.undone ? 'undone' : ''}">
        <span class="hd">${fmtDate(e.date)}</span><span class="hl">${esc(e.label)}</span>
        <span class="ha ${e.kind}">${e.kind === 'gain' ? '+' : '−'}${e.amount}</span>
        ${e === lastUndoable ? `<button class="icon-btn" data-act="undo" title="Annuler" aria-label="Annuler">${icon('undo')}</button>` : ''}
      </div>`).join('') || '<div class="empty">Rien pour l\'instant. Gagne de l\'XP et dépense-le en mode progression !</div>'}
    </section>
    </div>
  </div>`;
}

// ---------- Trophées : carte du Progrès et vitrine ----------
function trophyCard(c) {
  const { got, total } = T.count(c);
  const list = T.TROPHIES.filter((t) => T.visible(c, t));
  const tiers = Object.keys(T.TIERS).map((k) => [k, list.filter((t) => t.tier === k && c.trophies?.got?.[t.id]).length]);
  const recent = list.filter((t) => c.trophies?.got?.[t.id]).sort((a, b) => c.trophies.got[b.id].at - c.trophies.got[a.id].at).slice(0, 6);
  return `<section class="card">
    <h2>Trophées</h2>
    <div class="tro-head"><span class="tro-score">${got}<span class="muted small"> / ${total}</span></span>
      <span class="tro-bar"><i style="width:${total ? Math.round((got / total) * 100) : 0}%"></i></span></div>
    <div class="tro-tiers">${tiers.map(([k, n]) => `<span>${T.medal({ tier: k, ico: '' }).replace('tro-medal', 'tro-medal tro-dot')} ${T.TIERS[k]} : <b>${n}</b></span>`).join('')}</div>
    ${recent.length ? `<div class="tro-grid" style="margin-top:10px">${recent.map((t) => `<button class="tro-cell" data-act="trophies" data-id="${t.id}">${T.medal(t)}<span class="tro-n">${esc(t.name)}</span></button>`).join('')}</div>`
      : '<p class="small muted">Lance des dés, combats, lance des sorts, tiens ton journal : les trophées viendront tout seuls.</p>'}
    <button class="btn gold block" style="margin-top:10px" data-act="trophies">${icon('star')} Voir la vitrine</button>
  </section>`;
}

function trophyDetail(c, t) {
  const g = c.trophies?.got?.[t.id];
  const j = troJournal(c);
  const pr = T.progress(c, t, j);
  const hidden = t.secret && !g;
  const ses = g?.ses ? `Séance ${g.ses.n}${g.ses.title ? ` — ${esc(g.ses.title)}` : ''}` : '';
  return `${T.medal(t, !g, 'big')}
    <div class="tro-cat" style="margin:0">${T.TIERS[t.tier]}${t.secret ? ' · secret' : ''}</div>
    <h3 style="margin:4px 0">${hidden ? '???' : esc(t.name)}</h3>
    <p style="margin:0 0 8px">${hidden ? `<i>${esc(t.hint || 'Trophée secret')}</i>` : esc(t.desc)}</p>
    ${g ? `<p class="small muted" style="margin:0">${g.old ? 'Déjà obtenu à l’arrivée des trophées' : `Obtenu le ${new Date(g.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`}${ses ? `<br>${ses}` : ''}</p>`
      : !hidden && t.goal > 1 ? `<div class="tro-bar" style="margin:6px auto;max-width:240px"><i style="width:${Math.round(pr.pct * 100)}%"></i></div><p class="small muted" style="margin:0">${t.fmt ? t.fmt(pr.v) : `${Math.min(pr.v, t.goal)} / ${t.goal}`}</p>` : ''}`;
}

function trophyStats(c) {
  const s = c.trophies?.stats || {};
  const n = (k) => +s[k] || 0;
  const rate = n('rolls') ? `${Math.round((n('ok') / n('rolls')) * 100)} %` : '—';
  const box = (k, v) => `<div class="stat"><div class="sk">${k}</div><div class="sv">${v}</div></div>`;
  return `<div class="tro-stats">
    ${box('Tests lancés', n('rolls'))}${box('Réussites', rate)}${box('Meilleurs DR', n('bestSL') ? `+${n('bestSL')}` : '—')}
    ${box('Critiques', n('crit'))}${box('Maladresses', n('fumble'))}${box('Attaques réussies', n('hits'))}
    ${R.isCaster(c) ? box('Sorts lancés', n('casts')) + box('Prières entendues', n('prayers')) + box('Incidents majeurs', n('major')) : ''}
    ${box('Chance qui sauve', n('luckSave'))}
  </div>
  <p class="small muted" style="margin:6px 0 0">Comptés depuis le ${new Date(c.trophies?.since || Date.now()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>`;
}

// Vitrine : ce que le personnage a gagné dans l'arène du groupe
function arenaPersonal(c) {
  const board = arenaBoard(c, group.state);
  const held = Object.entries(AR.holders(board)).filter(([, x]) => x.e.cid === c.id).map(([id]) => AR.ROTATING.find((r) => r.id === id));
  const aw = AR.awardsOf(board, c.id);
  const awards = AR.AWARDS.filter((a) => aw[a.id]);
  return `<div class="tro-cat">🏆 Trophées tournants <span class="small">${held.length}/${AR.ROTATING.length}</span></div>
    ${held.length ? `<div class="tro-grid">${held.map((r) => `<span class="tro-cell">${T.medal({ tier: 'gold', ico: r.ico })}<span class="tro-n">${esc(r.name)}</span></span>`).join('')}</div>`
      : '<p class="small muted" style="margin:0">Aucun pour l’instant : ils passent d’un personnage à l’autre (onglet Groupe, Arène).</p>'}
    <div class="tro-cat">🎖️ Distinctions de séance <span class="small">${Object.values(aw).reduce((t, v) => t + v, 0)}</span></div>
    ${awards.length ? `<div class="tro-grid">${awards.map((a) => `<span class="tro-cell">${T.medal({ tier: 'silver', ico: a.ico })}<span class="tro-n">${esc(a.name)}${aw[a.id] > 1 ? ` ×${aw[a.id]}` : ''}</span></span>`).join('')}</div>`
      : '<p class="small muted" style="margin:0">Le meilleur de la table dans chaque domaine, à chaque séance.</p>'}`;
}

function trophiesDialog(c, focus) {
  const got = c.trophies?.got || {};
  const list = T.TROPHIES.filter((t) => T.visible(c, t));
  const j = troJournal(c);
  const first = (focus && T.byId(focus)) || list.find((t) => !got[t.id] && !t.secret) || list[0];
  openDialog({
    title: `Trophées · ${T.count(c).got} / ${T.count(c).total}`,
    body: `<div class="tro-detail" id="troDetail">${trophyDetail(c, first)}</div>
      ${T.CATS.map(([k, label]) => {
        const items = list.filter((t) => t.cat === k);
        if (!items.length) return '';
        return `<div class="tro-cat">${label} <span class="small">${items.filter((t) => got[t.id]).length}/${items.length}</span></div>
          <div class="tro-grid">${items.map((t) => {
            const on = !!got[t.id]; const pr = T.progress(c, t, j);
            return `<button type="button" class="tro-cell ${on ? '' : 'locked'}" data-tro="${t.id}">${T.medal(t, !on)}
              <span class="tro-n">${t.secret && !on ? '???' : esc(t.name)}</span>
              ${!on && !t.secret && t.goal > 1 && pr.v > 0 ? `<span class="tro-mini"><i style="width:${Math.round(pr.pct * 100)}%"></i></span>` : ''}</button>`;
          }).join('')}</div>`;
      }).join('')}
      ${group.current ? arenaPersonal(c) : ''}
      <h3>Statistiques</h3>${trophyStats(c)}`,
    actions: [closeBtn],
    onOpen: (f) => {
      f.querySelectorAll('[data-tro]').forEach((b) => b.addEventListener('click', () => {
        f.querySelector('#troDetail').innerHTML = trophyDetail(c, T.byId(b.dataset.tro));
        f.querySelector('#troDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }));
    },
  });
}

// Noms de compétences employés dans les « tests associés » des talents → nom de la feuille
const SKILL_SYNONYMS = {
  melee: 'corps a corps', connaissance: 'savoir', connaissances: 'savoir', equitation: 'chevaucher',
  canalisation: 'focalisation', commerages: 'ragot', soins: 'guerison', tir: 'projectiles', escalader: 'escalade',
  divertir: 'divertissement', jeu: 'pari', jeux: 'pari', jouer: 'pari', evaluer: 'evaluation',
  interpretation: 'representation', conduite: "conduite d'attelage", canotage: 'ramer', nager: 'natation',
  consommation: "resistance a l'alcool",
};
const baseOf = (s) => R.norm(String(s).replace(/\s*\(.*$/, ''));

// Pour chaque compétence du personnage, la liste des talents qu'il possède et qui la concernent
function skillTalentHints(c) {
  const bases = c.skills.map((s) => ({ s, base: baseOf(s.name) }));
  const out = new Map();
  for (const t of c.talents) {
    const info = store.findTalent(t.name);
    if (!info?.tests || +t.times <= 0) continue;
    for (const raw of info.tests.split(/[,/;]|\bou\b|\bet\b/)) {
      let part = R.norm(raw.replace(/\(.*?\)/g, ''));
      const first = part.split(' ')[0];
      if (SKILL_SYNONYMS[first]) part = SKILL_SYNONYMS[first] + part.slice(first.length);
      if (!part) continue;
      // La compétence au nom le plus long qui correspond gagne (« Résistance à l'alcool » plutôt que « Résistance »)
      const hits = bases.filter(({ base }) => part === base || part.startsWith(base + ' '));
      const best = Math.max(0, ...hits.map((h) => h.base.length));
      for (const { s, base } of hits) {
        if (base.length !== best) continue;
        const list = out.get(s.id) || [];
        if (!list.some((x) => x.name === t.name)) list.push({ name: t.name, times: +t.times || 1, desc: info.desc });
        out.set(s.id, list);
      }
    }
  }
  return out;
}

// « Bonus de FM » → « BFM », « 2 » → « 2 »
const maxShort = (m) => {
  const k = String(m || '').match(/bonus\s+de\s+([A-Za-z]+)/i);
  return k ? `B${k[1].replace(/^DXT$/i, 'Dex')}` : (m || '—');
};

function libraryList() {
  const all = store.careers();
  if (!all.length) return '<div class="empty">Aucun schéma pour l\'instant.</div>';
  const groups = {};
  for (const t of all) (groups[R.canonClass(t.className) || 'Autres'] ||= []).push(t);
  return Object.keys(groups).sort((a, b) => a.localeCompare(b, 'fr')).map((g) => `<h3>${esc(g)}</h3>${groups[g].map((t) => `
    <div class="list-item" data-act="openCareerTemplate" data-id="${esc(t.id)}" role="button">
      <span class="li-main"><div class="li-title">${esc(t.name)}</div>
      <div class="li-sub">${t.levels.map((l) => l.title).filter(Boolean).map(esc).join(' → ') || 'Titres non renseignés'}</div></span>
      <span class="badge ${store.canEditCareer(t) ? 'gold' : 'soft'}" title="${store.canEditCareer(t) ? 'À toi' : esc(t.authorName || '')}">${store.canEditCareer(t) ? '★' : esc((t.authorName || '?').charAt(0).toUpperCase())}</span>
    </div>`).join('')}`).join('');
}

// ---------- Carnet ----------
function viewCarnet(c) {
  const sp = Object.keys(R.SPECIES);
  // Identité, Motivation, Destin et Résilience : modifiables seulement en mode libre
  const lk = isFree() ? '' : 'disabled';
  const lockNote = isFree() ? '' : `<p class="lock-note">🔒 Verrouillé hors du mode libre. <button type="button" class="btn ghost small" data-act="setMode" data-m="libre">Passer en mode libre</button></p>`;
  return `<div class="grid two">
    <div class="stack">
      <section class="card">
        <h2>Identité</h2>
        ${lockNote}
        <div class="fields">
          <div class="field full"><label>Nom</label>${bind('name', c.name, 'text', `data-rerender ${lk}`)}</div>
          <div class="field"><label>Race</label><select data-bind="species" data-rerender ${lk}>${sp.map((s) => `<option ${s === c.species ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
          <div class="field"><label>Carrière</label>${careerSelect(c.career.name, 'carnetCareer').replace('<select', `<select ${lk}`)}</div>
          <div class="field"><label>Classe</label><div class="cls-auto">${esc(c.className || '—')}</div></div>
          <div class="field"><label>Âge</label>${bind('age', c.age, 'text', lk)}</div>
          <div class="field"><label>Taille</label>${bind('height', c.height, 'text', lk)}</div>
          <div class="field"><label>Cheveux</label>${bind('hair', c.hair, 'text', lk)}</div>
          <div class="field"><label>Yeux</label>${bind('eyes', c.eyes, 'text', lk)}</div>
        </div>
      </section>
      <section class="card">
        <h2>Destin & Résilience</h2>
        ${lockNote ? '<p class="lock-note">🔒 Verrouillé hors du mode libre (pour brûler un point de Destin ou de Résilience, passe en mode libre).</p>' : ''}
        <div class="fields">
          <div class="field"><label>Destin</label>${bind('fate.fate', c.fate.fate, 'number', `min="0" ${lk} data-full="${(+c.fate.fortune || 0) >= R.maxFortune(c) ? 1 : 0}"`)}</div>
          <div class="field"><label>Résilience</label>${bind('fate.resilience', c.fate.resilience, 'number', `min="0" ${lk} data-full="${(+c.fate.resolve || 0) >= R.maxResolve(c) ? 1 : 0}"`)}</div>
          <div class="field full"><label>Motivation</label>${bind('fate.motivation', c.fate.motivation, 'text', `placeholder="ex. Venger ma famille" ${lk}`)}</div>
        </div>
        <p class="small muted" style="margin:0">Maximum de Chance : <b>${R.maxFortune(c)}</b>${R.luckBonus(c) ? ' (talent Chance compris)' : ''} · Maximum de Détermination : <b>${R.maxResolve(c)}</b>${R.strongMindBonus(c) ? " (talent Fort d'Esprit compris)" : ''}.
          Les points se dépensent dans l'onglet <b>Combat</b> ; « Nouvelle séance » y remet la Chance au maximum.</p>
      </section>
      <section class="card">
        <h2>Ambitions</h2>
        <div class="field"><label>À court terme</label>${bind('ambitions.short', c.ambitions.short, 'area')}</div>
        <div class="field"><label>À long terme</label>${bind('ambitions.long', c.ambitions.long, 'area')}</div>
      </section>
      <section class="card">
        <h2>Groupe</h2>
        <div class="field"><label>Nom du groupe</label>${bind('party.name', c.party.name)}</div>
        <div class="field"><label>À court terme</label>${bind('party.short', c.party.short)}</div>
        <div class="field"><label>À long terme</label>${bind('party.long', c.party.long)}</div>
        <div class="field"><label>Membres</label>${bind('party.members', c.party.members, 'area')}</div>
      </section>
    </div>
    <div class="stack">
      <section class="card">
        <h2>Magie</h2>
        <div class="field"><label>Onglet Magie</label>
          <select data-bind="magicTab" data-rerender>
            <option value="" ${!c.magicTab ? 'selected' : ''}>Automatique (${R.isCaster({ ...c, magicTab: '' }) ? 'affiché' : 'masqué'})</option>
            <option value="on" ${c.magicTab === 'on' ? 'selected' : ''}>Toujours afficher</option>
            <option value="off" ${c.magicTab === 'off' ? 'selected' : ''}>Masquer</option>
          </select></div>
        <p class="small muted" style="margin:0">L'onglet apparaît tout seul si ton personnage a un talent de magie ou de foi (Magie des Arcanes, Magie Mineure, Béni, Invoquer…), des sorts, ou la compétence Langue (Magick), Focalisation ou Prière.${R.isCaster(c) ? ' <a href="#" data-act="tab" data-tab="magie">Ouvrir l’onglet Magie</a>' : ''}</p>
      </section>
      <section class="card">
        <h2>Psychologie</h2>${bind('psychology', c.psychology, 'area')}
      </section>
      <section class="card">
        <h2>Corruption</h2>
        <div class="counter"><span class="ck">Points de corruption <span class="small muted" style="text-transform:none;letter-spacing:0">(seuil ${R.corruptionMax(c)} = BE + BFM)</span></span>${stepper('corruption', c.corruption)}</div>
        ${(+c.corruption || 0) > R.corruptionMax(c) ? '<div class="cost-line bad">☠ Seuil dépassé : <b>test de mutation</b> (voir le livre de règles).</div>' : ''}
        <div class="counter"><span class="ck">Péché</span>${stepper('sin', c.sin)}</div>
        <h3>Mutations</h3>${bind('mutations', c.mutations, 'area')}
      </section>
      <section class="card">
        <h2>Notes</h2>${bind('notes', c.notes, 'area', 'style="min-height:180px"')}
      </section>
    </div>
  </div>`;
}

// ---------- Bibliothèque : carrières, talents, sorts ----------
function spellMeta(c, s) {
  const calc = (txt) => {
    const v = R.spellValue(c, txt);
    return v != null ? `${txt} (= ${v})` : txt;
  };
  return [s.range && `Portée ${calc(s.range)}`, s.target && `Cible ${calc(s.target)}`, s.duration && `Durée ${calc(s.duration)}`].filter(Boolean);
}

function viewBiblio(c) {
  const tab = ui.libTab || 'careers';
  const counts = { careers: store.careers().length, talents: store.talents().length, spells: store.spells().length };
  const searchRow = (t) => `data-search="${esc(R.norm(t))}"`;
  let list = '';
  if (tab === 'careers') {
    list = libraryList();
  } else if (tab === 'talents') {
    list = store.talents().map((t) => `<div class="list-item" data-act="openTalentInfo" data-id="${esc(t.id)}" ${searchRow([t.name, ...(t.aliases || []), t.desc, t.tests].join(' '))} role="button">
      <span class="li-main"><div class="li-title">${esc(t.name)}${c.talents.some((x) => store.findTalent(x.name)?.id === t.id) ? ' <span class="tal">✓</span>' : ''}</div><div class="li-sub">${esc(t.desc || '')}</div></span>
      <span class="badge soft" title="Maximum">${esc(maxShort(t.max))}</span></div>`).join('') || '<div class="empty">Aucun talent. Importe un fichier de talents via Menu ⋮ > Importer.</div>';
  } else {
    const groups = {};
    for (const s of store.spells()) (groups[s.lore || 'Autres'] ||= []).push(s);
    const order = (g) => (g === 'Sort Mineur' ? '0' : g === 'Sort des Arcanes' ? '1' : '2' + g);
    list = Object.keys(groups).sort((a, b) => order(a).localeCompare(order(b), 'fr')).map((g) => `<div class="lib-group" data-group><h3>${esc(g)}</h3>${groups[g].map((s) => `
      <div class="list-item" data-act="openSpellInfo" data-id="${esc(s.id)}" ${searchRow([s.name, s.lore, s.desc].join(' '))} role="button">
        <span class="badge" title="NI">${esc(s.cn || '–')}</span>
        <span class="li-main"><div class="li-title">${esc(s.name)}${(() => {
          const mine = c.spells.find((x) => R.norm(x.name) === R.norm(s.name));
          return !mine ? '' : R.spellLearned(mine) ? ' <span class="tal">✓</span>' : ' <span class="tal" title="Dans le grimoire, pas encore appris">📖</span>';
        })()}</div><div class="li-sub">${esc(s.desc || '')}</div></span>
      </div>`).join('')}</div>`).join('') || '<div class="empty">Aucun sort. Importe un fichier de sorts via Menu ⋮ > Importer.</div>';
  }
  const labels = { careers: 'Carrières', talents: 'Talents', spells: 'Sorts' };
  return `<section class="card">
    <h2>Bibliothèque</h2>
    <div class="level-tabs">${Object.keys(labels).map((k) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="libTab" data-t="${k}">${labels[k]} <small>${counts[k]}</small></button>`).join('')}</div>
    ${tab !== 'careers' ? `<input type="search" id="libSearch" placeholder="Rechercher…" style="margin-bottom:8px" value="${esc(ui.libSearch || '')}">` : ''}
    <div id="libList">${list}</div>
    <p class="small muted" style="margin:10px 0 0">Partagée avec tes camarades. ✓ = déjà sur la fiche de ${esc(c.name)}${tab === 'spells' ? ', 📖 = dans son grimoire, pas encore appris' : ''}.${store.userUid ? '' : ' <b>Connecte-toi (nuage) pour voir les ajouts des autres.</b>'} Pour en ajouter : Menu ⋮ > Importer.</p>
  </section>`;
}

function filterLib(q) {
  const n = R.norm(q);
  document.querySelectorAll('#libList [data-search]').forEach((row) => { row.hidden = !!n && !row.dataset.search.includes(n); });
  document.querySelectorAll('#libList [data-group]').forEach((g) => { g.hidden = !g.querySelector('[data-search]:not([hidden])'); });
}

// ---------- Magie : sorts et prières (lanceurs de sorts et prêtres seulement) ----------
const isPrayer = (sp) => R.spellKind(sp) === 'prayer';
const SPELL_KIND_LABEL = { petty: 'Sorts mineurs', arcane: 'Sorts des Arcanes et du domaine' };
// Ligne « 3 appris · prochain : 100 XP » pour chaque type de sort
function spellCounters(c) {
  const kinds = ['petty', 'arcane'].filter((k) => c.spells.some((sp) => R.spellKind(sp) === k));
  if (!kinds.length) return '';
  const wpb = Math.max(1, R.charBonus(c, 'FM'));
  const cap = R.arcaneCap(c);
  const line = (k) => {
    if (k === 'arcane' && cap != null) {
      const n = R.learnedCount(c, k);
      return `<div><b>${SPELL_KIND_LABEL[k]}</b> : ${n} / ${cap} appris · <b>${R.spellCost(c, k)} XP</b> chacun
        <div class="small muted">Au plus BInt ${R.charBonus(c, 'Int')} × Magie des Arcanes ${R.arcaneLevel(c)}, tous vents confondus${R.allWinds(c) ? ' (Haut Elfe : tous les vents)' : ''}.${n >= cap ? ' <b>Plafond atteint</b> : monte le talent Magie des Arcanes pour en apprendre de nouveaux.' : ''} Un sort appris ne s’oublie pas.</div></div>`;
    }
    return `<div><b>${SPELL_KIND_LABEL[k]}</b> : ${R.learnedCount(c, k)} appris · prochain <b>${R.spellCost(c, k)} XP</b></div>`;
  };
  const growing = kinds.filter((k) => !(k === 'arcane' && cap != null));
  return `<div class="spell-count">${kinds.map(line).join('')}
    ${growing.length ? `<div class="small muted">Le coût ${cap != null ? 'des sorts mineurs ' : ''}augmente tous les ${wpb} sorts appris (Bonus de FM).</div>` : ''}</div>`;
}
// Règles de la table : plus de place pour un nouveau sort des Arcanes
const arcaneFull = (c, sp) => R.spellKind(sp) === 'arcane' && R.arcaneCap(c) != null && R.learnedCount(c, 'arcane') >= R.arcaneCap(c);
function spellCard(c, sp, i) {
  const prayer = isPrayer(sp);
  const learned = R.spellLearned(sp);
  const focus = +c.magicFocus || 0;
  const cn = R.spellCastCN(sp);
  const left = Math.max(0, cn - focus);
  const cost = R.spellCost(c, R.spellKind(sp));
  let btn;
  if (learned) btn = `<button class="btn small ${prayer ? 'gold' : ''}" data-act="castSpell" data-i="${i}">${icon(prayer ? 'star' : 'wand')} ${prayer ? 'Prier' : 'Lancer'}</button>`;
  else if (ui.levelUp && arcaneFull(c, sp)) btn = `<span class="cost-na" title="Plafond atteint : monte Magie des Arcanes">${icon('plus')}${R.learnedCount(c, 'arcane')}/${R.arcaneCap(c)}</span>`;
  else if (ui.levelUp) {
    btn = cost <= avail(c)
      ? `<button class="btn small green" data-act="learnSpell" data-i="${i}">${icon('plus')} Apprendre · ${cost} XP</button>`
      : `<span class="cost-na" title="Il te manque ${cost - avail(c)} XP">${icon('plus')}${cost}</span>`;
  } else if (isFree()) btn = `<button class="btn small ghost" data-act="markLearned" data-i="${i}">${icon('check')} Appris</button>`;
  else btn = `<span class="small muted">${cost} XP</span>`;
  // Sort du grimoire : on peut le lancer quand même, NI doublé
  if (!learned) btn = `<span class="spell-btns"><button class="btn small ghost" data-act="castSpell" data-i="${i}" title="Pas appris : NI doublé">${icon('wand')} Lancer · NI ${cn}</button>${btn}</span>`;
  const warn = !learned && R.spellWarning(c, sp);
  return `<div class="spell-card ${prayer ? 'prayer' : ''} ${learned ? '' : 'unlearned'}">
      <div class="spell-head">
        <span class="badge" title="NI">${esc(sp.cn !== '' && sp.cn != null ? sp.cn : '–')}</span>
        <div class="spell-name" data-act="editSpell" data-i="${i}" role="button"><b>${esc(sp.name)}</b>${sp.lore ? `<div class="small muted">${esc(sp.lore)}</div>` : ''}</div>
        ${btn}
      </div>
      ${warn ? `<div class="small spell-warn">⚠ ${esc(warn)}</div>` : ''}
      <div class="spell-meta">${spellMeta(c, sp).map(esc).join(' · ')}${!prayer && cn ? ` · <b>${focus ? `NI restant ${left}` : `NI ${cn}`}</b>${learned ? '' : ' <span class="muted">(doublé, pas appris)</span>'}` : ''}</div>
      ${spellFxTags(c, sp)}
      ${sp.effect ? `<div class="spell-eff">${esc(sp.effect)}</div>` : ''}
      ${store.spellDiffers(sp) ? `<button class="btn ghost small spell-relib" data-act="spellFromLib" data-i="${i}">${icon('library')} Reprendre de la bibliothèque</button>` : ''}
    </div>`;
}
// Après l'import d'une fiche : combien de sorts ont été repris de la bibliothèque
function importSpellsNote() {
  const s = store.lastImportSpells;
  if (!s || (!s.filled && !s.missing.length)) return '';
  return ` · ${s.filled} sort(s) repris de la bibliothèque${s.missing.length ? `, ${s.missing.length} absent(s) gardé(s) tel(s) quel(s)` : ''}`;
}
// Pastilles des effets calculés : dégâts du projectile, soin, PA ; « actif » si le sort dure encore
function spellFxTags(c, sp) {
  if (isPrayer(sp)) return '';
  const fx = R.spellEffects(sp);
  const tags = [];
  if (fx.missile != null) tags.push(`💥 Dégâts ${fx.missile + R.charBonus(c, 'FM')} + DR`);
  if (fx.heal) tags.push(`✚ Soin ${esc(fx.heal)}`);
  if (fx.ap) tags.push(`🛡 +${fx.ap} PA`);
  const act = (c.activeSpells || []).find((a) => a.name === sp.name);
  if (act) tags.push(`⏳ Actif${act.left != null ? ` · ${act.left} round${act.left > 1 ? 's' : ''}` : ''}`);
  return tags.length ? `<div class="spell-fx">${tags.map((t) => `<span class="badge soft">${t}</span>`).join('')}</div>` : '';
}
// Sorts actifs : compte à rebours en rounds, PA ajoutés aux points d'armure
function activeSpellsCard(c) {
  const list = c.activeSpells || [];
  if (!list.length) return '';
  return `<section class="card">
    <h2>Sorts actifs</h2>
    ${list.map((a) => `<div class="list-item"><span class="li-main"><div class="li-title">${esc(a.name)}</div>
        <div class="li-sub">${a.left != null ? `<b>${a.left}</b> round${a.left > 1 ? 's' : ''} restant${a.left > 1 ? 's' : ''}` : esc(a.duration || 'en cours')}${a.ap ? ` · +${a.ap} PA partout` : ''}</div></span>
        ${a.left != null ? `<button class="btn small ghost" data-act="activeTick" data-id="${a.id}" aria-label="Un round de moins">−1</button>` : ''}
        <button class="icon-btn" data-act="activeEnd" data-id="${a.id}" aria-label="Terminer le sort">${icon('x')}</button></div>`).join('')}
    ${list.some((a) => a.left != null) ? `<div class="add-row"><button class="btn small" data-act="activeRound">⏳ Fin du round (−1 à tous)</button></div>` : ''}
    <p class="small muted" style="margin:8px 0 0">Un sort s'arrête tout seul à 0 round. Les PA comptent dans l'onglet Combat.</p>
  </section>`;
}

// ---------- Jets favoris : tests réglés par le joueur (cartes Combat et Magie) ----------
// c.quickRolls = [{ id, tab: 'combat' | 'magie', name, what: 'c:CC' | 's:<id>', skill: nom de la compétence (secours), diff, mod, note }]
function quickRollSource(c, q) {
  const [t, v] = String(q.what || '').split(':');
  if (t === 'c') {
    const ch = R.CHARS.find((x) => x.key === v);
    return ch ? { label: `${ch.name} (${v})`, base: R.charValue(c, v), char: v } : null;
  }
  // Compétence : par son id, sinon par son nom (fiche réimportée, compétence recréée)
  const s = c.skills.find((x) => x.id === v) || (q.skill && c.skills.find((x) => R.norm(R.skillLabel(x)) === R.norm(q.skill)));
  return s ? { label: `${R.skillLabel(s)} (${s.char})`, base: R.skillValue(c, s), sk: s } : null;
}
const diffLabel = (d) => (R.DIFFICULTIES.find(([v]) => v === String(d)) || ['', ''])[1].replace(/\s*\(.*/, '');
// Carte compacte : une pastille par jet (nom + score) ; « Modifier » fait ouvrir la fenêtre du jet au lieu de lancer
function quickRollsCard(c, tab) {
  const adv = tab === 'combat' ? +c.health.advantage || 0 : 0;
  const editing = !!ui.quickEditMode?.[tab];
  const list = (c.quickRolls || []).filter((q) => q.tab === tab);
  const chips = list.map((q) => {
    const src = quickRollSource(c, q);
    const d = +q.diff || 0; const m = +q.mod || 0;
    const eff = src ? Math.max(0, src.base + d + m + adv * 10) : '–';
    const cls = !src ? 'missing' : eff > src.base ? 'boosted' : eff < src.base ? 'malus' : '';
    const tip = src ? `${src.label}${q.note ? ` — ${q.note}` : ''}` : 'Compétence introuvable : modifie le jet';
    return `<button type="button" class="quick-chip ${editing ? 'editing' : ''}" data-act="${editing ? 'quickEdit' : 'quickRoll'}" data-id="${q.id}" title="${esc(tip)}">${editing ? icon('edit') : ''}<span>${esc(q.name)}</span><b class="${cls}">${eff}</b></button>`;
  }).join('');
  return `<section class="card quick-card">
    <h2>Jets favoris</h2>
    ${chips ? `<div class="quick-chips">${chips}</div>` : ''}
    <div class="add-row"><button class="btn ghost small" data-act="quickEdit" data-tab="${tab}">${icon('plus')} Jet favori</button>${list.length ? `<button class="btn ghost small" data-act="quickEditMode" data-tab="${tab}">${editing ? 'Terminé' : `${icon('edit')} Modifier`}</button>` : ''}</div>
  </section>`;
}

function viewMagie(c) {
  const ms = R.magicSkills(c);
  const focus = +c.magicFocus || 0;
  const priest = !!ms.pray || c.talents.some((t) => /\bbeni\b|invoquer|bless|invoke/.test(R.norm(t.name)));
  const stat = (label, val, act, extra = '') => `<div class="stat ${act ? 'roll' : ''}" ${act || ''}><div class="sk">${label}</div><div class="sv">${val}</div>${extra}</div>`;
  const skillStat = (label, sk) => sk
    ? stat(label, R.skillValue(c, sk), `data-act="rollSkill" data-id="${sk.id}" role="button"`)
    : stat(label, '—', '', '<div class="def-bonus">à ajouter</div>');
  // Langue (Magick) et Focalisation, avec le bonus des objets en main (bâton +10…)
  const mItems = R.magicItemBonuses(c);
  // Objets et armes à effets sur Langue (Magick) ou Focalisation : même case « en main » (actif / rangé)
  const isMagicSkill = (t) => /^(focalisation|langue \(magick\))$/.test(R.norm(t));
  const fxItems = ['weapons', 'items'].flatMap((k) => (c[k] || []).map((o, i) => ({ o, k, i })))
    .filter(({ o }) => (o.effects || []).some((e) => isMagicSkill(e.target) && +e.value));
  const magicStat = (label, sk, kind, act) => {
    if (!sk) return stat(label, '—', '', '<div class="def-bonus">à ajouter</div>');
    const b = R.magicItemBonus(c, kind); const ib = R.itemSkillBonus(c, sk).value;
    return stat(label, R.skillValue(c, sk) + b, `${act} role="button"`, b || ib ? `<div class="def-bonus">${R.skillValue(c, sk) - ib} +${b + ib} objet</div>` : '');
  };
  const idx = c.spells.map((sp, i) => i);
  const grimIdx = idx.filter((i) => !R.spellLearned(c.spells[i]));
  const spells = idx.filter((i) => R.spellLearned(c.spells[i])).map((i) => spellCard(c, c.spells[i], i)).join('')
    || `<div class="empty">${grimIdx.length ? 'Aucun sort appris pour l’instant.' : 'Aucun sort ni prière. Ajoute-les depuis la bibliothèque ou à la main.'}</div>`;
  const grimHelp = ui.levelUp ? 'Touche « Apprendre » pour payer l’XP.'
    : isFree() ? 'Mode libre : « Appris » le range dans les sorts connus sans dépenser d’XP (sort offert par un talent ou par le MJ).'
    : 'Passe en mode <b>Progression</b> (bouton en haut) pour l’apprendre avec ton XP.';

  return `<div class="grid two">
    <div class="stack">
      <section class="card">
        <h2>Pouvoirs</h2>
        <div class="stats-row">
          ${magicStat('Langue (Magick)', ms.cast, 'cast', 'data-act="castTest"')}
          ${magicStat('Focalisation', ms.channel, 'channel', 'data-act="channel"')}
          ${stat('FM / BFM', `${R.charValue(c, 'FM')}<small style="font-size:14px"> / ${R.charBonus(c, 'FM')}</small>`)}
        </div>
        ${priest ? `<div class="stats-row" style="margin-top:8px">
          ${skillStat('Prière', ms.pray)}
          <div class="stat"><div class="sk">Péché</div><div class="sv">${stepper('sin', c.sin)}</div></div>
        </div>` : ''}
        ${mItems.length || fxItems.length ? `<div class="small" style="margin:10px 0 0">${mItems.map((b) => `<label class="row" style="margin:0 0 4px"><input type="checkbox" data-act="toggleMagicItem" data-k="${b.kind}" data-i="${b.i}" ${b.on ? 'checked' : ''} style="width:auto"> 🪄 ${esc(b.name)} en main : +${b.value} ${b.skill === 'channel' ? 'Focalisation' : 'Langue (Magick)'}</label>`).join('')}${fxItems.map(({ o, k, i }) => `<label class="row" style="margin:0 0 4px"><input type="checkbox" data-act="toggleMagicItem" data-k="${k}" data-i="${i}" ${o.magicOff ? '' : 'checked'} style="width:auto"> 🪄 ${esc(o.name)} en main : ${esc(o.effects.filter((e) => isMagicSkill(e.target) && +e.value).map(R.effectLabel).join(', '))}</label>`).join('')}</div>` : ''}
      </section>
      <section class="card">
        <h2>Focalisation</h2>
        <div class="row between">
          <button class="btn" style="width:52px;font-size:22px" data-act="focusStep" data-d="-1">−</button>
          <div style="text-align:center"><div class="adv-val">${focus}</div><div class="small muted">DR accumulés</div></div>
          <button class="btn green" style="width:52px;font-size:22px" data-act="focusStep" data-d="1">+</button>
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn gold" style="flex:1" data-act="channel" ${ms.channel ? '' : 'disabled'}>${icon('die')} Focaliser</button>
          <button class="btn ghost" style="flex:1" data-act="focusStep" data-d="reset">Remettre à 0</button>
        </div>
        <p class="small muted" style="margin:8px 0 0">Chaque DR accumulé réduit d'autant le NI du prochain sort. Le compteur repart à 0 quand le sort est lancé.</p>
      </section>
      ${activeSpellsCard(c)}
    </div>
    <div class="stack">
    ${quickRollsCard(c, 'magie')}
    <section class="card">
      <h2>Sorts et prières</h2>
      ${spellCounters(c)}
      ${spells}
      ${grimIdx.length ? `<h3 class="grim-title">${icon('library')} Grimoire · à apprendre</h3>
      <p class="small muted" style="margin:0 0 8px">Sorts que ${esc(c.name)} a sous la main (grimoire, maître…) sans les avoir encore appris : il peut les lancer en lisant le grimoire, avec un <b>NI doublé</b>. ${grimHelp}</p>
      ${grimIdx.map((i) => spellCard(c, c.spells[i], i)).join('')}` : ''}
      <div class="add-row"><button class="btn ghost small" data-act="editSpell" data-i="-1">${icon('plus')} Sort / prière</button>${store.spells().length ? `<button class="btn ghost small" data-act="openSpellLib">${icon('library')} Parcourir la bibliothèque</button>` : ''}</div>
    </section>
    </div>
  </div>`;
}

// ---------- Groupe (caisse, dettes, matériel… partagés et journalisés) ----------
const moneyFields = (m = {}) => `<div class="fields four">${F.num('co', 'CO', m.co || '')}${F.num('pa', 'PA', m.pa || '')}${F.num('sc', 'SC', m.sc || '')}</div>`;
const moneyOf = (f) => ({ co: num(f.co.value), pa: num(f.pa.value), sc: num(f.sc.value) });
const groupAuthor = () => C()?.name || store.userEmail || 'Joueur';
// Applique tout de suite sur l'appareil et met en file d'attente ; false si impossible (le dialogue reste ouvert)
function gOp(op) {
  try { group.apply(op, groupAuthor()); render(); } catch (e) { toast(e.message || 'Modification impossible'); return false; }
  return undefined;
}
const gDate = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' ' + new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const logRow = (l) => `<div class="g-log ${l.pending ? 'pending' : ''}"><span class="small muted">${gDate(l.date)} · ${esc(l.who)}${l.pending ? ' · ⏳ en attente' : ''}</span><span>${esc(l.text)}</span></div>`;

// Règles de la table ou du livre : dans un groupe, choisies par son administrateur et valables pour tous ;
// sans groupe, choisies sur l'appareil
const RULES_KEY = 'whfrp4.rules';
function syncTableRules() { R.setTableRules(group.current ? (group.state.rules || '') : localStorage.getItem(RULES_KEY)); }
function rulesCard(c) {
  const house = R.houseRules(c);
  const g = group.current; const canEdit = !g || group.isAdmin;
  const field = canEdit
    ? `<div class="field"><label>Coût des talents et des sorts${g ? ' (pour tout le groupe)' : ''}</label>
        <select name="tableRules">
          <option value="" ${house ? 'selected' : ''}>Règles de la table</option>
          <option value="book" ${house ? '' : 'selected'}>Règles du livre</option>
        </select></div>`
    : `<p style="margin:0 0 6px"><b>${house ? 'Règles de la table' : 'Règles du livre'}</b></p>`;
  const who = g ? `<p class="small muted" style="margin:0 0 6px">${group.isAdmin ? 'Tu es l’administrateur du groupe : ce choix vaut pour tous les joueurs.' : `Choisies par l’administrateur du groupe${group.adminName ? ` (${esc(group.adminName)})` : ''}.`}</p>` : '';
  return `<section class="card">
    <h2>Règles</h2>
    ${field}${who}
    <p class="small muted" style="margin:0">${house
          ? '<b>Talents</b> : 200 XP + 100 XP par niveau déjà pris (200, 300, 400…). <b>Sorts des Arcanes</b> : 100 XP chacun, au plus BInt sorts par niveau de Magie des Arcanes (tous vents confondus) ; un sort appris ne s’oublie pas. Un humain n’a que le vent choisi avec le talent ; un Haut Elfe a tous les vents avec un seul talent.'
          : '<b>Talents</b> : 100 XP × niveau visé (100, 200, 300…). <b>Sorts des Arcanes</b> : 100 XP, plus 100 XP tous les BFM sorts appris ; pas de plafond.'} Hors carrière (seulement avec l’accord du MJ), un talent coûte le double. Dans les deux cas, un sort pas encore appris se lance depuis le grimoire avec un NI doublé.</p>
  </section>`;
}

function viewGroupe() {
  const g = group.current;
  if (!g) {
    return `<div class="grid two"><section class="card">
      <h2>Groupe</h2>
      <p>La <b>caisse</b>, les <b>dettes</b>, le <b>matériel commun</b>, les objets <b>à vendre</b> ou <b>de quête</b> et le <b>personnel</b> du groupe, partagés entre tous les joueurs. Chacun peut modifier, et tout est noté dans un journal.</p>
      ${store.userEmail ? `<div class="row" style="margin-top:12px">
          <button class="btn gold" style="flex:1" data-act="gCreate">${icon('plus')} Créer le groupe</button>
          <button class="btn" style="flex:1" data-act="gJoin">Rejoindre avec un code</button>
        </div>
        <p class="small muted" style="margin:10px 0 0">Un seul joueur crée le groupe, puis donne le code aux autres.</p>`
      : `<p class="small muted">Connecte-toi d'abord avec le nuage, en haut à droite.</p><button class="btn block" data-act="syncNow">${icon('cloud')} Se connecter</button>`}
    </section>
    ${rulesCard(C())}</div>`;
  }
  const s = group.state;
  const row = (inner, act, id) => `<div class="g-row" ${act ? `data-act="${act}" data-id="${id}" role="button"` : ''}>${inner}</div>`;
  const places = [...new Set(s.items.map((it) => it.place || ''))].sort((a, b) => (!a || !b ? (a ? -1 : b ? 1 : 0) : a.localeCompare(b, 'fr', { sensitivity: 'base' }) || a.localeCompare(b, 'fr')));
  const items = places.map((p) => `${places.length > 1 || p ? `<div class="g-place">${esc(p || 'Sans lieu')}</div>` : ''}${s.items.filter((it) => (it.place || '') === p).map((it) => `
      <div class="g-row"><span class="g-main" data-act="gItem" data-id="${it.id}" role="button"><b>${esc(it.name)}</b>${it.note ? `<span class="small muted">${esc(it.note)}</span>` : ''}</span>
        <span class="g-qty"><button class="qty-btn" data-act="gQty" data-id="${it.id}" data-d="-1" aria-label="Moins">−</button><b>${num(it.qty)}</b><button class="qty-btn" data-act="gQty" data-id="${it.id}" data-d="1" aria-label="Plus">+</button></span></div>`).join('')}`).join('');
  const waiting = group.pending;
  const banner = waiting
    ? `<div class="lvl-banner g-wait">${icon('cloud')}<span><b>${waiting} modification${waiting > 1 ? 's' : ''} en attente</b>${group.error ? ` — ${esc(group.error)}` : ' — envoi en cours'}. Elles sont enregistrées sur ton appareil et partiront toutes seules dès que possible. <button class="btn small ghost" data-act="gRetry">Réessayer</button></span></div>`
    : group.error ? `<div class="lvl-banner">${icon('cloud')}<span>${esc(group.error)}</span></div>` : '';
  return `${banner}
  <div class="grid two">
    <div class="stack">
      ${arenaCard(C())}
      <section class="card">
        <h2>Caisse du groupe</h2>
        <div class="g-coins">
          <div class="coin co"><div class="disc">CO</div><div class="g-val">${num(s.money.co)}</div><div class="small muted">Couronnes d'or</div></div>
          <div class="coin pa"><div class="disc">PA</div><div class="g-val">${num(s.money.pa)}</div><div class="small muted">Pistoles d'argent</div></div>
          <div class="coin sc"><div class="disc">SC</div><div class="g-val">${num(s.money.sc)}</div><div class="small muted">Sous de cuivre</div></div>
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn" style="flex:1" data-act="gMoney" data-mode="pay">Payer</button>
          <button class="btn green" style="flex:1" data-act="gMoney" data-mode="gain">Recevoir</button>
        </div>
      </section>
      <section class="card">
        <h2>Dettes envers la caisse</h2>
        ${s.debts.map((d) => `<div class="g-row"><span class="g-main" data-act="gDebt" data-id="${d.id}" role="button"><b>${esc(d.who)}</b>${d.note ? `<span class="small muted">${esc(d.note)}</span>` : ''}</span>
          <span class="g-amt">${fmtMoney(d.amount)}</span><button class="btn small green" data-act="gRepay" data-id="${d.id}">Remboursé</button></div>`).join('') || '<div class="empty">Aucune dette.</div>'}
        <div class="add-row"><button class="btn ghost small" data-act="gDebt" data-id="">${icon('plus')} Dette</button></div>
      </section>
      <section class="card">
        <h2>Personnel et frais réguliers</h2>
        ${s.staff.map((p) => `<div class="g-row"><span class="g-main" data-act="gStaff" data-id="${p.id}" role="button"><b>${esc(p.name)}</b><span class="small muted">${fmtMoney(p.cost)} / ${esc(p.period || 'mois')}${p.lastPaid ? ` · payé le ${new Date(p.lastPaid).toLocaleDateString('fr-FR')}` : ''}</span></span>
          <button class="btn small" data-act="gStaffPay" data-id="${p.id}">Payer</button></div>`).join('') || '<div class="empty">Personne pour l\'instant.</div>'}
        <div class="add-row"><button class="btn ghost small" data-act="gStaff" data-id="">${icon('plus')} Personnel ou frais</button></div>
      </section>
    </div>
    <div class="stack">
      <section class="card">
        <h2>Matériel commun</h2>
        ${items || '<div class="empty">Aucun objet.</div>'}
        <div class="add-row"><button class="btn ghost small" data-act="gItem" data-id="">${icon('plus')} Objet</button></div>
      </section>
      <section class="card">
        <h2>À vendre</h2>
        ${s.sale.map((it) => `<div class="g-row"><span class="g-main" data-act="gSale" data-id="${it.id}" role="button"><b>${esc(it.name)}</b>${it.note ? `<span class="small muted">${esc(it.note)}</span>` : ''}</span>
          ${toSC(it.price) ? `<span class="g-amt">≈ ${fmtMoney(it.price)}</span>` : ''}<button class="btn small green" data-act="gSold" data-id="${it.id}">Vendu</button></div>`).join('') || '<div class="empty">Rien à vendre.</div>'}
        <div class="add-row"><button class="btn ghost small" data-act="gSale" data-id="">${icon('plus')} Objet à vendre</button></div>
      </section>
      <section class="card">
        <h2>Objets de quête</h2>
        ${s.quest.map((it) => row(`<span class="g-main"><b>${esc(it.name)}</b>${it.note ? `<span class="small muted">${esc(it.note)}</span>` : ''}</span>`, 'gQuest', it.id)).join('') || '<div class="empty">Aucun objet de quête.</div>'}
        <div class="add-row"><button class="btn ghost small" data-act="gQuest" data-id="">${icon('plus')} Objet de quête</button></div>
      </section>
      <section class="card">
        <h2>Historique des modifications</h2>
        ${s.log.slice(0, 12).map(logRow).join('') || '<div class="empty">Rien pour l\'instant.</div>'}
        ${s.log.length > 12 ? `<div class="add-row"><button class="btn ghost small" data-act="gLog">Tout l’historique (${s.log.length})</button></div>` : ''}
      </section>
      <section class="card">
        <h2>${esc(g.name || 'Groupe')}</h2>
        <p style="margin:0 0 6px">Code à donner aux autres joueurs :</p>
        <div class="row"><code class="g-code">${esc(g.id)}</code><button class="btn small" data-act="gCopy">Copier</button></div>
        ${Object.keys(g.members || {}).length ? `<p class="small muted" style="margin:10px 0 0">Membres : ${Object.entries(g.members).sort(([ia, a], [ib, b]) => String(a).localeCompare(String(b), 'fr') || ia.localeCompare(ib)).map(([id, n]) => `${esc(n)}${id === group.admin ? ' (administrateur)' : ''}`).join(', ')}</p>` : ''}
        <div class="add-row"><button class="btn ghost small" style="color:var(--blood)" data-act="gLeave">Quitter le groupe</button></div>
      </section>
      ${rulesCard(C())}
    </div>
  </div>`;
}

const GROUP_ACTIONS = {
  gCreate() {
    openDialog({
      title: 'Créer le groupe',
      body: F.text('name', 'Nom du groupe', '', 'full', 'autofocus placeholder="ex. Les Loups du Reik"'),
      actions: [cancel, { label: 'Créer', primary: true, onClick: (f) => {
        const name = f.name.value.trim() || 'Notre groupe';
        group.create(name).then((id) => { render(); toast(`Groupe créé : code ${id}`); }).catch((e) => toast(e.message));
      } }],
    });
  },
  gJoin() {
    openDialog({
      title: 'Rejoindre un groupe',
      body: F.text('code', 'Code du groupe', '', 'full', 'autofocus autocapitalize="characters" placeholder="ex. K7M2QP9X"'),
      actions: [cancel, { label: 'Rejoindre', primary: true, onClick: (f) => {
        group.join(f.code.value).then((name) => { render(); toast(`Bienvenue dans ${name}`); }).catch((e) => toast(e.message));
      } }],
    });
  },
  gLeave() {
    const warn = group.pending ? ` <b>${group.pending} modification(s) pas encore envoyée(s) seront perdues.</b>` : '';
    confirmDialog('Quitter le groupe ?', `Tu ne verras plus la caisse ni le matériel du groupe sur cet appareil. Tu pourras revenir avec le code.${warn}`, 'Quitter', () => { group.leave().then(render); });
  },
  gRetry() { group.flush(); toast('Nouvel essai d’envoi…'); },
  async gCopy() {
    const code = group.current?.id || '';
    try { await navigator.clipboard.writeText(code); toast('Code copié'); } catch { toast(`Code : ${code}`); }
  },
  gMoney(el) {
    const gain = el.dataset.mode === 'gain';
    openDialog({
      title: gain ? 'Recevoir dans la caisse' : 'Payer avec la caisse',
      body: `${moneyFields()}${F.text('note', 'Motif', '', 'full', `placeholder="${gain ? 'ex. Récompense du bourgmestre' : 'ex. Réparation du bateau'}"`)}`,
      actions: [cancel, { label: gain ? 'Recevoir' : 'Payer', cls: gain ? 'green' : '', primary: true, onClick: (f) => {
        const m = moneyOf(f); const note = f.note.value.trim();
        if (!toSC(m)) { toast('Indique un montant'); return false; }
        if (!note) { toast('Indique le motif (pour le journal)'); return false; }
        return gOp({ t: gain ? 'gain' : 'pay', m, note });
      } }],
    });
  },
  gDebt(el) {
    const s = group.state; const d = s.debts.find((x) => x.id === el.dataset.id);
    const names = [...new Set([...Object.values(group.current?.members || {}), ...store.list().map((c) => c.name)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr'));
    openDialog({
      title: d ? `Dette : ${d.who}` : 'Nouvelle dette',
      body: `${F.text('who', 'Qui doit', d?.who || '', 'full', 'autocomplete="off"')}
        ${names.length ? `<div class="g-names">${names.map((nm) => `<button type="button" class="chip" data-name="${esc(nm)}">${esc(nm)}</button>`).join('')}</div>` : ''}
        ${moneyFields(d?.amount)}${F.text('note', 'Motif', d?.note || '', 'full', 'placeholder="ex. Avance pour une épée"')}
        ${d ? '' : '<label class="row small"><input type="checkbox" name="out" checked style="width:auto"> L\'argent sort de la caisse (avance)</label>'}`,
      // Toucher un nom remplit le champ ; toucher le champ sélectionne tout le texte
      onOpen: (f) => {
        f.who.addEventListener('focus', () => f.who.select());
        f.querySelectorAll('.g-names .chip').forEach((b) => b.addEventListener('click', () => { f.who.value = b.dataset.name; }));
      },
      actions: [
        ...(d ? [{ label: icon('trash'), cls: 'ghost', onClick: () => gOp({ t: 'del', list: 'debts', id: d.id, text: `Dette de ${d.who} (${fmtMoney(d.amount)}) supprimée` }) }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const who = f.who.value.trim(); const m = moneyOf(f); const note = f.note.value.trim();
          if (!who || !toSC(m)) { toast('Indique qui doit et combien'); return false; }
          if (d) return gOp({ t: 'edit', list: 'debts', id: d.id, v: { who, amount: m, note }, text: `Dette de ${d.who} corrigée : ${who}, ${fmtMoney(m)}` });
          return gOp({ t: 'debtAdd', debt: { id: gid(), who, amount: m, note }, out: !!f.out?.checked });
        } },
      ],
    });
  },
  gRepay(el) {
    const d = group.state.debts.find((x) => x.id === el.dataset.id); if (!d) return;
    openDialog({
      title: `Remboursement : ${d.who}`,
      body: `<p class="small muted" style="margin:0 0 8px">Reste dû : <b>${fmtMoney(d.amount)}</b>. Le montant remboursé entre dans la caisse.</p>${moneyFields(d.amount)}`,
      actions: [cancel, { label: 'Rembourser', cls: 'green', primary: true, onClick: (f) => {
        const m = moneyOf(f);
        if (!toSC(m)) return false;
        return gOp({ t: 'repay', id: d.id, m });
      } }],
    });
  },
  gItem(el) {
    const s = group.state; const it = s.items.find((x) => x.id === el.dataset.id);
    const places = [...new Set(s.items.map((x) => x.place).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    const c = C();
    openDialog({
      title: it ? it.name : 'Objet commun',
      body: `<div class="fields">${F.text('name', 'Nom', it?.name || '', 'full', 'autofocus')}${F.num('qty', 'Quantité', it?.qty ?? 1)}
        ${F.text('place', 'Lieu', it?.place || '', '', 'list="gPlaces" placeholder="ex. Bateau"')}${F.text('note', 'Note', it?.note || '', 'full', 'placeholder="ex. Soigne 1d6+1"')}</div>
        <datalist id="gPlaces">${places.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>
        ${it && c && num(it.qty) > 0 ? `<button type="button" class="btn block" id="gGive" style="margin-top:6px">Donner 1 à ${esc(c.name)} (Sac)</button>` : ''}`,
      onOpen: (f) => f.querySelector('#gGive')?.addEventListener('click', () => {
        dlg.close();
        if (gOp({ t: 'qty', id: it.id, d: -1, removeAtZero: true, text: `${it.name} donné à ${c.name}` }) === false) return;
        const mine = c.items.find((y) => R.norm(y.name) === R.norm(it.name));
        if (mine) mine.qty = num(mine.qty) + 1; else c.items.push({ name: it.name, qty: 1, enc: 0, notes: it.note || '' });
        commit(false);
        toast(`${it.name} ajouté à ton Sac`);
      }),
      actions: [
        ...(it ? [{ label: icon('trash'), cls: 'ghost', onClick: () => gOp({ t: 'del', list: 'items', id: it.id, text: `${it.name} retiré du matériel` }) }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const v = { name: f.name.value.trim(), qty: Math.max(0, num(f.qty.value)), place: f.place.value.trim(), note: f.note.value.trim() };
          if (!v.name) { toast('Donne un nom à l\'objet'); return false; }
          if (it) return gOp({ t: 'edit', list: 'items', id: it.id, v, text: `${v.name} modifié${num(it.qty) !== v.qty ? ` (${num(it.qty)} → ${v.qty})` : ''}` });
          return gOp({ t: 'add', list: 'items', item: { id: gid(), ...v }, text: `${v.qty} × ${v.name} ajouté au matériel${v.place ? ` (${v.place})` : ''}` });
        } },
      ],
    });
  },
  gQty(el) {
    const it = group.state.items.find((x) => x.id === el.dataset.id); if (!it) return;
    const d = +el.dataset.d;
    if (num(it.qty) + d < 0) return;
    gOp({ t: 'qty', id: it.id, d });
  },
  gSale(el) {
    const it = group.state.sale.find((x) => x.id === el.dataset.id);
    openDialog({
      title: it ? it.name : 'Objet à vendre',
      body: `${F.text('name', 'Nom', it?.name || '', 'full', 'autofocus')}<div class="flabel">Prix estimé</div>${moneyFields(it?.price)}${F.text('note', 'Note', it?.note || '', 'full')}`,
      actions: [
        ...(it ? [{ label: icon('trash'), cls: 'ghost', onClick: () => gOp({ t: 'del', list: 'sale', id: it.id, text: `${it.name} retiré des ventes` }) }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const v = { name: f.name.value.trim(), price: moneyOf(f), note: f.note.value.trim() };
          if (!v.name) { toast('Donne un nom à l\'objet'); return false; }
          if (it) return gOp({ t: 'edit', list: 'sale', id: it.id, v, text: `${v.name} (à vendre) modifié` });
          return gOp({ t: 'add', list: 'sale', item: { id: gid(), ...v }, text: `${v.name} mis en vente${toSC(v.price) ? ` (≈ ${fmtMoney(v.price)})` : ''}` });
        } },
      ],
    });
  },
  gSold(el) {
    const it = group.state.sale.find((x) => x.id === el.dataset.id); if (!it) return;
    openDialog({
      title: `Vendu : ${it.name}`,
      body: `<p class="small muted" style="margin:0 0 8px">Prix réel de la vente : il entre dans la caisse.</p>${moneyFields(it.price)}`,
      actions: [cancel, { label: 'Vendu', cls: 'green', primary: true, onClick: (f) => gOp({ t: 'sold', id: it.id, m: moneyOf(f) }) }],
    });
  },
  gQuest(el) {
    const it = group.state.quest.find((x) => x.id === el.dataset.id);
    openDialog({
      title: it ? it.name : 'Objet de quête',
      body: `${F.text('name', 'Nom', it?.name || '', 'full', 'autofocus placeholder="ex. Médaillon Septenarius"')}${F.area('note', 'Note', it?.note || '', 'full')}`,
      actions: [
        ...(it ? [{ label: icon('trash'), cls: 'ghost', onClick: () => gOp({ t: 'del', list: 'quest', id: it.id, text: `${it.name} retiré des objets de quête` }) }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const v = { name: f.name.value.trim(), note: f.note.value.trim() };
          if (!v.name) { toast('Donne un nom à l\'objet'); return false; }
          if (it) return gOp({ t: 'edit', list: 'quest', id: it.id, v, text: `Objet de quête modifié : ${v.name}` });
          return gOp({ t: 'add', list: 'quest', item: { id: gid(), ...v }, text: `Objet de quête ajouté : ${v.name}` });
        } },
      ],
    });
  },
  gStaff(el) {
    const p = group.state.staff.find((x) => x.id === el.dataset.id);
    openDialog({
      title: p ? p.name : 'Personnel ou frais',
      body: `${F.text('name', 'Nom', p?.name || '', 'full', 'autofocus placeholder="ex. 1 marin"')}<div class="flabel">Coût</div>${moneyFields(p?.cost)}${F.text('period', 'Par', p?.period || 'mois', 'full', 'placeholder="mois, semaine…"')}`,
      actions: [
        ...(p ? [{ label: icon('trash'), cls: 'ghost', onClick: () => gOp({ t: 'del', list: 'staff', id: p.id, text: `${p.name} retiré du personnel` }) }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const v = { name: f.name.value.trim(), cost: moneyOf(f), period: f.period.value.trim() || 'mois' };
          if (!v.name) { toast('Donne un nom'); return false; }
          if (p) return gOp({ t: 'edit', list: 'staff', id: p.id, v, text: `${v.name} modifié : ${fmtMoney(v.cost)} / ${v.period}` });
          return gOp({ t: 'add', list: 'staff', item: { id: gid(), ...v }, text: `${v.name} ajouté : ${fmtMoney(v.cost)} / ${v.period}` });
        } },
      ],
    });
  },
  gStaffPay(el) {
    const p = group.state.staff.find((x) => x.id === el.dataset.id); if (!p) return;
    confirmDialog(`Payer ${esc(p.name)} ?`, `<b>${fmtMoney(p.cost)}</b> sortiront de la caisse (${esc(p.period || 'mois')}).`, 'Payer', () => gOp({ t: 'staffPay', id: p.id, date: Date.now() }));
  },
  gLog() {
    const log = group.state.log;
    openDialog({
      title: 'Historique du groupe',
      body: `<div class="g-logall">${log.map(logRow).join('')}</div>`,
      actions: [{ label: 'Fermer', cls: 'ghost', primary: true }],
    });
  },
};

// ================= Journal de campagne (repris du journal partagé de Dragonbane) =================
// Une page par session (résumé, PNJ, lieux, butin, pistes, croquis au stylet), registre des PNJ et des lieux,
// carte de la campagne avec épingles. Deux sources, même code : le journal personnel (dans la fiche) ou celui
// du groupe partagé (tout le monde le lit et le complète). Toute modification est une opération (journal-ops.js) :
// appliquée à la fiche, ou envoyée au groupe comme la caisse (avec son auteur, en file d'attente hors ligne).
// Jeu sans réseau : tout s'enregistre sur l'appareil et part au retour du réseau ; un texte modifié par deux
// joueurs pendant ce temps garde les deux versions (rien n'est écrasé). Images et croquis : media.js.
const closeBtn = { label: 'Fermer', cls: 'ghost' };
const fmtWhen = (t) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmtDay = (iso) => { const d = iso ? new Date(`${iso}T12:00`) : null; return d && !isNaN(d) ? d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
const canCamera = () => matchMedia('(pointer: coarse)').matches;
// Ouvre l'appareil photo (camera = true) ou la galerie / les fichiers, et rend le fichier choisi
function chooseImage(camera, onFile) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  if (camera) inp.setAttribute('capture', 'environment');
  inp.onchange = () => { const f = inp.files[0]; if (f) onFile(f); };
  inp.click();
}
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'fr') || String(a.id).localeCompare(String(b.id));

const jShared = () => !!group.current;
// Journal personnel : rangé dans la fiche (créé au premier besoin)
function ensureJournal(c) {
  c.journal ||= []; c.npcs ||= []; c.lieux ||= []; if (c.map === undefined) c.map = null;
  c.secret ||= {}; c.secret.s ||= {}; c.secret.n ||= {}; c.secret.l ||= {};
  return c;
}
const J = () => (jShared() ? group.state : ensureJournal(C()));
// « ✎ Jorunda · 25 nov., 14:02 » : dernier auteur d'un champ (journal partagé)
const jEd = (o, f) => (jShared() && o?.ed?.[f] ? `<small class="j-ed" title="Dernière modification">✎ ${esc(o.ed[f].by)} · ${fmtWhen(o.ed[f].at)}</small>` : '');
function jApply(op, rerender = true) {
  try {
    if (jShared()) { group.apply({ ...op, by: groupAuthor(), at: Date.now() }, groupAuthor()); if (rerender) render(); }
    else { applyJournalOp(ensureJournal(C()), op); commit(rerender); }
    return true;
  } catch (e) { toast(e.message || 'Modification impossible'); return false; }
}
// Toutes les images et croquis du journal (pour la copie sur l'appareil)
const jMediaIds = (j) => [...j.journal.map((s) => s.sketch), ...j.npcs.map((n) => n.photo), ...j.lieux.map((l) => l.photo)].filter(Boolean);

// ---------- Champs de texte : enregistrés après une pause de frappe, et à la sortie du champ ----------
const jField = (sid, field, val, attrs = '', area = false) => (area
  ? `<textarea data-jf="${sid}|${field}" ${attrs}>${esc(val || '')}</textarea>`
  : `<input data-jf="${sid}|${field}" value="${esc(val || '')}" ${attrs}>`);
const jKey = (el) => (el?.dataset?.jf ? `jf:${el.dataset.jf}` : el?.dataset?.jt ? `jt:${el.dataset.jt}` : '');
// Valeur actuelle du champ dans le journal (groupe : dernier état connu + modifications en attente)
function jRemote(el) {
  const s = J(); if (!s?.journal) return null;
  if (el.dataset.jf) { const [sid, f] = el.dataset.jf.split('|'); const x = s.journal.find((y) => y.id === sid); return x ? (x[f] ?? '') : null; }
  if (el.dataset.jt) { const [sid, tid] = el.dataset.jt.split('|'); const t = s.journal.find((y) => y.id === sid)?.todos?.find((y) => y.id === tid); return t ? (t.t ?? '') : null; }
  return null;
}
// Valeur de départ de ma saisie : envoyée avec la modification. Si un autre joueur a changé le même texte
// avant qu'elle arrive (hors ligne, elle peut partir des heures plus tard), les deux versions sont gardées.
const jBase = new Map();
const jTimers = new Map();
function jSave(el, now) {
  clearTimeout(jTimers.get(el)); jTimers.delete(el);
  const save = () => {
    const k = jKey(el); const value = el.value;
    const base = jBase.has(k) ? jBase.get(k) : jRemote(el);
    if (base === value) return; // rien changé
    if (el.dataset.jf) { const [sid, field] = el.dataset.jf.split('|'); jApply({ t: 'j:set', sid, field, value, base }, now && ['title', 'date'].includes(field)); }
    if (el.dataset.jt) { const [sid, tid] = el.dataset.jt.split('|'); jApply({ t: 'j:todoSet', sid, tid, v: { t: value }, base }, false); }
    jBase.set(k, value);
  };
  if (now) save(); else jTimers.set(el, setTimeout(save, 1200));
}
// Fiche (PNJ, lieu) enregistrée : seuls les champs que j'ai changés partent, avec leur valeur de départ
function changedFields(orig, v) {
  const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
  const out = {}; const base = {};
  for (const k of Object.keys(v)) { if (same(v[k], orig[k])) continue; out[k] = v[k]; base[k] = orig[k] ?? ''; }
  return { v: out, base };
}
// Le groupe a changé pendant que j'écris : on met à jour les autres champs du journal, pas le mien
let renderLater = false;
function liveJournalUpdate() {
  const act = document.activeElement;
  $app.querySelectorAll('[data-jf], [data-jt]').forEach((el) => {
    if (el === act) return;
    const v = jRemote(el);
    if (v !== null && el.value !== v && !jTimers.has(el)) el.value = v;
  });
  renderLater = true; // nouveaux éléments (pistes, PNJ…) : redessinés quand je quitte le champ
}
let pointerDown = false;
document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
document.addEventListener('pointerup', () => { pointerDown = false; }, true);
document.addEventListener('pointercancel', () => { pointerDown = false; }, true);
function renderWhenIdle() {
  setTimeout(() => {
    if (!renderLater) return;
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if (typing || dlg.open || document.querySelector('.sketch.full')) return;
    if (pointerDown) { renderWhenIdle(); return; } // un clic est en cours : ne pas remplacer le bouton sous le doigt
    renderLater = false; render();
  }, 300);
}

// ---------- Historique du journal ----------
const JOURNAL_CATS = { session: ['Sessions', '📖'], piste: ['Pistes', '🧭'], pnj: ['PNJ', '🎭'], lieu: ['Lieux', '📍'] };
function journalCat(e) {
  if (JOURNAL_CATS[e.cat]) return e.cat;
  const t = e.text || '';
  if (/^(Nouveau PNJ|PNJ |💀)/.test(t)) return 'pnj';
  if (/^(Nouveau lieu|Lieu |Carte de la campagne)/.test(t)) return 'lieu';
  if (/^Piste/.test(t)) return 'piste';
  if (/^(Session|Journal versé)/.test(t)) return 'session';
  return null;
}
function journalHistory(filter = 'all') {
  let f = filter; let limit = 100;
  const draw = () => {
    const all = group.state.log.map((e) => ({ e, cat: journalCat(e) })).filter((x) => x.cat);
    const present = new Set(all.map((x) => x.cat));
    const chips = [['all', 'Tout'], ...Object.entries(JOURNAL_CATS).filter(([k]) => present.has(k)).map(([k, [l, i]]) => [k, `${i} ${l}`])];
    const list = all.filter((x) => f === 'all' || x.cat === f);
    const rows = list.slice(0, limit).map(({ e, cat }) => `<div class="g-log hist-row ${e.pending ? 'pending' : ''}"><span class="small muted">${JOURNAL_CATS[cat][1]} ${fmtWhen(e.date)} · ${esc(e.who)}${e.pending ? ' · ⏳ en attente' : ''}</span><span>${esc(e.text)}</span></div>`).join('')
      || '<div class="empty">Aucune modification de ce type.</div>';
    openDialog({
      title: 'Journal : qui a modifié quoi',
      body: `<div class="filters">${chips.map(([k, l]) => `<button type="button" class="chip ${f === k ? 'on' : ''}" data-hf="${k}">${l}</button>`).join('')}</div>
        <p class="small muted">Du plus récent au plus ancien. Les notes secrètes n’y figurent jamais.</p>
        <div class="hist-list">${rows}</div>
        ${list.length > limit ? '<div class="add-row"><button type="button" class="btn ghost small" data-hmore>Afficher plus</button></div>' : ''}`,
      actions: [closeBtn],
      onOpen: (form) => {
        form.querySelectorAll('[data-hf]').forEach((b) => { b.onclick = () => { f = b.dataset.hf; limit = 100; dlg.close(); draw(); }; });
        form.querySelector('[data-hmore]')?.addEventListener('click', () => { limit += 200; dlg.close(); draw(); });
      },
    });
  };
  draw();
}

// ---------- PNJ : registre du journal (j.npcs), reliés aux sessions (session.npcIds) ----------
const NPC_ATT = { ami: ['Allié', 'good'], neutre: ['Neutre', ''], hostile: ['Hostile', 'bad'], inconnu: ['Inconnu', 'muted'] };
const npcOf = (j, id) => j.npcs.find((n) => n.id === id);
const npcName = (n) => `${n.dead ? '💀 ' : ''}${esc(n.name)}`;
const deathLine = (j, n) => { const x = n.deathSid ? j.journal.find((y) => y.id === n.deathSid) : null; return `💀 Mort${x ? ` (session ${x.n})` : ''}${n.deathNote ? ` : ${esc(n.deathNote)}` : ''}`; };
const npcSessions = (j, id) => j.journal.filter((s) => (s.npcIds || []).includes(id)).sort((a, b) => a.n - b.n || String(a.id).localeCompare(String(b.id)));
const npcPlaces = (j, id) => j.lieux.filter((l) => (l.npcIds || []).includes(id)).sort(byName);
const npcImg = (n) => (n.photo && media.get(n.photo)?.image) || n.portrait || '';
const npcFace = (n, cls = '') => (npcImg(n) ? `<span class="npc-face ${cls}" style="background-image:url('${npcImg(n)}')"></span>`
  : `<span class="npc-face ${cls} initial">${esc((n.name || '?').trim().charAt(0).toUpperCase())}</span>`);
const PLACE_KINDS = { ville: ['Ville', '🏰'], village: ['Village', '🏘️'], auberge: ['Auberge', '🍺'], donjon: ['Donjon, ruine', '🗝️'], nature: ['Nature', '🌲'], autre: ['Autre', '📍'] };
const kindIco = (l) => (PLACE_KINDS[l.kind] || PLACE_KINDS.autre)[1];
const placeOf = (j, id) => j.lieux.find((l) => l.id === id);
const placeSessions = (j, id) => j.journal.filter((s) => (s.placeIds || []).includes(id)).sort((a, b) => a.n - b.n || String(a.id).localeCompare(String(b.id)));
const placeImg = (l) => (l.photo && media.get(l.photo)?.image) || '';
const placeChip = (l) => `<button class="chip" data-act="placeOpen" data-id="${l.id}">${kindIco(l)} ${esc(l.name)}</button>`;
const secretOf = (kind, id) => (jShared() ? ensureJournal(C()).secret[kind][id] || '' : '');
const sessionChips = (list) => list.map((s) => `<button class="chip" data-act="jGoSession" data-id="${s.id}" title="${esc(s.title || '')}">S${s.n}</button>`).join('');

function npcCards(j) {
  if (!j.npcs.length) return '<div class="empty">Aucun PNJ pour l’instant. Crée-les ici ou depuis une session (« PNJ rencontrés »).</div>';
  return `<div class="npc-grid">${[...j.npcs].sort((a, b) => !!a.dead - !!b.dead || byName(a, b)).map((n) => {
    const [att, cls] = NPC_ATT[n.attitude] || NPC_ATT.inconnu;
    const seen = npcSessions(j, n.id); const at = npcPlaces(j, n.id); const sec = secretOf('n', n.id);
    return `<article class="npc-card ${n.dead ? 'dead' : ''}" data-search="${esc(R.norm([n.name, n.role, n.place, n.notes, n.dead ? 'mort' : '', n.deathNote, ...at.map((l) => l.name)].join(' ')))}">
      <button class="npc-main" data-act="npcOpen" data-id="${n.id}">
        ${npcFace(n)}
        <span class="npc-txt"><b>${npcName(n)}</b><small>${esc(n.role || '')}</small></span>
        ${n.dead ? '<span class="tag npc-att dead">Mort</span>' : `<span class="tag npc-att ${cls}">${att}</span>`}
      </button>
      ${n.dead ? `<p class="small npc-death">${deathLine(j, n)}</p>` : ''}
      ${at.length ? `<div class="npc-seen"><small class="muted">Se trouve à :</small>${at.map(placeChip).join('')}</div>` : ''}
      ${n.place ? `<p class="small npc-place">📍 ${esc(n.place)}</p>` : ''}
      ${n.notes ? `<p class="small npc-notes">${esc(n.notes)}</p>` : ''}
      ${sec ? `<p class="small npc-notes npc-secret">🔒 ${esc(sec)}</p>` : ''}
      ${jEd(n, 'fiche')}
      ${seen.length ? `<div class="npc-seen"><small class="muted">Rencontré :</small>${sessionChips(seen)}</div>` : ''}
    </article>`;
  }).join('')}</div>`;
}

// Bloc image d'une fiche (PNJ ou lieu) : vignette, appareil photo, fichier, zoom
const photoBlock = (img, cls = '') => `<div class="npc-photo-col">
    <button type="button" class="npc-photo ${cls}" data-npc-photo title="${img ? 'Voir en grand' : 'Ajouter une image'}">${img ? `<img src="${img}" alt="">` : `<span>${icon('plus')}<small>Image</small></span>`}</button>
    <div class="npc-photo-btns">
      ${canCamera() ? `<button type="button" class="btn small ghost" data-npc-pick="cam" title="Prendre une photo">${icon('camera')}</button>` : ''}
      <button type="button" class="btn small ghost" data-npc-pick="file" title="Choisir une image">${icon('plus')}</button>
    </div>
  </div>`;
function mountPhoto(f, img, size) {
  const pick = (camera) => chooseImage(camera, async (file) => {
    try {
      f.dataset.photo = await media.readImage(file, ...size);
      f.querySelector('[data-npc-photo]').innerHTML = `<img src="${f.dataset.photo}" alt="">`;
    } catch (e) { toast(e.message || 'Image illisible'); }
  });
  f.querySelectorAll('[data-npc-pick]').forEach((b) => { b.onclick = () => pick(b.dataset.npcPick === 'cam'); });
  const zoom = f.querySelector('.npc-zoom');
  f.querySelector('[data-npc-photo]').onclick = () => {
    const src = f.dataset.photo || img;
    if (!src) { pick(canCamera()); return; }
    zoom.querySelector('img').src = src; zoom.hidden = false;
  };
  zoom.onclick = () => { zoom.hidden = true; };
}
// Image choisie : rangée à part (sur l'appareil, puis envoyée au groupe) ; la fiche ne garde que son identifiant
function savePhoto(f, cur, v) {
  if (f.noPhoto?.checked) {
    if (cur.photo) media.remove(cur.photo);
    v.photo = null; if ('portrait' in cur) v.portrait = '';
  } else if (f.dataset.photo) {
    const id = cur.photo || R.uid();
    media.put({ id, image: f.dataset.photo }).catch(() => toast('Image non enregistrée sur l’appareil (mémoire pleine ?)'));
    v.photo = id;
  }
}
const secretField = (kind, id) => (jShared() ? `<div class="field full j-secret"><label>🔒 Mes notes secrètes <small>visibles par toi seul, gardées dans ta fiche</small></label><textarea name="secret" rows="2">${esc(id ? secretOf(kind, id) : '')}</textarea></div>` : '');
function saveSecret(f, kind, id) {
  if (!f.secret) return;
  const c = ensureJournal(C()); const t = f.secret.value.trim();
  if (t) c.secret[kind][id] = t; else delete c.secret[kind][id];
  c.updatedAt = Date.now(); store.save();
}

// Fiche d'un PNJ (création si npc est null ; linkTo : session à laquelle le relier)
function npcDialog(npc, linkTo = null) {
  const j = J(); const isNew = !npc;
  const cur = npc ? { ...npc } : { name: '', role: '', place: '', attitude: 'inconnu', notes: '' };
  const img = npc ? npcImg(npc) : '';
  const seen = npc ? npcSessions(j, npc.id) : [];
  const sessions = [...j.journal].sort((a, b) => b.n - a.n || String(a.id).localeCompare(String(b.id)));
  openDialog({
    title: isNew ? 'Nouveau PNJ' : cur.name,
    cls: 'npc-dlg',
    body: `<div class="npc-dlg-top">${photoBlock(img)}
        <div class="fields">
          ${F.text('name', 'Nom', cur.name, 'full', 'placeholder="Ex. Maître Ulwar"')}
          ${F.text('role', 'Rôle, métier', cur.role, 'full', 'placeholder="Ex. Charpentier, bourgmestre…"')}
        </div>
      </div>
      <div class="fields">
        ${F.select('attitude', 'Attitude envers le groupe', cur.attitude, Object.entries(NPC_ATT).map(([k, [l]]) => [k, l]))}
        ${F.text('place', j.lieux.length ? 'Où le trouver (précision)' : 'Où le trouver', cur.place, '', 'placeholder="Ex. Atelier près du port"')}
        ${F.area('notes', jShared() ? 'Notes (partagées avec le groupe)' : 'Notes', cur.notes)}
        ${secretField('n', npc?.id)}
      </div>
      ${j.lieux.length ? `<p class="small"><b>Se trouve à</b> <span class="muted">(lieux du journal)</span></p><div class="place-npcs">${[...j.lieux].sort(byName).map((l) => `<label class="check"><input type="checkbox" name="pl_${l.id}" ${npc && (l.npcIds || []).includes(npc.id) ? 'checked' : ''}><span>${kindIco(l)} ${esc(l.name)}</span></label>`).join('')}</div>` : ''}
      ${seen.length ? `<p class="small muted">Rencontré : ${seen.map((s) => `Session ${s.n}${s.title ? ` (${esc(s.title)})` : ''}`).join(', ')}</p>` : ''}
      ${npc ? `<label class="check"><input type="checkbox" name="dead" ${cur.dead ? 'checked' : ''}><span>💀 <b>Mort</b>${jShared() ? ' (annoncé dans l’historique du groupe)' : ''}</span></label>
      <div class="fields death-fields" ${cur.dead ? '' : 'hidden'}>
        ${F.text('deathNote', 'Comment, par qui (facultatif)', cur.deathNote || '', '', 'placeholder="Ex. Tué par un mutant au gué"')}
        ${F.select('deathSid', 'Pendant la session', cur.dead ? cur.deathSid || '' : (ui.jSession || sessions[0]?.id || ''), [['', '—'], ...sessions.map((x) => [x.id, `Session ${x.n}${x.title ? ` — ${x.title}` : ''}`])])}
      </div>` : ''}
      ${img ? '<label class="check"><input type="checkbox" name="noPhoto"><span>Retirer l’image</span></label>' : ''}
      <div class="npc-zoom" hidden><img alt=""><small>Touche pour fermer</small></div>`,
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        setTimeout(() => confirmDialog('Supprimer le PNJ', `Supprimer la fiche de ${esc(npc.name)} ? Il sera retiré des sessions où il apparaît.`, 'Supprimer', () => {
          if (npc.photo) media.remove(npc.photo);
          jApply({ t: 'j:npcDel', nid: npc.id });
        }));
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const name = f.name.value.trim();
        if (!name) { toast('Donne un nom au PNJ'); return false; }
        const v = { name, role: f.role.value.trim(), place: f.place.value.trim(), attitude: f.attitude.value, notes: f.notes.value.trim() };
        savePhoto(f, cur, v);
        const nid = npc?.id || R.uid();
        saveSecret(f, 'n', nid);
        if (isNew) jApply({ t: 'j:npcAdd', npc: { id: nid, ...v }, sid: linkTo });
        else { const p = changedFields(cur, v); if (Object.keys(p.v).length) jApply({ t: 'j:npcSet', nid, ...p }); }
        // Mort : une opération à part, pour l'annoncer dans l'historique
        if (npc && f.dead) {
          const d = { dead: f.dead.checked, note: f.dead.checked ? f.deathNote.value.trim() : '', sid: f.dead.checked ? f.deathSid.value : '' };
          if (d.dead !== !!cur.dead || (d.dead && (d.note !== (cur.deathNote || '') || d.sid !== (cur.deathSid || '')))) {
            jApply({ t: 'j:npcDeath', nid, ...d });
            if (d.dead !== !!cur.dead) toast(d.dead ? `💀 ${name} est mort` : `${name} revient à la vie`);
          }
        }
        // Lieux cochés : une opération par changement (même nom déjà connu : le PNJ existant a été repris)
        const jj = J(); const real = npcOf(jj, nid) || jj.npcs.find((x) => R.norm(x.name) === R.norm(name));
        if (real) for (const l of jj.lieux) {
          const box = f[`pl_${l.id}`]; if (!box) continue;
          if (box.checked !== (l.npcIds || []).includes(real.id)) jApply({ t: 'j:npcPlace', nid: real.id, pid: l.id, on: box.checked });
        }
      } },
    ],
    onOpen: (f) => {
      mountPhoto(f, img, [720, 900, 140000]);
      if (f.dead) f.dead.onchange = () => { f.querySelector('.death-fields').hidden = !f.dead.checked; };
      if (isNew) f.name.focus();
    },
  });
}

// ---------- Lieux importants : registre du journal (j.lieux), reliés aux sessions et aux PNJ ----------
function placeCards(j) {
  if (!j.lieux.length) return '<div class="empty">Aucun lieu pour l’instant. Crée-les ici ou depuis une session (« Lieux visités »).</div>';
  return `<div class="npc-grid">${[...j.lieux].sort(byName).map((l) => {
    const [kind] = PLACE_KINDS[l.kind] || PLACE_KINDS.autre;
    const seen = placeSessions(j, l.id); const img = placeImg(l); const sec = secretOf('l', l.id);
    const npcs = (l.npcIds || []).map((id) => npcOf(j, id)).filter(Boolean);
    return `<article class="npc-card place-card ${l.done ? 'done' : ''}" data-search="${esc(R.norm([l.name, kind, l.where, l.notes, ...npcs.map((n) => n.name)].join(' ')))}">${l.done ? '<span class="done-badge">✓ Terminé</span>' : ''}
      <button class="place-main" data-act="placeOpen" data-id="${l.id}">
        ${img ? `<span class="place-img" style="background-image:url('${img}')"></span>` : ''}
        <span class="npc-txt"><b>${kindIco(l)} ${esc(l.name)}</b><small>${esc(kind)}${l.where ? ` · ${esc(l.where)}` : ''}</small></span>
      </button>
      ${l.notes ? `<p class="small npc-notes">${esc(l.notes)}</p>` : ''}
      ${sec ? `<p class="small npc-notes npc-secret">🔒 ${esc(sec)}</p>` : ''}
      ${jEd(l, 'fiche')}
      ${j.map ? `<div class="npc-seen">${l.pin ? `<button class="chip" data-act="mapFocus" data-id="${l.id}">🗺️ Voir sur la carte</button><button class="chip" data-act="mapPlaceFor" data-id="${l.id}">📍 Déplacer</button>` : `<button class="chip" data-act="mapPlaceFor" data-id="${l.id}">📍 Placer sur la carte</button>`}</div>` : ''}
      ${npcs.length ? `<div class="npc-seen"><small class="muted">PNJ sur place :</small>${npcs.map((n) => `<button class="chip" data-act="npcOpen" data-id="${n.id}">${npcName(n)}</button>`).join('')}</div>` : ''}
      ${seen.length ? `<div class="npc-seen"><small class="muted">Visité :</small>${sessionChips(seen)}</div>` : ''}
    </article>`;
  }).join('')}</div>`;
}
// Placer un lieu précis : on ouvre la carte, le prochain toucher pose son épingle
function startPlacing(id) {
  const l = J().lieux.find((x) => x.id === id); if (!l) return;
  if (dlg.open) dlg.close();
  ui.jView = 'carte'; ui.mapPlace = id; render(); window.scrollTo(0, 0);
  toast(l.pin ? `Touche la carte au nouvel endroit de ${l.name}` : `Touche la carte à l’endroit de ${l.name}`);
}
function placeDialog(lieu, linkTo = null) {
  const j = J(); const isNew = !lieu;
  const cur = lieu ? { ...lieu } : { name: '', kind: 'village', where: '', notes: '', npcIds: [] };
  const img = lieu ? placeImg(lieu) : '';
  const seen = lieu ? placeSessions(j, lieu.id) : [];
  openDialog({
    title: isNew ? 'Nouveau lieu' : cur.name,
    cls: 'npc-dlg',
    body: `<div class="npc-dlg-top">${photoBlock(img, 'place-photo')}
        <div class="fields">
          ${F.text('name', 'Nom', cur.name, 'full', 'placeholder="Ex. Ubersreik"')}
          ${F.select('kind', 'Type', cur.kind, Object.entries(PLACE_KINDS).map(([k, [l, i]]) => [k, `${i} ${l}`]), 'full')}
        </div>
      </div>
      <div class="fields">
        ${F.text('where', 'Où, comment y aller', cur.where, 'full', 'placeholder="Ex. Deux jours au nord, après le pont"')}
        ${F.area('notes', jShared() ? 'Notes (partagées avec le groupe)' : 'Notes', cur.notes)}
        ${secretField('l', lieu?.id)}
      </div>
      ${j.npcs.length ? `<p class="small"><b>PNJ sur place</b></p><div class="place-npcs">${[...j.npcs].sort(byName).map((n) => `<label class="check"><input type="checkbox" name="npc_${n.id}" ${(cur.npcIds || []).includes(n.id) ? 'checked' : ''}><span>${npcName(n)}</span></label>`).join('')}</div>` : ''}
      <label class="check"><input type="checkbox" name="done" ${lieu?.done ? 'checked' : ''}><span>✓ Lieu terminé : plus rien à y faire (grisé sur la carte)</span></label>
      ${lieu?.pin ? `<p><button type="button" class="btn small ghost" data-place-pin="${lieu.id}">📍 Déplacer l’épingle sur la carte</button></p><label class="check"><input type="checkbox" name="noPin"><span>Retirer l’épingle de la carte</span></label>` : lieu && j.map ? `<p><button type="button" class="btn small ghost" data-place-pin="${lieu.id}">📍 Placer sur la carte</button></p>` : ''}
      ${seen.length ? `<p class="small muted">Visité : ${seen.map((s) => `Session ${s.n}${s.title ? ` (${esc(s.title)})` : ''}`).join(', ')}</p>` : ''}
      ${img ? '<label class="check"><input type="checkbox" name="noPhoto"><span>Retirer l’image</span></label>' : ''}
      <div class="npc-zoom" hidden><img alt=""><small>Touche pour fermer</small></div>`,
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        setTimeout(() => confirmDialog('Supprimer le lieu', `Supprimer la fiche de ${esc(lieu.name)} ? Il sera retiré des sessions où il apparaît.`, 'Supprimer', () => {
          if (lieu.photo) media.remove(lieu.photo);
          jApply({ t: 'j:placeDel', pid: lieu.id });
        }));
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const name = f.name.value.trim();
        if (!name) { toast('Donne un nom au lieu'); return false; }
        const v = { name, kind: f.kind.value, where: f.where.value.trim(), notes: f.notes.value.trim(), npcIds: j.npcs.filter((n) => f[`npc_${n.id}`]?.checked).map((n) => n.id), done: !!f.done?.checked };
        savePhoto(f, cur, v);
        const pid = lieu?.id || R.uid();
        if (lieu?.pin && f.noPin?.checked) jApply({ t: 'j:pin', pid, pin: null });
        saveSecret(f, 'l', pid);
        if (isNew) jApply({ t: 'j:placeAdd', place: { id: pid, ...v }, sid: linkTo });
        else { const p = changedFields(cur, v); if (Object.keys(p.v).length) jApply({ t: 'j:placeSet', pid, ...p }); }
      } },
    ],
    onOpen: (f) => {
      f.querySelector('[data-place-pin]')?.addEventListener('click', (e) => startPlacing(e.currentTarget.dataset.placePin));
      mountPhoto(f, img, [1000, 1000, 180000]); // un plan doit rester lisible
      if (isNew) f.name.focus();
    },
  });
}

// ---------- Bandeau : partage et état hors ligne ----------
let offlineInfo = null; // { have, total } images du journal déjà sur l'appareil
function refreshOfflineInfo(j) {
  if (!jShared()) return;
  media.available(jMediaIds(j), j.map?.img).then((r) => {
    const changed = !offlineInfo || r.have !== offlineInfo.have || r.total !== offlineInfo.total;
    offlineInfo = r;
    const el = document.querySelector('.j-offline'); if (el && changed) el.outerHTML = offlineHtml();
  }).catch(() => {});
}
function offlineHtml() {
  const waiting = group.pending; const out = media.pending();
  const r = offlineInfo;
  const all = !r || r.have >= r.total;
  return `<div class="small j-offline">
    ${waiting || out ? `<p class="j-wait">⏳ <b>${[waiting ? `${waiting} modification${waiting > 1 ? 's' : ''}` : '', out ? `${out} image${out > 1 ? 's' : ''} ou trait${out > 1 ? 's' : ''} de croquis` : ''].filter(Boolean).join(' et ')}</b> en attente d’envoi : enregistré${waiting + out > 1 ? 's' : ''} sur ton appareil, ${group.online ? 'envoi en cours' : `${waiting + out > 1 ? 'partiront' : 'partira'} ${!navigator.onLine ? 'tout seuls au retour du réseau' : 'dès que tu seras connecté (nuage)'}`}.</p>` : ''}
    ${r ? `<p>${all ? '✓' : '⚠️'} Hors ligne : ${all ? `tout le journal est sur cet appareil${r.total ? ` (${r.total} image${r.total > 1 ? 's' : ''} et croquis)` : ''}` : `${r.have} image${r.have > 1 ? 's' : ''} sur ${r.total} sur cet appareil`}.
      ${!all && navigator.onLine ? '<button class="btn small ghost" data-act="jCopyAll">Tout copier sur l’appareil</button>' : ''}</p>` : ''}
    ${media.error() ? `<p class="bad">${esc(media.error())}</p>` : ''}
  </div>`;
}
function shareInfo(c, j) {
  if (!jShared()) return '<p class="small muted j-shared">Journal personnel, gardé dans la fiche. Rejoins un groupe (onglet Groupe) pour le partager.</p>';
  const mine = ensureJournal(c);
  const n = { s: mine.journal.filter((s) => !j.journal.some((x) => x.id === s.id)).length, f: mine.npcs.filter((x) => !j.npcs.some((y) => y.id === x.id)).length + mine.lieux.filter((x) => !j.lieux.some((y) => y.id === x.id)).length };
  return `<p class="small j-shared">${icon('users')} Journal partagé avec le groupe « ${esc(group.current.name || '')} » : tout le monde le voit et le complète, même sans réseau.</p>
    ${offlineHtml()}
    ${(n.s || n.f) && !(c.jImportHide || []).includes(group.current.id) ? `<p class="small j-import">${icon('upload')}<a href="#" data-act="jImport">Verser mon journal perso</a> <span class="muted">(${n.s} session${n.s > 1 ? 's' : ''}, ${n.f} fiche${n.f > 1 ? 's' : ''})</span><button class="j-import-x" data-act="jImportHide">✕ Ne plus proposer</button></p>` : ''}`;
}

let sketchCtl = null;   // zone de dessin affichée
let sketchWatch = null; // suivi en direct du croquis (groupe)
function stopSketchWatch() { sketchWatch?.(); sketchWatch = null; }

function viewJournal(c) {
  const j = J(); const list = j.journal;
  const info = shareInfo(c, j);
  if (!list.length && !['carte', 'npcs', 'lieux'].includes(ui.jView)) {
    return `<section class="card journal-empty">
      <h2>Journal de campagne</h2>
      ${info}
      <p>Une page par séance : ce qui s’est passé, les PNJ, les lieux, le butin, les pistes à suivre, et une page de croquis pour dessiner au stylet (plans, cartes, notes griffonnées).</p>
      <div class="add-row center-row"><button class="btn gold" data-act="jNew">${icon('plus')} Première session</button><button class="btn ghost" data-act="jView" data-v="npcs">PNJ</button><button class="btn ghost" data-act="jView" data-v="lieux">Lieux</button><button class="btn ghost" data-act="jView" data-v="carte">🗺️ Carte</button></div>
      <p class="small muted">Sur iPad avec l’Apple Pencil, tu peux écrire à la main directement dans les champs : l’iPad transforme l’écriture en texte.</p>
    </section>`;
  }
  const cur = list.find((s) => s.id === (ui.jSession ?? localStorage.getItem('whfrp4.jSession'))) || list[0];
  if (cur) { ui.jSession = cur.id; localStorage.setItem('whfrp4.jSession', cur.id); }
  const open = list.flatMap((s) => (s.todos || []).map((t) => ({ s, t }))).filter((x) => !x.t.done);
  const jTabs = `<div class="filters j-tabs"><button class="chip ${!['npcs', 'lieux', 'carte'].includes(ui.jView) ? 'on' : ''}" data-act="jView" data-v="sessions">Sessions (${list.length})</button><button class="chip ${ui.jView === 'npcs' ? 'on' : ''}" data-act="jView" data-v="npcs">PNJ (${j.npcs.length})</button><button class="chip ${ui.jView === 'lieux' ? 'on' : ''}" data-act="jView" data-v="lieux">Lieux (${j.lieux.length})</button><button class="chip ${ui.jView === 'carte' ? 'on' : ''}" data-act="jView" data-v="carte">🗺️ Carte</button></div>${jShared() ? `<button class="btn ghost small hist-mini" data-act="jHistory">${icon('history')} Qui a modifié quoi</button>` : ''}`;
  const side = (extra) => `<section class="card j-list"><h2>Journal</h2>${info}${jTabs}${extra}</section>`;
  if (ui.jView === 'carte') {
    const placed = j.lieux.filter((l) => l.pin).sort(byName);
    const free = j.lieux.filter((l) => !l.pin).sort(byName);
    return `<div class="grid journal">
      ${side(`${j.map ? `<button class="btn block ${ui.mapPlace ? 'gold' : ''}" data-act="mapPlace">📍 ${typeof ui.mapPlace === 'string' ? `Touche la carte pour ${esc(j.lieux.find((l) => l.id === ui.mapPlace)?.name || 'ce lieu')}… (annuler)` : ui.mapPlace ? 'Touche la carte… (annuler)' : 'Placer un lieu'}</button>` : ''}
        <div class="add-row"><button class="btn ghost small" data-act="mapUpload">${icon('upload')} ${j.map ? 'Changer l’image de la carte' : 'Choisir l’image de la carte'}</button></div>
        <p class="small muted">${jShared() ? 'La carte est partagée avec le groupe : chacun peut y placer les lieux du journal.' : 'Carte du journal personnel : l’image reste sur cet appareil.'} Touche une épingle pour ouvrir la fiche du lieu. Glisse pour te déplacer, pince ou molette pour zoomer.</p>
        ${j.map && free.length ? `<p class="small"><b>Pas encore sur la carte</b> <span class="muted">(touche un lieu, puis la carte)</span></p><div class="map-list">${free.map((l) => `<button class="chip ${ui.mapPlace === l.id ? 'on' : ''}" data-act="mapPlaceFor" data-id="${l.id}">📍 ${esc(l.name)}</button>`).join('')}</div>${placed.length ? '<p class="small"><b>Sur la carte</b></p>' : ''}` : ''}
        ${placed.length ? `<div class="map-list">${placed.map((l) => `<button class="chip ${l.done ? 'done' : ''}" data-act="mapFocus" data-id="${l.id}">${kindIco(l)} ${esc(l.name)}${l.done ? ' ✓' : ''}</button>`).join('')}</div>` : ''}`)}
      <section class="card j-map-card">${mapHtml(j)}</section>
    </div>`;
  }
  if (ui.jView === 'lieux' || ui.jView === 'npcs') {
    const npcs = ui.jView === 'npcs';
    return `<div class="grid journal">
      ${side(`<button class="btn block" data-act="${npcs ? 'npcNew' : 'placeNew'}">${icon('plus')} ${npcs ? 'Nouveau PNJ' : 'Nouveau lieu'}</button>
        <input class="lib-search" id="jSearch" type="search" placeholder="Rechercher ${npcs ? 'un PNJ' : 'un lieu'}…" value="${esc(ui.jSearch || '')}">
        <p class="small muted">${npcs ? 'Chaque PNJ a sa fiche : rôle, attitude, où le trouver, notes, et les sessions où vous l’avez croisé.' : 'Chaque lieu a sa fiche : type, où il se trouve, notes, image (plan, illustration), les PNJ qu’on y trouve et les sessions où vous y êtes passés.'}</p>`)}
      <section class="card j-main-npcs"><h2>${npcs ? 'Personnages non joueurs' : 'Lieux importants'}</h2>${npcs ? npcCards(j) : placeCards(j)}<p class="empty j-none" hidden>Rien ne correspond.</p></section>
    </div>`;
  }
  const sid = cur.id;
  const sessions = list.map((s) => `<button class="j-item ${s === cur ? 'on' : ''}" data-act="jOpen" data-id="${s.id}" data-search="${esc(R.norm([s.title, s.summary, s.npcs, s.places, s.loot, secretOf('s', s.id), ...(s.todos || []).map((t) => t.t), ...(s.npcIds || []).map((id) => npcOf(j, id)?.name), ...(s.placeIds || []).map((id) => placeOf(j, id)?.name)].join(' ')))}">
      <b>Session ${s.n}</b><span>${esc(s.title || 'Sans titre')}</span><small>${fmtDay(s.date)}${s.sketch ? ' · ✎' : ''}</small>
    </button>`).join('');
  return `<div class="grid journal">
    ${side(`<button class="btn block" data-act="jNew">${icon('plus')} Nouvelle session</button>
      <input class="lib-search" id="jSearch" type="search" placeholder="Rechercher dans le journal…" value="${esc(ui.jSearch || '')}">
      <div class="j-items">${sessions}</div>
      <p class="empty j-none" hidden>Rien ne correspond.</p>`)}
    <div class="j-main">
      ${open.length ? `<section class="card j-open">
        <h2>Pistes en cours</h2>
        ${open.map(({ s, t }) => `<label class="j-todo"><input type="checkbox" data-act="jTodo" data-sid="${s.id}" data-tid="${t.id}"><span>${esc(t.t)}</span><small>S${s.n}</small></label>`).join('')}
      </section>` : ''}
      <section class="card j-page">
        <div class="j-head">
          <span class="j-num">Session ${cur.n}</span>
          ${jField(sid, 'title', cur.title, 'class="j-title" placeholder="Titre de la séance"')}
          ${jField(sid, 'date', cur.date, 'class="j-date" type="date"')}
          <button class="icon-btn small" data-act="jDelete" aria-label="Supprimer cette session">${icon('trash')}</button>
        </div>
        <div class="j-fields">
          ${jEd(cur, 'title') ? `<div class="j-ed-row">${jEd(cur, 'title')}</div>` : ''}
          <div class="field full"><label>Résumé ${jEd(cur, 'summary')}</label>${jField(sid, 'summary', cur.summary, 'rows="6" placeholder="Ce qui s’est passé…"', true)}</div>
          <div class="field j-npcs"><label>PNJ rencontrés</label>
            <div class="npc-chips">${(cur.npcIds || []).map((id) => npcOf(j, id)).filter(Boolean).map((n) => `<span class="npc-chip att-${n.attitude || 'inconnu'}">
                <button data-act="npcOpen" data-id="${n.id}">${npcFace(n, 'mini')}${npcName(n)}</button><button class="x" data-act="jNpcUnlink" data-id="${n.id}" aria-label="Retirer de la session">×</button></span>`).join('')}</div>
            <form class="quick-add" data-form="jNpc"><input name="n" list="npcNames" autocomplete="off" placeholder="Nom du PNJ (déjà croisé ou nouveau)"><button class="btn small" type="submit">${icon('plus')}</button></form>
            <datalist id="npcNames">${j.npcs.filter((n) => !(cur.npcIds || []).includes(n.id)).sort(byName).map((n) => `<option value="${esc(n.name)}">`).join('')}</datalist>
            ${cur.npcs ? `<label class="small muted">Notes</label>${jField(sid, 'npcs', cur.npcs, 'rows="2"', true)}` : ''}
          </div>
          <div class="field j-npcs"><label>Lieux visités</label>
            <div class="npc-chips">${(cur.placeIds || []).map((id) => placeOf(j, id)).filter(Boolean).map((l) => `<span class="npc-chip">
                <button data-act="placeOpen" data-id="${l.id}">${kindIco(l)} ${esc(l.name)}</button><button class="x" data-act="jPlaceUnlink" data-id="${l.id}" aria-label="Retirer de la session">×</button></span>`).join('')}</div>
            <form class="quick-add" data-form="jPlace"><input name="n" list="placeNames" autocomplete="off" placeholder="Nom du lieu (déjà connu ou nouveau)"><button class="btn small" type="submit">${icon('plus')}</button></form>
            <datalist id="placeNames">${j.lieux.filter((l) => !(cur.placeIds || []).includes(l.id)).sort(byName).map((l) => `<option value="${esc(l.name)}">`).join('')}</datalist>
            ${cur.places ? `<label class="small muted">Notes</label>${jField(sid, 'places', cur.places, 'rows="2"', true)}` : ''}
          </div>
          <div class="field full"><label>Butin et récompenses ${jEd(cur, 'loot')}</label>${jField(sid, 'loot', cur.loot, 'rows="3" placeholder="Pièces, objets trouvés, promesses…"', true)}</div>
          ${jShared() ? `<div class="field full j-secret"><label>🔒 Mes notes secrètes <small>visibles par toi seul, gardées dans ta fiche</small></label>${bind(`secret.s.${sid}`, ensureJournal(c).secret.s[sid] || '', 'area', 'rows="3" placeholder="Ce que tu gardes pour toi : soupçons, plans, secrets de ton personnage…"')}</div>` : ''}
        </div>
        <h3>Pistes et choses à faire</h3>
        ${(cur.todos || []).map((t) => `<div class="j-todo-row ${t.done ? 'done' : ''}">
            <input type="checkbox" data-act="jTodo" data-sid="${sid}" data-tid="${t.id}" ${t.done ? 'checked' : ''}>
            <input data-jt="${sid}|${t.id}" value="${esc(t.t)}">
            <button class="icon-btn small" data-act="jTodoDel" data-tid="${t.id}" aria-label="Supprimer">${icon('trash')}</button>
          </div>`).join('')}
        <form class="quick-add" data-form="jTodo"><input name="t" placeholder="Ajouter une piste (ex. Retourner voir Maître Ulwar)"><button class="btn small" type="submit">${icon('plus')}</button></form>
        <h3>Croquis</h3>
        ${cur.sketch ? `<div class="sketch" data-sketch="${cur.sketch}">
            <div class="sk-tools">
              ${SK.COLORS.map((col, ci) => `<button class="sk-btn sk-col" data-act="skColor" data-c="${ci}" title="${col.name}"><i style="background:${col.css}"></i></button>`).join('')}
              <button class="sk-btn" data-act="skErase" title="Gomme">${icon('eraser')}</button>
              <span class="spacer"></span>
              <button class="sk-btn" data-act="skUndo" title="Annuler mon dernier trait">${icon('undo')}</button>
              <button class="sk-btn" data-act="skClear" title="Tout effacer">${icon('trash')}</button>
              <button class="btn small sk-full-btn" data-act="skFull">${icon('expand')}<span class="lbl-open">Plein écran</span><span class="lbl-close">Fermer</span></button>
            </div>
            <canvas class="sk-canvas"></canvas>
            <p class="sk-loading small muted" hidden>Chargement du croquis…</p>
          </div>
          <p class="small muted hint">Stylet, doigt ou souris. Avec un stylet, la paume posée sur l’écran ne dessine pas ; la pression épaissit le trait.${jShared() ? ' Les traits des autres joueurs apparaissent en direct quand il y a du réseau ; sans réseau, les tiens partent dès son retour.' : ''}</p>`
          : `<button class="btn ghost" data-act="jSketch">${icon('edit')} Ajouter une page de croquis</button>`}
      </section>
    </div>
  </div>`;
}

// ---------- Carte de campagne ----------
function mapHtml(j) {
  if (!j.map) return `<div class="empty map-empty"><p>Pas encore de carte.</p><p class="small muted">Choisis une image (JPEG ou PNG) : la carte de votre campagne, celle du livre ou un plan dessiné. Vous y placerez ensuite les lieux du journal.</p><button class="btn" data-act="mapUpload">${icon('upload')} Choisir l’image</button></div>`;
  const pins = j.lieux.filter((l) => l.pin).map((l) => `<button class="map-pin ${ui.mapFocusId === l.id ? 'focus' : ''} ${l.done ? 'done' : ''}" style="left:${l.pin.x * 100}%;top:${l.pin.y * 100}%" data-pin="${l.id}" title="${esc(l.name)}${l.done ? ' (terminé)' : ''}"><span>${kindIco(l)}</span><small>${esc(l.name)}</small></button>`).join('');
  return `<div class="jmap ${ui.mapFull ? 'full' : ''} ${ui.mapPlace ? 'placing' : ''}">
    <div class="jmap-tools"><button class="sk-btn" data-act="mapZoom" data-d="1" title="Zoomer">${icon('plus')}</button><button class="sk-btn" data-act="mapZoom" data-d="-1" title="Dézoomer">−</button><button class="sk-btn" data-act="mapZoom" data-d="0" title="Toute la carte">⤢</button>
      <span class="spacer"></span>${ui.mapFull ? `<button class="btn small ${ui.mapPlace ? 'gold' : 'ghost'}" data-act="mapPlace">📍</button>` : ''}<button class="btn small" data-act="mapFull">${icon('expand')} ${ui.mapFull ? 'Fermer' : 'Plein écran'}</button></div>
    <div class="jmap-view"><div class="jmap-inner"><img class="jmap-img" alt="Carte de la campagne" draggable="false"><div class="jmap-pins">${pins}</div></div>
      <p class="jmap-msg small muted">Chargement de la carte…</p></div>
  </div>`;
}
const mapView = { z: 1, x: 0, y: 0 };
let mapCtl = null;
function mountMap() {
  const wrap = document.querySelector('.jmap'); if (!wrap) return;
  const j = J(); const view = wrap.querySelector('.jmap-view'); const inner = wrap.querySelector('.jmap-inner'); const img = wrap.querySelector('.jmap-img');
  const msg = wrap.querySelector('.jmap-msg');
  const show = (data) => {
    if (!data) { msg.textContent = jShared() ? (navigator.onLine ? 'Image introuvable : connecte-toi, ou choisis-la à nouveau.' : 'Image pas encore copiée sur cet appareil : elle arrivera au retour du réseau.') : 'Image absente sur cet appareil : choisis-la à nouveau.'; return; }
    img.src = data; msg.hidden = true;
  };
  const now = media.cachedMap(j.map.img);
  if (now) show(now); else media.loadMap(j.map.img).then(show).catch(() => show(null));
  // Zoom et déplacement : la carte remplit la largeur ; z de 1 à 8
  const fit = () => { const vw = view.clientWidth; inner.style.width = `${vw}px`; inner.style.height = `${vw * j.map.h / j.map.w}px`; };
  const clampView = () => {
    const vw = view.clientWidth; const vh = view.clientHeight; const w = vw * mapView.z; const h = (vw * j.map.h / j.map.w) * mapView.z;
    mapView.x = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, mapView.x));
    mapView.y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, mapView.y));
  };
  const apply = () => { clampView(); inner.style.transform = `translate(${mapView.x}px, ${mapView.y}px) scale(${mapView.z})`; inner.style.setProperty('--inv', 1 / mapView.z); };
  const zoomAt = (k, cx, cy) => {
    const z = Math.min(8, Math.max(1, mapView.z * k)); const f = z / mapView.z;
    mapView.x = cx - (cx - mapView.x) * f; mapView.y = cy - (cy - mapView.y) * f; mapView.z = z; apply();
  };
  fit(); apply();
  mapCtl = { zoom: (d) => { const r = view.getBoundingClientRect(); if (!d) { mapView.z = 1; apply(); } else zoomAt(d > 0 ? 1.5 : 1 / 1.5, r.width / 2, r.height / 2); },
    focus: (l) => { if (!l?.pin) return; const vw = view.clientWidth; const vh = view.clientHeight; mapView.z = Math.max(mapView.z, 3); mapView.x = vw / 2 - l.pin.x * vw * mapView.z; mapView.y = vh / 2 - l.pin.y * (vw * j.map.h / j.map.w) * mapView.z; apply(); } };
  if (ui.mapFocusId) { const l = j.lieux.find((x) => x.id === ui.mapFocusId); setTimeout(() => mapCtl?.focus(l)); }
  view.onwheel = (e) => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); };
  const pts = new Map(); let start = null; let pinch = null;
  view.onpointerdown = (e) => {
    try { view.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) start = { x: e.clientX, y: e.clientY, vx: mapView.x, vy: mapView.y, target: e.target, moved: false };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: mapView.z }; if (start) start.moved = true; }
  };
  view.onpointermove = (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()]; const r = view.getBoundingClientRect();
      zoomAt((pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d) / mapView.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    } else if (start) {
      const dx = e.clientX - start.x; const dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) start.moved = true;
      if (start.moved) { mapView.x = start.vx + dx; mapView.y = start.vy + dy; apply(); }
    }
  };
  view.onpointerup = view.onpointercancel = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size || !start) return;
    const s = start; start = null;
    if (s.moved || e.type === 'pointercancel') return;
    // Toucher : une épingle ouvre son lieu ; en mode « Placer », la carte reçoit un lieu
    const pin = s.target.closest?.('[data-pin]');
    if (pin && !ui.mapPlace) { const l = J().lieux.find((x) => x.id === pin.dataset.pin); if (l) placeDialog(l); return; }
    if (ui.mapPlace) {
      const r = inner.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
        const id = ui.mapPlace;
        if (typeof id === 'string' && J().lieux.some((l) => l.id === id)) { jApply({ t: 'j:pin', pid: id, pin: { x, y } }); ui.mapPlace = false; render(); }
        else mapPlaceDialog(x, y);
      }
    }
  };
}
// Placer un lieu (existant ou nouveau) à l'endroit touché
function mapPlaceDialog(x, y) {
  const j = J();
  const free = j.lieux.filter((l) => !l.pin).sort(byName);
  const placed = j.lieux.filter((l) => l.pin).sort(byName);
  openDialog({
    title: 'Placer un lieu ici',
    body: `<div class="fields">
        ${F.select('pid', 'Lieu', free[0]?.id || '', [['', '— Nouveau lieu —'], ...free.map((l) => [l.id, l.name]), ...placed.map((l) => [l.id, `${l.name} (déplacer ici)`])], 'full')}
        ${F.text('name', 'Nom du nouveau lieu', '', 'full new-only', 'placeholder="Ex. Le Gué aux Corbeaux"')}
        ${F.select('kind', 'Type', 'village', Object.entries(PLACE_KINDS).map(([k, [l, i]]) => [k, `${i} ${l}`]), 'new-only')}
      </div>`,
    actions: [cancel, { label: '📍 Placer', primary: true, onClick: (f) => {
      const pin = { x, y };
      if (f.pid.value) jApply({ t: 'j:pin', pid: f.pid.value, pin });
      else {
        const name = f.name.value.trim(); if (!name) { toast('Donne un nom au lieu'); return false; }
        jApply({ t: 'j:placeAdd', place: { id: R.uid(), name, kind: f.kind.value, where: '', notes: '', npcIds: [], pin } });
      }
      ui.mapPlace = false; render();
    } }],
    onOpen: (f) => { const sync = () => f.querySelectorAll('.new-only').forEach((el) => { el.style.display = f.pid.value ? 'none' : ''; }); f.pid.onchange = sync; sync(); },
  });
}

// Après l'affichage de l'onglet : carte, zone de dessin (et son suivi en direct pour le groupe)
function afterJournal() {
  mapCtl = null; if (ui.jView === 'carte') mountMap();
  stopSketchWatch();
  refreshOfflineInfo(J());
  const wrap = document.querySelector('.sketch[data-sketch]');
  if (!wrap) { sketchCtl = null; return; }
  const id = wrap.dataset.sketch;
  const sk = media.get(id);
  if (!sk) { const p = wrap.querySelector('.sk-loading'); p.hidden = false; p.textContent = navigator.onLine || !jShared() ? 'Chargement du croquis…' : 'Croquis pas encore copié sur cet appareil : il arrivera au retour du réseau.'; sketchCtl = null; return; }
  sk.strokes ||= [];
  const prev = sketchCtl;
  sketchCtl = SK.mountSketch(wrap, sk, (ev) => media.strokes(sk, ev), { undoAny: !jShared() });
  if (prev) { sketchCtl.setColor(prev.color); sketchCtl.setErase(prev.erase); }
  syncSketchTools();
  if (jShared()) sketchWatch = media.watch(id, (m) => sketchCtl?.setStrokes(m.strokes));
  if (ui.skOpenFull) { ui.skOpenFull = false; A.skFull(); }
}
function syncSketchTools() {
  document.querySelectorAll('.sk-col').forEach((b) => b.classList.toggle('on', !sketchCtl.erase && +b.dataset.c === sketchCtl.color));
  document.querySelector('[data-act="skErase"]')?.classList.toggle('on', sketchCtl.erase);
}
function filterJournal() {
  const q = R.norm(ui.jSearch || ''); let shown = 0;
  document.querySelectorAll('.j-item, .npc-card').forEach((b) => { const ok = !q || b.dataset.search.includes(q); b.hidden = !ok; if (ok) shown++; });
  const none = document.querySelector('.j-none'); if (none) none.hidden = shown > 0;
}
window.addEventListener('resize', () => { if (sketchCtl && document.querySelector('.sketch')) sketchCtl.resize(); });
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || dlg.open) return;
  if (document.querySelector('.sketch.full')) A.skFull(); else if (ui.mapFull) A.mapFull();
});
// Une image ou un croquis vient d'arriver, ou la file d'envoi a changé : on redessine (sauf pendant la frappe)
function journalRefresh() {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (ui.tab === 'journal' && C() && !typing && !dlg.open && !document.querySelector('.sketch.full')) render();
  else renderLater = true;
}
media.config({ gid: () => group.current?.id || null, arrive: journalRefresh });
media.onQueue(() => { const el = document.querySelector('.j-offline'); if (el) el.outerHTML = offlineHtml(); });
// Copie complète sur l'appareil dès qu'on est en ligne dans un groupe (pour jouer ensuite sans réseau)
let lastCopy = 0;
async function copyJournal(force = false) {
  if (!jShared() || !navigator.onLine || !store.userEmail) return;
  if (!force && Date.now() - lastCopy < 5 * 60e3) return;
  lastCopy = Date.now();
  const j = group.state;
  const r = await media.copyAll(jMediaIds(j), j.map?.img);
  offlineInfo = null; refreshOfflineInfo(group.state);
  if (force) toast(r.missing ? `${r.done} copiée(s), ${r.missing} introuvable(s)` : 'Tout le journal est copié sur cet appareil');
  if (ui.tab === 'journal') journalRefresh();
}
window.addEventListener('online', () => { copyJournal(true).catch(() => {}); journalRefresh(); });
window.addEventListener('offline', journalRefresh);

const JOURNAL_ACTIONS = {
  jNew() {
    const id = R.uid();
    if (jApply({ t: 'j:new', session: { id, date: todayISO() } }, false)) { ui.jSession = id; ui.jSearch = ''; ui.jView = 'sessions'; render(); window.scrollTo(0, 0); }
  },
  jView(el) { ui.jView = el.dataset.v; ui.jSearch = ''; ui.mapPlace = false; render(); },
  jHistory() { journalHistory(); },
  jCopyAll() { toast('Copie du journal sur l’appareil…'); copyJournal(true).catch((e) => toast(e.message || 'Copie impossible')); },
  mapPlace() { ui.mapPlace = !ui.mapPlace; if (ui.mapPlace) toast('Touche la carte à l’endroit du lieu'); render(); },
  mapZoom(el) { mapCtl?.zoom(+el.dataset.d); },
  mapFull() { ui.mapFull = !ui.mapFull; document.body.classList.toggle('no-scroll', ui.mapFull); render(); },
  mapPlaceFor(el) { if (ui.mapPlace === el.dataset.id) { ui.mapPlace = false; render(); } else startPlacing(el.dataset.id); },
  mapFocus(el) { ui.mapFocusId = el.dataset.id; ui.jView = 'carte'; render(); setTimeout(() => { ui.mapFocusId = null; }, 3000); },
  mapUpload() {
    chooseImage(false, async (file) => {
      try {
        toast('Préparation de la carte…');
        const { data, w, h } = await media.readMapImage(file);
        const old = J().map?.img; const id = `carte_${R.uid()}`;
        await media.saveMap(id, data);
        jApply({ t: 'j:map', map: { img: id, w, h } });
        if (old) media.removeMap(old);
        Object.assign(mapView, { z: 1, x: 0, y: 0 });
        toast(jShared() ? (navigator.onLine ? 'Carte partagée avec le groupe' : 'Carte enregistrée : elle partira au groupe au retour du réseau') : 'Carte enregistrée sur cet appareil');
      } catch (e) { toast(e.message || 'Image refusée'); }
    });
  },
  jGoSession(el) { if (dlg.open) dlg.close(); ui.jView = 'sessions'; ui.jSession = el.dataset.id; ui.jSearch = ''; render(); document.querySelector('.j-page')?.scrollIntoView({ block: 'start' }); },
  npcNew() { npcDialog(null); },
  placeNew() { placeDialog(null); },
  placeOpen(el) { const l = placeOf(J(), el.dataset.id); if (l) placeDialog(l); },
  npcOpen(el) { const n = npcOf(J(), el.dataset.id); if (n) npcDialog(n); },
  jPlaceUnlink(el) { jApply({ t: 'j:placeUnlink', sid: ui.jSession, pid: el.dataset.id }); },
  jNpcUnlink(el) { jApply({ t: 'j:npcUnlink', sid: ui.jSession, nid: el.dataset.id }); },
  jOpen(el) { ui.jSession = el.dataset.id; render(); if (innerWidth < 720) document.querySelector('.j-page')?.scrollIntoView({ block: 'start' }); },
  jDelete() {
    const s = J().journal.find((x) => x.id === ui.jSession); if (!s) return;
    confirmDialog('Supprimer la session', `Supprimer la session ${s.n}${s.title ? ` « ${esc(s.title)} »` : ''}, ses notes et son croquis ?${jShared() ? ' Elle disparaîtra pour tout le groupe.' : ''} C’est définitif.`, 'Supprimer', () => {
      if (s.sketch) media.remove(s.sketch);
      ui.jSession = null;
      jApply({ t: 'j:del', sid: s.id });
    });
  },
  jTodo(el) { jApply({ t: 'j:todoSet', sid: el.dataset.sid, tid: el.dataset.tid, v: { done: el.checked } }); },
  jTodoDel(el) { jApply({ t: 'j:todoDel', sid: ui.jSession, tid: el.dataset.tid }); },
  jSketch() {
    const s = J().journal.find((x) => x.id === ui.jSession); if (!s) return;
    const id = R.uid();
    media.put({ id, strokes: [] }).catch(() => toast('Croquis non créé (mémoire de l’appareil pleine ?)'));
    ui.skOpenFull = true;
    jApply({ t: 'j:sketch', sid: s.id, mid: id });
  },
  // Ne plus proposer de verser le journal perso dans ce groupe
  jImportHide() {
    const c = C(); const id = group.current?.id; if (!id) return;
    c.jImportHide = [...new Set([...(c.jImportHide || []), id])];
    commit(); toast('Proposition masquée pour ce groupe.');
  },
  // Verser son journal personnel dans celui du groupe (images et croquis copiés aussi, même hors ligne)
  jImport(el, e) {
    e?.preventDefault?.();
    const c = ensureJournal(C());
    confirmDialog('Verser mon journal', `Copier tes ${c.journal.length} session(s), ${c.npcs.length} PNJ et ${c.lieux.length} lieu(x) dans le journal du groupe ? Les autres joueurs les verront. Ton journal personnel reste intact.`, 'Verser', async () => {
      const ids = [...c.journal.map((s) => s.sketch), ...c.npcs.map((n) => n.photo), ...c.lieux.map((l) => l.photo)].filter(Boolean);
      let failed = 0;
      for (const id of ids) {
        // Les images du journal perso sont sur l'appareil : elles rejoignent la file d'envoi du groupe
        const m = await media.load(id).catch(() => null);
        if (m) { try { await media.put({ id, ...(m.image ? { image: m.image } : { strokes: m.strokes || [] }) }); } catch { failed++; } } else failed++;
      }
      if (c.map?.img) {
        const data = await media.loadMap(c.map.img).catch(() => null);
        if (data && !group.state.map) { await media.saveMap(c.map.img, data); jApply({ t: 'j:map', map: c.map }); }
      }
      jApply({ t: 'j:import', journal: c.journal, npcs: c.npcs, lieux: c.lieux });
      toast(failed ? `Journal versé ; ${failed} image(s) absente(s) de cet appareil` : 'Journal versé dans le groupe');
    });
  },
  skColor(el) { sketchCtl?.setColor(+el.dataset.c); syncSketchTools(); },
  skErase() { sketchCtl?.setErase(!sketchCtl.erase); syncSketchTools(); },
  skUndo() { sketchCtl?.undo(); },
  skClear() { if (sketchCtl) confirmDialog('Effacer le croquis', 'Effacer tous les traits de cette page ?', 'Effacer', () => { sketchCtl.clear(); }); },
  skFull() {
    const w = document.querySelector('.sketch'); if (!w) return;
    const on = !w.classList.contains('full');
    w.classList.toggle('full', on); document.body.classList.toggle('no-scroll', on);
    sketchCtl?.resize();
  },
};

// Ajouts rapides depuis une session (PNJ, lieu, piste)
function journalSubmit(form) {
  const kind = form.dataset.form;
  if (kind === 'jNpc' || kind === 'jPlace') {
    const name = form.n.value.trim(); if (!name) return;
    const isNpc = kind === 'jNpc';
    const known = (isNpc ? J().npcs : J().lieux).find((x) => R.norm(x.name) === R.norm(name));
    const ok = known ? jApply(isNpc ? { t: 'j:npcLink', sid: ui.jSession, nid: known.id } : { t: 'j:placeLink', sid: ui.jSession, pid: known.id })
      : jApply(isNpc ? { t: 'j:npcAdd', sid: ui.jSession, npc: { id: R.uid(), name, role: '', place: '', attitude: 'inconnu', notes: '' } }
        : { t: 'j:placeAdd', sid: ui.jSession, place: { id: R.uid(), name, kind: 'autre', where: '', notes: '', npcIds: [] } });
    if (ok) toast(known ? `${known.name} ajouté à la session` : `${isNpc ? 'Nouveau PNJ' : 'Nouveau lieu'} : ${name} — touche son nom pour compléter sa fiche`);
  } else if (kind === 'jTodo') {
    const t = form.t.value.trim(); if (!t) return;
    jApply({ t: 'j:todoAdd', sid: ui.jSession, todo: { id: R.uid(), t, done: false } });
  } else return false;
  setTimeout(() => document.querySelector(`form[data-form="${kind}"] input`)?.focus());
  return true;
}

const VIEWS = { fiche: viewFiche, sante: viewSante, sac: viewSac, prog: viewProg, carnet: viewCarnet, magie: viewMagie, journal: viewJournal, groupe: viewGroupe, biblio: viewBiblio };

// ================= Actions =================
const A = {
  trophies(el) { trophiesDialog(C(), el?.dataset?.id); },
  arenaTab(el) { ui.arena = el.dataset.k; render(); },
  arenaCmp(el) { ui.arenaCmp = el.dataset.k; render(); },
  arenaRot(el) { arenaRotDialog(C(), el.dataset.id); },
  arenaAward(el) { arenaAwardDialog(C(), el.dataset.id, el.dataset.day); },
  arenaPlayer(el) { arenaPlayerDialog(C(), el.dataset.id); },
  arenaTro(el) { arenaTrophyDialog(C(), el.dataset.id); },
  arenaDel(el) {
    const e = group.state.board?.[el.dataset.id];
    if (!e) return;
    confirmDialog('Retirer de l’arène ?', `« ${esc(e.name)} » disparaît des classements, des séances et des trophées tournants. Il reviendra si ce personnage est rouvert sur un appareil du groupe.`, 'Retirer', () => {
      try { group.apply({ t: 'boardDel', cid: e.cid }, groupAuthor()); } catch (err) { toast(err.message); }
      render();
    });
  },
  ...GROUP_ACTIONS,
  ...JOURNAL_ACTIONS,
  tab(el) { ui.tab = el.dataset.tab; localStorage.setItem('whfrp4.tab', ui.tab); window.scrollTo(0, 0); render(); },
  toggleLevelUp() { A.setMode({ dataset: { m: ui.levelUp ? 'normal' : 'prog' } }); },
  modeMenu() {
    openDialog({
      title: 'Mode de la fiche',
      body: `<div class="mode-list">${Object.entries(MODES).map(([k, m]) => `<button type="button" class="mode-opt ${ui.mode === k ? 'sel' : ''}" data-m="${k}">
        <span class="mode-ic">${icon(m.icon)}</span><span><b>${m.label}</b>${ui.mode === k ? ' <span class="tag">actuel</span>' : ''}<span class="small muted mode-d">${m.desc}</span></span></button>`).join('')}</div>`,
      onOpen: (f) => f.querySelectorAll('.mode-opt').forEach((b) => b.onclick = () => { dlg.close(); A.setMode(b); }),
      actions: [{ label: 'Fermer', cls: 'ghost' }],
    });
  },
  setMode(el) {
    const m = el.dataset.m;
    const apply = () => { ui.mode = m; if (m === 'prog' && ui.tab !== 'fiche' && ui.tab !== 'prog') ui.tab = 'fiche'; render(); };
    if (m === 'libre' && ui.mode !== 'libre') {
      setTimeout(() => confirmDialog('Passer en mode libre ?', 'Les caractéristiques, compétences, talents et l’XP pourront être modifiés <b>sans coût d’XP</b>. À utiliser pour saisir un personnage déjà avancé ou corriger une erreur. Pense à revenir en mode normal ensuite.', 'Passer en mode libre', apply), 30);
      return;
    }
    apply();
  },
  skillFilter(el) { ui.skillFilter = el.dataset.f; localStorage.setItem('whfrp4.skillFilter', ui.skillFilter); render(); },
  noop() {},

  // --- Achats ---
  buyChar(el) {
    const c = C(); const k = el.dataset.k; const ch = c.chars[k];
    const inC = R.charInCareer(c, k);
    const cost = R.advanceCost('char', +ch.advances || 0, inC);
    if (spend(c, cost, `${k} +1 (→ ${R.charValue(c, k) + 1})${inC ? '' : ' hors carrière'}`, { type: 'char', key: k })) {
      ch.advances = (+ch.advances || 0) + 1; commit();
    }
  },
  buySkill(el) {
    const c = C(); const s = c.skills.find((x) => x.id === el.dataset.id);
    const inC = R.skillInCareer(c, s);
    const cost = R.advanceCost('skill', +s.advances || 0, inC);
    if (spend(c, cost, `${R.skillLabel(s)} +1 (→ ${R.skillValue(c, s) + 1})${inC ? '' : ' hors carrière'}`, { type: 'skill', id: s.id })) {
      s.advances = (+s.advances || 0) + 1; commit();
    }
  },
  buyTalent(el) {
    const c = C(); const t = c.talents[+el.dataset.i];
    const max = R.talentMax(c, store.findTalent(t.name)?.max);
    if (max != null && (+t.times || 0) >= max) { toast(`Maximum atteint pour ${t.name} (${max})`); return; }
    const inC = R.talentInCareer(c, t.name);
    const cost = R.talentCost(+t.times || 0, inC, c);
    if (spend(c, cost, `Talent ${t.name} (${(+t.times || 0) + 1}e fois)${inC ? '' : ' hors carrière'}`, { type: 'talent', name: t.name })) {
      t.times = (+t.times || 0) + 1; commit();
    }
  },
  // --- Conseiller XP ---
  advBuy(el) {
    const c = C(); const it = advisorItem(c, el.dataset.id);
    if (!it) { render(); return; }
    if (!ui.levelUp && it.kind !== 'gift') { toast('Passe en mode progression pour dépenser ton XP'); return; }
    const n = buyAdvice(c, it);
    if (n === 'dialog') return;
    if (n) { commit(); toast(`${it.label || it.buyLabel || it.title} : ${n} augmentation${n > 1 ? 's' : ''} achetée${n > 1 ? 's' : ''}`); }
  },
  advBuyAll() {
    if (!ui.levelUp) { toast('Passe en mode progression pour dépenser ton XP'); return; }
    const c = C(); const plan = R.finishLevelPlan(c, findTalentInfo);
    if (!plan?.items.length) return;
    if (plan.total > avail(c)) { toast(`Il te manque ${plan.total - avail(c)} XP`); return; }
    const list = plan.items.map((it) => `<li>${esc(it.label)} · ${it.cost} XP</li>`).join('');
    const talent = plan.items.find((it) => it.kind === 'talent' || it.kind === 'gift');
    openDialog({
      title: 'Terminer l’échelon',
      body: `<ul style="margin:0 0 8px;padding-left:1.2em">${list}</ul><div class="cost-line">Total : <b>${plan.total} XP</b></div>
        <p class="small muted" style="margin:8px 0 0">Chaque augmentation est notée à part dans l’historique : le bouton ↶ les annule une par une.${talent ? ' Le talent se choisit ensuite dans la liste de ta carrière.' : ''}</p>`,
      actions: [cancel, { label: `Acheter · ${plan.total} XP`, cls: 'gold', primary: true, onClick: () => {
        for (const it of plan.items) if (it.kind !== 'talent' && it.kind !== 'gift') buyAdvice(c, it);
        commit();
        if (talent) setTimeout(() => buyAdvice(C(), talent), 0); else toast('Échelon terminé !');
      } }],
    });
  },
  undo() { undoLast(C()); },
  // Personnage déjà avancé : saisie directe de l'XP actuelle et dépensée (sans passer par l'historique)
  editXp() {
    if (!isFree()) { toast('Passe en mode libre pour corriger l’XP'); return; }
    const c = C();
    openDialog({
      title: 'Corriger l’expérience',
      body: `<p class="small muted" style="margin:0 0 10px">Pour un personnage créé en cours de campagne : recopie l’XP de ta feuille. La totale se calcule toute seule. Pour l’XP gagnée en jeu, utilise plutôt « Gagner de l’XP ».</p>
        <div class="fields">${F.num('cur', 'XP actuelle (à dépenser)', avail(c))}${F.num('spent', 'XP dépensée', c.xp.spent || 0)}</div>
        <div class="cost-line" id="xpTot"></div>`,
      onOpen: (f) => {
        const upd = () => { f.querySelector('#xpTot').innerHTML = `XP totale : <b>${Math.max(0, num(f.cur.value)) + Math.max(0, num(f.spent.value))}</b>`; };
        f.cur.oninput = upd; f.spent.oninput = upd; upd();
      },
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
        const cur = Math.max(0, num(f.cur.value)); const spent = Math.max(0, num(f.spent.value));
        c.xp.spent = spent; c.xp.total = cur + spent;
        commit(); toast('Expérience mise à jour');
      } }],
    });
  },
  gainXp() {
    openDialog({
      title: 'Gagner de l\'expérience',
      body: `${F.num('amount', 'Points d\'expérience', '', '', 'required min="1" autofocus')}${F.text('label', 'Raison (facultatif)', '', '', 'placeholder="ex. Séance du 12 novembre"')}`,
      actions: [cancel, { label: 'Ajouter', cls: 'green', primary: true, onClick: (f) => {
        const n = Math.round(num(f.amount.value));
        if (n <= 0) { toast('Indique un nombre positif'); return false; }
        gainXp(C(), n, f.label.value.trim()); commit(); toast(`+${n} XP`);
      } }],
    });
  },

  // --- Caractéristiques / compétences ---
  editChar(el) {
    if (!isFree()) { A.rollChar(el); return; }
    const c = C(); const k = el.dataset.k; const ch = c.chars[k];
    openDialog({
      title: `${k} — ${R.CHARS.find((x) => x.key === k).name}`,
      body: `<div class="fields">${F.num('initial', 'Initiale', ch.initial)}${F.num('advances', 'Augmentations', ch.advances)}${F.num('modifier', 'Modificateur temporaire', ch.modifier || 0, 'full')}</div>
        ${(() => {
          const tb = R.talentCharBonus(c, k);
          if (!tb.value) return '';
          const twice = (+ch.modifier || 0) >= tb.value;
          return `<div class="cost-line ${twice ? 'bad' : ''}">★ <b>+${tb.value}</b> de talent (${esc(tb.names.join(', '))}), ajouté automatiquement.${twice ? '<br>Si ton modificateur correspond à ce même talent, remets-le à 0 : sinon le bonus est compté deux fois.' : ''}</div>`;
        })()}
        ${(() => { const ib = R.itemCharBonus(c, k); return ib.value ? `<div class="cost-line">${fxIcon(ib.value)} Effet d'équipement : <b>${esc(ib.names.join(', '))}</b>, ajouté automatiquement tant qu'il est actif (Sac).</div>` : ''; })()}
        <p class="small muted">Modification libre, sans dépense d'XP (création, correction). Pour dépenser de l'XP, utilise le mode progression.</p>`,
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
        ch.initial = num(f.initial.value); ch.advances = Math.max(0, num(f.advances.value)); ch.modifier = num(f.modifier.value); commit();
      } }],
    });
  },
  editSkill(el) {
    if (!isFree()) { A.rollSkill(el); return; }
    const c = C(); const s = c.skills.find((x) => x.id === el.dataset.id);
    openDialog({
      title: R.skillLabel(s),
      body: `<div class="fields">
        ${s.basic ? '' : F.text('name', 'Compétence', s.name, 'full')}
        ${F.text('spec', 'Spécialisation', s.spec, '', 'placeholder="ex. Escrime"')}
        ${F.select('char', 'Caractéristique', s.char, charOpts)}
        ${F.num('advances', 'Augmentations', s.advances, 'full')}
      </div><p class="small muted">Valeur : ${R.skillValue(c, s)} = ${s.char} ${R.charValue(c, s.char)} + ${s.advances || 0}${(() => { const ib = R.itemSkillBonus(c, s); return ib.value ? ` ${esc(ib.names.join(' '))} ${fxIcon(ib.value)}` : ''; })()}. ${R.skillInCareer(c, s) ? '◆ Compétence de carrière.' : ''}</p>
      ${(skillTalentHints(c).get(s.id) || []).map((h) => `<div class="cost-line">★ <b>${esc(h.name)}</b>${h.times > 1 ? ` (niveau ${h.times})` : ''} — ${esc(h.desc || 'bonus lors des tests')}</div>`).join('')}`,
      actions: [
        ...(s.basic ? [] : [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.skills = c.skills.filter((x) => x !== s); commit(); } }, 'spacer']),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          if (!s.basic) s.name = f.name.value.trim() || s.name;
          s.spec = f.spec.value.trim(); s.char = f.char.value; s.advances = Math.max(0, num(f.advances.value)); commit();
        } },
      ],
    });
  },
  addSkill() {
    if (ui.mode === 'normal') { toast('Passe en mode progression ou libre pour ajouter une compétence'); return; }
    openDialog({
      title: 'Nouvelle compétence',
      body: `<div class="fields">
        ${F.select('pick', 'Compétence', R.OTHER_SKILLS[0][0], [...R.OTHER_SKILLS.map(([n]) => n), ['__other', 'Autre…']], 'full')}
        <div class="field full" id="otherName" hidden><label>Nom</label><input name="name"></div>
        ${F.text('spec', 'Spécialisation', '', '', 'placeholder="ex. Arc, Reikspiel…"')}
        ${F.select('char', 'Caractéristique', R.OTHER_SKILLS[0][1], charOpts)}
      </div><p class="small muted">La compétence est ajoutée avec 0 augmentation. ${ui.levelUp ? 'Utilise ensuite le bouton + pour l\'acheter.' : ''}</p>`,
      onOpen: (f) => {
        f.pick.onchange = () => {
          const o = R.OTHER_SKILLS.find(([n]) => n === f.pick.value);
          f.querySelector('#otherName').hidden = !!o;
          if (o) f.char.value = o[1];
        };
      },
      actions: [cancel, { label: 'Ajouter', primary: true, onClick: (f) => {
        const name = f.pick.value === '__other' ? f.name.value.trim() : f.pick.value;
        if (!name) { toast('Donne un nom à la compétence'); return false; }
        const c = C();
        c.skills.push({ id: R.uid(), name, spec: f.spec.value.trim(), char: f.char.value, advances: 0, basic: false });
        commit(); toast(`${name} ajoutée`);
      } }],
    });
  },

  // --- Talents ---
  addTalent() { if (ui.mode === 'normal') { toast('Passe en mode progression ou libre pour ajouter un talent'); return; } A.editTalent({ dataset: { i: '-1' } }); },
  careerTalentInfo(el) { showCareerTalentInfo(C(), el.dataset.entry, +el.dataset.l || 0); },
  takeFreeTalent(el) {
    if (!C().freeTalent) return;
    A.editTalent({ dataset: { i: '-1', entry: el.dataset.entry || '', free: '1' } });
  },
  dropFreeTalent() {
    const c = C();
    confirmDialog('Talent offert déjà réglé ?', 'Le rappel disparaît sans ajouter de talent (par exemple si tu l’as déjà noté à la main).', 'Oui, retirer le rappel', () => { c.freeTalent = null; commit(); });
  },
  buyCareerTalent(el) {
    if (!ui.levelUp) { toast('Passe en mode progression pour dépenser ton XP'); return; }
    A.editTalent({ dataset: { i: '-1', entry: el.dataset.entry, buy: '1' } });
  },
  editTalent(el) {
    const c = C(); const i = +el.dataset.i; const t = c.talents[i];
    if (t && !isFree()) { showTalentCard(c, t); return; }
    // Talent offert au passage d'échelon : gratuit, parmi les talents de la carrière jusqu'à l'échelon actuel
    const gift = !t && el.dataset.free === '1' && c.freeTalent ? c.freeTalent : null;
    const buying = !t && (gift || ui.levelUp || el.dataset.buy === '1');
    const picker = t ? '' : careerTalentPicker(c, buying, !!gift);
    openDialog({
      title: t ? t.name : gift ? `🎁 Talent offert (échelon ${gift})` : (buying ? 'Acheter un talent' : 'Nouveau talent'),
      body: `${gift ? '<p class="small muted" style="margin:0 0 8px">Choisis un talent de l’échelon atteint ou d’un échelon plus bas de ta carrière. Les autres restent à acheter avec ton XP.</p>' : ''}${picker}${F.text('name', gift ? 'Talent' : picker ? 'Talent (choisis-le ci-dessus, ou tape un autre nom : hors carrière, coût doublé, avec l’accord du MJ)' : 'Nom', t?.name || '', '', `${picker ? '' : 'autofocus '}list="talentNames" autocomplete="off" placeholder="Nom du talent"`)}
        <datalist id="talentNames">${[...new Set([
          ...c.career.levels.slice(0, R.careerLevel(c)).flatMap((l) => l.talents),
          ...store.talents().map((x) => x.name),
        ])].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
        <div id="talentInfo"></div>
        ${buying ? '<div class="cost-line" id="cost"></div>' : F.num('times', 'Nombre de fois pris', t?.times ?? 1)}
        ${F.area('desc', 'Description', t?.desc || '', '')}`,
      onOpen: (f) => {
        let autoDesc = '';
        const upd = () => {
          const name = f.name.value.trim();
          const info = store.findTalent(name);
          const max = R.talentMax(c, info?.max);
          const have = c.talents.find((x) => R.norm(x.name) === R.norm(name));
          f.querySelector('#talentInfo').innerHTML = info
            ? `<p class="small" style="margin:0 0 10px">📚 <b>Max :</b> ${esc(info.max || '—')}${max != null ? ` (= ${max} pour toi)` : ''} · <b>Tests :</b> ${esc(info.tests || '—')}${info.sl ? ' · +1 DR' : ''}</p>`
            : '';
          // Remplit la description depuis la bibliothèque si l'utilisateur ne l'a pas écrite lui-même
          if (info?.desc && (!f.desc.value.trim() || f.desc.value === autoDesc)) { f.desc.value = info.desc; autoDesc = info.desc; }
          if (!buying) return;
          if (!name) { const box = f.querySelector('#cost'); box.className = 'cost-line'; box.innerHTML = `Choisis un talent — disponible : ${avail(c)} XP`; return; }
          const inC = R.talentInCareer(c, name);
          const cost = R.talentCost(have ? +have.times : 0, inC, c);
          const atMax = max != null && have && +have.times >= max;
          const box = f.querySelector('#cost');
          if (gift) {
            box.className = `cost-line ${inC && !atMax ? '' : 'bad'}`;
            box.innerHTML = atMax ? `Maximum atteint (${max})` : inC ? `<b>Offert</b> (au lieu de ${cost} XP) ◆ talent de carrière` : 'Pas dans ta carrière jusqu’à cet échelon : il ne peut pas être offert.';
            return;
          }
          box.className = `cost-line ${cost <= avail(c) && !atMax ? '' : 'bad'}`;
          box.innerHTML = atMax ? `Maximum atteint (${max})` : `Coût : <b>${cost} XP</b> ${inC ? '◆ talent de carrière' : '(hors carrière : coût doublé, seulement avec l’accord du MJ)'} — disponible : ${avail(c)} XP`;
        };
        f.name.oninput = () => { f.querySelectorAll('.ct-row.sel').forEach((r) => r.classList.remove('sel')); f.querySelector('#ctChoice')?.setAttribute('hidden', ''); upd(); };
        // Liste de la carrière : un toucher remplit le nom ; un talent « au choix » demande sa précision
        const choiceBox = f.querySelector('#ctChoice');
        let picked = null;
        const setFromChoice = () => {
          const spec = f.ctSpec.value.trim();
          f.name.value = spec ? `${R.talentBase(picked)} (${spec})` : picked;
          upd();
        };
        f.querySelectorAll('.ct-row:not([disabled])').forEach((row) => row.addEventListener('click', () => {
          f.querySelectorAll('.ct-row.sel').forEach((r) => r.classList.remove('sel'));
          row.classList.add('sel');
          picked = row.dataset.entry;
          if (R.talentNeedsChoice(picked)) {
            choiceBox.hidden = false;
            f.querySelector('#ctChoiceLbl').textContent = `Précision pour ${R.talentBase(picked)}`;
            f.ctSpec.value = ''; setFromChoice(); f.ctSpec.focus();
          } else { choiceBox.hidden = true; f.name.value = picked; upd(); }
        }));
        if (choiceBox) f.ctSpec.oninput = setFromChoice;
        upd();
        if (el.dataset.entry) f.querySelector(`.ct-row[data-entry="${CSS.escape(el.dataset.entry)}"]`)?.click();
      },
      actions: [
        ...(t ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.talents.splice(i, 1); commit(); } }, 'spacer'] : []),
        cancel,
        { label: gift ? 'Prendre' : buying ? 'Acheter' : 'Enregistrer', cls: buying ? 'gold' : '', primary: true, onClick: (f) => {
          let name = f.name.value.trim();
          if (!name) { toast('Choisis ou nomme un talent'); return false; }
          if (R.talentNeedsChoice(name)) { toast('Indique la précision du talent (ex. Forêts)'); f.ctSpec?.focus(); return false; }
          // Reprend l'orthographe exacte de la bibliothèque (« tir précis » → « Tir Précis »)
          const libT = store.findTalent(name);
          if (libT && R.norm(name) === R.norm(libT.name)) name = libT.name;
          if (buying) {
            const existing = c.talents.find((x) => R.norm(x.name) === R.norm(name));
            const max = R.talentMax(c, store.findTalent(name)?.max);
            if (max != null && existing && +existing.times >= max) { toast(`Maximum atteint (${max})`); return false; }
            const inC = R.talentInCareer(c, name);
            if (gift) {
              if (!inC) { toast('Le talent offert doit venir de ta carrière (cet échelon ou un plus bas)'); return false; }
              spend(c, 0, `Talent ${name} (offert, échelon ${gift})`, { type: 'talent', name, free: gift });
              c.freeTalent = null;
            } else {
              const cost = R.talentCost(existing ? +existing.times : 0, inC, c);
              if (!spend(c, cost, `Talent ${name}${inC ? '' : ' hors carrière'}`, { type: 'talent', name })) return false;
            }
            if (existing) existing.times++;
            else c.talents.push({ name, times: 1, desc: f.desc.value.trim() });
          } else {
            const times = Math.max(1, num(f.times.value));
            const maxT = R.talentMax(c, store.findTalent(name)?.max);
            if (maxT != null && times > maxT) { toast(`Maximum pour ce talent : ${maxT}`); return false; }
            if (t) Object.assign(t, { name, times, desc: f.desc.value.trim() });
            else c.talents.push({ name, times, desc: f.desc.value.trim() });
          }
          commit();
        } },
      ],
    });
  },

  // --- Combat : jets de dés ---
  rollAttack(el) {
    const c = C(); const i = +el.dataset.i;
    const w = i >= 0 ? c.weapons[i] : { name: 'Mains nues', group: 'Bagarre', reach: 'Personnelle', damage: 'BF+0' };
    const ws = R.weaponSkill(c, w);
    openRoll({ title: `Attaque : ${w.name}`, label: ws.label + (ws.own.value ? ` · arme ${ws.own.names.join(', ')}` : ''), base: ws.value, parts: weaponParts(c, ws), combat: true, weapon: w });
  },
  rollParry() {
    const c = C();
    const pw = R.parryWeapon(c);
    const best = pw ? { w: pw, s: R.weaponSkill(c, pw) } : null;
    const s = best?.s || R.weaponSkill(c, { group: 'Base', reach: 'Moyenne' });
    const pb = best ? R.parryBonus(best.w) : 0;
    openRoll({ title: `Parade${best ? ` : ${best.w.name}` : ''}`, label: s.label + (s.own?.value ? ` · arme ${s.own.names.join(', ')}` : '') + (pb ? ` · Défensive +${pb}` : ''), base: s.value + pb, parts: weaponParts(c, s, pb), combat: true, parryWeapon: best?.w || null });
  },
  rollSkill(el) {
    const c = C(); const s = c.skills.find((x) => x.id === el.dataset.id);
    if (!s) { toast('Compétence introuvable'); return; }
    openRoll({ title: R.skillLabel(s), label: `${R.skillLabel(s)} (${s.char})`, base: R.skillValue(c, s), parts: scoreParts(c, { s }), combat: true });
  },
  rollChar(el) {
    const c = C(); const k = el.dataset.k;
    openRoll({ title: R.CHARS.find((x) => x.key === k).name, label: k, base: R.charValue(c, k), parts: scoreParts(c, { k }), combat: k === 'I' });
  },
  rollDice() { openDice(); },
  rollItem(el) {
    const c = C(); const i = +el.dataset.i; const it = c.items[i];
    if (!it) return;
    const text = `${it.name} ${it.notes || ''}`;
    openDice({ title: it.name, formula: R.findDice(text) || '', heal: isHealing(text), item: isHealing(text) ? i : -1 });
  },
  rollFree() {
    const c = C();
    const opts = [...R.CHARS.map((x) => [`c:${x.key}`, `${x.key} — ${R.charValue(c, x.key)}`]),
      ...[...c.skills].sort((a, b) => R.skillLabel(a).localeCompare(R.skillLabel(b), 'fr')).map((s) => [`s:${s.id}`, `${R.skillLabel(s)} — ${R.skillValue(c, s)}`])];
    openDialog({
      title: 'Quel test ?',
      body: F.select('what', 'Caractéristique ou compétence', opts[0][0], opts),
      actions: [cancel, { label: 'Continuer', primary: true, onClick: (f) => {
        const [t, v] = f.what.value.split(':');
        setTimeout(() => (t === 'c' ? A.rollChar({ dataset: { k: v } }) : A.rollSkill({ dataset: { id: v } })), 50);
      } }],
    });
  },
  quickEditMode(el) {
    ui.quickEditMode = ui.quickEditMode || {};
    ui.quickEditMode[el.dataset.tab] = !ui.quickEditMode[el.dataset.tab];
    render();
  },
  quickRoll(el) {
    const c = C(); const q = (c.quickRolls || []).find((x) => x.id === el.dataset.id);
    if (!q) return;
    const src = quickRollSource(c, q);
    if (!src) { toast('Compétence introuvable : modifie le jet (✎)'); return; }
    // Langue (Magick) et Focalisation gardent leurs effets (objets en main, DR focalisés)
    const ms = R.magicSkills(c);
    const magic = src.sk && ms.cast && src.sk.id === ms.cast.id ? 'cast' : null;
    const channel = !!(src.sk && ms.channel && src.sk.id === ms.channel.id);
    openRoll({ title: q.name, label: src.label, base: src.base, parts: scoreParts(c, src.sk ? { s: src.sk } : { k: src.char }), diff: q.diff || '0', mod: +q.mod || 0, note: q.note,
      combat: q.tab === 'combat' || src.char === 'I', magic, channel });
  },
  quickEdit(el) {
    const c = C(); const list = c.quickRolls || (c.quickRolls = []);
    const q = list.find((x) => x.id === el.dataset.id);
    const tab = q?.tab || el.dataset.tab || 'combat';
    const opts = [...[...c.skills].sort((a, b) => R.skillLabel(a).localeCompare(R.skillLabel(b), 'fr')).map((s) => [`s:${s.id}`, `${R.skillLabel(s)} — ${R.skillValue(c, s)}`]),
      ...R.CHARS.map((x) => [`c:${x.key}`, `${x.name} (${x.key}) — ${R.charValue(c, x.key)}`])];
    let what = q?.what || (tab === 'magie' && R.magicSkills(c).cast ? `s:${R.magicSkills(c).cast.id}` : opts[0][0]);
    if (q && !opts.some(([v]) => v === what)) { const s = quickRollSource(c, q)?.sk; if (s) what = `s:${s.id}`; }
    const save = (f) => {
      const w = f.what.value; const [t, v] = w.split(':');
      const sk = t === 's' ? c.skills.find((x) => x.id === v) : null;
      const auto = sk ? R.skillLabel(sk) : R.CHARS.find((x) => x.key === v)?.name;
      const o = { id: q?.id || R.uid(), tab, name: f.name.value.trim() || auto || 'Jet', what: w, skill: sk ? R.skillLabel(sk) : '',
        diff: f.diff.value, mod: num(f.mod.value), note: f.note.value.trim() };
      if (q) Object.assign(q, o); else list.push(o);
      commit();
    };
    openDialog({
      title: q ? 'Modifier le jet favori' : 'Nouveau jet favori',
      body: `${F.text('name', 'Nom du bouton', q?.name || '', 'full', 'placeholder="ex. Charger, Résister à la peur"')}
        ${F.select('what', 'Compétence ou caractéristique', what, opts, 'full')}
        <div class="fields">
          ${F.select('diff', 'Difficulté habituelle', q?.diff ?? '0', R.DIFFICULTIES)}
          ${F.num('mod', 'Bonus / malus', q?.mod || 0, '', 'placeholder="ex. 10 ou -20"')}
        </div>
        ${F.text('note', 'Rappel (facultatif)', q?.note || '', 'full', 'placeholder="ex. +10 si je charge"')}
        <p class="small muted" style="margin:6px 0 0">Le jet s'ouvre avec cette difficulté et ce bonus déjà réglés ; tu peux encore les changer avant de lancer.${tab === 'combat' ? ' L’Avantage s’ajoute tout seul.' : ''}</p>`,
      actions: [
        ...(q ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
          setTimeout(() => confirmDialog('Supprimer ce jet ?', `Retirer « ${esc(q.name)} » des jets favoris ?`, 'Supprimer', () => {
            c.quickRolls = list.filter((x) => x.id !== q.id); commit();
          }));
        } }, 'spacer'] : []),
        cancel,
        { label: q ? 'Enregistrer' : 'Ajouter', primary: true, onClick: save },
      ],
    });
  },
  talInfo(el) {
    const c = C(); const t = c.talents[+el.dataset.i];
    if (!t) return;
    const info = store.findTalent(t.name);
    const max = R.talentMax(c, info?.max);
    showQualityPopover(el, {
      name: `${t.name}${+t.times > 1 || max != null ? ` (niveau ${t.times}${max != null ? `/${max}` : ''})` : ''}`,
      kind: 'talent', desc: [info?.desc || t.desc || 'Pas de description dans la bibliothèque.', info?.tests && info.tests !== '-' ? `Tests : ${info.tests}` : ''].filter(Boolean).join(' — '),
    });
  },
  focusStep(el) {
    const c = C();
    c.magicFocus = el.dataset.d === 'reset' ? 0 : Math.max(0, (+c.magicFocus || 0) + +el.dataset.d);
    commit();
  },
  spellFromLib(el) {
    const c = C(); const sp = c.spells[+el.dataset.i];
    const t = sp && store.matchSpell(sp.name);
    if (!t) return;
    const ch = [];
    if (String(sp.cn ?? '') !== String(t.cn ?? '')) ch.push(`NI ${esc(sp.cn || '–')} → <b>${esc(t.cn || '–')}</b>`);
    for (const [k, label] of [['range', 'Portée'], ['target', 'Cible'], ['duration', 'Durée'], ['lore', 'Tradition']]) {
      if ((sp[k] || '') !== (t[k] || '')) ch.push(`${label} : ${esc(sp[k] || '–')} → <b>${esc(t[k] || '–')}</b>`);
    }
    if ((sp.effect || '') !== (t.desc || '')) ch.push('Texte des effets remplacé par celui du livre');
    if (sp.fx) ch.push('Effets calculés saisis à la main retirés (relus dans le nouveau texte)');
    confirmDialog('Reprendre de la bibliothèque ?', `« ${esc(sp.name)} » prend les données de « ${esc(t.name)} » :<ul class="small">${ch.map((x) => `<li>${x}</li>`).join('')}</ul>Le statut (appris ou dans le grimoire) ne change pas.`, 'Reprendre', () => {
      store.fillSpellFromLib(sp); commit(); toast(`${sp.name} : données de la bibliothèque`);
    });
  },
  castTest() {
    const c = C(); const sk = R.magicSkills(c).cast;
    if (!sk) { toast('Ajoute la compétence Langue (Magick) dans la Fiche'); return; }
    openRoll({ title: R.skillLabel(sk), label: R.skillLabel(sk), base: R.skillValue(c, sk), parts: scoreParts(c, { s: sk }), magic: 'cast' });
  },
  toggleMagicItem(el) {
    const c = C(); const o = c[el.dataset.k]?.[+el.dataset.i];
    if (!o) return;
    if (el.checked) delete o.magicOff; else o.magicOff = true;
    commit();
  },
  activeTick(el) { tickActive(C(), (a) => a.id === el.dataset.id); },
  activeRound() { tickActive(C(), () => true); },
  activeEnd(el) {
    const c = C(); const a = (c.activeSpells || []).find((x) => x.id === el.dataset.id);
    c.activeSpells = (c.activeSpells || []).filter((x) => x.id !== el.dataset.id); commit();
    if (a) toast(`${a.name} : terminé`);
  },
  channel() {
    const c = C(); const sk = R.magicSkills(c).channel;
    if (!sk) { toast('Ajoute la compétence Focalisation dans la Fiche'); return; }
    openRoll({ title: 'Focalisation', label: R.skillLabel(sk), base: R.skillValue(c, sk), parts: scoreParts(c, { s: sk }), channel: true });
  },
  castSpell(el) {
    const c = C(); const sp = c.spells[+el.dataset.i];
    if (!sp) return;
    const prayer = isPrayer(sp);
    const ms = R.magicSkills(c);
    const sk = prayer ? ms.pray : ms.cast;
    const key = prayer ? 'Soc' : 'Int';
    openRoll({
      title: `${prayer ? 'Prière' : 'Sort'} : ${sp.name}`,
      label: sk ? R.skillLabel(sk) : `${key} (sans ${prayer ? 'Prière' : 'Langue (Magick)'})`,
      base: sk ? R.skillValue(c, sk) : R.charValue(c, key),
      parts: sk ? scoreParts(c, { s: sk }) : scoreParts(c, { k: key }),
      // Pas encore appris : lancé depuis le grimoire, NI doublé
      spell: { ...sp, prayer, cn: R.spellCastCN(sp), baseCN: R.spellCN(sp), doubled: !R.spellLearned(sp) },
    });
  },
  learnSpell(el) {
    if (!ui.levelUp) { toast('Passe en mode progression pour dépenser ton XP'); return; }
    const c = C(); const sp = c.spells[+el.dataset.i];
    if (!sp || R.spellLearned(sp)) return;
    if (arcaneFull(c, sp)) { toast(`Plafond atteint (${R.learnedCount(c, 'arcane')}/${R.arcaneCap(c)}) : monte Magie des Arcanes`); return; }
    const kind = R.spellKind(sp);
    const cost = R.spellCost(c, kind);
    const warn = R.spellWarning(c, sp);
    const doIt = () => {
      if (spend(c, cost, `Sort ${sp.name}`, { type: 'spell', name: sp.name })) {
        sp.learned = true; commit(); toast(`${sp.name} appris`);
      }
    };
    if (!warn) { doIt(); return undefined; }
    confirmDialog('Apprendre quand même ?', `${esc(warn)} Le MJ peut l’autoriser.`, `Apprendre · ${cost} XP`, doIt);
    return 'dialog'; // le dialogue partagé affiche maintenant la confirmation
  },
  markLearned(el) {
    const c = C(); const sp = c.spells[+el.dataset.i];
    if (!sp) return;
    sp.learned = true; commit(); toast(`${sp.name} rangé dans les sorts appris`);
  },
  openSpellLib() { ui.libTab = 'spells'; ui.libSearch = ''; A.tab({ dataset: { tab: 'biblio' } }); },
  qInfo(el) {
    const list = el.dataset.l === 'a' ? R.ARMOUR_QUALITIES : R.WEAPON_QUALITIES;
    const q = list.find((x) => x.name === el.dataset.q);
    if (q) showQualityPopover(el, q);
  },
  fortuneStep(el) {
    const c = C(); const max = R.maxFortune(c);
    const next = Math.max(0, Math.min(max, (+c.fate.fortune || 0) + +el.dataset.d));
    if (next === (+c.fate.fortune || 0)) { toast(+el.dataset.d < 0 ? 'Plus de points de Chance' : `Chance déjà au maximum (${max})`); return; }
    c.fate.fortune = next; commit();
  },
  fortuneSpend() {
    const c = C();
    if (!(+c.fate.fortune > 0)) { toast('Plus de points de Chance'); return; }
    c.fate.fortune--; commit(); toast('1 point de Chance dépensé');
  },

  // --- Santé ---
  wound(el) {
    const c = C(); const max = R.maxWounds(c);
    const cur = Math.min(c.health.wounds ?? max, max);
    c.health.wounds = Math.max(0, Math.min(max, cur + +el.dataset.d));
    if (cur > 0 && c.health.wounds === 0) T.record(c, 'downed');
    if (c.health.wounds === 0 && +el.dataset.d < 0) toast('0 Blessure : chaque coup suivant inflige une blessure critique !');
    commit();
  },
  healFull() { const c = C(); c.health.wounds = R.maxWounds(c); commit(); toast('Blessures restaurées'); },
  damage() {
    const c = C(); const ap = R.armourPoints(c); const tb = R.charBonus(c, 'E');
    openDialog({
      title: 'Encaisser un coup',
      body: `${F.num('dmg', 'Dégâts de l\'attaque', '', '', 'autofocus required')}
        ${F.select('loc', 'Localisation', 'corps', R.LOCATIONS.map((l) => [l.key, `${l.name} (${l.range}) — ${ap[l.key]} PA`]))}
        <label class="row" style="margin:6px 0"><input type="checkbox" name="reduce" checked style="width:auto"> Soustraire BE (${tb}) + PA</label>
        <div class="cost-line" id="res"></div>`,
      onOpen: (f) => {
        const upd = () => {
          const d = num(f.dmg.value);
          const lost = f.reduce.checked ? Math.max(d > 0 ? 1 : 0, d - tb - ap[f.loc.value]) : d;
          f.querySelector('#res').innerHTML = `Blessures perdues : <b>${lost}</b>`;
        };
        f.dmg.oninput = upd; f.loc.onchange = upd; f.reduce.onchange = upd; upd();
      },
      actions: [cancel, { label: 'Appliquer', primary: true, onClick: (f) => {
        const d = num(f.dmg.value);
        const lost = f.reduce.checked ? Math.max(d > 0 ? 1 : 0, d - tb - ap[f.loc.value]) : d;
        const max = R.maxWounds(c);
        const cur = Math.min(c.health.wounds ?? max, max);
        c.health.wounds = Math.max(0, cur - lost);
        if (cur > 0 && c.health.wounds === 0) T.record(c, 'downed');
        commit();
        toast(cur - lost < 0 ? 'Blessure critique ! (Blessures à 0)' : `−${lost} Blessures`);
      } }],
    });
  },
  woundsExtra() {
    const c = C();
    openDialog({
      title: 'Blessures supplémentaires',
      body: `${F.num('v', 'Bonus / malus aux Blessures max', c.health.woundsExtra || 0)}<p class="small muted">Pour les effets non calculés automatiquement. « Robuste » est déjà compté s'il figure dans tes talents.</p>`,
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => { c.health.woundsExtra = num(f.v.value); commit(); } }],
    });
  },
  fortune(el) { const c = C(); const n = +el.dataset.n; c.fate.fortune = n < c.fate.fortune ? n : n + 1; commit(); },
  resolve(el) { const c = C(); const n = +el.dataset.n; if (n < c.fate.resolve) T.record(c, 'resolve'); c.fate.resolve = n < c.fate.resolve ? n : n + 1; commit(); },
  newSession() { const c = C(); c.fate.fortune = R.maxFortune(c); commit(); toast('Points de Chance restaurés'); },
  editFate() {
    const c = C(); const f0 = c.fate;
    openDialog({
      title: 'Destin & Résilience',
      body: `<div class="fields">${F.num('fate', 'Destin', f0.fate)}${F.num('fortune', 'Chance actuelle', f0.fortune)}${F.num('resilience', 'Résilience', f0.resilience)}${F.num('resolve', 'Détermination actuelle', f0.resolve)}${F.text('motivation', 'Motivation', f0.motivation, 'full')}</div>`,
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
        if (num(f.fate.value) < (+c.fate.fate || 0)) T.record(c, 'fate');
        Object.assign(c.fate, { fate: num(f.fate.value), fortune: num(f.fortune.value), resilience: num(f.resilience.value), resolve: num(f.resolve.value), motivation: f.motivation.value.trim() });
        commit();
      } }],
    });
  },
  adv(el) {
    const c = C();
    if (el.dataset.d === 'reset') {
      c.health.advantage = 0;
      const hadInit = !!c.health.initRoll;
      delete c.health.initRoll;
      commit(); toast(hadInit ? 'Fin du combat : Avantage et initiative remis à 0' : 'Avantage remis à 0');
      return;
    }
    c.health.advantage = Math.max(0, (+c.health.advantage || 0) + +el.dataset.d); commit();
  },
  // Jet d'initiative : I (+10 par Réflexes de Combat) + 1d10, gardé jusqu'à la fin du combat
  initiative() {
    const c = C(); const ib = R.initiativeBonus(c);
    const cur = c.health.initRoll;
    const save = (die) => {
      c.health.initRoll = { i: ib.i, reflexes: ib.reflexes, die, total: ib.total + die };
      commit(); toast(`Initiative : ${ib.total + die}`);
    };
    openDialog({
      title: 'Initiative',
      body: `<p style="margin-top:0">Score = <b>I ${ib.i}</b>${ib.reflexes ? ` + <b>${ib.reflexes}</b> (Réflexes de Combat)` : ''} + <b>1d10</b></p>
        ${cur ? `<div class="cost-line">Score actuel : <b>${cur.total}</b> (dé : ${cur.die}). Il reste affiché jusqu'à la fin du combat.</div>` : ''}
        <div class="row" style="margin-top:10px">
          <button type="button" class="btn gold" id="iRoll" style="flex:1">${icon('die')} Lancer 1d10</button>
          <input type="number" inputmode="numeric" name="die" min="1" max="10" placeholder="ou mon dé" style="width:110px">
          <button type="button" class="btn ghost" id="iManual">OK</button>
        </div>
        <div id="iResult" style="margin-top:10px"></div>`,
      onOpen: (f) => {
        f.querySelector('#iRoll').onclick = () => {
          const die = 1 + Math.floor(Math.random() * 10);
          const box = (n, txt, cls) => `<div class="roll-res ${cls}"><div class="dice ${cls}">${dieEl(10, n)}</div><div class="roll-verdict ${cls === 'rolling' ? 'muted' : ''}">${txt}</div></div>`;
          suspense(f.querySelector('#iResult'), box('?', 'Le dé roule…', 'rolling'), () => {
            f.querySelector('#iResult').innerHTML = box(die, `Initiative : ${ib.total + die}`, 'ok');
            setTimeout(() => { save(die); dlg.close(); }, 900);
          }, 900, [{ sides: 10, value: die }]);
        };
        f.querySelector('#iManual').onclick = () => {
          const d = num(f.die.value);
          if (d < 1 || d > 10) { toast('Entre un dé de 1 à 10'); return; }
          save(d); dlg.close();
        };
      },
      actions: [
        ...(cur ? [{ label: 'Effacer', cls: 'ghost', onClick: () => { delete c.health.initRoll; commit(); } }, 'spacer'] : []),
        { label: 'Fermer', cls: 'ghost' },
      ],
    });
  },
  cond(el) {
    const c = C(); const name = el.dataset.c; const def = R.CONDITIONS.find((x) => x.name === name);
    const n = +c.health.conditions[name] || 0;
    c.health.conditions[name] = def.stack ? n + 1 : 1; commit();
  },
  condMinus(el) {
    const c = C(); const name = el.dataset.c;
    const n = (+c.health.conditions[name] || 0) - 1;
    if (n <= 0) delete c.health.conditions[name]; else c.health.conditions[name] = n;
    commit();
  },
  addCrit() {
    openDialog({
      title: 'Blessure critique',
      body: `${F.text('name', 'Nom', '', '', 'autofocus placeholder="ex. Nez cassé"')}${F.select('location', 'Localisation', 'Corps', R.LOCATIONS.map((l) => l.name))}${F.area('desc', 'Effets', '', '')}`,
      actions: [cancel, { label: 'Ajouter', primary: true, onClick: (f) => {
        C().health.criticals.push({ name: f.name.value.trim() || 'Blessure critique', location: f.location.value, desc: f.desc.value.trim() }); commit();
      } }],
    });
  },
  healCrit(el) { const c = C(); confirmDialog('Blessure guérie ?', `Retirer « ${esc(c.health.criticals[+el.dataset.i].name)} » ?`, 'Guérie', () => { c.health.criticals.splice(+el.dataset.i, 1); commit(); }); },
  step(el) {
    const c = C(); const p = el.dataset.p; const d = +el.dataset.d;
    const before = +c[p] || 0;
    c[p] = Math.max(0, before + d); commit();
    if (p === 'corruption' && d > 0) corruptionScare(c);
    if (p === 'corruption' && d < 0 && before > 0) purifyEffect(c);
  },
  toggleScare() {
    const off = localStorage.getItem('whfrp4.scare') === 'off';
    localStorage.setItem('whfrp4.scare', off ? 'on' : 'off');
    toast(off ? 'Effet de corruption activé' : 'Effet de corruption désactivé');
  },

  // --- Équipement ---
  pay(el) {
    const gain = el.dataset.mode === 'gain';
    openDialog({
      title: gain ? 'Recevoir de l\'argent' : 'Payer',
      body: `<div class="fields four">${F.num('co', 'CO', '')}${F.num('pa', 'PA', '')}${F.num('sc', 'SC', '')}</div>`,
      actions: [cancel, { label: gain ? 'Recevoir' : 'Payer', cls: gain ? 'green' : '', primary: true, onClick: (f) => {
        const c = C(); const m = c.money;
        const amount = num(f.co.value) * 240 + num(f.pa.value) * 12 + num(f.sc.value);
        if (!amount) return;
        let total = num(m.co) * 240 + num(m.pa) * 12 + num(m.sc);
        if (gain) {
          m.co = num(m.co) + num(f.co.value); m.pa = num(m.pa) + num(f.pa.value); m.sc = num(m.sc) + num(f.sc.value);
        } else {
          if (amount > total) { toast('Pas assez d\'argent !'); return false; }
          total -= amount;
          m.co = Math.floor(total / 240); m.pa = Math.floor((total % 240) / 12); m.sc = total % 12;
        }
        commit();
      } }],
    });
  },
  editWeapon(el) {
    const c = C(); const i = +el.dataset.i;
    // Bouclier : arme de corps à corps (Parade), qui pare et frappe ; « Bouclier 2 » donne des PA en parade
    const w = c.weapons[i] || (el.dataset.preset === 'shield'
      ? { name: 'Bouclier', group: 'Parade', enc: 1, reach: 'Très courte', damage: 'BF+2', qualities: 'Bouclier 2, Défensive' }
      : { name: '', group: '', enc: 1, reach: 'Moyenne', damage: 'BF+4', qualities: '' });
    const parsed = R.parseQualities(w.qualities);
    const chip = (q) => {
      const cur = parsed.known.find((k) => k.q === q) || (q.name === 'Magique' && w.magic ? {} : null);
      return `<label class="q-chip ${q.kind === 'atout' ? 'pro' : 'con'}" title="${esc(q.desc)}">
        <input type="checkbox" name="q" value="${esc(q.name)}" ${cur ? 'checked' : ''} hidden>${esc(q.name)}${q.auto ? ' ⚙' : ''}
        ${q.rated ? `<input type="number" inputmode="numeric" name="qr_${esc(q.name)}" value="${cur?.rating ?? ''}" placeholder="n" class="q-rate">` : ''}</label>`;
    };
    const combatSkills = c.skills.filter((sk) => /^(corps a corps|projectiles)/.test(R.norm(sk.name)))
      .sort((a, b) => R.skillLabel(a).localeCompare(R.skillLabel(b), 'fr'));
    const pros = R.WEAPON_QUALITIES.filter((q) => q.kind === 'atout');
    const cons = R.WEAPON_QUALITIES.filter((q) => q.kind === 'défaut');
    // l'ancien champ « Autres atouts / défauts » est repris : « +10 Focalisation » devient un effet, le reste un rappel
    const fromOther = parsed.other.map((t) => ({ t, e: R.effectFromText(c, t) }));
    const mg = magicEditor(c, w, { weapon: true, effects: fromOther.filter((x) => x.e).map((x) => x.e), notes: fromOther.filter((x) => !x.e).map((x) => x.t) });
    openDialog({
      title: i >= 0 ? w.name : 'Arme',
      body: `<div class="fields">${F.text('name', 'Nom', w.name, 'full', 'autofocus')}${F.text('group', 'Groupe', w.group, '', 'placeholder="Base, Escrime, Arc…"')}${F.num('enc', 'Enc', w.enc)}
        ${F.text('reach', 'Allonge / Portée', w.reach, '', 'placeholder="Moyenne, ou 50"')}${F.text('damage', 'Dégâts', w.damage, '', 'placeholder="BF+4"')}
        <div class="field full"><label>Compétence utilisée</label>
          <select name="skillId">
            <option value="">Automatique (d'après le groupe)</option>
            ${combatSkills.map((sk) => `<option value="${sk.id}" ${sk.id === w.skillId ? 'selected' : ''}>${esc(R.skillLabel(sk))} — ${R.skillValue(c, sk)}${sk.basic || +sk.advances > 0 ? '' : ' (non formé)'}</option>`).join('')}
            <option value="__new">Nouvelle spécialité…</option>
          </select>
          <div class="row" id="newSkill" hidden style="margin-top:6px">
            <select name="newKind" style="flex:1"><option value="Corps à corps">Corps à corps (CC)</option><option value="Projectiles">Projectiles (CT)</option></select>
            <input name="newSpec" placeholder="Spécialité, ex. Escrime, Arc" style="flex:1.4">
          </div>
          <div class="small muted" id="autoSkill" style="margin-top:4px"></div>
        </div></div>
        <div class="flabel">Atouts</div><div class="q-chips">${pros.map(chip).join('')}</div>
        <div class="flabel" style="margin-top:8px">Défauts</div><div class="q-chips">${cons.map(chip).join('')}</div>
        <div class="q-help">Touche une pastille pour la cocher et voir son effet.</div>
        <p class="small muted" style="margin:0">⚙ = effet appliqué automatiquement par le lanceur de dés. Les autres s'affichent en rappel.</p>${mg.html}`,
      onOpen: (f) => {
        wireQualityHelp(f, R.WEAPON_QUALITIES); mg.wire(f);
        const upd = () => {
          f.querySelector('#newSkill').hidden = f.skillId.value !== '__new';
          const auto = R.weaponSkill(c, { ...w, skillId: null, group: f.group.value, reach: f.reach.value });
          f.querySelector('#autoSkill').textContent = f.skillId.value ? '' : `Automatique : ${auto.label} (${auto.value})`;
        };
        f.skillId.addEventListener('change', upd); f.group.addEventListener('input', upd); f.reach.addEventListener('input', upd); upd();
      },
      actions: [
        ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.weapons.splice(i, 1); commit(); } }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const sel = [...f.querySelectorAll('[name=q]:checked')].map((x) => {
            const r = f.querySelector(`[name="qr_${x.value}"]`)?.value;
            return r ? `${x.value} ${r}` : x.value;
          });
          // Compétence : existante, nouvelle spécialité (créée à 0 augmentation), ou automatique
          let skillId = f.skillId.value || null;
          if (skillId === '__new') {
            const kind = f.newKind.value; const spec = f.newSpec.value.trim();
            if (!spec) { toast('Indique la spécialité (ex. Escrime)'); return false; }
            let sk = c.skills.find((x) => R.norm(x.name) === R.norm(kind) && R.norm(x.spec) === R.norm(spec));
            if (!sk) { sk = { id: R.uid(), name: kind, spec, char: kind === 'Projectiles' ? 'CT' : 'CC', advances: 0, basic: false }; c.skills.push(sk); toast(`Compétence ${kind} (${spec}) ajoutée à ta fiche`); }
            skillId = sk.id;
          }
          w.skillId = skillId;
          Object.assign(w, {
            name: f.name.value.trim() || 'Arme', group: f.group.value.trim(), enc: num(f.enc.value),
            reach: f.reach.value.trim(), damage: f.damage.value.trim(), qualities: sel.join(', '),
          });
          mg.save(f);
          if (i < 0) c.weapons.push(w);
          commit();
        } },
      ],
    });
  },
  editArmour(el) {
    const c = C(); const i = +el.dataset.i; const a = c.armour[i] || { name: '', locations: [], enc: 1, ap: 1, qualities: '', equipped: true };
    const parsedA = R.parseQualities(a.qualities, R.ARMOUR_QUALITIES);
    const mg = magicEditor(c, a, { armour: true });
    openDialog({
      title: i >= 0 ? a.name : 'Pièce d\'armure',
      body: `<div class="fields">${F.text('name', 'Nom', a.name, 'full', 'autofocus')}${F.num('ap', 'PA', a.ap)}${F.num('enc', 'Enc', a.enc)}
        <div class="field full"><label>Localisations</label><div class="row">${R.LOCATIONS.map((l) => `<label class="chip"><input type="checkbox" name="loc" value="${l.key}" ${a.locations.includes(l.key) ? 'checked' : ''} hidden>${l.name}</label>`).join('')}</div></div>
        </div>
        <div class="flabel">Atouts et défauts</div>
        <div class="q-chips">${R.ARMOUR_QUALITIES.map((q) => `<label class="q-chip ${q.kind === 'atout' ? 'pro' : 'con'}" title="${esc(q.desc)}"><input type="checkbox" name="aq" value="${esc(q.name)}" ${parsedA.known.some((k) => k.q === q) ? 'checked' : ''} hidden>${esc(q.name)}</label>`).join('')}</div>
        <div class="q-help">Touche une pastille pour la cocher et voir son effet.</div>
        ${F.text('other', 'Autres', parsedA.other.join(', '), 'full', 'placeholder="séparés par des virgules"')}${mg.html}`,
      onOpen: (f) => { wireQualityHelp(f, R.ARMOUR_QUALITIES); mg.wire(f); },
      actions: [
        ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.armour.splice(i, 1); commit(); } }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          Object.assign(a, { name: f.name.value.trim() || 'Armure', ap: num(f.ap.value), enc: num(f.enc.value), qualities: [...[...f.querySelectorAll('[name=aq]:checked')].map((x) => x.value), ...f.other.value.split(',').map((x) => x.trim()).filter(Boolean)].join(', '), locations: [...f.querySelectorAll('[name=loc]:checked')].map((x) => x.value) });
          mg.save(f);
          if (i < 0) c.armour.push(a);
          commit();
        } },
      ],
    });
  },
  toggleEquip(el) { const a = C().armour[+el.dataset.i]; a.equipped = !a.equipped; commit(); },
  // Objet du Sac, éventuellement magique avec des effets (+10 Dex, +20 Corps à corps…) comptés partout tant qu'il est actif
  editItem(el) {
    const c = C(); const i = +el.dataset.i;
    const it = c.items[i] || { name: '', qty: 1, enc: 0, notes: '' };
    const mg = magicEditor(c, it, { magicLabel: 'Objet magique' });
    openDialog({
      title: i >= 0 ? it.name || 'Objet' : 'Objet',
      body: `<div class="fields">${F.text('name', 'Nom', it.name, 'full', 'autofocus')}${F.num('qty', 'Quantité', it.qty ?? 1)}${F.num('enc', 'Enc (unité)', it.enc)}${F.text('notes', 'Notes', it.notes, 'full')}</div>${mg.html}`,
      onOpen: mg.wire,
      actions: [
        ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.items.splice(i, 1); commit(); } }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          Object.assign(it, { name: f.name.value.trim() || 'Objet', qty: num(f.qty.value), enc: num(f.enc.value), notes: f.notes.value.trim() });
          mg.save(f);
          if (i < 0) c.items.push(it);
          commit();
        } },
      ],
    });
  },
  weaponDrawer(el) {
    const i = +el.dataset.i; ui.openWeapons = ui.openWeapons || {};
    if (ui.openWeapons[i]) delete ui.openWeapons[i]; else ui.openWeapons[i] = true;
    render();
  },
  toggleItemMagic(el) {
    const it = C()[el.dataset.k || 'items']?.[+el.dataset.i];
    if (!it) return;
    if (it.magicOff) delete it.magicOff; else it.magicOff = true;
    commit();
  },
  qty(el) {
    const c = C(); const it = c.items[+el.dataset.i];
    it.qty = (it.qty ?? 1) + +el.dataset.d;
    if (it.qty <= 0) { confirmDialog('Retirer l\'objet ?', `Plus de « ${esc(it.name)} » dans le sac.`, 'Retirer', () => { c.items.splice(+el.dataset.i, 1); commit(); }); it.qty = 1; return; }
    commit();
  },
  editSpell(el) {
    const c = C(); const i = +el.dataset.i;
    const s = c.spells[i] || { name: '', lore: '', cn: '', range: '', target: '', duration: '', effect: '' };
    const keys = ['lore', 'cn', 'range', 'target', 'duration'];
    const fx0 = R.spellEffects(s);
    // Statut grimoire / appris : choisi à l'ajout, ou modifiable en mode libre (sinon on passe par l'XP)
    const canSetStatus = i < 0 || isFree();
    const learnedNow = i < 0 ? isFree() : R.spellLearned(s);
    const statusField = canSetStatus ? `<div class="field full"><label>Statut (sorts, pas les prières)</label><select name="learned">
        <option value="0" ${learnedNow ? '' : 'selected'}>Dans le grimoire, pas encore appris</option>
        <option value="1" ${learnedNow ? 'selected' : ''}>Déjà appris (sans dépenser d’XP)</option></select></div>` : '';
    openDialog({
      title: i >= 0 ? s.name : 'Sort / prière',
      body: `<div class="fields">
        <div class="field full"><label>Nom</label><input name="name" list="spellNames" value="${esc(s.name)}" autocomplete="off" autofocus placeholder="Tape pour chercher dans la bibliothèque"></div>
        <datalist id="spellNames">${store.spells().map((x) => `<option value="${esc(x.name)}">${esc(x.lore || '')}</option>`).join('')}</datalist>
        <div class="full" id="spellHint"></div>
        ${F.text('lore', 'Tradition', s.lore || '', 'full')}${F.text('cn', 'NI', s.cn)}${F.text('range', 'Portée', s.range)}
        ${F.text('target', 'Cible', s.target)}${F.text('duration', 'Durée', s.duration)}${F.area('effect', 'Effets', s.effect)}
        <div class="flabel full">Effets calculés <span class="muted small">(devinés dans le texte, modifiables ; vide = aucun)</span></div>
        ${F.text('fxMissile', 'Projectile magique : dégâts +', fx0.missile ?? '', '', 'inputmode="numeric" placeholder="ex. 12"')}${F.text('fxHeal', 'Soin (dés)', fx0.heal || '', '', 'placeholder="ex. 1d10"')}${F.text('fxAp', 'PA gagnés (partout)', fx0.ap || '', '', 'inputmode="numeric"')}
        ${statusField}
      </div>`,
      onOpen: (f) => {
        const upd = () => {
          const lib = store.findSpell(f.name.value);
          f.querySelector('#spellHint').innerHTML = lib && R.norm(lib.name) === R.norm(f.name.value) && i < 0
            ? '<p class="small muted" style="margin:0 0 8px">📚 Rempli depuis la bibliothèque.</p>' : '';
          if (!lib || i >= 0) return;
          for (const k of keys) f[k].value = lib[k] || '';
          f.effect.value = lib.desc || '';
          autoFx();
        };
        // Tant qu'on ne les a pas touchés, les effets calculés suivent le texte des effets
        let touched = !!s.fx;
        const autoFx = () => {
          if (touched) return;
          const fx = R.spellEffects({ effect: f.effect.value });
          f.fxMissile.value = fx.missile ?? ''; f.fxHeal.value = fx.heal || ''; f.fxAp.value = fx.ap || '';
        };
        [f.fxMissile, f.fxHeal, f.fxAp].forEach((x) => x.addEventListener('input', () => { touched = true; }));
        f.effect.addEventListener('input', autoFx);
        f.name.oninput = upd;
      },
      actions: [
        ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
          const del = () => { c.spells.splice(i, 1); commit(); };
          // Règles de la table : un sort appris ne s'oublie pas, on ne l'enlève que pour corriger une erreur
          if (R.houseMagic(c) && R.spellKind(s) === 'arcane' && R.spellLearned(s)) {
            confirmDialog('Supprimer ce sort appris ?', `Un sort appris ne s’oublie pas : supprime « ${esc(s.name)} » seulement pour corriger une erreur. L’XP n’est pas rendue (annule-la dans l’historique de l’XP si besoin).`, 'Supprimer', del);
            return false;
          }
          del();
        } }, 'spacer'] : []),
        cancel,
        { label: 'Enregistrer', primary: true, onClick: (f) => {
          const lib = store.findSpell(f.name.value);
          s.name = (lib && R.norm(lib.name) === R.norm(f.name.value) ? lib.name : f.name.value.trim()) || 'Sort';
          for (const k of keys) s[k] = f[k].value.trim();
          s.effect = f.effect.value.trim();
          // Effets : gardés tels quels s'ils diffèrent de ce que le texte donne, sinon recalculés à chaque fois
          const fx = { missile: f.fxMissile.value.trim().replace(/^\+/, ''), heal: f.fxHeal.value.trim(), ap: f.fxAp.value.trim().replace(/^\+/, '') };
          const auto = R.spellEffects({ effect: s.effect });
          const same = String(auto.missile ?? '') === fx.missile && (auto.heal || '') === fx.heal.replace(/\s+/g, '').toLowerCase() && String(auto.ap || '') === fx.ap;
          if (same) { delete s.fx; delete s.missile; delete s.heal; delete s.ap; } else Object.assign(s, { fx: true }, fx);
          if (canSetStatus) s.learned = f.learned.value === '1';
          if (i < 0) c.spells.push(s);
          commit();
        } },
      ],
    });
  },
  libTab(el) { ui.libTab = el.dataset.t; ui.libSearch = ''; render(); },
  openSpellInfo(el) {
    const s = store.spells().find((x) => x.id === el.dataset.id);
    if (!s) return;
    const c = C();
    const mineIdx = c.spells.findIndex((x) => R.norm(x.name) === R.norm(s.name));
    const mine = c.spells[mineIdx];
    const kind = R.spellKind(s);
    const cost = R.spellCost(c, kind);
    const warn = kind !== 'prayer' && !(mine && R.spellLearned(mine)) && R.spellWarning(c, s);
    const add = (learned) => {
      c.spells.push({ name: s.name, lore: s.lore, cn: s.cn, range: s.range, target: s.target, duration: s.duration, effect: s.desc, learned });
      return c.spells.length - 1;
    };
    const full = !(mine && R.spellLearned(mine)) && arcaneFull(c, s)
      ? ` Plafond atteint (${R.learnedCount(c, 'arcane')}/${R.arcaneCap(c)}) : monte Magie des Arcanes pour l’apprendre, ou lance-le depuis le grimoire (NI doublé).` : '';
    const status = (!mine ? (kind === 'prayer' ? '' : `Coût pour l’apprendre : <b>${cost} XP</b>.`)
      : R.spellLearned(mine) ? `${esc(c.name)} connaît déjà ce sort.` : `Dans le grimoire de ${esc(c.name)}, pas encore appris (${cost} XP).`) + full;
    const actions = [];
    if (kind === 'prayer') {
      if (!mine) actions.push({ label: 'Ajouter à mon personnage', primary: true, onClick: () => { add(true); commit(); toast(`${s.name} ajouté`); } });
    } else {
      if (!mine) actions.push({ label: 'Noter dans le grimoire', primary: !ui.levelUp && !isFree(), onClick: () => { add(false); commit(); toast(`${s.name} noté dans le grimoire`); } });
      if (!mine && isFree()) actions.push({ label: 'Déjà appris', primary: true, onClick: () => { add(true); commit(); toast(`${s.name} ajouté aux sorts appris`); } });
      if (!(mine && R.spellLearned(mine)) && ui.levelUp && cost <= avail(c) && !arcaneFull(c, s)) {
        actions.push({ label: `Apprendre · ${cost} XP`, primary: true, onClick: () => {
          const i = mine ? mineIdx : add(false);
          return A.learnSpell({ dataset: { i } }) === 'dialog' ? false : undefined;
        } });
      }
    }
    openDialog({
      title: s.name,
      body: `<p class="small muted" style="margin-top:0">${esc(s.lore || '')}${s.cn !== '' ? ` · NI ${esc(s.cn)}` : ''}</p>
        <p class="small">${spellMeta(c, s).map(esc).join('<br>')}</p>
        <p>${esc(s.desc || '')}</p>
        ${status ? `<p class="small muted">${status}</p>` : ''}
        ${warn ? `<p class="small spell-warn">⚠ ${esc(warn)}</p>` : ''}`,
      actions: [
        ...(store.canEditCareer(s) ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { store.removeSpell(s.id); render(); } }, 'spacer'] : []),
        { label: 'Fermer', cls: 'ghost' },
        ...actions,
      ],
    });
  },

  // --- Carrière ---
  editCareer() {
    const c = C(); const k = c.career;
    let shown = R.careerLevel(c);
    const mine = store.findCareer(k.name);
    const shareDefault = !mine || store.canEditCareer(mine);
    const panel = (n) => {
      const L = k.levels[n - 1];
      return `<div data-panel="${n}" ${n === shown ? '' : 'hidden'}>
        <div class="fields">${F.text(`title${n}`, `Titre (échelon ${n})`, L.title)}${F.text(`status${n}`, 'Statut', L.status, '', 'placeholder="ex. Bronze 2"')}</div>
        <div class="flabel">Caractéristiques augmentables à cet échelon</div>
        <div class="char-chips" style="margin:6px 0 10px">${R.CHARS.map((ch) => `<label class="chip" style="text-align:center"><input type="checkbox" name="chars${n}" value="${ch.key}" ${L.chars.includes(ch.key) ? 'checked' : ''} hidden>${ch.key}</label>`).join('')}</div>
        ${F.area(`skills${n}`, 'Compétences (une par ligne)', L.skills.join('\n'))}
        ${F.area(`talents${n}`, 'Talents (un par ligne)', L.talents.join('\n'))}
      </div>`;
    };
    openDialog({
      title: 'Schéma de carrière',
      body: `<div class="fields">${careerPickerFields(c.className, k.name)}${F.text('path', 'Schéma de carrière', k.path, 'full')}
        ${F.select('level', 'Échelon actuel', R.careerLevel(c), [1, 2, 3, 4], 'full')}</div>
        <div class="level-tabs">${[1, 2, 3, 4].map((n) => `<button type="button" class="chip ${n === shown ? 'on' : ''}" data-lt="${n}">Échelon ${n}</button>`).join('')}</div>
        ${[1, 2, 3, 4].map(panel).join('')}
        <p class="small muted">Recopie les éléments marqués pour chaque échelon dans ton livre. Ce qui figure aux échelons inférieurs reste « dans ta carrière ». Pour une compétence au choix, écris par exemple « Langue (au choix) ».</p>
        <label class="row small" style="margin-top:6px"><input type="checkbox" name="share" ${shareDefault ? 'checked' : ''} style="width:auto"> Enregistrer ce schéma dans la bibliothèque partagée avec mes camarades</label>`,
      onOpen: (f) => {
        f.querySelectorAll('[data-lt]').forEach((b) => b.onclick = () => {
          shown = +b.dataset.lt;
          f.querySelectorAll('[data-lt]').forEach((x) => x.classList.toggle('on', x === b));
          f.querySelectorAll('[data-panel]').forEach((p) => p.hidden = +p.dataset.panel !== shown);
        });
        wireCareerPicker(f, (tpl) => fillCareerForm(f, tpl));
      },
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
        k.name = f.name.value.trim(); k.path = f.path.value.trim(); k.level = +f.level.value;
        c.className = f.className.value.trim();
        const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
        for (let n = 1; n <= 4; n++) {
          Object.assign(k.levels[n - 1], {
            title: f[`title${n}`].value.trim(), status: f[`status${n}`].value.trim(),
            chars: [...f.querySelectorAll(`[name=chars${n}]:checked`)].map((x) => x.value),
            skills: lines(f[`skills${n}`].value), talents: lines(f[`talents${n}`].value),
          });
        }
        R.addCareerSkills(c);
        commit();
        if (f.share.checked && k.name && k.levels.some((l) => l.skills.length || l.talents.length || l.chars.length)) {
          const existing = store.findCareer(k.name);
          store.saveCareer({
            id: existing && store.canEditCareer(existing) ? existing.id : null,
            name: k.name, className: c.className, path: k.path, levels: JSON.parse(JSON.stringify(k.levels)),
          });
          toast(store.userUid ? 'Schéma partagé dans la bibliothèque' : 'Schéma enregistré (partagé dès que tu seras connecté)');
        }
      } }],
    });
  },
  openTalentInfo(el) {
    const t = store.talents().find((x) => x.id === el.dataset.id);
    if (!t) return;
    const c = C();
    const max = R.talentMax(c, t.max);
    const have = c.talents.find((x) => store.findTalent(x.name)?.id === t.id);
    openDialog({
      title: t.name,
      body: `${t.aliases?.length ? `<p class="small muted" style="margin-top:0">${esc(t.aliases.join(' · '))}</p>` : ''}
        <p class="small"><b>Max :</b> ${esc(t.max || '—')}${max != null ? ` (= ${max} pour ${esc(c.name)})` : ''}<br><b>Tests associés :</b> ${esc(t.tests || '—')}${t.sl ? '<br><b>+1 DR</b> aux tests associés' : ''}</p>
        <p>${esc(t.desc || '')}</p>
        ${have ? `<p class="small muted">${esc(c.name)} a ce talent (${have.times} fois).</p>` : ''}`,
      actions: [
        ...(store.canEditCareer(t) ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { store.removeTalent(t.id); render(); } }, 'spacer'] : []),
        { label: 'Fermer', cls: 'ghost' },
        ...(!have ? [{ label: ui.levelUp ? 'Acheter' : 'Ajouter à mon personnage', primary: true, onClick: () => {
          if (ui.levelUp) { setTimeout(() => { A.editTalent({ dataset: { i: '-1' } }); const f = dlg.querySelector('form'); f.name.value = t.name; f.name.dispatchEvent(new Event('input')); }, 50); return; }
          c.talents.push({ name: t.name, times: 1, desc: '' }); commit(); toast(`${t.name} ajouté`);
        } }] : []),
      ],
    });
  },
  openCareerTemplate(el) {
    const t = store.careers().find((x) => x.id === el.dataset.id);
    if (!t) return;
    const c = C();
    const mineT = store.canEditCareer(t);
    openDialog({
      title: t.name,
      body: `<p class="small muted">${esc(t.className || 'Classe non précisée')} · ${mineT ? 'ton schéma' : `partagé par ${esc(t.authorName || 'un camarade')}`}</p>
        ${t.levels.map((l, i) => `<h3>Échelon ${i + 1}${l.title ? ` — ${esc(l.title)}` : ''}${l.status ? ` <span class="muted">(${esc(l.status)})</span>` : ''}</h3>
          <div class="small">${l.chars.length ? `<b>Caract. :</b> ${l.chars.join(', ')}<br>` : ''}${l.skills.length ? `<b>Compétences :</b> ${esc(l.skills.join(', '))}<br>` : ''}${l.talents.length ? `<b>Talents :</b> ${esc(l.talents.join(', '))}` : ''}</div>`).join('')}`,
      actions: [
        ...(mineT ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { store.removeCareer(t.id); render(); toast('Schéma retiré de la bibliothèque'); } }, 'spacer'] : []),
        { label: 'Fermer', cls: 'ghost' },
        { label: 'Utiliser pour mon personnage', primary: true, onClick: () => {
          applyTemplate(c, t); commit(); toast(`Schéma « ${t.name} » appliqué`);
        } },
      ],
    });
  },
  nextLevel() {
    const c = C(); const lvl = R.careerLevel(c);
    const next = c.career.levels[lvl]?.title || `échelon ${lvl + 1}`;
    confirmDialog('Échelon suivant', `Devenir <b>${esc(next)}</b> pour ${R.LEVEL_UP_COST} XP ?`, 'Confirmer', () => {
      if (spend(c, R.LEVEL_UP_COST, `Échelon ${lvl + 1} : ${next}`, { type: 'level', prev: lvl, prevFree: c.freeTalent ?? null })) {
        c.career.level = lvl + 1;
        // Règles de la table : un talent offert en arrivant à l'échelon (de celui-ci ou d'un échelon plus bas)
        if (R.houseRules(c)) c.freeTalent = lvl + 1;
        const added = R.addCareerSkills(c); commit();
        toast(`Tu es maintenant ${next} !${added.length ? ` Nouvelles compétences : ${added.join(', ')}.` : ''}${R.houseRules(c) ? ' Un talent offert t’attend dans Progrès.' : ''}`);
      }
    });
  },
  changeCareer() {
    const c = C(); const p = R.careerProgress(c); const cost = R.careerChangeCost(p.complete);
    openDialog({
      title: 'Changer de carrière',
      body: `<div class="fields">${careerPickerFields('', '', 'Nouvelle carrière')}</div><div class="cost-line">Coût : <b>${cost} XP</b> ${p.complete ? '(échelon actuel terminé)' : '(échelon actuel non terminé)'}</div><p class="small muted">Si la carrière est dans la bibliothèque, son schéma est repris automatiquement. Tu pourras le vérifier ensuite.</p>`,
      onOpen: (f) => wireCareerPicker(f),
      actions: [cancel, { label: 'Changer', cls: 'gold', primary: true, onClick: (f) => {
        const name = f.name.value.trim();
        if (!name) { toast('Indique la nouvelle carrière'); return false; }
        const prev = JSON.parse(JSON.stringify(c.career));
        const prevClass = c.className;
        if (!spend(c, cost, `Nouvelle carrière : ${name}`, { type: 'career', prevCareer: prev, prevClass, prevFree: c.freeTalent ?? null })) return false;
        if (R.houseRules(c)) c.freeTalent = 1; // arrivée à l'échelon 1 de la nouvelle carrière : un talent offert
        c.careerHistory.push({ name: prev.name, level: R.careerLevel(c), title: prev.levels[R.careerLevel(c) - 1]?.title, className: prevClass });
        c.career = { name, level: 1, path: '', levels: [1, 2, 3, 4].map(() => ({ title: '', status: '', chars: [], skills: [], talents: [] })) };
        c.className = f.className.value.trim() || R.classOfCareer(name);
        const tpl = store.findCareer(name);
        if (tpl) applyTemplate(c, tpl);
        commit();
        setTimeout(() => A.editCareer(), 50);
      } }],
    });
  },

  // --- Personnages & menu ---
  characters() {
    const cur = C() || {};
    openDialog({
      title: 'Personnages',
      body: `<div class="char-list">${store.list().map((c) => `<button type="button" class="list-item ${c.id === cur.id ? 'current' : ''}" data-pick="${c.id}"><span class="crest" style="width:36px;height:36px;font-size:15px">${esc((c.name || '?').charAt(0).toUpperCase())}</span><span class="li-main"><div class="li-title">${esc(c.name)}</div><div class="li-sub">${esc([c.species, c.career.name].filter(Boolean).join(' · '))}</div></span>${c.id === cur.id ? icon('check') : ''}</button>`).join('')}</div>`,
      onOpen: (f) => f.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => { store.select(b.dataset.pick); dlg.close(); ui.levelUp = false; render(); }),
      actions: [{ label: 'Fermer', cls: 'ghost' }, { label: `${icon('plus')} Nouveau`, onClick: () => { setTimeout(A.newCharacter, 50); } }],
    });
  },
  newCharacter() {
    openDialog({
      title: 'Nouveau personnage',
      body: `${F.text('name', 'Nom', '', '', 'autofocus required')}${F.select('species', 'Race', 'Humain', Object.keys(R.SPECIES))}
        <div class="field"><label>Carrière</label>${careerSelect('', 'newCareer')}
          <input name="newCareerOther" placeholder="Nom de la carrière" autocomplete="off" hidden style="margin-top:6px"></div>
        <div class="field" id="newClassRow" hidden><label>Classe</label><div class="cls-auto" id="newClassAuto"></div>
          <div id="newClassManual" hidden>${classPicker('')}</div></div>
        <div id="newCareerHint"></div>
        <p class="small muted">Saisis ensuite tes caractéristiques initiales (onglet Fiche).</p>`,
      onOpen: (f) => {
        const upd = () => {
          const v = f.newCareer.value;
          const other = v === '__other';
          f.newCareerOther.hidden = !other;
          f.querySelector('#newClassRow').hidden = !v;
          f.querySelector('#newClassAuto').hidden = other;
          f.querySelector('#newClassManual').hidden = !other;
          if (!other) {
            f.className.value = classForCareer(v);
            f.querySelector('#newClassAuto').innerHTML = `${esc(f.className.value || '—')} <span class="small muted">(déduite de la carrière)</span>`;
          } else { f.className.value = ''; syncClassPick(f); f.newCareerOther.focus(); }
          const tpl = !other && v && store.findCareer(v);
          f.querySelector('#newCareerHint').innerHTML = tpl ? `<div class="cost-line">📚 Le schéma de « ${esc(tpl.name)} » sera chargé depuis la bibliothèque.</div>` : '';
        };
        f.newCareer.addEventListener('change', upd);
      },
      actions: [cancel, { label: 'Créer', primary: true, onClick: (f) => {
        const c = R.newCharacter(f.name.value.trim() || 'Nouveau personnage', f.species.value);
        const career = f.newCareer.value === '__other' ? f.newCareerOther.value.trim() : f.newCareer.value;
        if (career) {
          c.career.name = career;
          c.className = f.className.value.trim() || classForCareer(career);
          const tpl = store.findCareer(career);
          if (tpl) applyTemplate(c, tpl);
        }
        store.add(c); ui.tab = 'fiche'; ui.mode = 'libre'; render();
        toast(career ? `${c.name}, ${career}${c.className ? ` (${c.className})` : ''}` : `${c.name} créé`);
      } }],
    });
  },
  menu() {
    const st = store.status; const m = store.meta;
    openDialog({
      title: 'Menu',
      body: `<h3>${icon('cloud')} Sauvegarde en ligne</h3>
        <p class="small">État : <b>${esc(st.message || 'inactif')}</b>${m.lastSync ? `<br>Dernière synchro : ${new Date(m.lastSync).toLocaleString('fr-FR')}` : ''}${m.dirty ? '<br>Des modifications attendent d\'être envoyées.' : ''}</p>
        <details ${store.configured ? '' : 'open'} style="margin-bottom:10px"><summary class="small muted" style="cursor:pointer">Configuration Firebase</summary>
          <div class="field" style="margin-top:8px"><textarea name="fbconfig" placeholder="Colle ici le bloc firebaseConfig = { apiKey: ..., projectId: ... } (voir README)" style="font-family:monospace;font-size:13px">${m.firebase ? esc(JSON.stringify(m.firebase, null, 2)) : ''}</textarea></div>
        </details>
        <div class="row">
          <button type="button" class="btn small" data-m="connect">${store.userEmail ? 'Synchroniser maintenant' : 'Se connecter / créer un compte'}</button>
          ${store.userEmail ? '<button type="button" class="btn ghost small" data-m="disconnect">Se déconnecter</button>' : ''}
        </div>
        <h3>Sauvegarde</h3>
        <div class="row">
          <button type="button" class="btn ghost small" data-m="export">${icon('down')} Exporter (JSON)</button>
          <button type="button" class="btn ghost small" data-m="import">${icon('upload')} Importer</button>
          <input type="file" accept=".json,application/json" hidden id="importFile">
        </div>
        <h3>Ambiance</h3>
        <div class="row">
          <label class="row small" style="flex:1"><input type="checkbox" id="scareToggle" ${localStorage.getItem('whfrp4.scare') === 'off' ? '' : 'checked'} style="width:auto"> Effets quand la Corruption monte (Chaos) ou baisse (Sigmar)</label>
          <button type="button" class="btn ghost small" id="scareTry">Chaos</button>
          <button type="button" class="btn ghost small" id="purifyTry">Sigmar</button>
        </div>
        <div class="row">
          <label class="row small" style="flex:1"><input type="checkbox" id="soundToggle" ${snd.soundOn() ? 'checked' : ''} style="width:auto"> Son des dés</label>
          <button type="button" class="btn ghost small" id="soundTry">Écouter</button>
        </div>
        <div class="row">
          <label class="row small" style="flex:1"><input type="checkbox" id="dice3dToggle" ${D3.setting() ? 'checked' : ''} ${D3.supported() ? '' : 'disabled'} style="width:auto"> Dés 3D qui roulent sur l'écran${D3.supported() ? '' : ' (pas possible sur cet appareil)'}</label>
          <button type="button" class="btn ghost small" id="dice3dTry">Essayer</button>
          ${C() && D3.supported() ? '<button type="button" class="btn ghost small" id="diceLook">Mes dés</button>' : ''}
        </div>
        <h3>Stylet</h3>
        <label class="row small"><input type="checkbox" id="penGuard" ${pen.settings.guard ? 'checked' : ''} style="width:auto"> Ignorer la paume pendant que j’écris au stylet (le doigt remarche 2 secondes après)</label>
        <label class="row small"><input type="checkbox" id="penZone" ${pen.settings.zone ? 'checked' : ''} style="width:auto"> Toucher un champ avec le stylet l’ouvre en grand pour écrire</label>
        ${C() ? `<h3>Personnage</h3>
        <div class="row">
          <button type="button" class="btn ghost small" data-m="duplicate">Dupliquer</button>
          <button type="button" class="btn ghost small" style="color:var(--blood)" data-m="delete">${icon('trash')} Supprimer « ${esc(C().name)} »</button>
        </div>` : ''}`,
      onOpen: (f) => {
        const saveCfg = () => {
          const before = JSON.stringify(m.firebase);
          try { store.setFirebaseConfig(f.fbconfig.value); } catch (e) { toast(`Configuration invalide : ${e.message}`); return false; }
          if (before !== JSON.stringify(m.firebase) && before !== 'null') { toast('Configuration changée : l\'appli redémarre'); setTimeout(() => location.reload(), 800); return false; }
          return true;
        };
        f.querySelector('[data-m=connect]').onclick = async () => {
          if (!saveCfg()) return;
          dlg.close(); await store.sync({ interactive: true }); toast(store.status.message);
        };
        f.querySelector('[data-m=disconnect]')?.addEventListener('click', async () => { dlg.close(); await store.disconnect(); render(); });
        f.querySelector('[data-m=export]').onclick = () => {
          const blob = new Blob([store.exportAll()], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = `wfrp-personnages-${new Date().toISOString().slice(0, 10)}.json`; a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        };
        f.querySelector('#penGuard').onchange = (e) => { pen.settings.guard = e.target.checked; };
        f.querySelector('#penZone').onchange = (e) => { pen.settings.zone = e.target.checked; };
        f.querySelector('#soundToggle').onchange = (e) => { snd.setSound(e.target.checked); if (e.target.checked) { snd.rattle(2); setTimeout(() => snd.land(2), 180); } };
        f.querySelector('#dice3dToggle').onchange = (e) => { D3.setSetting(e.target.checked); };
        f.querySelector('#dice3dTry').onclick = () => {
          if (!D3.enabled()) { toast(D3.setting() ? 'Dés 3D impossibles ici (animations réduites par le système)' : "Active d'abord les dés 3D"); return; }
          const r = (n) => 1 + Math.floor(Math.random() * n);
          D3.roll([{ sides: 20, value: r(20) }, ...d100Of(r(100))], null, C()?.dice3d).catch(() => toast('Les dés 3D ne se chargent pas'));
        };
        f.querySelector('#diceLook')?.addEventListener('click', () => diceLookDialog(C()));
        f.querySelector('#soundTry').onclick = () => {
          if (!snd.soundOn()) { toast("Active d'abord le son"); return; }
          [0, 70, 150, 250, 380].forEach((t) => setTimeout(() => snd.rattle(2), t));
          setTimeout(() => snd.land(2), 560);
        };
        f.querySelector('#scareToggle').onchange = (e) => { localStorage.setItem('whfrp4.scare', e.target.checked ? 'on' : 'off'); };
        f.querySelector('#scareTry').onclick = () => {
          if (!f.querySelector('#scareToggle').checked) { toast("Active d'abord l'effet"); return; }
          if (!C()) { toast('Crée d’abord un personnage'); return; }
          dlg.close(); corruptionScare(C());
        };
        f.querySelector('#purifyTry').onclick = () => {
          if (!f.querySelector('#scareToggle').checked) { toast("Active d'abord l'effet"); return; }
          if (!C()) { toast('Crée d’abord un personnage'); return; }
          dlg.close(); purifyEffect(C());
        };
        const file = f.querySelector('#importFile');
        f.querySelector('[data-m=import]').onclick = () => file.click();
        file.onchange = async () => {
          try {
            const n = store.importAll(await file.files[0].text());
            dlg.close(); render();
            toast(n?.careers != null ? `${n.careers} carrière(s) ajoutée(s) à la bibliothèque`
              : n?.talents != null ? `${n.talents} talent(s) ajouté(s) à la bibliothèque`
              : n?.spells != null ? `${n.spells} sort(s) ajouté(s) à la bibliothèque`
              : n?.miscasts != null ? `Tables d’incidents : ${n.miscasts} ligne(s) sur cet appareil`
              : `${n} personnage(s) importé(s)${importSpellsNote()}`);
          } catch { toast('Fichier invalide'); }
        };
        if (f.querySelector('[data-m=duplicate]')) f.querySelector('[data-m=duplicate]').onclick = () => {
          const copy = JSON.parse(JSON.stringify(C())); copy.id = R.uid(); copy.name += ' (copie)'; copy.updatedAt = Date.now();
          store.add(copy); dlg.close(); render(); toast('Personnage dupliqué');
        };
        if (f.querySelector('[data-m=delete]')) f.querySelector('[data-m=delete]').onclick = () => {
          const c = C();
          setTimeout(() => confirmDialog('Supprimer le personnage ?', `« ${esc(c.name)} » sera supprimé sur tous tes appareils. Pense à l'exporter avant si tu veux le garder.`, 'Supprimer', () => { store.remove(c.id); render(); }), 50);
          dlg.close();
        };
      },
      actions: [{ label: 'Fermer', cls: 'ghost' }],
    });
  },
  async syncNow() {
    if (!store.configured) { A.menu(); toast('Configure d\'abord la sauvegarde en ligne'); return; }
    await store.sync({ interactive: true });
    toast(store.status.message);
  },
};

// ---------- Effet de corruption (« jumpscare ») ----------
const WHISPERS = [
  'Les Dieux Sombres ont entendu ton nom…', 'Quelque chose remue sous ta peau…',
  'Le Warp murmure, et tu écoutes…', 'Une voix rit au fond de ton crâne…',
  'Tes rêves ont le goût de la cendre…', 'Tes ombres ne te suivent plus tout à fait…',
];

function scareSound(level) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const dur = 3.2;
    const vol = 0.55 + level * 0.07;

    // Réverbération de caverne : réponse impulsionnelle faite de bruit qui s'éteint
    const rev = ctx.createConvolver();
    const ir = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    rev.buffer = ir;
    const out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination);
    const wet = ctx.createGain(); wet.gain.value = 0.7; rev.connect(wet); wet.connect(out);
    const bus = ctx.createGain(); bus.connect(out); bus.connect(rev);

    // Distorsion légère pour salir le son
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3); }
    shaper.curve = curve; shaper.connect(bus);

    const env = (node, a, peak, hold, rel) => {
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(peak, t + a);
      node.gain.setValueAtTime(peak, t + a + hold);
      node.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
    };

    // 1. Impact : sinus grave qui plonge + claquement de bruit
    const boom = ctx.createOscillator(); boom.type = 'sine';
    boom.frequency.setValueAtTime(90, t); boom.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    const boomG = ctx.createGain(); env(boomG, 0.005, 1.2, 0.05, 1.4);
    boom.connect(boomG); boomG.connect(shaper); boom.start(t); boom.stop(t + dur);

    // 2. Accord dissonant (demi-tons et triton), cordes grinçantes filtrées qui s'ouvrent
    const drone = ctx.createBiquadFilter(); drone.type = 'lowpass';
    drone.frequency.setValueAtTime(300, t); drone.frequency.exponentialRampToValueAtTime(2400, t + 2.2);
    drone.Q.value = 6; drone.connect(bus);
    const droneG = ctx.createGain(); env(droneG, 0.6, 0.22, 1.2, 1.3); droneG.connect(drone);
    for (const f of [110, 116.5, 155.6, 164.8, 233]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5 + Math.random() * 3;
      const lfoG = ctx.createGain(); lfoG.gain.value = f * 0.012; lfo.connect(lfoG); lfoG.connect(o.frequency);
      o.connect(droneG); o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
    }

    // 3. Crissement métallique : modulation de fréquence aiguë qui glisse, avec vibrato
    const car = ctx.createOscillator(); car.type = 'triangle';
    car.frequency.setValueAtTime(1800, t + 0.15); car.frequency.exponentialRampToValueAtTime(2900, t + 0.9);
    car.frequency.exponentialRampToValueAtTime(900, t + 2.4);
    const mod = ctx.createOscillator(); mod.frequency.value = 437;
    const modG = ctx.createGain(); modG.gain.value = 900; mod.connect(modG); modG.connect(car.frequency);
    const vib = ctx.createOscillator(); vib.frequency.value = 9;
    const vibG = ctx.createGain(); vibG.gain.value = 60; vib.connect(vibG); vibG.connect(car.frequency);
    const scrG = ctx.createGain();
    scrG.gain.setValueAtTime(0.0001, t); scrG.gain.setValueAtTime(0.0001, t + 0.15);
    scrG.gain.exponentialRampToValueAtTime(0.09, t + 0.4); scrG.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    car.connect(scrG); scrG.connect(bus);
    [car, mod, vib].forEach((o) => { o.start(t); o.stop(t + dur); });

    // 4. Souffle chuchoté qui palpite
    const nbuf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const nd = nbuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 3;
    const nG = ctx.createGain(); env(nG, 0.3, 0.25, 1.4, 1.2);
    const trem = ctx.createOscillator(); trem.frequency.value = 6;
    const tremG = ctx.createGain(); tremG.gain.value = 0.15; trem.connect(tremG); tremG.connect(nG.gain);
    noise.connect(bp); bp.connect(nG); nG.connect(bus);
    noise.start(t); trem.start(t); trem.stop(t + dur);

    setTimeout(() => ctx.close(), (dur + 3) * 1000);
  } catch { /* pas de son disponible */ }
}

function corruptionScare(c) {
  if (localStorage.getItem('whfrp4.scare') === 'off') return;
  const level = Math.min(5, +c.corruption || 1);
  const over = (+c.corruption || 0) > R.corruptionMax(c);
  const gentle = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('scare')?.remove();
  const el = document.createElement('div');
  el.id = 'scare';
  el.className = `scare ${gentle ? 'gentle' : ''} lvl${level}`;
  el.innerHTML = `<img class="scare-img" src="img/chaos.webp" alt="">
    <div class="scare-text">${over ? '<b>Test de mutation !</b>' : esc(WHISPERS[Math.floor(Math.random() * WHISPERS.length)])}</div>
    <div class="scare-count">Corruption ${c.corruption} / ${R.corruptionMax(c)}</div>`;
  document.body.appendChild(el);
  if (!gentle) { scareSound(level); navigator.vibrate?.([90, 40, 160, 40, 60 * level]); }
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 400); };
  el.addEventListener('click', close);
  setTimeout(close, over ? 3600 : 2600);
}

// ---------- Effet de purification (la Corruption baisse) ----------
const BLESSINGS = [
  'Une lumière chasse les ténèbres…', 'Ton âme s\'allège d\'un poids ancien…',
  'Le marteau du Dieu-Roi veille sur toi…', 'Les ombres reculent devant ta foi…',
  'Une chaleur dorée apaise ton esprit…', 'Le murmure se tait. Enfin.',
];

function angelicSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const dur = 4.2;
    // Réverbération de cathédrale : longue et douce
    const rev = ctx.createConvolver();
    const ir = ctx.createBuffer(2, ctx.sampleRate * 4.5, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    }
    rev.buffer = ir;
    const out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
    const wet = ctx.createGain(); wet.gain.value = 0.9; rev.connect(wet); wet.connect(out);
    const bus = ctx.createGain(); bus.gain.value = 0.6; bus.connect(out); bus.connect(rev);

    // Chœur : accord de ré majeur (avec la neuvième), voix douces légèrement désaccordées et vibrato
    const choirF = ctx.createBiquadFilter(); choirF.type = 'lowpass'; choirF.frequency.value = 2200; choirF.connect(bus);
    const choirG = ctx.createGain();
    choirG.gain.setValueAtTime(0.0001, t);
    choirG.gain.exponentialRampToValueAtTime(0.16, t + 1.2);
    choirG.gain.setValueAtTime(0.16, t + 2.4);
    choirG.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    choirG.connect(choirF);
    for (const f of [146.8, 220, 293.7, 370, 440, 659.3]) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
        const vib = ctx.createOscillator(); vib.frequency.value = 4.5 + Math.random();
        const vibG = ctx.createGain(); vibG.gain.value = f * 0.006; vib.connect(vibG); vibG.connect(o.frequency);
        o.connect(choirG); o.start(t); vib.start(t); o.stop(t + dur); vib.stop(t + dur);
      }
    }
    // « Aaah » : formant de voyelle sur le chœur
    const formant = ctx.createBiquadFilter(); formant.type = 'peaking'; formant.frequency.value = 800; formant.gain.value = 8; formant.Q.value = 2;
    choirF.disconnect(); choirF.connect(formant); formant.connect(bus);

    // Clochettes cristallines : arpège montant qui scintille
    [1174.7, 1480, 1760, 2349.3, 2960].forEach((f, i) => {
      const st = t + 0.35 + i * 0.22;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.76;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.12, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 2);
      const g2 = ctx.createGain(); g2.gain.value = 0.3;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
      o.start(st); o2.start(st); o.stop(st + 2.1); o2.stop(st + 2.1);
    });
    setTimeout(() => ctx.close(), (dur + 4.5) * 1000);
  } catch { /* pas de son disponible */ }
}

function purifyEffect(c) {
  if (localStorage.getItem('whfrp4.scare') === 'off') return;
  const gentle = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('scare')?.remove();
  const el = document.createElement('div');
  el.id = 'scare';
  el.className = `scare holy ${gentle ? 'gentle' : ''}`;
  el.innerHTML = `<img class="scare-img" src="img/sigmar.webp" alt="">
    <div class="holy-light"></div>
    <div class="scare-text">${esc(BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)])}</div>
    <div class="scare-count">Corruption ${c.corruption} / ${R.corruptionMax(c)}</div>`;
  document.body.appendChild(el);
  if (!gentle) angelicSound();
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 500); };
  el.addEventListener('click', close);
  setTimeout(close, 3400);
}

// ---------- Dés dessinés selon leur forme (comme dans l'appli Dragonbane) ----------
// D4 triangle, D6 carré, D8 losange, D10 cerf-volant, D12 pentagone, D20 hexagone avec son triangle central. Les autres : rond.
const DIE_SHAPES = {
  4: { face: '<polygon points="50,6 96,90 4,90"/>' },
  6: { face: '<rect x="10" y="10" width="80" height="80" rx="12"/>', edge: '<path d="M22 22h56v56H22z"/>' },
  8: { face: '<polygon points="50,4 95,50 50,96 5,50"/>', edge: '<path d="M5 50H95"/>' },
  10: { face: '<polygon points="50,4 95,36 95,54 50,96 5,54 5,36"/>', edge: '<path d="M50 4 26 58 50 72 74 58Z M26 58 5 54 M74 58 95 54 M50 72V96 M26 58 5 36 M74 58 95 36"/>' },
  12: { face: '<polygon points="50,6 94,38 77,91 23,91 6,38"/>', edge: '<polygon points="50,24 74,42 65,72 35,72 26,42"/>' },
  20: { face: '<polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/>',
    edge: '<path d="M50 26 79 70H21z M50 26V4 M50 26 90 27 M50 26 10 27 M79 70 90 27 M79 70 90 73 M79 70 50 96 M21 70 50 96 M21 70 10 73 M21 70 10 27"/>' },
};
const dieSvg = (f) => {
  const sh = DIE_SHAPES[f] || { face: '<circle cx="50" cy="50" r="44"/>' };
  return `<svg class="die-shape" viewBox="0 0 100 100" aria-hidden="true"><g class="face">${sh.face}</g>${sh.edge ? `<g class="edge">${sh.edge}</g>` : ''}</svg>`;
};
// Un dé : sa forme et sa valeur. data-min / data-max : les nombres qui défilent pendant qu'il roule.
const dieEl = (f, v, cls = '', min = 1, max = f) => `<span class="die d${f} ${cls}" title="d${f}">${dieSvg(f)}<b data-min="${min}" data-max="${max}">${v}</b></span>`;
// d100 = deux d10 : les dizaines puis les unités (00 = 100)
const d100Dice = (n, cls = '') => {
  const v = n == null ? null : n % 100;
  return `<div class="dice pct ${cls}">${dieEl(10, v == null ? '?' : Math.floor(v / 10), 'tens', 0, 9)}${dieEl(10, v == null ? '?' : v % 10, '', 0, 9)}</div>`;
};

// ---------- Mes dés : l'apparence des dés 3D du personnage (jeu prêt à l'emploi, matière, couleurs) ----------
function diceLookDialog(c) {
  const look = { ...(c.dice3d || D3.defaultLook()) };
  delete look.name;
  const swatch = (x) => (x.body ? `linear-gradient(135deg, ${x.body} 58%, ${x.ink} 58%)` : 'conic-gradient(#7d1616 0 25%, #c99a3e 0 50%, #2f5d7c 0 75%, #2f6b46 0)');
  let pv = null;
  openDialog({
    title: 'Mes dés',
    body: `<p class="small muted" style="margin-top:0">Les dés 3D de ${esc(c.name)}, sur tous ses appareils.</p>
      <canvas class="d3-preview" aria-label="Aperçu des dés"></canvas>
      <div class="d3-sets">${D3.SETS.map((x) => `<button type="button" class="d3-set" data-set="${x.set}"><i style="background:${swatch(x)}"></i>${esc(x.name)}</button>`).join('')}</div>
      <div class="d3-opts">
        <label class="field">Matière <select name="mat">${Object.entries(D3.MATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label class="d3-color">Dé <input type="color" name="body"></label>
        <label class="d3-color">Chiffres <input type="color" name="ink"></label>
      </div>
      <label class="row small"><input type="checkbox" name="glow" style="width:auto"> Chiffres lumineux</label>
      <label class="row small"><input type="checkbox" name="tensOn" style="width:auto"> Dizaines du d100 d'une autre couleur</label>
      <div class="d3-opts" id="tensRow">
        <label class="d3-color">Dé des dizaines <input type="color" name="tensBody"></label>
        <label class="d3-color">Chiffres <input type="color" name="tensInk"></label>
      </div>`,
    actions: [cancel, 'spacer',
      { label: 'Essayer', cls: 'ghost', onClick: () => {
        if (!D3.enabled()) { toast(D3.setting() ? 'Dés 3D impossibles ici (animations réduites par le système)' : "Active d'abord les dés 3D dans le menu"); return false; }
        const r = (n) => 1 + Math.floor(Math.random() * n);
        D3.roll([{ sides: 20, value: r(20) }, { sides: 6, value: r(6) }, ...d100Of(r(100))], null, { ...look }).catch(() => toast('Les dés 3D ne se chargent pas'));
        return false;
      } },
      { label: 'Enregistrer', primary: true, onClick: () => {
        c.dice3d = { ...look };
        commit(false);
        toast('Dés enregistrés');
      } }],
    onOpen: (f) => {
      const fill = () => {
        f.querySelectorAll('.d3-set').forEach((b) => b.classList.toggle('on', b.dataset.set === look.set));
        f.mat.value = look.mat;
        f.body.value = look.body || '#7d1616';
        f.ink.value = look.ink || '#f3e6cb';
        f.glow.checked = !!look.glow;
        f.tensOn.checked = !!look.tensBody;
        f.querySelector('#tensRow').hidden = !look.tensBody;
        f.tensBody.value = look.tensBody || '#c99a3e';
        f.tensInk.value = look.tensInk || look.ink || '#2a1407';
      };
      const changed = () => { pv?.set({ ...look }); fill(); };
      const custom = () => { look.set = 'custom'; };
      f.querySelectorAll('.d3-set').forEach((b) => b.addEventListener('click', () => {
        const x = D3.SETS.find((y) => y.set === b.dataset.set);
        Object.keys(look).forEach((k) => delete look[k]);
        Object.assign(look, x); delete look.name;
        changed();
      }));
      f.mat.onchange = () => { look.mat = f.mat.value; custom(); changed(); };
      f.body.oninput = () => { look.body = f.body.value; look.ink ||= f.ink.value; custom(); changed(); };
      f.ink.oninput = () => { look.ink = f.ink.value; custom(); changed(); };
      f.glow.onchange = () => { look.glow = f.glow.checked; custom(); changed(); };
      f.tensOn.onchange = () => {
        if (f.tensOn.checked) { look.tensBody = f.tensBody.value; look.tensInk = f.tensInk.value; } else { delete look.tensBody; delete look.tensInk; }
        custom(); changed();
      };
      f.tensBody.oninput = () => { look.tensBody = f.tensBody.value; custom(); changed(); };
      f.tensInk.oninput = () => { look.tensInk = f.tensInk.value; custom(); changed(); };
      fill();
      D3.preview(f.querySelector('.d3-preview'), { ...look }).then((x) => {
        pv = x;
        if (!dlg.open || !f.isConnected) pv.stop();
        else dlg.addEventListener('close', () => pv.stop(), { once: true });
      }).catch(() => { f.querySelector('.d3-preview').hidden = true; });
    },
  });
}

// ---------- Suspense : les dés roulent, ralentissent, puis s'arrêtent (avec le son) ----------
// html : les dés qui roulent (classe rolling) ; leurs nombres défilent, puis done() affiche le vrai résultat, déjà tiré.
// dice : les mêmes dés pour les dés 3D (voir dice3d.js) : à l'arrêt, done() affiche le résultat et les dés 3D volent
// jusqu'à leurs cases (les .die du résultat, dans l'ordre), où ils restent en image ;
// si les dés 3D sont coupés ou impossibles, les dés dessinés roulent.
let rolling = false;
function suspense(el, html, done, ms = 1100, dice = null) {
  if (rolling) return;
  if (dice && D3.enabled() && D3.canRoll(dice)) {
    el.innerHTML = ''; // rien dans la fenêtre pendant que les dés 3D roulent : le résultat arrive avec eux
    rolling = true;
    let landed = false;
    D3.roll(dice, () => {
      landed = true;
      navigator.vibrate?.(35);
      if (!el.isConnected) return [];
      done();
      return [...el.querySelectorAll('.die')].slice(0, dice.length);
    }, C()?.dice3d).then(() => { rolling = false; }, () => {
      rolling = false;
      if (!landed) { el.innerHTML = html; roll2d(el, done, ms); }
    });
    return;
  }
  el.innerHTML = html;
  roll2d(el, done, ms);
}
function roll2d(el, done, ms) {
  const nums = [...el.querySelectorAll('.rolling b[data-max]')];
  const n = Math.max(1, el.querySelectorAll('.rolling .die').length);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { snd.land(n); done(); return; }
  rolling = true;
  const t0 = performance.now();
  const tick = () => {
    if (!el.isConnected) { rolling = false; return; }
    const t = performance.now() - t0;
    if (t >= ms) {
      rolling = false;
      snd.land(n);
      navigator.vibrate?.(35);
      done();
      return;
    }
    snd.rattle(n);
    nums.forEach((b) => { const lo = +b.dataset.min || 0; b.textContent = lo + Math.floor(Math.random() * (+b.dataset.max - lo + 1)); });
    setTimeout(tick, 45 + 190 * (t / ms) ** 2); // de plus en plus lent
  };
  tick();
}
const rollingD100 = `<div class="roll-res rolling">${d100Dice(null, 'rolling')}<div class="roll-verdict muted">Les dés roulent…</div></div>`;
// Les dés 3D d'un jet : d100 = dizaines + unités (100 = 00 et 0)
const d100Of = (n) => [{ tens: true, value: Math.floor((n % 100) / 10) }, { sides: 10, value: n % 10 }];

// Retire un round aux sorts actifs choisis ; ceux qui tombent à 0 s'arrêtent
function tickActive(c, pick) {
  const ended = [];
  c.activeSpells = (c.activeSpells || []).filter((a) => {
    if (a.left == null || !pick(a)) return true;
    a.left -= 1;
    if (a.left > 0) return true;
    ended.push(a.name); return false;
  });
  commit();
  if (ended.length) toast(`Fin : ${ended.join(', ')}`);
}

// ---------- Résultat d'un sort :incantation critique, incident, dégâts, soin, DR en trop, sort actif ----------
function castResultHtml(c, spell, r, o) {
  const fx = R.spellEffects(spell);
  const lines = [];
  lines.push(`<div class="roll-line spell-out ${o.cast ? 'ok' : 'ko'}">${o.cast ? '✨ <b>Le sort est lancé !</b>' : '<b>Le sort ne part pas.</b>'} <span class="muted">(NI ${spell.doubled ? `${spell.baseCN} × 2 (pas appris) = ${spell.cn}` : spell.cn}${o.focus ? ` − ${o.focus} focalisés = ${o.need}` : ''}, DR ${r.sl})</span></div>`);
  if (o.critical) {
    lines.push(`<div class="roll-line spell-crit"><b>Incantation critique !</b>${o.short ? ' Les DR ne suffisaient pas : « Pleine puissance » le lance quand même.' : ''} Choisis un effet :
      <ul class="crit-list">${R.CRITICAL_CAST.map((x) => `<li><b>${esc(x.name)}</b> — ${esc(x.desc)}</li>`).join('')}</ul></div>`);
  }
  if (o.cast) {
    if (o.surplus) lines.push(`<div class="roll-line">⬆ <b>${o.surplus} DR en trop</b> <span class="muted">— à dépenser pour améliorer le sort (portée, zone, durée, cibles… voir le texte du sort et le livre).</span></div>`);
    if (fx.missile != null) {
      const d = R.missileDamage(c, fx.missile, r.sl);
      const hit = R.hitLocation(r.roll);
      lines.push(`<div class="roll-line">🎯 Touché : <b>${hit.name}</b> <span class="muted">(${String(hit.n).padStart(2, '0')})</span></div>
        <div class="roll-line">💥 Dégâts : <b>${d.total}</b> <span class="muted">(+${fx.missile} du sort, BFM ${d.wpb}, ${Math.max(0, r.sl)} DR) — avant BE et PA de la cible</span></div>`);
    }
    if (fx.heal && R.parseDice(fx.heal)) lines.push(`<div class="roll-line">✚ Soin <b>${esc(fx.heal)}</b> <button type="button" class="btn green small" data-mg="heal" data-f="${esc(fx.heal)}">${icon('die')} Lancer le soin</button><div class="mg-heal"></div></div>`);
    if (R.spellLasts(spell)) {
      const rounds = R.spellRounds(c, spell);
      lines.push(`<div class="roll-line"><button type="button" class="btn small" data-mg="keep">⏳ Garder actif${rounds ? ` (${rounds} rounds)` : ''}</button>${fx.ap ? ` <span class="muted">+${fx.ap} PA partout tant qu'il dure</span>` : ''}</div>`);
    }
  }
  if (o.miscast) lines.push(miscastHtml(o.miscast, r.fumble ? 'Maladresse en lançant le sort' : 'Incantation critique sans Diction instinctive'));
  return lines.join('');
}

function miscastHtml(kind, why) {
  return `<div class="roll-line miscast"><b>⚡ Incident ${kind === 'major' ? 'majeur' : 'mineur'}</b> <span class="muted">(${esc(why)})</span>
    <div class="row" style="margin-top:6px;flex-wrap:wrap">
      <button type="button" class="btn small" data-mg="miscast" data-k="${kind}">${icon('die')} Tirer l’incident</button>
      ${kind === 'minor' ? '<button type="button" class="btn ghost small" data-mg="miscast" data-k="major">Table majeure</button>' : ''}
      <button type="button" class="btn ghost small" data-mg="corrupt">+1 Corruption</button>
    </div><div class="mg-miscast"></div></div>`;
}

function wireMagicResult(root, c, spell) {
  if (!root) return;
  root.querySelector('[data-mg=heal]')?.addEventListener('click', (e) => {
    const r = R.rollDice(e.target.closest('button').dataset.f);
    if (!r) return;
    const max = R.maxWounds(c);
    const cur = Math.min(c.health.wounds ?? max, max);
    const gain = Math.max(0, Math.min(r.total, max - cur));
    const box = root.querySelector('.mg-heal');
    box.innerHTML = `<div class="row" style="margin-top:6px;flex-wrap:wrap"><b style="font-size:20px">${r.total}</b> Blessures soignées
      <button type="button" class="btn green small" data-mg="healMe" ${gain ? '' : 'disabled'}>${gain ? `Sur moi : +${gain}` : 'Déjà au maximum'}</button>
      <span class="small muted">ou annonce ${r.total} à la cible</span></div>`;
    e.target.closest('button').disabled = true;
    box.querySelector('[data-mg=healMe]')?.addEventListener('click', (ev) => {
      c.health.wounds = cur + gain; commit(false);
      ev.target.disabled = true; ev.target.textContent = `+${gain} Blessures (${c.health.wounds}/${max})`;
    });
  });
  root.querySelector('[data-mg=keep]')?.addEventListener('click', (e) => {
    const rounds = R.spellRounds(c, spell);
    c.activeSpells ??= [];
    // Sort déjà actif : remis à neuf à sa place (ne passe pas en bas de la liste)
    const act = { id: R.uid(), name: spell.name, ap: R.spellEffects(spell).ap || 0, left: rounds, duration: spell.duration || '' };
    const at = c.activeSpells.findIndex((a) => a.name === spell.name);
    if (at >= 0) c.activeSpells[at] = { ...act, id: c.activeSpells[at].id }; else c.activeSpells.push(act);
    commit(false);
    e.target.disabled = true; e.target.textContent = '⏳ Actif (onglet Magie)';
  });
  root.querySelectorAll('[data-mg=miscast]').forEach((b) => b.addEventListener('click', () => {
    const kind = b.dataset.k;
    if (kind === 'major') { T.record(c, 'major'); commit(false); }
    const roll = 1 + Math.floor(Math.random() * 100);
    const table = store.miscasts()[kind];
    const entry = R.miscastEntry(table, roll);
    const box = b.closest('.miscast').querySelector('.mg-miscast');
    const label = kind === 'major' ? 'majeurs' : 'mineurs';
    box.innerHTML = `<div class="miscast-res"><div class="roll-die">${roll}</div><div>${entry
      ? `<b>${esc(entry.name)}</b>${entry.desc ? `<div class="small">${esc(entry.desc)}</div>` : ''}${entry.corruption ? `<div class="small">+${entry.corruption} Corruption ajoutée.</div>` : ''}`
      : `<span class="small">Table des incidents ${label} du livre, ligne <b>${roll}</b>.${table?.length ? '' : ' <span class="muted">(Importe une table « whfrp4-miscasts » pour voir le résultat ici.)</span>'}</span>`}</div></div>`;
    if (entry?.corruption) { c.corruption = (+c.corruption || 0) + entry.corruption; commit(false); corruptionScare(c); }
  }));
  root.querySelector('[data-mg=corrupt]')?.addEventListener('click', (e) => {
    c.corruption = (+c.corruption || 0) + 1; commit(false);
    e.target.textContent = `Corruption : ${c.corruption} / ${R.corruptionMax(c)}`;
    corruptionScare(c);
  });
}

// ---------- Lanceur de dés ----------
// Détail d'un score pour la fenêtre de lancer : caractéristique, avances, talents, équipement
function scoreParts(c, { k, s }) {
  if (s) {
    const icb = R.itemCharBonus(c, s.char); const isb = R.itemSkillBonus(c, s);
    return [{ label: s.char, value: R.charValue(c, s.char) - icb.value }, { label: 'avances', value: +s.advances || 0 },
      { label: 'équipement', fx: true, value: icb.value + isb.value, title: [...isb.names, ...icb.names.map((n) => `${n} (${s.char})`)].join(', ') }];
  }
  const ch = c.chars[k]; const tb = R.talentCharBonus(c, k); const ib = R.itemCharBonus(c, k);
  return [{ label: 'initial', value: +ch.initial || 0 }, { label: 'avances', value: +ch.advances || 0 }, { label: 'modif.', value: +ch.modifier || 0 },
    { label: 'talents', value: tb.value, title: tb.names.join(', ') }, { label: 'équipement', fx: true, value: ib.value, title: ib.names.join(', ') }];
}
// Score d'une arme : la compétence (détaillée), puis les effets propres à l'arme et sa Défensive en parade
function weaponParts(c, ws, defensive = 0) {
  const own = ws.own?.value || 0;
  const head = ws.skill ? scoreParts(c, { s: ws.skill }) : [{ label: ws.label, value: ws.base ?? ws.value - own }];
  return [...head, { label: 'arme', fx: true, value: own, title: (ws.own?.names || []).join(', ') }, { label: 'Défensive', value: defensive }];
}
// Une ligne « 30 Dex +10 avances +10 (bourse) +20 Facile » ; signe sur tout sauf le premier terme
const partsHtml = (parts) => parts.map((p, j) => {
  const n = j === 0 ? `${p.value}` : `${p.value < 0 ? '−' : '+'}${Math.abs(p.value)}`;
  return `<span class="rp"${p.title ? ` title="${esc(p.title)}"` : ''}><b>${n}</b> ${p.fx ? fxIcon(p.value) : esc(p.label)}</span>`;
}).join(' ');

function openRoll({ title, label, base, parts = null, combat = false, weapon = null, parryWeapon = null, spell = null, channel = false, magic = null, diff = '0', mod = 0, note = '' }) {
  const c = C();
  const adv = +c.health.advantage || 0;
  let last = null;
  let rerollOf = null; // jet raté relancé avec un point de Chance
  // Objets qui aident la magie (bâton +10 Focalisation…) : cochés s'ils sont en main
  const magicSkill = spell && !spell.prayer ? 'cast' : channel ? 'channel' : magic;
  const mItems = magicSkill ? R.magicItemBonuses(c).filter((b) => b.skill === magicSkill) : [];
  // Détail du score (sans les termes nuls) ; s'il ne retombe pas sur le score, un seul terme
  const kept = (parts || []).filter((p, j) => j === 0 || +p.value);
  const baseParts = kept.length && kept.reduce((t, p) => t + p.value, 0) === base ? kept : [{ label: 'score', value: base }];
  openDialog({
    title,
    body: `<p class="small muted" style="margin-top:0">${esc(label)} : <b>${base}</b></p>
      ${note ? `<p class="small" style="margin-top:-4px">${esc(note)}</p>` : ''}
      <div class="fields">
        ${F.select('diff', 'Difficulté', String(diff), R.DIFFICULTIES)}
        ${F.num('mod', 'Autre modificateur', +mod || 0)}
      </div>
      ${mItems.map((b, k) => `<label class="row small" style="margin:0 0 8px"><input type="checkbox" name="mItem" data-k="${k}" ${b.on ? 'checked' : ''} style="width:auto"> 🪄 ${esc(b.name)} en main : +${b.value}</label>`).join('')}
      ${combat && adv ? `<label class="row small" style="margin:0 0 8px"><input type="checkbox" name="useAdv" checked style="width:auto"> Avantage : +${adv * 10}</label>` : ''}
      ${weapon && R.hasQuality(weapon, 'acc10') ? `<label class="row small" style="margin:0 0 8px"><input type="checkbox" name="useAcc" checked style="width:auto"> ⚙ Précise : +10</label>` : ''}
      <div class="roll-target"><span>Cible : <b id="rTarget"></b></span><span class="roll-detail" id="rDetail"></span></div>
      <div class="row" style="margin:10px 0">
        <button type="button" class="btn gold" id="rRandom" style="flex:1">${icon('die')} Lancer les dés</button>
        <input type="number" inputmode="numeric" name="manual" min="1" max="100" placeholder="ou mon jet" style="width:110px">
        <button type="button" class="btn ghost" id="rManual">OK</button>
      </div>
      <div id="rResult"></div>`,
    onOpen: (f) => {
      const itemBonus = () => [...f.querySelectorAll('[name=mItem]')].reduce((t, x) => t + (x.checked ? mItems[+x.dataset.k].value : 0), 0);
      const target = () => Math.max(0, base + num(f.diff.value) + num(f.mod.value) + (f.useAdv?.checked ? adv * 10 : 0) + (f.useAcc?.checked ? 10 : 0) + itemBonus());
      const showTarget = () => {
        f.querySelector('#rTarget').textContent = target();
        const extra = [{ label: diffLabel(f.diff.value), value: num(f.diff.value) }, { label: 'modif.', value: num(f.mod.value) },
          { label: 'Avantage', value: f.useAdv?.checked ? adv * 10 : 0 }, { label: 'Précise', value: f.useAcc?.checked ? 10 : 0 },
          ...[...f.querySelectorAll('[name=mItem]')].filter((x) => x.checked).map((x) => ({ label: mItems[+x.dataset.k].name, value: mItems[+x.dataset.k].value }))];
        const all = [...baseParts, ...extra.filter((p) => p.value)];
        f.querySelector('#rDetail').innerHTML = all.length > 1 ? `= ${partsHtml(all)}` : '';
      };
      // Le choix « en main » est gardé sur l'objet pour les prochains tests
      f.querySelectorAll('[name=mItem]').forEach((x) => x.addEventListener('change', () => {
        const b = mItems[+x.dataset.k]; const o = c[b.kind][b.i];
        if (o) { if (x.checked) delete o.magicOff; else o.magicOff = true; commit(false); }
        showTarget();
      }));
      [f.diff, f.mod, f.useAdv, f.useAcc].forEach((x) => x?.addEventListener('input', showTarget));
      [f.useAdv, f.useAcc].forEach((x) => x?.addEventListener('change', showTarget));
      f.diff.addEventListener('change', showTarget);
      showTarget();
      const show = (roll) => {
        const r = R.rollResult(target(), roll, { impale: !!weapon && R.hasQuality(weapon, 'impale') });
        last = r;
        const notes = [];
        if (r.impaleCrit) notes.push(`Empaleuse : ${r.roll} tombe sur une dizaine, critique`);
        const db = weapon && r.success ? R.damageBonus(weapon, r) : null;
        if (db?.damaging) notes.push(`Dévastatrice : ${db.how} (${db.alt})`);
        const verdict = r.critical ? 'Réussite critique !' : r.fumble ? 'Maladresse !' : r.success ? 'Réussite' : 'Échec';
        let extra = notes.length ? `<div class="roll-line q-auto">⚙ ${notes.map(esc).join(' · ')}</div>` : '';
        if (weapon && r.success) {
          const hit = R.hitLocation(r.roll);
          const d = R.weaponDamage(c, weapon);
          const bonus = db.bonus; const how = db.how;
          extra += `<div class="roll-line">Touché : <b>${hit.name}</b> <span class="muted">(${String(hit.n).padStart(2, '0')})</span></div>
            <div class="roll-line">Dégâts : <b>${d != null ? `${d + bonus}` : `${esc(weapon.damage)} + ${bonus}`}</b> <span class="muted">(${d != null ? `${d}${R.talentDamageBonus(c, weapon).names.length ? ` dont ${esc(R.talentDamageBonus(c, weapon).names.join(", "))}` : ""} + ${how}` : `arme + ${how}`}) — avant BE et PA de la cible</span></div>
            ${r.critical ? '<div class="roll-line"><b>Coup critique</b> : jet sur la table des blessures critiques.</div>' : ''}`;
        } else if (weapon && r.fumble) {
          extra += '<div class="roll-line">Fais un jet sur la table des <b>maladresses</b>.</div>';
        }
        // Sort : NI à atteindre (réduit par la focalisation) ; prière : réussite simple ; focalisation : DR ajoutés au compteur
        const tro = { r, weapon: !!weapon };
        if (spell && !spell.prayer) {
          const o = R.castOutcome(c, spell.cn, r);
          tro.cast = !!o.cast; tro.critCast = !!o.critical;
          extra += castResultHtml(c, spell, r, o);
          if (o.cast && o.focus) { c.magicFocus = 0; commit(false); extra += '<div class="roll-line small muted">Focalisation remise à 0.</div>'; }
        }
        if (spell && spell.prayer) {
          tro.prayer = true;
          extra += `<div class="roll-line spell-out ${r.success ? 'ok' : 'ko'}">${r.success ? '🙏 <b>La prière est entendue.</b>' : '<b>La prière reste sans réponse.</b>'} <span class="muted">(DR ${r.sl})</span></div>`;
        }
        if (channel) {
          if (r.success) {
            const add = Math.max(1, r.sl);
            c.magicFocus = (+c.magicFocus || 0) + add; commit(false);
            extra += `<div class="roll-line spell-out ok">+${add} DR focalisés : total <b>${c.magicFocus}</b>.</div>`;
          } else extra += '<div class="roll-line spell-out ko">La focalisation échoue.</div>';
          if (r.fumble) extra += miscastHtml('minor', 'Maladresse en focalisant');
        }
        if (spell?.prayer && r.roll < 100 && r.roll % 11 === 0) extra += '<div class="roll-line"><b>Double !</b> Risque de colère divine : voir le livre.</div>';
        // Rappels des autres atouts / défauts de l'arme
        const remind = weapon || parryWeapon;
        if (remind) {
          const { known, other } = R.parseQualities(remind.qualities);
          const rows = known.filter(({ q }) => !q.auto).map(({ q, rating }) => `<li><span class="q-tag ${q.kind === 'atout' ? 'pro' : 'con'}">${esc(q.name)}${rating ? ` ${rating}` : ''}</span> ${esc(q.desc)}</li>`)
            .concat(other.map((o) => `<li><span class="q-tag">${esc(o)}</span></li>`))
            .concat(magicNotes(remind).map((n) => `<li><span class="q-tag">✦</span> ${esc(n)}</li>`));
          if (rows.length) extra += `<ul class="q-remind">${rows.join('')}</ul>`;
        }
        T.record(c, 'roll', tro);
        if (rerollOf && r.success) T.record(c, 'luckSave');
        rerollOf = null;
        commit(false);
        const fortune = +c.fate.fortune || 0;
        f.querySelector('#rResult').innerHTML = `<div class="roll-res ${r.success ? 'ok' : 'ko'}">
            ${d100Dice(r.roll)}
            <div><div class="roll-verdict">${verdict}</div><div class="roll-sl">${r.sl >= 0 ? '+' : ''}${r.sl} DR <span class="muted small">(cible ${r.target})</span></div></div>
          </div>${extra}
          <div class="row" style="margin-top:10px">
            ${!r.success && fortune ? `<button type="button" class="btn small" id="rFortune">Relancer (1 Chance · reste ${fortune})</button>` : ''}
            ${combat && r.success ? '<button type="button" class="btn green small" id="rAdv">+1 Avantage</button>' : ''}
          </div>`;
        f.querySelector('#rFortune')?.addEventListener('click', () => {
          c.fate.fortune = Math.max(0, (+c.fate.fortune || 0) - 1); commit(false);
          toast('Relance : 1 point de Chance dépensé');
          rerollOf = last;
          const roll = 1 + Math.floor(Math.random() * 100);
          suspense(f.querySelector('#rResult'), rollingD100, () => show(roll), undefined, d100Of(roll));
        });
        wireMagicResult(f.querySelector('#rResult'), c, spell);
        f.querySelector('#rAdv')?.addEventListener('click', (e) => {
          c.health.advantage = (+c.health.advantage || 0) + 1; commit(false);
          e.target.disabled = true; e.target.textContent = `Avantage : ${c.health.advantage}`;
        });
      };
      f.querySelector('#rRandom').addEventListener('click', () => {
        const roll = 1 + Math.floor(Math.random() * 100);
        suspense(f.querySelector('#rResult'), rollingD100, () => show(roll), undefined, d100Of(roll));
      });
      f.querySelector('#rManual').addEventListener('click', () => {
        const v = num(f.manual.value);
        if (v < 1 || v > 100) { toast('Entre un jet de 1 à 100'); return; }
        show(v);
      });
    },
    actions: [{ label: 'Fermer', cls: 'ghost', onClick: () => { render(); } }],
  });
}

// ---------- Autres dés : formule libre (1d6+1, 2d10…), soins des potions ----------
const DICE_PRESETS = [['1d6', '1d6'], ['1d10', '1d10'], ['2d10', '2d10'], ['1d100', '1d100'],
  ['1d6+1', 'Potion de soins'], ['1d10+1', 'Potion de soins supérieure']];
const isHealing = (text) => /soin|soign|gu[ée]ri|heal/i.test(text || '');
// heal : propose d'ajouter le total aux Blessures ; item : index de l'objet du Sac à consommer
function openDice({ title = 'Lancer des dés', formula = '', heal = false, item = -1 } = {}) {
  const c = C();
  const start = formula || localStorage.getItem('whfrp4.dice') || '1d10';
  openDialog({
    title,
    body: `<div class="field full"><label>Formule (ex. 1d6+1, 2d10, 1d100)</label>
        <input name="formula" value="${esc(start)}" autocapitalize="off" spellcheck="false"></div>
      <div class="dice-presets">${DICE_PRESETS.map(([f, l]) => `<button type="button" class="chip" data-f="${f}">${l === f ? f : `${esc(l)} <small>${f}</small>`}</button>`).join('')}</div>
      <label class="row small" style="margin:10px 0 0"><input type="checkbox" name="heal" ${heal ? 'checked' : ''} style="width:auto"> Soin : ajouter le résultat aux Blessures</label>
      <button type="button" class="btn gold block" id="dRoll" style="margin:12px 0 10px">${icon('die')} Lancer</button>
      <div id="dResult"></div>`,
    onOpen: (f) => {
      f.querySelectorAll('.dice-presets [data-f]').forEach((b) => b.addEventListener('click', () => {
        f.formula.value = b.dataset.f;
        if (b.textContent.includes('Potion')) f.heal.checked = true;
        roll();
      }));
      const roll = () => {
        const r = R.rollDice(f.formula.value);
        const out = f.querySelector('#dResult');
        if (!r) { out.innerHTML = '<p class="small" style="color:var(--blood)">Formule non reconnue : écris par exemple <b>1d6+1</b> ou <b>2d10</b>.</p>'; return; }
        localStorage.setItem('whfrp4.dice', r.formula);
        const count = r.parts.reduce((n, p) => n + (p.sides ? p.values.length * (p.sides === 100 ? 2 : 1) : 0), 0);
        const size = count > 6 ? 'small' : '';
        const faces = (r, hide = false) => r.parts.map((p, i) => {
          const sign = i === 0 ? (p.sign < 0 || p.value < 0 ? '−' : '') : (p.sign < 0 || p.value < 0 ? '−' : '+');
          if (!p.sides) return `<span class="d-op">${sign}</span><span class="d-mod">${Math.abs(p.value)}</span>`;
          // d100 : deux d10, dizaines puis unités (comme au test)
          const die = (v) => (p.sides === 100 ? dieEl(10, hide ? '?' : Math.floor((v % 100) / 10), `${size} tens`, 0, 9) + dieEl(10, hide ? '?' : v % 10, size, 0, 9) : dieEl(p.sides, hide ? '?' : v, size));
          return `${sign ? `<span class="d-op">${sign}</span>` : ''}${p.values.map(die).join('')}`;
        }).join('');
        const dice3d = r.parts.flatMap((p) => (p.sides ? p.values.flatMap((v) => (p.sides === 100 ? d100Of(v) : [{ sides: p.sides, value: v }])) : []));
        suspense(out, `<div class="dice-res rolling"><div class="roll-die">?</div><div class="d-faces dice rolling">${faces(r, true)}</div></div>`, () => reveal(r, faces), undefined, dice3d);
      };
      const reveal = (r, faces) => {
        const out = f.querySelector('#dResult');
        const max = R.maxWounds(c);
        const cur = Math.min(c.health.wounds ?? max, max);
        const gain = Math.max(0, Math.min(r.total, max - cur));
        out.innerHTML = `<div class="dice-res">
            <div class="roll-die">${r.total}</div>
            <div class="d-faces dice">${faces(r)}</div>
          </div>
          ${f.heal.checked ? `<div class="row" style="margin-top:10px;flex-wrap:wrap">
            <button type="button" class="btn green small" id="dHeal" ${gain ? '' : 'disabled'}>${gain ? `Soigner +${gain} Blessures` : 'Blessures déjà au maximum'}</button>
            <span class="small muted">${cur} → ${cur + gain} / ${max}${gain < r.total && gain ? ' (plafonné au maximum)' : ''}</span>
          </div>` : ''}`;
        out.querySelector('#dHeal')?.addEventListener('click', (e) => {
          c.health.wounds = cur + gain;
          let used = '';
          const it = c.items[item];
          if (it) {
            it.qty = (it.qty ?? 1) - 1;
            used = it.qty > 0 ? ` · ${it.name} : reste ${it.qty}` : ` · plus de ${it.name}`;
            if (it.qty <= 0) c.items.splice(item, 1);
            item = -1;
          }
          commit(false);
          e.target.disabled = true; e.target.textContent = `+${gain} Blessures`;
          toast(`+${gain} Blessures (${c.health.wounds}/${max})${used}`);
        });
      };
      f.querySelector('#dRoll').addEventListener('click', roll);
      f.formula.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); roll(); } });
      if (formula) roll();
    },
    actions: [{ label: 'Fermer', cls: 'ghost', onClick: () => { render(); } }],
  });
}

// ---------- Classe et carrière : sélecteur commun ----------
// Liste déroulante des 8 classes ; « Autre… » affiche un champ libre. La valeur réelle est dans input[name=className].
function classPicker(value, inputAttrs = '') {
  const known = Object.keys(R.CLASSES);
  const custom = !!value && !known.includes(value);
  return `<select name="classPick" data-classpick>
      <option value="" ${!value ? 'selected' : ''}>— Choisir une classe —</option>
      ${known.map((k) => `<option value="${esc(k)}" ${k === value ? 'selected' : ''}>${esc(k)}</option>`).join('')}
      <option value="__other" ${custom ? 'selected' : ''}>Autre…</option>
    </select>
    <input name="className" value="${esc(value)}" placeholder="Nom de la classe" autocomplete="off" ${custom ? '' : 'hidden'} ${inputAttrs} style="margin-top:6px">`;
}

document.addEventListener('change', (e) => {
  // Arène : séance ou classement choisi
  const ac = e.target.dataset?.actChange;
  if (ac === 'arenaDay' || ac === 'arenaRank') { ui[ac] = e.target.value; render(); return; }
  const sel = e.target.closest?.('[data-classpick]');
  if (!sel) return;
  const input = sel.parentElement.querySelector('input[name=className]');
  if (sel.value === '__other') { input.hidden = false; input.value = ''; input.focus(); return; }
  input.hidden = true;
  input.value = sel.value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
});

// Met la liste déroulante à jour quand la classe est remplie automatiquement (depuis la carrière)
function syncClassPick(f) {
  const sel = f.querySelector('[data-classpick]');
  if (!sel) return;
  const v = f.className.value;
  const known = Object.keys(R.CLASSES).includes(v);
  sel.value = !v ? '' : known ? v : '__other';
  f.className.hidden = !v || known;
}

// Toutes les carrières connues, rangées par classe (liste de l'appli + bibliothèque) : [[classe, [noms]]]
function careerGroups() {
  const groups = Object.entries(R.CLASSES).map(([cls, list]) => [cls, [...list]]);
  const others = [];
  for (const t of store.careers()) {
    const g = groups.find(([cls]) => cls === R.canonClass(t.className));
    const target = g ? g[1] : others;
    if (!target.some((n) => R.norm(n) === R.norm(t.name))) target.push(t.name);
  }
  if (others.length) groups.push(['Autres', others]);
  return groups.map(([cls, names]) => [cls, names.sort((a, b) => a.localeCompare(b, 'fr'))]);
}
const isKnownCareer = (name) => careerGroups().some(([, names]) => names.some((n) => R.norm(n) === R.norm(name)));
const classForCareer = (name) => R.classOfCareer(name) || R.canonClass(store.findCareer(name)?.className);

function careerSelect(value, name = 'careerPick') {
  const custom = !!value && !isKnownCareer(value);
  return `<select name="${name}" data-careerpick>
      <option value="" ${!value ? 'selected' : ''}>— Choisir une carrière —</option>
      ${careerGroups().map(([cls, names]) => `<optgroup label="${esc(cls)}">${names.map((n) => `<option value="${esc(n)}" ${R.norm(n) === R.norm(value) ? 'selected' : ''}>${esc(n)}${store.findCareer(n) ? ' 📚' : ''}</option>`).join('')}</optgroup>`).join('')}
      <option value="__other" ${custom ? 'selected' : ''}>Autre carrière…</option>
    </select>`;
}

function careerPickerFields(className, careerName, label = 'Carrière') {
  const custom = !!careerName && !isKnownCareer(careerName);
  return `<div class="field full"><label>${label}</label>${careerSelect(careerName)}
      <input name="name" value="${esc(careerName)}" placeholder="Nom de la carrière" autocomplete="off" ${custom ? '' : 'hidden'} style="margin-top:6px"></div>
    <div class="field full"><label>Classe</label>
      <div id="classAuto" class="cls-auto" ${custom ? 'hidden' : ''}>${esc(className || classForCareer(careerName) || '—')} <span class="small muted">(déduite de la carrière)</span></div>
      <div id="classManual" ${custom ? '' : 'hidden'}>${classPicker(className)}</div></div>
    <div class="full" id="libHint"></div>`;
}

// Met la liste des carrières à jour quand le nom est rempli depuis la bibliothèque
function syncCareerPick(f) {
  const sel = f.querySelector('[data-careerpick]');
  if (!sel) return;
  const known = isKnownCareer(f.name.value);
  sel.value = !f.name.value ? '' : known ? [...sel.options].find((o) => R.norm(o.value) === R.norm(f.name.value))?.value : '__other';
  f.name.hidden = known || !f.name.value;
}

function wireCareerPicker(f, onLoad) {
  const hint = f.querySelector('#libHint');
  const sel = f.querySelector('[data-careerpick]');
  const showClass = (custom) => {
    f.querySelector('#classAuto').hidden = custom;
    f.querySelector('#classManual').hidden = !custom;
    if (!custom) f.querySelector('#classAuto').innerHTML = `${esc(f.className.value || '—')} <span class="small muted">(déduite de la carrière)</span>`;
  };
  sel.addEventListener('change', () => {
    if (sel.value === '__other') {
      f.name.hidden = false; f.name.value = ''; f.name.focus();
      showClass(true);
    } else {
      f.name.hidden = true; f.name.value = sel.value;
      f.className.value = classForCareer(sel.value); syncClassPick(f);
      showClass(false);
    }
    refreshHint();
  });
  const refreshHint = () => {
    const name = f.name.value.trim();
    const tpl = name && store.findCareer(name);
    if (!tpl) { hint.innerHTML = ''; return; }
    const who = store.canEditCareer(tpl) ? 'ton schéma' : `partagé par ${esc(tpl.authorName || 'un camarade')}`;
    hint.innerHTML = onLoad
      ? `<div class="cost-line">📚 « ${esc(tpl.name)} » existe dans la bibliothèque (${who}). <button type="button" class="btn gold small" id="loadTpl" style="margin-left:6px">Charger ce schéma</button></div>`
      : `<div class="cost-line">📚 Le schéma de « ${esc(tpl.name)} » (${who}) sera repris automatiquement.</div>`;
    hint.querySelector('#loadTpl')?.addEventListener('click', () => { onLoad(tpl); toast('Schéma chargé : vérifie-le puis enregistre'); });
  };
  f.name.addEventListener('input', refreshHint);
  refreshHint();
}

function fillCareerForm(f, tpl) {
  f.name.value = tpl.name;
  syncCareerPick(f);
  if (tpl.className) { f.className.value = tpl.className; syncClassPick(f); }
  f.path.value = tpl.path || '';
  tpl.levels.forEach((L, i) => {
    const n = i + 1;
    f[`title${n}`].value = L.title || ''; f[`status${n}`].value = L.status || '';
    f.querySelectorAll(`[name=chars${n}]`).forEach((x) => { x.checked = (L.chars || []).includes(x.value); });
    f[`skills${n}`].value = (L.skills || []).join('\n'); f[`talents${n}`].value = (L.talents || []).join('\n');
  });
}

function applyTemplate(c, tpl) {
  c.career.name = tpl.name;
  c.career.path = tpl.path || '';
  c.career.levels = JSON.parse(JSON.stringify(tpl.levels));
  if (tpl.className) c.className = R.canonClass(tpl.className);
  R.addCareerSkills(c);
}

// Partie « magique » d'une fenêtre d'objet ou d'arme : case, effets (bonus + caractéristique ou compétence), actif / rangé
// Effets d'un objet ou d'une arme, magique ou non : bonus (caractéristique ou compétence), autres effets (rappels), actif / rangé.
// opts.magicLabel : case « Objet magique » (objets ; une arme est magique par son atout « Magique »)
// opts.effects / opts.notes : repris de l'ancien champ « Autres atouts / défauts » (« +10 Focalisation » → effet, le reste → rappel)
function magicEditor(c, o, opts = {}) {
  const effects0 = [...(o.effects || []), ...(opts.effects || [])];
  const notes0 = [o.magicNotes, ...(opts.notes || [])].filter(Boolean).join('\n');
  const skillNames = [...new Set([...c.skills.map((s) => R.skillLabel(s)), ...R.BASIC_SKILLS.map((x) => x[0]), ...R.OTHER_SKILLS.map((x) => x[0])])]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  const targetOpts = (val) => {
    const skills = val && !R.CHARS.some((x) => x.key === val) && !skillNames.includes(val) ? [val, ...skillNames] : skillNames;
    return `<optgroup label="Caractéristiques">${R.CHARS.map((x) => `<option value="${x.key}" ${x.key === val ? 'selected' : ''}>${x.key} — ${esc(x.name)}</option>`).join('')}</optgroup>
      <optgroup label="Compétences">${skills.map((n) => `<option value="${esc(n)}" ${n === val ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`;
  };
  const effRow = (e = { target: 'Dex', value: 10 }) => `<div class="row eff-row" style="gap:6px;margin:0 0 6px;flex-wrap:nowrap">
    <input type="number" inputmode="numeric" name="effv" value="${esc(e.value)}" style="width:72px" aria-label="Bonus">
    <select name="efft" style="flex:1;min-width:0" aria-label="Caractéristique ou compétence">${targetOpts(e.target)}</select>
    <button type="button" class="icon-btn" data-eff-del aria-label="Retirer l'effet">${icon('trash')}</button></div>`;
  return {
    html: `${opts.magicLabel ? `<label class="row" style="margin:12px 0 6px"><input type="checkbox" name="magic" ${o.magic ? 'checked' : ''} style="width:auto"> 🪄 <b>${opts.magicLabel}</b></label>` : ''}
      <div class="flabel" style="margin-top:12px">Effets</div>
      <div class="eff-list">${effects0.map(effRow).join('')}</div>
      <button type="button" class="btn ghost small" data-eff-add>${icon('plus')} Effet</button>
      <div class="field full" style="margin-top:10px"><label>Autres effets (un par ligne)</label><textarea name="magicNotes" rows="2" placeholder="ex. Les morts-vivants ont −10 pour l'attaquer&#10;Brille comme une torche">${esc(notes0)}</textarea></div>
      <label class="row" style="margin:10px 0 0" ${opts.armour ? 'hidden' : ''}><input type="checkbox" name="active" ${o.magicOff ? '' : 'checked'} style="width:auto"> ${opts.weapon ? 'En main' : 'Actif (porté, en main)'}</label>
      <p class="small muted" style="margin:6px 0 0">${opts.armour ? 'Armure : ses effets comptent tant qu’elle est portée (pastille dans le Sac). ' : ''}${opts.weapon ? "Arme : un effet sur CC, CT, Corps à corps ou Projectiles ne vaut que pour les jets faits avec elle (attaque, parade). Ses autres effets (Focalisation, Dex…) comptent partout tant qu'elle est en main (pastille sur sa carte, onglet Combat). " : ''}Un effet s'ajoute partout : caractéristique (et toutes les compétences qui en dépendent), compétence, tests et lanceur de dés. « Corps à corps » vaut pour toutes ses spécialisations ; une compétence précise (« Corps à corps (Escrime) ») seulement pour elle. Les « autres effets » ne sont pas calculés : ils s'affichent en rappel (Sac, Combat, résultat des jets avec l'arme). Décoche « Actif » quand c'est rangé.</p>`,
    wire: (f) => {
      const list = f.querySelector('.eff-list');
      f.querySelector('[data-eff-add]').onclick = () => list.insertAdjacentHTML('beforeend', effRow());
      list.addEventListener('click', (e) => { const b = e.target.closest('[data-eff-del]'); if (b) b.closest('.eff-row').remove(); });
    },
    save: (f) => {
      const notes = f.magicNotes.value.split('\n').map((x) => x.trim()).filter(Boolean).join('\n');
      if (notes) o.magicNotes = notes; else delete o.magicNotes;
      const effs = [...f.querySelectorAll('.eff-row')].map((r) => ({ target: r.querySelector('[name=efft]').value, value: num(r.querySelector('[name=effv]').value) })).filter((e) => e.target && e.value);
      if (effs.length) o.effects = effs; else delete o.effects;
      if (f.active.checked || opts.armour) delete o.magicOff; else o.magicOff = true;
      if (opts.magicLabel && f.magic.checked) o.magic = true; else delete o.magic;
    },
  };
}

function editListItem(list, i, title, fields, defaults) {
  const c = C(); const item = c[list][i] || { ...defaults };
  openDialog({
    title: i >= 0 ? item.name || title : title,
    body: `<div class="fields">${fields.map(([k, label, type, cls], idx) => {
      const extra = idx === 0 ? 'autofocus' : '';
      if (type === 'num') return F.num(k, label, item[k], cls, extra);
      if (type === 'area') return F.area(k, label, item[k], cls);
      return F.text(k, label, item[k], cls, extra);
    }).join('')}</div>`,
    actions: [
      ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c[list].splice(i, 1); commit(); } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        for (const [k, , type] of fields) item[k] = type === 'num' ? num(f[k].value) : f[k].value.trim();
        if (!item.name) item.name = title;
        if (i < 0) c[list].push(item);
        commit();
      } },
    ],
  });
}

// ================= Événements =================
$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  e.stopPropagation();
  A[el.dataset.act]?.(el, e);
});

// Champs liés : enregistrement à la frappe, rafraîchissement à la validation
$app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'libSearch') { ui.libSearch = el.value; filterLib(el.value); return; }
  if (el.id === 'jSearch') { ui.jSearch = el.value; filterJournal(); return; }
  if (el.dataset.jf || el.dataset.jt) { jSave(el, false); return; }
  if (!el.dataset.bind) return;
  setPath(C(), el.dataset.bind, el.hasAttribute('data-num') ? num(el.value) : el.value);
  commit(false);
});
$app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.jf || el.dataset.jt) { jSave(el, true); return; }
  if (el.name === 'tableRules') {
    const v = el.value === 'book' ? 'book' : '';
    if (group.current) {
      if (!group.isAdmin) { toast('Seul l’administrateur du groupe peut changer les règles'); render(); return; }
      gOp({ t: 'rules', v });
    } else { localStorage.setItem(RULES_KEY, v); render(); }
    toast(v ? 'Règles du livre' : 'Règles de la table');
    return;
  }
  // Carrière choisie dans le Carnet : la classe et le schéma (si présent en bibliothèque) suivent
  if (el.name === 'carnetCareer') {
    const c = C();
    if (el.value === '__other') { el.value = c.career.name && isKnownCareer(c.career.name) ? [...el.options].find((o) => R.norm(o.value) === R.norm(c.career.name))?.value : ''; A.editCareer(); return; }
    c.career.name = el.value;
    c.className = classForCareer(el.value);
    const tpl = store.findCareer(el.value);
    if (tpl) applyTemplate(c, tpl);
    commit();
    toast(tpl ? `Carrière ${tpl.name} : schéma chargé depuis la bibliothèque` : `Carrière : ${el.value || 'aucune'}`);
    return;
  }
  if (!el.dataset.bind) return;
  const c = C();
  if (el.dataset.bind === 'fate.fate' && num(el.value) < (+c.fate.fate || 0)) T.record(c, 'fate');
  setPath(c, el.dataset.bind, el.hasAttribute('data-num') ? num(el.value) : el.value);
  // Destin / Résilience changés dans le Carnet : la Chance et la Détermination actuelles suivent
  if (el.dataset.bind === 'fate.fate' || el.dataset.bind === 'fate.resilience') {
    const [cur, max] = el.dataset.bind === 'fate.fate' ? ['fortune', R.maxFortune(c)] : ['resolve', R.maxResolve(c)];
    c.fate[cur] = el.dataset.full === '1' ? max : Math.min(+c.fate[cur] || 0, max);
  }
  commit(el.hasAttribute('data-rerender') || el.hasAttribute('data-num'));
});
$app.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset.form?.startsWith('j')) { e.preventDefault(); journalSubmit(form); return; }
  if (form.dataset.form !== 'quickItem') return;
  e.preventDefault();
  const name = form.item.value.trim();
  if (!name) return;
  C().items.push({ name, qty: 1, enc: 0, notes: '' });
  commit();
});

// Groupe : suivi en direct dès qu'on est connecté ; réaffiche l'onglet à chaque changement venu d'un autre joueur
group.onChange(() => {
  // Un autre joueur a pris (ou rendu) un trophée tournant
  if (C() && group.current) arenaCheck(C(), group.state);
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (ui.tab === 'groupe' && !typing && !dlg.open && C()) render();
  if (ui.tab === 'journal' && C()) {
    // Un autre joueur a écrit dans le journal : les autres champs suivent, pas celui où j'écris
    if (typing) { if (jKey(document.activeElement)) liveJournalUpdate(); else renderLater = true; return; }
    if (dlg.open || document.querySelector('.sketch.full')) { renderLater = true; return; }
    render();
  }
  copyJournal().catch(() => {});
});
// Début de saisie dans un champ du journal : valeur de départ (pour ne jamais écraser le texte d'un autre)
$app.addEventListener('focusin', (e) => {
  const k = jKey(e.target); if (!k) return;
  const v = jRemote(e.target); if (v !== null && !jTimers.has(e.target)) jBase.set(k, v);
});
$app.addEventListener('focusout', (e) => {
  const k = jKey(e.target);
  if (k && !jTimers.has(e.target)) jBase.delete(k);
  renderWhenIdle();
});
dlg.addEventListener('close', () => { if (renderLater) renderWhenIdle(); });
store.onStatus((st, info) => {
  group.refresh();
  media.flush();
  copyJournal().catch(() => {});
  const btn = document.getElementById('syncBtn');
  if (btn) { btn.className = `icon-btn sync-${st.state}`; btn.title = st.message; }
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (info?.reloaded && !typing && !dlg.open) render();
});

render();
store.sync();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Dés 3D : bibliothèques chargées en arrière-plan, pour que le premier lancer parte tout de suite
window.addEventListener('load', () => setTimeout(() => D3.preload().catch(() => {}), 1500));
