/* ASTRAVIA save + economy system */
const KEY = 'astravia.save.v1';

export const OUTFITS = [
  { id: 'casual', name: 'Casual Outfit', price: 0, icon: '☕' },
  { id: 'futuristic', name: 'Futuristic Outfit', price: 180, icon: '✧' },
  { id: 'astronaut', name: 'Astronaut Outfit', price: 260, icon: '✦' },
  { id: 'fantasy', name: 'Fantasy Outfit', price: 220, icon: '✧' },
  { id: 'explorer', name: 'Explorer Outfit', price: 160, icon: '⛰' },
  { id: 'elegant', name: 'Elegant Outfit', price: 300, icon: '♛' },
  { id: 'dress', name: 'Gaun Pesta', price: 320, icon: '👗' },
  { id: 'gown', name: 'Gaun Malam Megah', price: 450, icon: '✨' }
];

export const CATALOG = [
  { id: 'glasses', name: 'Kacamata Astral', kind: 'accessory', price: 90, icon: '⌐■' },
  { id: 'headphones', name: 'Headphone Nebula', kind: 'accessory', price: 120, icon: '🎧' },
  { id: 'bag', name: 'Tas Penjelajah', kind: 'accessory', price: 110, icon: '🎒' },
  { id: 'hat', name: 'Topi Bintang', kind: 'accessory', price: 80, icon: '★' },
  { id: 'jewelry', name: 'Kalung Kristal', kind: 'accessory', price: 150, icon: '◇' },
  { id: 'wings', name: 'Sayap Kosmik', kind: 'hybrid', price: 240, icon: '❦' },
  { id: 'horns_crystal', name: 'Tanduk Kristal', kind: 'hybrid', price: 190, icon: '⛏' },
  { id: 'deco_lamp', name: 'Lampu Nebula', kind: 'decoration', price: 140, icon: '✦' },
  { id: 'deco_plant', name: 'Tanaman Glass', kind: 'decoration', price: 100, icon: '❀' },
  { id: 'deco_star', name: 'Miniatur Galaksi', kind: 'decoration', price: 180, icon: '✧' }
];

const DEFAULT_CHARACTER = null;

function freshState() {
  return {
    version: 1,
    name: 'Explorer',
    role: 'explorer',
    coins: 500,
    character: DEFAULT_CHARACTER,
    inventory: [],
    achievements: [],
    wishes: [],
    quizDone: [],
    shifts: 0,
    stickers: [],
    cafeItems: [],
    lastLoc: 'city',
    totals: { coinsEarned: 0, wishesMade: 0, meteorFound: 0 }
  };
}

let state = freshState();
const listeners = new Set();

export function onSaveChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emitChange() { listeners.forEach((f) => { try { f(state); } catch (e) { console.warn(e); } }); }

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...freshState(), ...parsed, totals: { ...freshState().totals, ...(parsed.totals || {}) } };
    }
  } catch (e) { console.warn('Save load failed', e); }
  return state;
}
export function getState() { return state; }
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Save failed', e); }
}
export function commit() { save(); emitChange(); }

export function addCoins(n, silent = false) {
  state.coins = Math.max(0, state.coins + n);
  if (n > 0) state.totals.coinsEarned = (state.totals.coinsEarned || 0) + n;
  commit();
  return state.coins;
}
export function spendCoins(n) {
  if (state.coins < n) return false;
  state.coins -= n; commit(); return true;
}
export function ownsItem(id) {
  return state.inventory.includes(id) || ['casual'].includes(id);
}
export function grantItem(id) {
  if (!state.inventory.includes(id)) { state.inventory.push(id); commit(); return true; }
  return false;
}
export function buyItem(item) {
  if (ownsItem(item.id)) return { ok: true, owned: true };
  if (state.coins < item.price) return { ok: false, reason: 'koin' };
  state.coins -= item.price;
  state.inventory.push(item.id);
  commit();
  return { ok: true, owned: false };
}
export function addAchievement(id, label) {
  if (state.achievements.some((a) => a.id === id)) return false;
  state.achievements.push({ id, label, at: Date.now() });
  commit(); return true;
}
/* ---------------- local accounts (Sign Up / Sign In on this device) ----------------
   Visitors create an Explorer account. The device owner account has the
   'developer' role and is displayed as "Astra Develop". One game save is
   shared on the device; the active account decides the role + video panel. */
const ACCOUNTS_KEY = 'astravia.accounts.v1';

export function loadAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || 'null');
    if (raw && Array.isArray(raw.accounts)) return raw;
  } catch { /* ignore */ }
  return { accounts: [], activeId: null };
}
export function saveAccounts(data) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(data)); } catch { /* private mode */ }
}
export function getActiveAccount() {
  const data = loadAccounts();
  return data.accounts.find((a) => a.id === data.activeId) || null;
}
export function signUpAccount({ name, email, passHash, gender }) {
  const data = loadAccounts();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (data.accounts.some((a) => a.email && a.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Email ini sudah punya akun. Tekan Sign In.' };
  }
  const account = {
    id: 'acc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name: String(name || '').trim().slice(0, 16) || 'Explorer',
    email: cleanEmail,
    passHash: passHash || '',
    role: 'explorer',
    gender: gender === 'laki-laki' ? 'laki-laki' : 'perempuan',
    createdAt: Date.now()
  };
  data.accounts.push(account);
  data.activeId = account.id;
  saveAccounts(data);
  return { ok: true, account };
}
export function signInAccount(email, passHash) {
  const data = loadAccounts();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const account = data.accounts.find((a) => a.email && a.email.toLowerCase() === cleanEmail && a.passHash && a.passHash === passHash);
  if (!account) return { ok: false, error: 'Email atau kata sandi salah. Belum punya akun? Tekan Buat Akun.' };
  data.activeId = account.id;
  saveAccounts(data);
  return { ok: true, account };
}
export const DEVELOPER_LIMIT = 2;
export function developerAccounts() {
  return loadAccounts().accounts.filter((a) => a.role === 'developer');
}
export function createDeveloperAccountNumber(devNo) {
  const data = loadAccounts();
  const existing = data.accounts.filter((a) => a.role === 'developer');
  if (existing.length >= DEVELOPER_LIMIT) return { ok: false, error: 'Sudah ada dua akun Astra Develop di perangkat ini.' };
  if (existing.some((a) => a.devNo === devNo)) return { ok: false, error: 'Akun Astra Develop ' + devNo + ' sudah ada.' };
  const account = { id: 'developer' + devNo, name: 'Astra Develop', email: '', passHash: '', role: 'developer', devNo, createdAt: Date.now() };
  data.accounts.push(account);
  data.activeId = account.id;
  saveAccounts(data);
  return { ok: true, account };
}
export function activateDeveloperAccount() {
  /* There can be TWO Astra Develop accounts on this device. Both use the
     same owner PIN, but each one gets its own number (1 or 2) so two
     devices can both be Astra Develop and meet in the city. */
  const data = loadAccounts();
  const existing = data.accounts.filter((a) => a.role === 'developer');
  let account = existing.find((a) => a.id === data.activeId) || existing[0] || null;
  if (!account) {
    const used = new Set(existing.map((a) => a.devNo || 0));
    let devNo = 1;
    while (used.has(devNo)) devNo += 1;
    account = {
      id: 'developer' + devNo, name: 'Astra Develop', email: '', passHash: '',
      role: 'developer', devNo, createdAt: Date.now()
    };
    data.accounts.push(account);
  }
  account.name = 'Astra Develop';
  data.activeId = account.id;
  saveAccounts(data);
  return account;
}
export function activateDeveloperAccountNumber(devNo) {
  const data = loadAccounts();
  const existing = data.accounts.filter((a) => a.role === 'developer');
  let account = existing.find((a) => a.devNo === devNo) || null;
  if (!account) return { ok: false, error: 'Akun Astra Develop ' + devNo + ' belum ada di perangkat ini.' };
  account.name = 'Astra Develop';
  data.activeId = account.id;
  saveAccounts(data);
  return { ok: true, account };
}
export function signOutAccount() {
  const data = loadAccounts();
  data.activeId = null;
  saveAccounts(data);
}
/* Guest play: no email, no password. One shared guest account per device;
   the game save stays on this device like every other account. */
export function enterAsGuest() {
  const data = loadAccounts();
  let account = data.accounts.find((a) => a.guest);
  if (!account) {
    account = {
      id: 'guest',
      name: 'Tamu',
      email: '',
      passHash: '',
      role: 'explorer',
      guest: true,
      createdAt: Date.now()
    };
    data.accounts.push(account);
  }
  data.activeId = account.id;
  saveAccounts(data);
  return { ok: true, account };
}
/* Change password for the signed-in visitor account. The caller passes
   hashed values, so no plain password is ever stored here. Guest and
   developer accounts have no password and always fail this check. */
export function changeActivePassword(oldHash, newHash) {
  const data = loadAccounts();
  const account = data.accounts.find((a) => a.id === data.activeId) || null;
  if (!account || account.guest || account.role === 'developer' || !account.passHash) {
    return { ok: false, error: 'Akun ini tidak punya kata sandi untuk diganti.' };
  }
  if (!newHash) return { ok: false, error: 'Isi kata sandi baru dulu.' };
  if (account.passHash !== oldHash) return { ok: false, error: 'Kata sandi lama salah. Coba lagi.' };
  account.passHash = newHash;
  saveAccounts(data);
  return { ok: true, account };
}
export function resetProgress() {
  const name = state.name;
  const role = state.role;
  state = freshState();
  state.name = name;
  if (role) state.role = role;
  commit();
}
export function exportSave() { return JSON.stringify(state); }
export function importSave(json) {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return false;
    state = { ...freshState(), ...parsed };
    commit(); return true;
  } catch { return false; }
}
