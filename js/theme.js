import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- ASTRAVIA palette ---------- */
export const P = {
  ivory: 0xf7f1e4,
  cream: 0xf1e3c8,
  beige: 0xd9c4a3,
  gold: 0xe8c46a,
  goldDeep: 0xc9a24b,
  purple: 0x8f7bd6,
  purpleDeep: 0x5c4d8f,
  midnight: 0x0d1428,
  blue: 0x27325c,
  pink: 0xd9a7c7,
  silver: 0xc9d4e6,
  teal: 0x7fb9ae,
  wood: 0x7a5c46,
  woodLight: 0xb08d6c,
  marble: 0xece7dc,
  night: 0x060a16
};

export const COSMIC_COLORS = {
  'Cosmic Purple': 0x8f7bd6,
  'Midnight Blue': 0x2b3a6b,
  'Nebula Pink': 0xd9a7c7,
  'Lavender': 0xc4b5e8,
  'Pearl White': 0xf3eee2,
  'Champagne Gold': 0xe8c46a,
  'Silver Blue': 0xa8c3d9
};

export const SKIN_TONES = {
  Porcelain: 0xf6ddca,
  Peach: 0xf0c9a8,
  Honey: 0xd9a878,
  Amber: 0xb87f53,
  Bronze: 0x8f5f3c,
  Cocoa: 0x6b4429,
  Astral: 0xb9a8dd
};

export const HAIR_COLORS = {
  Ink: 0x211c2b,
  Espresso: 0x4a3128,
  Chestnut: 0x7b4a33,
  Honey: 0xc79a5b,
  Champagne: 0xecd9ad,
  Silver: 0xc6ccd8,
  Lavender: 0xb8a3e0,
  Nebula: 0x8f7bd6,
  Rose: 0xdc9db2
};

export const EYE_COLORS = {
  Midnight: 0x232a44,
  Hazel: 0x8a6a3f,
  Gold: 0xe8c46a,
  Teal: 0x6fb6b0,
  Violet: 0x9d86dd,
  Ice: 0xa9c6e8,
  Rose: 0xd48fa8
};

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08, ...opts });
  matCache.set(key, m);
  return m;
}
export function glow(color, intensity = 1.6, opacity = 1) {
  const key = 'g' + color + intensity + opacity;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: intensity,
    roughness: 0.35, metalness: 0.2, transparent: opacity < 1, opacity
  });
  matCache.set(key, m);
  return m;
}
export function basic(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
}

export function boxGeo(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
export function meshBox(w, h, d, color, opts = {}) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
}
export function meshCyl(rt, rb, h, color, seg = 16, opts = {}) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, opts));
}
export function meshSphere(r, color, seg = 16, opts = {}) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)), mat(color, opts));
}
export function at(obj, x = 0, y = 0, z = 0) { obj.position.set(x, y, z); return obj; }

export function stoneTexture(base = '#2a3557', mortar = 'rgba(247,241,228,0.10)', size = 512, cells = 8) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  const cell = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const v = (Math.random() - 0.5) * 22;
      ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 240 : 20},${Math.abs(v) / 255})`;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = mortar; ctx.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(size, i * cell); ctx.stroke();
  }
  for (let i = 0; i < 2600; i++) {
    const a = Math.random() * 0.16;
    ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function marbleTexture(size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ece7dc'; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    const y = Math.random() * size;
    ctx.strokeStyle = `rgba(160,150,130,${0.10 + Math.random() * 0.18})`;
    ctx.lineWidth = 0.8 + Math.random() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 9 + (Math.random() - 0.5) * 6);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(201,190,170,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* ---------- canvas textures ---------- */
/* serat kayu polos: garis serat + pori halus, bergelombang sinus */
export function woodTexture(base = '#7a5c46', dark = '#5d4333', light = '#9a7a5e', size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const y = Math.random() * size, amp = 2 + Math.random() * 7, ph = Math.random() * 6.28;
    ctx.strokeStyle = Math.random() < 0.65 ? dark : light;
    ctx.globalAlpha = 0.1 + Math.random() * 0.24;
    ctx.lineWidth = 0.7 + Math.random() * 2.4;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.018 + ph) * amp + Math.sin(x * 0.11 + ph * 2) * 1.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(40,26,16,0.16)' : 'rgba(255,238,210,0.09)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* plester halus: noise lembut + bintik kecil, untuk dinding */
export function plasterTexture(base = '#f2e9d8', size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      const v = (Math.random() - 0.5) * 0.07;
      ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(120,100,70,${-v})`;
      ctx.fillRect(x, y, 8, 8);
    }
  }
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(110,92,64,0.10)' : 'rgba(255,255,255,0.13)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* kain anyam: garis horizontal + vertikal tipis untuk sofa dan karpet */
export function fabricTexture(base = '#9a8a86', size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let y = 0; y < size; y += 4) ctx.fillRect(0, y, size, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let x = 0; x < size; x += 4) ctx.fillRect(x, 0, 1, size);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* kain tirai: garis vertikal lembut + tumpukan lipatan */
export function curtainTexture(base = '#8d7fc4', size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 3) {
    const s = Math.sin((x / size) * Math.PI * 2 * 6);
    ctx.fillStyle = s > 0 ? `rgba(255,255,255,${s * 0.16})` : `rgba(20,12,50,${-s * 0.20})`;
    ctx.fillRect(x, 0, 3, size);
  }
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 1, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* punggung buku: garis judul, benang jilid, tepi halaman */
export function bookSpineTexture(color = '#7a5c9e', size = 128) {
  const c = document.createElement('canvas'); c.width = 128; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, 128, size);
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(0, 6, 128, 3); ctx.fillRect(0, size - 9, 128, 3);
  ctx.fillStyle = 'rgba(255,232,170,0.85)'; ctx.fillRect(22, 18, 84, 4); ctx.fillRect(30, 28, 68, 3); ctx.fillRect(38, 36, 52, 3);
  ctx.fillStyle = 'rgba(255,232,170,0.4)'; ctx.fillRect(30, size - 26, 68, 3);
  for (let i = 0; i < 140; i++) { ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(Math.random() * 128, Math.random() * size, 2, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeNebulaTexture(w = 1024, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0a0f22'); g.addColorStop(0.5, '#141a38'); g.addColorStop(1, '#080b18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const blobs = [
    [w * 0.72, h * 0.42, 300, 'rgba(143,123,214,0.55)'],
    [w * 0.55, h * 0.5, 240, 'rgba(217,167,199,0.34)'],
    [w * 0.82, h * 0.6, 220, 'rgba(38,80,140,0.5)'],
    [w * 0.6, h * 0.32, 180, 'rgba(247,241,228,0.16)']
  ];
  blobs.forEach(([x, y, r, col]) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  });
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * w, y = Math.random() * h, s = Math.random() * 1.6 + 0.2;
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.85 + 0.1})`;
    ctx.fillRect(x, y, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeLabel(text, sub = '') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);
  const w = 430, h = sub ? 110 : 78, x = (512 - w) / 2, y = 25;
  const r = 32;
  ctx.fillStyle = 'rgba(11,16,32,0.82)';
  ctx.strokeStyle = 'rgba(232,196,106,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f7f1e4'; ctx.font = '600 40px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 256, sub ? 78 : 76);
  if (sub) { ctx.fillStyle = '#e8c46a'; ctx.font = '22px system-ui, sans-serif'; ctx.fillText(sub, 256, 112); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true }));
  sp.scale.set(1.35, 0.42, 1);
  return sp;
}

export function makeBubbleTexture(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 260;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 260);
  ctx.fillStyle = 'rgba(247,241,228,0.96)';
  ctx.strokeStyle = 'rgba(232,196,106,0.95)'; ctx.lineWidth = 6;
  const x = 30, y = 24, w = 452, h = 170, r = 46;
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(220, y + h - 4); ctx.lineTo(256, y + h + 52); ctx.lineTo(292, y + h - 4); ctx.closePath();
  ctx.fillStyle = 'rgba(247,241,228,0.96)'; ctx.fill();
  ctx.fillStyle = '#1c2340'; ctx.font = '38px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 256, y + 105);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.5, 0.76, 1);
  return sp;
}

/* Merge static meshes that share a material into one draw call.
   Objects (or their ancestors) tagged userData.noMerge are kept separate. */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  const originals = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return;
    let p = o;
    while (p && p !== root) {
      if (p.userData && p.userData.noMerge) return;
      p = p.parent;
    }
    const mat = Array.isArray(o.material) ? null : o.material;
    if (!mat) return;
    it_add(o, mat);
    originals.push(o);
  });
  function it_add(o, mat) {
    if (!groups.has(mat.uuid)) groups.set(mat.uuid, { mat, geos: [], objs: [] });
    const rec = groups.get(mat.uuid);
    const geo = o.geometry.clone();
    o.updateWorldMatrix(true, false);
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    geo.applyMatrix4(m);
    if (!mat.map && geo.attributes.uv) geo.deleteAttribute('uv');
    if (!geo.attributes.normal) geo.computeVertexNormals();
    rec.geos.push(geo); rec.objs.push(o);
  }
  const done = [];
  groups.forEach((rec) => {
    if (rec.geos.length < 2) { rec.geos.forEach((g) => g.dispose()); return; }
    /* mergeGeometries needs matching attribute names, item sizes and
       index presence; normalise first so a mismatch never logs an error */
    const anyIndexed = rec.geos.some((g) => g.index);
    const allIndexed = rec.geos.every((g) => g.index);
    let geos = rec.geos;
    if (anyIndexed && !allIndexed) geos = rec.geos.map((g) => (g.index ? g.toNonIndexed() : g));
    const sig = (g) => Object.keys(g.attributes).sort()
      .map((k) => k + ':' + g.attributes[k].itemSize + ':' + (g.attributes[k].normalized ? 1 : 0)).join(',');
    const firstSig = sig(geos[0]);
    if (geos.some((g) => sig(g) !== firstSig)) {
      rec.geos.forEach((g) => g.dispose());
      if (geos !== rec.geos) geos.forEach((g) => g.dispose());
      return;
    }
    let merged = null;
    try { merged = mergeGeometries(geos, false); } catch { merged = null; }
    if (geos !== rec.geos) geos.forEach((g) => g.dispose());
    if (!merged) { rec.geos.forEach((g) => g.dispose()); return; }
    const mesh = new THREE.Mesh(merged, rec.mat);
    mesh.userData.shared = true;
    root.add(mesh);
    done.push(rec);
    rec.geos.forEach((g) => g.dispose());
  });
  done.forEach((rec) => rec.objs.forEach((o) => o.parent && o.parent.remove(o)));
  return done.length;
}

export function disposeObject(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.userData?.cached) return;
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
  obj.parent && obj.parent.remove(obj);
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
