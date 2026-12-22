/* ASTRAVIA — misi harian (daily quests)
   Empat misi singkat yang direset setiap hari (tanggal lokal perangkat).
   Selesai satu misi = koin langsung masuk, tanpa perlu klaim manual. */
import { getState, commit, addCoins } from './store.js?v=110';

export const DAILY_QUESTS = [
  { id: 'visit', icon: '🗺', title: 'Jelajahi 3 lokasi', desc: 'Kunjungi 3 lokasi berbeda hari ini.', target: 3, reward: 60 },
  { id: 'read', icon: '📖', title: 'Baca 1 buku', desc: 'Baca satu buku di perpustakaan sampai halaman terakhir.', target: 1, reward: 50 },
  { id: 'shift', icon: '☕', title: 'Kerja 1 shift', desc: 'Selesaikan satu shift di Cozy Café atau Mini Mall.', target: 1, reward: 70 },
  { id: 'emote', icon: '☺', title: 'Kirim 1 emote', desc: 'Sapa pemain lain dengan emote.', target: 1, reward: 40 }
];

function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function ensure() {
  const s = getState();
  const key = todayKey();
  if (!s.daily || typeof s.daily !== 'object' || s.daily.date !== key) {
    s.daily = { date: key, visited: [], progress: {}, done: [] };
  }
  if (!Array.isArray(s.daily.visited)) s.daily.visited = [];
  if (!s.daily.progress || typeof s.daily.progress !== 'object') s.daily.progress = {};
  if (!Array.isArray(s.daily.done)) s.daily.done = [];
  return s.daily;
}

function complete(q, daily) {
  if (daily.done.includes(q.id)) return;
  daily.done.push(q.id);
  addCoins(q.reward); /* juga menyimpan dan memberi tahu UI koin */
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('astravia:quest', { detail: { quest: q } }));
    }
  } catch { /* ignore */ }
}

function progressOf(q, daily) {
  if (q.id === 'visit') return Math.min(q.target, daily.visited.length);
  return Math.min(q.target, daily.progress[q.id] || 0);
}

/* Dipanggil dari game saat pemain melakukan sesuatu:
   'visit' (id lokasi), 'read', 'shift', 'emote'. */
export function track(event, value) {
  const d = ensure();
  let changed = false;
  const q = DAILY_QUESTS.find((x) => x.id === event);
  if (!q) return;
  if (d.done.includes(q.id)) return;
  if (event === 'visit') {
    if (!value || d.visited.includes(value)) return;
    d.visited.push(value);
    changed = true;
    if (d.visited.length >= q.target) complete(q, d);
  } else {
    d.progress[q.id] = Math.min(q.target, (d.progress[q.id] || 0) + 1);
    changed = true;
    if (d.progress[q.id] >= q.target) complete(q, d);
  }
  if (changed) commit();
}

export function list() {
  const d = ensure();
  return DAILY_QUESTS.map((q) => ({ ...q, progress: progressOf(q, d), done: d.done.includes(q.id) }));
}

export function summary() {
  const quests = list();
  const done = quests.filter((q) => q.done).length;
  return { done, total: quests.length, allDone: done === quests.length, quests };
}

export function resetDaily() {
  const s = getState();
  s.daily = null;
  ensure();
  commit();
}
