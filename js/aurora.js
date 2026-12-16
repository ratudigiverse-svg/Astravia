/* ============================================================
   AURORA — THE GRAND CAPITAL OF ETERNAL LIGHT
   150 x 150 procedural city: academy at the exact centre,
   royal palace, museums, opera, canals, gardens, commerce,
   hospital and residential waterfront.
   ============================================================ */
import * as THREE from 'three';
import { P, stoneTexture } from './theme.js?v=110';

export const AURORA_CITY = {
  name: 'Kota Aurora',
  spawn: [-1.2, 0, 54.4],
  bounds: { minX: -73.2, maxX: 73.2, minZ: -73.2, maxZ: 73.2 }
};

/* interactive points, coordinates match the buildings below */
export const AURORA_SPOTS = [
  { id: 'aurora_train', label: 'Naik Kereta ke Kota Astravia (30 koin)', pos: [0, 0, 65.2], radius: 1.7, icon: '🚆', action: 'panel:train' },
  { id: 'aurora_info', label: 'Papan Info Aurora', pos: [-6.3, 0, 44.4], radius: 2.7, icon: '✦', action: 'panel:auroraInfo' },
  { id: 'aurora_mission', label: 'Misi Jelajah Aurora', pos: [6.3, 0, 44.4], radius: 2.4, icon: '🧭', action: 'panel:auroraMission' },
  { id: 'aurora_academy', label: 'Aurora Grand Academy — Pintu Utama', pos: [0, 0, -4.4], radius: 3.5, icon: '🎓', action: 'panel:auroraAcademy' },
  { id: 'aurora_palace', label: 'Istana Kerajaan Aurora', pos: [0, 0, -45.2], radius: 3.4, icon: '👑', action: 'panel:auroraPlace:royal' },
  { id: 'aurora_museum', label: 'Aurora National Museum', pos: [33.8, 0, -55.3], radius: 3.2, icon: '🏛', action: 'panel:auroraPlace:museum' },
  { id: 'aurora_opera', label: 'Grand Aurora Opera House', pos: [61, 0, 50.8], radius: 2.9, icon: '🎭', action: 'panel:auroraPlace:opera' },
  { id: 'aurora_hospital', label: 'Grand Central Hospital', pos: [-61.5, 0, 18.4], radius: 3.2, icon: '🏥', action: 'panel:auroraPlace:hospital' },
  { id: 'aurora_polar', label: 'Kubah Polaris — Crystal Conservatory', pos: [52, 0, -1.6], radius: 3.0, icon: '🌈', action: 'panel:auroraPolar' },
  { id: 'aurora_balloon', label: 'Balon Cuaca Aurora', pos: [39.5, 0, 10.2], radius: 2.8, icon: '🎈', action: 'panel:auroraBalloon' },
  { id: 'snowplay', label: 'Taman Salju Aurora', pos: [34.5, 0, 18.7], radius: 3.2, icon: '⛄', action: 'panel:snowPlay' },
  { id: 'skycafe', label: 'Kafe Langit Aurora', pos: [-35, 0, 24.2], radius: 2.9, icon: '☕', action: 'panel:skyCafe' }
];

export const AURORA_MARKER_SPOTS = {
  plaza: [-6.3, 0, 44.4],
  skycafe: [-35, 0, 24.2],
  snowplay: [34.5, 0, 18.7],
  museum: [33.8, 0, -55.3],
  academy: [0, 0, -4.4]
};

export function buildAuroraCity(solidList = []) {
  const g = new THREE.Group();
  const PI = Math.PI;
  const S = (x0, x1, z0, z1, y1 = 99, y0 = 0) => solidList.push({ x0, x1, z0, z1, y0, y1 });
  const K = (x, z, r, y1 = 99) => solidList.push({ x, z, r, y0: 0, y1 });

  /* ---------- shared materials ---------- */
  const cache = new Map();
  const mat = (color, opts = {}) => {
    const key = color + '|' + JSON.stringify(opts);
    if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...opts }));
    return cache.get(key);
  };
  const glow = (color, intensity = 1.1) => mat(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.32, metalness: 0.15 });
  const gold = mat(P.gold, { metalness: 0.82, roughness: 0.28 });
  const goldGlow = mat(P.gold, { metalness: 0.8, roughness: 0.3, emissive: 0x8a6a2f, emissiveIntensity: 0.35 });
  const marble = mat(0xf4f2ec, { roughness: 0.32, metalness: 0.1 });
  const stone = mat(0xd7dde3, { roughness: 0.78 });
  const darkBlue = mat(0x1d335c, { roughness: 0.38, metalness: 0.35 });
  const turquoise = mat(0x69cdd0, { roughness: 0.3, metalness: 0.28 });
  const walls = [
    mat(0xf8f4ea, { roughness: 0.72 }), mat(0xf0e5cd, { roughness: 0.76 }),
    mat(0xd6e7f1, { roughness: 0.7 }), mat(0xe6e9ee, { roughness: 0.68 }),
    mat(0xf6ecd8, { roughness: 0.74 })
  ];
  const roofs = [
    mat(0x5c7fae, { roughness: 0.5, metalness: 0.25 }), mat(0x7c9cc4, { roughness: 0.48, metalness: 0.3 }),
    mat(0x3f5a86, { roughness: 0.45, metalness: 0.35 }), mat(0x6fa8b0, { roughness: 0.42, metalness: 0.3 })
  ];
  const glassWarm = glow(0xffe2a8, 0.95);
  const glassCool = glow(0x9fe0ff, 0.7);
  const glassDoor = glow(0xffd08a, 1.0);
  const water = mat(0x7fc4e6, { transparent: true, opacity: 0.86, roughness: 0.08, metalness: 0.25, emissive: 0x1c4a66, emissiveIntensity: 0.25 });
  const waterSoft = mat(0xa8def0, { transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.2, emissive: 0x1f546e, emissiveIntensity: 0.2 });
  const quay = mat(0xbfc9d2, { roughness: 0.72 });
  const grass = mat(0x6f9e78, { roughness: 0.95 });
  const hedge = mat(0x3f7355, { roughness: 0.92 });
  const leafA = mat(0x6fa87a, { roughness: 0.92 });
  const leafB = mat(0x8fc08a, { roughness: 0.92 });
  const leafC = mat(0x4f8a6a, { roughness: 0.94 });
  const trunk = mat(0x7a5a40, { roughness: 0.86 });
  const flowerMats = [glow(0xf28ab2, 0.22), glow(0xffd66e, 0.22), glow(0xc9a8ff, 0.22), glow(0xff9b6a, 0.22), glow(0x8fe6ff, 0.22)];
  const awningMats = [mat(0x4f7cb0), mat(0xc76b7a), mat(0x56a8a2), mat(0x8f7bd6), mat(0xd9a441)];

  /* ---------- geometry helpers ---------- */
  const mesh = (p, geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o;
  };
  const rawBox = (p, w, h, d, m, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const rawCyl = (p, rt, rb, h, m, x, y, z, seg = 14) => mesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
  const box = (p, w, h, d, c, x, y, z, opts) => rawBox(p, w, h, d, mat(c, opts), x, y, z);
  const cyl = (p, rt, rb, h, c, x, y, z, seg = 14, opts) => rawCyl(p, rt, rb, h, mat(c, opts), x, y, z, seg);
  const sph = (p, r, c, x, y, z, seg = 14, opts) => mesh(p, new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)), mat(c, opts), x, y, z);
  const goldTrim = (p, w, h, d, x, y, z) => rawBox(p, w, h, d, gold, x, y, z);
  const plane = (p, w, h, m, x, y, z) => mesh(p, new THREE.PlaneGeometry(w, h), m, x, y, z);

  function halo(parent, color, size, x, y, z, opacity = 0.42) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.set(size, size, 1); sp.position.set(x, y, z); parent.add(sp); return sp;
  }

  /* signs with auto-fit text so long names never clip */
  const signCache = new Map();
  function signMaterial(text, sub = '') {
    const key = text + '|' + sub;
    if (signCache.has(key)) return signCache.get(key);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    ctx.fillStyle = 'rgba(247,241,228,0.97)'; ctx.strokeStyle = 'rgba(232,196,106,1)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.roundRect(12, 12, 1000, 232, 32); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#1b2340';
    let fs = 86; ctx.font = `600 ${fs}px Georgia, serif`;
    while (ctx.measureText(text).width > 930 && fs > 40) { fs -= 4; ctx.font = `600 ${fs}px Georgia, serif`; }
    const hasSub = !!sub;
    ctx.fillText(text, 512, hasSub ? 122 : 154);
    if (hasSub) {
      let ss = 34; ctx.font = `${ss}px system-ui, sans-serif`;
      while (ctx.measureText(sub).width > 900 && ss > 20) { ss -= 2; ctx.font = `${ss}px system-ui, sans-serif`; }
      ctx.fillStyle = '#8a6a2f'; ctx.fillText(sub, 512, 186);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    signCache.set(key, m); return m;
  }
  function sign(p, text, sub, w, h, x, y, z, ry = 0) {
    const m = plane(p, w, h, signMaterial(text, sub || ''), x, y, z);
    m.rotation.y = ry; m.castShadow = false; m.receiveShadow = false; return m;
  }

  /* ---------- city-wide ground and paving ---------- */
  const gTex = stoneTexture('#d9e4ec', 'rgba(255,255,255,0.55)', 512, 10); gTex.repeat.set(18, 18);
  const ground = plane(g, 150, 150, new THREE.MeshStandardMaterial({ map: gTex, color: 0xedf4f8, roughness: 0.9 }), 0, -0.04, 0);
  ground.rotation.x = -PI / 2; ground.castShadow = false; ground.receiveShadow = true;
  const roadTex = stoneTexture('#bccbd6', 'rgba(255,255,255,0.35)', 512, 8); roadTex.repeat.set(14, 14);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, color: 0xd4e0e8, roughness: 0.55, metalness: 0.08 });
  const plazaTex = stoneTexture('#d9e4ea', 'rgba(232,196,106,0.35)', 512, 8); plazaTex.repeat.set(10, 8);
  const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, color: 0xf2f0e8, roughness: 0.32, metalness: 0.12, envMapIntensity: 1.1 });
  const stoneMat = mat(0xcfd9e0, { roughness: 0.7 });
  const roadY = 0.008;
  function flat(w, d, m, x, z, y = roadY) {
    const p = plane(g, w, d, m, x, y, z); p.rotation.x = -PI / 2; p.castShadow = false; p.receiveShadow = true; return p;
  }
  /* full avenue grid: ring boulevard around the academy + north & south avenues */
  flat(5, 145, roadMat, -25.5, 0); flat(5, 145, roadMat, 25.5, 0);
  flat(145, 5, roadMat, 0, -25.5); flat(145, 5, roadMat, 0, 25.5);
  flat(145, 5, roadMat, 0, -52); flat(145, 5, roadMat, 0, 51);
  /* gold centre strips on the main avenues */
  [[-25.5, 0, 0.16, 140], [25.5, 0, 0.16, 140], [0, -25.5, 140, 0.16], [0, 25.5, 140, 0.16], [0, -52, 140, 0.16], [0, 51, 140, 0.16]].forEach(([x, z, w, d]) => flat(w, d, goldGlow, x, z, roadY + 0.003));
  /* grand central plaza south of the academy */
  flat(42, 20.3, plazaMat, 0, 38.35, 0.014);
  flat(38, 0.25, goldGlow, 0, 43.8, 0.02);
  flat(0.25, 16, goldGlow, 0, 36.3, 0.02);
  /* royal esplanade garden between the palace and the academy */
  flat(45, 20, mat(0x78a67e, { roughness: 0.95 }), 0, -38, 0.012);
  flat(8, 20, marble, 0, -38, 0.022);
  flat(45, 3.4, marble, 0, -47, 0.022);

  /* ---------- waterways and bridges ---------- */
  const bridgeNS = (z, xc, half) => {
    const w = half * 2 + 1.4;
    rawBox(g, w, 0.18, 5.2, marble, xc, 0.1, z);
    rawBox(g, w, 0.05, 4.2, plazaMat, xc, 0.2, z);
    [-2.45, 2.45].forEach((dz) => {
      rawBox(g, w, 0.14, 0.28, gold, xc, 0.62, z + dz);
      rawBox(g, w, 0.55, 0.08, stone, xc, 0.34, z + dz);
      [-w / 2 + 0.15, w / 2 - 0.15].forEach((dx) => {
        rawCyl(g, 0.16, 0.2, 1.35, marble, xc + dx, 0.74, z + dz, 8);
        sph(g, 0.22, 0xd9f6ff, xc + dx, 1.52, z + dz, 8, { emissive: 0x8fe6ff, emissiveIntensity: 1.2 });
      });
    });
  };
  const bridgeEW = (x, zc, half) => {
    const d = half * 2 + 1.4;
    rawBox(g, 5.2, 0.18, d, marble, x, 0.1, zc);
    rawBox(g, 4.2, 0.05, d, plazaMat, x, 0.2, zc);
    [-2.45, 2.45].forEach((dx) => {
      rawBox(g, 0.28, 0.14, d, gold, x + dx, 0.62, zc);
      rawBox(g, 0.08, 0.55, d, stone, x + dx, 0.34, zc);
      [zc - d / 2 + 0.15, zc + d / 2 - 0.15].forEach((pz) => {
        rawCyl(g, 0.16, 0.2, 1.35, marble, x + dx, 0.74, pz, 8);
        sph(g, 0.22, 0xd9f6ff, x + dx, 1.52, pz, 8, { emissive: 0x8fe6ff, emissiveIntensity: 1.2 });
      });
    });
  };
  function canalNS(xc, half, z0, z1, bridges, gap = 3.1) {
    const len = z1 - z0, mid = (z0 + z1) / 2;
    rawBox(g, half * 2, 0.06, len, water, xc, 0.035, mid).castShadow = false;
    rawBox(g, half * 2 - 0.4, 0.035, len - 0.3, waterSoft, xc, 0.07, mid).castShadow = false;
    [xc - half - 0.18, xc + half + 0.18].forEach((qx) => {
      rawBox(g, 0.36, 0.3, len, quay, qx, 0.12, mid);
      rawBox(g, 0.44, 0.08, len, marble, qx, 0.3, mid);
    });
    let cur = z0;
    bridges.slice().sort((a, b) => a - b).forEach((bz) => {
      if (bz - gap - cur > 0.3) S(xc - half, xc + half, cur, bz - gap, 3.0);
      cur = bz + gap;
    });
    if (z1 - cur > 0.3) S(xc - half, xc + half, cur, z1, 3.0);
  }
  function canalEW(zc, half, x0, x1, bridges, gap = 3.1) {
    const len = x1 - x0, mid = (x0 + x1) / 2;
    rawBox(g, len, 0.06, half * 2, water, mid, 0.038, zc).castShadow = false;
    rawBox(g, len - 0.3, 0.035, half * 2 - 0.4, waterSoft, mid, 0.074, zc).castShadow = false;
    [zc - half - 0.18, zc + half + 0.18].forEach((qz) => {
      rawBox(g, len, 0.3, 0.36, quay, mid, 0.12, qz);
      rawBox(g, len, 0.08, 0.44, marble, mid, 0.3, qz);
    });
    let cur = x0;
    bridges.slice().sort((a, b) => a - b).forEach((bx) => {
      if (bx - gap - cur > 0.3) S(cur, bx - gap, zc - half, zc + half, 3.0);
      cur = bx + gap;
    });
    if (x1 - cur > 0.3) S(cur, x1, zc - half, zc + half, 3.0);
  }
  /* Grand Canal (north-south, west side) */
  const grandBridges = [-52, -27, 27, 51, 66.5];
  canalNS(-46, 4, -73, 73, grandBridges);
  grandBridges.forEach((z) => bridgeNS(z, -46, 4));
  /* East Canal (park basin to the south edge) */
  rawBox(g, 8.4, 0.06, 8.4, water, 46, 0.035, 17.5).castShadow = false;
  mesh(g, new THREE.TorusGeometry(4.15, 0.26, 8, 36), marble, 46, 0.18, 17.5).rotation.x = PI / 2;
  K(46, 17.5, 4.25, 3.0);
  const eastBridges = [27, 51, 66.5];
  canalNS(46, 3.5, 21.5, 73, eastBridges);
  eastBridges.forEach((z) => bridgeNS(z, 46, 3.5));
  /* South Canal (east-west) */
  const southBridges = [-62, -27, 0, 27, 62];
  canalEW(59.5, 3.5, -73, 73, southBridges);
  southBridges.forEach((x) => bridgeEW(x, 59.5, 3.5));

  /* ---------- small decoration helpers ---------- */
  function lamp(x, z, h = 3.5, color = 0xd9f6ff) {
    rawCyl(g, 0.07, 0.13, h, gold, x, h / 2, z, 8);
    rawCyl(g, 0.28, 0.4, 0.16, stone, x, 0.1, z, 10);
    sph(g, 0.28, 0xd9f6ff, x, h + 0.18, z, 10, { emissive: color, emissiveIntensity: 1.5 });
    halo(g, color, 2.2, x, h + 0.18, z, 0.36);
  }
  function tree(x, z, sc = 1, kind = 0, collide = true) {
    rawCyl(g, 0.17 * sc, 0.26 * sc, 2.2 * sc, trunk, x, 1.1 * sc, z, 8);
    if (kind === 1) {
      mesh(g, new THREE.ConeGeometry(1.15 * sc, 2.6 * sc, 10), leafC, x, 2.9 * sc, z);
      mesh(g, new THREE.ConeGeometry(0.8 * sc, 2.0 * sc, 10), leafA, x, 4.1 * sc, z);
    } else {
      mesh(g, new THREE.SphereGeometry(1.3 * sc, 14, 10), kind === 2 ? leafB : leafA, x, 3.0 * sc, z);
      mesh(g, new THREE.SphereGeometry(0.9 * sc, 12, 8), leafB, x + 0.55 * sc, 2.55 * sc, z + 0.25 * sc);
    }
    if (collide) K(x, z, 0.3 * sc);
  }
  function bench(x, z, ry = 0) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    rawBox(b, 2.2, 0.13, 0.62, mat(0xb08d6c, { roughness: 0.7 }), 0, 0.55, 0);
    rawBox(b, 2.2, 0.55, 0.11, mat(0xb08d6c, { roughness: 0.7 }), 0, 0.88, 0.3);
    [-0.9, 0.9].forEach((bx) => goldTrim(b, 0.12, 0.55, 0.55, bx, 0.28, 0));
  }
  function statue(x, z, color = 0xd9c9a0, ry = 0, collide = true) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    rawBox(s, 1.5, 0.3, 1.5, marble, 0, 0.15, 0);
    rawBox(s, 1.05, 1.3, 1.05, marble, 0, 0.95, 0);
    goldTrim(s, 1.2, 0.12, 1.2, 0, 1.66, 0);
    const figure = mat(color, { roughness: 0.45, metalness: 0.35 });
    rawCyl(s, 0.24, 0.38, 1.5, figure, 0, 2.5, 0, 10);
    sph(s, 0.2, color, 0, 3.4, 0, 10, { roughness: 0.5, metalness: 0.3 });
    rawCyl(s, 0.06, 0.07, 0.95, figure, 0.35, 2.75, 0.05, 8).rotation.z = -0.7;
    rawCyl(s, 0.06, 0.07, 0.95, figure, -0.35, 2.75, 0.05, 8).rotation.z = 0.7;
    if (collide) K(x, z, 0.72);
  }
  function flowerBed(x, z, w, d, n = 8, collide = true) {
    rawBox(g, w, 0.16, d, mat(0x7c6a54), x, 0.08, z);
    rawBox(g, w - 0.3, 0.2, d - 0.3, mat(0x5d8a60), x, 0.22, z);
    for (let i = 0; i < n; i++) {
      const fx = x - w / 2 + 0.6 + ((i * 37) % 100) / 100 * (w - 1.2);
      const fz = z - d / 2 + 0.5 + ((i * 61) % 100) / 100 * (d - 1.0);
      sph(g, 0.2, 0, fx, 0.45, fz, 7, {}).material = flowerMats[i % flowerMats.length];
    }
    if (collide) S(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.8);
  }
  function fountain(x, z, r = 2.5, lightColor = 0x9ff0c8, collide = true) {
    rawCyl(g, r + 0.35, r + 0.5, 0.42, marble, x, 0.21, z, 28);
    const wtr = rawCyl(g, r, r, 0.12, 0x7fc4e6, x, 0.45, z, 32); wtr.material = waterSoft; wtr.castShadow = false;
    rawCyl(g, 0.3, 0.55, 1.4, marble, x, 1.15, z, 14);
    rawCyl(g, r * 0.48, r * 0.48, 0.14, marble, x, 1.88, z, 22);
    const w2 = rawCyl(g, r * 0.4, r * 0.4, 0.1, 0x7fc4e6, x, 1.96, z, 22); w2.material = water; w2.castShadow = false;
    rawCyl(g, 0.16, 0.28, 1.4, gold, x, 2.7, z, 10);
    const orb = sph(g, Math.max(0.32, r * 0.13), 0xd9ffe8, x, 3.55 + r * 0.12, z, 14, { emissive: lightColor, emissiveIntensity: 1.7 });
    orb.castShadow = false;
    halo(g, lightColor, r * 2.3, x, 3.55 + r * 0.12, z, 0.36);
    if (collide) K(x, z, r + 0.55, 2.0);
  }
  function gazebo(x, z, r = 2.3) {
    rawCyl(g, r, r + 0.15, 0.16, marble, x, 0.08, z, 20);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      rawCyl(g, 0.13, 0.16, 2.7, marble, x + Math.cos(a) * (r - 0.25), 1.5, z + Math.sin(a) * (r - 0.25), 10);
      K(x + Math.cos(a) * (r - 0.25), z + Math.sin(a) * (r - 0.25), 0.2);
    }
    mesh(g, new THREE.ConeGeometry(r + 0.35, 1.7, 8), roofs[1], x, 3.7, z).rotation.y = PI / 8;
    goldTrim(g, 0.14, 0.5, 0.14, x, 4.75, z);
    sph(g, 0.2, 0xd9f6ff, x, 5.1, z, 10, { emissive: 0x9fe0ff, emissiveIntensity: 1.4 });
  }
  function boat(x, z, ry = 0, axis = 'z') {
    const b = new THREE.Group(); b.position.set(x, 0.16, z); b.rotation.y = ry; b.userData.noMerge = true; g.add(b);
    rawBox(b, 1.15, 0.34, 3.6, darkBlue, 0, 0.15, 0);
    rawBox(b, 0.9, 0.22, 2.7, mat(0x0f1f3a, { roughness: 0.4 }), 0, 0.38, 0);
    rawBox(b, 1.22, 0.1, 3.64, gold, 0, 0.32, 0);
    rawBox(b, 0.26, 0.5, 2.9, mat(0x253d68), 0, 0.7, 0.1);
    goldTrim(b, 0.12, 0.95, 0.12, 0.55, 0.82, -1.1);
    rawBox(b, 0.16, 0.16, 1.1, mat(0x3a5a8a), 0.62, 1.1, 0.55);
    sph(b, 0.18, 0xffe2a8, 0, 1.15, -1.35, 8, { emissive: 0xffb14a, emissiveIntensity: 1.2 });
    b.userData.axis = axis; b.userData.base = new THREE.Vector3(x, 0.16, z); b.userData.phase = x * 0.3 + z * 0.17;
    return b;
  }

  /* ============================================================
     AURORA GRAND ACADEMY — exact centre, 45 x 45 blocks
     ============================================================ */
  flat(45, 45, marble, 0, 0, 0.01);
  flat(5, 31, plazaMat, 0, 7.6, 0.02);
  flat(34, 3.4, plazaMat, 0, 6.5, 0.022);
  /* main palace block of the academy (north side of compound) */
  const ac = new THREE.Group(); g.add(ac);
  rawBox(ac, 34.6, 0.45, 0.9, marble, 0, 0.22, -9.3);
  rawBox(ac, 18, 24, 13.5, walls[0], 0, 12, -15.75);
  rawBox(ac, 19.2, 0.6, 14.7, marble, 0, 24.2, -15.75);
  rawBox(ac, 19.8, 0.35, 15.3, gold, 0, 24.68, -15.75);
  rawBox(ac, 8.2, 12.2, 8.2, walls[1], -13.5, 6.1, -16.2);
  rawBox(ac, 8.2, 12.2, 8.2, walls[1], 13.5, 6.1, -16.2);
  [13.5, -13.5].forEach((sx) => {
    rawBox(ac, 9.0, 0.4, 9.0, marble, sx, 12.35, -16.2);
    mesh(ac, new THREE.SphereGeometry(2.9, 20, 12, 0, PI * 2, 0, PI / 2), roofs[1], sx, 12.5, -16.2).scale.y = 1.15;
    rawCyl(ac, 0.35, 0.55, 0.7, marble, sx, 12.7, -16.2, 16);
    rawCyl(ac, 0.06, 0.11, 2.0, gold, sx, 16.2, -16.2, 8);
    sph(ac, 0.24, 0xd9f6ff, sx, 17.3, -16.2, 10, { emissive: 0x9fe0ff, emissiveIntensity: 1.5 });
  });
  /* great central dome + lantern */
  rawCyl(ac, 4.9, 5.4, 2.2, marble, 0, 25.3, -17.4, 24);
  mesh(ac, new THREE.SphereGeometry(4.7, 28, 16, 0, PI * 2, 0, PI / 2), roofs[0], 0, 26.1, -17.4).scale.y = 1.18;
  mesh(ac, new THREE.TorusGeometry(4.75, 0.16, 8, 32), gold, 0, 26.25, -17.4).rotation.x = PI / 2;
  rawCyl(ac, 1.05, 1.25, 2.3, walls[1], 0, 32.5, -17.4, 16);
  mesh(ac, new THREE.SphereGeometry(1.08, 18, 10, 0, PI * 2, 0, PI / 2), roofs[0], 0, 33.6, -17.4);
  rawCyl(ac, 0.08, 0.16, 2.6, gold, 0, 35.6, -17.4, 8);
  sph(ac, 0.34, 0xd9ffe8, 0, 37.0, -17.4, 12, { emissive: 0x8fe6ff, emissiveIntensity: 1.8 });
  /* clock tower */
  rawBox(ac, 7.4, 43, 6.4, walls[0], 0, 21.5, -12.1);
  rawBox(ac, 8.2, 0.6, 7.2, marble, 0, 27.6, -12.1);
  rawBox(ac, 8.2, 0.6, 7.2, marble, 0, 43.2, -12.1);
  rawBox(ac, 8.8, 0.35, 7.8, gold, 0, 43.7, -12.1);
  for (let i = 0; i < 4; i++) {
    /* local +z points south (i=0), east (1), north (2), west (3) */
    const face = new THREE.Group(); face.rotation.y = (i * PI) / 2; ac.add(face);
    const fz = (i % 2 === 0 ? 3.24 : 3.74);
    mesh(face, new THREE.CircleGeometry(1.9, 28), glow(0xfff2cf, 1.05), 0, 38.6, fz).castShadow = false;
    mesh(face, new THREE.TorusGeometry(1.95, 0.17, 8, 30), gold, 0, 38.6, fz + 0.03);
    const h1 = rawBox(face, 0.2, 1.35, 0.1, darkBlue, 0.35, 39.05, fz + 0.09); h1.rotation.z = -0.9;
    const h2 = rawBox(face, 0.15, 1.0, 0.1, darkBlue, -0.25, 38.85, fz + 0.09); h2.rotation.z = 1.2;
    sph(face, 0.16, gold, 0, 38.6, fz + 0.14, 8);
  }
  mesh(ac, new THREE.ConeGeometry(5.6, 5.2, 4), roofs[2], 0, 46.6, -12.1).rotation.y = PI / 4;
  rawCyl(ac, 0.08, 0.2, 2.8, gold, 0, 50.3, -12.1, 8);
  const acOrb = sph(ac, 0.42, 0xd9ffe8, 0, 51.9, -12.1, 14, { emissive: 0x8fe6ff, emissiveIntensity: 2.0 }); acOrb.castShadow = false;
  halo(ac, 0x9fe0ff, 6, 0, 51.9, -12.1, 0.4);
  /* tall gothic windows on the front of the palace block */
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const wx = i * 2.55, wy = 16.5;
    rawBox(ac, 1.55, 4.0, 0.14, gold, wx, wy, -8.92);
    rawBox(ac, 1.15, 3.6, 0.16, glassWarm, wx, wy, -8.84);
  }
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const wx = i * 2.4;
    rawBox(ac, 1.4, 3.0, 0.14, gold, wx, 8.0, -8.92);
    rawBox(ac, 1.05, 2.65, 0.16, glassWarm, wx, 8.0, -8.84);
  }
  /* grand entrance portico */
  [-6.9, -4.6, -2.3, 2.3, 4.6, 6.9].forEach((cx) => {
    rawCyl(ac, 0.42, 0.52, 11.2, marble, cx, 5.9, -7.0, 14);
    goldTrim(ac, 1.05, 0.36, 1.05, cx, 11.65, -7.0);
    rawBox(ac, 1.15, 0.4, 1.15, marble, cx, 0.4, -7.0);
  });
  rawBox(ac, 15.6, 0.65, 4.4, marble, 0, 12.1, -7.1);
  rawBox(ac, 15.0, 0.4, 3.8, roofs[1], 0, 12.62, -7.1);
  rawBox(ac, 15.8, 0.35, 0.45, gold, 0, 12.0, -4.8);
  sign(ac, 'AURORA GRAND ACADEMY', 'The Royal Institution of Knowledge', 13.2, 2.4, 0, 14.25, -4.72);
  /* academy emblem above the door */
  mesh(ac, new THREE.TorusGeometry(1.0, 0.13, 8, 30), gold, 0, 10.9, -8.8);
  mesh(ac, new THREE.OctahedronGeometry(0.5, 0), turquoise, 0, 10.9, -8.65).scale.z = 0.35;
  /* doors + broad steps into the courtyard */
  rawBox(ac, 4.8, 7.2, 0.18, gold, 0, 3.6, -8.86);
  rawBox(ac, 4.1, 6.6, 0.22, glassDoor, 0, 3.45, -8.74);
  for (let i = 0; i < 4; i++) rawBox(ac, 11 - i * 0.7, 0.12, 1.0, marble, 0, 0.06 + i * 0.055, -8.1 + i * 0.85);
  /* academy side wings framing the courtyard */
  [-19.8, 19.8].forEach((wx, wi) => {
    rawBox(ac, 5.2, 11, 22.6, walls[wi ? 2 : 1], wx, 5.5, 2.2);
    rawBox(ac, 5.9, 0.45, 23.4, marble, wx, 11.2, 2.2);
    rawBox(ac, 5.7, 1.3, 23.0, roofs[wi ? 1 : 0], wx, 12.0, 2.2);
    goldTrim(ac, 5.9, 0.22, 23.2, wx, 12.75, 2.2);
    for (let f = 0; f < 2; f++) for (let j = 0; j < 5; j++) {
      const wz = -6 + j * 4.2, wy = 3.4 + f * 4.2, ix = wx + (wx < 0 ? 2.64 : -2.64);
      rawBox(ac, 0.12, 2.3, 1.35, gold, ix, wy, wz); rawBox(ac, 0.15, 1.95, 1.0, glassWarm, ix + (wx < 0 ? 0.04 : -0.04), wy, wz);
    }
  });
  /* courtyard boundary: low balustrades with an open south gate */
  const acWall = (w, d, x, z) => {
    rawBox(ac, w, 1.25, d, marble, x, 0.62, z);
    goldTrim(ac, w + 0.15, 0.12, d + 0.15, x, 1.3, z);
    S(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 1.6);
  };
  acWall(18.4, 0.45, -13.3, 22.5); acWall(18.4, 0.45, 13.3, 22.5);
  acWall(0.45, 8.2, -22.5, 18.4); acWall(0.45, 8.2, 22.5, 18.4);
  [-4.8, 4.8].forEach((gx) => { rawBox(ac, 0.9, 3.4, 0.9, marble, gx, 1.7, 22.5); goldTrim(ac, 1.2, 0.25, 1.2, gx, 3.5, 22.5); sph(ac, 0.3, 0xd9ffe8, gx, 3.95, 22.5, 10, { emissive: 0x8fe6ff, emissiveIntensity: 1.5 }); K(gx, 22.5, 0.65); });
  goldTrim(ac, 10.4, 0.35, 0.65, 0, 3.95, 22.5);
  sign(ac, 'AURORA GRAND ACADEMY', 'Porte d’Honneur · 150 × 150 Capital', 6.2, 1.0, 0, 4.7, 22.75);
  /* courtyard fountain, gardens, statues, channels */
  fountain(0, 6.5, 2.7, 0x9ff0c8);
  [1, -1].forEach((sx) => {
    flowerBed(sx * 8.8, 1.2, 6.2, 5.0, 9);
    flowerBed(sx * 8.8, 12.0, 6.2, 5.2, 9);
    statue(sx * 14.4, 8.5, 0xd9c9a0, sx > 0 ? -0.4 : 0.4);
    bench(sx * 4.4, 10.5, sx > 0 ? -PI / 2 : PI / 2);
    bench(sx * 4.4, 2.5, sx > 0 ? -PI / 2 : PI / 2);
    gazebo(sx * 13.8, 18.0, 1.7);
    flat(0.45, 7.4, waterSoft, sx * 14.6, 8.5, 0.03).castShadow = false;
  });
  [17.8, -1.8].forEach((gz) => { tree(-10.8, gz, 0.9, 1); tree(10.8, gz, 0.9, 1); });
  lamp(-3.4, 16.5); lamp(3.4, 16.5); lamp(-3.4, -1.5); lamp(3.4, -1.5);
  /* academy colliders: palace block, wings and courtyard furniture */
  S(-17.4, 17.4, -22.6, -8.6, 40);
  S(-22.5, -17.3, -8.8, 13.6, 20); S(17.3, 22.5, -8.8, 13.6, 20);

  /* ============================================================
     ROYAL PALACE — north of the academy, open-front throne hall
     ============================================================ */
  const pal = new THREE.Group(); g.add(pal);
  const PC = -59;
  /* shell walls (walk-in interior) */
  rawBox(pal, 33, 22, 1.6, walls[0], 0, 11, PC - 10.2);
  rawBox(pal, 1.6, 22, 22.4, walls[0], -15.7, 11, PC);
  rawBox(pal, 1.6, 22, 22.4, walls[0], 15.7, 11, PC);
  rawBox(pal, 12.6, 22, 1.6, walls[0], -9.7, 11, PC + 10.2);
  rawBox(pal, 12.6, 22, 1.6, walls[0], 9.7, 11, PC + 10.2);
  rawBox(pal, 7.2, 14.5, 1.6, walls[0], 0, 14.75, PC + 10.2);
  rawBox(pal, 34.4, 0.65, 23.6, marble, 0, 22.15, PC);
  rawBox(pal, 35.2, 0.35, 24.4, gold, 0, 22.62, PC);
  rawBox(pal, 34.2, 1.8, 23.4, roofs[0], 0, 23.6, PC);
  rawBox(pal, 30, 0.5, 20, roofs[2], 0, 24.65, PC);
  /* central royal dome */
  rawCyl(pal, 4.8, 5.3, 2.2, marble, 0, 25.2, PC - 1.2, 24);
  mesh(pal, new THREE.SphereGeometry(4.6, 26, 14, 0, PI * 2, 0, PI / 2), roofs[0], 0, 26.0, PC - 1.2).scale.y = 1.16;
  mesh(pal, new THREE.TorusGeometry(4.65, 0.15, 8, 32), gold, 0, 26.15, PC - 1.2).rotation.x = PI / 2;
  rawCyl(pal, 0.08, 0.16, 2.6, gold, 0, 33.0, PC - 1.2, 8);
  sph(pal, 0.3, 0xffe2a8, 0, 34.3, PC - 1.2, 12, { emissive: 0xffc46a, emissiveIntensity: 1.6 });
  /* palace side pavilions with blue domes */
  [-20.2, 20.2].forEach((sx) => {
    rawBox(pal, 7.0, 17, 16, walls[1], sx, 8.5, PC - 2.0);
    rawBox(pal, 7.9, 0.5, 16.9, marble, sx, 17.2, PC - 2.0);
    rawBox(pal, 7.8, 1.2, 16.8, roofs[2], sx, 18.0, PC - 2.0);
    rawCyl(pal, 2.7, 2.9, 1.4, marble, sx, 18.9, PC - 2.0, 18);
    mesh(pal, new THREE.SphereGeometry(2.65, 20, 12, 0, PI * 2, 0, PI / 2), roofs[1], sx, 19.4, PC - 2.0).scale.y = 1.12;
    rawCyl(pal, 0.05, 0.1, 1.6, gold, sx, 22.4, PC - 2.0, 8);
    sph(pal, 0.2, 0xffe2a8, sx, 23.2, PC - 2.0, 10, { emissive: 0xffc46a, emissiveIntensity: 1.3 });
    S(sx - 3.6, sx + 3.6, PC - 10.2, PC + 6.2, 22);
    /* pavilion windows */
    for (let j = 0; j < 3; j++) {
      for (let f = 0; f < 3; f++) {
        const wy = 4.5 + f * 4.0;
        rawBox(pal, 1.25, 2.3, 0.14, gold, sx - 1.8 + j * 1.8, wy, PC + 6.08);
        rawBox(pal, 0.95, 1.95, 0.16, glassWarm, sx - 1.8 + j * 1.8, wy, PC + 6.14);
      }
    }
  });
  /* front portico: columns + entablature, with the central doorway open */
  [-8.8, -6.6, 6.6, 8.8].forEach((cx) => {
    rawCyl(pal, 0.48, 0.58, 13.5, marble, cx, 6.9, PC + 12.2, 14);
    goldTrim(pal, 1.18, 0.38, 1.18, cx, 13.75, PC + 12.2);
    rawBox(pal, 1.25, 0.45, 1.25, marble, cx, 0.42, PC + 12.2);
    K(cx, PC + 12.2, 0.56);
  });
  rawBox(pal, 22.8, 0.7, 4.4, marble, 0, 14.2, PC + 11.8);
  rawBox(pal, 22.0, 0.42, 3.8, roofs[0], 0, 14.76, PC + 11.8);
  rawBox(pal, 23.2, 0.35, 0.45, gold, 0, 14.08, PC + 14.1);
  sign(pal, 'PALAIS ROYAL D’AURORA', 'Royal Palace · Throne Room · Treasury', 16.5, 2.5, 0, 16.6, PC + 14.22);
  mesh(pal, new THREE.TorusGeometry(0.95, 0.14, 8, 24), gold, 0, 12.4, PC + 11.08);
  mesh(pal, new THREE.OctahedronGeometry(0.48, 0), glow(0xffd66e, 0.6), 0, 12.4, PC + 11.2).scale.z = 0.35;
  /* front facade windows either side of the opening */
  [-5.8, 5.8].forEach((wx) => {
    for (let f = 0; f < 2; f++) {
      rawBox(pal, 2.2, 3.4, 0.16, gold, wx, 7.8 + f * 6.4, PC + 10.96);
      rawBox(pal, 1.8, 3.0, 0.18, glassWarm, wx, 7.8 + f * 6.4, PC + 11.04);
    }
  });
  /* interior: carpet, columns, chandeliers, banners, throne dais */
  const carpetTex = stoneTexture('#8e2434', 'rgba(232,196,106,0.45)', 256, 6); carpetTex.repeat.set(2, 10);
  const carpetMat = new THREE.MeshStandardMaterial({ map: carpetTex, color: 0xffffff, roughness: 0.92 });
  const carpet = plane(pal, 4.8, 20.6, carpetMat, 0, 0.035, PC + 0.2); carpet.rotation.x = -PI / 2; carpet.castShadow = false;
  goldTrim(pal, 0.16, 0.03, 20.6, -2.5, 0.045, PC + 0.2); goldTrim(pal, 0.16, 0.03, 20.6, 2.5, 0.045, PC + 0.2);
  [-5.6, 5.6].forEach((cx) => [-7.2, -1.6, 4.0].forEach((cz) => {
    rawCyl(pal, 0.33, 0.4, 12.5, marble, cx, 6.25, PC + cz, 12);
    goldTrim(pal, 0.95, 0.28, 0.95, cx, 12.55, PC + cz); rawBox(pal, 1.0, 0.35, 1.0, marble, cx, 0.18, PC + cz);
    K(cx, PC + cz, 0.48);
  }));
  [-8.0, -2.0, 4.4].forEach((cz) => {
    rawCyl(pal, 0.05, 0.05, 2.8, gold, 0, 15.2, PC + cz, 6);
    mesh(pal, new THREE.TorusGeometry(1.05, 0.08, 6, 22), gold, 0, 13.5, PC + cz).rotation.x = PI / 2;
    for (let k = -2; k <= 2; k++) sph(pal, 0.15, 0xfff3d6, k * 0.34, 13.0 - Math.abs(k) * 0.05, PC + cz, 8, { emissive: 0xffd08a, emissiveIntensity: 1.6 });
  });
  [-10.0].forEach((cz) => {
    /* royal banners on both side walls */
    [-14.75, 14.75].forEach((bx) => {
      rawBox(pal, 0.08, 4.6, 1.8, mat(0x243d72, { roughness: 0.7 }), bx, 10.6, PC + cz + 3.5);
      rawBox(pal, 0.1, 0.4, 1.95, gold, bx + (bx < 0 ? 0.03 : -0.03), 12.85, PC + cz + 3.5);
      mesh(pal, new THREE.OctahedronGeometry(0.3, 0), glow(0xffd66e, 0.5), bx + (bx < 0 ? 0.09 : -0.09), 10.9, PC + cz + 3.5).scale.x = 0.3;
    });
  });
  /* throne dais at the back */
  rawBox(pal, 9, 0.55, 4.2, marble, 0, 0.28, PC - 7.0);
  rawBox(pal, 7.2, 0.4, 3.0, marble, 0, 0.72, PC - 7.3);
  goldTrim(pal, 9.2, 0.1, 4.4, 0, 0.62, PC - 7.0);
  rawBox(pal, 2.8, 3.2, 1.2, gold, 0, 2.55, PC - 8.2);
  rawBox(pal, 2.1, 2.2, 0.8, mat(0x8e2434, { roughness: 0.8 }), 0, 2.4, PC - 7.7);
  goldTrim(pal, 3.2, 0.3, 1.4, 0, 4.25, PC - 8.2);
  S(-4.5, 4.5, PC - 9.2, PC - 4.9, 4.4);
  flat(30.8, 20.0, marble, 0, PC + 0.2, 0.024);
  /* palace collider shell: leave the central doorway open to walk in */
  S(-16.5, 16.5, PC - 11.0, PC - 9.4, 24);
  S(-16.5, -14.9, PC - 9.4, PC + 11.0, 24); S(14.9, 16.5, PC - 9.4, PC + 11.0, 24);
  S(-16.5, -3.6, PC + 9.4, PC + 11.0, 24); S(3.6, 16.5, PC + 9.4, PC + 11.0, 24);

  /* Royal garden: parterres, statues, fountain, benches, lamps */
  flat(16, 15, mat(0x6f9e78, { roughness: 0.95 }), -14, -38, 0.014);
  flat(16, 15, mat(0x6f9e78, { roughness: 0.95 }), 14, -38, 0.014);
  [-14, 14].forEach((gx, i) => {
    flowerBed(gx, -35.5, 9, 4.2, 12); flowerBed(gx, -42.0, 9, 4.2, 12);
    statue(gx + (i ? 5.8 : -5.8), -38.5, 0xe6dcc4, i ? 0.5 : -0.5, false);
  });
  fountain(0, -37.5, 2.2, 0xffe2a8);
  [(-44), (-32)].forEach((bz) => { bench(-8.8, bz, PI / 2); bench(8.8, bz, -PI / 2); });
  [-46.2, -41, -30.5].forEach((lx) => { lamp(-3.8, lx); lamp(3.8, lx); });
  [-6, 0, 6].forEach((tx) => { tree(tx * 3.1, -31.5, 0.9, 1); });
  /* palace front steps (shallow visual slabs) */
  [0, 1, 2].forEach((i) => rawBox(g, 12 - i * 0.8, 0.1, 0.9, marble, 0, 0.05 + i * 0.045, -46.5 + i * 0.85));

  /* ============================================================
     PARAMETRIC GRAND BUILDING (palaces, museums, shops, houses)
     ============================================================ */
  function grandBuilding(spec) {
    const {
      x, z, w, d, h, wall = 0, roof = 0, cols = false, dome = false, turrets = false, balcony = false,
      face = 'south', name = '', sub = '', floors = Math.max(2, Math.round(h / 3.6)), signW, signH = 1.15,
      awning = null, storefront = false, terrace = false, extra = null, pad = null
    } = spec;
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = face === 'north' ? PI : 0; g.add(b);
    const wm = walls[wall % walls.length], rm = roofs[roof % roofs.length];
    rawBox(b, w, h, d, wm, 0, h / 2, 0);
    rawBox(b, w + 0.5, 0.38, d + 0.5, stone, 0, 0.19, 0);
    rawBox(b, w + 0.8, 0.32, d + 0.8, marble, 0, h + 0.16, 0);
    rawBox(b, w + 0.9, 0.16, d + 0.9, gold, 0, h + 0.36, 0);
    if (terrace) {
      rawBox(b, w - 0.3, 0.22, d - 0.3, stone, 0, h + 0.55, 0);
      rawBox(b, w, 0.55, 0.24, wm, 0, h + 0.92, d / 2 - 0.12);
      rawBox(b, w, 0.55, 0.24, wm, 0, h + 0.92, -d / 2 + 0.12);
      rawBox(b, 0.24, 0.55, d, wm, -w / 2 + 0.12, h + 0.92, 0);
      rawBox(b, 0.24, 0.55, d, wm, w / 2 - 0.12, h + 0.92, 0);
      rawBox(b, 2.6, 0.16, 1.8, mat(0xb08d6c, { roughness: 0.7 }), -w * 0.16, h + 2.25, d * 0.14);
      [-1.1, 1.1].forEach((px) => rawBox(b, 0.12, 1.6, 0.12, marble, -w * 0.16 + px, h + 1.4, d * 0.14));
      rawBox(b, 2.4, 0.36, 0.5, hedge, -w * 0.16, h + 0.97, -d * 0.2);
      for (let i = 0; i < 5; i++) sph(b, 0.17, 0, -w * 0.16 - 0.8 + i * 0.4, h + 1.2, -d * 0.2, 7, {}).material = flowerMats[i % flowerMats.length];
    } else {
      rawBox(b, w - 0.8, 1.6, d - 0.8, rm, 0, h + 1.15, 0);
      rawBox(b, w - 1.6, 0.28, d - 1.6, roofs[(roof + 2) % roofs.length], 0, h + 2.05, 0);
      goldTrim(b, w - 1.0, 0.12, d - 1.0, 0, h + 2.25, 0);
    }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => rawBox(b, 0.32, h + 0.2, 0.32, stone, sx * (w / 2 - 0.16), h / 2, sz * (d / 2 - 0.16)));
    const floorsN = Math.max(2, floors);
    const nF = Math.max(2, Math.round(w / 3.0)), nS = Math.max(1, Math.round(d / 3.6));
    const winH = h > 17 ? 2.3 : 1.9, winW = 1.05;
    for (let f = 1; f < floorsN; f++) {
      const y = 6.4 + (floorsN === 2 ? 0 : ((h - 7.8 - winH) * (f - 1)) / (floorsN - 2));
      for (let i = 0; i < nF; i++) {
        const wx = -w / 2 + (w * (i + 0.5)) / nF;
        [-1, 1].forEach((sz) => {
          rawBox(b, 1.4, winH + 0.32, 0.1, gold, wx, y, sz * (d / 2 + 0.045));
          rawBox(b, winW, winH, 0.12, f % 2 ? glassWarm : glassCool, wx, y, sz * (d / 2 + 0.09));
        });
      }
      for (let i = 0; i < nS; i++) {
        const wz = -d / 2 + (d * (i + 0.5)) / nS;
        [-1, 1].forEach((sx) => {
          rawBox(b, 0.1, winH + 0.32, 1.4, gold, sx * (w / 2 + 0.045), y, wz);
          rawBox(b, 0.12, winH, winW, f % 2 ? glassCool : glassWarm, sx * (w / 2 + 0.09), y, wz);
        });
      }
    }
    const doorW = storefront ? Math.min(1.8, w * 0.34) : Math.min(2.2, w * 0.28);
    rawBox(b, doorW + 0.45, 3.55, 0.14, gold, 0, 1.8, d / 2 + 0.05);
    rawBox(b, doorW, 3.2, 0.16, glassDoor, 0, 1.65, d / 2 + 0.1);
    if (storefront) {
      const sw = Math.max(0.8, (w - doorW) / 2 - 0.8);
      [-1, 1].forEach((sx) => {
        const cx = sx * (doorW / 2 + sw / 2 + 0.32);
        rawBox(b, sw, 2.5, 0.12, gold, cx, 1.95, d / 2 + 0.05);
        rawBox(b, Math.max(0.4, sw - 0.32), 2.2, 0.14, glassWarm, cx, 1.95, d / 2 + 0.1);
      });
    }
    let colH = 0;
    if (cols && w >= 6.5) {
      colH = Math.min(h - 3, Math.max(6.2, h * 0.42));
      const colN = Math.min(6, Math.max(4, Math.round(w / 4.0)));
      for (let i = 0; i < colN; i++) {
        const cx = -w * 0.36 + (i * (w * 0.72)) / (colN - 1);
        rawCyl(b, 0.27, 0.34, colH, marble, cx, colH / 2, d / 2 + 1.15, 12);
        goldTrim(b, 0.74, 0.24, 0.74, cx, colH + 0.14, d / 2 + 1.15);
        rawBox(b, 0.8, 0.3, 0.8, marble, cx, 0.15, d / 2 + 1.15);
      }
      rawBox(b, w * 0.82 + 1.1, 0.5, 2.9, marble, 0, colH + 0.58, d / 2 + 1.05);
      rawBox(b, w * 0.8, 0.3, 2.5, rm, 0, colH + 1.0, d / 2 + 1.0);
      rawBox(b, w * 0.84, 0.24, 0.4, gold, 0, colH + 0.42, d / 2 + 2.45);
    }
    if (balcony && h >= 12) {
      const by = h * 0.57, bw = w * 0.5;
      rawBox(b, bw, 0.18, 0.95, marble, 0, by, d / 2 + 0.5);
      rawBox(b, bw, 0.7, 0.1, gold, 0, by + 0.45, d / 2 + 0.95);
      [-bw / 2, bw / 2].forEach((bx) => rawBox(b, 0.1, 0.7, 0.95, gold, bx, by + 0.45, d / 2 + 0.5));
    }
    if (turrets && h >= 12 && w >= 8) {
      [-1, 1].forEach((sx) => {
        const tx = sx * (w / 2 - 0.55), tz = d / 2 - 0.55;
        rawCyl(b, 0.62, 0.72, h + 2.6, marble, tx, (h + 2.6) / 2, tz, 12);
        mesh(b, new THREE.ConeGeometry(0.95, 2.3, 14), rm, tx, h + 3.85, tz);
        goldTrim(b, 0.08, 1.1, 0.08, tx, h + 5.3, tz);
        sph(b, 0.16, 0xffe2a8, tx, h + 5.95, tz, 8, { emissive: 0xffc46a, emissiveIntensity: 1.2 });
      });
    }
    if (dome) {
      const dr = Math.min(w, d) * 0.3;
      rawCyl(b, dr * 0.94, dr * 1.04, 1.5, marble, 0, h + 2.35, 0, 20);
      const dm = mesh(b, new THREE.SphereGeometry(dr, 22, 12, 0, PI * 2, 0, PI / 2), roofs[(roof + 1) % roofs.length], 0, h + 3.0, 0); dm.scale.y = 1.14;
      mesh(b, new THREE.TorusGeometry(dr + 0.02, 0.11, 8, 28), gold, 0, h + 3.12, 0).rotation.x = PI / 2;
      rawCyl(b, 0.05, 0.11, 1.9, gold, 0, h + 3.0 + dr * 1.2 + 0.7, 0, 8);
      sph(b, 0.2, 0xd9f6ff, 0, h + 3.0 + dr * 1.2 + 1.75, 0, 10, { emissive: 0x9fe0ff, emissiveIntensity: 1.5 });
    }
    if (awning != null) {
      const canopy = rawBox(b, w * 0.82, 0.12, 1.5, awningMats[awning % awningMats.length], 0, 3.3, d / 2 + 0.72); canopy.rotation.x = 0.2;
      rawBox(b, w * 0.82, 0.22, 0.08, gold, 0, 3.0, d / 2 + 1.42);
    }
    if (name) {
      const sw = signW || Math.min(w * 0.78, 10.5), sh = signH;
      const sy = colH ? colH + 1.7 : (awning != null ? 4.45 : 4.35);
      const sz = colH ? d / 2 + 2.5 : d / 2 + 0.18;
      sign(b, name, sub, sw, sh, 0, sy, sz);
    }
    if (extra) extra(b, { colH });
    const fp = pad != null ? pad : (cols && w >= 6.5 ? 2.8 : 0.35);
    const x0 = x - w / 2 - 0.35, x1 = x + w / 2 + 0.35;
    if (face === 'north') S(x0, x1, z - d / 2 - fp, z + d / 2 + 0.35, Math.max(8, h + 2));
    else S(x0, x1, z - d / 2 - 0.35, z + d / 2 + fp, Math.max(8, h + 2));
    return b;
  }

  /* ============================================================
     AURORA NATIONAL MUSEUM — walk-in ground floor gallery
     ============================================================ */
  (function nationalMuseum() {
    const x = 33.8, z = -63.5, w = 9.8, d = 14, h = 14;
    const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b);
    const wm = walls[0], rm = roofs[1];
    rawBox(b, w, 0.35, d, rockFloorM(), 0, 0.18, 0);
    rawBox(b, 0.7, h, d, wm, -w / 2 + 0.35, h / 2, 0); rawBox(b, 0.7, h, d, wm, w / 2 - 0.35, h / 2, 0);
    rawBox(b, w, h, 0.7, wm, 0, h / 2, -d / 2 + 0.35);
    rawBox(b, 1.9, h, 0.7, wm, -w / 2 + 0.95, h / 2, d / 2 - 0.35); rawBox(b, 1.9, h, 0.7, wm, w / 2 - 0.95, h / 2, d / 2 - 0.35);
    rawBox(b, 3.4, h - 4.6, 0.7, wm, 0, (h + 4.6) / 2, d / 2 - 0.35);
    rawBox(b, w + 0.8, 0.4, d + 0.8, marble, 0, h + 0.2, 0); rawBox(b, w + 0.9, 0.16, d + 0.9, gold, 0, h + 0.48, 0);
    rawBox(b, w - 0.8, 1.5, d - 0.8, rm, 0, h + 1.25, 0); rawBox(b, w - 1.8, 0.25, d - 1.8, roofs[2], 0, h + 2.1, 0);
    rawCyl(b, 2.3, 2.6, 1.3, marble, 0, h + 2.8, 0, 18);
    mesh(b, new THREE.SphereGeometry(2.25, 20, 12, 0, PI * 2, 0, PI / 2), roofs[1], 0, h + 3.35, 0).scale.y = 1.12;
    rawCyl(b, 0.05, 0.1, 1.8, gold, 0, h + 6.2, 0, 8); sph(b, 0.2, 0xffe2a8, 0, h + 7.1, 0, 10, { emissive: 0xffc46a, emissiveIntensity: 1.4 });
    [-1.95, 1.95].forEach((cx) => { rawCyl(b, 0.34, 0.42, 8.5, marble, cx, 4.25, d / 2 + 0.55, 12); goldTrim(b, 0.92, 0.3, 0.92, cx, 8.6, d / 2 + 0.55); K(x + cx, z + d / 2 + 0.55, 0.46); });
    rawBox(b, 5.6, 0.55, 2.4, marble, 0, 9.0, d / 2 + 0.3);
    sign(b, 'AURORA NATIONAL MUSEUM', 'National treasures of light and time', 8.2, 1.5, 0, 11.6, d / 2 + 0.02);
    mesh(b, new THREE.TorusGeometry(0.62, 0.1, 8, 24), gold, 0, 10.15, d / 2 + 0.78);
    /* interior displays */
    const floor = plane(b, w - 1.4, d - 1.4, marble, 0, 0.04, 0); floor.rotation.x = -PI / 2; floor.castShadow = false;
    [[-2.3, -3.6, 0], [2.3, -3.6, 1], [-2.3, 2.0, 2], [2.3, 2.0, 3]].forEach(([px, pz, kind]) => {
      rawBox(b, 1.3, 0.9, 1.3, marble, px, 0.6, pz); goldTrim(b, 1.42, 0.12, 1.42, px, 1.08, pz);
      rawBox(b, 1.05, 0.1, 1.05, glow(0x9fe0ff, 0.5), px, 1.75, pz).castShadow = false;
      if (kind === 0) { mesh(b, new THREE.OctahedronGeometry(0.34, 0), glow(0xffd66e, 0.7), px, 1.45, pz); }
      else if (kind === 1) { rawCyl(b, 0.12, 0.26, 0.55, gold, px, 1.42, pz, 12); }
      else if (kind === 2) { mesh(b, new THREE.TorusKnotGeometry(0.2, 0.06, 40, 8), turquoise, px, 1.42, pz); }
      else { mesh(b, new THREE.ConeGeometry(0.24, 0.62, 5), mat(0xb8c8d8, { metalness: 0.4 }), px, 1.45, pz); }
      K(x + px, z + pz, 0.78);
    });
    [-5.3, 5.3].forEach((wz) => [-3.0, 1.0].forEach((wx) => { rawBox(b, 0.1, 2.6, 2.0, gold, -w / 2 + 0.78, 6.4, wz); rawBox(b, 0.12, 2.25, 1.65, glassWarm, -w / 2 + 0.86, 6.4, wz); rawBox(b, 0.1, 2.6, 2.0, gold, w / 2 - 0.78, 6.4, wz); rawBox(b, 0.12, 2.25, 1.65, glassCool, w / 2 - 0.86, 6.4, wz); void wx; }));
    rawCyl(b, 0.05, 0.05, 2.2, gold, 0, 11.2, 0, 6);
    for (let i = -2; i <= 2; i++) sph(b, 0.17, 0xfff3d6, i * 0.32, 10.0 + Math.abs(i) * -0.08, 0, 8, { emissive: 0xffd08a, emissiveIntensity: 1.5 });
    /* colliders keep the doorway open */
    S(x - w / 2, x + w / 2, z - d / 2, z - d / 2 + 0.72, 20);
    S(x - w / 2, x - w / 2 + 0.72, z - d / 2, z + d / 2, 20); S(x + w / 2 - 0.72, x + w / 2, z - d / 2, z + d / 2, 20);
    S(x - w / 2, x - 1.7, z + d / 2 - 0.72, z + d / 2, 20); S(x + 1.7, x + w / 2, z + d / 2 - 0.72, z + d / 2, 20);
    function rockFloorM() { return mat(0xe9e4d8, { roughness: 0.7 }); }
  })();

  /* ============================================================
     ROYAL DISTRICT — government buildings (north-west)
     ============================================================ */
  [
    { x: -61.5, z: -63.5, w: 18, d: 13, h: 16, wall: 1, roof: 0, cols: true, dome: true, turrets: true, balcony: true, name: 'ROYAL COUNCIL', sub: 'High Council of Aurora' },
    { x: -66.5, z: -38.5, w: 8.6, d: 14, h: 14, wall: 0, roof: 2, cols: false, turrets: true, balcony: true, name: 'MINISTRY OF ADMINISTRATION', sub: 'State affairs & archives' },
    { x: -56.5, z: -38.5, w: 8.6, d: 14, h: 13, wall: 3, roof: 1, cols: false, balcony: true, name: 'GOVERNMENT OFFICES', sub: 'Offices of the capital' },
    { x: -38.3, z: -63.0, w: 6.2, d: 13, h: 13, wall: 2, roof: 0, name: 'ROYAL COURT', sub: 'Palace of Justice' },
    { x: -32.1, z: -63.0, w: 6.2, d: 13, h: 13, wall: 4, roof: 2, name: 'ROYAL TREASURY', sub: 'Gold reserve of Aurora' },
    { x: -38.3, z: -39.0, w: 6.2, d: 14, h: 13, wall: 0, roof: 1, name: 'DIPLOMATIC RECEPTION', sub: 'Hall of envoys' },
    { x: -32.1, z: -39.0, w: 6.2, d: 14, h: 12, wall: 3, roof: 3, name: 'ROYAL GUARD HQ', sub: 'Crown guard of Aurora' }
  ].forEach((sp) => grandBuilding(sp));

  /* ============================================================
     MUSEUM & CULTURAL DISTRICT — north-east
     ============================================================ */
  [
    { x: 44.3, z: -63.5, w: 9.6, d: 13, h: 14, wall: 1, roof: 0, cols: true, dome: true, name: 'HISTORICAL MUSEUM', sub: 'Five centuries of Aurora' },
    { x: 54.8, z: -63.5, w: 9.6, d: 13, h: 14, wall: 4, roof: 1, cols: true, balcony: true, name: 'ROYAL ART MUSEUM', sub: 'Paintings & sculpture' },
    { x: 65.3, z: -63.5, w: 9.6, d: 13, h: 13, wall: 2, roof: 3, cols: true, name: 'NATURAL HISTORY MUSEUM', sub: 'Stars, stones & living things' },
    { x: 33.8, z: -39.5, w: 9.6, d: 15, h: 14, wall: 3, roof: 2, cols: true, name: 'ARCHAEOLOGICAL HALL', sub: 'Lost cities of the old world' },
    { x: 44.3, z: -39.5, w: 9.6, d: 15, h: 13, wall: 0, roof: 0, cols: true, turrets: true, name: 'ANCIENT ARTIFACT GALLERY', sub: 'Relics of the first kingdoms' },
    { x: 54.8, z: -39.5, w: 9.6, d: 15, h: 15, wall: 1, roof: 1, cols: true, dome: true, name: 'HISTORICAL LIBRARY', sub: 'Manuscripts & royal charters' },
    { x: 65.3, z: -39.5, w: 9.6, d: 15, h: 13, wall: 4, roof: 2, cols: true, balcony: true, name: 'CULTURAL EXHIBITION CENTER', sub: 'Festivals, music & light' }
  ].forEach((sp) => grandBuilding(sp));

  /* ============================================================
     COMMERCIAL DISTRICT — south-west shops & arcade
     ============================================================ */
  const shopNames = [
    ['LUXURY BOUTIQUE', 'Haute couture'], ['JEWELRY', 'Gold & crystal'], ['BAKERY', 'Fresh every morning'], ['CLOTHING', 'Aurora fashion'], ['ANTIQUE SHOP', 'Treasures of the past']
  ];
  shopNames.forEach(([name, sub], i) => {
    grandBuilding({ x: -70.1 + i * 4.45, z: 38.5, w: 4.0, d: 11, h: 8.2 + (i % 3) * 0.7, wall: i % 5, roof: i % 4, storefront: true, awning: i, name, sub, signW: 3.6, signH: 0.9, pad: 1.5 });
  });
  [['BOOKSTORE', 'Paper & ink'], ['FLOWER SHOP', 'Roses of Aurora'], ['GROCERY & GENERAL STORE', 'Daily needs'], ['TEA & SPICE HOUSE', 'Harvest of the east']].forEach(([name, sub], i) => {
    grandBuilding({ x: -40.325 + i * 3.55, z: 38.5, w: 3.2, d: 11, h: 8.4 + (i % 2) * 0.8, wall: (i + 2) % 5, roof: (i + 1) % 4, storefront: true, awning: (i + 2) % 5, name, sub, signW: 2.95, signH: 0.86, pad: 1.5 });
  });
  /* shopping arcade gateway over the east shop lane */
  [-38.2, -31.8].forEach((px) => { rawCyl(g, 0.14, 0.2, 5.2, marble, px, 2.6, 46.8, 10); grayBase(px, 46.8); });
  rawBox(g, 7.2, 0.42, 0.42, marble, -35, 5.25, 46.8); rawBox(g, 7.7, 0.16, 0.6, gold, -35, 5.54, 46.8);
  sign(g, 'AURORA SHOPPING ARCADE', 'Galeries d’Aurora · boutiques & ateliers', 6.4, 1.05, -35, 4.55, 47.04);
  /* waterfront row on the west side of the Grand Canal */
  grandBuilding({ x: -35, z: -15, w: 12, d: 11, h: 17, wall: 4, roof: 2, cols: true, balcony: true, turrets: true, name: 'AURORA GRAND HOTEL', sub: 'Five stars on the Grand Canal' });
  grandBuilding({ x: -35, z: 0, w: 12, d: 11, h: 12, wall: 0, roof: 1, cols: true, storefront: true, awning: 1, name: 'LE GRAND RESTAURANT', sub: 'Cuisine de la capitale', signW: 8.4, signH: 1.0 });
  grandBuilding({ x: -35, z: 15, w: 12, d: 11, h: 11, wall: 2, roof: 3, cols: true, storefront: true, awning: 2, name: 'KAFE LANGIT', sub: 'Sky Café · warm drinks above the canal', signW: 8.4, signH: 1.0 });
  /* outdoor café tables along the waterfront */
  [[-18.4, 44.0], [-14.2, 46.8], [-10.9, 46.7]].forEach(([tx, tz]) => {
    rawCyl(g, 0.05, 0.08, 0.75, gold, tx, 0.38, tz, 8); rawCyl(g, 0.62, 0.62, 0.08, marble, tx, 0.8, tz, 12);
    sph(g, 0.14, 0xffe2a8, tx, 1.0, tz, 8, { emissive: 0xffc46a, emissiveIntensity: 1.0 });
    [-0.85, 0.85].forEach((ox) => rawBox(g, 0.4, 0.45, 0.4, mat(0x6a7fa8), tx + ox, 0.24, tz));
    K(tx, tz, 0.66, 1.2);
  });
  /* market awnings between the shops */
  [[-65.6, 46.6, 0], [-60.4, 46.6, 1], [-55.0, 46.6, 2]].forEach(([ax, az, ai]) => {
    const aw = rawBox(g, 4.2, 0.12, 2.6, awningMats[ai], ax, 2.5, az); aw.rotation.x = 0.16;
    [-1.9, 1.9].forEach((ox) => { rawCyl(g, 0.06, 0.08, 2.4, gold, ax + ox, 1.2, az - 1.0, 8); K(ax + ox, az - 1.0, 0.16); });
  });

  /* ============================================================
     HOSPITAL AND MEDICAL DISTRICT — west strip
     ============================================================ */
  grandBuilding({ x: -61.5, z: -1, w: 19, d: 26, h: 20, wall: 0, roof: 3, cols: true, dome: true, turrets: true, balcony: true, name: 'GRAND CENTRAL HOSPITAL', sub: 'Emergency · Surgery · Medical Laboratories' });
  [
    { x: -66, z: 19.0, w: 6.0, d: 3.6, h: 4.2, wall: 2, roof: 3, cols: false, name: 'EMERGENCY', sub: 'Urgences 24h', signW: 5.0, signH: 0.9, pad: 0.2, floors: 1 },
  ].forEach(() => {});
  /* emergency entrance canopy + medical cross */
  rawBox(g, 9.0, 0.35, 3.4, turquoise, -61.5, 4.2, 16.2);
  rawBox(g, 3.2, 0.5, 0.12, glow(0x8fe6ff, 0.9), -61.5, 4.35, 17.95); rawBox(g, 0.5, 1.4, 0.12, glow(0x8fe6ff, 0.9), -61.5, 5.0, 17.95);
  sign(g, 'EMERGENCY · URGENCES', 'Open day and night', 5.2, 1.0, -61.5, 5.9, 18.0);
  [-64.2, -58.8].forEach((cx) => { rawCyl(g, 0.16, 0.2, 4.0, marble, cx, 2.0, 17.8, 10); K(cx, 17.8, 0.25); });
  flowerBed(-68.8, 17.5, 3.2, 5.0, 6); flowerBed(-54.2, 17.5, 3.2, 5.0, 6);
  bench(-68.5, 21.8, 0); bench(-54.5, 21.8, 0);

  /* ============================================================
     OPERA & ENTERTAINMENT DISTRICT — south-east
     ============================================================ */
  grandBuilding({
    x: 61, z: 37.5, w: 21, d: 18, h: 24, wall: 1, roof: 0, cols: true, dome: true, turrets: true, balcony: true,
    name: 'GRAND AURORA OPERA HOUSE', sub: 'Opéra · Théâtre · Salle de Concert', signW: 17, signH: 2.3,
    extra: (b, { colH }) => {
      sign(b, 'THÉÂTRE', '', 3.3, 0.72, -7.2, colH + 0.6, 11.99);
      sign(b, 'SALLE DE CONCERT', '', 4.3, 0.72, 7.0, colH + 0.6, 11.99);
    }
  });
  grandBuilding({ x: 31.55, z: 37, w: 6.0, d: 15, h: 13, wall: 2, roof: 2, cols: false, balcony: true, name: 'AURORA CINEMA', sub: 'Salle de cinéma' });
  grandBuilding({ x: 38.2, z: 37, w: 6.0, d: 15, h: 14, wall: 3, roof: 1, cols: false, turrets: false, balcony: true, name: 'AURORA MUSIC ACADEMY', sub: 'Conservatoire de musique' });
  /* cinema marquee + opera queue planters */
  rawBox(g, 4.6, 0.35, 1.2, mat(0x8f2f45), 31.55, 3.9, 45.0);
  for (let i = 0; i < 7; i++) sph(g, 0.12, 0xfff3d6, 29.6 + i * 0.65, 3.86, 45.62, 6, { emissive: 0xffd08a, emissiveIntensity: 1.5 });

  /* ============================================================
     GARE D’AURORA — south terminal on the central axis
     ============================================================ */
  grandBuilding({ x: 0, z: 71.3, w: 23.4, d: 3.2, h: 10.5, wall: 2, roof: 0, cols: false, dome: true, turrets: true, face: 'north', name: 'GARE D’AURORA', sub: 'Stasiun Kereta Aurora · Peron Selatan', signW: 12.0, signH: 1.45, pad: 0.2, floors: 2 });
  rawBox(g, 17, 0.26, 4.2, turquoise, 0, 4.35, 67.6);
  [0, 1.5, 3.0].forEach((i) => goldTrim(g, 17.2, 0.12, 0.2, 0, 4.2, 65.65 + i * 1.9));
  [-8.2, 8.2].forEach((cx) => { rawCyl(g, 0.18, 0.22, 4.2, marble, cx, 2.1, 69.4, 10); K(cx, 69.4, 0.28); });
  [-0.72, 0.72].forEach((rz) => { const rail = rawBox(g, 58, 0.1, 0.12, gold, 0, 0.06, 67.6 + rz); rail.castShadow = false; });
  bench(-8.6, 65.2, 0); bench(8.6, 65.2, 0);
  /* Aurora Express train — animated by activities.updateTrainTrip */
  const train = new THREE.Group(); train.position.set(0, 0, 67.6); train.userData.noMerge = true; g.add(train);
  const trainBody = mat(0x2f6b8a, { roughness: 0.36, metalness: 0.45 });
  rawBox(train, 18, 2.5, 2.8, trainBody, 0, 2.05, 0);
  rawBox(train, 18.4, 0.3, 3.1, gold, 0, 3.45, 0); rawBox(train, 18.4, 0.28, 3.1, gold, 0, 0.85, 0);
  for (let i = 0; i < 7; i++) {
    [-1, 1].forEach((sz) => rawBox(train, 1.55, 1.15, 0.08, glassWarm, -7.4 + i * 2.45, 2.5, sz * 1.43));
  }
  [-9.2, 9.2].forEach((ex) => {
    sph(train, 0.3, 0xfff2cc, ex, 2.2, 0.85, 12, { emissive: 0xffd08a, emissiveIntensity: 2 });
    sph(train, 0.3, 0xfff2cc, ex, 2.2, -0.85, 12, { emissive: 0xffd08a, emissiveIntensity: 2 });
  });
  halo(train, 0xffe2a8, 3.2, 9.5, 2.2, 0, 0.45);
  sign(train, 'AURORA EXPRESS', '', 6.5, 1.2, 2.5, 1.75, 1.46);
  sign(train, 'AURORA EXPRESS', '', 6.5, 1.2, 2.5, 1.75, -1.46, PI);
  [-6, 6].forEach((wx) => [-1, 1].forEach((wz) => rawCyl(train, 0.46, 0.46, 0.24, darkBlue, wx, 0.5, wz * 0.95, 14).rotation.x = PI / 2));

  /* ============================================================
     RESIDENTIAL DISTRICT — south waterfront houses
     ============================================================ */
  const houseRows = [
    { x0: -72.2, x1: -50.8, n: 3, hs: [9.5, 12.5, 8.8] },
    { x0: -41.8, x1: -12.2, n: 4, hs: [8.8, 11.5, 9.4, 12.0] },
    { x0: 12.2, x1: 42.3, n: 4, hs: [11.8, 9.0, 12.4, 8.9] },
    { x0: 50.0, x1: 72.2, n: 3, hs: [9.2, 12.0, 9.0] }
  ];
  let houseIdx = 0;
  houseRows.forEach((row) => {
    const gap = 0.55, w = (row.x1 - row.x0 - gap * (row.n - 1)) / row.n;
    for (let i = 0; i < row.n; i++) {
      const x = row.x0 + w / 2 + i * (w + gap), h = row.hs[i % row.hs.length];
      const big = h >= 11.5;
      grandBuilding({ x, z: 68.9, w, d: 7.2, h, wall: houseIdx % 5, roof: houseIdx % 4, face: 'north', terrace: !big && houseIdx % 2 === 0, balcony: big, cols: false, pad: 0.3, floors: big ? 3 : 2, name: '' });
      /* small front steps and flower boxes on the canal side */
      rawBox(g, w * 0.35, 0.14, 0.8, marble, x, 0.07, 64.95);
      rawBox(g, w * 0.42, 0.34, 0.45, hedge, x - w * 0.22, 0.62, 65.35);
      for (let k = 0; k < 4; k++) sph(g, 0.14, 0, x - w * 0.36 + k * w * 0.24, 0.86, 65.35, 6, {}).material = flowerMats[(houseIdx + k) % flowerMats.length];
      houseIdx++;
    }
  });

  /* ============================================================
     CENTRAL BOTANICAL GARDEN — east strip (42 x 45)
     ============================================================ */
  flat(43.4, 45.0, mat(0x78a67e, { roughness: 0.95 }), 50.3, 0, 0.012);
  flat(3.0, 44.5, marble, 52, 0, 0.022); flat(42.6, 3.0, marble, 50.3, 4.5, 0.022);
  grandBuilding({ x: 52, z: -12, w: 12, d: 11, h: 9, wall: 2, roof: 3, cols: true, dome: true, name: 'CRYSTAL CONSERVATORY', sub: 'Kubah Polaris · Royal Botanical Glasshouse', signW: 9.5, signH: 1.3 });
  fountain(52, 6.5, 2.5, 0x8fe6ff);
  /* lake with stone rim */
  const lake = mesh(g, new THREE.CircleGeometry(4.7, 36), waterSoft, 64.5, 0.045, 10.5); lake.rotation.x = -PI / 2; lake.castShadow = false;
  mesh(g, new THREE.TorusGeometry(4.8, 0.25, 8, 40), marble, 64.5, 0.16, 10.5).rotation.x = PI / 2;
  K(64.5, 10.5, 5.05, 2.0);
  /* balloon */
  const bal = new THREE.Group(); bal.position.set(39.5, 0, 8.3); g.add(bal);
  const bg = mesh(bal, new THREE.SphereGeometry(1.25, 18, 14), mat(0xffb36b, { roughness: 0.55 }), 0, 6.2, 0); bg.scale.y = 1.18;
  rawCyl(bal, 0.06, 0.06, 1.2, gold, 0, 4.45, 0, 6);
  rawBox(bal, 0.72, 0.62, 0.72, mat(0x9a8065), 0, 3.75, 0);
  sph(bal, 0.34, 0xfff3d6, 0, 5.2, 0, 10, { emissive: 0xffc98a, emissiveIntensity: 1.2 });
  sign(bal, 'BALON CUACA', 'Baca udara & angin', 2.4, 0.75, 0, 2.75, 0.37);
  K(39.5, 8.3, 0.75, 3.2);
  /* snow play corner */
  const snowM = mat(0xf4fafd, { roughness: 0.95 });
  const rink = rawCyl(g, 2.7, 2.7, 0.06, 0xbfe6ff, 33.0, 0.05, 15.3, 24); rink.material = glassCool; rink.castShadow = false; rink.scale.z = 0.8;
  mesh(g, new THREE.TorusGeometry(2.7, 0.12, 8, 28), marble, 33.0, 0.1, 15.3).rotation.x = PI / 2;
  const sm = new THREE.Group(); sm.position.set(36.4, 0, 15.0); g.add(sm);
  mesh(sm, new THREE.SphereGeometry(0.8, 16, 12), snowM, 0, 0.75, 0); mesh(sm, new THREE.SphereGeometry(0.5, 16, 12), snowM, 0, 1.9, 0);
  sph(sm, 0.1, 0x232a48, -0.17, 2.02, 0.44, 8); sph(sm, 0.1, 0x232a48, 0.17, 2.02, 0.44, 8);
  rawBox(sm, 0.48, 1.1, 0.64, mat(0x8f7bd6), 0, 1.28, 0);
  K(36.4, 15.0, 0.62);
  sign(g, 'TAMAN SALJU AURORA', 'Ice garden · main toboggan', 4.6, 1.0, 34.5, 3.6, 20.1);
  [-2.0, 2.0].forEach((px) => { rawCyl(g, 0.1, 0.14, 3.4, marble, 34.5 + px, 1.7, 20.3, 8); K(34.5 + px, 20.3, 0.16); });
  /* gazebos, flower parterres, picnic tables, statues, benches */
  gazebo(34.0, -13.0, 2.2); gazebo(67.0, 16.5, 2.0);
  [[35.5, -4.5, 6.0, 4.2], [43.2, -10.5, 4.8, 4.0], [63.0, 0.5, 5.2, 3.8], [63.0, 18.5, 5.6, 2.8], [40.5, 13.0, 5.0, 3.4]].forEach(([fx, fz, fw, fd], i) => flowerBed(fx, fz, fw, fd, 10, false));
  statue(35.0, 5.0, 0xe6dcc4, 0.4, false); statue(68.2, 4.5, 0xe6dcc4, -0.4, false);
  [[34.5, 9.0, PI / 2], [60.8, 4.5, -PI / 2], [55.8, 19.0, PI / 2], [44.0, 19.5, -PI / 2], [68.0, -5.0, PI / 2]].forEach(([bx, bz, ry]) => bench(bx, bz, ry));
  /* picnic tables */
  [[66.5, 20.5], [69.0, -9.5]].forEach(([px, pz]) => {
    rawBox(g, 2.2, 0.14, 0.9, mat(0xb08d6c), px, 0.78, pz); rawBox(g, 1.8, 0.5, 0.2, mat(0x8a6a50), px, 0.48, pz);
    [-0.8, 0.8].forEach((oz) => rawBox(g, 2.2, 0.12, 0.36, mat(0xb08d6c), px, 0.46, pz + oz)); K(px, pz, 1.0);
  });
  /* park trees around the edges and paths (keep paths and buildings clear) */
  [[30.6, -21], [33, -17.5], [38.5, -20.5], [44.2, -21.2], [59.5, -19], [64.5, -20], [70.5, -17], [70.8, -7.5], [70.8, 0.5], [70.8, 9.5], [70.8, 20.5], [69.5, -1.5], [60.5, 21], [55.2, 21], [50.5, 19.5], [40.5, 21], [30.8, 21], [30.8, 11.5], [30.8, 2.5], [30.8, -6], [42.5, -5.0]].forEach(([tx, tz], i) => tree(tx, tz, 0.85 + (i % 3) * 0.12, i % 4 === 0 ? 1 : i % 3 === 1 ? 2 : 0, false));
  sign(g, 'JARDIN BOTANIQUE CENTRAL', 'Central Botanical Garden of Aurora', 7.0, 1.3, 50.3, 4.9, 22.75);
  [-2.7, 2.7].forEach((px) => { rawCyl(g, 0.12, 0.16, 4.4, marble, 50.3 + px, 2.2, 22.5, 8); K(50.3 + px, 22.5, 0.2); });
  /* park boundary low hedges along the west edge, with a wide gate at the east-west path */
  [[14.4, 14.2], [-10.4, 22.8]].forEach(([hz, hw]) => rawBox(g, 0.5, 0.75, hw, hedge, 30.0, 0.38, hz));
  [-1, 1].forEach((sx) => { rawCyl(g, 0.22, 0.28, 4.4, marble, 30.0, 2.2, 4.5 + sx * 3.1, 12); K(30.0, 4.5 + sx * 3.1, 0.3); });
  rawBox(g, 0.8, 0.42, 7.4, marble, 30.0, 4.55, 4.5); rawBox(g, 1.0, 0.18, 7.8, gold, 30.0, 4.86, 4.5);
  sign(g, 'JARDIN BOTANIQUE', '', 6.2, 1.15, 30.0, 5.65, 4.5, -PI / 2);

  /* ============================================================
     PLAZA FURNITURE, STREET LAMPS, STATUES, MARKET LIFE
     ============================================================ */
  fountain(0, 36, 4.0, 0x9ff0c8);
  /* monumental clock on the plaza's south edge */
  const clk = new THREE.Group(); clk.position.set(-12.5, 0, 45.6); g.add(clk);
  rawBox(clk, 1.9, 0.5, 1.9, marble, 0, 0.25, 0); rawBox(clk, 1.2, 0.9, 1.2, marble, 0, 0.95, 0);
  rawCyl(clk, 0.28, 0.4, 5.4, gold, 0, 3.4, 0, 12);
  rawCyl(clk, 1.15, 1.15, 0.34, marble, 0, 6.4, 0, 22).rotation.x = PI / 2;
  mesh(clk, new THREE.CircleGeometry(0.95, 28), glow(0xfff2cf, 1.1), 0, 6.4, 0.19).castShadow = false;
  mesh(clk, new THREE.TorusGeometry(1.0, 0.11, 8, 28), gold, 0, 6.4, 0.2);
  rawBox(clk, 0.1, 0.65, 0.08, darkBlue, 0.16, 6.6, 0.25).rotation.z = -0.8; rawBox(clk, 0.08, 0.5, 0.08, darkBlue, -0.14, 6.5, 0.25).rotation.z = 1.1;
  mesh(clk, new THREE.ConeGeometry(0.7, 0.8, 8), roofs[1], 0, 7.75, 0); sph(clk, 0.16, 0xd9f6ff, 0, 8.3, 0, 8, { emissive: 0x9fe0ff, emissiveIntensity: 1.5 });
  K(-12.5, 45.6, 1.25);
  /* plaza info boards */
  const board = (x, z, title, sub) => {
    [-1.9, 1.9].forEach((px) => { rawCyl(g, 0.1, 0.14, 3.3, marble, x + px, 1.65, z, 8); K(x + px, z, 0.22); });
    rawBox(g, 5.2, 1.65, 0.22, darkBlue, x, 2.55, z); sign(g, title, sub, 4.9, 1.45, x, 2.55, z + 0.14);
    rawBox(g, 5.5, 0.18, 0.5, gold, x, 3.45, z); rawBox(g, 5.5, 0.18, 0.5, gold, x, 1.65, z);
  };
  board(-6.5, 45.2, 'AURORA', 'The Grand Capital of Eternal Light · 150 × 150');
  board(6.5, 45.2, 'MISI JELAJAH AURORA', 'Five steps across the capital');
  /* statues and flower beds around the great fountain */
  [[-15.5, 32.0], [15.5, 32.0], [-15.5, 41.5], [15.5, 41.5]].forEach(([sx, sz], i) => statue(sx, sz, 0xe6dcc4, i % 2 ? -0.5 : 0.5));
  [[-16.5, 36.0, 4.0, 6.0], [16.5, 36.0, 4.0, 6.0], [-7.2, 30.5, 3.4, 2.4], [7.2, 30.5, 3.4, 2.4]].forEach(([fx, fz, fw, fd], i) => flowerBed(fx, fz, fw, fd, 10, false));
  [[-19, 30.5, PI / 2], [19, 30.5, -PI / 2], [-19, 40.5, PI / 2], [19, 40.5, -PI / 2], [-11.5, 43.6, PI], [11.5, 43.6, PI]].forEach(([bx, bz, ry]) => bench(bx, bz, ry));
  [-16, -8, 8, 16].forEach((px) => { lamp(px, 29.4); lamp(px, 43.4); });
  [30.5, 36, 41.5].forEach((pz) => { lamp(21.0, pz); lamp(-21.0, pz); });

  /* street lamps along avenues and canals (no extra point lights) */
  for (let i = -62; i <= 62; i += 12) {
    if (Math.abs(i) > 8) { lamp(i, -29.8, 3.4); lamp(i, 29.8, 3.4); }
    if (Math.abs(i + 46) > 7 && Math.abs(i - 46) > 5) { lamp(i, 22.25, 3.2); lamp(i, -22.25, 3.2); }
  }
  /* lamps on the outer sidewalk of the ring boulevard (clear of every facade) */
  for (let z = -68; z <= 68; z += 11) {
    if (Math.abs(z + 25.5) < 3.6 || Math.abs(z - 25.5) < 3.6 || Math.abs(z + 51) < 3.6 || Math.abs(z - 51) < 3.6 || Math.abs(z - 59.5) < 4.6) continue;
    lamp(-28.2, z, 3.3); lamp(28.2, z, 3.3);
  }
  /* lamps along the south avenue sidewalk */
  [-64, -36, -14, 14, 36, 64].forEach((x) => lamp(x, 54.0, 3.0));
  /* canal-side lamps and benches (west quay only, clear of the waterfront buildings) */
  [[-50.7, -62], [-50.7, -40], [-50.7, -24], [-50.7, 10], [-50.7, 31], [-50.7, 38], [-41.3, -60]].forEach(([lx, lz]) => lamp(lx, lz, 2.7));
  [[-50.7, 8], [-50.7, 18], [-50.7, 34], [-50.7, -28]].forEach(([bx, bz]) => bench(bx, bz, -PI / 2));

  /* gondolas on the canals */
  const gondolas = [
    boat(-46, -40, 0, 'z'), boat(-46, 10, PI, 'z'), boat(-46, 38, 0, 'z'),
    boat(-12, 59.5, PI / 2, 'x'), boat(12, 59.5, -PI / 2, 'x'), boat(46, 38, 0, 'z')
  ];

  /* ============================================================
     MISSION MARKERS + AURORA SKY CURTAINS
     ============================================================ */
  const missionMarkers = {};
  Object.entries(AURORA_MARKER_SPOTS).forEach(([id, [mx, my, mz]]) => {
    const mk = new THREE.Group(); mk.position.set(mx, my + 3.2, mz); mk.userData.noMerge = true;
    mk.userData.stepId = id; mk.userData.baseY = my + 3.2; mk.userData.phase = Math.random() * 6; mk.visible = false; g.add(mk);
    const beam = mesh(mk, new THREE.CylinderGeometry(0.09, 0.16, 9, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x7fe0a8, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, -2, 0); beam.castShadow = false;
    const arrow = mesh(mk, new THREE.ConeGeometry(0.55, 1.5, 14), glow(0x9ff0c8, 1.2), 0, 0.75, 0); arrow.rotation.x = PI; arrow.castShadow = false;
    const ring = mesh(mk, new THREE.TorusGeometry(1.15, 0.09, 10, 32), goldGlow, 0, -3.05, 0); ring.rotation.x = PI / 2; ring.castShadow = false;
    sph(mk, 0.28, 0xd9ffe8, 0, 0, 0, 12, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
    halo(mk, 0x9ff0c8, 3.4, 0, 0, 0, 0.4); missionMarkers[id] = mk;
  });
  g.userData.missionMarkers = missionMarkers; g.userData.missionNext = null;

  const ribbons = [];
  const ribbonCols = [0x7fe0a8, 0x9ff0c8, 0xb79cff, 0x6fd3e8];
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.PlaneGeometry(170, 8 + i * 1.6, 64, 6);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), y = pos.getY(v);
      pos.setY(v, y + Math.sin(x * 0.07 + i) * 2.4 + Math.sin(x * 0.19 + y) * 0.7);
    }
    geo.computeVertexNormals();
    const rm = new THREE.MeshBasicMaterial({ color: ribbonCols[i], transparent: true, opacity: 0.27, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const rb = new THREE.Mesh(geo, rm); rb.position.set(0, 58 + i * 6, -88 - i * 10); rb.rotation.x = 0.35; rb.castShadow = false; rb.receiveShadow = false; rb.userData.noMerge = true; g.add(rb); ribbons.push(rb);
  }
  g.userData.ribbons = ribbons;
  g.userData.gondolas = gondolas;
  g.userData.train = train;

  function grayBase(px, pz) { K(px, pz, 0.28); }
  return g;
}
