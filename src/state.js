import { SHOP, ACHIEVEMENTS } from './content.js';

const KEY = 'astravia.save.v2';

export const PALETTE = {
  ivory: '#FBF7EE', cream: '#F3E7D6', beige: '#E2D0B6', gold: '#D9B26E',
  purple: '#6D4E9E', midnight: '#141C33', pink: '#E4A6C4', lavender: '#C6B2E6',
  pearl: '#F4EFE6', silver: '#A9C3DA'
};

export const SWATCHES = [
  { v: '#6D4E9E', l: 'Cosmic Purple' },
  { v: '#16203F', l: 'Midnight Blue' },
  { v: '#E4A6C4', l: 'Nebula Pink' },
  { v: '#C6B2E6', l: 'Lavender' },
  { v: '#F4EFE6', l: 'Pearl White' },
  { v: '#D9B26E', l: 'Champagne Gold' },
  { v: '#A9C3DA', l: 'Silver Blue' }
];

export const SKINS = [
  { v: '#F7DCC3', l: 'Ivory' }, { v: '#EFC9A4', l: 'Cream' },
  { v: '#DDAE82', l: 'Beige' }, { v: '#C08E61', l: 'Honey' },
  { v: '#96613C', l: 'Sienna' }, { v: '#5F3B26', l: 'Cocoa' }
];

export const HAIR_COLORS = [
  { v: '#2B2233', l: 'Midnight' }, { v: '#4B3327', l: 'Chestnut' },
  { v: '#7B5A3A', l: 'Caramel' }, { v: '#C6B2E6', l: 'Lavender' },
  { v: '#D9B26E', l: 'Gold' }, { v: '#E9E2D4', l: 'Pearl' }
];

export const FUR_COLORS = [
  { v: '#8E7AB5', l: 'Nebula' }, { v: '#6C86B4', l: 'Silver Blue' },
  { v: '#C9A6C4', l: 'Pink Mist' }, { v: '#E5D9C3', l: 'Pearl' },
  { v: '#B98F6A', l: 'Sand' }, { v: '#3D4468', l: 'Deep Space' }
];

const EYE_COLORS = [
  { v: '#6D4E9E', l: 'Cosmic Purple' }, { v: '#D9B26E', l: 'Gold' },
  { v: '#A9C3DA', l: 'Silver Blue' }, { v: '#3F7A6E', l: 'Teal' },
  { v: '#8C5A48', l: 'Amber' }, { v: '#3A3E5C', l: 'Midnight' }
];

export const OUTFIT_OPTIONS = [
  { v: 'casual', l: 'Casual' }, { v: 'futuristic', l: 'Futuristic' },
  { v: 'astronaut', l: 'Astronaut' }, { v: 'fantasy', l: 'Fantasy' },
  { v: 'explorer', l: 'Explorer' }, { v: 'elegant', l: 'Elegant' },
  { v: 'nebula', l: 'Nebula Formal', premium: 'nebula' },
  { v: 'aurora', l: 'Aurora Suit', premium: 'aurora' },
  { v: 'royal', l: 'Royal Astral', premium: 'royal' }
];

export const ACCESSORY_OPTIONS = [
  { v: 'glasses', l: 'Kacamata' }, { v: 'headphone', l: 'Headphone' },
  { v: 'bag', l: 'Tas' }, { v: 'hat', l: 'Topi' }, { v: 'jewel', l: 'Perhiasan' },
  { v: 'auroraVisor', l: 'Aurora Visor', premium: 'auroraVisor' },
  { v: 'cometHat', l: 'Comet Beret', premium: 'cometHat' },
  { v: 'starlitPendant', l: 'Starlit Pendant', premium: 'starlitPendant' }
];

export const HUMAN_FIELDS = [
  { key: 'gender', label: 'Gender', type: 'chips', options: [{ v: 'male', l: 'Laki-laki' }, { v: 'female', l: 'Perempuan' }] },
  { key: 'face', label: 'Bentuk wajah', type: 'chips', options: [{ v: 'round', l: 'Bulat' }, { v: 'oval', l: 'Oval' }, { v: 'heart', l: 'Hati' }, { v: 'angular', l: 'Tegas' }] },
  { key: 'skin', label: 'Warna kulit', type: 'colors', options: SKINS },
  { key: 'hair', label: 'Gaya rambut', type: 'chips', options: [{ v: 'short', l: 'Short' }, { v: 'bob', l: 'Bob' }, { v: 'long', l: 'Long' }, { v: 'twin', l: 'Twin Tail' }, { v: 'curly', l: 'Curly' }, { v: 'ponytail', l: 'Ponytail' }, { v: 'buzz', l: 'Buzz' }] },
  { key: 'hairColor', label: 'Warna rambut', type: 'colors', options: HAIR_COLORS },
  { key: 'eyes', label: 'Bentuk mata', type: 'chips', options: [{ v: 'almond', l: 'Almond' }, { v: 'round', l: 'Bulat' }, { v: 'sharp', l: 'Tajam' }, { v: 'soft', l: 'Lembut' }] },
  { key: 'eyeColor', label: 'Warna mata', type: 'colors', options: EYE_COLORS },
  { key: 'expression', label: 'Ekspresi', type: 'chips', options: [{ v: 'neutral', l: 'Netral' }, { v: 'smile', l: 'Senyum' }, { v: 'happy', l: 'Bahagia' }, { v: 'calm', l: 'Tenang' }, { v: 'wink', l: 'Kedip' }] },
  { key: 'body', label: 'Bentuk tubuh', type: 'chips', options: [{ v: 'slim', l: 'Slim' }, { v: 'average', l: 'Average' }, { v: 'curvy', l: 'Curvy' }, { v: 'athletic', l: 'Athletic' }] },
  { key: 'outfit', label: 'Pakaian', type: 'outfits', options: OUTFIT_OPTIONS },
  { key: 'clothes', label: 'Warna pakaian utama', type: 'colors', options: SWATCHES },
  { key: 'shoes', label: 'Sepatu', type: 'chips', options: [{ v: 'sneakers', l: 'Sneakers' }, { v: 'boots', l: 'Boots' }, { v: 'slippers', l: 'Sandal' }, { v: 'hover', l: 'Hover' }] },
  { key: 'accessories', label: 'Aksesori', type: 'multi', options: ACCESSORY_OPTIONS }
];

export const HYBRID_FIELDS = [
  { key: 'species', label: 'Spesies', type: 'chips', options: [
    { v: 'lunara', l: 'Lunara' }, { v: 'nebulyn', l: 'Nebulyn' },
    { v: 'stellaris', l: 'Stellaris' }, { v: 'aquaris', l: 'Aquaris' }] },
  { key: 'ear', label: 'Bentuk telinga', type: 'chips', options: [{ v: 'pointed', l: 'Runcing' }, { v: 'long', l: 'Panjang' }, { v: 'round', l: 'Bulat' }, { v: 'fin', l: 'Sirip' }] },
  { key: 'tail', label: 'Ekor', type: 'chips', options: [{ v: 'single', l: 'Tunggal' }, { v: 'twin', l: 'Kembar' }, { v: 'long', l: 'Panjang' }, { v: 'glow', l: 'Bercahaya' }, { v: 'none', l: 'Tanpa' }] },
  { key: 'wings', label: 'Sayap', type: 'chips', options: [{ v: 'none', l: 'Tanpa' }, { v: 'small', l: 'Kecil' }, { v: 'cosmic', l: 'Kosmik' }, { v: 'large', l: 'Besar' }] },
  { key: 'horns', label: 'Tanduk', type: 'chips', options: [{ v: 'none', l: 'Tanpa' }, { v: 'crystal', l: 'Kristal' }, { v: 'dragon', l: 'Naga' }, { v: 'antler', l: 'Rusa' }] },
  { key: 'fins', label: 'Sirip', type: 'chips', options: [{ v: 'none', l: 'Tanpa' }, { v: 'dorsal', l: 'Punggung' }, { v: 'cheek', l: 'Pipi' }, { v: 'tail', l: 'Ekor' }] },
  { key: 'fur', label: 'Warna bulu / sisik', type: 'colors', options: FUR_COLORS },
  { key: 'furAccent', label: 'Warna aksen', type: 'colors', options: SWATCHES },
  { key: 'eyeColor', label: 'Warna mata', type: 'colors', options: EYE_COLORS },
  { key: 'pattern', label: 'Pola galaksi', type: 'chips', options: [{ v: 'none', l: 'Tanpa' }, { v: 'galaxy', l: 'Galaksi' }, { v: 'stars', l: 'Bintang' }, { v: 'nebula', l: 'Nebula' }, { v: 'scale', l: 'Sisik' }] },
  { key: 'ornament', label: 'Ornamen', type: 'chips', options: [{ v: 'star', l: 'Bintang' }, { v: 'crystal', l: 'Kristal' }, { v: 'halo', l: 'Halo' }, { v: 'none', l: 'Tanpa' }] },
  { key: 'expression', label: 'Ekspresi', type: 'chips', options: [{ v: 'neutral', l: 'Netral' }, { v: 'smile', l: 'Senyum' }, { v: 'happy', l: 'Bahagia' }, { v: 'calm', l: 'Tenang' }, { v: 'wink', l: 'Kedip' }] }
];

export function defaultCharacter() {
  return {
    type: 'human',
    human: {
      gender: 'female', face: 'oval', skin: '#F7DCC3', hair: 'long', hairColor: '#2B2233',
      eyes: 'almond', eyeColor: '#6D4E9E', expression: 'smile', body: 'average',
      outfit: 'futuristic', clothes: '#F4EFE6', shoes: 'boots', accessories: ['bag']
    },
    hybrid: {
      species: 'lunara', ear: 'pointed', tail: 'single', wings: 'cosmic', horns: 'crystal',
      fins: 'none', fur: '#8E7AB5', furAccent: '#E4A6C4', eyeColor: '#D9B26E',
      pattern: 'galaxy', ornament: 'star', expression: 'smile'
    }
  };
}

function defaultState() {
  return {
    version: 2,
    created: false,
    name: 'Penjelajah',
    character: defaultCharacter(),
    coins: 500,
    inventory: {},
    wishes: [],
    achievements: [],
    astro: { meteors: [], flag: false, telescope: [] },
    quiz: { correct: 0, done: [] },
    work: { cafe: 0, fashion: 0 },
    visited: [],
    stats: { wishes: 0, quizzes: 0, meteors: 0 },
    updated: Date.now()
  };
}

function merge(base, saved) {
  if (saved === undefined || saved === null) return base;
  if (Array.isArray(base) || Array.isArray(saved)) return saved;
  if (typeof base !== 'object' || typeof saved !== 'object') return saved;
  // keep every saved key (inventory items, custom flags), fill missing defaults
  const out = { ...saved };
  for (const k of Object.keys(base)) {
    if (saved[k] === undefined) out[k] = base[k];
    else out[k] = merge(base[k], saved[k]);
  }
  return out;
}

export const state = (() => {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
  return merge(defaultState(), raw);
})();

export function save() {
  state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full / blocked */ }
  window.dispatchEvent(new CustomEvent('astravia:save'));
}

export function addCoins(n) {
  state.coins = Math.max(0, Math.round(state.coins + n));
  save();
  window.dispatchEvent(new CustomEvent('astravia:coins', { detail: { delta: n } }));
}

export function spend(n) {
  if (state.coins < n) return false;
  addCoins(-n);
  return true;
}

export function addItem(id, qty = 1) {
  state.inventory[id] = (state.inventory[id] || 0) + qty;
  save();
}

export function itemCount(id) { return state.inventory[id] || 0; }

export function owns(id) { return (state.inventory[id] || 0) > 0; }

export function unlockAchievement(id) {
  const meta = ACHIEVEMENTS.find((a) => a.id === id);
  if (!meta || state.achievements.includes(id)) return false;
  state.achievements.push(id);
  save();
  window.dispatchEvent(new CustomEvent('astravia:achievement', { detail: meta }));
  return true;
}

export function findShopItem(id) {
  for (const cat of Object.keys(SHOP)) {
    const hit = SHOP[cat].find((i) => i.id === id);
    if (hit) return hit;
  }
  return null;
}

export function resetProgress() {
  try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
  location.reload();
}
