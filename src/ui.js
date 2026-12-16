/* ASTRAVIA UI: HUD, character creation studio, shop, zones, quiz, minigames. */
import { THREE, OrbitControls } from './core.js';
import {
  state, save, addCoins, spend, addItem, owns, unlockAchievement, findShopItem,
  HUMAN_FIELDS, HYBRID_FIELDS, defaultCharacter, resetProgress
} from './state.js';
import { createAvatar, SPECIES_PRESET } from './avatar.js';
import {
  SHOP, CAFE_MENU, CAFE_RECIPES, CAFE_INGREDIENTS, FASHION_RACKS, FASHION_ITEMS,
  PLANETS, QUIZ, STORIES, ACHIEVEMENTS
} from './content.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const shuffle = (arr) => arr.slice().sort(() => Math.random() - 0.5);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = (o) => JSON.parse(JSON.stringify(o));

let api = {};
let handler = null;
const timers = [];
const ANIMS = [
  ['idle', 'Idle'], ['walk', 'Walk'], ['run', 'Run'], ['jump', 'Jump'],
  ['sit', 'Sit'], ['wave', 'Wave'], ['interact', 'Interact'], ['dance', 'Dance']
];

let panelRoot, card, creatorEl, creatorBody, creatorTitle, creatorSub, creatorName, creatorConfirm, creatorAnim;
let pv = null;
const cState = { open: false, mode: 'new', step: 'category', draft: null, anim: 'idle' };
let storyCtx = null;
let currentMenu = null;

/* =========================== helpers =========================== */
function clearTimers() {
  timers.forEach((t) => { try { clearInterval(t); clearTimeout(t); } catch (e) { /* noop */ } });
  timers.length = 0;
}

function shopEntry(id) {
  for (const cat of ['accessories', 'outfits', 'decor']) {
    const it = SHOP[cat].find((i) => i.id === id);
    if (it) return { ...it, cat };
  }
  return null;
}

function anyItem(id) {
  const s = shopEntry(id);
  if (s) return s;
  const f = CAFE_MENU.find((i) => i.id === id);
  if (f) return { ...f, cat: 'food' };
  return { id, name: id, symbol: '✧', desc: '', price: 0, cat: 'misc' };
}

function refreshHUD() {
  const coins = $('#hud-coins');
  if (coins) coins.textContent = state.coins;
}

export function toast(text, kind = 'gold') {
  const root = $('#toast-root');
  if (!root) return;
  const el = document.createElement('div');
  const color = kind === 'bad' ? 'border-[#E4A6C4]/60 text-[#FFD9EA]' : 'border-[#D9B26E]/60 text-[#F8EACB]';
  el.className = `glass rounded-xl px-3 py-2 text-[11px] max-w-[78vw] ${color} fade-in`;
  el.innerHTML = text;
  root.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .4s, transform .4s';
    el.style.opacity = '0'; el.style.transform = 'translateY(-6px)';
    setTimeout(() => el.remove(), 420);
  }, 3000);
}

export function setPrompt(text) {
  const p = $('#prompt');
  const t = $('#prompt-text');
  if (!p || !t) return;
  if (!text) { p.classList.add('hidden'); return; }
  t.textContent = text;
  p.classList.remove('hidden');
}

export function setZone(id) {
  document.querySelectorAll('#dock [data-tp]').forEach((b) => b.classList.toggle('active', b.dataset.tp === id));
}

/* =========================== panel shell =========================== */
function openPanel(opts) {
  clearTimers();
  panelRoot.classList.remove('hidden');
  const back = panelRoot.querySelector('[data-close]');
  if (back) {
    back.style.background = opts.bare ? 'transparent' : 'rgba(5,8,16,.72)';
    back.style.backdropFilter = opts.bare ? 'none' : '';
  }
  card.style.maxWidth = opts.width || '48rem';
  card.style.marginLeft = opts.side ? 'auto' : '';
  card.style.marginRight = opts.side ? '0' : '';
  card.innerHTML = `
    <div class="flex items-start justify-between gap-2 px-4 sm:px-5 py-3 border-b border-[#D9B26E]/15">
      <div class="min-w-0">
        <div class="font-display text-[16px] sm:text-[19px] text-[#F4E7CB] leading-tight">${opts.title || 'ASTRAVIA'}</div>
        ${opts.subtitle ? `<div class="text-[10px] text-[#a99bc9] mt-0.5">${opts.subtitle}</div>` : ''}
      </div>
      <button class="hud-btn shrink-0" data-close="1">Tutup ✕</button>
    </div>
    <div class="flex-1 overflow-y-auto scroll-thin px-4 py-4" id="panel-body">${opts.body || ''}</div>
    ${opts.footer ? `<div class="px-4 py-2.5 border-t border-[#D9B26E]/15 text-[10px] text-[#A99BC9] flex items-center gap-2">${opts.footer}</div>` : ''}
  `;
  handler = opts.onAct || null;
  currentMenu = opts.menu || null;
  if (opts.onClose) api._panelClose = opts.onClose;
  else api._panelClose = null;
}

export function closePanel() {
  clearTimers();
  if (panelRoot) panelRoot.classList.add('hidden');
  handler = null;
  currentMenu = null;
  const cb = api._panelClose;
  api._panelClose = null;
  if (cb) cb();
}

/* =========================== HUD wiring =========================== */
function wire() {
  panelRoot = $('#panel-root');
  card = $('#panel-card');
  creatorEl = $('#creator');
  creatorBody = $('#creator-body');
  creatorTitle = $('#creator-title');
  creatorSub = $('#creator-sub');
  creatorName = $('#creator-name');
  creatorConfirm = $('#creator-confirm');
  creatorAnim = $('#creator-anim');

  document.querySelectorAll('#hud [data-panel]').forEach((b) => {
    b.addEventListener('click', () => openMenu(b.dataset.panel));
  });
  document.querySelectorAll('#dock [data-tp]').forEach((b) => {
    b.addEventListener('click', () => {
      const dest = b.dataset.tp;
      setZone(dest);
      api.travel(dest);
    });
  });

  card.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closePanel(); return; }
    const el = e.target.closest('[data-act]');
    if (!el || !handler) return;
    handler(el.dataset.act, el.dataset, el, e);
  });
  panelRoot.addEventListener('click', (e) => {
    if (e.target.dataset && e.target.dataset.close) closePanel();
  });

  window.addEventListener('astravia:coins', refreshHUD);
  window.addEventListener('astravia:save', refreshHUD);
  window.addEventListener('astravia:achievement', (e) => {
    toast(`✧ Pencapaian terbuka: <b>${esc(e.detail.name)}</b>`);
  });

  creatorEl.addEventListener('click', onCreatorClick);
  creatorName.addEventListener('input', () => { creatorName.value = creatorName.value.slice(0, 16); });
  refreshHUD();
}

function openMenu(menu) {
  if (!menu) return;
  if (menu === 'avatar') { openCreator('studio'); return; }
  if (menu === 'inventory') inventoryPanel();
  else if (menu === 'emotes') emotesPanel();
  else if (menu === 'mabar') mabarPanel();
  else if (menu === 'achievements') achievementsPanel();
  else if (menu === 'help') helpPanel();
  else if (menu === 'cafe') cafePanel();
  else if (menu === 'mall') mallPanel('outfits');
  else if (menu === 'wishes') wishPanel();
  else if (menu === 'astro') astroPanel(null);
  else if (menu === 'learning') learningPanel();
  else if (menu === 'story') storyListPanel();
}

/* =========================== inventory =========================== */
function inventoryPanel() {
  const ids = Object.keys(state.inventory).filter((id) => state.inventory[id] > 0);
  const cats = { equipment: [], decor: [], food: [] };
  ids.forEach((id) => {
    const it = anyItem(id);
    const qty = state.inventory[id];
    if (it.cat === 'decor') cats.decor.push({ ...it, qty });
    else if (it.cat === 'food') cats.food.push({ ...it, qty });
    else cats.equipment.push({ ...it, qty });
  });

  const itemCard = (it) => {
    const isOutfit = it.cat === 'outfits';
    const equipped = isOutfit
      ? state.character.human.outfit === it.id
      : (state.character.human.accessories || []).includes(it.id);
    let action = '';
    if (isOutfit) action = `<button class="chip active text-[10px]" data-act="equip" data-id="${it.id}">${equipped ? '✓ Dipakai' : 'Pakai'}</button>`;
    else if (it.cat === 'accessories') action = `<button class="chip active text-[10px]" data-act="accessory" data-id="${it.id}">${equipped ? '✓ Dipakai' : 'Pakai'}</button>`;
    else if (it.cat === 'food') action = `<button class="chip text-[10px]" data-act="eat" data-id="${it.id}">Nikmati</button>`;
    return `
      <div class="rounded-xl p-2.5 flex items-start gap-2" style="background:rgba(255,255,255,.04);border:1px solid rgba(198,178,230,.16)">
        <div class="h-9 w-9 rounded-lg grid place-items-center text-[15px] shrink-0" style="background:rgba(217,178,110,.14);border:1px solid rgba(217,178,110,.3)">${it.symbol || '✧'}</div>
        <div class="min-w-0 flex-1">
          <div class="text-[11.5px] text-[#F2E8D6] truncate">${esc(it.name)} <span class="text-[#A99BC9]">×${it.qty}</span></div>
          <div class="text-[9.5px] text-[#A99BC9] leading-snug">${esc(it.desc || '')}</div>
          <div class="mt-1.5">${action}</div>
        </div>
      </div>`;
  };

  const empty = `<div class="text-[11px] text-[#A99BC9] rounded-xl p-4 text-center" style="border:1px dashed rgba(198,178,230,.25)">Inventaris masih kosong. Kunjungi Mini Mall atau Cozy Café.</div>`;
  const section = (title, arr) => arr.length ? `<div class="mb-4"><div class="text-[9px] uppercase tracking-[.2em] text-[#C6B2E6] mb-2">${title}</div><div class="grid gap-2 grid-cols-1 sm:grid-cols-2">${arr.map(itemCard).join('')}</div></div>` : '';

  const body = `
    <div class="flex items-center justify-between mb-3 text-[10px] text-[#C9BFE0]">
      <span>${ids.length} jenis barang · ${Object.values(state.inventory).reduce((a, b) => a + b, 0)} item</span>
      <span class="flex items-center gap-1.5"><i class="coin"></i>${state.coins}</span>
    </div>
    ${cats.equipment.length || cats.decor.length || cats.food.length ? '' : empty}
    ${section('Pakaian & Aksesori', cats.equipment)}
    ${section('Dekorasi Ruang', cats.decor)}
    ${section('Makanan & Minuman', cats.food)}
  `;

  openPanel({
    title: 'Inventaris', subtitle: 'Barang yang dibeli dapat mengubah tampilan avatar', body, menu: 'inventory',
    onAct: (act, d) => {
      if (act === 'equip') equipOutfit(d.id);
      else if (act === 'accessory') toggleAccessory(d.id);
      else if (act === 'eat') {
        if ((state.inventory[d.id] || 0) <= 0) return;
        state.inventory[d.id] -= 1;
        save();
        toast('Nikmat! Kamu menikmati ' + esc(anyItem(d.id).name));
        inventoryPanel();
      }
      inventoryPanel();
    }
  });
}

function equipOutfit(id) {
  const cur = state.character.human.outfit;
  state.character.human.outfit = cur === id ? 'casual' : id;
  save();
  api.applyLook();
  toast(cur === id ? 'Outfit dilepas' : 'Outfit dipakai');
}
function toggleAccessory(id) {
  const arr = state.character.human.accessories || (state.character.human.accessories = []);
  const i = arr.indexOf(id);
  if (i >= 0) arr.splice(i, 1); else arr.push(id);
  save();
  api.applyLook();
}

/* =========================== character creator =========================== */
function newPreview() {
  const canvas = $('#creator-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(0, 1.7, 4.6);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.05, 0);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.2;
  controls.maxDistance = 7.5;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = Math.PI / 2.05;

  scene.add(new THREE.HemisphereLight('#D9E4FF', '#2B2140', 1.35));
  const key = new THREE.DirectionalLight('#FFE9C9', 2.3);
  key.position.set(3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#B48BD6', 1.7);
  rim.position.set(-4, 3, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight('#A9C3DA', 0.8);
  fill.position.set(-2, 2, 5); scene.add(fill);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.6, 56), new THREE.MeshStandardMaterial({ color: '#1B2340', roughness: 0.32, metalness: 0.55 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.63, 64), new THREE.MeshBasicMaterial({ color: '#D9B26E', transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.4, 64), new THREE.MeshBasicMaterial({ color: '#C6B2E6', transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.014; scene.add(ring2);

  pv = { renderer, scene, camera, controls, avatar: null, clock: new THREE.Clock(), running: true };
  pv.avatar = createAvatar(cState.draft);
  pv.avatar.root.position.y = 0.02;
  scene.add(pv.avatar.root);
  pv.avatar.setAnim('idle');
  loopPreview();
}

function loopPreview() {
  if (!pv || !pv.running) return;
  requestAnimationFrame(loopPreview);
  const canvas = pv.renderer.domElement;
  const w = canvas.clientWidth || canvas.parentElement?.clientWidth || 0;
  const h = canvas.clientHeight || canvas.parentElement?.clientHeight || 0;
  if (w > 0 && h > 0) {
    const pr = pv.renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) {
      pv.renderer.setSize(w, h, false);
      pv.camera.aspect = w / h;
      pv.camera.updateProjectionMatrix();
    }
  }
  const dt = Math.min(pv.clock.getDelta(), 0.05);
  pv.controls.update();
  if (pv.avatar) pv.avatar.update(dt);
  pv.renderer.render(pv.scene, pv.camera);
}

export function openCreator(mode = 'new') {
  cState.mode = mode;
  cState.open = true;
  cState.step = mode === 'new' ? 'category' : 'edit';
  cState.draft = clone(mode === 'studio' ? state.character : defaultCharacter());
  if (!cState.draft.type) cState.draft.type = 'human';
  cState.anim = 'idle';
  creatorEl.classList.remove('hidden');
  $('#boot')?.classList.add('hidden');
  creatorName.value = state.name || 'Penjelajah';
  if (!pv) newPreview();
  else {
    pv.running = true;
    pv.avatar.setConfig(cState.draft);
    pv.avatar.setAnim('idle');
    pv.clock.getDelta();
    loopPreview();
  }
  renderCreator();
}

function closeCreator() {
  cState.open = false;
  creatorEl.classList.add('hidden');
  if (pv) pv.running = false;
}

function applyPreview() {
  if (pv && pv.avatar) {
    pv.avatar.setConfig(cState.draft);
    pv.avatar.setAnim(cState.anim);
  }
}

function fieldHTML(field, prefix, obj) {
  const val = obj[field.key];
  const head = `<div class="text-[9px] uppercase tracking-[.18em] text-[#A79BC4] mb-1.5">${field.label}</div>`;
  if (field.type === 'colors') {
    return `<div>${head}<div class="flex flex-wrap gap-1.5">
      ${field.options.map((o) => `<button class="swatch ${val === o.v ? 'active' : ''}" title="${esc(o.l)}" style="background:${o.v}" data-cfield="${prefix}.${field.key}" data-cval="${o.v}"></button>`).join('')}
    </div></div>`;
  }
  if (field.type === 'multi') {
    const list = val || [];
    return `<div>${head}<div class="flex flex-wrap gap-1.5">
      ${field.options.map((o) => {
        const locked = o.premium && !owns(o.premium);
        return `<button class="chip ${list.includes(o.v) ? 'active' : ''} ${locked ? 'locked' : ''}" data-cfield="${prefix}.${field.key}" data-cval="${o.v}" data-multi="1" ${locked ? `data-lock="${o.premium}"` : ''}>${esc(o.l)}${locked ? ' 🔒' : ''}</button>`;
      }).join('')}
    </div></div>`;
  }
  return `<div>${head}<div class="flex flex-wrap gap-1.5">
    ${field.options.map((o) => {
      const locked = o.premium && !owns(o.premium);
      return `<button class="chip ${val === o.v ? 'active' : ''} ${locked ? 'locked' : ''}" data-cfield="${prefix}.${field.key}" data-cval="${o.v}" ${locked ? `data-lock="${o.premium}"` : ''}>${esc(o.l)}${locked ? ' 🔒' : ''}</button>`;
    }).join('')}
  </div></div>`;
}

function idCardHTML() {
  const isHuman = cState.draft.type === 'human';
  const species = { lunara: 'Lunara', nebulyn: 'Nebulyn', stellaris: 'Stellaris', aquaris: 'Aquaris' }[cState.draft.hybrid.species] || 'Hybrid';
  const sub = isHuman
    ? `Human · ${cState.draft.human.gender === 'male' ? 'Laki-laki' : 'Perempuan'}`
    : `Hybrid Astral · ${species}`;
  return `<div class="rounded-2xl p-3 relative overflow-hidden mb-1" style="background:linear-gradient(135deg, rgba(109,78,158,.5), rgba(20,27,48,.92)); border:1px solid rgba(217,178,110,.45)">
    <div class="flex items-center justify-between">
      <div class="font-display text-[13px] tracking-[.3em] text-[#F6E7C4]">ASTRAVIA</div>
      <div class="text-[7px] tracking-[.24em] text-[#C6B2E6]">IDENTITY CARD</div>
    </div>
    <div class="mt-2 flex items-end justify-between gap-2">
      <div class="min-w-0">
        <div class="text-[15px] text-[#FBF3E2] truncate">${esc(creatorName?.value || state.name)}</div>
        <div class="text-[9px] text-[#C9BFE0]">${sub}</div>
      </div>
      <div class="text-right text-[8px] text-[#A99BC9] whitespace-nowrap">
        <div>${state.coins} koin</div>
        <div>${Object.keys(state.inventory).length} item</div>
      </div>
    </div>
    <div class="mt-1 text-[7px] tracking-[.2em] text-[#8E86AE]">A UNIVERSE OF ENDLESS WONDERS</div>
  </div>`;
}

function renderCreator() {
  const isHuman = cState.draft.type === 'human';
  creatorAnim.innerHTML = ANIMS.map(([v, l]) => `<button class="chip ${cState.anim === v ? 'active' : ''}" data-canim="${v}">${l}</button>`).join('');
  if (cState.step === 'category') {
    creatorTitle.textContent = 'Pilih jenis karakter';
    creatorSub.textContent = 'Human atau Hybrid Astral — keduanya hidup di dunia yang sama.';
    creatorConfirm.textContent = 'CREATE MY CHARACTER';
    creatorBody.innerHTML = `
      <div class="text-[10px] text-[#A99BC9] leading-relaxed">Keduanya dapat menjelajah seluruh ASTRAVIA, memakai fasilitas, bekerja, dan bermain bersama.</div>
      <button class="w-full text-left rounded-2xl p-3.5" style="background:linear-gradient(135deg, rgba(217,178,110,.18), rgba(20,27,48,.8)); border:1px solid rgba(217,178,110,.4)" data-cact="pick-human">
        <div class="flex items-center gap-3">
          <div class="h-11 w-11 rounded-full grid place-items-center text-[18px]" style="background:rgba(217,178,110,.2);border:1px solid rgba(217,178,110,.5)">✦</div>
          <div class="min-w-0">
            <div class="font-display text-[16px] text-[#F6E9CD]">HUMAN</div>
            <div class="text-[10px] text-[#C9BFE0]">Manusia stylized futuristik dengan proporsi chibi.</div>
          </div>
        </div>
      </button>
      <button class="w-full text-left rounded-2xl p-3.5" style="background:linear-gradient(135deg, rgba(109,78,158,.28), rgba(20,27,48,.8)); border:1px solid rgba(198,178,230,.4)" data-cact="pick-hybrid">
        <div class="flex items-center gap-3">
          <div class="h-11 w-11 rounded-full grid place-items-center text-[18px]" style="background:rgba(109,78,158,.3);border:1px solid rgba(198,178,230,.5)">✧</div>
          <div class="min-w-0">
            <div class="font-display text-[16px] text-[#E6D9FF]">HYBRID ASTRAL</div>
            <div class="text-[10px] text-[#C9BFE0]">Makhluk fantasi perpaduan hewan dan energi kosmik.</div>
          </div>
        </div>
      </button>
      <div class="grid grid-cols-2 gap-1.5 pt-1">
        ${['lunara', 'nebulyn', 'stellaris', 'aquaris'].map((s) => {
          const names = { lunara: 'Lunara · rubah & kucing', nebulyn: 'Nebulyn · kelinci & rusa', stellaris: 'Stellaris · serigala & naga', aquaris: 'Aquaris · kucing & naga laut' };
          return `<div class="rounded-lg px-2 py-1.5 text-[9px] text-[#C9BFE0]" style="background:rgba(255,255,255,.04)">${names[s]}</div>`;
        }).join('')}
      </div>
    `;
    return;
  }
  const prefix = isHuman ? 'human' : 'hybrid';
  const obj = cState.draft[prefix];
  const fields = isHuman ? HUMAN_FIELDS : HYBRID_FIELDS;
  creatorTitle.textContent = cState.mode === 'studio' ? 'Character Studio' : (isHuman ? 'Human Character' : 'Hybrid Astral');
  creatorSub.textContent = cState.mode === 'studio' ? 'Ubah tampilan kapan saja. Progres tetap tersimpan.' : 'Semua perubahan langsung terlihat pada model 3D.';
  creatorConfirm.textContent = cState.mode === 'studio' ? 'SIMPAN PERUBAHAN' : 'CREATE MY CHARACTER';
  creatorBody.innerHTML = `
    ${idCardHTML()}
    <div class="flex flex-wrap gap-1.5">
      <button class="chip ${isHuman ? 'active' : ''}" data-cact="type" data-v="human">Human</button>
      <button class="chip ${!isHuman ? 'active' : ''}" data-cact="type" data-v="hybrid">Hybrid Astral</button>
      ${cState.mode === 'new' ? '<button class="chip" data-cact="category">Ganti kategori</button>' : '<button class="chip" data-cact="close">Tutup</button>'}
    </div>
    ${fields.map((f) => fieldHTML(f, prefix, obj)).join('')}
    ${!isHuman ? fieldHTML({ key: 'accessories', label: 'Aksesori (berlaku untuk semua karakter)', type: 'multi', options: [
      { v: 'glasses', l: 'Kacamata' }, { v: 'headphone', l: 'Headphone' }, { v: 'bag', l: 'Tas' },
      { v: 'hat', l: 'Topi' }, { v: 'jewel', l: 'Perhiasan' },
      { v: 'auroraVisor', l: 'Aurora Visor', premium: 'auroraVisor' },
      { v: 'cometHat', l: 'Comet Beret', premium: 'cometHat' },
      { v: 'starlitPendant', l: 'Starlit Pendant', premium: 'starlitPendant' }
    ] }, 'human', cState.draft.human) : ''}
  `;
}

function setDraft(path, value) {
  const parts = path.split('.');
  let o = cState.draft;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!o[parts[i]]) o[parts[i]] = {};
    o = o[parts[i]];
  }
  o[parts[parts.length - 1]] = value;
}

function onCreatorClick(e) {
  const actEl = e.target.closest('[data-cact]');
  if (actEl) {
    const act = actEl.dataset.cact;
    if (act === 'pick-human' || act === 'pick-hybrid') {
      cState.draft.type = act === 'pick-human' ? 'human' : 'hybrid';
      cState.step = 'edit';
      applyPreview();
      renderCreator();
      return;
    }
    if (act === 'type') {
      cState.draft.type = actEl.dataset.v;
      applyPreview(); renderCreator(); return;
    }
    if (act === 'category') { cState.step = 'category'; renderCreator(); return; }
    if (act === 'close') { closeCreator(); return; }
    if (act === 'randomize') { randomizeDraft(); return; }
    if (act === 'reset') {
      const type = cState.draft.type;
      cState.draft = defaultCharacter();
      cState.draft.type = type;
      applyPreview(); renderCreator(); toast('Pengaturan dikembalikan ke awal'); return;
    }
    return;
  }
  const animEl = e.target.closest('[data-canim]');
  if (animEl) {
    cState.anim = animEl.dataset.canim;
    if (pv && pv.avatar) pv.avatar.setAnim(cState.anim);
    creatorAnim.querySelectorAll('[data-canim]').forEach((b) => b.classList.toggle('active', b.dataset.canim === cState.anim));
    return;
  }
  const fieldEl = e.target.closest('[data-cfield]');
  if (fieldEl) {
    const path = fieldEl.dataset.cfield;
    const value = fieldEl.dataset.cval;
    const lock = fieldEl.dataset.lock;
    if (lock && !owns(lock)) {
      const item = shopEntry(lock);
      const price = item ? item.price : 200;
      if (!spend(price)) { toast(`Koin kurang. Butuh ${price} koin untuk ${item ? item.name : lock}.`, 'bad'); return; }
      addItem(lock);
      toast(`Membeli ${item ? item.name : lock} · -${price} koin`);
      refreshHUD();
    }
    if (fieldEl.dataset.multi) {
      const cur = cState.draft.human.accessories || (cState.draft.human.accessories = []);
      const i = cur.indexOf(value);
      if (i >= 0) cur.splice(i, 1); else cur.push(value);
      applyPreview();
    } else {
      setDraft(path, value);
      // species presets help the player start from a coherent design
      if (path === 'hybrid.species' && SPECIES_PRESET[value]) {
        const p = SPECIES_PRESET[value];
        Object.assign(cState.draft.hybrid, p);
      }
      applyPreview();
    }
    renderCreator();
  }
}

function randomizeDraft() {
  const isHuman = cState.draft.type === 'human';
  const prefix = isHuman ? 'human' : 'hybrid';
  const fields = isHuman ? HUMAN_FIELDS : HYBRID_FIELDS;
  fields.forEach((f) => {
    if (f.type === 'multi') return;
    if (f.key === 'accessories') return;
    const pool = f.options.filter((o) => !o.premium || owns(o.premium));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) setDraft(`${prefix}.${f.key}`, pick.v);
  });
  if (isHuman) {
    const basic = ['glasses', 'headphone', 'bag', 'hat', 'jewel'];
    cState.draft.human.accessories = basic.filter(() => Math.random() > 0.55);
  } else {
    if (SPECIES_PRESET[cState.draft.hybrid.species]) Object.assign(cState.draft.hybrid, SPECIES_PRESET[cState.draft.hybrid.species]);
    cState.draft.human.accessories = ['glasses', 'headphone', 'bag', 'hat', 'jewel'].filter(() => Math.random() > 0.7);
  }
  applyPreview();
  renderCreator();
  toast('Penampilan diacak');
  if (pv && pv.avatar) pv.avatar.setAnim(cState.anim);
}

function confirmCreator() {
  const name = (creatorName.value || '').trim();
  if (cState.step === 'category') { toast('Pilih Human atau Hybrid Astral dulu', 'bad'); return; }
  if (name.length < 2) { toast('Tulis nama minimal 2 huruf', 'bad'); creatorName.focus(); return; }
  state.name = name;
  state.character = clone(cState.draft);
  state.created = true;
  save();
  closeCreator();
  if (api.applyLook) api.applyLook();
  if (api.setPlayerName) api.setPlayerName();
  toast(cState.mode === 'studio' ? 'Penampilan tersimpan' : `Selamat datang di ASTRAVIA, ${esc(name)}!`);
  if (cState.mode === 'new' && api.onCreated) api.onCreated();
}

/* =========================== emotes / mabar / achievements =========================== */
function emotesPanel() {
  const list = [
    ['greet', 'Salam', '👋'], ['cheer', 'Semangat', '✨'], ['star', 'Bintang', '★'], ['smile', 'Senyum', '☺']
  ];
  openPanel({
    title: 'Emote', subtitle: 'Gelembung bicara 3D tampil di atas karakter',
    body: `<div class="grid grid-cols-2 gap-2">
      ${list.map(([k, n, s]) => `<button class="rounded-xl p-3 text-center" style="background:rgba(255,255,255,.045);border:1px solid rgba(198,178,230,.2)" data-act="emote" data-k="${k}">
        <div class="text-[20px] text-[#F3E3BF]">${s}</div><div class="text-[11px] text-[#E4D9F0] mt-1">${n}</div></button>`).join('')}
    </div>
    <div class="mt-3 text-[10px] text-[#A99BC9]">Emote juga dikirim ke pemain lain di room Mabar.</div>`,
    onAct: (act, d) => {
      if (act === 'emote') { api.emote(d.k); toast('Emote: ' + d.k); }
    }
  });
}

function mabarPanel() {
  const peers = api.peers ? api.peers() : [];
  const room = api.room || 'astravia-lobby';
  openPanel({
    title: 'Mabar', subtitle: 'Room ringan untuk bermain bersama',
    body: `
      <div class="rounded-xl p-3 mb-3" style="background:linear-gradient(135deg, rgba(109,78,158,.25), rgba(20,27,48,.7));border:1px solid rgba(198,178,230,.3)">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-[9px] uppercase tracking-[.2em] text-[#A99BC9]">Kode Room</div>
            <div class="font-display text-[20px] tracking-[.18em] text-[#F4E6C6]">${esc(room).toUpperCase()}</div>
          </div>
          <button class="hud-btn" data-act="copy">Salin</button>
        </div>
        <div class="text-[9.5px] text-[#A99BC9] mt-1">Buka game ini di tab lain untuk melihat pemain kedua.</div>
      </div>
      <div class="text-[9px] uppercase tracking-[.2em] text-[#C6B2E6] mb-1.5">Penjelajah di sekitar · ${peers.length}</div>
      <div class="space-y-1.5 mb-3">
        ${peers.length ? peers.map((p) => `<div class="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px]" style="background:rgba(255,255,255,.04)">
          <span class="text-[#EDE2F4]">${esc(p.name)}</span>
          <span class="text-[9px] text-[#9E93BC]">${esc(p.scene)}</span>
        </div>`).join('') : '<div class="text-[10.5px] text-[#A99BC9] rounded-lg px-2.5 py-2" style="border:1px dashed rgba(198,178,230,.22)">Belum ada pemain lain. NPC kota tetap menemani.</div>'}
      </div>
      <div class="text-[9px] uppercase tracking-[.2em] text-[#C6B2E6] mb-1.5">Kirim emote</div>
      <div class="flex flex-wrap gap-1.5">
        ${[['greet', 'Salam'], ['cheer', 'Semangat'], ['star', 'Bintang'], ['smile', 'Senyum']].map(([k, n]) => `<button class="chip" data-act="emote" data-k="${k}">${n}</button>`).join('')}
      </div>
      <div class="mt-3 text-[9.5px] text-[#8E86AE] leading-relaxed">Transport siap untuk WebSocket / Supabase Realtime. Format pesan sudah disiapkan di net.js, jadi server dapat ditambahkan tanpa mengubah UI.</div>
    `,
    onAct: (act, d) => {
      if (act === 'copy') {
        navigator.clipboard?.writeText(room).then(() => toast('Kode room disalin')).catch(() => toast('Tidak dapat menyalin', 'bad'));
      }
      if (act === 'emote') { api.emote(d.k); toast('Emote terkirim'); }
    }
  });
}

function achievementsPanel() {
  const unlocked = state.achievements.length;
  openPanel({
    title: 'Pencapaian', subtitle: `${unlocked} dari ${ACHIEVEMENTS.length} terbuka`,
    body: `<div class="grid gap-2 grid-cols-1 sm:grid-cols-2">
      ${ACHIEVEMENTS.map((a) => {
        const on = state.achievements.includes(a.id);
        return `<div class="rounded-xl p-2.5 flex gap-2.5 items-start" style="background:${on ? 'rgba(217,178,110,.14)' : 'rgba(255,255,255,.03)'};border:1px solid ${on ? 'rgba(217,178,110,.45)' : 'rgba(198,178,230,.14)'}">
          <div class="h-8 w-8 rounded-full grid place-items-center text-[13px]" style="background:${on ? 'rgba(217,178,110,.25)' : 'rgba(255,255,255,.05)'};color:${on ? '#F6E3B4' : '#6F6788'}">${on ? '✧' : '·'}</div>
          <div><div class="text-[11.5px]" style="color:${on ? '#F6E9CD' : '#BDB2D4'}">${a.name}</div>
          <div class="text-[9.5px] text-[#9E93BC] leading-snug">${a.desc}</div></div>
        </div>`;
      }).join('')}
    </div>
    <button class="chip mt-4" data-act="reset">Reset progres lokal</button>`,
    onAct: (act) => { if (act === 'reset') { if (confirm('Hapus semua progres, koin, dan karakter?')) resetProgress(); } }
  });
}

function helpPanel() {
  openPanel({
    title: 'Cara bermain', subtitle: 'Jelajahi kota, belajar, dan bekerja',
    body: `
      <div class="space-y-2.5 text-[11px] text-[#D8CDE8] leading-relaxed">
        <div class="rounded-xl p-2.5" style="background:rgba(255,255,255,.04)">
          <b class="text-[#F2E3C2]">Kontrol PC</b><br>WASD / panah untuk bergerak · Space untuk lompat · E untuk interaksi · seret mouse untuk memutar kamera · scroll untuk zoom.
        </div>
        <div class="rounded-xl p-2.5" style="background:rgba(255,255,255,.04)">
          <b class="text-[#F2E3C2]">Layar sentuh</b><br>Gunakan joystick kiri, tombol <b>Lompat</b>, dan <b>Aksi</b>. Seret layar untuk memutar kamera.
        </div>
        <div class="rounded-xl p-2.5" style="background:rgba(255,255,255,.04)">
          <b class="text-[#F2E3C2]">Aktivitas</b><br>StarWish Corner menulis harapan · AstroWalk melihat planet dan Moonwalk · Story Portal membuka tiga dunia cerita · Digital Learning Corner berisi kuis berhadiah koin · Cozy Café dan Fashion Store menerima kerja shift 30 detik.
        </div>
        <div class="rounded-xl p-2.5" style="background:rgba(255,255,255,.04)">
          <b class="text-[#F2E3C2]">Progres</b><br>Koin, inventaris, karakter, harapan, dan pencapaian tersimpan otomatis di browser ini.
        </div>
      </div>`,
    footer: '<span>ASTRAVIA · A Universe of Endless Wonders</span>'
  });
}

/* =========================== café =========================== */
function cafePanel() {
  openPanel({
    title: 'Cozy Café', subtitle: 'Kafe kecil dengan suasana hangat · NPC Barista: Mira',
    body: `
      <div class="flex items-center justify-between mb-3 text-[10px] text-[#C9BFE0]">
        <span class="flex items-center gap-1.5"><i class="coin"></i>${state.coins} koin</span>
        <span>Shift selesai: ${state.work.cafe}</span>
      </div>
      <div class="grid gap-2 grid-cols-1 sm:grid-cols-2 mb-3">
        ${CAFE_MENU.map((m) => `<div class="rounded-xl p-2.5" style="background:rgba(255,255,255,.04);border:1px solid rgba(198,178,230,.15)">
          <div class="flex items-start gap-2">
            <div class="h-9 w-9 rounded-lg grid place-items-center text-[16px]" style="background:rgba(217,178,110,.12)">${m.symbol}</div>
            <div class="flex-1 min-w-0">
              <div class="text-[11.5px] text-[#F2E8D6]">${m.name}</div>
              <div class="text-[9px] text-[#A99BC9] leading-snug">${m.desc}</div>
              <div class="mt-1.5 flex items-center justify-between">
                <span class="text-[10px] text-[#F3DDA9]">${m.price} koin</span>
                <button class="chip active text-[10px]" data-act="buy" data-id="${m.id}">Beli</button>
              </div>
            </div>
          </div>
        </div>`).join('')}
      </div>
      <button class="w-full rounded-xl py-2.5 text-[11px] font-semibold tracking-wide" style="background:linear-gradient(160deg,#D9B26E,#B08A4C);color:#1B1520" data-act="work">
        Bekerja Shift (30 Detik)
      </button>`,
    menu: 'cafe',
    onAct: (act, d) => {
      if (act === 'buy') {
        const item = CAFE_MENU.find((m) => m.id === d.id);
        if (!item) return;
        if (!spend(item.price)) { toast('Koin tidak cukup', 'bad'); return; }
        addItem(item.id);
        toast(`Membeli ${item.name} · -${item.price} koin`);
        refreshHUD(); cafePanel();
      }
      if (act === 'work') cafeShift();
    }
  });
}

function cafeShift() {
  const recipe = CAFE_RECIPES[Math.floor(Math.random() * CAFE_RECIPES.length)];
  let step = 0, time = 30, mistakes = 0, stir = 0, over = false, reward = 0;
  const bank = [...recipe.steps];
  shuffle(CAFE_INGREDIENTS).forEach((i) => { if (bank.length < 12 && !bank.includes(i)) bank.push(i); });
  const ings = shuffle(bank);

  openPanel({
    title: 'Shift Cozy Café', subtitle: 'Ikuti resep, aduk, lalu sajikan sebelum waktu habis',
    body: '<div id="mini-root"></div>',
    onAct
  });
  function draw(status = '') {
    const root = $('#mini-root');
    if (!root) return;
    const ready = step >= recipe.steps.length;
    root.innerHTML = `
      <div class="flex items-center justify-between text-[10px] text-[#C9BFE0] mb-2">
        <span>Waktu <b class="text-[#F4E2B4]">${Math.max(0, time)}s</b></span>
        <span>${over ? '' : (ready ? 'Siap disajikan' : 'Langkah ' + (step + 1) + '/' + recipe.steps.length)} · salah ${mistakes}</span>
      </div>
      <div class="h-1.5 w-full rounded-full bg-[#202941] overflow-hidden mb-3">
        <div class="h-full rounded-full transition-all" style="width:${(Math.max(0, time) / 30) * 100}%;background:linear-gradient(90deg,#D9B26E,#E4A6C4)"></div>
      </div>
      <div class="rounded-xl p-2.5 mb-3" style="background:rgba(109,78,158,.18);border:1px solid rgba(198,178,230,.25)">
        <div class="text-[9px] uppercase tracking-[.2em] text-[#C6B2E6] mb-1.5">Pesanan · ${recipe.name}</div>
        <div class="flex flex-wrap gap-1.5">
          ${recipe.steps.map((s, i) => `<span class="chip ${i < step ? 'active' : ''}">${i < step ? '✓ ' : ''}${s}</span>`).join('')}
        </div>
      </div>
      ${over ? resultHTML() : ready
        ? (stir < 5
          ? `<button class="w-full rounded-xl py-3 text-[12px] font-semibold" style="background:linear-gradient(160deg,#C6B2E6,#8F7BD6);color:#171325" data-act="stir">Aduk ramuan (${stir}/5)</button>`
          : `<button class="w-full rounded-xl py-3 text-[12px] font-semibold" style="background:linear-gradient(160deg,#F4E2B4,#D9B26E);color:#1D1626" data-act="serve">Sajikan pesanan</button>`)
        : `<div class="grid grid-cols-3 gap-1.5">
            ${ings.map((i) => `<button class="chip text-[10px] py-2 ${recipe.steps[step] === i ? '' : ''}" data-act="ing" data-v="${esc(i)}">${esc(i)}</button>`).join('')}
          </div>`}
      ${status ? `<div class="mt-2 text-[10px] ${status.startsWith('✓') ? 'text-[#9FD3C7]' : 'text-[#F0B6C8]'}">${status}</div>` : ''}
    `;
  }
  function resultHTML() {
    const ok = reward > 0;
    return `<div class="rounded-xl p-3 text-center" style="background:rgba(255,255,255,.05);border:1px solid rgba(217,178,110,.35)">
      <div class="text-[13px] text-[#F6E9CD] mb-1">${ok ? 'Shift selesai!' : 'Waktu habis'}</div>
      <div class="text-[11px] text-[#C9BFE0] mb-2">${ok ? `Kamu mendapat <b class="text-[#F4E2B4]">${reward} koin</b>` : 'Coba lagi untuk menyelesaikan pesanan.'}</div>
      <div class="flex gap-1.5 justify-center">
        <button class="chip active" data-act="again">Ulangi</button>
        <button class="chip" data-act="close">Selesai</button>
      </div>
    </div>`;
  }
  function end(success) {
    if (over) return;
    over = true;
    clearTimers();
    if (success) {
      reward = clamp(50 + (mistakes === 0 ? 25 : Math.max(0, 15 - mistakes * 4)) + Math.floor(Math.max(0, time) / 3), 50, 100);
      addCoins(reward);
      state.work.cafe += 1;
      save();
      unlockAchievement('barista');
      toast(`Shift café selesai · +${reward} koin`);
      refreshHUD();
    }
    draw();
  }
  function onAct(act, d) {
    if (over) {
      if (act === 'again') cafeShift();
      if (act === 'close') closePanel();
      return;
    }
    if (act === 'ing') {
      if (d.v === recipe.steps[step]) {
        step += 1;
        draw('✓ Bahan tepat');
        if (step >= recipe.steps.length) draw('✓ Resep lengkap. Aduk sekarang.');
      } else {
        mistakes += 1;
        time = Math.max(0, time - 2);
        draw('Bahan kurang tepat (-2 detik)');
        if (time <= 0) end(false);
      }
    }
    if (act === 'stir') {
      stir += 1;
      draw(stir >= 5 ? '✓ Ramuan siap. Sajikan!' : '');
    }
    if (act === 'serve') end(true);
  }
  const timer = setInterval(() => {
    if (over) return;
    time -= 1;
    if (time <= 0) { time = 0; end(false); }
    else draw();
  }, 1000);
  timers.push(timer);
  draw();
}

/* =========================== fashion =========================== */
function fashionShift() {
  const queue = shuffle([...FASHION_ITEMS, ...FASHION_ITEMS]).slice(0, 16);
  let idx = 0, score = 0, mistakes = 0, time = 30, over = false, reward = 0;
  openPanel({
    title: 'Shift Fashion Store', subtitle: 'Letakkan pakaian ke rak yang tepat sebelum waktu habis',
    body: '<div id="mini-root"></div>', onAct
  });
  function itemHTML() {
    if (idx >= queue.length) return '';
    const it = queue[idx];
    return `<div class="rounded-2xl p-4 text-center mb-3" style="background:rgba(255,255,255,.05);border:1px solid rgba(198,178,230,.25)">
      <div class="mx-auto h-14 w-14 rounded-xl mb-2" style="background:${it.color};border:1px solid rgba(255,255,255,.3)"></div>
      <div class="text-[13px] text-[#F2E8D6]">${it.name}</div>
      <div class="text-[9.5px] text-[#A99BC9]">Pilih rak yang tepat</div>
    </div>`;
  }
  function draw(status = '') {
    const root = $('#mini-root');
    if (!root) return;
    root.innerHTML = `
      <div class="flex items-center justify-between text-[10px] text-[#C9BFE0] mb-2">
        <span>Waktu <b class="text-[#F4E2B4]">${Math.max(0, time)}s</b></span>
        <span>Benar ${score} · salah ${mistakes}</span>
      </div>
      <div class="h-1.5 w-full rounded-full bg-[#202941] overflow-hidden mb-3">
        <div class="h-full rounded-full transition-all" style="width:${(Math.max(0, time) / 30) * 100}%;background:linear-gradient(90deg,#C6B2E6,#E4A6C4)"></div>
      </div>
      ${over ? `<div class="rounded-xl p-3 text-center" style="background:rgba(255,255,255,.05);border:1px solid rgba(217,178,110,.35)">
        <div class="text-[13px] text-[#F6E9CD] mb-1">${reward > 0 ? 'Shift selesai!' : 'Waktu habis'}</div>
        <div class="text-[11px] text-[#C9BFE0] mb-2">${reward > 0 ? `Kamu mendapat <b class="text-[#F4E2B4]">${reward} koin</b>` : 'Coba lagi untuk menyelesaikan shift.'}</div>
        <div class="flex gap-1.5 justify-center"><button class="chip active" data-act="again">Ulangi</button><button class="chip" data-act="close">Selesai</button></div>
      </div>` : `${itemHTML()}
      <div class="grid grid-cols-3 gap-1.5">
        ${FASHION_RACKS.map((r) => `<button class="rounded-xl py-4 text-[11px]" style="background:rgba(217,178,110,.14);border:1px solid rgba(217,178,110,.35);color:#F6E9CD" data-act="rack" data-v="${r}">${r}</button>`).join('')}
      </div>`}
      ${status ? `<div class="mt-2 text-[10px] ${status.startsWith('✓') ? 'text-[#9FD3C7]' : 'text-[#F0B6C8]'}">${status}</div>` : ''}
    `;
  }
  function end() {
    if (over) return;
    over = true;
    clearTimers();
    reward = idx >= queue.length ? clamp(40 + score * 4 - mistakes * 2, 40, 100) : 0;
    if (reward > 0) {
      addCoins(reward);
      state.work.fashion += 1;
      save();
      unlockAchievement('stylist');
      toast(`Shift fashion selesai · +${reward} koin`);
      refreshHUD();
    }
    draw();
  }
  function onAct(act, d) {
    if (over) {
      if (act === 'again') fashionShift();
      if (act === 'close') closePanel();
      return;
    }
    if (act === 'rack') {
      if (queue[idx] && d.v === queue[idx].rack) { score += 1; idx += 1; }
      else { mistakes += 1; idx += 1; }
      if (idx >= queue.length) { end(); return; }
      draw(d.v === (queue[idx - 1] ? queue[idx - 1].rack : '') ? '' : '');
      draw('');
    }
  }
  const timer = setInterval(() => {
    if (over) return;
    time -= 1;
    if (time <= 0) { time = 0; end(); } else draw();
  }, 1000);
  timers.push(timer);
  draw();
}

/* =========================== mall & studio =========================== */
function mallPanel(tab = 'outfits') {
  const isHuman = state.character.type !== 'hybrid';
  const tabs = [['outfits', 'Fashion'], ['accessories', 'Aksesori'], ['decor', 'Dekorasi'], ['studio', 'Character Studio']];
  const list = tab === 'outfits' ? SHOP.outfits : tab === 'accessories' ? SHOP.accessories : tab === 'decor' ? SHOP.decor : [];
  const body = `
    <div class="flex flex-wrap gap-1.5 mb-3">
      ${tabs.map(([v, l]) => `<button class="chip ${tab === v ? 'active' : ''}" data-act="tab" data-v="${v}">${l}</button>`).join('')}
    </div>
    <div class="flex items-center justify-between mb-3 text-[10px] text-[#C9BFE0]">
      <span class="flex items-center gap-1.5"><i class="coin"></i>${state.coins} koin</span>
      <span>NPC Penjaga Toko: Nara</span>
    </div>
    ${tab === 'studio' ? `
      <div class="rounded-2xl p-3" style="background:linear-gradient(135deg, rgba(109,78,158,.3), rgba(20,27,48,.8));border:1px solid rgba(198,178,230,.3)">
        <div class="font-display text-[16px] text-[#F2E4C6]">Character Studio</div>
        <div class="text-[10px] text-[#C9BFE0] leading-relaxed mt-1">Ubah wajah, rambut, pakaian, aksesori, warna, atau ganti tipe karakter. Nama, koin, inventaris, dan progres tetap sama.</div>
        <button class="mt-2.5 rounded-xl px-3 py-2 text-[11px] font-semibold" style="background:linear-gradient(160deg,#F6E7C4,#D9B26E);color:#1C1624" data-act="studio">Buka Character Studio</button>
      </div>` : ''}
    ${tab === 'outfits' && !isHuman ? `<div class="text-[10px] text-[#E4D9F0] rounded-xl p-2.5 mb-2" style="background:rgba(109,78,158,.2)">Kamu memakai karakter Hybrid Astral. Setelan outfit berlaku untuk Human, tetapi aksesori dan dekorasi berlaku untuk semua.</div>` : ''}
    ${tab === 'outfits' ? `<button class="w-full rounded-xl py-2.5 mb-2 text-[11px] font-semibold tracking-wide" style="background:linear-gradient(160deg,#D9B26E,#B08A4C);color:#1B1520" data-act="work">Bekerja Shift (30 Detik) · Fashion Store</button>` : ''}
    <div class="grid gap-2 grid-cols-1 sm:grid-cols-2">
      ${list.map((it) => {
        const owned = owns(it.id);
        const equipped = tab === 'outfits'
          ? state.character.human.outfit === it.id
          : tab === 'accessories' ? (state.character.human.accessories || []).includes(it.id) : false;
        return `<div class="rounded-xl p-2.5" style="background:rgba(255,255,255,.04);border:1px solid rgba(198,178,230,.16)">
          <div class="flex items-start gap-2">
            <div class="h-9 w-9 rounded-lg grid place-items-center text-[15px]" style="background:rgba(217,178,110,.12)">${it.symbol || '✧'}</div>
            <div class="flex-1 min-w-0">
              <div class="text-[11.5px] text-[#F2E8D6]">${it.name}</div>
              <div class="text-[9px] text-[#A99BC9] leading-snug">${it.desc}</div>
              <div class="mt-1.5 flex items-center justify-between gap-1">
                <span class="text-[10px] text-[#F3DDA9]">${it.price} koin</span>
                ${owned && it.cat !== 'decor'
                  ? `<button class="chip ${equipped ? 'active' : ''} text-[10px]" data-act="${tab === 'outfits' ? 'equip' : 'accessory'}" data-id="${it.id}">${equipped ? '✓ Dipakai' : 'Pakai'}</button>`
                  : `<button class="chip ${owned ? 'text-[10px]' : 'active text-[10px]'}" data-act="buy" data-id="${it.id}">${owned ? 'Milikmu' : 'Beli'}</button>`}
              </div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
    ${tab === 'decor' ? '<div class="mt-3 text-[9.5px] text-[#8E86AE]">Dekorasi tersimpan di inventaris dan menjadi koleksi studio pribadimu.</div>' : ''}
  `;
  openPanel({
    title: 'Mini Mall & Fashion Store', subtitle: 'Pakaian, aksesori, dekorasi, dan studio karakter',
    body, menu: 'mall',
    onAct: (act, d) => {
      if (act === 'tab') { mallPanel(d.v); return; }
      if (act === 'studio') { closePanel(); openCreator('studio'); return; }
      if (act === 'work') { fashionShift(); return; }
      if (act === 'buy') {
        const item = shopEntry(d.id);
        if (!item) return;
        if (owns(item.id) && item.cat !== 'decor') { toast('Item sudah dimiliki'); return; }
        if (!spend(item.price)) { toast('Koin tidak cukup', 'bad'); return; }
        addItem(item.id);
        toast(`Membeli ${item.name} · -${item.price} koin`);
        refreshHUD(); mallPanel(tab);
      }
      if (act === 'equip') { equipOutfit(d.id); mallPanel(tab); }
      if (act === 'accessory') { toggleAccessory(d.id); mallPanel(tab); }
    }
  });
}

/* =========================== starwish =========================== */
function wishPanel() {
  const wishes = state.wishes;
  openPanel({
    title: 'StarWish Corner', subtitle: 'Tulis harapan, impian, atau target belajarmu',
    body: `
      <div class="rounded-2xl p-3 mb-3" style="background:linear-gradient(160deg, rgba(217,178,110,.12), rgba(20,27,48,.7));border:1px solid rgba(217,178,110,.3)">
        <textarea id="wish-text" maxlength="160" rows="3" placeholder="Aku ingin belajar tentang…"
          class="w-full bg-transparent outline-none resize-none text-[12px] text-[#F7F0E2] placeholder:text-[#8C82A8]"></textarea>
        <div class="flex items-center justify-between mt-1">
          <span class="text-[9px] text-[#9E93BC]">Kertas digital · maksimal 160 huruf</span>
          <button class="rounded-lg px-3 py-1.5 text-[10.5px] font-semibold" style="background:linear-gradient(160deg,#F6E7C4,#D9B26E);color:#1B1520" data-act="fly">Terbangkan ✈</button>
        </div>
      </div>
      <div class="text-[9px] uppercase tracking-[.2em] text-[#C6B2E6] mb-1.5">Bintang harapan · ${wishes.length}</div>
      ${wishes.length ? `<div class="space-y-1.5">${wishes.slice().reverse().map((w) => `
        <div class="rounded-xl p-2.5" style="background:${w.done ? 'rgba(217,178,110,.14)' : 'rgba(255,255,255,.04)'};border:1px solid ${w.done ? 'rgba(217,178,110,.45)' : 'rgba(198,178,230,.18)'}">
          <div class="flex items-start justify-between gap-2">
            <div class="text-[11px] text-[#F3EAD9] leading-snug">${w.done ? '✦ ' : '✧ '}${esc(w.text)}</div>
            <button class="chip ${w.done ? 'active' : ''} shrink-0 text-[9px]" data-act="done" data-id="${w.id}" ${w.done ? 'disabled' : ''}>${w.done ? '✓ Tercapai' : 'Tandai Tercapai'}</button>
          </div>
          <div class="text-[8.5px] text-[#8E86AE] mt-1">${new Date(w.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
        </div>`).join('')}</div>`
        : '<div class="text-[10.5px] text-[#A99BC9] rounded-xl p-3" style="border:1px dashed rgba(198,178,230,.25)">Belum ada harapan. Klik bintang di jendela galaksi untuk membaca kembali pesanmu.</div>'}
      <div class="mt-3 text-[9.5px] text-[#8E86AE]">Klik bintang di langit perpustakaan untuk membaca pesan.</div>
    `,
    menu: 'wishes',
    onAct: (act, d) => {
      if (act === 'fly') {
        const ta = $('#wish-text');
        const text = (ta?.value || '').trim();
        if (text.length < 3) { toast('Tulis harapan minimal 3 huruf', 'bad'); return; }
        const wish = { id: Date.now(), text: text.slice(0, 160), done: false, created: new Date().toISOString() };
        state.wishes.push(wish);
        state.stats.wishes = (state.stats.wishes || 0) + 1;
        save();
        unlockAchievement('first_wish');
        closePanel();
        api.launchWish(wish);
        toast('Pesawat origami terbang menuju jendela galaksi ✧');
      }
      if (act === 'done') {
        const w = state.wishes.find((x) => String(x.id) === String(d.id));
        if (!w || w.done) return;
        w.done = true;
        save();
        unlockAchievement('wish_done');
        api.refreshWishes();
        toast('Bintangmu berubah menjadi emas ✦');
        wishPanel();
      }
    }
  });
}

export function openWishStar(wish) {
  if (!wish) return;
  openPanel({
    title: wish.done ? 'Bintang Tercapai' : 'Bintang Harapan',
    subtitle: new Date(wish.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    body: `
      <div class="rounded-2xl p-4 mb-3 text-center" style="background:linear-gradient(160deg, rgba(109,78,158,.35), rgba(20,27,48,.8));border:1px solid ${wish.done ? 'rgba(217,178,110,.55)' : 'rgba(198,178,230,.35)'}">
        <div class="text-[26px] ${wish.done ? 'text-[#F6D88F]' : 'text-[#E6D9FF]'}">${wish.done ? '✦' : '✧'}</div>
        <div class="text-[13px] text-[#F7F0E2] mt-1 leading-relaxed">“${esc(wish.text)}”</div>
      </div>
      ${wish.done ? '<div class="text-[10px] text-[#F3DDA9] text-center">Bintang ini sudah tercapai dan bersinar emas.</div>'
        : '<button class="w-full rounded-xl py-2.5 text-[11px] font-semibold" style="background:linear-gradient(160deg,#F6E7C4,#D9B26E);color:#1B1520" data-act="done">Tandai Tercapai</button>'}
    `,
    onAct: (act) => {
      if (act === 'done') {
        wish.done = true;
        save();
        unlockAchievement('wish_done');
        api.refreshWishes();
        toast('Bintang harapan berubah emas ✦');
        openWishStar(wish);
      }
    }
  });
}

/* =========================== astro / telescope =========================== */
function astroPanel(target = null) {
  const t = PLANETS.find((p) => p.id === target);
  openPanel({
    title: 'AstroWalk', subtitle: 'Teleskop, fakta astronomi, dan simulator Moonwalk',
    side: true, bare: true, width: '26rem',
    onClose: () => api.telescope(null),
    body: `
      <div class="grid grid-cols-2 gap-1.5 mb-3">
        ${PLANETS.map((p) => `<button class="chip ${target === p.id ? 'active' : ''} text-[10px]" data-act="scope" data-id="${p.id}" style="display:flex;align-items:center;gap:.4rem">
          <span style="width:10px;height:10px;border-radius:999px;background:${p.color};display:inline-block"></span>${p.name}</button>`).join('')}
      </div>
      ${t ? `<div class="rounded-xl p-3 mb-3" style="background:rgba(20,30,55,.85);border:1px solid rgba(198,178,230,.35)">
        <div class="flex items-center justify-between mb-1">
          <div class="font-display text-[16px] text-[#F2E4C6]">${t.name}</div>
          <div class="h-8 w-8 rounded-full" style="background:radial-gradient(circle at 35% 30%, #fff8, ${t.color} 55%, #0005);box-shadow:0 0 18px ${t.color}88"></div>
        </div>
        <ul class="space-y-1">${t.facts.map((f) => `<li class="text-[10px] text-[#D8CDE8] leading-snug">· ${f}</li>`).join('')}</ul>
        <div class="text-[9px] text-[#8E86AE] mt-2">Kamera teleskop diarahkan ke ${t.name}. Seret layar untuk melihat sekeliling.</div>
      </div>` : `<div class="rounded-xl p-3 mb-3 text-[10.5px] text-[#C9BFE0]" style="background:rgba(20,30,55,.8);border:1px solid rgba(198,178,230,.25)">
        Pilih planet atau nebula untuk memperbesar pandangannya. Kamera akan berpindah ke teleskop.
      </div>`}
      <div class="rounded-xl p-3 mb-2" style="background:rgba(255,255,255,.04);border:1px solid rgba(198,178,230,.18)">
        <div class="text-[11.5px] text-[#F2E8D6] mb-1">Moonwalk Simulator</div>
        <div class="text-[9.5px] text-[#A99BC9] leading-snug">Gravitasi rendah, lompatan melayang, bendera ASTRAVIA, dan batu meteor untuk kartu pengetahuan.</div>
        <div class="flex items-center gap-1.5 mt-2">
          <button class="chip active text-[10px]" data-act="moon">Pergi ke Bulan</button>
          <span class="text-[9px] text-[#A99BC9]">${state.astro.meteors.length}/6 meteor · ${state.astro.flag ? 'bendera terpasang' : 'bendera belum terpasang'}</span>
        </div>
      </div>
      <button class="w-full rounded-xl py-2 text-[10.5px]" style="background:rgba(217,178,110,.16);border:1px solid rgba(217,178,110,.4);color:#F6E9CD" data-act="reset">Keluar dari mode teleskop</button>
    `,
    onAct: (act, d) => {
      if (act === 'scope') { api.telescope(d.id); astroPanel(d.id); }
      if (act === 'reset') { api.telescope(null); astroPanel(null); }
      if (act === 'moon') { closePanel(); api.travel('moon'); }
    }
  });
}

/* =========================== learning & quiz =========================== */
function learningPanel() {
  openPanel({
    title: 'Digital Learning Corner', subtitle: 'Modul singkat dan kuis berhadiah koin',
    body: `
      <div class="flex items-center justify-between text-[10px] text-[#C9BFE0] mb-3">
        <span>Jawaban benar: ${state.quiz.correct}</span>
        <span class="flex items-center gap-1.5"><i class="coin"></i>${state.coins}</span>
      </div>
      <div class="grid gap-2 grid-cols-1 sm:grid-cols-2">
        ${QUIZ.map((q) => `<button class="text-left rounded-xl p-3" style="background:rgba(255,255,255,.04);border:1px solid rgba(198,178,230,.18)" data-act="cat" data-id="${q.id}">
          <div class="flex items-center gap-2">
            <div class="h-8 w-8 rounded-lg grid place-items-center" style="background:${q.color}22;border:1px solid ${q.color}55;color:${q.color}">${q.symbol}</div>
            <div class="text-[11.5px] text-[#F2E8D6]">${q.name}</div>
          </div>
          <div class="text-[9px] text-[#A99BC9] mt-1.5 leading-snug">${q.modules}</div>
        </button>`).join('')}
      </div>
      <div class="mt-3 text-[9.5px] text-[#8E86AE]">Setiap jawaban benar memberi 20 koin. Selesaikan 10 jawaban benar untuk membuka pencapaian Quiz Master.</div>
    `,
    onAct: (act, d) => { if (act === 'cat') quizStart(d.id); }
  });
}

function quizStart(catId) {
  const cat = QUIZ.find((q) => q.id === catId);
  if (!cat) return;
  const questions = shuffle(cat.questions).slice(0, 3);
  let qi = 0, correct = 0, chosen = -1;
  function draw() {
    const q = questions[qi];
    if (!q) {
      openPanel({
        title: 'Kuis selesai', subtitle: cat.name,
        body: `<div class="text-center py-4">
          <div class="text-[28px] text-[#F6D88F]">✧</div>
          <div class="text-[13px] text-[#F2E8D6] mt-1">${correct} dari ${questions.length} benar</div>
          <div class="text-[10.5px] text-[#A99BC9] mt-1">Hadiah koin sudah ditambahkan.</div>
          <div class="flex gap-1.5 justify-center mt-3">
            <button class="chip active" data-act="again">Kuis lagi</button>
            <button class="chip" data-act="close">Selesai</button>
          </div></div>`,
        onAct: (act, d) => {
          if (act === 'again') quizStart(catId);
          if (act === 'close') closePanel();
        }
      });
      return;
    }
    openPanel({
      title: cat.name, subtitle: `Pertanyaan ${qi + 1} dari ${questions.length}`,
      body: `
        <div class="text-[12.5px] text-[#F4EBDC] leading-relaxed mb-3">${q.q}</div>
        <div class="grid gap-1.5">
          ${q.o.map((o, i) => {
            const stateCls = chosen >= 0 ? (i === q.a ? 'active' : (i === chosen ? 'locked' : '')) : '';
            return `<button class="chip text-left ${stateCls} py-2.5" data-act="ans" data-i="${i}" ${chosen >= 0 ? 'disabled' : ''}>${String.fromCharCode(65 + i)}. ${o}</button>`;
          }).join('')}
        </div>
        ${chosen >= 0 ? `<div class="mt-3 rounded-xl p-2.5" style="background:rgba(255,255,255,.05);border:1px solid rgba(198,178,230,.25)">
          <div class="text-[11px] ${chosen === q.a ? 'text-[#9FD3C7]' : 'text-[#F0B6C8]'} mb-1">${chosen === q.a ? '✓ Benar! +20 koin' : 'Belum tepat'}</div>
          <div class="text-[10px] text-[#C9BFE0] leading-snug">${q.fact}</div>
          <button class="chip active mt-2" data-act="next">${qi + 1 < questions.length ? 'Pertanyaan berikutnya' : 'Lihat hasil'}</button>
        </div>` : ''}
      `,
      onAct: (act, d) => {
        if (act === 'ans' && chosen < 0) {
          chosen = Number(d.i);
          if (chosen === q.a) {
            correct += 1;
            state.quiz.correct = (state.quiz.correct || 0) + 1;
            addCoins(20);
            save();
            refreshHUD();
            if (state.quiz.correct >= 10) unlockAchievement('quiz_master');
            toast('+20 koin');
          }
          draw();
        }
        if (act === 'next') { qi += 1; chosen = -1; draw(); }
      }
    });
  }
  draw();
}

/* =========================== stories =========================== */
function storyListPanel() {
  openPanel({
    title: 'Interactive Story Portal', subtitle: 'Tiga buku yang dapat dimasuki',
    body: `<div class="space-y-2">
      ${STORIES.map((s) => `<div class="rounded-2xl p-3 flex items-center gap-3" style="background:linear-gradient(135deg, ${s.cover}cc, rgba(20,27,48,.9));border:1px solid ${s.accent}55">
        <div class="h-12 w-9 rounded-md shrink-0" style="background:${s.accent};box-shadow:0 0 18px ${s.accent}55"></div>
        <div class="min-w-0 flex-1">
          <div class="text-[12px] text-[#F7F0E2]">${s.title}</div>
          <div class="text-[9.5px] text-[#C9BFE0] leading-snug">${s.subtitle}</div>
        </div>
        <button class="chip active text-[10px] shrink-0" data-act="enter" data-id="${s.id}">Masuk</button>
      </div>`).join('')}
    </div>
    <div class="mt-3 text-[9.5px] text-[#8E86AE]">Klik karakter dan objek di dunia cerita untuk mendengar narasi. Pilihan alur memengaruhi petualangan.</div>`,
    onAct: (act, d) => {
      if (act === 'enter') { closePanel(); api.enterStory(d.id); }
    }
  });
}

export function openStoryScene(storyId) {
  const story = STORIES.find((s) => s.id === storyId);
  if (!story) return;
  storyCtx = { story, nodeKey: story.entry, narration: null };
  renderStory();
}

function renderStory() {
  if (!storyCtx) return;
  const { story, nodeKey, narration } = storyCtx;
  const node = story.nodes[nodeKey];
  if (!node) return;
  const body = `
    <div class="flex items-center gap-2 mb-2">
      <div class="h-3 w-3 rounded-full" style="background:${story.accent};box-shadow:0 0 12px ${story.accent}"></div>
      <div class="text-[9px] uppercase tracking-[.2em] text-[#A99BC9]">${story.title}</div>
    </div>
    <div class="font-display text-[19px] text-[#F4E7CB] mb-1.5">${node.title}</div>
    <div class="text-[11.5px] text-[#E3D9ED] leading-relaxed">${node.text}</div>
    ${node.hotspots?.length ? `<div class="text-[9px] uppercase tracking-[.2em] text-[#C6B2E6] mt-3 mb-1.5">Objek interaktif</div>
      <div class="flex flex-wrap gap-1.5">
        ${node.hotspots.map((h) => `<button class="chip text-[10px]" data-act="hotspot" data-id="${h.id}">${esc(h.label)}</button>`).join('')}
      </div>` : ''}
    ${narration ? `<div class="mt-2 rounded-xl p-2.5 fade-in" style="background:rgba(255,255,255,.05);border:1px solid ${story.accent}55">
      <div class="text-[10px] text-[#F3DDA9] mb-0.5">${esc(narration.label || 'Narasi')}</div>
      <div class="text-[10.5px] text-[#D8CDE8] leading-relaxed">${esc(narration.text)}</div>
    </div>` : ''}
    <div class="mt-3 space-y-1.5">
      ${(node.choices || []).map((c, i) => `<button class="w-full text-left rounded-xl px-3 py-2 text-[11px] text-[#F2E8D6]" style="background:rgba(255,255,255,.045);border:1px solid rgba(198,178,230,.2)" data-act="choice" data-i="${i}">
        <span class="text-[#C6B2E6]">▸</span> ${esc(c.text)}</button>`).join('')}
    </div>
    ${node.done ? '<button class="w-full mt-2 rounded-xl py-2 text-[11px]" style="background:linear-gradient(160deg,#F6E7C4,#D9B26E);color:#1B1520" data-act="back">Kembali ke Perpustakaan</button>' : ''}
  `;
  openPanel({
    title: 'Interactive Story', subtitle: story.title,
    side: true, bare: true, width: '28rem', body,
    onAct: (act, d) => {
      if (act === 'hotspot') {
        const h = node.hotspots.find((x) => x.id === d.id);
        if (h) { storyCtx.narration = h; renderStory(); api.narrate(h); }
      }
      if (act === 'choice') {
        const c = node.choices[Number(d.i)];
        if (!c) return;
        if (c.next === 'end' || story.nodes[c.next]?.done) {
          unlockAchievement('reader');
        }
        storyCtx.nodeKey = c.next;
        storyCtx.narration = null;
        api.setStoryNode(c.next);
        renderStory();
      }
      if (act === 'back') { closePanel(); api.exitStory(); }
    }
  });
}

export function showHotspot(hotspot) {
  if (!storyCtx) return;
  storyCtx.narration = hotspot;
  renderStory();
}

/* =========================== init =========================== */
export function initUI(gameApi) {
  api = gameApi;
  wire();
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (panelRoot && !panelRoot.classList.contains('hidden')) closePanel();
      else if (cState.open && cState.mode === 'studio') closeCreator();
    }
  });
  creatorConfirm.addEventListener('click', confirmCreator);
}

export const ui = {
  toast, refreshHUD, setPrompt, setZone, closePanel,
  openCreator, openStoryScene, showHotspot, openWishStar, storyListPanel,
  openMenu,
  get creatorOpen() { return cState.open; }
};
