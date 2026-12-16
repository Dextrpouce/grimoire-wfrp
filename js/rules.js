// Règles Warhammer Fantasy Roleplay 4e édition (VF)

export const CHARS = [
  { key: 'CC', name: 'Capacité de Combat' },
  { key: 'CT', name: 'Capacité de Tir' },
  { key: 'F', name: 'Force' },
  { key: 'E', name: 'Endurance' },
  { key: 'I', name: 'Initiative' },
  { key: 'Ag', name: 'Agilité' },
  { key: 'Dex', name: 'Dextérité' },
  { key: 'Int', name: 'Intelligence' },
  { key: 'FM', name: 'Force Mentale' },
  { key: 'Soc', name: 'Sociabilité' },
];

export const BASIC_SKILLS = [
  ['Art', 'Dex'], ['Athlétisme', 'Ag'], ['Calme', 'FM'], ['Charme', 'Soc'],
  ['Chevaucher', 'Ag'], ['Commandement', 'Soc'], ["Conduite d'attelage", 'Ag'],
  ['Corps à corps (base)', 'CC'], ['Discrétion', 'Ag'], ['Divertissement', 'Soc'],
  ['Emprise animaux', 'FM'], ['Escalade', 'F'], ['Esquive', 'Ag'], ['Intimidation', 'F'],
  ['Intuition', 'I'], ['Marchandage', 'Soc'], ['Navigation', 'I'], ['Pari', 'Int'],
  ['Perception', 'I'], ['Ragot', 'Soc'], ['Ramer', 'F'], ['Résistance', 'E'],
  ["Résistance à l'alcool", 'E'], ['Subornation', 'Soc'], ['Survie en extérieur', 'Int'],
];

// Compétences proposées à l'ajout (groupées ou avancées)
export const OTHER_SKILLS = [
  ['Corps à corps', 'CC'], ['Projectiles', 'CT'], ['Crochetage', 'Dex'], ['Dressage', 'Int'],
  ['Escamotage', 'Dex'], ['Évaluation', 'Int'], ['Focalisation', 'FM'], ['Guérison', 'Int'],
  ['Langue', 'Int'], ['Métier', 'Dex'], ['Musicien', 'Dex'], ['Natation', 'F'],
  ['Pistage', 'I'], ['Pose de pièges', 'Dex'], ['Prière', 'Soc'], ['Recherche', 'Int'],
  ['Représentation', 'Ag'], ['Savoir', 'Int'], ['Signes secrets', 'Int'],
  ['Soins aux animaux', 'Int'], ['Voile', 'Ag'],
];

// Les 8 classes et leurs carrières (noms traduits de la VO : suggestions, le nom reste modifiable)
export const CLASSES = {
  'Érudits': ['Apothicaire', 'Ingénieur', 'Avocat', 'Nonne', 'Médecin', 'Prêtre', 'Érudit', 'Sorcier'],
  'Citadins': ['Agitateur', 'Artisan', 'Mendiant', 'Enquêteur', 'Marchand', 'Ratier', 'Citadin', 'Garde'],
  'Courtisans': ['Conseiller', 'Artiste', 'Duelliste', 'Émissaire', 'Noble', 'Serviteur', 'Espion', 'Intendant'],
  'Ruraux': ['Bailli', 'Sorcière de village', 'Herboriste', 'Chasseur', 'Mineur', 'Mystique', 'Éclaireur', 'Villageois'],
  'Itinérants': ['Chasseur de primes', 'Cocher', 'Saltimbanque', 'Flagellant', 'Messager', 'Colporteur', 'Patrouilleur routier', 'Répurgateur'],
  'Riverains': ['Batelier', 'Pilote fluvial', 'Patrouilleur fluvial', 'Riverain', 'Marin', 'Contrebandier', 'Débardeur', 'Naufrageur'],
  'Roublards': ['Entremetteur', 'Charlatan', 'Receleur', 'Pilleur de tombes', 'Hors-la-loi', 'Racketteur', 'Voleur', 'Sorcier sauvage'],
  'Guerriers': ['Cavalier', 'Garde du corps', 'Chevalier', 'Gladiateur', 'Spadassin', 'Soldat', 'Tueur', 'Prêtre guerrier'],
};

// Anciens noms de classe → nom actuel
const CLASS_ALIASES = { Paysans: 'Ruraux', Bourgeois: 'Citadins' };
export const canonClass = (name) => CLASS_ALIASES[name] || name || '';

export function classOfCareer(name) {
  const n = norm(name);
  return Object.keys(CLASSES).find((k) => CLASSES[k].some((x) => norm(x) === n)) || '';
}

export const SPECIES = {
  'Humain': { move: 4, sb: true },
  'Nain': { move: 3, sb: true },
  'Halfling': { move: 3, sb: false },
  'Haut Elfe': { move: 5, sb: true },
  'Elfe Sylvain': { move: 5, sb: true },
  'Gnome': { move: 3, sb: false },
  'Ogre': { move: 6, sb: true },
};

// États : icône, aide-mémoire court (résumé, voir le livre pour le détail),
// allTests = −10 par niveau à tous les tests (compté dans le malus du lanceur de dés)
export const CONDITIONS = [
  { name: 'Hémorragique', stack: true, icon: '🩸', effect: 'Perd 1 Blessure par niveau à la fin du round.' },
  { name: 'Sonné', stack: true, icon: '💫', allTests: true, effect: '−10 par niveau aux tests ; actions limitées.' },
  { name: 'À terre', stack: false, icon: '⤵️', effect: 'Au sol : plus facile à toucher en mêlée. Se relever coûte un déplacement.' },
  { name: 'Épuisé', stack: true, icon: '😮‍💨', allTests: true, effect: '−10 par niveau aux tests. Se soigne par le repos.' },
  { name: 'Empoisonné', stack: true, icon: '☠️', allTests: true, effect: '−10 par niveau aux tests ; le poison continue d\'agir à chaque round.' },
  { name: 'En flammes', stack: true, icon: '🔥', effect: 'Brûle à chaque fin de round tant que le feu n\'est pas éteint.' },
  { name: 'Aveuglé', stack: true, icon: '🕶️', effect: '−10 par niveau aux tests utilisant la vue ; plus facile à toucher.' },
  { name: 'Assourdi', stack: true, icon: '🔇', effect: '−10 par niveau aux tests utilisant l\'ouïe ; plus facile à surprendre.' },
  { name: 'Empêtré', stack: true, icon: '🕸️', effect: 'Ne peut pas se déplacer ; −10 par niveau aux tests physiques.' },
  { name: 'Brisé', stack: true, icon: '💔', allTests: true, effect: 'Terrifié : cherche à fuir ; −10 par niveau aux autres tests.' },
  { name: 'Surpris', stack: false, icon: '❗', effect: 'Aucune action ce round ; disparaît à la fin du round.' },
  { name: 'Inconscient', stack: false, icon: '💤', effect: 'Hors de combat, sans défense.' },
];

// Malus des états qui touchent tous les tests : { value: -20, from: ['Sonné 1', 'Épuisé 1'] }
export function conditionPenalty(c) {
  let levels = 0;
  const from = [];
  for (const cd of CONDITIONS) {
    const n = +c.health.conditions?.[cd.name] || 0;
    if (cd.allTests && n > 0) { levels += n; from.push(`${cd.name} ${n}`); }
  }
  return { value: -10 * levels, from };
}

export const LOCATIONS = [
  { key: 'tete', name: 'Tête', range: '01-09' },
  { key: 'brasG', name: 'Bras gauche', range: '10-24' },
  { key: 'brasD', name: 'Bras droit', range: '25-44' },
  { key: 'corps', name: 'Corps', range: '45-79' },
  { key: 'jambeG', name: 'Jambe gauche', range: '80-89' },
  { key: 'jambeD', name: 'Jambe droite', range: '90-00' },
];

// Coût d'UNE augmentation, selon le nombre d'augmentations déjà prises
const CHAR_COST = [25, 30, 40, 50, 70, 90, 120, 150, 190, 230, 280, 330, 390, 450, 520];
const SKILL_COST = [10, 15, 20, 30, 40, 60, 80, 110, 140, 180, 220, 270, 320, 380, 440];

export function advanceCost(type, current, inCareer = true) {
  const table = type === 'char' ? CHAR_COST : SKILL_COST;
  const base = table[Math.min(Math.floor(current / 5), table.length - 1)];
  return inCareer ? base : base * 2;
}

// Règles de la table (par défaut) ou du livre (« book ») : coût des talents et magie
// Choix du groupe (ou de l'appareil sans groupe), donné par l'appli à chaque affichage ;
// null : pas encore de choix, on garde celui noté sur la fiche (anciennes fiches)
let tableRules = null;
export const setTableRules = (v) => { tableRules = v ?? null; };
export const houseRules = (c) => (tableRules ?? c?.houseRules) !== 'book';
// Coût du prochain niveau d'un talent. Livre : 100 XP × niveau visé (100, 200, 300…).
// Table : 200 XP + 100 XP par niveau déjà pris (200, 300, 400…). Hors carrière : doublé.
export function talentCost(timesTaken, inCareer = true, c = null) {
  const base = houseRules(c) ? 200 + 100 * timesTaken : 100 * (timesTaken + 1);
  return inCareer ? base : base * 2;
}

export const LEVEL_UP_COST = 100;
export function careerChangeCost(levelCompleted) { return levelCompleted ? 100 : 200; }

// ---------- Valeurs dérivées ----------
export const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

// Talents qui donnent +5 permanent à une caractéristique (hors augmentations achetées)
export const CHAR_TALENTS = {
  CC: ['Guerrier-Né', 'Warrior Born'], CT: ['Tireur précis', 'Tireur de précision', 'Bon Tireur', 'Marksman'], F: ['Très Fort', 'Very Strong'],
  E: ['Forte constitution', 'Très Résistant', 'Very Resilient'], I: ["Vif d'Esprit", 'Sharp'], Ag: ['Réflexes Éclairs', 'Lightning Reflexes'],
  Dex: ['Doigt Agile', 'Doigts Agiles', 'Nimble Fingered'], Int: ['Perspicace', 'Intelligent', 'Savvy'],
  FM: ['Sang-froid', "Calme d'Esprit", 'Coolheaded'], Soc: ['Charismatique', 'Charmant', 'Suave'],
};

// Bonus de talent d'une caractéristique : { value, names } (ex. { value: 5, names: ['Très Fort'] })
export function talentCharBonus(c, key) {
  const names = [];
  let value = 0;
  for (const n of CHAR_TALENTS[key] || []) {
    const t = c.talents?.find((x) => norm(x.name) === norm(n));
    if (t && +t.times > 0) { value += 5 * (+t.times || 1); names.push(t.name); }
  }
  return { value, names };
}

// Effets des objets et armes du Sac (magiques ou non) : o.effects = [{ target: 'Dex' | 'Corps à corps (Escrime)', value: 10 }].
// Comptés partout (caractéristiques, compétences, tests) tant que l'objet est actif (pas de it.magicOff).
// Une arme : ses effets de combat (CC, CT, Corps à corps, Projectiles) ne valent que pour ses propres jets (weaponSkill) ;
// ses autres effets (Focalisation, Dex…) comptent partout tant qu'elle est en main.
const isCharKey = (k) => CHARS.some((x) => x.key === k);
export const isCombatTarget = (t) => t === 'CC' || t === 'CT' || /^(corps a corps|projectiles)\b/.test(norm(t));
export function activeItemEffects(c) {
  const out = [];
  const list = [...(c.items || []).map((o) => [o, false]), ...(c.weapons || []).map((o) => [o, true])];
  for (const [it, weapon] of list) {
    if (it.magicOff || !(+(it.qty ?? 1) > 0)) continue;
    for (const e of it.effects || []) if (e.target && +e.value && !(weapon && isCombatTarget(e.target))) out.push({ target: e.target, value: +e.value, name: it.name || 'Objet' });
  }
  // Armure : ses effets comptent partout tant qu'elle est portée
  for (const a of c.armour || []) {
    if (!a.equipped) continue;
    for (const e of a.effects || []) if (e.target && +e.value) out.push({ target: e.target, value: +e.value, name: a.name || 'Armure' });
  }
  return out;
}
const sumEffects = (list) => ({ value: list.reduce((t, e) => t + e.value, 0), names: list.map((e) => `${e.value > 0 ? '+' : ''}${e.value} ${e.name}`) });
// Bonus d'objet d'une caractéristique : { value, names }
export const itemCharBonus = (c, key) => sumEffects(activeItemEffects(c).filter((e) => e.target === key));
// Bonus d'objet d'une compétence : « Corps à corps » vaut pour toutes ses spécialisations, « Corps à corps (Escrime) » pour celle-là
export function itemSkillBonus(c, s) {
  // « Corps à corps (base) » est aussi une forme de « Corps à corps »
  const full = norm(skillLabel(s)); const name = norm(s.name); const root = full.replace(/\s*\(.*\)$/, '');
  return sumEffects(activeItemEffects(c).filter((e) => !isCharKey(e.target) && [full, name, root].includes(norm(e.target))));
}
// Magique : objet coché « Objet magique », arme avec l'atout « Magique »
export const isMagic = (o) => !!o?.magic || parseQualities(o?.qualities).known.some((k) => k.q.name === 'Magique');
// « +10 Focalisation », « +20 en Escalade », « −10 Dex » → effet { target, value } ; null si la cible est inconnue
export function effectFromText(c, text) {
  const m = String(text || '').trim().match(/^([+\-−]\s*\d+)\s*(?:en |a |à |au |aux |de )?(.+)$/i);
  if (!m) return null;
  const value = +m[1].replace(/[\s−]/g, (x) => (x === '−' ? '-' : ''));
  const t = norm(m[2]).replace(/^incantation$/, 'langue (magick)').replace(/^langue\s*\(?\s*magick\s*\)?$/, 'langue (magick)');
  const ch = CHARS.find((x) => norm(x.key) === t || norm(x.name) === t);
  if (ch) return { target: ch.key, value };
  const names = [...(c.skills || []).map((s) => skillLabel(s)), ...BASIC_SKILLS.map((x) => x[0]), ...OTHER_SKILLS.map((x) => x[0]), 'Langue (Magick)'];
  const sk = names.find((n) => norm(n) === t);
  return sk ? { target: sk, value } : null;
}
// Texte court d'un effet : « +10 Dex », « +20 Corps à corps (Escrime) »
export const effectLabel = (e) => `${+e.value > 0 ? '+' : +e.value < 0 ? '−' : ''}${Math.abs(+e.value || 0)} ${e.target}`;

export function charValue(c, key) {
  const ch = c.chars[key];
  return (+ch.initial || 0) + (+ch.advances || 0) + (+ch.modifier || 0) + talentCharBonus(c, key).value + itemCharBonus(c, key).value;
}
export const bonus = (v) => Math.floor(v / 10);
export const charBonus = (c, key) => bonus(charValue(c, key));

export function skillLabel(s) { return s.spec ? `${s.name} (${s.spec})` : s.name; }
export function skillValue(c, s) { return charValue(c, s.char) + (+s.advances || 0) + itemSkillBonus(c, s).value; }

export function talentTimes(c, name) {
  const t = c.talents.find((t) => norm(t.name) === norm(name));
  return t ? +t.times || 0 : 0;
}

// Version Khaos : Robuste = +BE Blessures ; Dur à cuire = ancien Mâchoire d'acier (pas de Blessures)
const HARDY_NAMES = ['Robuste', 'Hardy'];

// Maximum d'un talent : « 2 », « Bonus de I », « Bonus de Force Mentale », « Bonus Sociabilite »…
// (null = pas de limite connue). L'ordre compte : « force mentale » avant « force ».
const MAX_WORDS = [
  [/force\s+mentale|\bfm\b|\bwp\b/, 'FM'], [/capacite\s+(de\s+)?combat|\bcc\b|\bws\b/, 'CC'],
  [/capacite\s+(de\s+)?tir|\bct\b|\bbs\b/, 'CT'], [/sociabilite|\bsoc\b|\bfel\b/, 'Soc'],
  [/intelligence|\bint\b/, 'Int'], [/dexterite|\bdex\b|\bdxt\b/, 'Dex'], [/agilite|\bag\b/, 'Ag'],
  [/endurance|\be\b|\bt\b/, 'E'], [/initiative|instinct|\bi\b/, 'I'], [/force|\bf\b|\bs\b/, 'F'],
];
export function maxChar(spec) {
  const s = norm(spec);
  if (!s.startsWith('bonus')) return null;
  const rest = s.replace(/^bonus\s*(de\s+|d'\s*|d\s+)?/, '');
  return MAX_WORDS.find(([re]) => re.test(rest))?.[1] || null;
}
export function talentMax(c, spec) {
  const s = String(spec ?? '').trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return +s;
  if (/niveau de carriere|echelon/.test(norm(s))) return careerLevel(c);
  const k = maxChar(s);
  return k ? Math.max(1, charBonus(c, k)) : null;
}

export function woundsBreakdown(c) {
  const sp = SPECIES[c.species] || SPECIES['Humain'];
  const sb = sp.sb ? charBonus(c, 'F') : 0;
  const tb2 = charBonus(c, 'E') * 2;
  const wpb = charBonus(c, 'FM');
  const hardy = HARDY_NAMES.reduce((n, name) => n + talentTimes(c, name), 0) * charBonus(c, 'E');
  const extra = +c.health.woundsExtra || 0;
  return { sb, tb2, wpb, hardy, extra, total: sb + tb2 + wpb + hardy + extra };
}
export const maxWounds = (c) => woundsBreakdown(c).total;

// Valeur d'une portée / durée / zone de sort pour ce personnage :
// « FM mètres » → valeur de FM, « Bonus FM Rounds » → bonus de FM, « Bonus Instinct minutes » → bonus d'I…
const SPELL_WORDS = [[/force mentale|\bfm\b/, 'FM'], [/instinct|initiative/, 'I'], [/intelligence|\bint\b/, 'Int'],
  [/endurance/, 'E'], [/sociabilite|\bsoc\b/, 'Soc'], [/agilite|\bag\b/, 'Ag'], [/force|\bf\b/, 'F']];
export function spellValue(c, text) {
  const s = norm(text);
  const m = s.match(/(bonus\s+(de\s+|d')?)?(force mentale|fm|instinct|initiative|intelligence|int|endurance|sociabilite|soc|agilite|ag|force)\b/);
  if (!m) return null;
  const key = SPELL_WORDS.find(([re]) => re.test(m[3]))?.[1];
  if (!key) return null;
  return m[1] ? charBonus(c, key) : charValue(c, key);
}

const timesAny = (c, names) => names.reduce((n, name) => n + talentTimes(c, name), 0);

export function movement(c) {
  const species = c.moveOverride != null && c.moveOverride !== '' ? +c.moveOverride : (SPECIES[c.species]?.move ?? 4);
  const fleet = timesAny(c, ['Pieds Légers', 'Fleet Footed']);
  const base = species + fleet;
  return { move: base, walk: base * 2, run: base * 4, fleet };
}

// Chance : maximum de points de Chance = Destin + niveau du talent ; Fort d'Esprit : idem pour la Détermination
export const luckBonus = (c) => timesAny(c, ['Chance', 'Chanceux', 'Luck']);
export const strongMindBonus = (c) => timesAny(c, ['Volonté de fer', "Fort d'Esprit", 'Strong-minded']);
export const maxFortune = (c) => (+c.fate.fate || 0) + luckBonus(c);
export const maxResolve = (c) => (+c.fate.resilience || 0) + strongMindBonus(c);

export function encumbrance(c) {
  const sum = (arr) => arr.reduce((t, i) => t + (+i.enc || 0) * (i.qty != null ? (+i.qty || 0) : 1), 0);
  const weapons = sum(c.weapons);
  const armour = sum(c.armour);
  const items = sum(c.items);
  const max = charBonus(c, 'F') + charBonus(c, 'E') + (+c.encExtra || 0);
  return { weapons, armour, items, total: weapons + armour + items, max };
}

export function armourPoints(c) {
  const ap = Object.fromEntries(LOCATIONS.map((l) => [l.key, 0]));
  for (const a of c.armour) {
    if (!a.equipped) continue;
    for (const loc of a.locations || []) ap[loc] = (ap[loc] || 0) + (+a.ap || 0);
  }
  const spellAP = activeSpellAP(c);
  if (spellAP) for (const k of Object.keys(ap)) ap[k] += spellAP;
  return ap;
}

// Talents qui ajoutent leur niveau aux dégâts : Tir précis (armes à distance), Coups puissants (corps à corps)
export const DAMAGE_TALENTS = { ranged: ['Tir précis', 'Accurate Shot'], melee: ['Coups puissants', 'Coup puissant', 'Strike Mighty Blow'] };
export function talentDamageBonus(c, w) {
  const list = DAMAGE_TALENTS[weaponSkill(c, w).ranged ? 'ranged' : 'melee'];
  const names = [];
  let value = 0;
  for (const n of list) {
    const t = c.talents?.find((x) => norm(x.name) === norm(n));
    if (t && +t.times > 0) { value += +t.times; names.push(`+${+t.times} ${t.name}`); }
  }
  return { value, names };
}

// Dégâts d'une arme : « BF+4 » (corps à corps, lancer) ou « +4 » (arc, arbalète…), plus les talents de dégâts.
// null si la formule n'est pas reconnue (affichée telle quelle).
export function weaponDamage(c, w) {
  const d = (w.damage || '').replace(/\s/g, '');
  const m = d.match(/^\+?BF([+-]\d+)?$/i);
  let base = null;
  if (m) base = charBonus(c, 'F') + (m[1] ? +m[1] : 0);
  else if (/^\+?\d+$/.test(d)) base = +d.replace('+', '');
  if (base == null) return null;
  return base + talentDamageBonus(c, w).value;
}

// Lanceur de sorts : réglage du Carnet (« on » / « off »), sinon détection automatique
const MAGIC_TALENTS = /magie|\bbeni\b|invoquer|sorcier|sorciere|petty magic|arcane magic|bless|invoke/;
export function isCaster(c) {
  if (c.magicTab === 'on') return true;
  if (c.magicTab === 'off') return false;
  if ((c.spells || []).length) return true;
  if ((c.talents || []).some((t) => +t.times > 0 && MAGIC_TALENTS.test(norm(t.name)))) return true;
  return (c.skills || []).some((s) => +s.advances > 0 && (/^(focalisation|priere)$/.test(norm(s.name)) || (norm(s.name) === 'langue' && /magick|magie/.test(norm(s.spec)))));
}
// ---------- Sorts : grimoire et sorts appris ----------
// Nature d'un sort : prière (bénédiction, miracle), sort mineur, ou sort des Arcanes / d'un domaine
export function spellKind(sp) {
  const s = norm(`${sp.lore || ''} ${sp.name || ''}`);
  if (/benediction|miracle|priere|divin|\bculte\b/.test(s)) return 'prayer';
  if (/mineur|petty/.test(norm(sp.lore))) return 'petty';
  return 'arcane';
}
// Un sort sans indication (fiches anciennes) est considéré comme appris ; les prières sont toujours connues
export const spellLearned = (sp) => spellKind(sp) === 'prayer' || sp.learned !== false;
// NI pour lancer le sort : doublé tant que le sort n'est pas appris (lu dans le grimoire)
export const spellCastCN = (sp) => spellCN(sp) * (spellLearned(sp) ? 1 : 2);
export const learnedCount = (c, kind) => (c.spells || []).filter((sp) => spellKind(sp) === kind && spellLearned(sp)).length;
// Coût d'apprentissage (v4) : 50 XP (mineur) ou 100 XP (Arcanes / domaine),
// augmenté de ce montant chaque fois que le personnage connaît un nouveau « paquet » de sorts égal à son Bonus de FM
export const SPELL_BASE_COST = { petty: 50, arcane: 100 };
// Règles de la table (par défaut) : un sort des Arcanes coûte 100 XP fixe, au plus BInt sorts par niveau de
// Magie des Arcanes (tous vents confondus), et un Haut Elfe a tous les vents avec un seul talent. « book » = règles du livre.
export const houseMagic = houseRules;
// Niveau du talent Magie des Arcanes (tous vents additionnés)
export const arcaneLevel = (c) => (c.talents || []).filter((t) => /^(magie des arcanes|arcane magic)\b/.test(norm(t.name)))
  .reduce((n, t) => n + (+t.times || 0), 0);
// Plafond de sorts des Arcanes appris : BInt × niveau du talent ; null avec les règles du livre
export const arcaneCap = (c) => (houseMagic(c) ? charBonus(c, 'Int') * arcaneLevel(c) : null);
export const allWinds = (c) => houseMagic(c) && c.species === 'Haut Elfe';
export function spellCost(c, kind) {
  const base = SPELL_BASE_COST[kind];
  if (!base) return 0;
  if (kind === 'arcane' && houseMagic(c)) return base;
  const wpb = Math.max(1, charBonus(c, 'FM'));
  return base * (1 + Math.floor(learnedCount(c, kind) / wpb));
}
// Domaines ouverts par « Magie des Arcanes (Feu) » / « Arcane Magic (Fire) »
export function arcaneLores(c) {
  return (c.talents || []).filter((t) => +t.times > 0 && /^(magie des arcanes|arcane magic)\b/.test(norm(t.name)))
    .map((t) => norm(t.name).match(/\((.*)\)/)?.[1]?.trim()).filter(Boolean);
}
const hasTalent = (c, re) => (c.talents || []).some((t) => +t.times > 0 && re.test(norm(t.name)));
// Le personnage peut-il apprendre ce sort ? Renvoie un avertissement (texte) ou null
export function spellWarning(c, sp) {
  const kind = spellKind(sp);
  if (kind === 'prayer') return null;
  if (kind === 'petty') return hasTalent(c, /^(magie mineure|petty magic)\b/) || hasTalent(c, /^(magie des arcanes|arcane magic)\b/) ? null : 'Il faut le talent Magie mineure.';
  if (!hasTalent(c, /^(magie des arcanes|arcane magic)\b/)) return 'Il faut le talent Magie des Arcanes.';
  const lore = norm(sp.lore);
  if (!lore || /arcane/.test(lore) || allWinds(c)) return null; // sorts des Arcanes généraux : ouverts à tous les sorciers ; Haut Elfe : tous les vents
  const lores = arcaneLores(c);
  if (!lores.length || lores.some((l) => lore.includes(l) || l.includes(lore))) return null;
  return `Hors de ton domaine (${lores.join(', ')}).`;
}

// Compétences de magie du personnage (null si absente)
export function magicSkills(c) {
  const find = (fn) => (c.skills || []).find(fn) || null;
  return {
    cast: find((s) => norm(s.name) === 'langue' && /magick|magie/.test(norm(s.spec))),
    channel: find((s) => norm(s.name) === 'focalisation'),
    pray: find((s) => norm(s.name) === 'priere'),
  };
}

// NI d'un sort : le premier nombre écrit (« 8 (4) » → 8, « NI 6 » → 6) ; 0 s'il n'y en a pas
export function spellCN(sp) {
  const m = String(sp?.cn ?? '').match(/\d+/);
  return m ? +m[0] : 0;
}

// Effets chiffrés d'un sort : projectile magique (bonus de dégâts), soin (formule de dés), PA gagnés.
// Saisis dans la fenêtre du sort (sp.fx = true), sinon devinés dans le texte des effets.
export function spellEffects(sp) {
  if (sp?.fx) {
    const n = (v) => (v === '' || v == null || Number.isNaN(+v) ? null : +v);
    return { missile: n(sp.missile), heal: sp.heal ? String(sp.heal).replace(/\s+/g, '').toLowerCase() : null, ap: n(sp.ap) || null };
  }
  const txt = String(sp?.effect || sp?.desc || '');
  const s = norm(txt);
  const out = { missile: null, heal: null, ap: null };
  const pm = s.indexOf('projectile magique');
  if (pm >= 0) {
    const m = s.slice(pm, pm + 60).match(/\+\s*(\d+)/);
    out.missile = m ? +m[1] : 0;
  }
  const h = s.match(/(soign\w*|regagn\w*|recuper\w*|restaur\w*|guer\w*)\s+(?:de\s+)?(\d*\s*d\s*\d+(?:\s*\+\s*\d+)?|\d+)\s+blessures?/);
  if (h) out.heal = h[2].replace(/\s+/g, '');
  const ap = s.match(/\+\s*(\d+)\s*pa\b/);
  if (ap) out.ap = +ap[1];
  return out;
}

// Dégâts d'un projectile magique : bonus du sort + BFM + DR du test (avant BE et PA de la cible)
export function missileDamage(c, bonusValue, sl) {
  const wpb = charBonus(c, 'FM');
  return { total: bonusValue + wpb + Math.max(0, sl), wpb };
}

// Durée en rounds d'un sort (« Bonus de FM rounds » → BFM) ; null si ce n'est pas en rounds
export function spellRounds(c, sp) {
  const d = norm(sp?.duration);
  if (!/round/.test(d)) return null;
  const v = spellValue(c, sp.duration);
  if (v != null) return v;
  const m = d.match(/(\d+)/);
  return m ? +m[1] : null;
}
// Un sort qui dure (rounds, minutes, heures…) peut rester actif
export const spellLasts = (sp) => /round|minute|heure|jour|\+/.test(norm(sp?.duration)) && !/instantan/.test(norm(sp?.duration));

// Objets qui aident la magie : « +10 Focalisation », « +10 en Langue (Magick) », « +10 Incantation »
// (qualités et nom d'une arme, nom et notes d'un objet). on = compté dans les tests (désactivable par objet).
const MAGIC_BONUS_RE = /\+\s*(\d+)\s*(?:en |a |au |aux |de )?(focalisation|langue\s*\(?\s*magick|incantation)/;
export function magicItemBonuses(c) {
  const out = [];
  const scan = (list, kind, text) => (list || []).forEach((o, i) => {
    const m = norm(text(o)).match(MAGIC_BONUS_RE);
    if (m) out.push({ kind, i, name: o.name || 'Objet', value: +m[1], skill: m[2] === 'focalisation' ? 'channel' : 'cast', on: !o.magicOff });
  });
  const hasFx = (o) => (o.effects || []).length;
  scan(c.weapons, 'weapons', (w) => (hasFx(w) ? '' : `${w.name} ${w.qualities || ''}`));
  // un objet ou une arme magique avec des effets saisis les compte déjà partout : on ne relit pas son texte
  scan(c.items, 'items', (it) => (hasFx(it) ? '' : `${it.name} ${it.notes || ''}`));
  return out;
}
export const magicItemBonus = (c, skill) => magicItemBonuses(c).filter((b) => b.skill === skill && b.on).reduce((t, b) => t + b.value, 0);

// Sorts actifs qui donnent des PA (Armure aethyrique…) : comptés sur toutes les localisations
export const activeSpellAP = (c) => (c.activeSpells || []).reduce((t, a) => t + (+a.ap || 0), 0);

// Incantation critique (double réussi) : effets au choix ; incident mineur sauf avec Diction instinctive
export const CRITICAL_CAST = [
  { name: 'Blessure critique', desc: 'Projectile magique : en plus des dégâts, la cible subit une blessure critique.' },
  { name: 'Pleine puissance', desc: 'Le sort est lancé même si les DR n’atteignent pas le NI.' },
  { name: 'Force irrésistible', desc: 'Le sort ne peut pas être dissipé.' },
];
export const hasInstinctiveDiction = (c) => (c.talents || []).some((t) => +t.times > 0 && /^(diction instinctive|instinctive diction)\b/.test(norm(t.name)));

// Résultat d'un test d'incantation : lancé ou non, DR en trop, incantation critique, incident
export function castOutcome(c, cn, r) {
  const focus = +c.magicFocus || 0;
  const need = Math.max(0, cn - focus);
  const critical = r.critical; // double réussi
  const cast = (r.success && r.sl >= need) || critical;
  const surplus = cast ? Math.max(0, r.sl - need) : 0;
  const miscast = r.fumble || (critical && !hasInstinctiveDiction(c)) ? 'minor' : null;
  return { need, focus, cast, surplus, critical, miscast, short: critical && !(r.sl >= need) };
}

// Tables d'incidents : importées (Menu > Importer, format « whfrp4-miscasts »). Entrée trouvée pour un d100.
export function miscastEntry(table, roll) {
  return (table || []).find((e) => roll >= +e.min && roll <= +e.max) || null;
}

// Jet d'initiative : Initiative (I) + 1d10 ; Réflexes de Combat ajoute +10 par niveau
export function initiativeBonus(c) {
  const reflexes = 10 * ['Réflexes de Combat', 'Combat Reflexes'].reduce((n, name) => n + talentTimes(c, name), 0);
  return { i: charValue(c, 'I'), reflexes, total: charValue(c, 'I') + reflexes };
}

// Corruption : au-delà de BE + BFM, test de mutation
export const corruptionMax = (c) => charBonus(c, 'E') + charBonus(c, 'FM');

// ---------- Combat et jets de dés ----------
const MELEE_REACH = ['personnelle', 'tres courte', 'courte', 'moyenne', 'longue', 'tres longue', 'immense'];
const RANGED_GROUPS = ['arc', 'arbalete', 'fronde', 'poudre noire', 'lancer', 'explosifs', 'ingenierie', 'entrave', 'arme de jet'];

export function isRangedWeapon(w) {
  const reach = norm(w.reach);
  if (/\d/.test(reach)) return true;
  if (MELEE_REACH.includes(reach)) return false;
  return RANGED_GROUPS.includes(norm(w.group));
}

// Compétence utilisée par une arme : celle choisie dans la fenêtre d'arme (w.skillId),
// sinon devinée d'après le groupe : Corps à corps (Groupe) ou Projectiles (Groupe)
function weaponSkillBase(c, w) {
  const chosen = w.skillId && c.skills.find((s) => s.id === w.skillId);
  if (chosen) {
    return {
      ranged: norm(chosen.name).startsWith('projectiles'), skill: chosen, value: skillValue(c, chosen),
      label: skillLabel(chosen), trained: chosen.basic || +chosen.advances > 0, chosen: true,
    };
  }
  const ranged = isRangedWeapon(w);
  const base = ranged ? 'projectiles' : 'corps a corps';
  const group = norm(w.group);
  const skills = c.skills.filter((s) => norm(s.name).startsWith(base));
  let skill = skills.find((s) => norm(s.spec) === group && group)
    || (!ranged && (!group || group === 'base') ? skills.find((s) => norm(s.name) === 'corps a corps (base)') : null);
  if (!skill && !ranged) skill = skills.find((s) => norm(s.name) === 'corps a corps (base)');
  if (skill && (skill.advances > 0 || skill.basic)) {
    return { ranged, skill, value: skillValue(c, skill), label: skillLabel(skill), trained: true };
  }
  // Sans la compétence : on teste la caractéristique seule
  const key = ranged ? 'CT' : 'CC';
  return { ranged, skill: null, value: charValue(c, key), label: `${key} · sans ${ranged ? 'Projectiles' : 'Corps à corps'}${w.group ? ` (${w.group})` : ''}`, trained: false };
}
// Bonus de l'arme elle-même à ses jets : ses effets sur CC / CT ou sur sa compétence (« Corps à corps », « Corps à corps (Escrime) »)
export function weaponOwnBonus(c, w, ws = weaponSkillBase(c, w)) {
  const key = ws.ranged ? 'CT' : 'CC';
  const root = ws.ranged ? 'projectiles' : 'corps a corps';
  const forms = ws.skill ? [norm(skillLabel(ws.skill)), norm(ws.skill.name), norm(skillLabel(ws.skill)).replace(/\s*\(.*\)$/, '')] : [root];
  const list = (w.effects || []).filter((e) => +e.value && (e.target === key || (isCombatTarget(e.target) && !isCharKey(e.target) && forms.includes(norm(e.target)))));
  return { value: list.reduce((t, e) => t + +e.value, 0), names: list.map((e) => effectLabel(e)) };
}
// Compétence utilisée par une arme, avec le bonus de l'arme elle-même (value) ; base = sans ce bonus
export function weaponSkill(c, w) {
  const ws = weaponSkillBase(c, w);
  const own = weaponOwnBonus(c, w, ws);
  return { ...ws, base: ws.value, own, value: ws.value + own.value };
}

// Atouts et défauts d'armes courants. « auto » = effet appliqué par le lanceur de dés ;
// les autres sont rappelés dans le résultat. Résumés courts : voir le livre pour le détail.
export const WEAPON_QUALITIES = [
  // Liste de la version utilisée par le groupe. ⚙ seulement là où elle donne un chiffre (Précise, Défensive, Empaleuse, Dévastatrice).
  // Atouts
  { name: 'Accélératrice', kind: 'atout', desc: "Maniement fluide : bonus aux tests liés à son utilisation, enchaînement d'actions facilité." },
  { name: 'Brisante', kind: 'atout', desc: 'Contre le matériel : dégâts accrus sur boucliers et armures, risque de les détériorer.' },
  { name: 'Perforante', kind: 'atout', aliases: ['Pénétrant', 'Pénétrante'], desc: "Pénètre les défenses : les DR ou l'impact permettent d'ignorer une partie des PA de la cible." },
  { name: 'Impact', kind: 'atout', aliases: ['Percutante'], desc: 'Arme lourde : dégâts supplémentaires ou dégâts de base bonifiés quand elle touche lourdement.' },
  { name: 'Précise', kind: 'atout', auto: 'acc10', aliases: ['Minutieux', 'Minutieuse', 'Accurate'], desc: "+10 aux tests d'attaque ou de tir : arme bien balancée, facile à viser." },
  { name: 'Empaleuse', kind: 'atout', auto: 'impale', aliases: ['Empalé', 'Empalante', 'Impale', 'Perforante (à distance)'], desc: "Réussite critique aussi sur un jet d'attaque réussi qui tombe sur une dizaine (10, 20, 30…), en plus des doubles." },
  { name: 'Dévastatrice', kind: 'atout', auto: 'damaging', aliases: ['Dévastateur', 'Damaging'], desc: "Pour les dégâts, au choix les DR obtenus ou le chiffre du dé des unités du jet d'attaque (0 = 10). L'appli prend le meilleur." },
  { name: 'Défensive', kind: 'atout', auto: 'parry10', aliases: ['Défensif'], desc: '+10 au test de Corps à corps quand tu pares avec cette arme.' },
  { name: 'Éreintante', kind: 'atout', aliases: ['Assommante', 'Contondante'], desc: "Neutralise sans tuer : facilite l'état Étourdi ou la fatigue chez la cible touchée." },
  { name: 'Piègeuse', kind: 'atout', aliases: ['Entravante', 'Enchevêtré'], desc: "Accroche une arme ou un membre (filet, fouet) : facilite l'état Enchevêtré." },
  { name: 'Magique', kind: 'atout', desc: 'Imprégnée de magie : touche les créatures éthérées ou immunisées aux attaques non magiques.' },
  { name: 'Indestructible', kind: 'atout', aliases: ['Incassable'], desc: "Ne peut pas être brisée par une maladresse ou par les armes qui détruisent l'équipement." },
  { name: 'Bouclier', kind: 'atout', rated: true, desc: 'En parade, donne des PA sur tout le corps ; dès le niveau 2, pare aussi les projectiles.' },
  // Défauts
  { name: 'Fragile', kind: 'défaut', desc: "Mauvaise facture : sur une maladresse en attaque ou en parade, elle risque de se briser." },
  { name: 'Lente', kind: 'défaut', aliases: ['Lent'], desc: "Arme lourde : tu agis après les adversaires plus rapides, sauf si tu as anticipé ton action." },
  { name: 'Imprécise', kind: 'défaut', desc: "Mal balancée : malus aux tests d'attaque ou de tir." },
  { name: 'Recharge', kind: 'défaut', rated: true, aliases: ['Rechargement'], desc: 'Il faut X actions ou rounds pour la recharger avant de tirer à nouveau.' },
  { name: 'Encombrante', kind: 'défaut', desc: 'Lourde et difficile à manier dans les couloirs ou les pièces exiguës : malus de maniement.' },
  { name: 'Court', kind: 'défaut', aliases: ['Courte'], desc: "Allonge très limitée (dague, gantelet) : désavantagée face aux armes d'hast ou épées longues à l'engagement." },
];

// Qualités d'armure (résumés courts : voir le livre pour le détail)
export const ARMOUR_QUALITIES = [
  { name: 'Flexible', kind: 'atout', desc: 'Peut se porter sous une armure non flexible : les deux comptent.' },
  { name: 'Impénétrable', kind: 'atout', desc: 'Ignore les critiques obtenus sur un double impair (11, 33…).' },
  { name: 'Partiel', kind: 'défaut', desc: "Sur un jet pair ou un critique, l'attaquant ignore ces PA." },
  { name: 'Points Faibles', kind: 'défaut', desc: 'Contre une arme Empaleuse qui fait un critique, ces PA sont ignorés.' },
];

// Lit « Défensive, Recharge 2, Pointue » → { known: [{ q, rating }], other: ['Pointue'] }
export function parseQualities(text, list = WEAPON_QUALITIES) {
  const known = [];
  const other = [];
  for (const raw of String(text || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean)) {
    const m = raw.match(/^(.*?)\s*(\d+)?$/);
    const n = norm(m[1]);
    const q = list.find((x) => norm(x.name) === n || (x.aliases || []).some((al) => norm(al) === n));
    if (q) known.push({ q, rating: m[2] ? +m[2] : null });
    else other.push(raw);
  }
  return { known, other };
}
// Arme en main (onglet Combat) : w.magicOff = pas en main ; par défaut, en main
export const inHand = (w) => !w?.magicOff;
// Arme qui pare : la meilleure arme de corps à corps en main (Défensive +10 comprise) ; null = mains nues
export function parryWeapon(c) {
  return (c.weapons || []).filter((w) => inHand(w) && !weaponSkill(c, w).ranged)
    .sort((a, b) => (weaponSkill(c, b).value + parryBonus(b)) - (weaponSkill(c, a).value + parryBonus(a)))[0] || null;
}
// Bouclier en main : l'arme en main qui a l'atout « Bouclier » avec le plus haut niveau → { rating, name } ou null
export function shield(c) {
  let best = null;
  for (const w of (c.weapons || []).filter(inHand)) {
    const k = parseQualities(w.qualities).known.find((x) => x.q.name === 'Bouclier');
    if (k && (!best || (k.rating || 1) > best.rating)) best = { rating: k.rating || 1, name: w.name };
  }
  return best;
}

// Bonus de parade de l'arme (Défensive : +10)
export const parryBonus = (w) => (hasQuality(w, 'parry10') ? 10 : 0);
export const hasQuality = (w, auto) => parseQualities(w?.qualities).known.some((k) => k.q.auto === auto);

// Résultat d'un test d100 : réussite, degrés de réussite (DR), critique sur un double
// Avec une arme Empaleuse, une réussite qui tombe sur une dizaine (10, 20… 90) est aussi critique.
export function rollResult(target, roll, { impale = false } = {}) {
  const r = Math.min(100, Math.max(1, Math.round(roll)));
  const tens = (n) => Math.floor(Math.min(n, 100) / 10);
  let success = r <= target;
  if (r <= 5) success = true;
  if (r >= 96) success = false;
  let sl = tens(target) - tens(r);
  if (success && sl < 0) sl = 0;
  if (!success && sl > 0) sl = 0;
  if (r <= 5 && sl < 1) sl = 1;
  const double = r < 100 && r % 11 === 0;
  const impaleCrit = impale && success && !double && r < 100 && r % 10 === 0;
  return { roll: r, target, success, sl, critical: (double || impaleCrit) && success, impaleCrit, fumble: (double || r === 100) && !success };
}

// Dé des unités d'un jet d100 (un 0 compte pour 10) : pour l'atout Dévastatrice
export const unitsDie = (roll) => (Math.round(roll) % 10) || 10;

// Bonus de dégâts d'une attaque réussie : les DR, ou le dé des unités si l'arme est Dévastatrice et que c'est mieux
export function damageBonus(w, r) {
  if (!hasQuality(w, 'damaging')) return { bonus: r.sl, how: `${r.sl} DR`, damaging: false };
  const u = unitsDie(r.roll);
  return u > r.sl
    ? { bonus: u, how: `dé des unités ${u}`, alt: `plutôt que ${r.sl} DR`, damaging: true }
    : { bonus: r.sl, how: `${r.sl} DR`, alt: `dé des unités : ${u}`, damaging: true };
}

// Localisation : on inverse les chiffres du jet (34 → 43)
export function hitLocation(roll) {
  const s = String(roll % 100).padStart(2, '0');
  const n = +(s[1] + s[0]) || 100;
  const key = n <= 9 ? 'tete' : n <= 24 ? 'brasG' : n <= 44 ? 'brasD' : n <= 79 ? 'corps' : n <= 89 ? 'jambeG' : 'jambeD';
  return { n, key, name: LOCATIONS.find((l) => l.key === key).name };
}

export const DIFFICULTIES = [
  ['60', 'Très facile (+60)'], ['40', 'Facile (+40)'], ['20', 'Moyenne (+20)'], ['0', 'Exigeante (+0)'],
  ['-10', 'Difficile (−10)'], ['-20', 'Ardue (−20)'], ['-30', 'Très difficile (−30)'],
];

// ---------- Carrière ----------
export function careerLevel(c) { return Math.min(Math.max(+c.career.level || 1, 1), 4); }

function levelsUpTo(c) { return c.career.levels.slice(0, careerLevel(c)); }

export function charInCareer(c, key) { return levelsUpTo(c).some((l) => (l.chars || []).includes(key)); }

export function skillInCareer(c, s) {
  const full = norm(skillLabel(s));
  const base = norm(s.name);
  return levelsUpTo(c).some((l) => (l.skills || []).some((x) => {
    const n = norm(x);
    // « Discrétion (Rurale) » dans la carrière compte pour la compétence de base « Discrétion »
    return n === full || n === base || (n.startsWith(base + ' (') && (!s.spec || /au choix|n.importe/.test(n)));
  }));
}

// « Bon marcheur (au choix) » dans la carrière compte pour « Bon marcheur (Forêts) » ;
// « Sans peur (Animaux) » compte aussi pour « Sans peur » ou le nom générique « Sans peur (Ennemi) »
const GENERIC_SPEC = /choix|^(ennemi|terrain|sens|groupe|domaine|divinite|metier|menace|savoir)$/;
const splitTalent = (s) => { const m = norm(s).match(/^(.*?)\s*\((.*)\)$/); return m ? [m[1].trim(), m[2].trim()] : [norm(s), '']; };
// Un talent possédé (name) correspond-il à une entrée de carrière (entry) ?
export function talentMatches(entry, name) {
  const [base, spec] = splitTalent(name);
  const [xb, xs] = splitTalent(entry);
  if (xb.replace(/\s*\/\s*/g, '/') !== base.replace(/\s*\/\s*/g, '/')) return false;
  return xs === spec || !xs || !spec || GENERIC_SPEC.test(xs) || GENERIC_SPEC.test(spec);
}
// L'entrée de carrière demande-t-elle une précision (« Bon marcheur (au choix) ») ?
export function talentNeedsChoice(entry) {
  const [, xs] = splitTalent(entry);
  return !!xs && GENERIC_SPEC.test(xs);
}
export const talentBase = (entry) => String(entry || '').replace(/\s*\(.*\)\s*$/, '').trim();
// Talents possédés qui correspondent à une entrée de carrière
export const ownedForEntry = (c, entry) => (c.talents || []).filter((t) => +t.times > 0 && talentMatches(entry, t.name));
export function talentInCareer(c, name) {
  return levelsUpTo(c).some((l) => (l.talents || []).some((x) => talentMatches(x, name)));
}

// Conditions pour terminer l'échelon actuel
export function careerProgress(c) {
  const lvl = careerLevel(c);
  const need = lvl * 5;
  const chars = [...new Set(levelsUpTo(c).flatMap((l) => l.chars || []))];
  const charsOk = chars.filter((k) => (+c.chars[k].advances || 0) >= need);
  const careerSkills = c.skills.filter((s) => skillInCareer(c, s));
  const skillsOk = careerSkills.filter((s) => (+s.advances || 0) >= need);
  const cur = c.career.levels[lvl - 1] || {};
  const curTalents = (cur.talents || []).filter((t) => ownedForEntry(c, t).length > 0);
  const skillsNeeded = Math.min(8, careerSkills.length);
  return {
    need, chars, charsOk, skillsOk, skillsNeeded,
    talentsOk: curTalents,
    talentsNeeded: (cur.talents || []).length ? 1 : 0,
    complete: chars.length > 0 && charsOk.length === chars.length && skillsOk.length >= skillsNeeded && curTalents.length >= ((cur.talents || []).length ? 1 : 0),
  };
}

// ---------- Conseiller XP ----------
// Coût pour faire passer une caractéristique ou une compétence de `from` à `to` augmentations
export function stepsCost(type, from, to, inCareer = true) {
  let total = 0;
  const parts = [];
  for (let a = from; a < to; a++) {
    const cost = advanceCost(type, a, inCareer);
    total += cost;
    const last = parts[parts.length - 1];
    if (last && last.cost === cost) last.n++; else parts.push({ n: 1, cost });
  }
  return { total, detail: parts.map((p) => `${p.n} × ${p.cost}`).join(' + ') };
}

const escH = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const charName = (k) => CHARS.find((x) => x.key === k)?.name || k;

// État d'un talent de carrière : fois pris, maximum, coût du prochain niveau
function careerTalentInfo(c, entry, findTalent) {
  const owned = ownedForEntry(c, entry);
  const choice = talentNeedsChoice(entry);
  const max = talentMax(c, findTalent?.(entry)?.max);
  const times = choice ? 0 : owned.reduce((n, t) => n + (+t.times || 0), 0);
  return { entry, owned, choice, max, times, atMax: !choice && max != null && times >= max, cost: talentCost(times, true, c) };
}

// Achats les moins chers pour terminer l'échelon actuel
export function finishLevelPlan(c, findTalent) {
  if (!c.career?.name) return null;
  const p = careerProgress(c);
  const items = [];
  for (const k of p.chars) {
    const adv = +c.chars[k].advances || 0;
    if (adv >= p.need) continue;
    const s = stepsCost('char', adv, p.need);
    items.push({ id: `char:${k}`, kind: 'char', key: k, label: charName(k), from: adv, to: p.need, cost: s.total, detail: s.detail });
  }
  const missingSkills = Math.max(0, p.skillsNeeded - p.skillsOk.length);
  const candidates = c.skills.filter((s) => skillInCareer(c, s) && (+s.advances || 0) < p.need)
    .map((s) => {
      const adv = +s.advances || 0;
      const st = stepsCost('skill', adv, p.need);
      return { id: `skill:${s.id}`, kind: 'skill', skillId: s.id, label: skillLabel(s), from: adv, to: p.need, cost: st.total, detail: st.detail };
    })
    .sort((a, b) => a.cost - b.cost || b.from - a.from);
  items.push(...candidates.slice(0, missingSkills));
  const skillsShort = Math.max(0, missingSkills - candidates.length);
  if (p.talentsOk.length < p.talentsNeeded) {
    const L = c.career.levels[careerLevel(c) - 1] || {};
    const best = (L.talents || []).map((e) => careerTalentInfo(c, e, findTalent)).filter((t) => !t.atMax).sort((a, b) => a.cost - b.cost)[0];
    // Talent offert en attente : il sert à prendre le talent de l'échelon, gratuitement
    if (best && c.freeTalent) items.push({ id: `gift:${best.entry}`, kind: 'gift', entry: best.entry, label: best.entry, cost: 0, detail: 'un talent de l’échelon, au choix · 🎁 avec ton talent offert' });
    else if (best) items.push({ id: `talent:${best.entry}`, kind: 'talent', entry: best.entry, label: best.entry, cost: best.cost, detail: 'un talent de l’échelon, au choix' });
  }
  const total = items.reduce((n, it) => n + it.cost, 0);
  return { progress: p, items, total, missingSkills, skillsCandidates: candidates.length, skillsShort, complete: p.complete };
}

// Ce qu'apporte un point de bonus en plus, selon la caractéristique
function bonusGain(c, k) {
  const sp = SPECIES[c.species] || SPECIES['Humain'];
  if (k === 'F') return sp.sb ? '+1 aux dégâts de mêlée et +1 Blessure' : '+1 aux dégâts de mêlée';
  if (k === 'E') return `+${2 + talentTimes(c, 'Robuste') + talentTimes(c, 'Hardy')} Blessures et 1 dégât de moins à chaque coup encaissé`;
  if (k === 'FM') return '+1 Blessure';
  return null;
}

// Achats qui rapportent le plus pour leur prix (au plus `limit`)
export function bestValueAdvice(c, findTalent, limit = 5) {
  const out = [];
  const careerChars = CHARS.map((x) => x.key).filter((k) => charInCareer(c, k));
  const levels = c.career?.levels?.slice(0, careerLevel(c)) || [];
  const careerTalents = [...new Set(levels.flatMap((l) => l.talents || []))];

  // 1. Talents de carrière à gros effet : Robuste, talents à +5 en caractéristique
  for (const entry of careerTalents) {
    const t = careerTalentInfo(c, entry, findTalent);
    if (t.atMax) continue;
    const base = norm(talentBase(entry));
    if (HARDY_NAMES.some((n) => norm(n) === base)) {
      const be = charBonus(c, 'E');
      const w = maxWounds(c);
      if (be > 0) out.push({ id: `talent:${entry}`, kind: 'talent', entry, tag: 'Talent', title: entry, cost: t.cost, score: 3,
        why: `<b>+${be} Blessures</b> (${w} → ${w + be}) : il ajoute ton Bonus d’Endurance. Le plus gros gain de survie pour ce prix.` });
      continue;
    }
    const k = Object.keys(CHAR_TALENTS).find((key) => CHAR_TALENTS[key].some((n) => norm(n) === base));
    if (k && !t.times) {
      const adv = +c.chars[k].advances || 0;
      const five = stepsCost('char', adv, adv + 5, charInCareer(c, k)).total;
      if (five > t.cost) out.push({ id: `talent:${entry}`, kind: 'talent', entry, tag: 'Talent', title: entry, cost: t.cost, score: 2.5,
        why: `<b>+5 en ${charName(k)}</b> pour ${t.cost} XP. Cinq augmentations te coûteraient ${five} XP.` });
    }
  }

  // 1 bis. Magie (règles de la table) : apprendre un sort du grimoire tant qu'il reste de la place,
  // sinon monter Magie des Arcanes (si elle est dans la carrière) pour en apprendre BInt de plus
  const cap = arcaneCap(c);
  const grim = (c.spells || []).map((sp, i) => ({ sp, i }))
    .filter(({ sp }) => spellKind(sp) === 'arcane' && !spellLearned(sp) && !spellWarning(c, sp))
    .sort((a, b) => spellCN(b.sp) - spellCN(a.sp));
  if (cap != null && grim.length) {
    const n = learnedCount(c, 'arcane');
    if (n < cap) {
      const { sp, i } = grim[0];
      const cn = spellCN(sp);
      out.push({ id: `spell:${i}`, kind: 'spell', spellIndex: i, tag: 'Sort', title: sp.name, cost: spellCost(c, 'arcane'), score: 2.6,
        why: `Encore <b>${cap - n} sort${cap - n > 1 ? 's' : ''}</b> à apprendre (${n} / ${cap}).${cn ? ` Lu dans le grimoire, il demande NI ${cn * 2} ; appris, <b>NI ${cn}</b>.` : ''}${grim.length > 1 ? ` ${grim.length} sorts attendent dans ton grimoire.` : ''}` });
    } else {
      const entry = careerTalents.find((e) => /^(magie des arcanes|arcane magic)\b/.test(norm(e)));
      const t = entry && careerTalentInfo(c, entry, findTalent);
      if (t && !t.atMax) out.push({ id: `talent:${entry}`, kind: 'talent', entry, tag: 'Talent', title: entry, cost: t.cost, score: 2.6,
        why: `Plafond de sorts atteint (${n} / ${cap}) : un niveau de plus permet d’en apprendre <b>${charBonus(c, 'Int')} de plus</b>. ${grim.length} sort${grim.length > 1 ? 's attendent' : ' attend'} dans ton grimoire.` });
    }
  }

  // 2. Seuils de bonus à portée (3 augmentations au plus)
  for (const k of careerChars) {
    const gain = bonusGain(c, k);
    if (!gain) continue;
    const v = charValue(c, k);
    const steps = 10 - (v % 10);
    if (steps > 3) continue;
    const adv = +c.chars[k].advances || 0;
    const s = stepsCost('char', adv, adv + steps);
    out.push({ id: `char:${k}:${adv + steps}`, kind: 'char', key: k, to: adv + steps, tag: 'Seuil', title: `${charName(k)} ${v} → ${v + steps}`, cost: s.total, score: 2.8 - steps * 0.2,
      why: `Ton Bonus de ${k} passe à ${bonus(v) + 1} : <b>${gain}</b>.` });
  }

  // 3. Compétence d'arme ou caractéristique ? (l'arme principale : la compétence d'arme la plus haute)
  const weapon = c.skills.filter((s) => /^(projectiles|corps a corps)/.test(norm(s.name)) && skillInCareer(c, s) && (+s.advances || 0) > 0)
    .sort((a, b) => skillValue(c, b) - skillValue(c, a) || (+b.advances || 0) - (+a.advances || 0))[0];
  if (weapon) {
    const sCost = advanceCost('skill', +weapon.advances || 0, true);
    const inC = charInCareer(c, weapon.char);
    const cCost = advanceCost('char', +c.chars[weapon.char].advances || 0, inC);
    const others = c.skills.filter((s) => s !== weapon && s.char === weapon.char && (+s.advances || 0) > 0).map(skillLabel).slice(0, 3);
    if (sCost < cCost) out.push({ id: `skill:${weapon.id}:${(+weapon.advances || 0) + 1}`, kind: 'skill', skillId: weapon.id, to: (+weapon.advances || 0) + 1, tag: 'Comparer', title: skillLabel(weapon), cost: sCost, score: 2,
      why: `<b>+1 pour ${sCost} XP</b>, contre ${cCost} XP pour +1 en ${weapon.char}${inC ? '' : ' (hors carrière)'}.${others.length ? ` Prends plutôt la ${weapon.char} si tu utilises aussi ${escH(others.join(', '))} : elle les monte toutes.` : ''}` });
  }

  // 4. Compétences de carrière encore au tarif le plus bas
  const cheap = c.skills.filter((s) => skillInCareer(c, s) && (+s.advances || 0) < 5)
    .sort((a, b) => (+b.advances || 0) - (+a.advances || 0)).slice(0, 3);
  if (cheap.length) {
    const first = cheap[0];
    out.push({ id: `skill:${first.id}:${(+first.advances || 0) + 1}`, kind: 'skill', skillId: first.id, to: (+first.advances || 0) + 1, tag: 'Pas cher', title: cheap.map(skillLabel).join(', '), cost: advanceCost('skill', 0, true), score: 1.5, buyLabel: skillLabel(first),
      why: `Moins de 5 augmentations : la prochaine coûte encore <b>${advanceCost('skill', 0, true)} XP</b>. Le bouton achète ${escH(skillLabel(first))}.` });
  }

  // 5. Dernière augmentation avant que le prix monte
  for (const k of careerChars) {
    const adv = +c.chars[k].advances || 0;
    if (adv % 5 !== 4) continue;
    out.push({ id: `char:${k}:${adv + 1}`, kind: 'char', key: k, to: adv + 1, tag: 'Palier', title: charName(k), cost: advanceCost('char', adv), score: 1.2,
      why: `Dernière augmentation à ${advanceCost('char', adv)} XP : à partir de la ${adv + 2}e, ce sera <b>${advanceCost('char', adv + 1)} XP</b>.` });
  }

  // Talent offert en attente : en tête. Le talent de l'échelon s'il manque (il sert à le terminer),
  // sinon le meilleur talent suggéré ci-dessus, sinon le talent de carrière qui coûterait le plus cher
  if (c.freeTalent) {
    const lvl = careerLevel(c);
    const cur = (c.career?.levels?.[lvl - 1]?.talents || []).map((e) => careerTalentInfo(c, e, findTalent)).filter((t) => !t.atMax);
    const needCur = cur.length && !cur.some((t) => t.owned.length);
    const suggested = out.filter((x) => x.kind === 'talent').sort((a, b) => b.score - a.score)[0];
    const priciest = careerTalents.map((e) => careerTalentInfo(c, e, findTalent)).filter((t) => !t.atMax && !t.choice).sort((a, b) => b.cost - a.cost)[0];
    const pick = needCur ? cur.sort((a, b) => b.cost - a.cost)[0] : suggested ? careerTalentInfo(c, suggested.entry, findTalent) : priciest;
    if (pick) {
      const dup = out.findIndex((x) => x.id === `talent:${pick.entry}`);
      if (dup >= 0) out.splice(dup, 1);
      out.push({ id: `gift:${pick.entry}`, kind: 'gift', entry: pick.entry, tag: 'Offert', title: pick.entry, cost: 0, score: 10,
        why: `<b>Ton talent offert</b> (arrivée à l’échelon ${c.freeTalent}) : ${needCur ? 'prends le talent de l’échelon, il te le faut pour le terminer'
          : suggested ? suggested.why : `c’est le talent de ta carrière qui te coûterait le plus (${pick.cost} XP)`}. Tu peux aussi en choisir un autre de cet échelon ou d’un échelon plus bas.` });
    }
  }

  // Une seule suggestion par achat, les meilleures d'abord
  const seen = new Set();
  return out.sort((a, b) => b.score - a.score || a.cost - b.cost)
    .filter((x) => { const key = x.id.split(':').slice(0, 2).join(':'); if (seen.has(key)) return false; seen.add(key); return true; })
    .slice(0, limit);
}

// Caractéristiques hors carrière dont dépend une compétence qu'on fait monter (rappel de prix)
export function offCareerWarnings(c) {
  // Caractéristiques des armes d'abord, puis celles dont les compétences sont les plus montées
  const weight = {};
  for (const s of c.skills) {
    if ((+s.advances || 0) <= 0 || !skillInCareer(c, s)) continue;
    weight[s.char] = (weight[s.char] || 0) + (+s.advances || 0) + (/^(projectiles|corps a corps)/.test(norm(s.name)) ? 1000 : 0);
  }
  const keys = Object.keys(weight).filter((k) => c.chars[k] && !charInCareer(c, k)).sort((a, b) => weight[b] - weight[a]);
  return keys.slice(0, 2).map((k) => ({ key: k, title: `${charName(k)} ${charValue(c, k)}`, cost: advanceCost('char', +c.chars[k].advances || 0, false) }));
}

// ---------- Personnage vierge ----------
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function newCharacter(name = 'Nouveau personnage', species = 'Humain') {
  return {
    id: uid(), name, species, className: '', age: '', height: '', hair: '', eyes: '',
    career: {
      name: '', level: 1, path: '',
      levels: [1, 2, 3, 4].map(() => ({ title: '', status: '', chars: [], skills: [], talents: [] })),
    },
    careerHistory: [],
    chars: Object.fromEntries(CHARS.map((ch) => [ch.key, { initial: 30, advances: 0, modifier: 0 }])),
    skills: BASIC_SKILLS.map(([name, char]) => ({ id: uid(), name, spec: '', char, advances: 0, basic: true })),
    talents: [],
    xp: { total: 0, spent: 0 },
    xpLog: [],
    fate: { fate: 0, fortune: 0, resilience: 0, resolve: 0, motivation: '' },
    health: { wounds: null, woundsExtra: 0, advantage: 0, conditions: {}, criticals: [] },
    corruption: 0, sin: 0, mutations: '', psychology: '',
    weapons: [], armour: [], items: [],
    money: { co: 0, pa: 0, sc: 0 }, encExtra: 0, moveOverride: '',
    spells: [], activeSpells: [],
    ambitions: { short: '', long: '' },
    party: { name: '', short: '', long: '', members: '' },
    notes: '',
    updatedAt: Date.now(),
  };
}

// Ajoute à la fiche les compétences de carrière qui lui manquent (échelons atteints), à 0 augmentation.
// « Projectiles (Fronde) » → Projectiles, spécialité Fronde ; « Dressage (au choix) » → Dressage sans spécialité.
const SKILL_CHAR = Object.fromEntries([...BASIC_SKILLS, ...OTHER_SKILLS].map(([n, ch]) => [norm(n), ch]));
export function addCareerSkills(c) {
  const added = [];
  for (const entry of levelsUpTo(c).flatMap((l) => l.skills || [])) {
    const fake = (() => {
      const m = String(entry).match(/^(.*?)\s*\((.*)\)\s*$/);
      const name = (m ? m[1] : entry).trim();
      const spec = m && !/choix|n.importe/.test(norm(m[2])) ? m[2].trim() : '';
      return { name, spec };
    })();
    const full = norm(skillLabel(fake));
    const has = c.skills.some((s) => {
      const label = norm(skillLabel(s));
      // Compétence de base sans spécialité (Discrétion) : couvre « Discrétion (Rurale) »
      return label === full || norm(entry) === label || (norm(s.name) === norm(fake.name) && (!s.spec || !fake.spec));
    });
    if (has) continue;
    const char = SKILL_CHAR[norm(fake.name)] || SKILL_CHAR[norm(entry)];
    if (!char) continue; // compétence inconnue : à ajouter à la main
    c.skills.push({ id: uid(), name: fake.name, spec: fake.spec, char, advances: 0, basic: false });
    added.push(skillLabel(fake));
  }
  return added;
}

// Complète un personnage ancien avec les champs ajoutés depuis
export function upgradeCharacter(c) {
  const base = newCharacter(c.name, c.species);
  for (const k of Object.keys(base)) if (c[k] === undefined) c[k] = base[k];
  for (const k of Object.keys(base.health)) if (c.health[k] === undefined) c.health[k] = base.health[k];
  for (const ch of CHARS) c.chars[ch.key] ??= { initial: 30, advances: 0, modifier: 0 };
  c.className = canonClass(c.className);
  if (c.career?.levels) addCareerSkills(c);
  return c;
}

// ---------- Jets de dés libres (1d6+1, 2d10, d100…) ----------
// Formule : termes « NdX » et nombres, séparés par + ou −. Renvoie null si la formule est invalide.
export function parseDice(text) {
  const s = String(text || '').toLowerCase().replace(/\s+/g, '').replace(/−/g, '-');
  if (!s || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s)) return null;
  const terms = [];
  for (const [, sign, body] of s.matchAll(/([+-]?)(\d*d\d+|\d+)/g)) {
    const k = sign === '-' ? -1 : 1;
    const m = body.match(/^(\d*)d(\d+)$/);
    if (m) {
      const n = m[1] === '' ? 1 : +m[1]; const sides = +m[2];
      if (n < 1 || n > 50 || sides < 2 || sides > 1000) return null;
      terms.push({ n, sides, sign: k });
    } else terms.push({ value: +body * k });
  }
  return terms.some((t) => t.sides) ? terms : null;
}

// Première formule de dés trouvée dans un texte (« soigne 1d10 + 1 Blessures » → « 1d10+1 »)
export function findDice(text) {
  const m = String(text || '').match(/\b\d*\s*[dD]\s*\d+(\s*[+\-−]\s*(\d*\s*[dD]\s*\d+|\d+)\b)*/);
  if (!m) return null;
  const f = m[0].replace(/\s+/g, '').replace(/−/g, '-').toLowerCase();
  return parseDice(f) ? f : null;
}

export function rollDice(formula, rnd = Math.random) {
  const terms = parseDice(formula);
  if (!terms) return null;
  let total = 0;
  const parts = terms.map((t) => {
    if (!t.sides) { total += t.value; return { value: t.value }; }
    const values = Array.from({ length: t.n }, () => 1 + Math.floor(rnd() * t.sides));
    total += t.sign * values.reduce((a, b) => a + b, 0);
    return { ...t, values };
  });
  return { formula: String(formula).toLowerCase().replace(/\s+/g, ''), parts, total };
}
