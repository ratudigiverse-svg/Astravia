/* ASTRAVIA — menu utama (home screen), peta & teleport cepat, toko, misi harian.
   Modul tambahan yang menyatu dengan game lewat antarmuka window.__ASTRAVIA.
   Tidak mengubah file inti game, jadi aman dipasang dan mudah dilepas. */
import { ui } from './ui.js?v=110';
import * as store from './store.js?v=110';
import { net } from './multiplayer.js?v=111';
import * as quests from './quests.js?v=110';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = () => window.__ASTRAVIA || {};
const state = () => store.getState();

let homeOpen = false;
let homeShownOnce = false;

const MAP_LOCATIONS = [
  { id: 'city', icon: '◈', name: 'Kota Astravia', desc: 'Pusat kota: layar besar, StarWish, AstroWalk' },
  { id: 'library', icon: '📚', name: 'Elegant Galaxy Library', desc: 'Buku cerita dan buku pelajaran' },
  { id: 'cafe', icon: '☕', name: 'Cozy Café', desc: 'Beli hidangan dan bekerja shift' },
  { id: 'mall', icon: '🛍', name: 'Mini Mall & Fashion Store', desc: 'Toko outfit, aksesori, dan fashion shift' },
  { id: 'outdoor', icon: '🌿', name: 'Outdoor Learning Space', desc: 'Ruang belajar terbuka' },
  { id: 'observatory', icon: '🔭', name: 'Observatorium Astra', desc: 'Melihat bintang dan alat astronomi' },
  { id: 'mosque', icon: '🕌', name: 'Masjid Al-Astra', desc: 'Ibadah dan membaca' },
  { id: 'station', icon: '🚆', name: 'Stasiun Kereta Astravia', desc: 'Naik kereta ke Kota Aurora' },
  { id: 'galaxy', icon: '🖼', name: 'Galaxy Gallery', desc: 'Pameran galaksi dan photobooth' },
  { id: 'aurora', icon: '🌌', name: 'Kota Aurora', desc: 'Kota salju dengan aurora dan misi jelajah' },
  { id: 'academy', icon: '🏫', name: 'Akademi Aurora', desc: 'Belajar cahaya kutub dan cuaca' },
  { id: 'moon', icon: '🌙', name: 'Moonwalk Station', desc: 'Berjalan di Bulan dan cari meteor' },
  { id: 'story_hist', icon: '📜', name: 'Sejarah Peradaban Dunia', desc: 'Dunia cerita sejarah' },
  { id: 'story_atom', icon: '⚛', name: 'Fabel Sains: Petualangan Atom', desc: 'Dunia cerita sains' },
  { id: 'story_nusa', icon: '🏝', name: 'Misteri Nusantara', desc: 'Dunia cerita Nusantara' }
];

/* ---------------- menu utama ---------------- */
function displayName() {
  try {
    const acc = store.getActiveAccount?.();
    if (acc?.role === 'developer') return acc.devNo ? 'Astra Develop ' + acc.devNo : 'Astra Develop';
    if (acc?.name) return acc.name;
  } catch { /* ignore */ }
  return state().name || 'Explorer';
}

function refreshHome() {
  const nameEl = $('#homeName'); if (nameEl) nameEl.textContent = displayName();
  const coinsEl = $('#homeCoins'); if (coinsEl) coinsEl.textContent = String(state().coins || 0);
  const qEl = $('#homeQuestSummary');
  if (qEl) {
    const sum = quests.summary();
    qEl.textContent = sum.allDone
      ? 'Misi harian hari ini sudah selesai semua ✦'
      : 'Misi harian: ' + sum.done + '/' + sum.total + ' selesai';
  }
}

/* lepaskan tombol gerak yang mungkin masih tertahan saat menu dibuka */
function releaseKeys() {
  ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space']
    .forEach((code) => window.dispatchEvent(new KeyboardEvent('keyup', { code })));
}

function showHome() {
  const home = $('#home');
  if (!home) return;
  try { ui.closeDialog(); ui.closeModal(); } catch { /* ignore */ }
  homeOpen = true;
  releaseKeys();
  try { ui.prompt('', false); ui.showHUD(false); } catch { /* ignore */ }
  refreshHome();
  home.classList.remove('hidden');
}

function hideHome() {
  const home = $('#home');
  if (home) home.classList.add('hidden');
  homeOpen = false;
}

function startFromHome(panel = null) {
  hideHome();
  if (A().player && state().character) {
    try { ui.showHUD(true); } catch { /* ignore */ }
    if (panel) setTimeout(() => openPanel(panel), 250);
  }
  /* tanpa karakter: layar buat karakter (cc) yang tampil, jadi cukup tutup menu */
}

function openPanel(panel) {
  if (panel === 'map') showMap();
  else if (panel === 'shop') openShop();
  else if (panel === 'quests') questPanel();
  else if (panel === 'help') helpPanel();
}

/* blokir keyboard game saat menu utama terbuka; keyup tetap lewat supaya
   tombol gerak tidak tertahan */
window.addEventListener('keydown', (e) => {
  if (!homeOpen) return;
  const tag = (e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  e.stopImmediatePropagation();
  e.preventDefault();
}, true);

/* ---------------- peta & teleport cepat ---------------- */
/* posisi tiap lokasi pada gambar peta (persen dari kotak peta) */
const MAP_SHAPE = [
  { id: 'story_hist', short: 'SEJARAH', x: 3, y: 4, w: 21 },
  { id: 'library', short: 'PERPUSTAKAAN', x: 27, y: 4, w: 21 },
  { id: 'story_atom', short: 'FABEL ATOM', x: 51, y: 4, w: 21 },
  { id: 'story_nusa', short: 'NUSANTARA', x: 75, y: 4, w: 22 },
  { id: 'observatory', short: 'OBSERVATORIUM', x: 11, y: 22, w: 22 },
  { id: 'outdoor', short: 'OUTDOOR', x: 39, y: 22, w: 22 },
  { id: 'mosque', short: 'MASJID', x: 67, y: 22, w: 22 },
  { id: 'cafe', short: 'KAFE', x: 3, y: 41, w: 19 },
  { id: 'city', short: 'KOTA ASTRAVIA', x: 36, y: 39, w: 28, main: true },
  { id: 'mall', short: 'MALL', x: 78, y: 41, w: 19 },
  { id: 'galaxy', short: 'GALAXY GALLERY', x: 7, y: 60, w: 24 },
  { id: 'moon', short: 'MOONWALK', x: 38, y: 60, w: 24 },
  { id: 'station', short: 'STASIUN', x: 69, y: 60, w: 24 },
  { id: 'academy', short: 'AKADEMI AURORA', x: 20, y: 79, w: 26 },
  { id: 'aurora', short: 'KOTA AURORA', x: 54, y: 79, w: 26 }
];

function showMap() {
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const map = document.createElement('div');
  map.className = 'rounded-xl overflow-hidden border border-[#e8c46a]/30';
  map.style.cssText = 'background:radial-gradient(circle at 50% 40%, #222b52, #0d1428 75%); height:300px; position:relative;';
  map.innerHTML = MAP_SHAPE.map((s) => {
    const loc = MAP_LOCATIONS.find((m) => m.id === s.id);
    const icon = loc ? loc.icon : '✦';
    const style = s.main
      ? 'border:1px solid #e8c46a;border-radius:12px;background:rgba(232,196,106,.16);color:#f3dfa6;box-shadow:0 0 16px rgba(232,196,106,.25);'
      : 'border:1px solid rgba(232,196,106,.4);border-radius:10px;background:rgba(247,241,228,.07);color:#eae4d4;';
    return `<div style="position:absolute;left:${s.x}%;top:${s.y}%;width:${s.w}%;height:13%;${style}display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;padding:2px;overflow:hidden;">
      <span style="font-size:${s.main ? 16 : 13}px;line-height:1;">${icon}</span>
      <span style="font-size:clamp(6.5px,1.5vw,10px);letter-spacing:.04em;line-height:1.1;">${esc(s.short)}</span>
    </div>`;
  }).join('');
  box.appendChild(map);
  const info = document.createElement('p');
  info.className = 'text-xs text-[#cbb98a]';
  info.textContent = 'Pilih lokasi untuk teleport cepat. Di dalam game, tekan tombol M atau 🗺 Peta untuk membuka peta ini.';
  box.appendChild(info);
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2';
  MAP_LOCATIONS.forEach((loc) => {
    const here = loc.id === A().location;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'card-item flex items-center gap-3 text-left w-full' + (here ? ' ring-1 ring-[#e8c46a]' : '');
    row.innerHTML = `<span class="text-xl gold">${loc.icon}</span>
      <span class="flex-1 min-w-0"><span class="block text-sm">${esc(loc.name)}</span><span class="block text-[10px] text-[#9aa0b8]">${esc(loc.desc)}</span></span>
      <span class="chip">${here ? 'Di sini' : 'Pergi'}</span>`;
    row.addEventListener('click', () => {
      if (here) { ui.toast('Kamu sudah di ' + loc.name + '.'); return; }
      if (typeof A().goto !== 'function') { ui.toast('Teleport hanya bisa dipakai di dalam game.'); return; }
      ui.closeModal();
      try { A().player?.play?.('wave', 1); } catch { /* ignore */ }
      A().goto(loc.id);
      ui.toast('Teleport ke ' + loc.name);
    });
    grid.appendChild(row);
  });
  box.appendChild(grid);
  ui.modal({ title: 'PETA & TELEPORT CEPAT', content: box, wide: true });
}

/* ---------------- toko ---------------- */
function openShop() {
  try {
    const act = A().createActivities?.();
    if (act?.openShop) { act.openShop(); return; }
  } catch { /* ignore */ }
  ui.toast('Toko belum siap. Coba lagi sebentar.');
}

/* ---------------- misi harian ---------------- */
function questPanel() {
  const sum = quests.summary();
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const head = document.createElement('div');
  head.className = 'glass rounded-xl p-4';
  head.innerHTML = `<p class="text-[10px] tracking-[0.25em] uppercase text-[#cbb98a]">Misi Harian · ${sum.done}/${sum.total} selesai</p>
    <p class="text-sm mt-1">${sum.allDone ? 'Semua misi hari ini selesai. Kembali besok untuk misi baru ✦' : 'Selesaikan misi untuk mendapat koin. Misi direset setiap hari.'}</p>`;
  box.appendChild(head);
  const list = document.createElement('div');
  list.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2';
  sum.quests.forEach((q) => {
    const card = document.createElement('div');
    card.className = 'card-item';
    const pct = Math.round((q.progress / q.target) * 100);
    card.innerHTML = `<div class="flex items-start gap-3">
      <div class="text-2xl">${q.icon}</div>
      <div class="flex-1 min-w-0">
        <p class="text-sm">${esc(q.title)}</p>
        <p class="text-[10px] text-[#9aa0b8] leading-relaxed">${esc(q.desc)}</p>
        <div class="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><span style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#8f7bd6,#e8c46a)"></span></div>
        <p class="mt-1 text-[10px] ${q.done ? 'text-[#86efac]' : 'text-[#cbb98a]'}">${q.done ? '✓ Selesai · +' + q.reward + ' koin' : q.progress + '/' + q.target + ' · hadiah ' + q.reward + ' koin'}</p>
      </div></div>`;
    list.appendChild(card);
  });
  box.appendChild(list);
  ui.modal({ title: 'MISI HARIAN', content: box, wide: true });
}

/* ---------------- bantuan singkat ---------------- */
function helpPanel() {
  const box = document.createElement('div');
  box.className = 'space-y-3 text-sm leading-relaxed';
  box.innerHTML = `
    <div class="card-item"><p class="gold text-sm mb-1">Menu Utama, Peta, Toko, Misi</p>
      <p class="text-xs text-[#cbb98a]">Tombol ⌂ Menu Utama di menu ☰ membuka menu utama lagi. Tombol 🗺 Peta membuka daftar semua lokasi untuk teleport cepat (atau tekan M). Tombol 🛍 Toko membuka Mini Mall &amp; Fashion Store. Tombol 📜 Misi membuka misi harian.</p></div>
    <div class="card-item"><p class="gold text-sm mb-1">Misi Harian</p>
      <p class="text-xs text-[#cbb98a]">Ada 4 misi singkat setiap hari: kunjungi 3 lokasi, baca 1 buku, kerja 1 shift, dan kirim 1 emote. Setiap misi selesai langsung memberi koin. Misi direset setiap hari.</p></div>
    <div class="card-item"><p class="gold text-sm mb-1">Kontrol</p>
      <p class="text-xs text-[#cbb98a]">WASD / panah: bergerak · Shift: berlari · Space: lompat · E: interaksi · M: peta.</p></div>
    <div class="card-item"><p class="gold text-sm mb-1">Menyimpan</p>
      <p class="text-xs text-[#cbb98a]">Semua progres, koin, misi harian, dan inventaris tersimpan otomatis di browser.</p></div>`;
  ui.modal({ title: 'BANTUAN', content: box, wide: false });
}

/* ---------------- pelacakan misi harian ---------------- */
/* 1) lokasi yang dikunjungi: pantau lokasi game */
let lastLoc = null;
setInterval(() => {
  if (homeOpen) return;
  const loc = A().location;
  if (!loc) return;
  if (loc !== lastLoc) {
    lastLoc = loc;
    try { quests.track('visit', loc); } catch { /* ignore */ }
  }
}, 400);

/* 2) emote: bungkus pengiriman emote */
try {
  const orig = net.sendEmote.bind(net);
  net.sendEmote = (label) => {
    try { quests.track('emote'); } catch { /* ignore */ }
    return orig(label);
  };
} catch { /* ignore */ }

/* 3) buku selesai dibaca: tombol akhir pembaca buku tampil */
(function watchReader() {
  const el = $('#readerFinish');
  if (!el) return;
  let was = false;
  const check = () => {
    const on = el.classList.contains('flex') && !el.classList.contains('hidden');
    if (on && !was) { try { quests.track('read'); } catch { /* ignore */ } }
    was = on;
  };
  new MutationObserver(check).observe(el, { attributes: true, attributeFilter: ['class'] });
  check();
})();

/* 4) shift kerja selesai: teks hasil shift muncul di panel mini game */
(function watchMini() {
  const el = $('#miniBody');
  if (!el) return;
  let was = false;
  const check = () => {
    const t = el.innerText || '';
    const on = t.includes('Pesanan Sempurna') || t.includes('Shift Selesai');
    if (on && !was) { try { quests.track('shift'); } catch { /* ignore */ } }
    was = on;
  };
  new MutationObserver(check).observe(el, { childList: true, subtree: true, characterData: true });
  check();
})();

/* 5) beri tahu saat misi selesai */
window.addEventListener('astravia:quest', (e) => {
  const q = e.detail?.quest;
  if (q) ui.toast('📜 Misi selesai: ' + q.title + ' · +' + q.reward + ' koin');
});

/* 6) ikuti perubahan koin agar menu utama selalu segar */
try { store.onSaveChange(() => { if (homeOpen) refreshHome(); }); } catch { /* ignore */ }

/* ---------------- tombol HUD & menu utama ---------------- */
function bindHome() {
  const home = $('#home');
  if (!home) return;
  home.querySelectorAll('[data-home]').forEach((b) => {
    b.addEventListener('click', e => {
      const action = b.dataset.home;
      if (action === 'play') startFromHome();
      else startFromHome(action);
    });
  });
}

function bindHud() {
  const on = (sel, fn) => document.querySelectorAll(sel).forEach((b) => {
    let lastAt = 0;
    b.addEventListener('click', (e) => {
      const now = performance.now();
      if (now - lastAt < 300) return;
      lastAt = now;
      e.preventDefault();
      fn();
    });
  });
  on('.hud-btn[data-panel="map"]', () => showMap());
  on('.hud-btn[data-panel="shop"]', () => openShop());
  on('.hud-btn[data-panel="quests"]', () => questPanel());
  on('.hud-btn[data-panel="home"]', () => showHome());
}

/* tombol M: buka peta baru kita, bukan peta lama */
window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyM' || e.repeat) return;
  const tag = (e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (homeOpen || !A().player) return;
  if (ui.isModalOpen?.() || ui.isDialogOpen?.()) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  showMap();
}, true);

/* ---------------- tampilkan menu utama setelah siap ---------------- */
function gameReady() {
  const gate = $('#authGate');
  if (gate && !gate.classList.contains('hidden')) return false;
  const loading = document.getElementById('loading');
  if (loading) {
    const cs = getComputedStyle(loading);
    if (cs.display !== 'none' && cs.opacity !== '0') return false;
  }
  const cc = document.getElementById('cc');
  const ccVisible = cc && !cc.classList.contains('hidden');
  return !!(A().player || ccVisible);
}

bindHome();
bindHud();

const readyTimer = setInterval(() => {
  if (homeShownOnce) { clearInterval(readyTimer); return; }
  if (!gameReady()) return;
  homeShownOnce = true;
  clearInterval(readyTimer);
  showHome();
}, 250);

/* permukaan kecil untuk pengecekan cepat */
window.__ASTRAVIA_EXTRAS = {
  showHome, hideHome, startFromHome, showMap, questPanel, helpPanel, openShop,
  get homeOpen() { return homeOpen; },
  quests
};
