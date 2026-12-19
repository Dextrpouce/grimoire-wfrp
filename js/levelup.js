// Effet « level up » façon jeu vidéo, joué à chaque augmentation achetée avec l'XP :
// gerbe d'étincelles et onde dorée là où l'on a touché, « +1 » qui s'envole, grand titre
// au centre avec rayons de lumière, éclat doré sur la valeur qui vient de monter, petit
// arpège synthétisé (Web Audio, rien à télécharger). Plusieurs achats d'un coup (conseiller,
// « Terminer l'échelon ») : les effets s'enchaînent, chaque note un peu plus aiguë (combo).
import { soundOn } from './sound.js';

let last = null; // dernier endroit touché (pour faire partir l'effet du bouton +)
document.addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);

const gentle = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const queue = [];
let busy = false;
let combo = 0;
let comboTimer;
let banner = null;
let bannerTimer;

// ---------- Son : arpège « 8 bits » montant + scintillement ----------
let ctx = null;
function tone(a, freq, t, len, type, vol) {
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + len + 0.02);
}
function chime(step, big) {
  if (!soundOn()) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + 0.01;
    const k = 2 ** (Math.min(step, 12) / 12); // chaque achat du combo monte d'un demi-ton
    const notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(ctx, f * k, t + i * 0.065, 0.16, 'square', 0.05));
    tone(ctx, notes.at(-1) * k, t + notes.length * 0.065, big ? 0.7 : 0.45, 'triangle', 0.12);
    for (let i = 0; i < 6; i++) tone(ctx, 2600 * k + Math.random() * 1800, t + 0.25 + i * 0.045, 0.08, 'sine', 0.025);
  } catch { /* pas de son, tant pis */ }
}

// ---------- Visuel ----------
function layer() {
  let el = document.getElementById('lvlfx');
  if (!el) { el = document.createElement('div'); el.id = 'lvlfx'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  return el;
}
const rm = (el, ms) => setTimeout(() => el.remove(), ms);

function burst(L, x, y, big) {
  const ring = (cls, delay) => {
    const r = document.createElement('div'); r.className = `lvl-ring ${cls}`;
    r.style.left = `${x}px`; r.style.top = `${y}px`; r.style.animationDelay = `${delay}ms`;
    L.appendChild(r); rm(r, 1000 + delay);
  };
  ring('', 0); ring('thin', 120);
  const n = big ? 30 : 18;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const d = 50 + Math.random() * (big ? 140 : 90);
    p.className = `lvl-spark${Math.random() < 0.35 ? ' star' : ''}`;
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    p.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    p.style.setProperty('--dy', `${Math.sin(a) * d - 30}px`);
    p.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
    p.style.animationDuration = `${650 + Math.random() * 450}ms`;
    L.appendChild(p); rm(p, 1200);
  }
  const plus = document.createElement('div'); plus.className = 'lvl-plus';
  plus.textContent = big ? '★' : '+1';
  plus.style.left = `${x}px`; plus.style.top = `${y}px`;
  L.appendChild(plus); rm(plus, 1300);
}

function showBanner(L, title, sub, big) {
  if (!banner) {
    banner = document.createElement('div'); banner.className = 'lvl-banner-fx';
    banner.innerHTML = '<div class="lvl-rays"></div><div class="lvl-title"></div><div class="lvl-sub"></div><div class="lvl-combo"></div>';
    L.appendChild(banner);
  }
  banner.classList.toggle('big', !!big);
  banner.querySelector('.lvl-title').textContent = title;
  banner.querySelector('.lvl-sub').textContent = sub || '';
  banner.querySelector('.lvl-combo').textContent = combo > 1 ? `×${combo}` : '';
  // relance l'animation d'apparition à chaque achat
  banner.classList.remove('pop', 'out'); void banner.offsetWidth; banner.classList.add('pop');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    const b = banner; if (!b) return;
    b.classList.add('out'); banner = null; rm(b, 450);
  }, big ? 1900 : 1300);
}

function flash(L) {
  const f = document.createElement('div'); f.className = 'lvl-flash';
  L.appendChild(f); rm(f, 700);
}

// Éclat doré sur la valeur qui vient de monter (une fois la fiche redessinée)
function glow(sel) {
  if (!sel) return;
  requestAnimationFrame(() => setTimeout(() => {
    const el = document.querySelector(sel); if (!el) return;
    el.classList.remove('lvl-glow'); void el.offsetWidth; el.classList.add('lvl-glow');
    setTimeout(() => el.classList.remove('lvl-glow'), 1300);
  }, 30));
}

function play(o) {
  combo++;
  clearTimeout(comboTimer); comboTimer = setTimeout(() => { combo = 0; }, 1500);
  chime(combo - 1, o.big);
  const L = layer();
  const fresh = last && Date.now() - last.t < 4000;
  const x = fresh ? last.x : innerWidth / 2; const y = fresh ? last.y : innerHeight / 2;
  if (!gentle()) { burst(L, x, y, o.big); if (o.big) flash(L); }
  showBanner(L, o.title, o.sub, o.big);
  banner.style.top = y < innerHeight * 0.5 ? '64%' : '30%'; // loin du doigt, pour voir la valeur monter
  glow(o.glow);
}

function next() {
  const o = queue.shift();
  if (!o) { busy = false; return; }
  busy = true; play(o);
  setTimeout(next, queue.length > 6 ? 160 : 340); // longs achats groupés : on accélère
}

// Décrit l'augmentation à partir de la ligne d'historique (« CC +1 (→ 42) hors carrière », « Talent X (2e fois) »…)
export function levelUp(label = '', undo = {}) {
  const clean = label.replace(/ hors carrière$/, '');
  const to = clean.match(/\+1 \(→ (\d+)\)/);
  let title = 'LEVEL UP !'; let sub = clean; let big = false; let sel = null;
  if (undo.type === 'char' || undo.type === 'skill') {
    const name = clean.replace(/ \+1 \(→ \d+\)$/, '');
    sub = to ? `${name}  ${+to[1] - 1} ➜ ${to[1]}` : name;
    sel = undo.type === 'char' ? `.char[data-k="${undo.key}"]` : `.skill[data-id="${undo.id}"]`;
  } else if (undo.type === 'talent') {
    const m = clean.match(/^Talent (.+?)(?: \((\d+)e fois\))?(?: \(offert.*)?$/);
    const times = m?.[2] ? +m[2] : 1;
    title = times > 1 ? 'LEVEL UP !' : 'NOUVEAU TALENT !';
    sub = m ? `${m[1]}${times > 1 ? `  niv. ${times}` : ''}` : clean;
  } else if (undo.type === 'spell') {
    title = 'SORT APPRIS !'; sub = clean.replace(/^Sort /, '');
  } else if (undo.type === 'level') {
    title = 'ÉCHELON SUPÉRIEUR !'; sub = clean.replace(/^Échelon \d+ : /, ''); big = true;
  } else if (undo.type === 'career') {
    title = 'NOUVELLE CARRIÈRE !'; sub = clean.replace(/^Nouvelle carrière : /, ''); big = true;
  }
  queue.push({ title, sub, big, glow: sel });
  if (!busy) next();
}
