/* ASTRAVIA — high-quality anime humanoid character builder.
   Smooth, continuous, properly proportioned meshes: no cubes/cylinders as final parts.
   Lathe/tube/strand geometry with smooth shading and skeletal pose groups.
   API matches createCharacter() in character.js. */
import * as THREE from 'three';
import {
  COSMIC_COLORS, SKIN_TONES, HAIR_COLORS, EYE_COLORS, clamp, lerp, disposeObject
} from './theme.js?v=111';

export const SHOES = [
  { id: 'sneaker', name: 'Sneakers' }, { id: 'loafer', name: 'Loafer' },
  { id: 'boots', name: 'Boots' }, { id: 'sandals', name: 'Sandal' }
];
export const SOCKS = [
  { id: 'none', name: 'Tanpa' }, { id: 'ankle', name: 'Pendek' },
  { id: 'knee', name: 'Selutut' }, { id: 'thigh', name: 'Panjang' }
];

const TAU = Math.PI * 2;
const col = (t, k, f) => (t && t[k] !== undefined ? t[k] : f);
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.04, ...o });
const hexStr = (n) => '#' + new THREE.Color(n).getHexString();

function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function ball(parent, rx, ry, rz, material, x = 0, y = 0, z = 0, seg = 24) {
  const m = add(parent, new THREE.SphereGeometry(1, seg, Math.max(10, seg - 4)), material, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
/* multiply an existing mesh scale (ball() already stores the real radii in scale) */
function mul(m, sx, sy, sz) {
  m.scale.set(m.scale.x * sx, m.scale.y * sy, m.scale.z * sz);
  return m;
}
function cap(parent, rTop, rBot, len, material, x = 0, y = 0, z = 0, seg = 20, bulge = 0.08) {
  const pts = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const yy = -len + s * len;
    const r = lerp(rBot, rTop, s) + Math.sin(s * Math.PI) * bulge * Math.min(rTop, rBot);
    pts.push(new THREE.Vector2(Math.max(0.0005, r), yy));
  }
  return add(parent, new THREE.LatheGeometry(pts, seg), material, x, y, z);
}
function lathe(profile, seg = 40) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
}
function tube(points, r0, r1, radial = 10, seg = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(seg, false);
  const pos = [], nor = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const p = curve.getPointAt(t);
    const r = Math.max(0.002, lerp(r0, r1, Math.pow(t, 0.85)) * (0.92 + 0.08 * Math.sin(Math.PI * Math.min(1, t * 1.1))));
    const N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU;
      const nx = N.x * Math.cos(a) + B.x * Math.sin(a);
      const ny = N.y * Math.cos(a) + B.y * Math.sin(a);
      const nz = N.z * Math.cos(a) + B.z * Math.sin(a);
      pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      nor.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
function skirtGeo(waistY, waistR, hemY, hemR, pleats = 14, depth = 0.07) {
  const pts = [];
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const y = lerp(hemY, waistY, s);
    const r = lerp(hemR, waistR, Math.pow(s, 0.85));
    pts.push([r, y]);
  }
  const g = lathe(pts, 48);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const s = clamp((y - hemY) / Math.max(0.001, waistY - hemY), 0, 1);
    const a = Math.atan2(x, z);
    const fold = 1 + Math.cos(a * pleats) * depth * (1 - s) + Math.sin(a * (pleats * 0.5) + 1.3) * depth * 0.3 * (1 - s);
    pos.setX(i, x * fold); pos.setZ(i, z * fold);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/* ================= face texture (anime decal) ================= */
const faceCache = new Map();
function lipHex(key) {
  return ({ Pink: 0xe87a9a, Merah: 0xc23a4a, Peach: 0xeda07a, Ungu: 0xa06ab0, Cokelat: 0x9a5a44 })[key] || 0xd96a78;
}
function faceTexture(cfg) {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const eyeCol = new THREE.Color(col(EYE_COLORS, cfg.eyeColor, 0x8f7bd6));
  const eyeHex = hexStr(eyeCol.getHex());
  const eyeDark = hexStr(eyeCol.clone().multiplyScalar(0.3).getHex());
  const eyeLight = hexStr(eyeCol.clone().lerp(new THREE.Color(0xffffff), 0.6).getHex());
  const hairDark = hexStr(new THREE.Color(col(HAIR_COLORS, cfg.hairColor, 0x4a3128)).multiplyScalar(0.4).getHex());
  const lash = '#241628';
  const lip = cfg.lipstick ? hexStr(lipHex(cfg.lipstickColor || 'Pink')) : '#c96a78';
  const expr = cfg.expression || 'smile';
  const browStyle = cfg.browStyle || 'natural';
  const eyeShape = cfg.eyeShape || 'almond';

  const blush = g.createRadialGradient(0, 0, 2, 0, 0, 56);
  blush.addColorStop(0, 'rgba(244,132,158,' + (expr === 'happy' || expr === 'laugh' ? 0.52 : 0.38) + ')');
  blush.addColorStop(1, 'rgba(244,132,158,0)');
  [120, 392].forEach((x) => { g.save(); g.translate(x, 340); g.scale(1, 0.6); g.fillStyle = blush; g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fill(); g.restore(); });

  const eyeW = eyeShape === 'round' ? 40 : eyeShape === 'sharp' ? 44 : 42;
  const eyeH = expr === 'surprised' ? 56 : eyeShape === 'round' ? 52 : eyeShape === 'sharp' ? 43 : 48;
  const slant = eyeShape === 'sharp' ? 0.12 : eyeShape === 'almond' ? 0.04 : 0;
  const eyeY = 238;
  const drawOpenEye = (cx, side) => {
    g.save(); g.translate(cx, eyeY); g.rotate(side * slant);
    const w = eyeW, h = eyeH;
    g.beginPath();
    g.moveTo(-w, 4);
    g.bezierCurveTo(-w * 0.8, -h * 1.02, w * 0.8, -h * 1.02, w, 2);
    g.bezierCurveTo(w * 0.8, h * 0.98, -w * 0.8, h * 0.98, -w, 4);
    g.closePath();
    g.fillStyle = '#fdfbf8'; g.fill();
    g.save(); g.clip();
    const ir = g.createLinearGradient(0, -h, 0, h);
    ir.addColorStop(0, eyeDark); ir.addColorStop(0.42, eyeHex); ir.addColorStop(1, eyeLight);
    g.fillStyle = ir; g.beginPath(); g.ellipse(0, 2, w * 0.76, h * 0.94, 0, 0, TAU); g.fill();
    const sh = g.createLinearGradient(0, -h, 0, 0);
    sh.addColorStop(0, 'rgba(34,16,40,0.68)'); sh.addColorStop(1, 'rgba(34,16,40,0)');
    g.fillStyle = sh; g.fillRect(-w, -h, w * 2, h * 1.1);
    const gl = g.createLinearGradient(0, h * 0.25, 0, h);
    gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,0.5)');
    g.fillStyle = gl; g.fillRect(-w, h * 0.2, w * 2, h);
    g.fillStyle = '#22142e'; g.beginPath(); g.ellipse(0, 5, w * 0.33, h * 0.46, 0, 0, TAU); g.fill();
    g.strokeStyle = eyeDark; g.lineWidth = 3; g.globalAlpha = 0.75;
    g.beginPath(); g.ellipse(0, 2, w * 0.76, h * 0.94, 0, 0, TAU); g.stroke();
    g.globalAlpha = 1;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(-w * 0.3, -h * 0.38, w * 0.24, h * 0.22, -0.4, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(w * 0.32, h * 0.36, w * 0.12, h * 0.11, 0, 0, TAU); g.fill();
    g.globalAlpha = 0.75;
    g.beginPath(); g.ellipse(w * 0.12, -h * 0.5, w * 0.09, h * 0.07, 0.3, 0, TAU); g.fill();
    g.globalAlpha = 1;
    g.restore();
    g.strokeStyle = lash; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(-w - 3, 2);
    g.bezierCurveTo(-w * 0.82, -h * 1.06, w * 0.82, -h * 1.06, w + 2, 0);
    g.stroke();
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(side * (w - 2), -2);
    g.quadraticCurveTo(side * (w + 12), -10, side * (w + 19), -17);
    g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(w * 0.72 * side, -h * 0.62); g.lineTo(w * 0.94 * side, -h * 0.82); g.stroke();
    g.beginPath(); g.moveTo(w * 0.9 * side, -h * 0.32); g.lineTo(w * 1.12 * side, -h * 0.42); g.stroke();
    g.lineWidth = 4; g.globalAlpha = 0.72;
    g.beginPath();
    g.moveTo(-w * 0.72, h * 0.5);
    g.quadraticCurveTo(0, h * 1.02, w * 0.78, h * 0.42);
    g.stroke();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(150,96,92,0.5)'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(-w * 0.8, -h * 0.92); g.quadraticCurveTo(0, -h * 1.32, w * 0.84, -h * 0.9); g.stroke();
    g.restore();
  };
  const drawClosedEye = (cx, side, happy) => {
    g.save(); g.translate(cx, eyeY);
    g.strokeStyle = lash; g.lineCap = 'round'; g.lineWidth = 11;
    if (happy) {
      g.beginPath(); g.arc(0, 0, 34, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    } else {
      g.beginPath(); g.moveTo(-36, 0); g.quadraticCurveTo(0, -10, 36, 0); g.stroke();
    }
    g.restore();
  };

  const closedL = cfg.expression === 'wink';
  const happy = cfg.expression === 'happy' || cfg.expression === 'laugh';
  if (closedL) drawClosedEye(176, -1, happy); else drawOpenEye(176, -1);
  drawOpenEye(336, 1);

  const browThick = cfg.browStyle === 'bold' ? 11 : cfg.browStyle === 'thin' ? 6 : 9;
  g.strokeStyle = hairDark; g.lineWidth = browThick; g.lineCap = 'round';
  let browY = 198;
  if (cfg.expression === 'surprised') browY = 188;
  if (cfg.expression === 'angry' || cfg.expression === 'laugh') browY = 202;
  g.beginPath(); g.moveTo(130, browY + 6); g.quadraticCurveTo(176, browY - 14, 224, browY + 2); g.stroke();
  g.beginPath(); g.moveTo(288, browY + 2); g.quadraticCurveTo(336, browY - 14, 382, browY + 6); g.stroke();

  g.strokeStyle = 'rgba(170,110,90,0.5)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(256, 318); g.lineTo(250, 332); g.stroke();

  g.fillStyle = lip;
  if (cfg.expression === 'smile' || cfg.expression === 'happy') {
    g.beginPath(); g.ellipse(256, 392, 24, 13, 0, 0, Math.PI); g.fill();
    g.fillStyle = 'rgba(255,240,245,0.85)'; g.beginPath(); g.ellipse(256, 394, 16, 6, 0, 0, Math.PI); g.fill();
  } else if (cfg.expression === 'laugh') {
    g.beginPath(); g.ellipse(256, 390, 34, 22, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,240,245,0.9)'; g.beginPath(); g.ellipse(256, 396, 22, 8, 0, 0, Math.PI); g.fill();
  } else if (cfg.expression === 'surprised') {
    g.beginPath(); g.ellipse(256, 396, 14, 20, 0, 0, Math.PI * 2); g.fill();
  } else if (cfg.expression === 'wink') {
    g.beginPath(); g.ellipse(256, 392, 18, 9, 0, 0, Math.PI); g.fill();
  } else {
    g.beginPath(); g.ellipse(256, 392, 20, 7, 0, 0, Math.PI); g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function faceMat(cfg) {
  const key = [cfg.eyeColor, cfg.hairColor, cfg.eyeShape, cfg.expression, cfg.browStyle, cfg.lipstick ? cfg.lipstickColor : '', cfg.freckles ? 1 : 0].join('|');
  if (faceCache.has(key)) return faceCache.get(key);
  const m = new THREE.MeshBasicMaterial({ map: faceTexture(cfg), transparent: true, depthWrite: false });
  faceCache.set(key, m);
  return m;
}

/* ================= builder ================= */
export function createAnimeHuman(cfgIn) {
  const cfg = { ...cfgIn };
  const female = cfg.gender !== 'laki-laki';
  const bodyType = cfg.body || (female ? 'normal' : 'athletic');
  const skinColor = col(SKIN_TONES, cfg.skin, 0xf0c9a8);
  const hairColor = col(HAIR_COLORS, cfg.hairColor, 0x4a3128);
  const eyeColor = col(EYE_COLORS, cfg.eyeColor, 0x8f7bd6);
  const OUTFIT_EXTRA = { Champagne: 0xecd9ad };
  const outfitColor = col(COSMIC_COLORS, cfg.outfitColor, OUTFIT_EXTRA[cfg.outfitColor] ?? 0x8f7bd6);
  const accentColor = col(COSMIC_COLORS, cfg.accentColor, 0xe8c46a);
  const style = cfg.outfit || 'casual';

  const skinMat = std(skinColor, { roughness: 0.5, metalness: 0.0 });
  const skinShade = std(new THREE.Color(skinColor).multiplyScalar(0.88), { roughness: 0.6 });
  const skinHi = std(new THREE.Color(skinColor).lerp(new THREE.Color(0xffffff), 0.18), { roughness: 0.42 });
  const clothMat = std(outfitColor, { roughness: 0.55, metalness: 0.06 });
  const clothDark = std(new THREE.Color(outfitColor).multiplyScalar(0.5), { roughness: 0.62 });
  const whiteMat = std(0xf6f1e6, { roughness: 0.7 });
  const accentMat = std(accentColor, { roughness: 0.25, metalness: 0.5 });
  const hairMat = std(hairColor, { roughness: 0.38, metalness: 0.08 });
  const hairHi = std(new THREE.Color(hairColor).lerp(new THREE.Color(0xffffff), 0.25), { roughness: 0.32, metalness: 0.1 });
  const lashMat = std(0x2a1c2e, { roughness: 0.6 });
  const glowMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.25 });
  const soleMat = std(0xf1ece2, { roughness: 0.5 });
  const darkMat = std(0x2c2638, { roughness: 0.6 });
  const shoeMat = std(style === 'astronaut' ? 0xdfe4ee : (style === 'elegant' ? 0x3a3350 : 0xf3eee2), { roughness: 0.5, metalness: 0.12 });

  const widthScale = bodyType === 'athletic' ? 1.08 : bodyType === 'curvy' ? 1.1 : bodyType === 'slim' ? 0.88 : bodyType === 'petite' ? 0.92 : 1;
  const heightScale = bodyType === 'petite' ? 0.9 : bodyType === 'tall' ? 1.08 : bodyType === 'slim' ? 1.02 : 1;
  const male = !female;
  const shoulderW = (male ? 1.12 : 0.96) * widthScale;
  const hipW = (female ? 1.06 : 0.96) * widthScale;

  const HEAD_SCALE = female ? 1.08 : 1.04;

  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.scale.set(widthScale * (male ? 1.02 : 1), heightScale, widthScale * (male ? 1.02 : 1));
  root.add(rig);

  /* ================= torso (single smooth mesh) ================= */
  const torso = new THREE.Group();
  rig.add(torso);
  const torsoProfile = [
    [0.018, 0.82], [0.118, 0.86], [0.142 * hipW, 0.92], [0.132 * hipW, 0.99],
    [0.102 * widthScale, 1.06], [0.106 * widthScale, 1.13], [0.128 * widthScale, 1.22],
    [0.132 * widthScale, 1.29], [0.118 * shoulderW, 1.34], [0.08 * shoulderW, 1.375], [0.036, 1.40]
  ];
  const torsoMesh = add(torso, lathe(torsoProfile, 48), skinMat);
  torsoMesh.scale.z = 0.68;
  if (female) {
    ball(torso, 0.04, 0.038, 0.034, skinMat, 0.05, 1.235, 0.056, 18);
    ball(torso, 0.04, 0.038, 0.034, skinMat, -0.05, 1.235, 0.056, 18);
  }
  // neck
  cap(rig, 0.038, 0.042, 0.12, skinMat, 0, 1.46, 0, 22, 0.04);
  ball(rig, 0.04, 0.026, 0.04, skinShade, 0, 1.465, 0, 16);
  // pelvis blend
  ball(rig, 0.14 * hipW, 0.1, 0.105, skinMat, 0, 0.9, 0, 28);

  /* ================= clothing: smooth top ================= */
  const isGown = !male && ['elegant', 'dress', 'gown'].includes(style);
  const pantsLike = style === 'futuristic' || style === 'astronaut' || style === 'explorer' || (male && !isGown);
  const isDress = isGown;
  const topMat = (style === 'astronaut') ? std(0xe9e4d8, { roughness: 0.6 }) : clothMat;
  if (!isDress) {
    const topProfile = torsoProfile.map(([r, y]) => [r + 0.013, y]);
    const topMesh = add(torso, lathe(topProfile.filter((_, i) => i > 2), 44), topMat);
    topMesh.scale.z = 0.68;
  } else {
    const bodiceProfile = [
      [0.04, 1.06], [0.115 * widthScale, 1.14], [0.132 * widthScale, 1.22],
      [0.132 * widthScale, 1.29], [0.118 * shoulderW, 1.34], [0.08 * shoulderW, 1.375], [0.036, 1.40]
    ];
    const bodice = add(torso, lathe(bodiceProfile, 36), clothMat);
    bodice.scale.z = 0.68;
  }

  /* ================= legs ================= */
  const legs = {};
  const sockType = cfg.socks || 'none';
  const shoeType = cfg.shoes || 'sneaker';
  const pantsMat = style === 'astronaut' ? std(0xe9e4ee, { roughness: 0.6 }) : clothDark;
  const sockMat = whiteMat;

  const addShoe = (parent, x, y, z) => {
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(x, y, z);
    parent.add(shoeGroup);
    if (shoeType === 'boots') {
      const shaft = cap(shoeGroup, 0.05, 0.044, 0.2, shoeMat, 0, 0.1, 0, 20, 0.04);
      ball(shoeGroup, 0.05, 0.028, 0.075, shoeMat, 0, 0.2, -0.02, 16);
    }
    const foot = ball(shoeGroup, 0.06, 0.036, 0.1, shoeMat, 0, 0.02, 0.05, 20);
    mul(foot, 1, 0.9, 1.18);
    ball(shoeGroup, 0.052, 0.032, 0.058, shoeMat, 0, 0.022, 0.12, 16);
    const sole = add(shoeGroup, new THREE.BoxGeometry(0.11, 0.02, 0.22), soleMat, 0, -0.018, 0.05);
    if (shoeType !== 'sandals') {
      const stripe = add(shoeGroup, new THREE.CylinderGeometry(0.054, 0.054, 0.012, 16), accentMat, 0, 0.055, 0.05, 16);
      stripe.rotation.x = Math.PI / 2;
    }
    if (shoeType === 'sandals') {
      const strap = add(shoeGroup, new THREE.TorusGeometry(0.053, 0.008, 6, 16, Math.PI), accentMat, 0, 0.045, 0.05, 16);
      strap.rotation.x = Math.PI / 2;
    }
    return shoeGroup;
  };

  ['L', 'R'].forEach((side) => {
    const s = side === 'L' ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(0.08 * s * hipW, 0.91, 0);
    rig.add(hip);
    ball(hip, 0.078, 0.072, 0.08, skinMat, 0, 0, 0, 20);

    const thighMat = pantsLike ? pantsMat : skinMat;
    const thighTop = pantsLike ? 0.084 : 0.078;
    const thigh = cap(hip, thighTop, 0.048, 0.42, thighMat, 0, -0.21, 0, 22, 0.1);
    const knee = new THREE.Group();
    knee.position.set(0, -0.425, 0);
    hip.add(knee);
    ball(knee, 0.048, 0.05, 0.048, thighMat, 0, 0, 0, 18);
    const calfMat = pantsLike ? pantsMat : skinMat;
    const calfTop = pantsLike ? 0.052 : 0.046;
    const calf = cap(knee, calfTop, 0.03, 0.39, calfMat, 0, -0.195, 0, 22, 0.2);
    if (sockType !== 'none') {
      const h = sockType === 'ankle' ? 0.09 : sockType === 'knee' ? 0.32 : 0.38;
      const sock = cap(knee, calfTop + 0.004, 0.034, Math.min(0.38, h), sockMat, 0, -0.39 + Math.min(0.38, h), 0, 18, 0.16);
      if (sockType === 'thigh') {
        cap(hip, 0.082, 0.08, 0.12, sockMat, 0, -0.06, 0, 18, 0.03);
      }
      const bandY = sockType === 'ankle' ? -0.305 : sockType === 'knee' ? -0.06 : -0.01;
      mul(ball(knee, calfTop + 0.006, 0.012, calfTop + 0.006, sockMat, 0, bandY, 0, 16), 1, 0.6, 1);
    }
    const shoeGroup = addShoe(knee, 0, -0.395, 0.02);
    ball(knee, 0.032, 0.03, 0.032, skinMat, 0, -0.395, 0, 14);
    if (!pantsLike && !isDress && (style === 'explorer' || (male && style === 'casual'))) {
      cap(hip, 0.088, 0.072, 0.2, clothMat, 0, -0.1, 0, 20, 0.05);
    }
    legs[side] = hip;
  });

  if (isDress) {
    const wide = style === 'gown' ? 0.5 : style === 'dress' ? 0.42 : 0.34;
    const lng = style === 'gown' ? 0.8 : style === 'dress' ? 0.64 : 0.56;
    add(rig, skirtGeo(0.85, 0.155, 0.85 - lng, wide, 14, 0.07), clothMat, 0, 0, 0);
    const wb = add(rig, new THREE.TorusGeometry(0.16, 0.017, 8, 32), accentMat, 0, 0.85, 0);
    wb.rotation.x = Math.PI / 2;
    if (style === 'gown') {
      const train = add(rig, skirtGeo(0.85, 0.155, 0.85 - 0.48, 0.4, 10, 0.05), clothMat, 0, 0, 0);
      train.rotation.x = 0.3; train.position.z = -0.24;
    }
  }
  if (pantsLike && !isDress) {
    const wb = add(rig, new THREE.TorusGeometry(0.16 * hipW, 0.015, 8, 32), accentMat, 0, 0.85, 0);
    wb.rotation.x = Math.PI / 2;
  }

  /* ================= arms ================= */
  const arms = {};
  const sleeveMat = isDress ? skinMat : clothMat;
  ['L', 'R'].forEach((side) => {
    const s = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(0.21 * s * shoulderW, 1.30, 0);
    rig.add(shoulder);
    ball(shoulder, 0.055, 0.053, 0.055, sleeveMat, 0, 0, 0, 20);
    const upperArm = cap(shoulder, 0.048, 0.04, 0.24, sleeveMat, 0, -0.12, 0, 20, 0.08);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);
    ball(elbow, 0.042, 0.044, 0.042, sleeveMat, 0, 0, 0, 16);
    const forearmMat = style === 'astronaut' ? std(0xdfe4ee, { roughness: 0.58 }) : skinMat;
    const forearm = cap(elbow, 0.038, 0.03, 0.22, forearmMat, 0, -0.11, 0, 20, 0.1);
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.23, 0);
    elbow.add(wrist);
    ball(wrist, 0.03, 0.028, 0.03, skinMat, 0, 0, 0, 14);
    const hand = new THREE.Group();
    hand.position.set(0, -0.05, 0);
    wrist.add(hand);
    mul(ball(hand, 0.038, 0.02, 0.05, skinMat, 0, 0, 0.01, 16), 1, 0.9, 1.1);
    const fingerOffsets = [
      { x: 0.03, z: 0.02, len: 0.05, r: 0.0095, ang: -0.4 },
      { x: 0.02, z: 0.05, len: 0.068, r: 0.0085, ang: 0 },
      { x: 0.005, z: 0.058, len: 0.074, r: 0.009, ang: 0 },
      { x: -0.01, z: 0.054, len: 0.066, r: 0.0085, ang: 0 },
      { x: -0.022, z: 0.046, len: 0.058, r: 0.008, ang: 0 }
    ];
    fingerOffsets.forEach((f) => {
      const fg = new THREE.Group();
      fg.position.set(f.x * s, 0, f.z);
      fg.rotation.z = f.ang * s;
      hand.add(fg);
      let prev = fg;
      const segLen = f.len / 3;
      for (let seg = 0; seg < 3; seg++) {
        const segR = f.r * (1 - seg * 0.15);
        cap(prev, segR, segR * 0.85, segLen, skinMat, 0, -segLen / 2, 0, 10, 0.02);
        const j = new THREE.Group();
        j.position.set(0, -segLen, 0);
        prev.add(j);
        prev = j;
      }
    });
    if (style === 'astronaut') {
      ball(wrist, 0.04, 0.038, 0.04, std(0xdfe4ee, { roughness: 0.5 }), 0, -0.02, 0, 14);
    }
    if (style !== 'elegant' && style !== 'astronaut') {
      const cuff = add(shoulder, new THREE.TorusGeometry(0.044, 0.008, 6, 16), accentMat, 0, -0.24, 0);
      cuff.rotation.x = Math.PI / 2;
    }
    arms[side] = shoulder;
  });

  /* ================= head ================= */
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.37, 0);
  rig.add(headPivot);
  const head = new THREE.Group();
  headPivot.add(head);
  head.scale.setScalar(HEAD_SCALE);

  const faceScale = cfg.faceShape === 'round' ? [1.06, 0.98, 1] : cfg.faceShape === 'heart' ? [1.02, 1, 0.98] : cfg.faceShape === 'angular' ? [0.97, 1.05, 0.98] : [1, 1.03, 1];
  const headMesh = ball(head, 0.195 * faceScale[0], 0.205 * faceScale[1], 0.19 * faceScale[2], skinMat, 0, 0.19, 0, 36);

  const headRx = 0.195 * faceScale[0], headRy = 0.205 * faceScale[1], headRz = 0.19 * faceScale[2];
  const headSurfaceZ = (x, y) => {
    const nx = x / headRx, ny = (y - 0.19) / headRy;
    const inside = 1 - nx * nx - ny * ny;
    return inside > 0 ? headRz * Math.sqrt(inside) : 0;
  };

  if (!cfg.type || cfg.type === 'human') {
    [-1, 1].forEach((s) => {
      const ear = ball(head, 0.045, 0.068, 0.03, skinMat, 0.19 * s, 0.185, -0.01, 16);
      mul(ear, 0.55, 1, 0.7);
      const inner = ball(head, 0.02, 0.036, 0.016, std(0xd99a92, { roughness: 0.8 }), 0.195 * s, 0.185, 0.02, 12);
      mul(inner, 0.5, 0.85, 0.45);
    });
  }

  // face decal (skin detail, eyes removed from texture region kept)
  const FACE_SIZE = 0.34, FACE_Y = 0.185;
  const faceGeo = new THREE.PlaneGeometry(FACE_SIZE, FACE_SIZE, 20, 20);
  const facePos = faceGeo.attributes.position;
  for (let i = 0; i < facePos.count; i++) {
    const fx = facePos.getX(i), fy = FACE_Y + facePos.getY(i);
    facePos.setZ(i, headSurfaceZ(fx, fy) + 0.004);
  }
  facePos.needsUpdate = true;
  faceGeo.computeVertexNormals();
  const facePlane = new THREE.Mesh(faceGeo, faceMat(cfg));
  facePlane.position.set(0, FACE_Y, 0);
  head.add(facePlane);

  if (cfg.freckles) {
    const fMat = std(0xb9826a, { roughness: 0.85 });
    [[0.1, 0.178], [0.125, 0.168], [0.085, 0.158], [0.145, 0.185],
     [-0.1, 0.178], [-0.125, 0.168], [-0.085, 0.158], [-0.145, 0.185]].forEach(([x, y]) => {
      ball(head, 0.006, 0.006, 0.006, fMat, x, y, headSurfaceZ(x, y) + 0.005, 6);
    });
  }

  /* ================= hair (layered strands) ================= */
  const hairParts = [];
  const hairStyleRaw = cfg.hairStyle || 'long';
  const styleH = ['sakura', 'butterfly', 'wolfcut', 'hime', 'sidetail'].includes(hairStyleRaw) ? 'long' : hairStyleRaw;
  // cap volume
  const capMesh = ball(head, 0.2, 0.155, 0.2, hairMat, 0, 0.26, -0.03, 28);
  mul(capMesh, 1.05, 0.85, 1.05);
  if (styleH !== 'buzz') {
    const fringe = ball(head, 0.145, 0.055, 0.095, hairMat, 0, 0.305, 0.09, 22);
    mul(fringe, 1.08, 0.4, 0.75);
    hairParts.push(fringe);
    // fringe strands
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.045;
      const strand = add(head, tube([[x, 0.32, 0.14], [x + 0.01, 0.2, 0.18], [x + 0.02, 0.08, 0.15]], 0.012, 0.006, 6, 8), hairMat, 0, 0, 0);
      hairParts.push(strand);
    }
  }
  if (styleH === 'buzz') {
    capMesh.scale.set(0.2 * 1.02, 0.155 * 0.55, 0.2 * 1.02);
  } else if (styleH === 'long') {
    const back = ball(head, 0.165, 0.25, 0.095, hairMat, 0, 0.05, -0.15, 24);
    mul(back, 1.05, 1.1, 0.6);
    const sideL = ball(head, 0.058, 0.21, 0.075, hairMat, 0.155, 0.08, -0.04, 18);
    mul(sideL, 0.9, 1.1, 0.7);
    const sideR = ball(head, 0.058, 0.21, 0.075, hairMat, -0.155, 0.08, -0.04, 18);
    mul(sideR, 0.9, 1.1, 0.7);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI - Math.PI / 2;
      const strand = add(head, tube([[Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.08], [Math.cos(a) * 0.15, -0.05, Math.sin(a) * 0.05 - 0.12], [Math.cos(a) * 0.1, -0.36, -0.16]], 0.022, 0.01, 6, 10), hairMat, 0, 0, 0);
      hairParts.push(strand);
    }
    const hiStrand = add(head, tube([[0.05, 0.3, 0.12], [0.08, 0.05, 0.0], [0.04, -0.2, -0.1]], 0.016, 0.008, 6, 8), hairHi, 0, 0, 0);
    hairParts.push(hiStrand);
  } else if (styleH === 'ponytail') {
    const tail = add(head, tube([[0, 0.18, -0.18], [0, -0.05, -0.28], [0, -0.25, -0.22]], 0.065, 0.028, 8, 12), hairMat, 0, 0, 0);
    hairParts.push(tail);
    const band = add(head, new THREE.TorusGeometry(0.048, 0.011, 6, 16), accentMat, 0, 0.18, -0.18);
    band.rotation.x = Math.PI / 2;
  } else if (styleH === 'bun') {
    ball(head, 0.095, 0.095, 0.095, hairMat, 0, 0.35, -0.12, 18);
    ball(head, 0.045, 0.045, 0.045, hairMat, 0, 0.31, -0.04, 14);
    const band = add(head, new THREE.TorusGeometry(0.072, 0.01, 6, 16), accentMat, 0, 0.33, -0.12);
    band.rotation.x = Math.PI / 2;
  } else if (styleH === 'bob') {
    const back = ball(head, 0.175, 0.175, 0.095, hairMat, 0, 0.08, -0.13, 22);
    mul(back, 1.05, 1.0, 0.6);
    mul(ball(head, 0.078, 0.19, 0.085, hairMat, 0.155, 0.1, -0.04, 16), 0.9, 1.1, 0.8);
    mul(ball(head, 0.078, 0.19, 0.085, hairMat, -0.155, 0.1, -0.04, 16), 0.9, 1.1, 0.8);
    const fr = ball(head, 0.145, 0.055, 0.095, hairMat, 0, 0.295, 0.08, 18);
    mul(fr, 1.05, 0.4, 0.75);
  } else if (styleH === 'twin') {
    [1, -1].forEach((s) => {
      ball(head, 0.075, 0.075, 0.075, hairMat, 0.185 * s, 0.255, -0.02, 16);
      const t = add(head, tube([[0.185 * s, 0.195, -0.02], [0.195 * s, -0.02, -0.06], [0.175 * s, -0.25, -0.05]], 0.042, 0.023, 6, 10), hairMat, 0, 0, 0);
      hairParts.push(t);
    });
  } else if (styleH === 'curly') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      ball(head, 0.068, 0.068, 0.068, hairMat, Math.cos(a) * 0.15, 0.29 + Math.sin(a * 2) * 0.03, Math.sin(a) * 0.13 - 0.04, 12);
    }
    ball(head, 0.085, 0.085, 0.085, hairMat, 0, 0.33, -0.08, 14);
  } else if (styleH === 'wavy') {
    mul(ball(head, 0.155, 0.145, 0.085, hairMat, 0, 0.17, -0.14, 18), 1.15, 0.95, 0.55);
    mul(ball(head, 0.115, 0.175, 0.085, hairMat, 0.09, 0.02, -0.16, 16), 0.9, 1.2, 0.6);
    mul(ball(head, 0.115, 0.175, 0.085, hairMat, -0.09, 0.02, -0.16, 16), 0.9, 1.2, 0.6);
    const wf = ball(head, 0.145, 0.055, 0.095, hairMat, 0.03, 0.285, 0.085, 18);
    mul(wf, 1.05, 0.4, 0.76); wf.rotation.z = 0.12;
  } else if (styleH === 'braid') {
    mul(ball(head, 0.095, 0.125, 0.075, hairMat, 0.09, 0.06, -0.19, 14), 0.9, 1.2, 0.7);
    for (let i = 0; i < 5; i++) {
      const seg = ball(head, 0.052 - i * 0.006, 0.062 - i * 0.006, 0.048, hairMat, (i % 2 ? 1 : -1) * 0.012, -0.03 - i * 0.11, -0.215, 12);
      mul(seg, 1, 1.25, 0.85);
    }
    const band = add(head, new THREE.TorusGeometry(0.028, 0.011, 6, 12), accentMat, 0, -0.585, -0.215);
    band.rotation.x = Math.PI / 2;
    const bf = ball(head, 0.14, 0.055, 0.095, hairMat, -0.02, 0.285, 0.09, 18);
    mul(bf, 1.02, 0.38, 0.74);
  } else if (styleH === 'spacebuns') {
    [1, -1].forEach((s) => {
      ball(head, 0.072, 0.072, 0.072, hairMat, 0.15 * s, 0.36, -0.02, 14);
      const b = add(head, new THREE.TorusGeometry(0.043, 0.01, 6, 12), glowMat, 0.15 * s, 0.31, -0.02);
      b.rotation.x = Math.PI / 2;
    });
    const bf = ball(head, 0.145, 0.055, 0.095, hairMat, 0, 0.285, 0.085, 18);
    mul(bf, 1.04, 0.38, 0.76);
  } else if (styleH === 'sweep') {
    const sw = ball(head, 0.155, 0.065, 0.115, hairMat, 0.055, 0.29, 0.08, 18);
    mul(sw, 1.15, 0.42, 0.8); sw.rotation.z = -0.35;
    const sl = ball(head, 0.068, 0.175, 0.085, hairMat, -0.175, 0.12, -0.02, 14);
    mul(sl, 0.8, 1.2, 0.7); sl.rotation.z = 0.18;
    mul(ball(head, 0.068, 0.068, 0.068, hairMat, -0.17, 0.245, 0, 12), 0.8, 0.7, 0.8);
  } else {
    const cap2 = ball(head, 0.2, 0.115, 0.2, hairMat, 0, 0.265, -0.02, 24);
    mul(cap2, 1.02, 0.7, 1.02);
  }
  const hiCap = ball(head, 0.185, 0.135, 0.185, hairHi, 0.04, 0.275, 0.06, 20);
  mul(hiCap, 0.6, 0.5, 0.6);

  /* ================= accessories ================= */
  const acc = cfg.accessory;
  if (acc === 'glasses') {
    const gg = new THREE.Group(); head.add(gg);
    [-1, 1].forEach((s) => {
      const lens = add(gg, new THREE.TorusGeometry(0.056, 0.007, 6, 18), accentMat, 0.075 * s, 0.215, 0.19);
      lens.rotation.x = 0.02;
      add(gg, new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.22 }), 0.075 * s, 0.215, 0.189);
    });
    add(gg, new THREE.BoxGeometry(0.048, 0.012, 0.012), accentMat, 0, 0.22, 0.19);
  }
  if (acc === 'hat') {
    const hat = new THREE.Group(); head.add(hat);
    add(hat, new THREE.CylinderGeometry(0.29, 0.29, 0.02, 24), clothDark, 0, 0.35, 0);
    add(hat, new THREE.CylinderGeometry(0.155, 0.175, 0.17, 20), clothMat, 0, 0.44, 0);
    add(hat, new THREE.CylinderGeometry(0.165, 0.165, 0.03, 20), accentMat, 0, 0.37, 0);
  }
  if (cfg.hat === 'cap') {
    const capH = new THREE.Group(); head.add(capH);
    add(capH, new THREE.CylinderGeometry(0.215, 0.215, 0.06, 20), clothMat, 0, 0.355, 0);
    add(capH, new THREE.CylinderGeometry(0.215, 0.215, 0.015, 20), accentMat, 0, 0.33, 0);
    const brim = add(capH, new THREE.BoxGeometry(0.27, 0.012, 0.115), clothMat, 0, 0.33, 0.12);
    brim.rotation.x = 0.15;
  }

  root.userData.type = 'human';
  root.userData.height = 1.7 * heightScale;

  /* ================= animation ================= */
  let t = Math.random() * 10;
  const target = { legL: 0, legR: 0, armL: 0, armR: 0, armLz: 0, armRz: 0, bob: 0, lean: 0, headY: 0, hipY: 0 };
  let blinkTimer = 2 + Math.random() * 3;

  function setPose(dt, st) {
    const anim = st.anim || 'idle';
    const speed = st.speed || 0;
    let wob = 0;
    if (anim === 'walk') {
      target.legL = Math.sin(t * 7 * (speed > 4 ? 1.3 : 1)) * 0.55;
      target.legR = -target.legL;
      target.armL = -target.legL * 0.75;
      target.armR = -target.legR * 0.75;
      target.bob = Math.abs(Math.sin(t * 7)) * 0.03;
      target.armLz = 0; target.armRz = 0;
      target.lean = 0.04;
    } else if (anim === 'run') {
      target.legL = Math.sin(t * 10) * 0.85;
      target.legR = -target.legL;
      target.armL = -target.legL * 0.9;
      target.armR = -target.legR * 0.9;
      target.armLz = 0.25; target.armRz = -0.25;
      target.bob = Math.abs(Math.sin(t * 10)) * 0.06;
      target.lean = 0.16;
    } else if (anim === 'jump') {
      target.legL = 0.6; target.legR = 0.2;
      target.armL = -1.9; target.armR = -1.9;
      target.armLz = 0.6; target.armRz = -0.6;
      target.bob = 0; target.lean = 0;
    } else if (anim === 'sit') {
      target.legL = -1.45; target.legR = -1.45;
      target.armL = -0.35; target.armR = -0.35;
      target.armLz = 0.15; target.armRz = -0.15;
      target.bob = -0.42; target.lean = -0.03; target.hipY = 0;
    } else if (anim === 'wave') {
      target.legL = 0; target.legR = 0;
      target.armR = -0.35; target.armRz = 2.45 + Math.sin(t * 9) * 0.25;
      target.armL = 0; target.armLz = -0.1;
      target.bob = 0; target.lean = 0;
    } else if (anim === 'dance') {
      target.legL = Math.sin(t * 6) * 0.18;
      target.legR = -target.legL;
      target.armLz = -1.6 + Math.sin(t * 6) * 0.5;
      target.armRz = 1.6 + Math.cos(t * 6) * 0.5;
      target.armL = -0.3; target.armR = -0.3;
      target.bob = Math.abs(Math.sin(t * 6)) * 0.07;
      target.lean = Math.sin(t * 3) * 0.06;
      wob = Math.sin(t * 3) * 0.12;
    } else if (anim === 'interact') {
      target.armRz = 1.15; target.armR = -1.1;
      target.armL = 0; target.armLz = -0.1;
      target.legL = 0; target.legR = 0; target.bob = 0; target.lean = 0.03;
    } else if (anim === 'look') {
      target.headY = Math.sin(t * 0.7) * 0.4;
    } else {
      target.legL = 0; target.legR = 0;
      target.armL = Math.sin(t * 1.5) * 0.04;
      target.armR = -Math.sin(t * 1.5) * 0.04;
      target.armLz = 0.07; target.armRz = -0.07;
      target.bob = Math.sin(t * 1.6) * 0.008;
      target.lean = 0; target.headY = Math.sin(t * 0.6) * 0.08;
    }
    const k = anim === 'jump' ? 18 : 12;
    const d = (cur, tg) => lerp(cur, tg, clamp(dt * k, 0, 1));
    legs.L.rotation.x = d(legs.L.rotation.x, target.legL);
    legs.R.rotation.x = d(legs.R.rotation.x, target.legR);
    arms.L.rotation.x = d(arms.L.rotation.x, target.armL);
    arms.R.rotation.x = d(arms.R.rotation.x, target.armR);
    arms.L.rotation.z = d(arms.L.rotation.z, target.armLz);
    arms.R.rotation.z = d(arms.R.rotation.z, target.armRz);
    rig.position.y = d(rig.position.y, target.bob);
    rig.rotation.z = d(rig.rotation.z, wob);
    rig.rotation.x = d(rig.rotation.x, target.lean);
    headPivot.rotation.y = d(headPivot.rotation.y, target.headY);

    hairParts.forEach((p) => { if (p) p.rotation.z = (p.userData.baseRotZ || 0) + Math.sin(t * 2) * 0.02; });

    blinkTimer -= dt;
    if (blinkTimer < 0) blinkTimer = 2.5 + Math.random() * 4;
    const blinkSquash = blinkTimer < 0.12 ? 0.86 : 1;
    facePlane.scale.y = lerp(facePlane.scale.y, blinkSquash, 0.45);
  }

  return {
    group: root,
    config: cfg,
    parts: { rig, torso, arms, legs, headPivot },
    setFirstPerson(on) {
      headPivot.visible = !on;
      torso.visible = !on;
      const hidden = rig.userData.fpHidden || (rig.userData.fpHidden = []);
      if (on) {
        for (const o of rig.children) {
          if (!o.isMesh || !o.visible) continue;
          if (o.position.y > 0.35 && o.position.y < 1.55) { o.visible = false; hidden.push(o); }
        }
      } else {
        hidden.forEach((o) => { o.visible = true; });
        hidden.length = 0;
      }
    },
    update(dt, state = {}) { t += dt; setPose(dt, state); },
    setEmote() {},
    dispose() { disposeObject(root); }
  };
}
