import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createWorld, LOC_META, SPOTS, YOUTUBE_VIDEO, COLLIDERS, STAIR, stairHeightAt, GALAXY_EXHIBITS } from './world.js?v=116';
import { createCharacter, defaultConfig, randomConfig, SPECIES, HAIR_STYLES } from './character.js?v=117';
import { Player } from './player.js?v=118';
import { ui } from './ui.js?v=110';
import { CharacterStudio } from './characterUI.js?v=114';
import { createActivities, CAFE_MENU } from './activities.js?v=116';
import { createLibrary } from './library.js?v=116';
import * as store from './store.js?v=110';
import { net } from './multiplayer.js?v=110';
import { createVoice } from './voice.js?v=110';
import { makeLabel, makeBubbleTexture, makeNebulaTexture, disposeObject, rand, pick } from './theme.js?v=111';
import { createVR, vrDeviceLabel } from './vr.js?v=119';

/* ============================================================
   ASTRAVIA — main
   ============================================================ */
const $ = (s) => document.querySelector(s);
const state = store.load();

function isDeveloper() { return state.role === 'developer'; }
function devAccountNumber() {
  try { return store.getActiveAccount?.()?.devNo || 0; } catch { return 0; }
}
function devDisplayName() {
  const n = devAccountNumber();
  return n ? 'Astra Develop ' + n : 'Astra Develop';
}
function displayName() { const n = isDeveloper() ? devAccountNumber() : 0; return n ? 'Astra Develop ' + n : (isDeveloper() ? 'Astra Develop' : (state.name || 'Explorer')); }
function setPlayerName(name, role) {
  if (role) state.role = role;
  state.name = isDeveloper() ? devDisplayName() : String(name || 'Explorer').trim().slice(0, 16) || 'Explorer';
  if (state.character) state.character.name = state.name;
}
function refreshPlayerLabel() {
  if (player) attachNameLabel(player.character, displayName());
}

let renderer, scene, camera, controls, world, player, activities, library, studio, vr;
let previewScene, previewCamera, previewControls, previewChar;
let mode = 'game';
let currentLoc = 'city';
let transitioning = false;
let desktopVr = false;
let freeLook = false;                /* pandangan bebas 360°: lihat ke segala arah, termasuk langit dan tanah */
let freeLookWasLocked = false;
let freeLookDrag = false, freeLookPX = 0, freeLookPY = 0;
let vrMirror = null;
let vrMirrorLastAt = 0;
let vrMirrorInfoAt = 0;
let vrFullscreenRequested = false;
let vrAutoFullscreen = false;
function enterFullscreen() {
  /* the browser only allows fullscreen from a tap; skip it outside a gesture */
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  const el = document.documentElement;
  const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (!rfs) { ui.toast('Browser ini tidak mendukung layar penuh.'); return; }
  try { Promise.resolve(rfs.call(el)).catch(() => {}); } catch { /* ignore */ }
}
/* Touch phones must play in landscape. On the first tap we try to go
   fullscreen and lock the screen sideways. Browsers that refuse the
   lock still show the CSS rotate gate in portrait, so play stays gated. */
let landscapeLockTried = false;
function forceLandscape() {
  if (landscapeLockTried) return;
  landscapeLockTried = true;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (!coarse) return;
  const so = screen.orientation;
  if (!so || typeof so.lock !== 'function') return;
  const go = () => { try { Promise.resolve(so.lock('landscape')).catch(() => {}); } catch { /* ignore */ } };
  if (document.fullscreenElement) { go(); return; }
  const el = document.documentElement;
  const rfs = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!rfs) return;
  try {
    const p = rfs.call(el);
    if (p && p.then) p.then(go).catch(() => {}); else go();
  } catch { /* ignore */ }
}
document.addEventListener('pointerdown', forceLandscape, { passive: true });
/* Live VR mirror: the screen shows the exact view of the VR camera.
   The mirror has its own WebGL renderer and camera, so it works while
   WebXR renders the stereo eyes and stays locked to the headset pose on
   every frame (position, rotation and lens). */
function ensureVrMirror() {
  if (vrMirror) return vrMirror;
  const wrap = document.createElement('div');
  wrap.id = 'vrMirror';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:2;display:none;background:#04060d;pointer-events:none;overflow:hidden;font-family:system-ui,sans-serif;';
  const view = document.createElement('canvas');
  view.id = 'vrMirrorView';
  view.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  wrap.appendChild(view);
  const frame = document.createElement('div');
  frame.style.cssText = 'position:absolute;inset:0;border:2px solid rgba(232,196,106,.28);box-shadow:inset 0 0 120px rgba(4,7,16,.55);';
  wrap.appendChild(frame);
  const badge = document.createElement('div');
  badge.style.cssText = 'position:absolute;left:50%;top:16px;transform:translateX(-50%);display:flex;align-items:center;gap:9px;padding:7px 16px;border-radius:999px;background:rgba(8,12,26,.74);border:1px solid rgba(232,196,106,.5);color:#f7f1e4;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis;';
  badge.innerHTML = '<span id="vrMirrorDot" style="width:8px;height:8px;border-radius:50%;background:#7fe0b0;box-shadow:0 0 10px #7fe0b0;"></span><span id="vrMirrorBadgeText">LIVE · Sinkron dengan VR</span>';
  wrap.appendChild(badge);
  const foot = document.createElement('div');
  foot.id = 'vrMirrorFoot';
  foot.style.cssText = 'position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:7px 16px;border-radius:999px;background:rgba(8,12,26,.68);border:1px solid rgba(232,196,106,.28);color:#cbb98a;font-size:12px;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis;';
  wrap.appendChild(foot);
  document.body.appendChild(wrap);

  const mr = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance', alpha: false });
  mr.setPixelRatio(1);
  mr.outputColorSpace = THREE.SRGBColorSpace;
  mr.toneMapping = THREE.ACESFilmicToneMapping;
  mr.toneMappingExposure = renderer.toneMappingExposure;
  /* shadows stay off in the mirror so the headset keeps full frame rate */
  mr.shadowMap.enabled = false;
  const cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.08, 700);
  /* the main scene environment belongs to the main WebGL context; the
     mirror renderer builds its own copy for its context */
  let env = null;
  try {
    const pmrem = new THREE.PMREMGenerator(mr);
    env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } catch { env = null; }

  vrMirror = { wrap, view, badge, foot, renderer: mr, cam, env, lastW: 0, lastH: 0 };
  return vrMirror;
}

const _mirrorPos = new THREE.Vector3();
const _mirrorQuat = new THREE.Quaternion();
const _camTarget = new THREE.Vector3();
function updateVrMirror(now) {
  /* only a real headset session needs a screen mirror; the desktop screen
     preview already shows the first-person VR camera */
  const live = !!vr?.active;
  if (!live) {
    if (vrMirror && vrMirror.wrap.style.display !== 'none') vrMirror.wrap.style.display = 'none';
    if (vrFullscreenRequested) {
      vrFullscreenRequested = false;
      if (vrAutoFullscreen) {
        vrAutoFullscreen = false;
        try {
          if (document.fullscreenElement || document.webkitFullscreenElement) {
            const ex = document.exitFullscreen || document.webkitExitFullscreen;
            if (ex) Promise.resolve(ex.call(document)).catch(() => {});
          }
        } catch { /* ignore */ }
      }
    }
    return;
  }
  const m = ensureVrMirror();
  if (m.wrap.style.display !== 'block') m.wrap.style.display = 'block';
  if (vr?.active && !vrFullscreenRequested) { vrFullscreenRequested = true; vrAutoFullscreen = true; enterFullscreen(); }

  /* pixel size follows the window; capped so the mirror pass stays light */
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  const maxW = vr?.active ? 960 : 1280;
  const scale = Math.min(1, maxW / w);
  const rw = Math.max(2, Math.round(w * scale)), rh = Math.max(2, Math.round(h * scale));
  if (m.lastW !== rw || m.lastH !== rh) {
    m.lastW = rw; m.lastH = rh;
    m.renderer.setSize(rw, rh, false);
  }

  const cam = m.cam;
  cam.aspect = w / h;
  /* copy the pose and lens of the real WebXR head camera */
  const xrCam = renderer.xr.getCamera && renderer.xr.getCamera();
  if (xrCam) {
    xrCam.getWorldPosition(_mirrorPos);
    xrCam.getWorldQuaternion(_mirrorQuat);
    const eye = xrCam.cameras && xrCam.cameras[0];
    cam.fov = eye ? eye.fov : 90;
    cam.near = eye ? eye.near : camera.near;
    cam.far = eye ? eye.far : camera.far;
  } else {
    camera.getWorldPosition(_mirrorPos);
    camera.getWorldQuaternion(_mirrorQuat);
    cam.fov = camera.fov || 75;
    cam.near = camera.near;
    cam.far = camera.far;
  }
  cam.position.copy(_mirrorPos);
  cam.quaternion.copy(_mirrorQuat);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);

  /* in the headset the mirror updates at ~30 fps so VR keeps full speed;
     on a normal screen it follows every frame */
  if (vr?.active && now - vrMirrorLastAt < 28) return;
  vrMirrorLastAt = now;

  const keepEnv = scene.environment;
  if (m.env && keepEnv !== m.env) scene.environment = m.env;
  try { m.renderer.render(scene, cam); } catch { /* mirror is non-critical */ }
  if (m.env) scene.environment = keepEnv;

  /* live info strip */
  if (now - vrMirrorInfoAt > 300) {
    vrMirrorInfoAt = now;
    const clock = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const badgeText = m.badge.querySelector('#vrMirrorBadgeText');
    if (badgeText) badgeText.textContent = 'LIVE · Sinkron dengan VR · ' + (vr?.device || vrDeviceLabel());
    const hint = vr?.active
      ? 'Kepala: lihat bebas · Stick kiri: jalan · Stick kanan: putar 360° · Trigger: aksi'
      : 'Mouse: lihat 360° · WASD: jalan · Shift: lari · Esc: keluar';
    m.foot.textContent = displayName() + ' · ' + locationName + ' · ' + clock + ' · ' + hint;
  }
}
let dvrYaw = 0, dvrPitch = 0;
let dvrPointerLocked = false;
let elapsed = 0;
let last = performance.now();
let gameHidden = document.hidden || false;
let locationName = 'Kota Astravia';
let nearestSpot = null;
let saveTimer = 0;
let fpsTime = 0, fpsFrames = 0, qualityCooldown = 0;
const maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

const input = { x: 0, z: 0, jump: false, run: false };
let touchRun = false;
const keys = {};
const bots = [];
const remotes = new Map();
const emoteSprites = [];
let previewAnim = 'idle';
let previewAnimTime = 0;

/* ---------------- renderer / scenes ---------------- */
function initThree() {
  const canvas = $('#game');
     renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1020);
  scene.fog = new THREE.Fog(0x141b36, 55, 165);
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.08, 700);
  camera.position.set(0, 3.6, 24);

  scene.environment = envTex;
  const hemi = new THREE.HemisphereLight(0xe2dcff, 0x232a48, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0d0, 2.4);
  key.position.set(26, 40, 18);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -45; key.shadow.camera.right = 45;
  key.shadow.camera.top = 45; key.shadow.camera.bottom = -45;
  key.shadow.camera.near = 5; key.shadow.camera.far = 140;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.05;
  key.shadow.radius = 3;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa894e8, 1.2);
  rim.position.set(-22, 16, -20);
  scene.add(rim);
  const amb = new THREE.AmbientLight(0xffffff, 0.16);
  scene.add(amb);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.minDistance = 3.4;
  controls.maxDistance = 11;
  /* full 360° view: orbit all the way around (left/right) and from
     straight above to straight below (up/down) */
  controls.minPolarAngle = 0.001;
  controls.maxPolarAngle = Math.PI - 0.001;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.8;
  controls.target.set(0, 1.2, 20);

  /* preview room */
  previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color(0x0c1226);
  previewCamera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
  previewCamera.position.set(0, 1.55, 4.1);
  previewControls = new OrbitControls(previewCamera, renderer.domElement);
  previewControls.enableDamping = true;
  previewControls.dampingFactor = 0.09;
  previewControls.enablePan = false;
  previewControls.minDistance = 2.0;
  previewControls.maxDistance = 12;
  previewControls.minPolarAngle = 0.001;
  previewControls.maxPolarAngle = Math.PI - 0.001;
  previewControls.target.set(0, 1.0, 0);

  previewScene.environment = envTex;
  const pAmb = new THREE.HemisphereLight(0xe8e2ff, 0x232a48, 1.1);
  previewScene.add(pAmb);
  const pKey = new THREE.SpotLight(0xfff2d6, 120, 20, 0.9, 0.5, 1.6);
  pKey.position.set(2.4, 4.6, 3.2);
  previewScene.add(pKey);
  previewScene.add(new THREE.PointLight(0xc4b5e8, 30, 14).translateY(2.2));
  const pBack = new THREE.SpotLight(0x9d86dd, 80, 18, 0.9, 0.6, 1.6);
  pBack.position.set(-2.6, 3.2, -2.6);
  previewScene.add(pBack);

  /* preview platform */
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.3, 0.14, 48),
    new THREE.MeshStandardMaterial({ color: 0x191f3b, roughness: 0.2, metalness: 0.6 })
  );
  platform.position.y = -0.07;
  previewScene.add(platform);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.035, 8, 64), new THREE.MeshStandardMaterial({ color: 0xe8c46a, emissive: 0xe8c46a, emissiveIntensity: 1.2, roughness: 0.3 }));
  glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.02;
  previewScene.add(glowRing);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.6, 64), new THREE.MeshBasicMaterial({ color: 0x8f7bd6, transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.01;
  previewScene.add(ring2);
  const neb = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({ map: makeNebulaTexture(), side: THREE.BackSide }));
  previewScene.add(neb);
  const pstars = new THREE.Points(
    (() => {
      const geo = new THREE.BufferGeometry();
      const arr = [];
      for (let i = 0; i < 700; i++) {
        const r = rand(8, 30), a = Math.random() * Math.PI * 2, b = Math.acos(rand(-0.2, 1));
        arr.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r + 2, Math.sin(b) * Math.sin(a) * r);
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      return geo;
    })(),
    new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })
  );
  previewScene.add(pstars);
  previewChar = null;
}

/* ---------------- player and labels ---------------- */
let nameLabel = null;
let playerShadow = null;

/* soft round shadow so characters feel planted on the ground */
function makeBlobShadow(radius = 0.85) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0,0,0,0.42)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 20),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.06;
  m.renderOrder = 1;
  return m;
}
function attachNameLabel(char, name, role = '') {
  if (!char) return null;
  if (nameLabel && nameLabel.parent) nameLabel.parent.remove(nameLabel);
  const lblName = state.role === 'developer' ? devDisplayName() : (name || state.name || 'Explorer');
  nameLabel = makeLabel(lblName, role || (state.role === 'developer' ? 'Developer' : ''));
  nameLabel.position.set(0, 1.75, 0);
  nameLabel.scale.set(1.3, 0.4, 1);
  char.group.add(nameLabel);
  return nameLabel;
}

function buildPlayer(cfg) {
  const char = createCharacter(cfg);
  if (!player) {
    scene.add(char.group);
    player = new Player(char);
    playerShadow = makeBlobShadow(0.78);
    scene.add(playerShadow);
    const meta = LOC_META[currentLoc] || LOC_META.city;
    player.setBounds(meta.bounds, currentLoc === 'moon');
    player.setSolids(COLLIDERS[currentLoc] || [], currentLoc);
    player.teleport(meta.spawn);
    controls.target.set(meta.spawn[0], 1.2, meta.spawn[2]);
    camera.position.set(meta.spawn[0], 3.4, meta.spawn[2] + 7);
    controls.update();
  } else {
    player.setCharacter(char);
  }
  attachNameLabel(char, displayName());
  return char;
}

/* ---------------- bots ---------------- */
function botConfigHuman(seed) {
  const c = defaultConfig('human');
  c.gender = seed.gender || pick(['perempuan', 'laki-laki']);
  c.hairStyle = pick(HAIR_STYLES).id;
  c.outfit = pick(['casual', 'futuristic', 'explorer', 'elegant', 'fantasy']);
  c.outfitColor = pick(['Cosmic Purple', 'Midnight Blue', 'Nebula Pink', 'Lavender', 'Silver Blue']);
  c.accentColor = pick(['Champagne Gold', 'Pearl White']);
  c.skin = pick(['Porcelain', 'Peach', 'Honey', 'Amber', 'Bronze', 'Cocoa']);
  c.hairColor = pick(['Ink', 'Espresso', 'Chestnut', 'Honey', 'Silver', 'Lavender']);
  c.eyeColor = pick(['Violet', 'Teal', 'Gold', 'Hazel', 'Ice']);
  return c;
}
function botConfigHybrid(species) {
  const c = defaultConfig('hybrid', species);
  c.outfit = pick(['futuristic', 'fantasy', 'elegant', 'casual']);
  c.accentColor = pick(['Champagne Gold', 'Pearl White', 'Silver Blue']);
  return c;
}

const BOT_DEFS = [
  { name: 'Lyra', loc: 'city', role: 'Penjelajah', cfg: botConfigHuman({ gender: 'perempuan' }), waypoints: [[-8, 0, 6], [8, 0, 6], [8, 0, -8], [-8, 0, -8]], speed: 1.25 },
  { name: 'Orion', loc: 'city', role: 'Astral Stellaris', cfg: botConfigHybrid('stellaris'), waypoints: [[-14, 0, 2], [-14, 0, -12], [14, 0, -12], [14, 0, 2]], speed: 1.05 },
  { name: 'Mira', loc: 'city', role: 'Pemandu Kota', cfg: botConfigHuman({ gender: 'perempuan' }), waypoints: [[5, 0, 4], [10, 0, 10], [0, 0, 12], [-6, 0, 8]], speed: 0.9 },
  { name: 'Elara', loc: 'library', role: 'Pembaca', cfg: botConfigHuman({ gender: 'perempuan' }), waypoints: [[-7.5, 0, 7.5], [-3, 0, 3], [3, 0, -1], [-3, 0, 3]], speed: 0.7 },
  { name: 'Tavi', loc: 'library', role: 'Hybrid Nebulyn', cfg: botConfigHybrid('nebulyn'), waypoints: [[9, 0, -1], [9, 0, 3.2], [2.5, 0, 8], [9, 0, 8]], speed: 0.8 },
  { name: 'Barista Ara', loc: 'cafe', role: 'Barista', cfg: botConfigHuman({ gender: 'perempuan' }), waypoints: [[0, 0, -4.4], [2.6, 0, -4.4], [0, 0, -4.4], [-2.6, 0, -4.4]], speed: 0.55 },
  { name: 'Penjaga Nao', loc: 'mall', role: 'Shopkeeper', cfg: botConfigHybrid('lunara'), waypoints: [[4, 0, -4.6], [7, 0, -1.5], [4, 0, -4.6]], speed: 0.6 },
  { name: 'Nova', loc: 'outdoor', role: 'Fasilitator', cfg: botConfigHuman({ gender: 'laki-laki' }), waypoints: [[-3, 0, 2], [3, 0, 3], [2, 0, -2], [-3, 0, 2]], speed: 0.7 },
  { name: 'Penulis Sam', loc: 'story_hist', role: 'Penulis Kuno', cfg: botConfigHuman({ gender: 'laki-laki' }), waypoints: [[-2, 0, 2]], speed: 0 },
  { name: 'Nucleon', loc: 'story_atom', role: 'Pemandu Atom', cfg: botConfigHybrid('aquaris'), waypoints: [[-3.5, 0, 0]], speed: 0 },
  { name: 'Sesepuh Nusa', loc: 'story_nusa', role: 'Penjaga Cerita', cfg: botConfigHuman({ gender: 'laki-laki' }), waypoints: [[-3, 0, 2]], speed: 0 },
  { name: 'Kurator Vega', loc: 'galaxy', role: 'Kurator Galeri', cfg: botConfigHybrid('lunara'), waypoints: [[-2.6, 0, 5.6], [-2.6, 0, -8.2], [2.6, 0, -8.2], [2.6, 0, 5.6]], speed: 0.6 },
  { name: 'Altair', loc: 'galaxy', role: 'Pengunjung', cfg: botConfigHuman({ gender: 'laki-laki' }), waypoints: [[11.4, 0, 6.6], [12.8, 0, 8.0], [11.4, 0, 9.4], [10.9, 0, 8.0]], speed: 0.35 },
  /* Nebula Market: tiga penjual bahan dapur yang berdiri di depan kiosnya */
  { name: 'Bu Rani', loc: 'city', role: 'Penjual Sayur', seller: 'sayur', cfg: botConfigHuman({ gender: 'perempuan' }), waypoints: [[-28.6, 0, -27.75]], speed: 0 },
  { name: 'Pak Jaya', loc: 'city', role: 'Penjual Bumbu', seller: 'bumbu', cfg: botConfigHuman({ gender: 'laki-laki' }), waypoints: [[-25.0, 0, -27.75]], speed: 0 },
  { name: 'Bu Sari', loc: 'city', role: 'Penjual Sembako', seller: 'sembako', cfg: botConfigHuman({ gender: 'perempuan' }), waypoints: [[-21.4, 0, -27.75]], speed: 0 }
];

function createBots() {
  BOT_DEFS.forEach((def) => {
    const char = createCharacter(def.cfg);
    char.group.position.set(def.waypoints[0][0], 0, def.waypoints[0][2]);
    char.group.add(makeBlobShadow(0.62));
    scene.add(char.group);
    const label = makeLabel(def.name, def.role);
    label.position.set(0, 2.05, 0);
    label.scale.set(1.45, 0.45, 1);
    char.group.add(label);
    const bot = {
      ...def, char, label,
      wp: 0, pause: Math.random() * 2,
      bubble: null, bubbleTime: 0,
      group: char.group
    };
    char.group.userData.bot = bot;
    bots.push(bot);
  });
  updateBotVisibility();
}
function updateBotVisibility() {
  bots.forEach((b) => { b.char.group.visible = b.loc === currentLoc; });
}
function showBubble(targetChar, text, duration = 3) {
  if (!targetChar || !targetChar.group) return;
  const old = targetChar.group.getObjectByName('__bubble');
  if (old) targetChar.group.remove(old);
  const sprite = makeBubbleTexture(text);
  sprite.name = '__bubble';
  sprite.position.set(0, 2.45, 0);
  sprite.scale.set(1.05, 0.54, 1);
  targetChar.group.add(sprite);
  setTimeout(() => { if (sprite.parent) sprite.parent.remove(sprite); }, duration * 1000);
}
/* push a 2D point out of the solid shapes of a location so characters
   (bots, remote players) cannot walk through walls and buildings */
function pushOutOfSolids(pos, posY, solids, locName) {
  const PR = 0.35;
  const y = (typeof posY === 'number') ? posY : 0;
  for (const s of (solids || [])) {
    if (y >= s.y1 || y + 1.8 <= s.y0) continue;
    if (s.r !== undefined) {
      const dx = pos.x - s.x, dz = pos.z - s.z;
      const minD = s.r + PR;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        pos.x = s.x + (dx / d) * minD;
        pos.z = s.z + (dz / d) * minD;
      } else if (d2 <= 0.0001) {
        pos.z = s.z + minD;
      }
    } else {
      const x0 = s.x0 - PR, x1 = s.x1 + PR, z0 = s.z0 - PR, z1 = s.z1 + PR;
      if (pos.x > x0 && pos.x < x1 && pos.z > z0 && pos.z < z1) {
        const dl = pos.x - x0, dr = x1 - pos.x, dn = pos.z - z0, df = z1 - pos.z;
        const m = Math.min(dl, dr, dn, df);
        if (m === dl) pos.x = x0; else if (m === dr) pos.x = x1; else if (m === dn) pos.z = z0; else pos.z = z1;
      }
    }
  }
  /* library stair side walls: keep characters from passing through the staircase */
  if (locName === 'library' && STAIR) {
    const sy = (typeof stairHeightAt === 'function') ? stairHeightAt(pos.z) : 0;
    const x0 = STAIR.x0 - PR, x1 = STAIR.x1 + PR, z0 = STAIR.zTop - PR, z1 = STAIR.zBot + PR;
    if (sy - y > 0.6 && pos.x > x0 && pos.x < x1 && pos.z > z0 && pos.z < z1) {
      const dl = pos.x - x0, dr = x1 - pos.x, dn = pos.z - z0, df = z1 - pos.z;
      const m = Math.min(dl, dr, dn, df);
      if (m === dl) pos.x = x0; else if (m === dr) pos.x = x1; else if (m === dn) pos.z = z0; else pos.z = z1;
    }
  }
}
function updateBots(dt) {
  bots.forEach((b) => {
    if (b.loc !== currentLoc || b.waypoints.length < 2) {
      if (b.loc === currentLoc) b.char.update(dt, { anim: 'idle' });
      return;
    }
    if (b.pause > 0) {
      b.pause -= dt;
      b.char.update(dt, { anim: 'idle' });
      return;
    }
    const target = b.waypoints[b.wp];
    const dx = target[0] - b.group.position.x;
    const dz = target[2] - b.group.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      b.wp = (b.wp + 1) % b.waypoints.length;
      b.pause = 0.8 + Math.random() * 2.2;
      b.char.update(dt, { anim: 'idle' });
      return;
    }
    const speed = b.speed || 1;
    b.group.position.x += (dx / dist) * speed * dt;
    b.group.position.z += (dz / dist) * speed * dt;
    /* keep bots from walking through walls and buildings */
    const bSolids = COLLIDERS[b.loc] || [];
    pushOutOfSolids(b.group.position, 0, bSolids, b.loc);
    const bBounds = LOC_META[b.loc]?.bounds;
    if (bBounds) {
      b.group.position.x = Math.max(bBounds.minX, Math.min(bBounds.maxX, b.group.position.x));
      b.group.position.z = Math.max(bBounds.minZ, Math.min(bBounds.maxZ, b.group.position.z));
    }
    const facing = Math.atan2(dx, dz);
    let diff = facing - b.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    b.group.rotation.y += diff * Math.min(1, dt * 6);
    b.char.update(dt, { anim: 'walk', speed });
  });
}

/* ---------------- location transitions ---------------- */
const CAM = {
  city: { dist: 7.2, height: 2.8 }, library: { dist: 7, height: 3.1 },
  cafe: { dist: 4, height: 3.6 }, mall: { dist: 5, height: 3.8 },
  outdoor: { dist: 6.8, height: 3.0 }, moon: { dist: 6.4, height: 2.9 },
  story_hist: { dist: 6.5, height: 3.4 }, story_atom: { dist: 6.5, height: 3.6 }, story_nusa: { dist: 6.5, height: 3.4 },
  observatory: { dist: 6.5, height: 3.2 }, mosque: { dist: 6.5, height: 3.2 },
  station: { dist: 6.5, height: 3.2 },
  aurora: { dist: 7.2, height: 2.8 },
  galaxy: { dist: 6.5, height: 3.2 }
};
const INTERIORS = ['library', 'cafe', 'mall', 'observatory', 'mosque', 'station', 'galaxy'];
function resetCamera(spawn) {
  if (vr?.active) return; /* the XR rig owns the camera while in VR */
  const cam = CAM[currentLoc] || CAM.city;
  controls.target.set(spawn[0], spawn[1] + 1.45, spawn[2]);
  camera.position.set(spawn[0], spawn[1] + cam.height, spawn[2] + cam.dist);
  camera.fov = INTERIORS.includes(currentLoc) ? 62 : 55;
  camera.updateProjectionMatrix();
  controls.update();
}

function applyObsMood() {
  try {
    const grp = world?.locations?.observatory;
    if (!grp) return;
    const night = store.getState().obsNight !== false;
    const dl = grp.userData.dayLight;
    const pl = grp.userData.pedLight;
    if (dl) { dl.color.set(night ? 0xb9a8ff : 0xffe6b8); dl.intensity = night ? 14 : 30; }
    if (pl) { pl.color.set(night ? 0xb9a8ff : 0xffd98a); pl.intensity = night ? 22 : 12; }
  } catch { /* mood is cosmetic */ }
}

function goto(name, spawnOverride = null) {
  if (!LOC_META[name] || transitioning) return;
  if (name === currentLoc && !spawnOverride) return;
  transitioning = true;
  setTimeout(() => { transitioning = false; }, 2000);
  ui.prompt('', false);
  try { library?.closeReader(); } catch { /* not ready */ }
  ui.closeDialog();
  ui.closeModal();
  try { activities?.closeMini(); } catch { /* not ready */ }
  ui.fade(true);
  camera.fov = 40;
  camera.updateProjectionMatrix();
  setTimeout(() => {
    try {
    if (world.locations[currentLoc]) world.locations[currentLoc].visible = false;
    currentLoc = name;
    locationName = LOC_META[name].name;
    world.locations[name].visible = true;
    const meta = LOC_META[name];
    let spawn = spawnOverride || meta.spawn;
    if (player) {
      player.cancelWalk?.();
      player.locked = false;
      player.faceTarget = null;
      player.stop();
    }
    player.setBounds(meta.bounds, name === 'moon');
    player.setSolids(COLLIDERS[name] || [], name);
    player.teleport(spawn);
    resetCamera(spawn);
    ui.setLocation(locationName);
    updateBotVisibility();
    store.getState().lastLoc = name;
    store.commit();
    ui.fade(false);
    if (name === 'library') setTimeout(() => library?.showWelcomeHint(), 650);
    if (name === 'observatory') applyObsMood();
    } catch (e) {
      console.warn('goto failed', e);
      try { ui.fade(false); } catch { /* ignore */ }
      transitioning = false;
    }

    setTimeout(() => { transitioning = false; }, 160);
  }, 480);
}

/* ---------------- interactions ---------------- */
function spotDistance(spot) {
  /* jarak 3D: titik di lantai atas hanya aktif saat pemain berada di ketinggian itu */
  return Math.hypot(player.pos.x - spot.pos[0], (player.pos.y - (spot.pos[1] || 0)) * 1.6, player.pos.z - spot.pos[2]);
}
function updateProximity() {
  const list = SPOTS[currentLoc] || [];
  let best = null, bestD = Infinity;
  list.forEach((s) => {
    const d = spotDistance(s);
    if (d < s.radius && d < bestD) { best = s; bestD = d; }
  });
  nearestSpot = best;
  const showPrompt = !!best && !ui.isModalOpen() && !ui.isDialogOpen() && !transitioning;
  ui.prompt(best ? best.label : '', showPrompt);
}
function interact() {
  if (ui.isModalOpen() || ui.isDialogOpen() || transitioning) return;
  /* Aksi closes the floating video panel first when it is open, so the
     player can never feel trapped by the video. Walking away stays free. */
  const ytBox = $('#ytPlayer');
  if (ytBox && !ytBox.classList.contains('hidden') && !ytBox.classList.contains('mini')) {
    closeYouTube();
    return;
  }
  if (performance.now() - ytClosedAt < 1200) return;
  if (ytBox && !ytBox.classList.contains('hidden') && performance.now() - ytClosedAt < 1200) return;
  if (player.animName === 'sit') { player.stop(); }
  player.play('interact', 1.1);
  if (!nearestSpot) { ui.toast('Dekati titik interaktif untuk beraksi.'); return; }
  handleAction(nearestSpot.action);
}
function handleAction(action) {
  if (!action) return;
  const [kind, a, b] = action.split(':');
  if (kind === 'goto') goto(a === 'auroraTop' ? 'aurora' : a);
  else if (kind === 'dialog') activities.openDialog(a);
  else if (kind === 'panel') {
    if (a === 'starwish') activities.openStarWish();
    else if (a === 'astrowalk') activities.openAstroWalk();
    else if (a === 'stories') activities.openStories();
    else if (a === 'bookshelf') library?.openPicker();
    else if (a === 'starbridge') activities.openStarBridge();
    else if (a === 'rarecase') activities.openRareCase();
    else if (a === 'nook') activities.openReadingNook();
    else if (a === 'textbooks') library?.openTextbookPicker();
    else if (a === 'youtube') { /* panel YouTube hanya lewat tombol di atas */ }
    else if (a === 'learn') activities.openLearning();
    else if (a === 'cafemenu') activities.openCafeMenu();
    else if (a === 'shop') activities.openShop();
    else if (a === 'studio') openStudio();
    else if (a === 'scope') activities.openPhoneScope();
    else if (a === 'obsTools') activities.openObsTools();
    else if (a === 'obsSolar') activities.openObsSolar();
    else if (a === 'obsSky') activities.openObsSky();
    else if (a === 'obsDome') activities.openObsDome();
    else if (a === 'obsCharts') activities.openObsCharts();
    else if (a === 'obsRadio') activities.openObsRadio();
        else if (a === 'obsDayNight') activities.openObsDayNight();
    else if (a === 'mosquePray') activities.openMosquePray();
    else if (a === 'mosqueWudu') activities.openMosqueWudu();
    else if (a === 'mosqueBooks') activities.openMosqueBooks(b || 'east');
    else if (a === 'train') activities.openTrainPanel();
    else if (a === 'auroraInfo') activities.openAuroraInfo();
    else if (a === 'auroraPolar') activities.openAuroraPolar();
    else if (a === 'auroraBalloon') activities.openAuroraBalloon();
    else if (a === 'liftUp') activities.openLiftPanel('up');
    else if (a === 'liftUpTop') activities.openLiftPanel('upTop');
    else if (a === 'liftDown') activities.openLiftPanel('down');
    else if (a === 'auroraAcademy') activities.openAuroraAcademy();
    else if (a === 'auroraPlace') activities.openAuroraPlace(b);
    else if (a === 'auroraAcademyPolar') activities.openAuroraAcademyPolar();
    else if (a === 'skyCafe') activities.openSkyCafe();
    else if (a === 'auroraMission') activities.openAuroraMission();
    else if (a === 'snowPlay') activities.openSnowPlay();
    else if (a === 'auroraAcademyWeather') activities.openAuroraAcademyWeather();
    else if (a === 'auroraQuizStart') activities.openAuroraAcademyPolar();
    else if (a === 'exhibit') openGalaxyExhibit(b);
    else if (a === 'photobooth') openPhotobooth();
  } else if (kind === 'minigame') {
    if (a === 'cafe') activities.startCafeShift();
    else if (a === 'fashion') activities.startFashionShift();
  } else if (kind === 'moon') {
    if (a === 'flag') activities.plantFlag();
    else if (a === 'meteor') activities.collectMeteor(parseInt(b, 10));
  } else if (kind === 'story') {
    activities.showStoryNode('story_' + a, b);
  }
}

/* ---------------- Galaxy Gallery: papan info diorama & photobooth ---------------- */
function openGalaxyExhibit(id) {
  const ex = GALAXY_EXHIBITS.find((e) => e.id === id);
  if (!ex) return;
  const body = document.createElement('div');
  body.className = 'space-y-3';
  body.innerHTML = `
    <div class="card-item">
      <p class="text-[10px] tracking-[0.25em] uppercase text-[#cbb98a]">${escapeHtml(ex.type)}</p>
      <p class="title-font text-lg gold mt-1">${escapeHtml(ex.name)}</p>
      <p class="text-sm leading-relaxed mt-2">${escapeHtml(ex.desc)}</p>
    </div>
    <p class="text-xs text-[#9aa0b8]">Diorama 3D benda ini berdiri di pedestal Galaxy Gallery. Dekati setiap pedestal untuk melihatnya dari dekat.</p>`;
  ui.modal({ title: 'GALAXY GALLERY · ' + ex.name.toUpperCase(), content: body });
}

/* pose the player toward the photobooth camera */
function posePhotoPlayer() {
  if (!player) return;
  player.facing = -Math.PI / 2; /* menghadap ke barat, ke arah kamera photobooth */
  player.group.rotation.y = player.facing;
  player.play('wave', 4);
}

/* render the scene from the photobooth camera and compose a framed souvenir JPEG */
function takeGalaxyPhoto() {
  if (!player) return null;
  let flash = document.getElementById('pbFlash');
  if (!flash) {
    flash = document.createElement('div'); flash.id = 'pbFlash';
    flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:100;transition:opacity .45s';
    document.body.append(flash);
  }
  flash.style.transition = 'none'; flash.style.opacity = '0.9';
  requestAnimationFrame(() => { flash.style.transition = 'opacity .45s'; flash.style.opacity = '0'; });

  const prevPos = camera.position.clone();
  const prevQuat = camera.quaternion.clone();
  const prevFov = camera.fov;
  /* kamera di sisi barat set, menghadap ke timur: pemain + backdrop bintang masuk bingkai */
  camera.position.set(8.4, 2.0, 8.0);
  camera.lookAt(12.7, 1.35, 8.0);
  camera.fov = 46;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  renderer.render(scene, camera);

  const W = 1200, H = 900;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1020'); bg.addColorStop(1, '#141b36');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const src = renderer.domElement;
  const dstX = 36, dstY = 36, dstW = W - 72, dstH = 760;
  const sa = src.width / src.height, da = dstW / dstH;
  let cw = src.width, ch = src.height, cx = 0, cy = 0;
  if (sa > da) { cw = src.height * da; cx = (src.width - cw) / 2; }
  else { ch = src.width / da; cy = (src.height - ch) / 2; }
  x.drawImage(src, cx, cy, cw, ch, dstX, dstY, dstW, dstH);
  x.strokeStyle = '#e8c46a'; x.lineWidth = 8; x.strokeRect(dstX - 6, dstY - 6, dstW + 12, dstH + 12);
  x.textAlign = 'center';
  x.fillStyle = '#e8c46a'; x.font = '600 30px Georgia, serif';
  x.fillText('ASTRAVIA  ·  GALAXY GALLERY PHOTOBOOTH', W / 2, 846);
  x.fillStyle = '#cbb98a'; x.font = '21px system-ui, sans-serif';
  x.fillText(displayName() + '  ·  ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 882);
  const url = cv.toDataURL('image/jpeg', 0.92);

  /* kembalikan kamera ke kontrol pemain */
  camera.position.copy(prevPos); camera.quaternion.copy(prevQuat); camera.fov = prevFov;
  camera.updateProjectionMatrix(); controls.update();
  return url;
}

function openPhotobooth() {
  const box = document.createElement('div');
  box.className = 'space-y-3';
  box.innerHTML = `
    <p class="text-sm leading-relaxed">Berdirilah di depan backdrop bintang, lalu tekan <b>Ambil Foto</b>. Kamera menghitung mundur 3 detik. Ajak pemain lain berdiri di dekatmu supaya foto bersama!</p>
    <p class="text-xs text-[#9aa0b8]">Tips: pemain lain yang berada di dekatmu ikut masuk ke foto. Semua karakter di sekitar photobooth akan terabadikan.</p>`;
  const row = document.createElement('div'); row.className = 'flex flex-wrap items-center gap-2';
  const shootBtn = document.createElement('button'); shootBtn.className = 'btn-gold'; shootBtn.type = 'button'; shootBtn.textContent = '📸 Ambil Foto (3 detik)';
  const status = document.createElement('p'); status.className = 'text-xs text-[#cbb98a]'; status.textContent = 'Siap memotret.';
  row.appendChild(shootBtn); row.appendChild(status); box.appendChild(row);
  const previewWrap = document.createElement('div'); previewWrap.className = 'hidden'; box.appendChild(previewWrap);
  ui.modal({ title: 'PHOTOBOOTH · GALAXY GALLERY', content: box, wide: true });

  let busy = false;
  shootBtn.addEventListener('click', () => {
    if (busy) return; busy = true; shootBtn.style.opacity = '0.55';
    let n = 3;
    status.textContent = 'Bersiap… ' + n;
    const countdown = () => {
      if (!box.isConnected || !ui.isModalOpen()) { busy = false; return; }
      n -= 1;
      if (n === 1) posePhotoPlayer();
      if (n > 0) { status.textContent = 'Bersiap… ' + n; setTimeout(countdown, 850); return; }
      status.textContent = 'Senyum! ✦';
      posePhotoPlayer();
      const url = takeGalaxyPhoto();
      previewWrap.classList.remove('hidden');
      previewWrap.innerHTML = `
        <p class="text-[10px] tracking-[0.25em] uppercase text-[#cbb98a] mt-1">Hasil foto</p>
        ${url ? `<img alt="Foto photobooth Astravia" src="${url}" class="mt-2 w-full rounded-xl border border-[#e8c46a]/40" />` : '<p class="text-xs text-[#9aa0b8]">Foto gagal diambil.</p>'}
        <div class="flex flex-wrap gap-2 mt-3">
          ${url ? `<a class="btn-gold" download="astravia-photobooth-${Date.now()}.jpg" href="${url}">⬇ Unduh Foto</a>` : ''}
          <button class="btn-soft" type="button" data-shoot-again>📸 Foto Lagi</button>
        </div>
        <p class="text-[11px] text-[#9aa0b8] mt-2">Di ponsel, tekan lama gambar untuk menyimpan. Di komputer, tekan tombol unduh.</p>`;
      previewWrap.querySelector('[data-shoot-again]')?.addEventListener('click', () => {
        previewWrap.classList.add('hidden'); busy = false; shootBtn.style.opacity = ''; status.textContent = 'Siap memotret lagi.';
      });
      busy = false; shootBtn.style.opacity = '';
    };
    setTimeout(countdown, 850);
  });
}

/* ---------------- preview / studio ---------------- */
function buildPreview(cfg) {
  if (previewChar) {
    previewScene.remove(previewChar.group);
    previewChar.dispose && previewChar.dispose();
  }
  previewChar = createCharacter(cfg);
  previewScene.add(previewChar.group);
  previewChar.group.position.set(0, 0, 0);
  previewAnim = 'idle'; previewAnimTime = 0;
}
/* frame the avatar inside the empty space left by the CC panels */
function framePreview() {
  const fov = 45;
  previewCamera.fov = fov;
  previewCamera.updateProjectionMatrix();
  const stage = document.getElementById('ccPreview');
  const rect = stage ? stage.getBoundingClientRect() : null;
  const W = window.innerWidth, H = window.innerHeight;
  const valid = rect && rect.height > 110 && rect.width > 100;
  const top = valid ? rect.top : H * 0.08;
  const stageH = valid ? rect.height : H * 0.42;
  const stageW = valid ? rect.width : W;
  const left = valid ? rect.left : 0;
  const short = H < 560;
  const compact = W <= 767 || short;
  /* measure the real avatar box so every body type stays fully visible */
  let charH = 1.9, charMid = 0.95;
  if (previewChar) {
    const box = new THREE.Box3().setFromObject(previewChar.group);
    if (!box.isEmpty()) {
      charH = Math.max(1.4, box.max.y - box.min.y);
      charMid = (box.max.y + box.min.y) / 2;
    }
  }
  /* leave room for the animation buttons that float over the stage */
  const animBar = document.getElementById('ccAnimBar');
  const barBottom = animBar ? animBar.getBoundingClientRect().bottom : top;
  const padTop = Math.max(0, Math.min(stageH * 0.4, barBottom - top + 6));
  const avail = Math.max(90, stageH - padTop);
  const span = Math.max(60, avail * (short ? 0.58 : compact ? 0.68 : 0.78));
  const dist = (charH * H) / (2 * Math.tan((fov * Math.PI) / 360) * span);
  const worldHalf = dist * Math.tan((fov * Math.PI) / 360);
  /* keep the middle of the body at the middle of the free stage area */
  const centerCss = top + padTop + avail * 0.56;
  const ty = charMid - ((H / 2 - centerCss) / H) * (2 * worldHalf);
  const tx = ((W / 2 - (left + stageW / 2)) / W) * (2 * worldHalf * (W / H));
  previewCamera.position.set(tx, charMid + 0.25, dist);
  previewControls.target.set(tx, ty, 0);
  /* a short stage needs a longer camera pull-back, so lift the zoom-out limit */
  previewControls.maxDistance = Math.max(12, dist + 2);
  previewControls.update();
}
function openStudio() {
  if (!state.character) return;
  mode = 'preview';
  ui.closeModal();
  ui.closeDialog();
  ui.showHUD(false);
  ui.prompt('', false);
  buildPreview(state.character);
  studio.open(state.character, 'studio', state.inventory || []);
  requestAnimationFrame(framePreview);
}

/* ---------------- HUD panels ---------------- */
function avatarPanel() {
  const c = state.character || {};
  const isHybrid = c.type === 'hybrid';
  const isSpirit = c.type === 'spirit';
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const card = document.createElement('div');
  card.className = 'glass rounded-xl p-4 flex items-center gap-4';
  card.innerHTML = `
    <div class="text-4xl">${isSpirit ? '✦' : isHybrid ? '❦' : '◍'}</div>
    <div class="flex-1">
      <p class="text-[10px] tracking-[0.25em] uppercase text-[#cbb98a]">Avatar Card · ASTRAVIA</p>
      <p class="title-font text-xl">${escapeHtml(displayName())}</p>
      <p class="text-xs text-[#9aa0b8]">${isSpirit ? 'Roh Bulan Astral' : isHybrid ? 'Hybrid Astral · ' + (SPECIES[c.species]?.name || '') : 'Human'} · ${c.outfit || 'casual'}${isDeveloper() ? ' · Developer' : ''}</p>
    </div>
    <div class="text-right"><p class="text-[10px] text-[#cbb98a] uppercase tracking-[0.2em]">Koin</p><p class="gold text-lg">${state.coins}</p></div>`;
  box.appendChild(card);
  const actions = document.createElement('div');
  actions.className = 'flex flex-wrap gap-2';
  [['Ubah Penampilan', () => openStudio()],
  ['Coba Animasi', () => { player.play('dance', 4); ui.closeModal(); ui.toast('Menari sebentar ✦'); }],
  ['Lihat Statistik', () => statPanel()],
  ['Ganti Kata Sandi', () => changePasswordPanel()]
  ].forEach(([label, fn], i) => {
    const b = document.createElement('button');
    b.className = i === 0 ? 'btn-gold' : 'btn-soft';
    b.textContent = label;
    b.addEventListener('click', () => { ui.closeModal(); setTimeout(fn, 120); });
    actions.appendChild(b);
  });
  box.appendChild(actions);
  const info = document.createElement('div');
  info.className = 'card-item text-xs text-[#9aa0b8] leading-relaxed';
  info.innerHTML = 'Character Studio ada di dalam Mini Mall, tetapi bisa dibuka dari mana saja. Perubahan tipe karakter tidak menghapus nama, koin, inventaris, atau progres.';
  box.appendChild(info);
  ui.modal({ title: 'AVATAR', content: box });
}

function statPanel() {
  const s = store.getState();
  const box = document.createElement('div');
  box.className = 'grid grid-cols-2 gap-2';
  const stats = [
    ['Koin', s.coins], ['Harapan', (s.wishes || []).length], ['Harapan tercapai', (s.wishes || []).filter(w => w.done).length],
    ['Modul selesai', (s.quizDone || []).length + '/6'], ['Shift kerja', s.shifts || 0],
    ['Meteor ditemukan', (s.meteorFound || []).length + '/4'], ['Total koin didapat', s.totals?.coinsEarned || 0],
    ['Pencapaian', (s.achievements || []).length]
  ];
  stats.forEach(([k, v]) => {
    const d = document.createElement('div');
    d.className = 'card-item';
    d.innerHTML = `<p class="text-[10px] uppercase tracking-[0.2em] text-[#cbb98a]">${k}</p><p class="text-xl mt-1">${v}</p>`;
    box.appendChild(d);
  });
  const ach = document.createElement('div');
  ach.className = 'mt-3 space-y-1';
  ach.innerHTML = '<p class="text-[10px] uppercase tracking-[0.2em] text-[#cbb98a] mb-1">Pencapaian</p>' +
    ((s.achievements || []).length ? s.achievements.map(a => `<p class="text-xs">✦ ${escapeHtml(a.label)}</p>`).join('') : '<p class="text-xs text-[#9aa0b8]">Belum ada pencapaian.</p>');
  box.appendChild(ach);
  ui.modal({ title: 'STATISTIK & PENCAPAIAN', content: box });
}

function inventoryPanel() {
  const s = store.getState();
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const items = [];
  (s.inventory || []).forEach((id) => {
    const cat = store.CATALOG.find((c) => c.id === id);
    if (cat) items.push({ icon: cat.icon, name: cat.name, kind: cat.kind });
    const out = store.OUTFITS.find((o) => o.id === id);
    if (out) items.push({ icon: '👗', name: out.name, kind: 'outfit' });
  });
  (s.cafeItems || []).forEach((c) => items.push({ icon: '☕', name: c.name, kind: 'hidangan' }));
  (s.kitchenItems || []).forEach((k) => items.push({ icon: k.icon || '🥬', name: k.name, kind: 'bahan dapur' }));
  if (!items.length) items.push({ icon: '✦', name: 'Belum ada barang', kind: 'Kunjungi toko, café, atau Nebula Market' });
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-2 md:grid-cols-3 gap-2';
  items.forEach((it) => {
    const d = document.createElement('div');
    d.className = 'card-item';
    d.innerHTML = `<div class="text-2xl">${it.icon}</div><p class="text-sm mt-1">${escapeHtml(it.name)}</p><p class="text-[10px] text-[#9aa0b8]">${it.kind}</p>`;
    grid.appendChild(d);
  });
  box.appendChild(grid);
  const b = document.createElement('button');
  b.className = 'btn-gold';
  b.textContent = 'Buka Toko';
  b.addEventListener('click', () => { ui.closeModal(); activities.openShop(); });
  box.appendChild(b);
  ui.modal({ title: 'INVENTARIS', content: box });
}

function emotePanel() {
  const emotes = [
    { emoji: '👋', label: 'Salam' }, { emoji: '✨', label: 'Semangat' },
    { emoji: '⭐', label: 'Bintang' }, { emoji: '😊', label: 'Senyum' }
  ];
  const box = document.createElement('div');
  box.className = 'space-y-3';
  box.innerHTML = '<p class="text-xs text-[#cbb98a]">Pilih emote. Gelembung percakapan muncul di atas avatarmu.</p>';
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-2 sm:grid-cols-4 gap-2';
  emotes.forEach((e) => {
    const b = document.createElement('button');
    b.className = 'card-item text-center py-4';
    b.innerHTML = `<div class="text-3xl">${e.emoji}</div><p class="text-xs mt-2">${e.label}</p>`;
    b.addEventListener('click', () => { sendEmote(e); ui.closeModal(); });
    grid.appendChild(b);
  });
  box.appendChild(grid);
  ui.modal({ title: 'EMOTE', content: box });
}
function sendEmote(e) {
  if (!player) return;
  player.play('wave', 1.8);
  showBubble(player.character, `${e.emoji} ${e.label}`, 3);
  net.sendEmote(e.label);
  /* bots around react */
  const near = bots.filter((b) => b.loc === currentLoc).slice(0, 2);
  near.forEach((b, i) => {
    setTimeout(() => {
      const replies = ['Halo!', 'Semangat!', '✦', 'Senyum'];
      showBubble(b.char, '✦ ' + pick(replies), 2.6);
      b.pause = 2;
    }, 900 + i * 900);
  });
  addAchievement('emote_first', 'Mengirim emote pertama');
}

function multiplayerPanel() {
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const wrap = document.createElement('div');
  wrap.className = 'glass rounded-xl p-4 space-y-2';
  const cfg = net.config();
  wrap.innerHTML = `
    <p class="text-[10px] tracking-[0.25em] uppercase text-[#cbb98a]">Mode Mabar</p>
    <p class="title-font text-lg">${net.connected ? 'Online — Realtime' : 'Mode Lokal'}</p>
    <p class="text-xs text-[#9aa0b8] leading-relaxed">${net.connected
      ? 'Kamu terhubung. Posisi dan emote dibagikan lewat Supabase Realtime.'
      : 'NPC bot aktif di kota. Untuk bermain dengan teman, isi URL dan anon key Supabase di bawah.'}</p>`;
  box.appendChild(wrap);

  const form = document.createElement('div');
  form.className = 'space-y-2';
  form.innerHTML = `<input id="mpUrl" class="w-full rounded-xl bg-black/30 border border-[#e8c46a]/25 px-3 py-2 text-xs" placeholder="https://xxxx.supabase.co" value="${cfg ? escapeHtml(cfg.url) : ''}" />
    <input id="mpKey" class="w-full rounded-xl bg-black/30 border border-[#e8c46a]/25 px-3 py-2 text-xs" placeholder="anon key" value="${cfg ? escapeHtml(cfg.key) : ''}" />`;
  box.appendChild(form);

  const row = document.createElement('div');
  row.className = 'flex flex-wrap gap-2';
  const connect = document.createElement('button');
  connect.className = 'btn-gold';
  connect.textContent = net.connected ? 'Putuskan' : 'Hubungkan';
  connect.addEventListener('click', async () => {
    if (net.connected) { net.disconnect(); ui.toast('Koneksi mabar diputus.'); multiplayerPanel(); return; }
    const url = document.querySelector('#mpUrl')?.value.trim();
    const key = document.querySelector('#mpKey')?.value.trim();
    if (!url || !key) { ui.toast('Isi URL dan anon key Supabase. Tanpa itu, mode lokal tetap aktif.'); return; }
    net.saveConfig(url, key);
    connect.textContent = 'Menghubungkan…';
    const res = await net.connect(displayName());
    if (res.ok) { ui.toast('Terhubung ke ruang ASTRAVIA.'); multiplayerPanel(); }
    else { ui.toast('Koneksi gagal. Periksa URL/Key. Mode lokal tetap aktif.'); connect.textContent = 'Hubungkan'; }
  });
  row.appendChild(connect);
  const localNote = document.createElement('p');
  localNote.className = 'text-[11px] text-[#9aa0b8] self-center';
  localNote.textContent = `NPC aktif: ${bots.filter(b => b.loc === currentLoc).length} di lokasi ini · ${bots.length} di seluruh dunia`;
  row.appendChild(localNote);
  box.appendChild(row);

  const list = document.createElement('div');
  list.className = 'card-item text-xs text-[#9aa0b8]';
  list.innerHTML = '<p class="gold text-sm mb-1">Pemain di sekitar</p>' +
    bots.filter(b => b.loc === currentLoc).map(b => `<p>◍ ${escapeHtml(b.name)} · ${escapeHtml(b.role)}</p>`).join('') +
    (remotes.size ? `<p class="mt-2 gold">Online: ${[...remotes.values()].map(r => escapeHtml(r.name)).join(', ')}</p>` : '');
  box.appendChild(list);
  ui.modal({ title: 'MABAR', content: box });
}

async function shareScreen() {
  if (!navigator.mediaDevices?.getDisplayMedia) { ui.toast('Browser ini tidak mendukung berbagi layar.'); return; }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const v = document.createElement('video');
    v.srcObject = stream; v.autoplay = true; v.muted = true; v.playsInline = true;
    v.style.cssText = 'position:fixed;bottom:12px;right:12px;width:220px;max-width:40vw;border:2px solid #e8c46a;border-radius:10px;z-index:60;background:#000;';
    document.body.append(v);
    const track = stream.getVideoTracks()[0];
    if (track) track.addEventListener('ended', () => { v.remove(); ui.toast('Berbagi layar dihentikan.'); });
    ui.toast('Layar sedang ditangkap. Bagikan stream ini lewat Zoom/Meet/WhatsApp Web atau cast ke TV.');
  } catch (e) {
    ui.toast('Gagal membagikan layar: ' + ((e && (e.message || e.name)) || 'Tidak diketahui'));
  }
}

function vrStart() {
  if (!vr) return;
  if (vr.active) { vr.end(); return; }
  if (mode !== 'game' || !player) { ui.toast('Masuk ke dunia dulu sebelum mengaktifkan VR.'); return; }
  /* on desktop Chrome (no WebXR headset) fall back to a screen-based VR
     preview so the 3D world can still be explored in first person */
  if (!vr.supported) {
    toggleDesktopVr();
    return;
  }
  /* try to enter VR right inside the tap: Quest Browser needs the user
     gesture for the session request. Show the guide only when it fails. */
  Promise.resolve(vr.start()).then((ok) => { if (!ok) { toggleDesktopVr(); } });
}

function toggleDesktopVr() {
  if (mode !== 'game' || !player) { ui.toast('Masuk ke dunia dulu sebelum mengaktifkan VR.'); return; }
  if (freeLook) setFreeLook(false, true);
  if (desktopVr) {
    desktopVr = false;
    player.character.setFirstPerson?.(false);
    if (nameLabel) nameLabel.visible = true;
    player.group.visible = true;
    controls.enabled = true;
    try { document.exitPointerLock(); } catch { /* ignore */ }
    try { resetCamera([player.pos.x, player.pos.y, player.pos.z]); } catch { /* ignore */ }
    ui.toast('Mode layar VR selesai.');
    return;
  }
  desktopVr = true;
  /* first-person preview of the VR body: hands and feet stay visible,
     only the avatar's head and floating name tag are hidden */
  player.group.visible = true;
  player.character.setFirstPerson?.(true);
  if (nameLabel) nameLabel.visible = false;
  controls.enabled = false;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dvrYaw = Math.atan2(-dir.x, -dir.z);
  dvrPitch = 0;
  freeLookDrag = false;
  try {
    const lock = renderer.domElement.requestPointerLock();
    if (lock && typeof lock.catch === 'function') lock.catch(() => {});
  } catch { /* ignore: drag look still works */ }
  ui.toast('Mode layar VR aktif. Tubuh, tangan, dan kaki terlihat. Gerakkan atau seret mouse untuk melihat, WASD berjalan, Esc keluar.');
}

function vrPanel() {
  const box = document.createElement('div');
  box.className = 'space-y-3 text-sm leading-relaxed';
  const dev = vr?.device || vrDeviceLabel();
  const supported = !!vr?.supported;
  const inGame = mode === 'game' && !!player;
  box.innerHTML = `
    <div class="card-item"><p class="gold text-sm mb-1">Status perangkat</p>
      <p class="text-xs text-[#cbb98a]">Perangkat terdeteksi: <b>${escapeHtml(dev)}</b></p>
      <p class="text-xs text-[#cbb98a] mt-1">WebXR (mode VR): <b>${supported ? 'didukung di browser ini' : 'belum terdeteksi di browser ini'}</b></p>
      ${vr?.lastError ? `<p class="text-xs text-[#e8a46a] mt-1">Kendala terakhir: ${escapeHtml(vr.lastError)}</p>` : ''}
    </div>
    <div class="card-item"><p class="gold text-sm mb-1">Cara masuk ruang virtual</p>
      <ol class="text-xs text-[#cbb98a] list-decimal pl-4 space-y-1">
        <li>Nyalakan Quest 2 dan sambungkan ke Wi-Fi.</li>
        <li>Buka <b>Meta Quest Browser</b>, lalu buka: <span class="text-[#e8c46a]">https://ratudigiverse-svg.github.io/Astravia/</span></li>
        <li>Buat akun atau masuk di headset, lalu buat karakter sampai berada di kota.</li>
        <li>Tekan tombol <b>🥽 VR</b> di pojok kanan atas. Mode VR langsung aktif penuh tanpa panel perantara.</li>
        <li>Di dalam headset, pakai controller Quest 2. Layar ini langsung menjadi cermin VR: menampilkan pandangan yang sama dengan headset secara sinkron, lengkap dengan lokasi, nama, dan jam.</li>
      </ol>
    </div>
    <div class="card-item"><p class="gold text-sm mb-1">Tubuh & gerak bebas</p>
      <p class="text-xs text-[#cbb98a]">Di VR kamu menjadi avatarmu sendiri: tangan dan kaki terlihat dari dalam, dan keduanya bergerak saat berjalan atau berlari. Kepala dan dada avatar disembunyikan agar tidak menghalangi pandangan.</p>
      <p class="text-xs text-[#cbb98a] mt-1">Tidak ada batas area roomscale dari aplikasi. Stick kiri membawamu berjalan bebas ke seluruh Astravia tanpa terikat ukuran ruangan, dan langkah fisik di sekitar headset membuat tubuh avatar ikut bergerak bersama kepalamu.</p>
    </div>
    <div class="card-item"><p class="gold text-sm mb-1">Kontrol controller Quest 2</p>
      <p class="text-xs text-[#cbb98a]">Stick kiri: jalan bebas · Stick kanan: putar arah pandang 360° secara halus · Kepala: lihat langit dan tanah bebas · Trigger: aksi atau lanjut dialog · A/X: lompat · B/Y: lari atau tutup panel · Tekan stick: lari · Grip kiri: pindah lokasi · Grip kanan: reset arah.</p>
    </div>
    <div class="card-item"><p class="gold text-sm mb-1">Sinkronisasi real-time</p>
      <p class="text-xs text-[#cbb98a]">Saat VR aktif, posisi pemain, avatar, nama, emote, dan aktivitas tetap dikirim ke ruang multiplayer yang sama. Pemain lain di HP/PC melihat avatarmu bergerak seperti biasa, dan kamu melihat mereka di dalam VR.</p>
    </div>
    <div class="card-item"><p class="gold text-sm mb-1">Mode layar (Chrome tab)</p>
      <p class="text-xs text-[#cbb98a]">Kalau tidak punya headset, tekan tombol <b>🥽 VR</b> di kanan atas untuk masuk mode layar VR: tampilan orang pertama dengan tangan dan kaki terlihat, mouse untuk melihat, WASD untuk berjalan, Esc untuk keluar.</p>
    </div>
    <div class="card-item"><p class="gold text-sm mb-1">Bagikan tampilan VR</p>
      <p class="text-xs text-[#cbb98a]">Saat mode VR aktif, layar ini otomatis menjadi cermin VR yang sinkron dengan pandangan headset. Tekan tombol di bawah untuk menangkap layar/tab ini, lalu bagikan lewat Zoom/Meet/WhatsApp Web atau cast ke TV agar orang lain melihat apa yang Anda lihat.</p>
      <button id="vrShareBtn" class="btn-soft w-full mt-2">📺 Bagikan Layar VR</button>
      <button id="vrFsBtn" class="btn-soft w-full mt-2">⛶ Layar Penuh</button>
    </div>
    ${inGame ? '<button id="vrGoBtn" class="btn-gold w-full">🥽 Masuk Mode VR Sekarang</button>' : '<p class="text-xs text-[#9aa0b8]">Masuk ke dunia dulu, lalu tekan tombol ini untuk langsung masuk ruang virtual.</p>'}`;
  ui.modal({ title: 'MODE VR — META QUEST 2', content: box, wide: false });
  document.getElementById('vrGoBtn')?.addEventListener('click', () => {
    ui.closeModal();
    /* call start() directly in the click so the browser keeps the gesture */
    Promise.resolve(vr?.start()).then((ok) => { if (!ok) vrPanel(); });
  });
  document.getElementById('vrShareBtn')?.addEventListener('click', () => { shareScreen(); });
  document.getElementById('vrFsBtn')?.addEventListener('click', () => { enterFullscreen(); });
}

/* ---------- pandangan bebas 360° (orang pertama, lihat langit & tanah) ---------- */
function setFreeLook(on, silent) {
  on = !!on;
  if (on) {
    if (mode !== 'game' || !player) { if (!silent) ui.toast('Masuk ke dunia dulu sebelum memakai pandangan 360°.'); return; }
    if (vr?.active) { if (!silent) ui.toast('Matikan mode VR dulu sebelum memakai pandangan 360°.'); return; }
    if (desktopVr) toggleDesktopVr();
  }
  if (on === freeLook) return;
  freeLook = on;
  const btn = $('#rot360Btn');
  if (btn) btn.classList.toggle('on', on);
  if (on) {
    freeLookWasLocked = false;
    freeLookDrag = false;
    player.group.visible = true;
    player.character.setFirstPerson?.(true);
    if (nameLabel) nameLabel.visible = false;
    controls.enabled = false;
    /* start from the current view direction so the view does not jump */
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dvrYaw = Math.atan2(-dir.x, -dir.z);
    dvrPitch = Math.asin(Math.max(-1, Math.min(1, dir.y)));
    try {
      const lock = renderer.domElement.requestPointerLock();
      /* some browsers reject the promise instead of firing pointerlockerror;
         the mode stays active and the drag fallback takes over */
      if (lock && typeof lock.catch === 'function') lock.catch(() => { freeLookWasLocked = false; });
    } catch { /* ignore: drag fallback still works */ }
    if (!silent) ui.toast('Pandangan 360° aktif. Gerakkan mouse untuk melihat langit dan tanah, WASD berjalan, Esc keluar.');
  } else {
    freeLookDrag = false;
    freeLookWasLocked = false;
    player.character.setFirstPerson?.(false);
    if (nameLabel) nameLabel.visible = true;
    player.group.visible = true;
    controls.enabled = true;
    try { if (document.pointerLockElement === renderer.domElement) document.exitPointerLock(); } catch { /* ignore */ }
    try { resetCamera([player.pos.x, player.pos.y, player.pos.z]); } catch { /* ignore */ }
    if (!silent) ui.toast('Pandangan 360° selesai.');
  }
}
function toggleFreeLook() { setFreeLook(!freeLook); }

function helpPanel() {
  const box = document.createElement('div');
  box.className = 'space-y-3 text-sm leading-relaxed';
  box.innerHTML = `
    <div class="card-item"><p class="gold text-sm mb-1">Kontrol</p>
      <p class="text-xs text-[#cbb98a]">WASD / panah: bergerak · Shift: berlari · Space: lompat · E: interaksi · Mouse (seret): putar kamera 360° ke segala arah · Scroll: zoom.</p>
      <p class="text-xs text-[#cbb98a] mt-1">Tombol 👁 360° di kanan atas: mode pandangan bebas orang pertama. Gerakkan mouse untuk menoleh ke segala arah 360° dan mendongak atau menunduk sampai melihat langit dan tanah. WASD tetap berjalan. Tekan Esc untuk keluar. Di mode VR juga bisa: mouse di layar VR, kepala dan stick kanan di headset.</p>
      <p class="text-xs text-[#cbb98a] mt-1">Lari memakai stamina. Bar ⚡ di kiri atas menunjukkan sisa stamina.</p>
      <p class="text-xs text-[#cbb98a] mt-1">Di layar sentuh: joystick kiri, tombol Aksi, Lari & Lompat di kanan.</p>
      <p class="text-xs text-[#cbb98a] mt-1">Meta Quest 2 / VR: tombol 🥽 VR di kanan atas. Kamu melihat tubuh, tangan, dan kaki sendiri. Stick kiri jalan bebas tanpa batas roomscale, stick kanan putar, Trigger aksi, A/X lompat, B/Y lari, Grip kiri pindah lokasi, Grip kanan reset arah.</p></div>
    <div class="card-item"><p class="gold text-sm mb-1">Quick Travel</p><p class="text-xs text-[#cbb98a]">Gunakan bar di bawah untuk berpindah lokasi dengan cepat.</p></div>
    <div class="card-item"><p class="gold text-sm mb-1">Aktivitas</p><p class="text-xs text-[#cbb98a]">Tulis harapan di StarWish, jelajahi AstroWalk, masuk ke tiga buku cerita, ikuti kuis Digital Learning, bekerja shift di café atau mall, dan kunjungi Character Studio.</p></div>
    <div class="card-item"><p class="gold text-sm mb-1">Menyimpan</p><p class="text-xs text-[#cbb98a]">Semua progres, koin, inventaris, karakter, harapan, dan pencapaian tersimpan otomatis di browser (localStorage).</p></div>
    <div class="flex gap-2 flex-wrap"><button id="helpMap" class="btn-soft">Peta Kota</button><button id="helpReset" class="btn-soft">Reset Progres</button></div>`;
  ui.modal({ title: 'BANTUAN', content: box, wide: false });
  document.getElementById('helpMap')?.addEventListener('click', () => { ui.closeModal(); showMap(); });
  document.getElementById('helpReset')?.addEventListener('click', () => {
    if (confirm('Reset semua progres ASTRAVIA? Karakter, koin, dan inventaris akan dihapus.')) {
      store.resetProgress(); location.reload();
    }
  });
}

function showMap() {
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const map = document.createElement('div');
  map.className = 'rounded-xl overflow-hidden border border-[#e8c46a]/30';
  map.style.cssText = 'background:radial-gradient(circle at 50% 40%, #222b52, #0d1428 75%); min-height:280px; position:relative;';
  map.innerHTML = `
    <div style="position:absolute;left:50%;top:8%;transform:translateX(-50%);width:34%;height:20%;border:1px solid rgba(232,196,106,.5);border-radius:10px;background:rgba(247,241,228,.1);display:grid;place-items:center;font-size:11px;color:#e8c46a">PERPUSTAKAAN</div>
    <div style="position:absolute;left:6%;top:44%;width:24%;height:18%;border:1px solid rgba(232,196,106,.4);border-radius:10px;background:rgba(217,167,199,.12);display:grid;place-items:center;font-size:11px">CAFÉ</div>
    <div style="position:absolute;right:6%;top:44%;width:24%;height:18%;border:1px solid rgba(232,196,106,.4);border-radius:10px;background:rgba(143,123,214,.12);display:grid;place-items:center;font-size:11px">MALL</div>
    <div style="position:absolute;left:50%;bottom:6%;transform:translateX(-50%);width:30%;height:16%;border:1px solid rgba(232,196,106,.4);border-radius:10px;background:rgba(127,185,174,.12);display:grid;place-items:center;font-size:11px">OUTDOOR</div>
    <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;border:1px solid #e8c46a;display:grid;place-items:center;color:#e8c46a;font-size:18px">✦</div>`;
  box.appendChild(map);
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-2 md:grid-cols-3 gap-2';
  [['city', 'Kota'], ['library', 'Perpustakaan'], ['cafe', 'Cozy Café'], ['mall', 'Mini Mall'], ['outdoor', 'Outdoor Learning'], ['moon', 'Moonwalk'], ['aurora', 'Kota Aurora (kereta)'], ['station', 'Stasiun Kereta']].forEach(([id, name]) => {
    const b = document.createElement('button');
    b.className = 'btn-soft';
    b.textContent = name;
    b.addEventListener('click', () => { ui.closeModal(); player.play('wave', 1); goto(id); });
    grid.appendChild(b);
  });
  box.appendChild(grid);
  ui.modal({ title: 'PETA ASTRAVIA', content: box, wide: true });
}

/* ---------------- satu dunia: ruang bersama + obrolan + video bersama ---------------- */
let roomStarted = false;
function chatStatus(t) { const el = $('#chatStatus'); if (el) el.textContent = t; }

/* ---------------- musik latar Astravia (dibuat dari kode, tanpa file mp3) ---------------- */
let musicCtx = null, musicGain = null, musicTimer = null, musicOn = false, musicStep = 0;
function musicEnsure() {
  if (musicCtx) return true;
  try {
    musicCtx = new (window.AudioContext || window.webkitAudioContext)();
    musicGain = musicCtx.createGain();
    musicGain.gain.value = 0.5;
    musicGain.connect(musicCtx.destination);
    return true;
  } catch { return false; }
}
function musicNote(freq, t0, dur, vol, type) {
  const o = musicCtx.createOscillator(), g = musicCtx.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(musicGain);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
const MUSIC_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const MUSIC_MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];
function musicTick() {
  if (!musicOn || !musicCtx) return;
  const t0 = musicCtx.currentTime + 0.05;
  const i = musicStep % MUSIC_MELODY.length;
  const n = MUSIC_MELODY[i];
  if (n >= 0) musicNote(MUSIC_SCALE[n], t0, 1.8, 0.16, 'sine');
  if (i % 4 === 0) musicNote(MUSIC_SCALE[0] / 2, t0, 3.2, 0.09, 'triangle');
  if (i % 8 === 4) musicNote(MUSIC_SCALE[3] / 2, t0, 3.2, 0.07, 'triangle');
  musicStep++;
}
function setMusic(on, silent) {
  const btn = $('#musicBtn'), icon = $('#musicIcon');
  if (on) {
    if (!musicEnsure()) { if (!silent) ui.toast('Musik tidak bisa diputar di perangkat ini.'); return; }
    musicCtx.resume().catch(() => {});
    musicOn = true;
    if (!musicTimer) musicTimer = setInterval(musicTick, 900);
    musicTick();
  } else {
    musicOn = false;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }
  if (icon) icon.textContent = on ? '🔊' : '🔇';
  if (btn) btn.classList.toggle('on', on);
  try { localStorage.setItem('astravia.music', on ? '1' : '0'); } catch {}
}
function bindMusicBtn() {
  const btn = $('#musicBtn');
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    setMusic(!musicOn);
    if (!musicOn) ui.toast('Musik mati.');
  });
}
function maybeAutoMusic() {
  bindMusicBtn();
  try {
    const pref = localStorage.getItem('astravia.music');
    if (pref === '1') setMusic(true, true);
  } catch {}
}

/* ---------------- voice chat (modul js/voice.js) ---------------- */
const voice = createVoice({ net, chatStatus, toast: (t) => ui.toast(t) });
function chatEscape(t) { return String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function chatAdd(p, mine) {
  const log = $('#chatLog'); if (!log || !p) return;
  log.classList.remove('hidden'); log.classList.add('show');
  const div = document.createElement('div');
  div.className = 'chat-msg' + (mine ? ' me' : '');
  const dev = p.role === 'developer' ? '<span class="dev">Astra Develop</span>' : '';
  div.innerHTML = `<b>${chatEscape(p.name || 'Pemain')}</b>${dev}<div>${chatEscape(p.text || '')}</div>`;
  log.appendChild(div);
  while (log.children.length > 40) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
function bindChatBox() {
  const inp = $('#chatInput'), btn = $('#chatSend');
  if (!inp || inp.dataset.bound) return; inp.dataset.bound = '1';
  ['keydown', 'keyup', 'pointerdown'].forEach((ev) => inp.addEventListener(ev, (e) => e.stopPropagation()));
  const send = () => {
    const p = net.sendChat(inp.value);
    if (!p) return;
    inp.value = '';
    chatAdd(p, true);
    if (player?.character) showBubble(player.character, p.text, 3.5);
    try { inp.blur(); } catch { /* ignore */ }
  };
  let sentAt = 0;
  btn?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const n = performance.now(); if (n - sentAt < 500) return; sentAt = n; send(); });
  btn?.addEventListener('click', send);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
}
function presenceCount(list) {
  const online = Array.isArray(list) ? list.length : 0;
  chatStatus(net.connected
    ? `✦ Satu dunia — ${online} pemain online bersama bots di kota. Tulis pesan di bawah.`
    : 'Mode lokal di perangkat ini. Pemain lain dari link yang sama akan bertemu di sini saat ruang online terhubung.');
}
function startSharedRoom() {
  bindChatBox();
  if (roomStarted) { net.name = displayName(); net.role = state.role || 'explorer'; return; }
  roomStarted = true;
  bindChatBox();
  net.on('chat', (p) => {
    chatAdd(p, false);
    const r = remotes.get(p.id);
    if (r) showBubble(r.char, p.text, 3.5);
  });
  net.on('presence', (list) => {
    presenceCount(list);
    (list || []).forEach((m) => {
      if (!m?.id || remotes.has(m.id)) return;
      const at = net.lastPos?.get(m.id) || m;
      const r = remoteAvatar({ id: m.id, name: m.name, role: m.role, loc: 'city', x: typeof at?.x === 'number' ? at.x : 0, z: typeof at?.z === 'number' ? at.z : 13 });
      r.last = Date.now();
    });
  });
  net.on('video', (p) => applySharedVideo(p, false));
  net.on('voice', (p) => { voice.handle(p); });
  voice.bind();
  maybeAutoMusic();
  net.connect(displayName(), state.role || 'explorer').then((res) => {
    if (res?.ok) {
      chatStatus('✦ Menghubungkan ke satu dunia ASTRAVIA… semua pemain dari link ini berkumpul di kota yang sama.');
      setTimeout(() => presenceCount([...(net.peers?.values?.() || [])]), 2500);
      setTimeout(() => { try { if (isDeveloper()) net.sendVideo({ id: ytGetCurrent().id, title: ytGetCurrent().title, playing: true, role: 'developer', dev: true, at: Date.now() }); } catch { /* ignore */ } }, 900);
    } else {
      chatStatus('Mode lokal di perangkat ini. Pemain lain dari link yang sama akan bertemu di sini saat ruang online terhubung.');
    }
  }).catch(() => chatStatus('Mode lokal di perangkat ini.'));
}
function applySharedVideo(p, broadcastIt) {
  if (!p) return;
  const vid = youtubeIdFrom(p.vid || p.videoId || p.id); if (!vid) return;
  const fromRole = p.from && typeof net.peers?.get === 'function' ? net.peers.get(p.from)?.role : null;
  const isDev = (p.role === 'developer') || fromRole === 'developer' || (p.dev === true && (p.role === 'developer' || fromRole === 'developer' || p.fromName === 'Astra Develop'));
  if (!isDev) return;
  const next = { id: vid, title: p.title || 'ASTRAVIA — Video Kota', playing: p.playing !== false, role: 'developer' };
  ytLastShared = { ...next, at: Date.now() };
  ytSetCurrent(next);
  ytRefreshOwnerPanel();
  ytRepaintCityScreen(next);
  if (broadcastIt) { try { net.sendVideo({ id: next.id, title: next.title, playing: true, role: 'developer', dev: true, at: Date.now() }); } catch { /* ignore */ } }
}
function ytRepaintCityScreen(video) {
  try {
    const grp = world?.locations?.city?.userData?.youtubeScreen || world?.locations?.city?.userData?.ytScreenGroup;
    if (!grp?.userData) return;
    grp.userData.videoTitle = video?.title || grp.userData.videoTitle;
    const tex = grp.userData.faceTex, cvs = grp.userData.faceCanvas;
    if (!tex || !cvs) return;
    const x = cvs.getContext('2d'); if (!x) return;
    const g = x.createLinearGradient(0, 0, 0, 576);
    g.addColorStop(0, '#232a52'); g.addColorStop(0.55, '#141c38'); g.addColorStop(1, '#0d1428');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
    x.fillStyle = '#e8c46a'; x.font = '600 34px system-ui, sans-serif'; x.textAlign = 'left';
    x.fillText('▶ SEDANG DIPUTAR DI LAYAR KOTA', 64, 96);
    x.fillStyle = '#f7f1e4'; x.font = '600 56px Georgia, serif';
    const title = String(video?.title || 'ASTRAVIA — Video Kota').slice(0, 42);
    x.fillText(title, 64, 180, 900);
    x.fillStyle = 'rgba(247,241,228,0.85)'; x.font = '28px system-ui, sans-serif';
    x.fillText('Tekan layar / tombol Aksi untuk menonton bersama', 64, 430);
    tex.needsUpdate = true;
    /* paint the real video thumbnail (best effort, same-origin image load) */
    const vidId = video?.id;
    if (grp.userData.thumbFor !== vidId && ['aqz-KE-bpKQ','dQw4w9WgXcQ'].includes(vidId) === false) { /* default ids skip */ }
    if (vidId && typeof Image !== 'undefined' && grp.userData.thumbFor !== vidId) {
      grp.userData.thumbFor = vidId;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c2 = x.canvas;
          if (c2.width === 1024 && c2.height === 576) { x.drawImage(img, 0, 0, 1024, 576); }
          x.fillStyle = 'rgba(13,20,40,0.45)'; x.fillRect(0, 0, 1024, 150);
          x.fillStyle = '#e8c46a'; x.font = '600 34px system-ui, sans-serif'; x.textAlign = 'left';
          x.fillText('▶ SEDANG DIPUTAR DI LAYAR KOTA', 64, 96);
          x.fillStyle = '#f7f1e4'; x.font = '600 56px Georgia, serif';
          x.fillText(String(video?.title || 'ASTRAVIA — Video Kota').slice(0, 42), 64, 180, 900);
          tex.needsUpdate = true;
        } catch { /* thumbnail blocked */ }
      };
      img.onerror = () => { grp.userData.thumbFor = null; };
      img.src = `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`;
    }
  } catch { /* decorative only */ }
}

/* ---------------- remote players ---------------- */
function remoteAvatar(p) {
  if (remotes.has(p.id)) return remotes.get(p.id);
  const cfg = defaultConfig('human');
  cfg.name = p.name || 'Penjelajah';
  cfg.outfitColor = 'Silver Blue';
  const char = createCharacter(cfg);
  char.group.position.set(p.x || 0, 0, p.z || 0);
  const _lblRole = p.role === 'developer' ? 'Astra Develop' : 'Online';
  const label = makeLabel(p.name === 'Astra Develop' ? 'Astra Develop' : (p.name || 'Penjelajah'), _lblRole);
  label.position.set(0, 2.05, 0);
  char.group.add(label);
  scene.add(char.group);
  const rec = { char, name: p.name, role: p.role, loc: p.loc || 'city', target: new THREE.Vector3(p.x || 0, 0, p.z || 0), last: Date.now() };
  remotes.set(p.id, rec);
  return rec;
}
function updateRemotes(dt) {
  const now = Date.now();
  remotes.forEach((r, id) => {
    if (now - (r.last || 0) > 45000) {
      try { scene.remove(r.char.group); } catch { /* ignore */ }
      remotes.delete(id);
      return;
    }
    r.char.group.visible = (!r.loc || r.loc === currentLoc);
    const g = r.char.group;
    const dist = g.position.distanceTo(r.target);
    if (dist > 14) {
      g.position.copy(r.target);
      const rLoc = r.loc || currentLoc;
      pushOutOfSolids(g.position, g.position.y, COLLIDERS[rLoc] || [], rLoc);
    } else {
      /* walk toward the target at a human pace (cap the catch-up speed) */
      const step = Math.min(dist, Math.max(2.6, dist * 2.2) * dt);
      if (step > 0) {
        const dx = (r.target.x - g.position.x) / dist, dz = (r.target.z - g.position.z) / dist;
        g.position.x += dx * step; g.position.z += dz * step;
        /* keep remote avatars from walking through walls and buildings */
        const rLoc = r.loc || currentLoc;
        const rSolids = COLLIDERS[rLoc] || [];
        pushOutOfSolids(g.position, g.position.y, rSolids, rLoc);
        const rBounds = LOC_META[rLoc]?.bounds;
        if (rBounds) {
          g.position.x = Math.max(rBounds.minX, Math.min(rBounds.maxX, g.position.x));
          g.position.z = Math.max(rBounds.minZ, Math.min(rBounds.maxZ, g.position.z));
        }
        const face = Math.atan2(dx, dz);
        let df = face - g.rotation.y;
        while (df > Math.PI) df -= Math.PI * 2;
        while (df < -Math.PI) df += Math.PI * 2;
        g.rotation.y += df * Math.min(1, dt * 8);
      }
    }
    r.char.update(dt, { anim: dist > 0.15 ? 'walk' : 'idle' });
  });
}

/* ---------------- YouTube city screen: floating dock player, owner-only link ----------------
   The player is a small floating panel (never full-screen), so the user
   can keep walking, rotate the camera and keep using the touch buttons
   while the video keeps playing. It is driven by the YouTube IFrame API
   so play / pause / stop keep working even after shrinking the panel.

   Owner rule: the link can only be changed after entering the owner PIN.
   The PIN is created on this device the first time the owner panel is
   opened, stored hashed in localStorage, and never changed by anyone else.
   To reset a forgotten PIN, ask for a code change (OWNER_PIN_RESET in
   world.js) — that is the only way back, by design. */
const YT_OWNER_KEY = 'astravia.youtube.owner.v1';
const YT_CURRENT_KEY = 'astravia.youtube.current.v1';
let ytPlayerApi = null;
let ytApiPromise = null;
let ytCurrent = null;
let ytPlaying = false;
let ytOwnerUnlocked = false;
let ytLastShared = null;
let ytClosedByUser = false;
let ytClosedAt = 0;
function ytTapOnce(el, fn) {
  if (!el || el.dataset.ytBound) return;
  el.dataset.ytBound = '1';
  let at = 0;
  const fire = (e) => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    const now = performance.now();
    if (now - at < 500) return;
    at = now; el.__tapAt = now;
    fn(e);
  };
  el.addEventListener('pointerdown', fire);
  el.addEventListener('click', fire);
}

function ytStoredOwner() {
  try { return JSON.parse(localStorage.getItem(YT_OWNER_KEY) || 'null'); } catch { return null; }
}
function ytSaveOwner(data) {
  try { localStorage.setItem(YT_OWNER_KEY, JSON.stringify(data)); } catch { /* private mode */ }
}
async function ytHashPin(pin) {
  const data = new TextEncoder().encode('astravia-yt-owner:' + String(pin || ''));
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (const byte of data) { h ^= byte; h = Math.imul(h, 16777619); }
  return 'fnv' + (h >>> 0).toString(16);
}
function ytGetCurrent() {
  if (ytCurrent) return ytCurrent;
  try {
    const saved = JSON.parse(localStorage.getItem(YT_CURRENT_KEY) || 'null');
    if (saved && youtubeIdFrom(saved.id)) { ytCurrent = saved; return ytCurrent; }
  } catch { /* ignore */ }
  ytCurrent = { id: YOUTUBE_VIDEO.id, title: YOUTUBE_VIDEO.title || 'Layar Kota' };
  return ytCurrent;
}
function ytSetCurrent(next) {
  ytCurrent = next;
  try { localStorage.setItem(YT_CURRENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
}
function youtubeIdFrom(input) {
  const v = String(input || '').trim();
  if (!v) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
  const m = v.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
function ytSetState(text) {
  const el = $('#ytState');
  if (el) el.textContent = text;
}
function ytUpdatePlayButton() {
  const btn = $('#ytPlayPause');
  if (btn) btn.textContent = ytPlaying ? '⏸ Jeda' : '▶ Putar / Lanjut';
}
function ytEnsureApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { try { prev?.(); } catch { /* ignore */ } resolve(window.YT); };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  });
  return ytApiPromise;
}
async function ytCreatePlayer(vid, title) {
  const host = $('#ytApi');
  if (!host) return null;
  host.innerHTML = '';
  const holder = document.createElement('div');
  holder.id = 'ytApiFrame';
  host.appendChild(holder);
  await ytEnsureApi().catch(() => null);
  if (!window.YT?.Player) return null;
  return new Promise((resolve) => {
    const api = new window.YT.Player('ytApiFrame', {
      width: '100%',
      height: '100%',
      videoId: vid,
      playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1, origin: window.location.origin },
      events: {
        onReady: (e) => { ytPlaying = true; ytSetState('terputar'); ytUpdatePlayButton(); resolve(e.target); },
        onStateChange: (e) => {
          const s = window.YT?.PlayerState || {};
          if (e.data === s.PLAYING) { ytPlaying = true; ytSetState('terputar'); }
          else if (e.data === s.PAUSED) { ytPlaying = false; ytSetState('dijeda'); }
          else if (e.data === s.ENDED) { ytPlaying = false; ytSetState('selesai'); }
          else if (e.data === s.BUFFERING) { ytSetState('memuat…'); }
          ytUpdatePlayButton();
        },
        onError: () => { ytPlaying = false; ytSetState('tidak bisa diputar'); ytUpdatePlayButton(); }
      }
    });
    setTimeout(() => resolve(api), 4000);
  });
}
function ytSyncDevButton() {
  const btn = $('#ytDevBtn');
  if (!btn) return;
  const dev = isDeveloper();
  const box = $('#ytPlayer');
  const open = !!(box && !box.classList.contains('hidden'));
  btn.classList.toggle('hidden', !dev);
  btn.classList.toggle('open', open);
  btn.title = open ? 'Tutup panel YouTube' : 'Buka panel YouTube (Developer)';
}
function openCityScreen() {
  /* Visitors only watch from the big floating screen above the city.
     Only the developer (owner) gets the floating control panel. */
  if (!isDeveloper()) {
    ui.toast('✦ Video ditampilkan di layar besar kota. Panel hanya untuk Astra Develop.');
    return;
  }
  openYouTube();
}
async function openYouTube(arg) {
  if (!isDeveloper()) return;
  if (ytClosedByUser && performance.now() - ytClosedAt < 1200) return;
  const cur = ytGetCurrent();
  const want = arg && youtubeIdFrom(arg.id) ? arg : cur;
  const vid = youtubeIdFrom(want.id);
  if (!vid) { ui.toast('Video YouTube belum diatur.'); return; }
  const box = $('#ytPlayer');
  if (!box) return;
  $('#ytTitle').textContent = want.title || cur.title || YOUTUBE_VIDEO.title || 'Layar Kota';
  box.classList.remove('hidden');
  box.classList.add('flex');
  box.classList.remove('mini');
  const miniBtn = $('#ytMiniBtn');
  if (miniBtn) miniBtn.textContent = '⤓ Kecilkan';
  ytSetState('memuat…');
  try {
    if (ytPlayerApi && ytPlayerApi.getVideoData?.().video_id === vid) {
      ytPlayerApi.playVideo?.();
    } else {
      ytPlayerApi = await ytCreatePlayer(vid, want.title);
      if (!ytPlayerApi) {
        // API blocked (offline / ad-block): fall back to a plain embed iframe
        const host = $('#ytApi');
        host.innerHTML = `<iframe title="Video YouTube ASTRAVIA" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&rel=0&modestbranding=1"></iframe>`;
        ytPlayerApi = null;
        ytPlaying = true;
        ytSetState('terputar');
        ytUpdatePlayButton();
      }
    }
  } catch { ytSetState('memuat…'); }
  ytUpdatePlayButton();
  ytRefreshOwnerPanel();
  ytSyncDevButton();
}
function closeYouTube() {
  ytClosedByUser = true;
  ytClosedAt = performance.now();
  try { ytPlayerApi?.stopVideo?.(); } catch { /* ignore */ }
  try { ytPlayerApi?.destroy?.(); } catch { /* ignore */ }
  ytPlayerApi = null;
  ytPlaying = false;
  try { ytGetCurrent(); ytRepaintCityScreen(ytGetCurrent()); } catch { /* ignore */ }
  const host = $('#ytApi');
  if (host) host.innerHTML = '';
  if (host) host.querySelectorAll('iframe').forEach((f) => { try { f.remove(); } catch { /* ignore */ } });
  const box = $('#ytPlayer');
  if (box) { box.classList.add('hidden'); box.classList.remove('flex'); box.classList.remove('mini'); }
  const miniBtn = $('#ytMiniBtn');
  if (miniBtn) miniBtn.textContent = '⤓ Kecilkan';
  ytSetState('siap');
  ytUpdatePlayButton();
  ytSyncDevButton();
}
function ytTogglePlayPause() {
  if (!isDeveloper()) return;
  if (ytPlayerApi) {
    if (ytPlaying) { ytPlayerApi.pauseVideo?.(); }
    else { ytPlayerApi.playVideo?.(); }
    try { net.sendVideo({ id: ytGetCurrent().id, title: ytGetCurrent().title, playing: !ytPlaying, role: 'developer', dev: true, at: Date.now() }); } catch { /* ignore */ }
    ytUpdatePlayButton();
    return;
  }
  // fallback iframe: reopen at the current video (best effort)
  openYouTube(ytGetCurrent());
}
function ytRefreshOwnerPanel() {
  const stored = ytStoredOwner();
  const hasPin = !!stored?.hash;
  const pinLabel = $('#ytPinLabel');
  const pinConfirmLabel = $('#ytPinConfirmLabel');
  const pinConfirm = $('#ytPinConfirm');
  const note = $('#ytOwnerNote');
  const link = $('#ytLinkInput');
  const title = $('#ytVideoTitle');
  if (pinLabel) pinLabel.textContent = hasPin ? 'PIN pemilik (masuk untuk mengedit)' : 'Buat PIN pemilik baru';
  if (pinConfirmLabel) pinConfirmLabel.style.display = hasPin ? 'none' : '';
  if (pinConfirm) pinConfirm.style.display = hasPin ? 'none' : '';
  if (note) note.textContent = hasPin
    ? (ytOwnerUnlocked
      ? 'PIN benar. Kolom link sudah terbuka. Tempel link YouTube baru, otomatis berganti.'
      : 'Masukkan PIN pemilik yang benar untuk membuka link. Tanpa PIN yang benar, link tidak bisa diganti.')
    : 'Belum ada PIN pemilik di perangkat ini. Buat PIN sekarang — hanya yang tahu PIN ini yang bisa mengganti video di perangkat ini.';
  const unlock = ytOwnerUnlocked && hasPin;
  if (link) link.disabled = !unlock;
  if (title) title.disabled = !unlock;
  if (link && !link.value) { const c = ytGetCurrent(); link.value = `https://www.youtube.com/watch?v=${c.id}`; }
  if (title && !title.value) title.value = ytGetCurrent().title || '';
}
let ytSaveAt = 0;
async function ytHandleOwnerSave() {
  if (!isDeveloper()) return;
  const stored = ytStoredOwner();
  const pinInput = document.getElementById('ytPinInput');
  const pin = (pinInput?.value || '').trim();
  const confirmPin = (document.getElementById('ytPinConfirm')?.value || '').trim();
  const linkEl = document.getElementById('ytLinkInput');
  const link = (linkEl?.value || '').trim();
  const titleEl = document.getElementById('ytVideoTitle');
  const title = (titleEl?.value || '').trim() || 'ASTRAVIA — Video Kota';
  const note = document.getElementById('ytOwnerNote');
  const say = (t) => { if (note) note.textContent = t; };
  const vid = youtubeIdFrom(link);

  // Belum ada PIN: buat PIN dulu (butuh konfirmasi), lalu buka kolom link
  if (!stored?.hash) {
    if (pin.length < 4) return;          // tunggu input lengkap
    if (pin !== confirmPin) { if (confirmPin.length >= pin.length) say('PIN dan ulangi PIN harus sama.'); return; }
    if (confirmPin.length < 4) return;   // tunggu konfirmasi lengkap
    const hash = await ytHashPin(pin);
    ytSaveOwner({ hash, createdAt: Date.now() });
    ytOwnerUnlocked = true;
    if (pinInput) pinInput.value = '';
    const ce = document.getElementById('ytPinConfirm'); if (ce) ce.value = '';
    ytRefreshOwnerPanel();
    if (!vid) { say('PIN dibuat. Kolom link sudah terbuka. Tempel link YouTube baru, otomatis berganti.'); return; }
    // lanjut simpan di bawah
  } else {
    // Sudah ada PIN
    if (!ytOwnerUnlocked) {
      if (!pin) return;                  // tunggu input
      const hash = await ytHashPin(pin);
      if (hash !== stored.hash) { say('PIN salah. Link tidak diganti.'); return; }
      ytOwnerUnlocked = true;
      if (pinInput) pinInput.value = '';
      const ce = document.getElementById('ytPinConfirm'); if (ce) ce.value = '';
      ytRefreshOwnerPanel();
      // jika link belum valid, berhenti di sini (buka kolom link)
      if (!vid) { say('PIN benar. Kolom link sudah terbuka. Tempel link YouTube baru.'); return; }
    }
    if (!vid) return;
  }

  // Sudah terbuka: simpan link jika berbeda dari yang sekarang
  const cur = ytGetCurrent();
  if (vid === cur.id) return;            // tidak perlu ganti
  const next = { id: vid, title };
  ytSetCurrent(next);
  ytLastShared = { ...next, playing: true, role: 'developer', at: Date.now() };
  try { net.sendVideo({ id: next.id, title: next.title, playing: true, role: 'developer', dev: true, at: Date.now() }); } catch { /* ignore */ }
  ytRepaintCityScreen(next);
  ytRefreshOwnerPanel();
  ui.toast('Video layar kota diganti untuk semua pemain di kota.');
  try { ytSetCurrent(next); ytRepaintCityScreen(next); net.sendPos(player?.pos || { x: 0, y: 0, z: 13 }, currentLoc); } catch { /* ignore */ }
  ytOwnerUnlocked = false;   // kunci lagi setelah ganti
  ytRefreshOwnerPanel();
}

function ytBindControls() {
  const closeBtn = $('#ytClose');
  ytTapOnce(closeBtn, () => closeYouTube());
  const devBtn = $('#ytDevBtn');
  const devFire = () => {
    if (!isDeveloper()) return;
    const box = $('#ytPlayer');
    const isOpen = !!(box && !box.classList.contains('hidden'));
    if (isOpen) closeYouTube(); else openCityScreen();
    ytSyncDevButton();
  };
  if (devBtn) {
    devBtn.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; e.preventDefault(); devFire(); });
    devBtn.addEventListener('click', devFire);
  }
  const playBtn = $('#ytPlayPause');
  ytTapOnce(playBtn, () => ytTogglePlayPause());
  const miniBtn = $('#ytMiniBtn');
  const toggleMini = (e) => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    if (!isDeveloper()) return;
    const box = $('#ytPlayer');
    if (!box) return;
    const mini = box.classList.toggle('mini');
    if (miniBtn) miniBtn.textContent = mini ? '⤒ Perbesar' : '⤓ Kecilkan';
  };
  ytTapOnce(miniBtn, toggleMini);
  // TYPING in the owner fields must never leak into the game keys (WASD/Esc)
  ['ytPinInput', 'ytPinConfirm', 'ytLinkInput', 'ytVideoTitle'].forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener('keydown', (e) => e.stopPropagation());
    el?.addEventListener('keyup', (e) => e.stopPropagation());
    el?.addEventListener('pointerdown', (e) => e.stopPropagation());
  });
  // Otomatis: cukup ketik PIN + link, video langsung berganti (tanpa tombol).
  const pinInput = document.getElementById('ytPinInput');
  const confirmInput = document.getElementById('ytPinConfirm');
  const linkInput = document.getElementById('ytLinkInput');
  const titleInput = document.getElementById('ytVideoTitle');
  let ytAutoTimer = 0;
  function ytScheduleAuto() {
    clearTimeout(ytAutoTimer);
    ytAutoTimer = setTimeout(() => { try { ytHandleOwnerSave(); } catch { /* ignore */ } }, 450);
  }
  pinInput?.addEventListener('input', ytScheduleAuto);
  confirmInput?.addEventListener('input', ytScheduleAuto);
  linkInput?.addEventListener('input', ytScheduleAuto);
  titleInput?.addEventListener('input', ytScheduleAuto);
  // Enter juga langsung proses
  [pinInput, confirmInput, linkInput, titleInput].forEach((el) => {
    el?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ytHandleOwnerSave(); } });
  });
}
try { ytBindControls(); } catch { /* controls bind after DOM ready via module timing */ }

/* ---------------- input ---------------- */
function bindInput() {
  window.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' && !e.repeat) input.jump = true;
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'Escape') { if (freeLook) setFreeLook(false, true); if (desktopVr) toggleDesktopVr(); ui.closeDialog(); ui.closeModal(); closeYouTube(); try { net.sendVideo({ id: ytGetCurrent().id, title: ytGetCurrent().title, playing: false, at: Date.now() }); } catch { /* ignore */ } }
    if (e.code === 'KeyM' && !e.repeat) showMap();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  const applyKeys = () => {
    /* the touch joystick owns the move axes while it is held,
       but the run toggle and a queued jump must always survive */
    if (!ui.joyActive) {
      let kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      let kz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      if (vr?.active) {
        kx += vr.move.x; kz += vr.move.z;
        const len = Math.hypot(kx, kz);
        if (len > 1) { kx /= len; kz /= len; }
      }
      input.x = kx; input.z = kz;
    }
    input.run = !!(keys.ShiftLeft || keys.ShiftRight) || touchRun || !!(vr?.active && vr.running);
  };
  let jumpBufferedUntil = 0;
  const tick = () => {
    if (mode === 'game') {
      applyKeys();
      if (jumpBufferedUntil > performance.now()) input.jump = true;
    }
    requestAnimationFrame(tick);
  };
  tick();

  ui.initJoystick(input);

  /* run on the touch buttons must act on first contact, not on release:
     a finger lift can be lost when the joystick is held at the same time */
  /* a jump press stays alive for a few frames: on a slow phone the
     next update may miss a one-frame flag, so buffer it briefly */
  const jumpNow = () => {
    input.jump = true;
    jumpBufferedUntil = performance.now() + 450;
  };
  const jumpBtn = $('#touchJump');
  jumpBtn?.addEventListener('pointerdown', jumpNow);
  jumpBtn?.addEventListener('touchstart', (e) => { e.preventDefault(); jumpNow(); }, { passive: false });
  jumpBtn?.addEventListener('click', jumpNow);

  const doRunToggle = () => {
    if (player?.exhausted) { ui.toast('Stamina habis. Berhenti sebentar untuk mengisi ulang.'); return; }
    touchRun = !touchRun;
    $('#touchRun')?.classList.toggle('on', touchRun);
    if (touchRun && ui.joyActive) input.run = true;
  };
  const runBtn = $('#touchRun');
  /* one toggle per physical press: pointerdown and touchstart both fire
     for the same finger, so only the first event of a press counts */
  let runPressAt = 0;
  const runOnce = (e) => {
    const now = performance.now();
    if (now - runPressAt < 350) return;
    runPressAt = now;
    if (runBtn) runBtn.__tapAt = now;
    doRunToggle();
    e.preventDefault();
  };
  runBtn?.addEventListener('pointerdown', runOnce);
  runBtn?.addEventListener('touchstart', runOnce, { passive: false });
  runBtn?.addEventListener('mousedown', runOnce);

  const doInteract = () => interact();
  const actBtn = $('#touchAction');
  let actPressAt = 0;
  const actOnce = (e) => {
    const now = performance.now();
    if (now - actPressAt < 350) return;
    actPressAt = now;
    if (actBtn) actBtn.__tapAt = now;
    doInteract();
    e.preventDefault();
  };
  actBtn?.addEventListener('pointerdown', actOnce);
  actBtn?.addEventListener('touchstart', actOnce, { passive: false });
  actBtn?.addEventListener('mousedown', actOnce);

  /* the press handlers already ran: remember the moment so the later
     click is ignored, and a short 500ms window still blocks doubles */
  const markPress = (el) => { if (el) el.__tapAt = performance.now(); };
  [actBtn, runBtn, jumpBtn].forEach((el) => {
    el?.addEventListener('pointerdown', () => markPress(el));
    el?.addEventListener('touchstart', () => markPress(el), { passive: true });
  });

  /* let a raised finger still count, but never twice for one tap */
  const tapOnce = (el, fn) => {
    if (!el) return;
    el.addEventListener('click', (e) => {
      if (performance.now() - (el.__tapAt || 0) < 300) return;
      el.__tapAt = performance.now();
      fn(e);
    });
  };
  /* Aksi acts on press only; a trailing click must not fire it twice. */
  /* Run toggles on press only; a trailing click must not toggle it back. */
  tapOnce(jumpBtn, jumpNow);

  document.querySelectorAll('.hud-btn').forEach((b) => {
    const fire = () => {
      if (performance.now() - (b.__tapAt || 0) < 300) return;
      b.__tapAt = performance.now();
      const p = b.dataset.panel;
      if (p === 'avatar') avatarPanel();
      else if (p === 'inventory') inventoryPanel();
      else if (p === 'emote') emotePanel();
      else if (p === 'mabar') multiplayerPanel();
      else if (p === 'help') helpPanel();
      else if (p === 'rot360') toggleFreeLook();
      else if (p === 'vr') vrStart();
      else if (p === 'logout') logOut();
    };
    b.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; e.preventDefault(); fire(); });
    b.addEventListener('click', fire);
  });
  /* the Aksi button must also react when the finger is already moving fast */
  const promptEl = $('#prompt');
  let promptPressAt = 0;
  promptEl?.addEventListener('pointerdown', (e) => {
    const now = performance.now();
    if (now - promptPressAt < 350) return;
    promptPressAt = now;
    e.preventDefault();
    interact();
  });
  promptEl?.addEventListener('click', () => interact());

  /* click to interact with 3D objects */
  let downX = 0, downY = 0, downT = 0;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; downT = performance.now(); });
  canvas.addEventListener('pointerup', (e) => {
    if (mode !== 'game') return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8 || performance.now() - downT > 500) return;
    if (ui.isModalOpen() || ui.isDialogOpen()) return;
    pickObject(e);
  });
  canvas.addEventListener('touchstart', (e) => {
    if (mode !== 'game' || ui.isModalOpen() || ui.isDialogOpen()) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const fake = { clientX: t.clientX, clientY: t.clientY };
    setTimeout(() => pickObject(fake), 260);
  }, { passive: true });
}

function pickObject(e) {
  if (!player) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1
  );
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  const objects = [player.group, world.locations[currentLoc], ...bots.filter((b) => b.loc === currentLoc).map((b) => b.group)];
  const hits = ray.intersectObjects(objects, true);
  if (!hits.length) return;
  let o = hits[0].object;
  while (o && !o.userData.wishId && !o.userData.story && !o.userData.bot && !o.userData.youtubeScreen && o.parent) o = o.parent;
  if (o?.userData?.wishId) { activities.readWish(o.userData.wishId); return; }
  if (o?.userData?.youtubeScreen) {
    /* Ketukan di layar 3D tidak membuka panel. Panel hanya lewat tombol YouTube di atas (developer). */
    return;
  }
  if (o?.userData?.story) {
    const loc = o.userData.story;
    ui.dialog({
      who: o.userData.title, sub: 'Interactive Story Portal', icon: '📖',
      body: 'Buku ini bergetar lembut. Saatnya masuk ke dalam cerita.',
      actions: [
        { label: 'Masuk Cerita', primary: true, onClick: () => { ui.closeDialog(); goto(loc); setTimeout(() => activities.showStoryNode(loc, 'start'), 720); } },
        { label: 'Nanti', onClick: () => ui.closeDialog() }
      ]
    });
    return;
  }
  if (o?.userData?.bot) {
    const b = o.userData.bot;
    if (b.seller) {
      activities.openMarketSeller(b.seller);
      showBubble(b.char, 'Mari beli bahan dapur!', 2.2);
      return;
    }
    ui.dialog({ who: b.name, sub: b.role, icon: '✦', body: `Halo, ${escapeHtml(displayName())}. Selamat menikmati ${locationName}. Gunakan tombol emote untuk menyapa.`, actions: [{ label: 'Tutup', primary: true, onClick: () => ui.closeDialog() }] });
    showBubble(b.char, '✦ Halo!', 2.2);
  }
}

/* ---------------- emote sprite cleanup ---------------- */
function addAchievement(id, label) {
  if (store.addAchievement(id, label)) ui.toast('✦ Pencapaian: ' + label);
}


function changePasswordPanel() {
  const account = store.getActiveAccount?.() || null;
  const box = document.createElement('div');
  box.className = 'space-y-3 text-sm leading-relaxed';
  if (!account || account.guest || account.role === 'developer' || !account.passHash) {
    box.innerHTML = '<div class="card-item"><p class="gold text-sm mb-1">Tidak ada kata sandi di akun ini</p><p class="text-xs text-[#eae4d4]">Kamu masuk sebagai Tamu atau Astra Develop. Akun seperti ini tidak punya kata sandi. Buat akun Explorer lewat tombol Buat Akun di halaman masuk kalau mau punya kata sandi sendiri.</p></div>';
    ui.modal({ title: 'GANTI KATA SANDI', content: box, wide: false });
    return;
  }
  box.innerHTML = `
    <div class="card-item"><p class="gold text-sm mb-1">Ganti kata sandi akunmu</p><p class="text-xs text-[#eae4d4]">Akun: <b>${escapeHtml(account.email || '')}</b>. Setelah diganti, pakai kata sandi baru untuk masuk lain kali di perangkat ini.</p></div>
    <div class="space-y-2">
      <label class="yt-label" for="cpOld">Kata sandi lama</label>
      <input id="cpOld" type="password" autocomplete="current-password" class="yt-input auth-input" placeholder="Kata sandi sekarang" />
      <label class="yt-label" for="cpNew">Kata sandi baru (min. 4 karakter)</label>
      <input id="cpNew" type="password" autocomplete="new-password" class="yt-input auth-input" placeholder="Kata sandi baru" />
      <label class="yt-label" for="cpConfirm">Ulangi kata sandi baru</label>
      <input id="cpConfirm" type="password" autocomplete="new-password" class="yt-input auth-input" placeholder="Ulangi kata sandi baru" />
      <p id="cpMsg" class="auth-msg" role="alert"></p>
    </div>`;
  const row = document.createElement('div');
  row.className = 'flex gap-2 flex-wrap';
  const cancel = document.createElement('button');
  cancel.className = 'btn-soft'; cancel.textContent = 'Batal';
  cancel.addEventListener('click', () => ui.closeModal());
  const yes = document.createElement('button');
  yes.className = 'btn-gold'; yes.textContent = 'Simpan Kata Sandi Baru';
  yes.addEventListener('click', async () => {
    const msg = (t) => { const el = box.querySelector('#cpMsg'); if (el) el.textContent = t || ''; };
    const oldPass = box.querySelector('#cpOld')?.value || '';
    const newPass = box.querySelector('#cpNew')?.value || '';
    const confirmPass = box.querySelector('#cpConfirm')?.value || '';
    if (!oldPass || !newPass || !confirmPass) { msg('Isi semua kolom dulu.'); return; }
    if (newPass.length < 4) { msg('Kata sandi baru minimal 4 karakter.'); return; }
    if (newPass !== confirmPass) { msg('Kata sandi baru dan ulangi harus sama.'); return; }
    const res = store.changeActivePassword(await authHash(oldPass), await authHash(newPass));
    if (!res.ok) { msg(res.error); return; }
    ui.closeModal();
    ui.toast('Kata sandi berhasil diganti ✦');
  });
  row.append(cancel, yes);
  box.appendChild(row);
  ui.modal({ title: 'GANTI KATA SANDI', content: box, wide: false });
  ['cpOld', 'cpNew', 'cpConfirm'].forEach((id) => {
    const el = box.querySelector('#' + id);
    el?.addEventListener('keydown', (e) => e.stopPropagation());
    el?.addEventListener('keyup', (e) => e.stopPropagation());
    el?.addEventListener('pointerdown', (e) => e.stopPropagation());
  });
}

/* ---------------- log out: keluar ke halaman masuk ---------------- */
function logOut() {
  const name = escapeHtml(displayName());
  const box = document.createElement('div');
  box.className = 'space-y-3 text-sm leading-relaxed';
  box.innerHTML = `<div class="card-item"><p class="gold text-sm mb-1">Keluar dari Astravia?</p><p class="text-xs text-[#eae4d4]">Kamu akan keluar dari akun <b>${name}</b>. Koin, karakter, dan semua progres tetap aman di perangkat ini. Kamu bisa masuk lagi kapan saja.</p></div>`;
  const row = document.createElement('div');
  row.className = 'flex gap-2 flex-wrap';
  const cancel = document.createElement('button');
  cancel.className = 'btn-soft'; cancel.textContent = 'Batal';
  cancel.addEventListener('click', () => ui.closeModal());
  const yes = document.createElement('button');
  yes.className = 'btn-gold'; yes.textContent = 'Ya, Log out';
  yes.addEventListener('click', () => {
    try { store.save(); } catch { /* ignore */ }
    try { store.signOutAccount(); } catch { /* ignore */ }
    try { sessionStorage.removeItem('astravia.dev.unlocked.v1'); } catch { /* ignore */ }
    ytOwnerUnlocked = false;
    try { closeYouTube(); } catch { /* ignore */ }
    try { net.disconnect(); } catch { /* ignore */ }
    location.reload();
  });
  row.append(cancel, yes);
  box.appendChild(row);
  ui.modal({ title: 'LOG OUT', content: box, wide: false });
}

/* ---------------- account gate: Sign In / Sign Up before the game ---------------- */
let authBound = false;
let authPendingResolve = null;
function authHash(text) { return ytHashPin('astravia-account:' + String(text || '')); }
function authMsg(t) { const el = $('#authMsg'); if (el) el.textContent = t || ''; }
function authEnterGame(account) {
  const role = account?.role === 'developer' ? 'developer' : 'explorer';
  setPlayerName(role === 'developer' ? 'Astra Develop' : (account?.name || state.name || 'Explorer'), role);
  if (role === 'developer') state.name = devDisplayName();
  if (account && account.gender && state.character && state.character.type === 'human') {
    state.character.gender = account.gender;
  }
  store.commit();
  const gate = $('#authGate');
  if (gate) { gate.classList.add('hidden'); gate.classList.remove('flex'); }
  try { ui.hideLoading?.(); } catch { /* ignore */ }
  const lo = document.getElementById('loading');
  if (lo) { lo.style.display = 'none'; lo.style.opacity = '0'; lo.style.pointerEvents = 'none'; }
  /* apply the name to an existing character (signing back in skips creation) */
  if (player?.character) attachNameLabel(player.character, displayName());
  try { bindChatBox(); net.name = displayName(); net.role = state.role || 'explorer'; if (roomStarted && net.connected) net.connect(displayName(), state.role || 'explorer'); } catch { /* ignore */ }
  try { ytSyncDevButton(); } catch { /* ignore */ }
  const resolve = authPendingResolve; authPendingResolve = null;
  if (resolve) resolve(true);
  return true;
}
function authEnsure() {
  const account = store.getActiveAccount?.() || null;
  if (account) {
    const role = account.role === 'developer' ? 'developer' : 'explorer';
    /* A stored developer account NO LONGER logs you in by itself.
       The owner must enter the PIN pemilik at the gate on every visit.
       A visitor account (Explorer) goes straight back into the game. */
    if (role !== 'developer' || sessionStorage.getItem('astravia.dev.unlocked.v1') === '1') {
      setPlayerName(role === 'developer' ? 'Astra Develop' : (account.name || state.name), role);
      if (role === 'developer') state.name = devDisplayName();
      return true;
    }
    /* developer account is stored but locked: fall through to the gate,
       which asks for the PIN pemilik first. */
    store.signOutAccount();
  }
  /* no account yet: show the gate and defer boot until sign-in/up */
  const gate = $('#authGate');
  if (!gate) return true; /* no UI: never soft-lock the game */
  gate.classList.remove('hidden'); gate.classList.add('flex');
  if (!authBound) {
    authBound = true;
    const tabIn = $('#authTabIn'), tabUp = $('#authTabUp');
    const inBox = $('#authSignIn'), upBox = $('#authSignUp');
    const showIn = () => { inBox?.classList.remove('hidden'); upBox?.classList.add('hidden'); tabIn?.classList.replace('btn-soft','btn-gold'); tabUp?.classList.replace('btn-gold','btn-soft'); };
    const showUp = () => { upBox?.classList.remove('hidden'); inBox?.classList.add('hidden'); tabUp?.classList.replace('btn-soft','btn-gold'); tabIn?.classList.replace('btn-gold','btn-soft'); };
    let lastTap = 0;
    const onceTap = (fn) => (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); const n = performance.now(); if (n - lastTap < 600) return; lastTap = n; fn(); };
    tabIn?.addEventListener('pointerdown', onceTap(showIn));
    tabIn?.addEventListener('click', showIn);
    tabUp?.addEventListener('pointerdown', onceTap(showUp));
    tabUp?.addEventListener('click', showUp);
    const val = (id) => $(id)?.value?.trim() || '';
    $('#authInBtn')?.addEventListener('click', onceTap(async () => {
      const email = val('#authInEmail'), pass = val('#authInPass');
      if (!email || !pass) { authMsg('Isi email dan kata sandi dulu.'); return; }
      const res = store.signInAccount(email, await authHash(pass));
      if (!res.ok) { authMsg(res.error); return; }
      authEnterGame(res.account);
    }));
    let authGender = 'perempuan';
    const setGenderBtn = (g) => {
      authGender = g;
      const f = $('#authGenderF'), m = $('#authGenderM');
      if (f) { f.classList.toggle('btn-gold', g === 'perempuan'); f.classList.toggle('btn-soft', g !== 'perempuan'); }
      if (m) { m.classList.toggle('btn-gold', g === 'laki-laki'); m.classList.toggle('btn-soft', g !== 'laki-laki'); }
    };
    $('#authGenderF')?.addEventListener('click', onceTap(() => setGenderBtn('perempuan')));
    $('#authGenderM')?.addEventListener('click', onceTap(() => setGenderBtn('laki-laki')));
    setGenderBtn('perempuan');
    $('#authUpBtn')?.addEventListener('click', onceTap(async () => {
      const name = val('#authUpName') || 'Explorer';
      const email = val('#authUpEmail'), pass = val('#authUpPass'), conf = val('#authUpConfirm');
      if (!email || !email.includes('@')) { authMsg('Email harus ada @ supaya akun bisa ditemukan saat Sign In.'); return; }
      if (pass.length < 4) { authMsg('Kata sandi minimal 4 karakter.'); return; }
      if (pass !== conf) { authMsg('Kata sandi dan ulangi kata sandi harus sama.'); return; }
      const res = store.signUpAccount({ name, email, passHash: await authHash(pass), gender: authGender });
      if (!res.ok) { authMsg(res.error); showIn(); return; }
      authEnterGame(res.account);
      ui.toast('Akun ' + escapeHtml(res.account.name) + ' dibuat. Selamat datang, Explorer ✦');
    }));
    $('#authGuestBtn')?.addEventListener('click', onceTap(() => {
      const res = store.enterAsGuest();
      if (!res.ok) { authMsg('Gagal masuk sebagai Tamu. Coba lagi.'); return; }
      authEnterGame(res.account);
      ui.toast('Selamat datang sebagai Tamu ✦ Progresmu tersimpan di perangkat ini.');
    }));
    const refreshDevPinBox = () => {
      const hasPin = !!ytStoredOwner()?.hash;
      const lbl = $('#authDevPinLabel'), conf = $('#authDevPinConfirm'), confLbl = $('#authDevPinConfirmLabel');
      if (lbl) lbl.textContent = hasPin
        ? 'PIN pemilik — wajib untuk masuk sebagai Astra Develop'
        : 'Belum ada PIN pemilik. Buat PIN sekarang (minimal 4 karakter) — hanya Anda yang tahu PIN ini yang bisa masuk sebagai developer.';
      if (conf) conf.style.display = hasPin ? 'none' : '';
      if (confLbl) confLbl.style.display = hasPin ? 'none' : '';
    };
    refreshDevPinBox();
    const devPinOk = async () => {
      const pin = val('#authDevPin');
      const stored = ytStoredOwner();
      if (!stored?.hash) {
        /* first time on this device: create the PIN pemilik, then enter */
        const conf = val('#authDevPinConfirm');
        if (pin.length < 4) { authMsg('Buat PIN pemilik minimal 4 karakter dulu.'); return false; }
        if (pin !== conf) { authMsg('PIN pemilik dan ulangi PIN harus sama.'); return false; }
        ytSaveOwner({ hash: await ytHashPin(pin), createdAt: Date.now() });
      } else {
        if (!pin) { authMsg('Masukkan PIN pemilik dulu. Tanpa PIN yang benar, tidak bisa masuk sebagai Astra Develop.'); return false; }
        if ((await ytHashPin(pin)) !== stored.hash) { authMsg('PIN pemilik salah. Tidak bisa masuk sebagai Astra Develop.'); return false; }
      }
      ytOwnerUnlocked = true;
      try { sessionStorage.setItem('astravia.dev.unlocked.v1', '1'); } catch { /* private mode */ }
      return true;
    };
    const devEnter = (account) => {
      authEnterGame(account);
      ui.toast('Selamat datang, ' + devDisplayName() + ' ✦ Panel video layar kota hanya untukmu.');
    };
    $('#authDevBtn')?.addEventListener('click', onceTap(async () => {
      if (!(await devPinOk())) return;
      /* PIN is right: let the owner pick account 1 or 2 (both may exist) */
      const slots = $('#authDevSlots');
      const devs = store.developerAccounts ? store.developerAccounts() : [];
      const b1 = $('#authDev1Btn'), b2 = $('#authDev2Btn');
      if (b1) b1.textContent = devs.some((a) => a.devNo === 1) ? 'Astra Develop 1 — masuk' : 'Astra Develop 1 — buat akun ini';
      if (b2) b2.textContent = devs.some((a) => a.devNo === 2) ? 'Astra Develop 2 — masuk' : 'Astra Develop 2 — buat akun ini';
      if (slots) slots.style.display = '';
      const main = $('#authDevBtn');
      if (main) main.style.display = 'none';
      authMsg('PIN benar. Pilih Astra Develop 1 atau Astra Develop 2.');
    }));
    const pickDev = (n) => onceTap(async () => {
      /* the PIN was already checked above, so picking is safe */
      const slots = $('#authDevSlots');
      let account = null;
      const byNo = store.activateDeveloperAccountNumber(n);
      if (byNo.ok) account = byNo.account;
      else {
        const made = store.createDeveloperAccountNumber(n);
        if (!made.ok) {
          if (slots) slots.style.display = '';
          authMsg(made.error);
          return;
        }
        account = made.account;
      }
      if (!account) { if (slots) slots.style.display = ''; authMsg('Gagal masuk sebagai Astra Develop ' + n + '.'); return; }
      if (slots) slots.style.display = 'none';
      const main = $('#authDevBtn');
      if (main) main.style.display = '';
      devEnter(account);
    });
    $('#authDev1Btn')?.addEventListener('click', pickDev(1));
    $('#authDev2Btn')?.addEventListener('click', pickDev(2));
    ['authInEmail','authInPass','authUpName','authUpEmail','authUpPass','authUpConfirm','authDevPin','authDevPinConfirm'].forEach((id) => {
      const el = document.getElementById(id);
      el?.addEventListener('keydown', (e) => e.stopPropagation());
      el?.addEventListener('keyup', (e) => e.stopPropagation());
      el?.addEventListener('pointerdown', (e) => e.stopPropagation());
    });
  }
  return false;
}
function authFinishAfterSignIn() {
  try { ytSyncDevButton(); } catch { /* ignore */ }
  try { startSharedRoom(); } catch { /* ignore */ }
  /* called from boot's auth branch once the account gate resolves */
  if (state.character) {
    buildPlayer(state.character);
    state.lastLoc = 'city'; try { store.commit(); } catch { /* ignore */ }
    currentLoc = 'city';
    world.locations.city.visible = currentLoc === 'city';
    Object.entries(world.locations).forEach(([k, g]) => { g.visible = k === currentLoc; });
    const meta = LOC_META[currentLoc];
    player.setBounds(meta.bounds, currentLoc === 'moon');
    player.setSolids(COLLIDERS[currentLoc] || [], currentLoc);
    player.teleport(meta.spawn);
    resetCamera(meta.spawn);
    ui.setLocation(meta.name);
    updateBotVisibility();
    mode = 'game';
    ui.showHUD(true);
    ui.setLoading(1, 'Siap menjelajah!');
    setTimeout(() => { ui.hideLoading(); ui.fade(false); }, 380);
    ui.toast('Selamat datang kembali, ' + displayName() + ' ✦');
    try { ytSyncDevButton(); } catch { /* ignore */ }
  } else {
    mode = 'preview';
    const cfg = randomConfig(defaultConfig('human'));
    cfg.name = displayName();
    buildPreview(cfg);
    ui.setLoading(1, 'Buat karaktermu');
    setTimeout(() => {
      ui.hideLoading();
      studio.open(cfg, 'create', []);
      framePreview();
      if (window.matchMedia('(min-width: 768px)').matches) document.getElementById('ccNameInput')?.focus();
    }, 420);
  }
}

/* ---------------- boot ---------------- */
async function boot() {
  ui.init();
  ui.setLoading(0.08, 'Menyiapkan galaksi…');
  initThree();
  /* VR mode (WebXR) for Meta Quest 2 and other headsets */
  vr = createVR({
    renderer, scene, camera, controls,
    getPlayer: () => player,
    getMode: () => mode,
    getLocation: () => ({ id: currentLoc, name: locationName }),
    getNearestSpot: () => nearestSpot,
    getStamina: () => player ? { ratio: player.stamina / player.staminaMax, exhausted: player.exhausted } : null,
    isDirtyUI: () => ui.isModalOpen() || ui.isDialogOpen(),
    onInteract: () => interact(),
    onJump: () => { input.jump = true; },
    onToast: (msg) => ui.toast(msg),
    onTravel: (id) => quickTravel(id),
    onRestore: () => { if (player) resetCamera([player.pos.x, player.pos.y, player.pos.z]); }
  });
  await new Promise((r) => setTimeout(r, 60));
  ui.setLoading(0.3, 'Membangun kota futuristik…');
  world = createWorld(scene);
  try { ytRepaintCityScreen(ytGetCurrent()); } catch { /* city screen draws later */ }
  await new Promise((r) => setTimeout(r, 40));
  ui.setLoading(0.6, 'Menghidupkan karakter…');
  createBots();

  /* studio / character creation */
  studio = new CharacterStudio({
    onChange: (cfg) => { if (mode === 'preview') buildPreview(cfg); },
    onCreate: (cfg, m) => finishCharacter(cfg, m)
  });

  /* activities */
  activities = createActivities({
    world,
    goto,
    get loc() { return currentLoc; },
    library: null,
    getPlayer: () => player,
    getCharacterConfig: () => state.character || defaultConfig('human'),
    setCharacter: (cfg) => {
      state.character = cfg;
      store.commit();
      const char = createCharacter(cfg);
      player.setCharacter(char);
      attachNameLabel(char, displayName());
    },
    openStudio,
    showMap,
    addAchievement
  });

  /* library flipbook reading */
  library = createLibrary({
    getPlayer: () => player,
    addAchievement,
    enterStory: (loc) => {
      goto(loc);
      setTimeout(() => activities.showStoryNode(loc, 'start'), 720);
    }
  });
  if (activities) {
    try { activities.setLibrary(library); } catch (e) {}
  }
  try { window.__ASTRAVIA = window.__ASTRAVIA || {}; if (!('library' in window.__ASTRAVIA)) window.__ASTRAVIA.library = library; } catch (e) {}

  /* HUD */
  ui.setCoins(state.coins);
  store.onSaveChange((s) => ui.setCoins(s.coins));
  ui.buildTeleport([
    { id: 'city', name: 'Kota', icon: '◈' },
    { id: 'library', name: 'Library', icon: '📚' },
    { id: 'starwish', name: 'StarWish', icon: '✦' },
    { id: 'astrowalk', name: 'AstroWalk', icon: '🪐' },
    { id: 'stories', name: 'Portal Buku', icon: '📖' },
    { id: 'cafe', name: 'Kafe', icon: '☕' },
    { id: 'mall', name: 'Mall', icon: '🛍' },
    { id: 'observatory', name: 'Observatorium', icon: '🔭' },
    { id: 'mosque', name: 'Masjid', icon: '🕌' },
    { id: 'station', name: 'Stasiun', icon: '🚆' },
    { id: 'aurora', name: 'Kota Aurora', icon: '🌌' },
    { id: 'galaxy', name: 'Galaxy Gallery', icon: '🖼' }
  ], quickTravel);

  try { startSharedRoom(); } catch { /* ignore */ }
  bindInput();
  /* desktop VR and free look 360°: pointer lock + mouse look, with a drag fallback */
  const applyLook = (dx, dy) => {
    dvrYaw -= dx * 0.0025;
    dvrPitch -= dy * 0.0025;
    /* full look up to the sky and down to the ground; yaw turns 360° */
    if (dvrPitch < -Math.PI / 2) dvrPitch = -Math.PI / 2;
    if (dvrPitch > Math.PI / 2) dvrPitch = Math.PI / 2;
  };
  document.addEventListener('pointerlockchange', () => {
    dvrPointerLocked = (document.pointerLockElement === renderer.domElement);
    if (dvrPointerLocked) freeLookWasLocked = true;
    /* leaving pointer lock (Esc) ends the free look mode cleanly */
    else if (freeLook && freeLookWasLocked) { freeLookWasLocked = false; setFreeLook(false, true); }
  });
  document.addEventListener('pointerlockerror', () => {
    /* pointer lock is not allowed here: keep the mode and look by dragging */
    freeLookWasLocked = false;
    if (freeLook || desktopVr) ui.toast('Seret mouse ke kiri/kanan/atas/bawah untuk melihat ke segala arah.');
  });
  renderer.domElement.addEventListener('mousemove', (e) => {
    if (!dvrPointerLocked || !(desktopVr || freeLook)) return;
    applyLook(e.movementX || 0, e.movementY || 0);
  });
  /* drag fallback (also works on touch): press and move to turn the view */
  const lookDown = (e) => {
    if (!(freeLook || desktopVr) || dvrPointerLocked) return;
    if (e.button !== undefined && e.button !== 0) return;
    freeLookDrag = true;
    freeLookPX = e.clientX; freeLookPY = e.clientY;
  };
  const lookMove = (e) => {
    if (!(freeLook || desktopVr) || dvrPointerLocked || !freeLookDrag) return;
    const dx = e.clientX - freeLookPX, dy = e.clientY - freeLookPY;
    freeLookPX = e.clientX; freeLookPY = e.clientY;
    applyLook(dx * 2.2, dy * 2.2);
  };
  const lookUp = () => { freeLookDrag = false; };
  renderer.domElement.addEventListener('pointerdown', lookDown);
  window.addEventListener('pointermove', lookMove);
  window.addEventListener('pointerup', lookUp);
  window.addEventListener('pointercancel', lookUp);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      gameHidden = true;
    } else {
      /* reset timer to avoid a huge dt spike on return */
      last = performance.now();
      gameHidden = false;
    }
  });
  window.addEventListener('beforeunload', () => {
    try { net.disconnect(); } catch { /* ignore */ }
  });

  /* multiplayer */
  net.on('move', (p) => {
    if (p.id === net.clientId()) return;
    const r = remoteAvatar(p);
    const changedLoc = p.loc && r.loc && p.loc !== r.loc;
    r.target.set(p.x, typeof p.y === 'number' ? p.y : 0, p.z);
    r.loc = p.loc || r.loc || 'city';
    if (p.role) r.role = p.role;
    r.last = Date.now();
    if (changedLoc) r.char.group.position.set(p.x, typeof p.y === 'number' ? p.y : 0, p.z);
  });
  net.on('emote', (p) => {
    if (p.id === net.clientId()) return;
    const r = remotes.get(p.id);
    if (r) showBubble(r.char, '✦ ' + (p.emote || 'Salam'), 2.8);
  });
  net.on('join', (p) => { if (!document.hidden) ui.toast(`${p.name || 'Pemain'} masuk ke ASTRAVIA`); });
  net.on('leave', (p) => { if (!document.hidden) ui.toast(`${p.name || 'Pemain'} keluar`); });

  startSharedRoom();

  /* .cc animation buttons */
  document.querySelectorAll('.cc-anim').forEach((b) => {
    b.addEventListener('click', () => {
      previewAnim = b.dataset.anim || 'Idle';
      previewAnimTime = 2.5;
      document.querySelectorAll('.cc-anim').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  /* character flow */
  if (!authEnsure()) {
    mode = 'auth';
    renderer.setAnimationLoop(loop);
    authPendingResolve = () => authFinishAfterSignIn();
    return;
  }
  if (state.character) {
    buildPlayer(state.character);
    state.lastLoc = 'city'; try { store.commit(); } catch { /* ignore */ }
    currentLoc = 'city';
    world.locations.city.visible = currentLoc === 'city';
    Object.entries(world.locations).forEach(([k, g]) => { g.visible = k === currentLoc; });
    const meta = LOC_META[currentLoc];
    player.setBounds(meta.bounds, currentLoc === 'moon');
    player.setSolids(COLLIDERS[currentLoc] || [], currentLoc);
    player.teleport(meta.spawn);
    resetCamera(meta.spawn);
    ui.setLocation(meta.name);
    updateBotVisibility();
    mode = 'game';
    ui.showHUD(true);
    ui.setLoading(1, 'Siap menjelajah!');
    setTimeout(() => { ui.hideLoading(); ui.fade(false); }, 380);
    ui.toast('Selamat datang kembali, ' + displayName() + ' ✦');
    try { ytSyncDevButton(); } catch { /* ignore */ }
  } else {
    mode = 'preview';
    const cfg = randomConfig(defaultConfig('human'));
    cfg.name = displayName();
    buildPreview(cfg);
    ui.setLoading(1, 'Buat karaktermu');
    setTimeout(() => {
      ui.hideLoading();
      studio.open(cfg, 'create', []);
      framePreview();
      /* do not pop the phone keyboard over the preview on small screens */
      if (window.matchMedia('(min-width: 768px)').matches) document.getElementById('ccNameInput')?.focus();
    }, 420);
  }
  renderer.setAnimationLoop(loop);
}

function finishCharacter(cfg, m) {
  try { startSharedRoom(); } catch { /* ignore */ }
  cfg.name = isDeveloper() ? devDisplayName() : (cfg.name || 'Explorer').slice(0, 16);
  state.character = cfg;
  state.name = cfg.name;
  if (isDeveloper()) state.role = 'developer';
  state.lastLoc = state.lastLoc || 'city';
  store.commit();
  studio.close();
  buildPlayer(cfg);
  mode = 'game';
  ui.showHUD(true);
  ui.fade(false);
  const meta = LOC_META[currentLoc] || LOC_META.city;
  player.setBounds(meta.bounds, currentLoc === 'moon');
  player.setSolids(COLLIDERS[currentLoc] || [], currentLoc);
  resetCamera([player.pos.x, 0, player.pos.z]);
  ui.setLocation(meta.name);
  if (m === 'create') {
    addAchievement('character_created', 'Membuat karakter ' + (cfg.type === 'hybrid' ? 'Hybrid Astral' : 'Human'));
    ui.dialog({
      who: 'Selamat datang di ASTRAVIA', sub: 'A Universe of Endless Wonders', icon: '✦',
      body: `<p>Halo, <b>${escapeHtml(cfg.name)}</b>! Kota ini terbuka untukmu. Mulai dari perpustakaan galaksi, kafe yang hangat, atau mall futuristik.</p>
        <p class="mt-2 text-xs text-[#cbb98a]">Kamu memulai dengan 500 koin. Gunakan quick travel di bawah layar.</p>`,
      actions: [
        { label: 'Jelajahi Kota', primary: true, onClick: () => ui.closeDialog() },
        { label: 'Ke Perpustakaan', onClick: () => { ui.closeDialog(); goto('library'); } }
      ]
    });
  } else {
    ui.toast('Penampilan tersimpan ✦');
  }
}

function quickTravel(id) {
  if (transitioning) return;
  if (id === 'city' || id === 'cafe' || id === 'mall' || id === 'library' || id === 'observatory' || id === 'mosque' || id === 'station' || id === 'aurora' || id === 'galaxy') { goto(id); return; }
  const spawns = {
    starwish: [-11.5, 0, -2.6],
    astrowalk: [7, 0, -0.6],
    stories: [0, 0, -6.2]
  };
  if (currentLoc === 'library') {
    player.teleport(spawns[id]);
    resetCamera(spawns[id]);
    setTimeout(() => {
      if (id === 'starwish') activities.openStarWish();
      if (id === 'astrowalk') activities.openAstroWalk();
      if (id === 'stories') activities.openStories();
    }, 260);
  } else {
    goto('library', spawns[id]);
    setTimeout(() => {
      if (id === 'starwish') activities.openStarWish();
      if (id === 'astrowalk') activities.openAstroWalk();
      if (id === 'stories') activities.openStories();
    }, 900);
  }
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------------- loop ---------------- */
function loop(now) {
  /* driven by renderer.setAnimationLoop so WebXR frames also run */
  if (document.hidden && !vr?.active) {
    /* tab in background: freeze updates so characters do not keep
       appearing/disappearing and the device stops doing work */
    last = now;
    return;
  }
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  elapsed += dt;

  if (mode === 'preview') {
    previewControls.update();
    if (previewChar) {
      previewAnimTime -= dt;
      const anim = previewAnimTime > 0 ? previewAnim.toLowerCase() : 'idle';
      previewChar.update(dt, { anim });
    }
    renderer.render(previewScene, previewCamera);
    return;
  }

  if (!player) { renderer.render(scene, camera); return; }

  world.update(dt, elapsed);
  updateBots(dt);
  updateRemotes(dt);
  player.update(dt, input, camera);
  if (input.jump) input.jump = false;
  if (playerShadow) playerShadow.position.set(player.pos.x, 0.06, player.pos.z);
  ui.setStamina(player.stamina / player.staminaMax, player.exhausted, player.running);
  if (player.exhausted && touchRun) {
    touchRun = false;
    $('#touchRun')?.classList.remove('on');
  }

  if (vr?.active) {
    /* XR headset drives the camera; the rig follows the player */
    vr.update(dt, elapsed);
  } else if (desktopVr || freeLook) {
    /* first-person desktop VR preview / pandangan bebas 360° */
    player.facing = dvrYaw;
    player.group.rotation.y = dvrYaw;
    camera.position.set(player.pos.x, player.pos.y + 1.6, player.pos.z);
    camera.rotation.set(dvrPitch, dvrYaw, 0, 'YXZ');
    camera.fov = 75;
    camera.updateProjectionMatrix();
  } else {
    /* camera follow */
    const tgt = _camTarget.set(player.pos.x, player.pos.y + 1.15, player.pos.z);
    controls.target.lerp(tgt, Math.min(1, dt * 6));
    controls.update();
    if (INTERIORS.includes(currentLoc)) {
      const b = LOC_META[currentLoc].bounds;
      camera.position.x = Math.max(b.minX + 0.7, Math.min(b.maxX - 0.7, camera.position.x));
      camera.position.z = Math.max(b.minZ + 0.7, Math.min(b.maxZ - 0.7, camera.position.z));
      /* perpustakaan punya 3 tingkat: kamera boleh naik sampai galeri atas */
      camera.position.y = Math.min(camera.position.y, currentLoc === 'library' ? 13.2 : 8.6);
    }
    /* 360° view: keep the camera just above the floor so turning
       under the player never puts it inside the ground */
    const minCamY = player.pos.y + 0.3;
    if (camera.position.y < minCamY) camera.position.y = minCamY;
  }

  updateProximity();
  activities.update(dt, elapsed);
  if (currentLoc === 'moon') {
    const moon = world.locations.moon;
    if (moon.userData.meteors) moon.userData.meteors.forEach((m, i) => { if ((store.getState().meteorFound || []).includes(i)) m.visible = false; });
    /* collected meteor rocks stop being solid */
    if (player && player.solids) {
      const rocksColl = (COLLIDERS.moon || []).filter((c) => c.rock === undefined);
      const locked = (store.getState().meteorFound || []).length;
      if (player.solids.length !== rocksColl.length + 4 - locked) {
        player.setSolids([...rocksColl, ...(COLLIDERS.moon || []).filter((c) => c.rock !== undefined && !(store.getState().meteorFound || []).includes(c.rock))], 'moon');
      }
    }
  }

  /* network position */
  saveTimer += dt;
  if (saveTimer > 0.15) {
    saveTimer = 0;
    if (!document.hidden) net.sendPos(player.pos, currentLoc);
    if (net.connected) {
      remotes.forEach((r, id) => { if (Date.now() - r.last > 30000) { scene.remove(r.char.group); remotes.delete(id); } });
    }
  }

  renderer.render(scene, camera);
  /* mirror: the screen shows the VR camera view, locked to the headset */
  updateVrMirror(now);

  /* adaptive quality: react faster so slow devices stay smooth without
     jumping straight back to full resolution */
  if (!vr?.active) {
    fpsFrames++; fpsTime += dt;
    if (fpsTime > 1.5) {
      const fps = fpsFrames / fpsTime;
      fpsFrames = 0; fpsTime = 0;
      const pr = renderer.getPixelRatio();
      if (fps < 30 && pr > 0.85) {
        qualityCooldown = 2;
        renderer.setPixelRatio(Math.max(0.85, pr - 0.1));
      } else if (fps > 52 && pr < maxPixelRatio) {
        if (qualityCooldown > 0) qualityCooldown--;
        else renderer.setPixelRatio(Math.min(maxPixelRatio, pr + 0.08));
      }
    }
  }
  if (scene) {
    for (const L of scene.children) {
      if (L.isDirectionalLight && L.castShadow) {
        const tp = player?.group?.position;
        if (tp) L.target.position.lerp(tp, Math.min(1, dt * 5));
        L.target.updateMatrixWorld();
      }
    }
  }
}

let resizeWidth = window.innerWidth;
/* the studio stage changes size with the phone keyboard, the address bar and the option rows,
   so reframe whenever the stage itself changes, not only when the window width changes */
const ccStageEl = document.getElementById('ccPreview');
if (ccStageEl && window.ResizeObserver) {
  const ro = new ResizeObserver(() => {
    if (mode === 'preview' && studio?.isOpen()) requestAnimationFrame(framePreview);
  });
  ro.observe(ccStageEl);
}
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  previewCamera.aspect = camera.aspect;
  previewCamera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  /* keep the current adaptive pixel ratio; do not reset it on every resize */
  /* reframe only on real layout changes, not when a phone keyboard opens */
  if (window.innerWidth !== resizeWidth) {
    resizeWidth = window.innerWidth;
    if (mode === 'preview' && studio?.isOpen()) requestAnimationFrame(framePreview);
  }
}

/* expose a tiny debug surface for preview checks */
window.__ASTRAVIA = {
  get state() { return store.getState(); },
  get location() { return currentLoc; },
  get mode() { return mode; },
  get player() { return player; },
  createActivities: () => activities,
  openPhoneScope: () => activities.openPhoneScope(),
  openObsTools: () => activities.openObsTools(),
  get library() { return library; },
  get camera() { return camera; },
  get controls() { return controls; },
  get vr() { return vr; },
  get desktopVr() { return desktopVr; },
  get freeLook() { return freeLook; },
  toggleDesktopVr: () => toggleDesktopVr(),
  get vrMirrorState() {
    const m = vrMirror;
    return m ? { visible: m.wrap.style.display === 'block', w: m.lastW, h: m.lastH, cam: m.cam.position.toArray(), quat: m.cam.quaternion.toArray(), fov: m.cam.fov } : { visible: false };
  },
  get world() { return world; },
    openYouTube,
  closeYouTube,
  toggleYouTubePlay: ytTogglePlayPause,
  get youtube() { return ytGetCurrent(); },
  get netState() { return { connected: net.connected, mode: net.mode, peers: net.peers.size, name: net.name }; },
  get remotes() { return remotes; },
  chat: (t) => { bindChatBox(); startSharedRoom(); const p2 = net.sendChat(t); if (p2) chatAdd(p2, true); return p2; },
  get voiceState() { return voice.state(); },
  voiceStats: () => voice.stats(),
  sharedVideo: (v) => applySharedVideo(v, false),
  get shared() { return ytLastShared; },
  get screenTitle() { return world?.locations?.city?.userData?.youtubeScreen?.userData?.videoTitle || world?.locations?.city?.userData?.youtubeScreen?.userData?.ytScreenGroup?.userData?.videoTitle || null; },
  get youtubePlaying() { return ytPlaying; },
  get youtubeOwner() { return { hasPin: !!ytStoredOwner()?.hash, unlocked: ytOwnerUnlocked }; },
  get role() { return state.role; },
  get devNo() { return devAccountNumber(); },
  get account() { return store.getActiveAccount?.() || null; },
  authGate: () => authEnsure(),
  setYoutubeVideo: (link, title) => {
    if (!isDeveloper()) return { ok: false, error: 'Hanya Astra Develop yang bisa mengganti video.' };
    if (!ytOwnerUnlocked) return { ok: false, error: 'PIN pemilik belum dibuka.' };
    const vid = youtubeIdFrom(link);
    if (!vid) return { ok: false, error: 'Link YouTube tidak valid.' };
    const next = { id: vid, title: title || ytGetCurrent().title };
    ytSetCurrent(next);
    return { ok: true, video: next };
  },
  goto,
  finishCharacter,
  openStudio,
  get preview() {
    if (!previewChar) return null;
    const box = new THREE.Box3().setFromObject(previewChar.group);
    return {
      cam: previewCamera.position.toArray(),
      target: previewControls.target.toArray(),
      fov: previewCamera.fov,
      box: [box.min.y, box.max.y],
      stage: document.getElementById('ccPreview')?.getBoundingClientRect().toJSON()
    };
  },
  reframe: () => framePreview()
};

boot().catch((err) => {
  console.error(err);
  const t = document.getElementById('loadText');
  if (t) t.textContent = 'Terjadi kesalahan saat memuat: ' + (err?.message || err);
});
