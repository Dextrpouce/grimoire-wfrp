// Écriture au stylet sur tablette (pensé pour Android : Lenovo Tab Plus + Lenovo Pen Plus, Samsung + S Pen…).
// 1. Paume posée : pendant qu'on utilise le stylet (et 2,5 s après), les touchers du doigt sont ignorés :
//    la paume ne fait plus défiler la page, n'appuie plus sur les boutons et ne retire plus le curseur du champ.
// 2. Zone d'écriture : toucher un champ de texte avec le stylet l'ouvre en grand, par-dessus tout le reste.
//    On y écrit tranquillement (écriture manuscrite du clavier), la paume posée ; « Terminé » recopie le texte.
// Le doigt fonctionne comme avant dès qu'on n'utilise plus le stylet. Les deux se désactivent dans le menu.
const KEYS = { guard: 'whfrp4.palm', zone: 'whfrp4.penZone' };
export const settings = {
  get guard() { return localStorage.getItem(KEYS.guard) !== 'off'; },
  set guard(v) { localStorage.setItem(KEYS.guard, v ? 'on' : 'off'); },
  get zone() { return localStorage.getItem(KEYS.zone) !== 'off'; },
  set zone(v) { localStorage.setItem(KEYS.zone, v ? 'on' : 'off'); },
};
export const penSeen = () => seen;

const PEN_WINDOW = 2500; // ms après le dernier contact ou survol du stylet
let lastPen = 0; let seen = false;
const penActive = () => settings.guard && seen && Date.now() - lastPen < PEN_WINDOW;
// Pointes du stylet posées sur l'écran : position actuelle de chacune (pointerId → { x, y })
const penDown = new Map();
const markPen = (e) => {
  if (e.pointerType !== 'pen') return;
  lastPen = Date.now(); seen = true;
  if (e.type === 'pointerup' || e.type === 'pointercancel') penDown.delete(e.pointerId);
  else if (e.type === 'pointerdown' || penDown.has(e.pointerId)) penDown.set(e.pointerId, { x: e.clientX, y: e.clientY });
};
// Le stylet est vu au contact et au survol (le Pen Plus est détecté à quelques millimètres de l'écran)
for (const t of ['pointerover', 'pointermove', 'pointerup', 'pointercancel']) document.addEventListener(t, markPen, { capture: true, passive: true });
document.addEventListener('pointerdown', (e) => {
  markPen(e);
  // Paume : les zones qui écoutent directement le doigt (carte) ne la reçoivent plus ; le croquis la gère lui-même
  if (e.pointerType === 'touch' && penActive() && !e.target.closest?.('.sk-canvas')) e.stopPropagation();
}, { capture: true });

// Un contact tactile vient-il du stylet ? Chrome Android envoie aussi des « touch » pour le stylet, mais ne les
// marque pas toujours « stylus » : on les reconnaît aussi à leur position, celle de la pointe du stylet.
const atPen = (t) => [...penDown.values()].some((p) => Math.abs(p.x - t.clientX) < 4 && Math.abs(p.y - t.clientY) < 4);
const fromPen = (t) => t.touchType === 'stylus' || atPen(t);
const isStylus = (e) => [...e.changedTouches].some(fromPen);
// Que des touchers de doigt (paume) : aucun ne vient du stylet
const onlyFingers = (e) => ![...e.changedTouches].some(fromPen);

// Champs qui s'ouvrent dans la zone d'écriture
const TEXT_TYPES = ['', 'text', 'email'];
function writable(el) {
  if (!el || el.disabled || el.readOnly || el.closest('.pen-zone')) return false;
  if (el.tagName === 'TEXTAREA') return true;
  return el.tagName === 'INPUT' && TEXT_TYPES.includes((el.getAttribute('type') || '').toLowerCase()) && el.type !== 'password';
}

document.addEventListener('touchstart', (e) => {
  const t = e.target;
  if (zone.open) {
    // Dans la zone : le doigt ne déplace pas le curseur (paume) ; les boutons restent utilisables
    if (!isStylus(e) && !t.closest?.('button')) e.preventDefault();
    return;
  }
  if (isStylus(e)) {
    if (settings.zone && writable(t)) { e.preventDefault(); openZone(t); }
    return;
  }
  if (penActive() && !t.closest?.('.sk-canvas')) e.preventDefault(); // paume : ni clic, ni défilement, ni changement de champ
}, { capture: true, passive: false });
// Un toucher refusé à son début l'est jusqu'au bout (pas de défilement) : il ne reste qu'à ne jamais
// bloquer un trait du stylet, sinon l'écriture manuscrite d'Android ne reçoit rien.
document.addEventListener('touchmove', (e) => {
  if ((penActive() || zone.open) && onlyFingers(e) && !e.target.closest?.('.sk-canvas')) e.preventDefault();
}, { capture: true, passive: false });

// ---------- Zone d'écriture ----------
const zone = { open: false, el: null, dlg: null };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function labelOf(el) {
  const field = el.closest('.field');
  const lab = field?.querySelector('label');
  const txt = lab ? [...lab.childNodes].filter((n) => n.nodeType === 3 || n.tagName === 'B').map((n) => n.textContent).join(' ').trim() : '';
  if (txt) return txt;
  if (el.closest('.j-head')) return el.type === 'date' ? 'Date' : 'Titre de la séance';
  if (el.dataset.jt) return 'Piste';
  return el.placeholder || el.getAttribute('aria-label') || 'Texte';
}
function openZone(el) {
  zone.el = el;
  const multi = el.tagName === 'TEXTAREA';
  // Le champ d'origine « reçoit » le début de saisie : le journal note sa valeur de départ (rien n'est écrasé)
  el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  const d = document.createElement('dialog');
  d.className = 'pen-zone';
  d.innerHTML = `<form class="pz-card" method="dialog">
    <div class="pz-head"><b>${esc(labelOf(el))}</b><span class="spacer"></span>
      <button type="button" class="btn ghost small" data-pz="cancel">Annuler</button>
      <button type="button" class="btn gold small" data-pz="ok">Terminé</button></div>
    ${multi ? '<textarea class="pz-text"></textarea>' : '<input class="pz-text" autocomplete="off">'}
    <p class="small muted pz-hint">Écris au stylet, la paume posée : le doigt est ignoré dans cette zone. ${multi ? '' : 'Entrée = Terminé. '}Astuce : sur le clavier, choisis l’écriture manuscrite.</p>
  </form>`;
  const box = d.querySelector('.pz-text');
  box.value = el.value; box.placeholder = el.placeholder || '';
  document.body.append(d);
  d.showModal(); zone.open = true; zone.dlg = d;
  document.body.classList.add('no-scroll');
  box.focus(); box.setSelectionRange?.(box.value.length, box.value.length);
  const close = (save) => {
    if (!zone.open) return;
    zone.open = false;
    if (save && box.value !== el.value) {
      el.value = box.value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    d.close(); d.remove(); document.body.classList.remove('no-scroll');
    // Ajout rapide (PNJ, lieu, piste…) : « Terminé » ajoute directement
    const form = el.closest('form.quick-add');
    if (save && form && el.value.trim()) form.requestSubmit();
  };
  d.querySelector('[data-pz=ok]').onclick = () => close(true);
  d.querySelector('[data-pz=cancel]').onclick = () => close(false);
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(false); }); // touche Retour / Échap
  if (!multi) box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); close(true); } });
  d.querySelector('form').onsubmit = (e) => e.preventDefault();
}
