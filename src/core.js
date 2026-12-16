import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { THREE, OrbitControls, GLTFLoader };

const cache = new Map();

/** Small canvas helper. */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** Soft radial glow texture (white) — tint with material.color. */
export function glowTexture() {
  if (cache.has('glow')) return cache.get('glow');
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('glow', t);
  return t;
}

/** Star shaped sprite texture. */
export function starTexture() {
  if (cache.has('star')) return cache.get('star');
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,250,225,.95)');
  g.addColorStop(0.45, 'rgba(255,235,180,.28)');
  g.addColorStop(1, 'rgba(255,235,180,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,240,.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(64, 22); ctx.lineTo(64, 106); ctx.moveTo(22, 64); ctx.lineTo(106, 64); ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('star', t);
  return t;
}

/** Nebula cloud texture built from random radial blobs. */
export function nebulaTexture(colors = ['#6D4E9E', '#E4A6C4', '#3E5C9E'], seed = 1) {
  const key = 'neb' + colors.join('') + seed;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, 512, 512);
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26; i++) {
    const x = 80 + rnd() * 352, y = 80 + rnd() * 352, r = 40 + rnd() * 130;
    const col = colors[Math.floor(rnd() * colors.length)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + 'cc');
    g.addColorStop(0.5, col + '55');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

/** Marble floor texture. */
export function marbleTexture(base = '#E8E2D6', vein = '#B9AF9C') {
  const key = 'marble' + base + vein;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = vein; ctx.globalAlpha = 0.35;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    let x = Math.random() * 512, y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let j = 0; j < 8; j++) {
      x += (Math.random() - 0.5) * 130; y += (Math.random() - 0.5) * 90;
      ctx.quadraticCurveTo(x + 20, y - 20, x, y);
    }
    ctx.lineWidth = 0.6 + Math.random() * 1.6;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // soft tiles
  ctx.strokeStyle = 'rgba(120,110,95,.18)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

/** Text label sprite (name plates, emotes). */
export function labelSprite(text, opts = {}) {
  const {
    color = '#F6EFE2', bg = 'rgba(14,20,38,.72)', border = 'rgba(217,178,110,.5)',
    fontSize = 34, padding = 20, weight = 500
  } = opts;
  const font = `${weight} ${fontSize}px Inter, system-ui, sans-serif`;
  const measure = makeCanvas(8, 8).getContext('2d');
  measure.font = font;
  const w = Math.ceil(measure.measureText(text).width) + padding * 2;
  const h = fontSize + padding * 1.5;
  const c = makeCanvas(Math.max(64, w), h);
  const ctx = c.getContext('2d');
  const r = h / 2;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(1, 1, c.width - 2, c.height - 2, r);
  ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, h / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((c.width / h) * 0.42, 0.42, 1);
  sprite.userData.isLabel = true;
  return sprite;
}

export function disposeObject(obj) {
  if (!obj) return;
  obj.traverse?.((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.map && !m.map.userData?.shared) m.map.dispose?.();
        m.dispose?.();
      });
    }
  });
  obj.parent?.remove(obj);
}

export function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * Math.min(1, t);
}

export function randRange(a, b) { return a + Math.random() * (b - a); }

export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
