// Trophées : des succès qui se débloquent en jouant (jets, combat, magie, progrès, journal).
// Rangés dans la fiche du personnage (c.trophies), donc gardés sur tous ses appareils.
//   c.trophies = { since, got: { id: { at, ses } }, stats: { rolls, crit, … } }
// Deux sortes de trophées : ceux qui se lisent dans la fiche (XP, carrières, sorts, journal…),
// attribués aussi « en rattrapage » à la première ouverture, et ceux qui comptent des événements
// (jets, critiques, incidents…), comptés à partir de ce jour-là.
// Au déblocage : un médaillon tombe en tournant au centre de l'écran, avec un carillon
// (Web Audio, rien à télécharger). Il attend que la fenêtre ouverte (jet de dés) soit fermée.
import { soundOn } from './sound.js';
import { CHARS, charValue, corruptionMax, spellLearned, spellKind, careerLevel, isCaster } from './rules.js';
import { toSC } from './group.js';

export const TIERS = { bronze: 'Bronze', silver: 'Argent', gold: 'Or' };
export const CATS = [['des', '🎲 Dés'], ['seance', '🌙 Séance'], ['combat', '⚔️ Combat'], ['magie', '🔮 Magie'], ['progres', '⭐ Progrès'], ['sac', '💰 Sac'], ['journal', '📜 Journal']];

const st = (k) => (c) => +c.trophies?.stats?.[k] || 0;
// Compteur de la séance du jour (une partie qui finit après minuit compte pour la veille)
const ses = (k) => (c) => +c.trophies?.days?.[sessionDay()]?.[k] || 0;
const learned = (c) => (c.spells || []).filter((s) => spellKind(s) !== 'prayer' && spellLearned(s)).length;
const jCount = (k, f = () => true) => (c, j) => (j?.[k] || []).filter(f).length;
const careers = (c) => (c.careerHistory || []).length + (c.career?.name ? 1 : 0);
const bestChar = (c) => Math.max(0, ...CHARS.map(({ key: k }) => { try { return +charValue(c, k) || 0; } catch { return 0; } }));

// goal + val(c, journal) : trophée à progression (barre « 3/5 ») ; magic : réservé aux lanceurs de sorts
export const TROPHIES = [
  // ---------- Dés ----------
  { id: 'firstCrit', cat: 'des', tier: 'bronze', ico: '🍀', name: 'Faveur de Ranald', desc: 'Obtenir une réussite critique (un double réussi).', goal: 1, val: st('crit') },
  { id: 'firstFumble', cat: 'des', tier: 'bronze', ico: '💀', name: 'Le Vieux Monde est cruel', desc: 'Faire une maladresse (un double raté).', goal: 1, val: st('fumble') },
  { id: 'rolls100', cat: 'des', tier: 'bronze', ico: '🎲', name: 'Joueur de dés', desc: 'Lancer 100 tests.', goal: 100, val: st('rolls') },
  { id: 'rolls500', cat: 'des', tier: 'silver', ico: '🎲', name: 'Joueur invétéré', desc: 'Lancer 500 tests.', goal: 500, val: st('rolls') },
  { id: 'crit10', cat: 'des', tier: 'silver', ico: '🌟', name: 'Béni des dieux', desc: 'Obtenir 10 réussites critiques.', goal: 10, val: st('crit') },
  { id: 'luckSave', cat: 'des', tier: 'silver', ico: '🪙', name: 'Insolente chance', desc: 'Relancer avec un point de Chance et changer l’échec en réussite.', goal: 1, val: st('luckSave') },
  { id: 'sl6', cat: 'des', tier: 'silver', ico: '🎯', name: 'Coup de maître', desc: 'Réussir un test avec +6 DR ou plus.', goal: 1, val: st('sl6') },
  { id: 'roll01', cat: 'des', tier: 'silver', ico: '☀️', name: 'Bénédiction de Sigmar', desc: 'Faire 01.', secret: true, hint: 'Le plus petit des jets…', goal: 1, val: st('roll01') },
  { id: 'roll100', cat: 'des', tier: 'silver', ico: '⚰️', name: 'Morr te tend la main', desc: 'Faire 100.', secret: true, hint: 'Le plus grand des jets…', goal: 1, val: st('roll100') },
  { id: 'cursed', cat: 'seance', tier: 'gold', ico: '🐈‍⬛', name: 'Maudit des dieux', desc: 'Faire 3 maladresses dans la même séance.', secret: true, hint: 'Une bien mauvaise soirée…', goal: 3, val: (c) => Math.max(ses('fumble')(c), c.trophies?.stats?.fumbleDay?.day === sessionDay() ? +c.trophies.stats.fumbleDay.n || 0 : 0) },
  // ---------- Séance : dans une même partie ----------
  { id: 'hotHand', cat: 'seance', tier: 'gold', ico: '🔥', name: 'Main brûlante', desc: 'Faire 3 réussites critiques dans la même séance.', goal: 3, val: ses('crit') },
  { id: 'busyNight', cat: 'seance', tier: 'bronze', ico: '🎲', name: 'Soirée chargée', desc: 'Lancer 30 tests dans la même séance.', goal: 30, val: ses('rolls') },
  { id: 'butcher', cat: 'seance', tier: 'silver', ico: '🪓', name: 'Boucherie', desc: 'Réussir 10 attaques dans la même séance.', goal: 10, val: ses('hits') },
  { id: 'stormWeaver', cat: 'seance', tier: 'silver', ico: '🌩️', name: 'Tempête des Vents', desc: 'Lancer 6 sorts avec succès dans la même séance.', goal: 6, val: ses('casts'), magic: true },
  { id: 'twiceDown', cat: 'seance', tier: 'silver', ico: '⚰️', name: 'Increvable', desc: 'Tomber deux fois à 0 Blessure dans la même séance.', secret: true, hint: 'Se relever, encore et encore…', goal: 2, val: ses('downed') },
  // ---------- Combat ----------
  { id: 'firstBlood', cat: 'combat', tier: 'bronze', ico: '🗡️', name: 'Premier sang', desc: 'Réussir une attaque avec une arme.', goal: 1, val: st('hits') },
  { id: 'hits50', cat: 'combat', tier: 'silver', ico: '⚔️', name: 'Lame aguerrie', desc: 'Réussir 50 attaques avec une arme.', goal: 50, val: st('hits') },
  { id: 'downed', cat: 'combat', tier: 'bronze', ico: '🩸', name: 'Encore debout… presque', desc: 'Tomber à 0 Blessure.', goal: 1, val: st('downed') },
  { id: 'scars', cat: 'combat', tier: 'silver', ico: '🩹', name: 'Collection de cicatrices', desc: 'Avoir 3 blessures critiques en même temps.', goal: 3, val: (c) => (c.health?.criticals || []).length },
  { id: 'resolve', cat: 'combat', tier: 'bronze', ico: '🦁', name: 'Inébranlable', desc: 'Dépenser un point de Détermination.', goal: 1, val: st('resolve') },
  { id: 'fate', cat: 'combat', tier: 'gold', ico: '🕯️', name: 'Pas aujourd’hui', desc: 'Dépenser un point de Destin pour échapper à la mort.', goal: 1, val: st('fate') },
  // ---------- Magie ----------
  { id: 'firstCast', cat: 'magie', tier: 'bronze', ico: '✨', name: 'Les Vents répondent', desc: 'Lancer un sort avec succès.', goal: 1, val: st('casts'), magic: true },
  { id: 'casts50', cat: 'magie', tier: 'silver', ico: '🌀', name: 'Maître des Vents', desc: 'Lancer 50 sorts avec succès.', goal: 50, val: st('casts'), magic: true },
  { id: 'prayer', cat: 'magie', tier: 'bronze', ico: '🙏', name: 'Les dieux écoutent', desc: 'Voir une prière entendue.', goal: 1, val: st('prayers'), magic: true },
  { id: 'critCast', cat: 'magie', tier: 'silver', ico: '💫', name: 'Incantation parfaite', desc: 'Réussir une incantation critique.', goal: 1, val: st('critCast'), magic: true },
  { id: 'miscast', cat: 'magie', tier: 'silver', ico: '⚡', name: 'Murmures du Chaos', desc: 'Tirer un incident majeur.', goal: 1, val: st('major'), magic: true },
  { id: 'grimoire', cat: 'magie', tier: 'gold', ico: '📕', name: 'Grimoire bien rempli', desc: 'Connaître 8 sorts.', goal: 8, val: learned, magic: true },
  { id: 'tainted', cat: 'magie', tier: 'silver', ico: '👁️', name: 'Marqué', desc: 'Atteindre la limite de Corruption.', secret: true, hint: 'Les Puissances de la Ruine te regardent…', goal: 1, val: (c) => (+c.corruption > 0 && +c.corruption >= corruptionMax(c) ? 1 : 0) },
  // ---------- Progrès ----------
  { id: 'level2', cat: 'progres', tier: 'bronze', ico: '🪜', name: 'Échelon franchi', desc: 'Passer à l’échelon supérieur d’une carrière.', goal: 1, val: (c) => (careerLevel(c) > 1 || (c.careerHistory || []).length ? 1 : 0) },
  { id: 'level4', cat: 'progres', tier: 'gold', ico: '👑', name: 'Au sommet', desc: 'Atteindre l’échelon 4 d’une carrière.', goal: 1, val: (c) => (careerLevel(c) >= 4 || (c.careerHistory || []).some((h) => +h.level >= 4) ? 1 : 0) },
  { id: 'career2', cat: 'progres', tier: 'silver', ico: '🔀', name: 'Nouvelle vie', desc: 'Changer de carrière.', goal: 2, val: careers },
  { id: 'career3', cat: 'progres', tier: 'gold', ico: '🎭', name: 'Dilettante', desc: 'Suivre 3 carrières.', goal: 3, val: careers },
  { id: 'xp1000', cat: 'progres', tier: 'bronze', ico: '📈', name: 'Aventurier', desc: 'Gagner 1 000 XP au total.', goal: 1000, val: (c) => +c.xp?.total || 0 },
  { id: 'xp3000', cat: 'progres', tier: 'silver', ico: '🏅', name: 'Vétéran', desc: 'Gagner 3 000 XP au total.', goal: 3000, val: (c) => +c.xp?.total || 0 },
  { id: 'xp6000', cat: 'progres', tier: 'gold', ico: '🏆', name: 'Légende de l’Empire', desc: 'Gagner 6 000 XP au total.', goal: 6000, val: (c) => +c.xp?.total || 0 },
  { id: 'talents10', cat: 'progres', tier: 'silver', ico: '🧰', name: 'Touche-à-tout', desc: 'Avoir 10 talents.', goal: 10, val: (c) => (c.talents || []).length },
  { id: 'char60', cat: 'progres', tier: 'silver', ico: '💪', name: 'Force de la nature', desc: 'Avoir une caractéristique à 60 ou plus.', goal: 60, val: bestChar },
  // ---------- Sac ----------
  { id: 'rich', cat: 'sac', tier: 'silver', ico: '💰', name: 'Bourse pleine', desc: 'Avoir 10 couronnes d’or sur soi.', goal: 2400, val: (c) => toSC(c.money), fmt: (v) => `${Math.floor(v / 240)}/10 CO` },
  { id: 'items20', cat: 'sac', tier: 'bronze', ico: '🎒', name: 'Mule de bât', desc: 'Porter 20 objets différents.', goal: 20, val: (c) => (c.items || []).length + (c.weapons || []).length + (c.armour || []).length },
  // ---------- Journal ----------
  { id: 'ses5', cat: 'journal', tier: 'bronze', ico: '📖', name: 'Chroniqueur', desc: 'Noter 5 séances dans le journal.', goal: 5, val: jCount('journal') },
  { id: 'ses20', cat: 'journal', tier: 'silver', ico: '📚', name: 'Annaliste', desc: 'Noter 20 séances dans le journal.', goal: 20, val: jCount('journal') },
  { id: 'ses50', cat: 'journal', tier: 'gold', ico: '🏛️', name: 'Mémoire de l’Empire', desc: 'Noter 50 séances dans le journal.', goal: 50, val: jCount('journal') },
  { id: 'npc20', cat: 'journal', tier: 'silver', ico: '🎭', name: 'Carnet d’adresses', desc: 'Rencontrer 20 PNJ.', goal: 20, val: jCount('npcs') },
  { id: 'dead5', cat: 'journal', tier: 'silver', ico: '🪦', name: 'Nécrologue', desc: 'Voir mourir 5 PNJ.', goal: 5, val: jCount('npcs', (n) => n.dead) },
  { id: 'places10', cat: 'journal', tier: 'silver', ico: '🗺️', name: 'Grand voyageur', desc: 'Visiter 10 lieux.', goal: 10, val: jCount('lieux') },
];
const BY_ID = Object.fromEntries(TROPHIES.map((t) => [t.id, t]));
// Trophées comptés à partir d'événements : pas de rattrapage possible
const EVENT = new Set(['crit', 'fumble', 'rolls', 'luckSave', 'sl6', 'roll01', 'roll100', 'hits', 'downed', 'resolve', 'fate', 'casts', 'prayers', 'critCast', 'major']);

// Jour de la séance (AAAA-MM-JJ, comme les dates du journal) : jusqu'à 6 h du matin, c'est encore la veille
export function sessionDay(t = Date.now()) {
  const d = new Date(t - 6 * 3600e3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const DAYS_KEPT = 60;

function ensure(c) {
  const fresh = !c.trophies;
  c.trophies ||= { since: Date.now(), got: {}, stats: {} };
  c.trophies.got ||= {}; c.trophies.stats ||= {}; c.trophies.days ||= {}; c.trophies.stats.lastAt ||= {};
  return fresh;
}

export const visible = (c, t) => !t.magic || !!c.trophies?.got?.[t.id] || isCaster(c);

export function progress(c, t, j) {
  let v = 0;
  try { v = +t.val(c, j) || 0; } catch { v = 0; }
  return { v, pct: Math.min(1, v / t.goal), done: v >= t.goal };
}

// ---------- Compter les événements ----------
// ev : 'roll' { r, weapon, spell, prayer, cast, critCast } · 'luckSave' · 'major' · 'fate' · 'resolve' · 'downed'
export function record(c, ev, d = {}) {
  ensure(c);
  const s = c.trophies.stats;
  const key = sessionDay();
  const days = c.trophies.days;
  if (!days[key]) {
    days[key] = {};
    Object.keys(days).sort().slice(0, -DAYS_KEPT).forEach((k) => delete days[k]); // garde les 60 dernières séances
  }
  const day = days[key];
  // Total et séance du jour ; lastAt : moment du dernier (pour les trophées tournants)
  const inc = (k, n = 1) => { s[k] = (+s[k] || 0) + n; day[k] = (+day[k] || 0) + n; if (['crit', 'fumble', 'downed', 'major'].includes(k)) s.lastAt[k] = Date.now(); };
  if (ev === 'roll') {
    const r = d.r;
    inc('rolls');
    if (r.success) inc('ok');
    if (r.success && r.sl > (+s.bestSL || 0)) { s.bestSL = r.sl; s.bestSLAt = Date.now(); }
    if (r.success && r.sl > (+day.bestSL || 0)) day.bestSL = r.sl;
    if (r.critical) inc('crit');
    if (r.fumble) {
      inc('fumble');
    }
    if (r.success && r.sl >= 6) inc('sl6');
    if (r.roll === 1) inc('roll01');
    if (r.roll === 100) inc('roll100');
    if (d.weapon && r.success) inc('hits');
    if (d.cast) inc('casts');
    if (d.critCast) inc('critCast');
    if (d.prayer && r.success) inc('prayers');
  } else if (EVENT.has(ev)) inc(ev);
}

// ---------- Vérifier ce qui vient d'être obtenu ----------
// Renvoie true si un trophée a été ajouté à la fiche (à enregistrer). ses : séance du journal en cours.
export function check(c, j, ses = null) {
  if (!c) return false;
  const silent = ensure(c); // première fois : rattrapage sans animation
  const got = c.trophies.got;
  let changed = silent;
  for (const t of TROPHIES) {
    if (got[t.id] || !progress(c, t, j).done) continue;
    got[t.id] = { at: Date.now(), ...(ses ? { ses } : {}), ...(silent ? { old: 1 } : {}) };
    changed = true;
    if (!silent) announce(t);
  }
  return changed;
}

export const count = (c) => {
  const list = TROPHIES.filter((t) => visible(c, t));
  return { got: list.filter((t) => c.trophies?.got?.[t.id]).length, total: list.length };
};
export const byId = (id) => BY_ID[id];

// ---------- Annonce : médaillon ----------
const gentle = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const queue = [];
let playing = false;
let waitUntil = 0; // laisse finir l'effet « level up » en cours
export function holdFor(ms) { waitUntil = Math.max(waitUntil, Date.now() + ms); }

let actx = null;
function chime(tier) {
  if (!soundOn()) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t0 = actx.currentTime + 0.02;
    const bell = (f, t, len, vol) => {
      // cloche : fondamentale + partiels inharmoniques qui s'éteignent vite
      [[1, 1], [2.76, 0.35], [5.4, 0.15]].forEach(([k, v]) => {
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f * k, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len / k ** 0.5);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len + 0.05);
      });
    };
    const base = tier === 'gold' ? 659.25 : tier === 'silver' ? 587.33 : 523.25;
    const notes = tier === 'gold' ? [1, 1.25, 1.5, 2, 2.5] : tier === 'silver' ? [1, 1.25, 1.5, 2] : [1, 1.5, 2];
    notes.forEach((k, i) => bell(base * k, t0 + 0.18 + i * 0.11, 1.4, 0.1));
    // choc sourd du médaillon qui retombe
    const o = actx.createOscillator(); const g = actx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(60, t0 + 0.15);
    g.gain.setValueAtTime(0.25, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.25);
  } catch { /* pas de son */ }
}

export const medal = (t, locked = false, cls = '') => `<span class="tro-medal ${locked ? 'locked' : t.tier} ${cls}" aria-hidden="true"><span class="tro-ico">${locked && t.secret ? '?' : t.ico}</span></span>`;

// Annonce libre (trophée tournant, distinction de séance) : { ico, name, desc, tier, kicker }
export function announceCustom(o) { announce({ ...o, custom: true }); }
function announce(t) {
  queue.push(t);
  if (!playing) { playing = true; setTimeout(pump, 400); }
}
// Attend qu'aucune fenêtre ne soit ouverte (résultat d'un jet) ni de dés 3D en train de rouler
function blocked() {
  return document.getElementById('dlg')?.open || document.querySelector('dialog.dice3d[open]') || Date.now() < waitUntil;
}
function pump() {
  if (!queue.length) { playing = false; return; }
  playing = true;
  if (blocked()) { setTimeout(pump, 350); return; }
  show(queue.shift(), queue.length);
}

function show(t, more) {
  const el = document.createElement('div');
  el.className = `tro-fx ${t.tier} ${gentle() ? 'gentle' : ''}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="tro-back"></div>
    <div class="tro-card">
      <div class="tro-rays"></div>
      ${medal(t, false, 'big')}
      <div class="tro-kicker">${t.kicker || (t.secret ? 'Trophée secret débloqué' : 'Trophée débloqué')}</div>
      <div class="tro-name"></div>
      <div class="tro-desc"></div>
      <div class="tro-tier">${t.badge || TIERS[t.tier]}${more ? ` · encore ${more}` : ''}</div>
    </div>`;
  el.querySelector('.tro-name').textContent = t.name;
  el.querySelector('.tro-desc').textContent = t.desc;
  document.body.appendChild(el);
  chime(t.tier);
  if (!gentle()) {
    // éclats de la couleur du rang autour du médaillon
    const card = el.querySelector('.tro-card');
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('i'); p.className = 'tro-spark';
      const a = (i / 22) * Math.PI * 2; const d = 90 + Math.random() * 90;
      p.style.setProperty('--dx', `${Math.cos(a) * d}px`); p.style.setProperty('--dy', `${Math.sin(a) * d}px`);
      p.style.animationDelay = `${520 + Math.random() * 120}ms`;
      card.appendChild(p);
    }
  }
  navigator.vibrate?.([30, 60, 30]);
  let done = false;
  const close = () => {
    if (done) return; done = true;
    el.classList.add('out');
    setTimeout(() => { el.remove(); setTimeout(pump, 250); }, 380);
  };
  el.addEventListener('click', close);
  setTimeout(close, t.tier === 'gold' ? 4200 : 3400);
}
