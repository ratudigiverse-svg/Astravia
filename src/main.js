/* ASTRAVIA main engine: scenes, player, camera, interactions, NPCs, multiplayer. */
import { THREE, OrbitControls, labelSprite, disposeObject, glowTexture, starTexture } from './core.js';
import { state, save, addCoins, unlockAchievement, defaultCharacter } from './state.js';
import { createAvatar, SPECIES_PRESET } from './avatar.js';
import { createCity, createLibrary, createMoon, createStory } from './world.js';
import { initUI, ui } from './ui.js';
import { initNet } from './net.js';
import { STORIES, PLANETS } from './content.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- renderer ---------------- */
const stage = document.getElementById('stage');
const fadeEl = document.getElementById('fade');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.style.touchAction = 'none';
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
stage.appendChild(renderer.domElement);
const vrButton = VRButton.createButton(renderer);
vrButton.style.zIndex = '60';
document.body.appendChild(vrButton);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.08, 700);
camera.position.set(0, 2.6, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.085;
controls.enablePan = false;
controls.minDistance = 2.6;
controls.maxDistance = 14;
controls.minPolarAngle = 0.5;
controls.maxPolarAngle = Math.PI / 2.12;
controls.target.set(0, 1.1, 25);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------------- player ---------------- */
let player = createAvatar(state.character);
let playerObj = player.root;
let activeScene = null;
let worldId = 'city';
let world = null;
const playerVel = new THREE.Vector3();
let playerYaw = Math.PI;
let grounded = true;
let busy = false;
let telescopeMode = null;

playerObj.position.set(0, 0, 25);
stage.appendChild(renderer.domElement);

const nameSprite = labelSprite(state.name || 'Penjelajah', { color: '#FFF6E2', fontSize: 30, bg: 'rgba(12,18,34,.72)', border: 'rgba(217,178,110,.5)' });
nameSprite.scale.multiplyScalar(0.85);
nameSprite.position.set(0, 2.18, 0);
playerObj.add(nameSprite);
let bubble = null;
let bubbleTimer = 0;

function setPlayerName() {
  nameSprite.material.map?.dispose();
  const fresh = labelSprite(state.name || 'Penjelajah', { color: '#FFF6E2', fontSize: 30, bg: 'rgba(12,18,34,.72)', border: 'rgba(217,178,110,.5)' });
  fresh.scale.multiplyScalar(0.85);
  fresh.position.copy(nameSprite.position);
  nameSprite.material.map = fresh.material.map;
  nameSprite.scale.copy(fresh.scale);
  nameSprite.material.needsUpdate = true;
}

function showBubble(text) {
  if (bubble) { bubble.parent?.remove(bubble); disposeObject(bubble); bubble = null; }
  bubble = labelSprite(text, { color: '#2A2140', fontSize: 34, bg: 'rgba(249,241,226,.94)', border: 'rgba(217,178,110,.9)' });
  bubble.position.set(0, 2.5, 0);
  bubble.scale.multiplyScalar(0.95);
  playerObj.add(bubble);
  bubbleTimer = 2.6;
}

const EMOTE_TEXT = { greet: 'Halo!', cheer: 'Semangat!', star: '★ Bintang', smile: '☺ Senyum' };
const EMOTE_ANIM = { greet: 'wave', cheer: 'dance', star: 'interact', smile: 'wave' };

function emote(key) {
  showBubble(EMOTE_TEXT[key] || '✧');
  player.setAnim(EMOTE_ANIM[key] || 'wave', 2.4);
  net.emote(key);
}

function applyLook() {
  const cfg = state.character;
  const fresh = createAvatar(cfg);
  fresh.root.position.copy(playerObj.position);
  fresh.root.rotation.copy(playerObj.rotation);
  fresh.root.add(nameSprite);
  nameSprite.position.set(0, 2.18, 0);
  if (bubble) fresh.root.add(bubble);
  activeScene.remove(playerObj);
  disposeObject(playerObj);
  activeScene.add(fresh.root);
  player = fresh;
  playerObj = fresh.root;
}

/* ---------------- worlds ---------------- */
const cache = { city: null, library: null, moon: null, stories: {} };
let activeStory = null;

function getCity() {
  if (!cache.city) cache.city = createCity();
  return cache.city;
}
function getLibrary() {
  if (!cache.library) {
    cache.library = createLibrary();
    if (cache.library.setWishes) cache.library.setWishes(state.wishes);
  }
  return cache.library;
}
function getMoon() {
  if (!cache.moon) cache.moon = createMoon();
  return cache.moon;
}
function getStoryWorld(story) {
  if (!cache.stories[story.id]) cache.stories[story.id] = createStory(story);
  return cache.stories[story.id];
}

let bots = [];
function clearBots() {
  bots.forEach((b) => {
    disposeObject(b.avatar.root);
    if (b.label) disposeObject(b.label);
  });
  bots = [];
}

function botConfig(seed) {
  const cfg = defaultCharacter();
  const species = ['lunara', 'nebulyn', 'stellaris', 'aquaris'];
  cfg.type = seed % 3 === 0 ? 'hybrid' : 'human';
  cfg.human.hair = ['short', 'bob', 'long', 'twin', 'ponytail', 'curly'][seed % 6];
  cfg.human.hairColor = ['#2B2233', '#4B3327', '#C6B2E6', '#6B5539'][seed % 4];
  cfg.human.skin = ['#F7DCC3', '#EFC9A4', '#DDAE82', '#C08E61', '#96613C'][seed % 5];
  cfg.human.outfit = ['casual', 'futuristic', 'explorer', 'elegant', 'astronaut', 'fantasy'][seed % 6];
  cfg.human.accessories = seed % 2 ? ['glasses'] : ['headphone'];
  cfg.hybrid.species = species[seed % 4];
  Object.assign(cfg.hybrid, SPECIES_PRESET[cfg.hybrid.species]);
  return cfg;
}

const BOT_NAMES = ['Liora', 'Kai', 'Nova', 'Sera', 'Orin', 'Tari', 'Mira', 'Nara'];

function spawnBots() {
  clearBots();
  const paths = world?.npcPaths || [];
  paths.forEach((path, i) => {
    if (!path.length) return;
    const avatar = createAvatar(botConfig(i + 1));
    const label = labelSprite(BOT_NAMES[i % BOT_NAMES.length], { color: '#EADFF7', fontSize: 26, bg: 'rgba(12,18,34,.6)', border: 'rgba(198,178,230,.35)' });
    label.position.set(0, 2.15, 0);
    label.scale.multiplyScalar(0.55);
    avatar.root.add(label);
    avatar.root.position.set(path[0].x, 0, path[0].z);
    activeScene.add(avatar.root);
    avatar.setAnim('walk');
    bots.push({ avatar, label, path, wp: 1 % path.length, speed: 1.05 + (i % 3) * 0.22, seed: i });
  });
}

function switchTo(targetWorld, spawn, yaw = Math.PI) {
  if (activeScene) activeScene.remove(playerObj);
  clearBots();
  clearPeerAvatars();
  world = targetWorld;
  worldId = targetWorld.id;
  activeScene = targetWorld.scene;
  activeScene.add(playerObj);
  playerObj.position.set(spawn.x, 0, spawn.z);
  playerYaw = yaw;
  playerObj.rotation.y = playerYaw;
  playerVel.set(0, 0, 0);
  grounded = true;
  telescopeMode = null;
  controls.enabled = true;
  controls.minDistance = 2.4;
  controls.maxDistance = 12;
  camera.fov = 52;
  camera.updateProjectionMatrix();
  const camDist = targetWorld.camDistance || 6.1;
  camera.position.set(spawn.x - Math.sin(playerYaw) * camDist, 3.1, spawn.z - Math.cos(playerYaw) * camDist);
  controls.target.set(spawn.x, 1.2, spawn.z);
  controls.update();
  if (world.refresh) world.refresh(state);
  if (world.setWishes) world.setWishes(state.wishes);
  spawnBots();
  ui.setZone(worldId === 'library' ? 'library' : worldId);
  if (worldId === 'city') ui.setZone('city');
}

function markVisited(zone) {
  if (!state.visited.includes(zone)) {
    state.visited.push(zone);
    save();
  }
  const need = ['city', 'library', 'moon', 'cafe', 'mall'];
  if (need.every((n) => state.visited.includes(n))) unlockAchievement('explorer');
}

function travel(dest) {
  if (busy) return;
  if (ui.creatorOpen) return;
  if (renderer.xr.isPresenting) {
    const session = renderer.xr.getSession();
    if (session) {
      session.addEventListener('end', () => travel(dest), { once: true });
      session.end();
      return;
    }
  }
  ui.setPrompt(null);
  const go = () => {
    if (dest === 'moon') {
      switchTo(getMoon(), { x: 0, z: 6 }, Math.PI);
      return;
    }
    if (dest === 'city' || dest === 'cafe' || dest === 'mall' || dest === 'gazebo') {
      const city = getCity();
      switchTo(city, city.spawns[dest] || city.spawn, Math.PI);
      return;
    }
    const lib = getLibrary();
    const spawn = lib.spawns[dest === 'library' ? 'library' : dest] || lib.spawn;
    switchTo(lib, spawn, Math.PI);
  };
  withTransition(go, () => {
    markVisited(dest);
    ui.setZone(dest);
    if (dest === 'cafe') ui.openMenu('cafe');
    if (dest === 'mall') ui.openMenu('mall');
    if (dest === 'starwish') ui.openMenu('wishes');
    if (dest === 'astrowalk') ui.openMenu('astro');
    if (dest === 'portal') ui.openMenu('story');
    if (dest === 'gazebo') ui.openMenu('learning');
    if (dest === 'starwish') ui.toast('StarWish Corner · tulis harapanmu');
  });
}

async function withTransition(action, after) {
  if (busy) return;
  busy = true;
  stage.classList.add('zoomed');
  fadeEl.classList.add('on');
  await sleep(470);
  try { action(); } catch (err) {
    console.error(err);
    ui.toast('Terjadi kesalahan saat memuat area', 'bad');
  }
  camera.position.y = Math.max(camera.position.y, 2.2);
  await sleep(160);
  fadeEl.classList.remove('on');
  stage.classList.remove('zoomed');
  busy = false;
  if (after) after();
}

function enterStory(id) {
  const story = STORIES.find((s) => s.id === id);
  if (!story || busy) return;
  if (renderer.xr.isPresenting) {
    const session = renderer.xr.getSession();
    if (session) {
      session.addEventListener('end', () => enterStory(id), { once: true });
      session.end();
      return;
    }
  }
  activeStory = story;
  withTransition(() => {
    const sw = getStoryWorld(story);
    switchTo(sw, sw.spawn, Math.PI);
    sw.setNode(story.nodes[story.entry]);
  }, () => {
    markVisited('story');
    ui.openStoryScene(id);
  });
}

function setStoryNode(key) {
  if (!activeStory) return;
  const node = activeStory.nodes[key];
  if (!node) return;
  const sw = cache.stories[activeStory.id];
  if (sw) sw.setNode(node);
}

function exitStory() {
  activeStory = null;
  travel('library');
}

/* ---------------- telescope ---------------- */
const TELESCOPE_TARGETS = {
  moon: { pos: new THREE.Vector3(-6, 3.6, -46), fov: 30 },
  mars: { pos: new THREE.Vector3(12, 5.2, -49), fov: 32 },
  jupiter: { pos: new THREE.Vector3(8, 20, -70), fov: 34 },
  saturn: { pos: new THREE.Vector3(-13, 9, -54), fov: 32 },
  venus: { pos: new THREE.Vector3(12, 5.2, -49), fov: 38 },
  nebula: { pos: new THREE.Vector3(14, 22, -56), fov: 46 }
};
const telescopeHome = new THREE.Vector3(13.5, 2.4, 10.4);

function telescope(targetId) {
  if (worldId !== 'library') {
    if (targetId) ui.toast('Teleskop hanya tersedia di AstroWalk, perpustakaan.', 'bad');
    return;
  }
  if (!targetId) {
    if (!telescopeMode) return;
    telescopeMode = null;
    controls.enabled = true;
    camera.fov = 52;
    camera.updateProjectionMatrix();
    const p = playerObj.position;
    const camDist = world?.camDistance || 6.1;
    camera.position.set(p.x - Math.sin(playerYaw) * camDist, 3.1, p.z - Math.cos(playerYaw) * camDist);
    controls.target.set(p.x, 1.2, p.z);
    controls.update();
    return;
  }
  const t = TELESCOPE_TARGETS[targetId] || TELESCOPE_TARGETS.moon;
  telescopeMode = { id: targetId, ...t };
  controls.enabled = false;
  camera.position.copy(telescopeHome);
  camera.fov = t.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(t.pos);
  const planet = PLANETS.find((p) => p.id === targetId);
  if (planet && !state.astro.telescope.includes(targetId)) {
    state.astro.telescope.push(targetId);
    save();
    unlockAchievement('star_gazer');
  }
}

/* ---------------- wishes ---------------- */
let flyingPlanes = [];
function launchWish(wish) {
  if (worldId !== 'library') {
    if (world?.setWishes) world.setWishes(state.wishes);
    return;
  }
  const plane = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#FBF3E2', roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide, emissive: new THREE.Color('#FFF0C8'), emissiveIntensity: 0.5 });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.55, 0.06, -0.35, 0, 0.02, -0.6], 3));
  wingGeo.computeVertexNormals();
  const w1 = new THREE.Mesh(wingGeo, mat);
  const w2 = new THREE.Mesh(wingGeo, mat);
  w2.scale.set(-1, 1, 1);
  plane.add(w1); plane.add(w2);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFE7AE', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  spark.scale.setScalar(0.9);
  plane.add(spark);
  plane.position.set(-14.4, 1.55, 6);
  plane.scale.setScalar(1.3);
  activeScene.add(plane);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-14.4, 1.55, 6),
    new THREE.Vector3(-9, 3.6, 1),
    new THREE.Vector3(-2, 5.2, -8),
    new THREE.Vector3(1, 6.6, -18),
    new THREE.Vector3(2, 8.2, -30)
  ]);
  flyingPlanes.push({ obj: plane, t: 0, dur: 2.6, curve, wish });
}

function updatePlanes(dt) {
  flyingPlanes = flyingPlanes.filter((p) => {
    p.t += dt;
    const k = Math.min(1, p.t / p.dur);
    const pos = p.curve.getPointAt(k);
    const ahead = p.curve.getPointAt(Math.min(1, k + 0.02));
    p.obj.position.copy(pos);
    p.obj.lookAt(ahead);
    p.obj.rotateZ(Math.sin(k * 12) * 0.35);
    p.obj.scale.setScalar(1.3 - k * 0.9);
    if (k >= 1) {
      activeScene.remove(p.obj);
      disposeObject(p.obj);
      if (world?.refreshWish) world.refreshWish(p.wish);
      showBubble('✧');
      return false;
    }
    return true;
  });
}

function refreshWishes() {
  if (world?.setWishes) world.setWishes(state.wishes);
}

/* ---------------- interactions ---------------- */
function nearestInteractable() {
  if (!world || !world.interactables) return null;
  let best = null, bestD = Infinity;
  for (const it of world.interactables) {
    if (it.hidden) continue;
    const d = Math.hypot(playerObj.position.x - it.pos.x, playerObj.position.z - it.pos.z);
    if (d < (it.radius || 2.4) && d < bestD) { bestD = d; best = it; }
  }
  return best;
}

function interactWith(it) {
  if (!it) return;
  switch (it.id) {
    case 'library-door': travel('library'); break;
    case 'cafe-counter': ui.openMenu('cafe'); break;
    case 'mall-entry': ui.openMenu('mall'); break;
    case 'gazebo': ui.openMenu('learning'); break;
    case 'fountain': {
      unlockAchievement('explorer');
      ui.toast('Air Mancur Kosmik · ASTRAVIA berdiri di persimpangan kota');
      break;
    }
    case 'starwish': ui.openMenu('wishes'); break;
    case 'telescope': ui.openMenu('astro'); break;
    case 'moonpad': travel('moon'); break;
    case 'portal': ui.openMenu('story'); break;
    case 'books': ui.openMenu('story'); break;
    case 'learning': ui.openMenu('learning'); break;
    case 'exit': travel('city'); break;
    case 'exit-story': exitStory(); break;
    case 'flag': plantFlag(); break;
    case 'return': travel('library'); break;
    default: break;
  }
}

function plantFlag() {
  if (state.astro.flag) { ui.toast('Bendera ASTRAVIA sudah terpasang di sini'); return; }
  state.astro.flag = true;
  save();
  if (world?.plantFlag) world.plantFlag();
  unlockAchievement('flag_owner');
  ui.toast('Bendera ASTRAVIA terpasang di permukaan Bulan ✦');
}

const METEOR_FACTS = [
  'Meteorit adalah batuan luar angkasa yang berhasil mencapai permukaan.',
  'Sebagian besar meteorit berumur hampir sama dengan tata surya.',
  'Meteorit logam mengandung besi dan nikel.',
  'Kawah terbentuk saat meteorit menghantam permukaan dengan kecepatan tinggi.',
  'Batu Bulan membantu ilmuwan memahami asal tata surya.',
  'Debu kosmik menyelimuti permukaan Bulan selama miliaran tahun.'
];

function collectMeteor(i) {
  if (state.astro.meteors.includes(i)) { ui.toast('Meteor ini sudah dikumpulkan'); return; }
  state.astro.meteors.push(i);
  state.stats.meteors = (state.stats.meteors || 0) + 1;
  save();
  if (world?.collectMeteor) world.collectMeteor(i);
  const fact = METEOR_FACTS[i % METEOR_FACTS.length];
  ui.toast(`Batu meteor ${state.astro.meteors.length}/6 · ${fact}`);
  if (state.astro.meteors.length >= 3) unlockAchievement('meteor_hunter');
}

function exitAppPanel() { ui.closePanel(); }

/* ---------------- click / raycast ---------------- */
const raycaster = new THREE.Raycaster();
let downInfo = null;
const pointerNDC = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  downInfo = { x: e.clientX, y: e.clientY, t: performance.now() };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downInfo) return;
  const moved = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y);
  const elapsed = performance.now() - downInfo.t;
  downInfo = null;
  if (moved > 9 || elapsed > 700) return;
  if (!document.getElementById('panel-root').classList.contains('hidden')) return;
  if (ui.creatorOpen) return;
  clickAt(e.clientX, e.clientY);
});

function clickAt(cx, cy) {
  pointerNDC.x = (cx / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(cy / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(activeScene.children, true);
  for (const hit of hits) {
    const data = findClickData(hit.object);
    if (data) { runClickData(data); return; }
  }
}

function findClickData(obj) {
  let o = obj;
  while (o) {
    const u = o.userData;
    if (u) {
      if (u.wishId !== undefined) return { type: 'wish', id: u.wishId };
      if (u.wish) return { type: 'wish', id: u.wish.id };
      if (u.bookId) return { type: 'book', id: u.bookId };
      if (u.meteorId !== undefined) return { type: 'meteor', id: u.meteorId };
      if (u.hotspot) return { type: 'hotspot', data: u.hotspot };
    }
    o = o.parent;
  }
  return null;
}

function runClickData(data) {
  if (data.type === 'wish') {
    const wish = state.wishes.find((w) => String(w.id) === String(data.id));
    if (wish) ui.openWishStar(wish);
  } else if (data.type === 'book') {
    enterStory(data.id);
  } else if (data.type === 'meteor') {
    const dx = playerObj.position.x;
    const dz = playerObj.position.z;
    const mesh = world?.meteorMeshes?.get(data.id);
    if (mesh) {
      const md = Math.hypot(dx - mesh.position.x, dz - mesh.position.z);
      if (md > 7) { ui.toast('Mendekatlah ke batu meteor untuk mengambilnya', 'bad'); return; }
    }
    collectMeteor(data.id);
  } else if (data.type === 'hotspot') {
    ui.showHotspot(data.data);
    ui.toast(data.data.label + ' · narasi dibuka');
  }
}

/* ---------------- input ---------------- */
const keys = Object.create(null);
const joy = { x: 0, y: 0, active: false };
let jumpQueued = false;

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === ' ' && !e.repeat) jumpQueued = true;
  if (k === 'e' && !e.repeat) {
    if (!document.getElementById('panel-root').classList.contains('hidden')) return;
    interactWith(nearestInteractable());
  }
  if (k === 'i') ui.openMenu('inventory');
  if (k === 'm') ui.openMenu('mabar');
  if (k === 'escape') { telescope(null); }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => (keys[k] = false)); });

/* touch UI */
const coarse = window.matchMedia('(pointer: coarse)').matches;
if (coarse) {
  document.getElementById('touch-layer').classList.remove('hidden');
  const base = document.getElementById('joy-base');
  const knob = document.getElementById('joy-knob');
  const R = 40;
  let joyId = null;
  const setKnob = (x, y) => { knob.style.transform = `translate(${x}px, ${y}px)`; };
  base.addEventListener('pointerdown', (e) => {
    joyId = e.pointerId;
    joy.active = true;
    base.setPointerCapture(e.pointerId);
    moveJoy(e);
  });
  base.addEventListener('pointermove', (e) => { if (joyId === e.pointerId) moveJoy(e); });
  const stop = (e) => {
    if (joyId !== null && e.pointerId !== joyId) return;
    joyId = null; joy.active = false; joy.x = 0; joy.y = 0; setKnob(0, 0);
  };
  base.addEventListener('pointerup', stop);
  base.addEventListener('pointercancel', stop);
  function moveJoy(e) {
    const rect = base.getBoundingClientRect();
    let dx = e.clientX - (rect.left + rect.width / 2);
    let dy = e.clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    setKnob(dx, dy);
    joy.x = dx / R;
    joy.y = dy / R;
  }
  document.getElementById('btn-jump').addEventListener('click', () => { jumpQueued = true; });
  document.getElementById('btn-interact').addEventListener('click', () => {
    if (!document.getElementById('panel-root').classList.contains('hidden')) { ui.closePanel(); return; }
    interactWith(nearestInteractable());
  });
}

/* ---------------- multiplayer ---------------- */
const net = initNet({
  name: () => state.name || 'Penjelajah',
  scene: () => (worldId === 'library' ? 'library' : worldId === 'moon' ? 'moon' : worldId)
});
const peerAvatars = new Map();

function peerConfig(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return botConfig(h);
}

function clearPeerAvatars() {
  peerAvatars.forEach((p) => disposeObject(p.avatar.root));
  peerAvatars.clear();
}

function syncPeers(dt) {
  const live = net.peers.filter((p) => p.scene === worldId);
  const liveIds = new Set(live.map((p) => p.id));
  peerAvatars.forEach((p, id) => {
    if (!liveIds.has(id)) { disposeObject(p.avatar.root); peerAvatars.delete(id); }
  });
  live.forEach((p) => {
    let entry = peerAvatars.get(p.id);
    if (!entry) {
      const avatar = createAvatar(peerConfig(p.id));
      const label = labelSprite(p.name || 'Explorer', { color: '#DDF3FF', fontSize: 28, bg: 'rgba(12,18,34,.65)', border: 'rgba(169,195,218,.45)' });
      label.position.set(0, 2.15, 0);
      label.scale.multiplyScalar(0.6);
      avatar.root.add(label);
      avatar.root.position.set(p.x || 0, 0, (p.z || 0) + 1);
      activeScene.add(avatar.root);
      entry = { avatar, target: new THREE.Vector3(p.x || 0, 0, p.z || 0), emoteAt: 0 };
      peerAvatars.set(p.id, entry);
    }
    entry.target.set(p.x || 0, 0, p.z || 0);
    const pos = entry.avatar.root.position;
    const dx = entry.target.x - pos.x, dz = entry.target.z - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.06) {
      const step = Math.min(dist, dt * 8);
      pos.x += dx / dist * step;
      pos.z += dz / dist * step;
      entry.avatar.root.rotation.y = Math.atan2(dx, dz);
      entry.avatar.setAnim(dist > 0.6 ? 'walk' : 'idle');
    } else if (!entry.anim || entry.anim !== 'idle') {
      entry.avatar.setAnim('idle');
    }
    entry.avatar.update(dt);
    if (p.emote && p.emoteAt && Date.now() - p.emoteAt < 2600 && entry.emoteAt !== p.emoteAt) {
      entry.emoteAt = p.emoteAt;
      const map = { greet: 'Halo!', cheer: 'Semangat!', star: '★', smile: '☺' };
      const b = labelSprite(map[p.emote] || '✧', { color: '#2A2140', fontSize: 32, bg: 'rgba(249,241,226,.95)', border: 'rgba(217,178,110,.9)' });
      b.position.set(0, 2.62, 0);
      b.scale.multiplyScalar(1.2);
      entry.avatar.root.add(b);
      setTimeout(() => { b.parent?.remove(b); disposeObject(b); }, 2600);
    }
  });
}

let netTimer = 0;

/* ---------------- main loop ---------------- */
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  const raw = clock.getDelta();
  const dt = Math.min(raw, 0.05);
  elapsed += dt;

  const panelOpen = !document.getElementById('panel-root').classList.contains('hidden');
  const canMove = !busy && !panelOpen && !ui.creatorOpen && !telescopeMode;
  const vrPresenting = renderer.xr.isPresenting;

  if (vrPresenting) {
    controls.enabled = false;
    try { renderer.xr.updateCamera(camera); } catch (e) {}
  } else if (!telescopeMode) {
    controls.enabled = true;
  }

  // movement input
  let mx = 0, mz = 0;
  if (canMove && !vrPresenting) {
    if (keys['w'] || keys['arrowup']) mz += 1;
    if (keys['s'] || keys['arrowdown']) mz -= 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (joy.active) { mx += joy.x; mz += -joy.y; }
  }
  const inputLen = Math.hypot(mx, mz);
  if (inputLen > 1) { mx /= inputLen; mz /= inputLen; }

  const running = !!(keys['shift'] || (Math.hypot(joy.x, joy.y) > 0.82));
  const speed = running ? 8.4 : 5.0;

  const pos = playerObj.position;
  if (vrPresenting) {
    // room-scale: follow the headset's physical position
    pos.x = camera.position.x;
    pos.z = camera.position.z;
    pos.y = 0;
    playerVel.set(0, 0, 0);
    grounded = true;
    playerYaw = camera.rotation.y;
  } else {
    if (inputLen > 0.08) {
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      fwd.y = 0; fwd.normalize();
      const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
      const move = new THREE.Vector3().addScaledVector(fwd, mz).addScaledVector(right, mx);
      if (move.lengthSq() > 0.0001) {
        move.normalize();
        playerVel.x += (move.x * speed - playerVel.x) * Math.min(1, dt * 12);
        playerVel.z += (move.z * speed - playerVel.z) * Math.min(1, dt * 12);
        playerYaw = Math.atan2(move.x, move.z);
      }
    } else {
      playerVel.x += (0 - playerVel.x) * Math.min(1, dt * 14);
      playerVel.z += (0 - playerVel.z) * Math.min(1, dt * 14);
    }

    // integrate + ground
    const gravityScale = world?.gravity ?? 1;
    const jumpScale = world?.jumpScale ?? 1;
    pos.x += playerVel.x * dt;
    pos.z += playerVel.z * dt;

    if (jumpQueued && grounded && canMove) {
      playerVel.y = 6.2 * jumpScale;
      grounded = false;
      player.setAnim('jump');
    }
    jumpQueued = false;

    if (!grounded) {
      playerVel.y -= 20 * gravityScale * dt;
      pos.y += playerVel.y * dt;
      if (pos.y <= 0) { pos.y = 0; playerVel.y = 0; grounded = true; }
    }

    // bounds + blockers
    if (world) {
      const b = world.bounds;
      if (b?.type === 'circle') {
        const d = Math.hypot(pos.x, pos.z);
        if (d > b.r) { pos.x = (pos.x / d) * b.r; pos.z = (pos.z / d) * b.r; }
      } else if (b?.type === 'rect') {
        pos.x = clamp(pos.x, b.minX, b.maxX);
        pos.z = clamp(pos.z, b.minZ, b.maxZ);
      }
      (world.blockers || []).forEach((bl) => {
        const dx = pos.x - bl.x, dz = pos.z - bl.z;
        const pad = 0.55;
        if (Math.abs(dx) < bl.hw + pad && Math.abs(dz) < bl.hd + pad) {
          const ox = bl.hw + pad - Math.abs(dx);
          const oz = bl.hd + pad - Math.abs(dz);
          if (ox < oz) pos.x = bl.x + Math.sign(dx || 1) * (bl.hw + pad);
          else pos.z = bl.z + Math.sign(dz || 1) * (bl.hd + pad);
        }
      });
    }
  }

  if (vrPresenting) {
    playerObj.rotation.y = playerYaw;
    const isOneShot = ['wave', 'dance', 'interact'].includes(player.anim);
    if (!isOneShot) player.setAnim('idle');
  } else {
    // smooth facing
    let diff = ((playerYaw - playerObj.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    playerObj.rotation.y += diff * Math.min(1, dt * 12);

    // animation states
    const moving = Math.hypot(playerVel.x, playerVel.z) > 0.4;
    const isOneShot = ['wave', 'dance', 'interact'].includes(player.anim);
    if (!isOneShot) {
      if (!grounded) player.setAnim('jump');
      else if (moving) player.setAnim(running ? 'run' : 'walk');
      else player.setAnim('idle');
    }
  }
  player.update(dt);

  // name tag faces camera automatically (sprite), hide during far zoom? keep
  if (bubble) {
    bubbleTimer -= dt;
    if (bubbleTimer <= 0) { bubble.parent?.remove(bubble); disposeObject(bubble); bubble = null; }
  }

  // bots
  bots.forEach((b) => {
    const path = b.path;
    if (!path.length) return;
    const target = path[b.wp % path.length];
    const p = b.avatar.root.position;
    const dx = target.x - p.x, dz = target.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5) { b.wp = (b.wp + 1) % path.length; }
    else {
      p.x += (dx / d) * b.speed * dt;
      p.z += (dz / d) * b.speed * dt;
      const want = Math.atan2(dx, dz);
      let df = ((want - b.avatar.root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      b.avatar.root.rotation.y += df * Math.min(1, dt * 6);
    }
    b.avatar.update(dt);
  });

  // peers
  syncPeers(dt);
  netTimer -= dt;
  if (netTimer <= 0) {
    netTimer = 0.4;
    net.publish({ x: pos.x, z: pos.z, yaw: playerObj.rotation.y }, player.anim);
  }

  // world animation
  if (world?.update) world.update(dt, elapsed);
  updatePlanes(dt);

  // camera follow
  if (!telescopeMode && !vrPresenting) {
    const target = new THREE.Vector3(pos.x, pos.y + 1.1, pos.z);
    const delta = target.clone().sub(controls.target);
    camera.position.add(delta);
    controls.target.copy(target);
    controls.update();
    if (world?.camClamp) {
      const c = world.camClamp;
      camera.position.x = clamp(camera.position.x, c.minX, c.maxX);
      camera.position.z = clamp(camera.position.z, c.minZ, c.maxZ);
      camera.position.y = clamp(camera.position.y, 1.4, c.maxY);
      controls.target.y = clamp(controls.target.y, 1, 3.6);
    }
  }

  // interaction prompt
  if (!panelOpen && !ui.creatorOpen && !busy && !telescopeMode) {
    const near = nearestInteractable();
    ui.setPrompt(near ? near.label : null);
    window.__near = near;
  } else {
    ui.setPrompt(null);
  }

  renderer.render(activeScene, camera);
}

/* ---------------- boot ---------------- */
const gameApi = {
  travel,
  emote,
  setPlayerAnim: (name, dur) => player.setAnim(name, dur),
  telescope,
  enterStory,
  setStoryNode,
  exitStory,
  applyLook,
  setPlayerName,
  launchWish,
  refreshWishes,
  narrate: () => { },
  peers: () => net.peers,
  get room() { return net.room; },
  onCreated: () => {
    ui.toast('Petualanganmu dimulai. Jelajahi kota ✧');
    setPlayerName();
    applyLook();
    markVisited('city');
  },
  _panelClose: null
};

initUI(gameApi);

/* small debug hook: useful for testing positions and scenes in the console */
window.__astravia = {
  travel,
  setPos(x, z) { playerObj.position.set(x, 0, z); },
  info() { return { world: worldId, x: +playerObj.position.x.toFixed(2), z: +playerObj.position.z.toFixed(2), near: nearestInteractable()?.id || null }; },
  interact(id) { interactWith(world?.interactables?.find((i) => i.id === id)); },
  ui
};

async function boot() {
  try {
    const city = getCity();
    switchTo(city, city.spawn, Math.PI);
    if (state.created) {
      markVisited('city');
      setTimeout(() => ui.toast(`Selamat datang kembali, ${state.name}`), 900);
    }
    renderer.setAnimationLoop(animate);
    await sleep(350);
    document.getElementById('boot').classList.add('hidden');
    if (!state.created) {
      setTimeout(() => ui.openCreator('new'), 300);
    } else if (!state.seenHelp) {
      state.seenHelp = true;
      save();
      setTimeout(() => ui.openMenu('help'), 1400);
    }
  } catch (err) {
    console.error(err);
    const msg = document.getElementById('boot-msg');
    if (msg) msg.textContent = 'Gagal memuat dunia: ' + (err?.message || err);
  }
}

boot();
setTimeout(() => { if (window.__near !== undefined) { /* prompt handled in loop */ } }, 100);
