/* ASTRAVIA — anime humanoid character builder (v2).
   One continuous sculpted body: shaped head with jaw/chin/nose, painted anime eyes,
   layered strand hair, fitted clothing with folds, shaped shoes, hands with fingers,
   and a joint chain that drives walk / run / sit / wave / dance animations.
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
const hexStr = (n) => '#' + new THREE.Color(n).getHexString();
const meshStd = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.04, ...o });
const smooth = (t) => t * t * (3 - 2 * t);
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/* ============================================================
   geometry helpers
   ============================================================ */
function add(parent, geo, material, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = shadow;
  parent.add(m);
  return m;
}
function ball(parent, rx, ry, rz, material, x = 0, y = 0, z = 0, seg = 20) {
  const m = add(parent, new THREE.SphereGeometry(1, seg, Math.max(10, Math.round(seg * 0.75))), material, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}

/* ring loft: each ring = { y, rx, rz, cx, cz, fz, fb, edgeFn } */
function ringLoft(rings, seg = 40, opts = {}) {
  const pos = [], idx = [];
  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const r = rings[i];
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU;
      const sx = Math.sin(a), cz = Math.cos(a);
      const zScale = cz >= 0 ? (r.fz ?? 1) : (r.fb ?? 1);
      let y = r.y;
      if (r.edgeFn) y += r.edgeFn(a);
      let zz = (r.cz || 0) + cz * r.rz * zScale;
      if (r.bust && cz > 0) zz += r.bust * Math.exp(-Math.pow((Math.abs(sx * r.rx) - 0.050) / 0.040, 2)) * cz;
      pos.push((r.cx || 0) + sx * r.rx, y, zz);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    const a = i * seg + j, b = i * seg + j2, c = (i + 1) * seg + j, d = (i + 1) * seg + j2;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  if (opts.capBottom) {
    const ci = n * seg; const r = rings[0]; const y0 = r.y + (r.edgeFn ? r.edgeFn(0) : 0);
    pos.push(r.cx || 0, y0, r.cz || 0);
    for (let j = 0; j < seg; j++) idx.push(ci, (j + 1) % seg, j);
  }
  if (opts.capTop) {
    const ci = pos.length / 3; const r = rings[n - 1]; const base = (n - 1) * seg;
    pos.push(r.cx || 0, r.y + (r.edgeFn ? r.edgeFn(0) : 0), r.cz || 0);
    for (let j = 0; j < seg; j++) idx.push(ci, base + j, base + (j + 1) % seg);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* smooth elliptical limb / tube along a Catmull-Rom path.
   width scales the side axis (x for a vertical limb), depth scales the front axis (z). */
function limbGeo(pts, radii, opts = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V3(p))), false, 'centripetal');
  const radial = opts.radial || 14, seg = opts.seg || 26;
  const ref = V3(opts.ref || [0, 0, 1]);
  const width = opts.width ?? 1, depth = opts.depth ?? 1;
  const radiusAt = typeof radii === 'function' ? radii : (u) => {
    const f = clamp(u, 0, 1) * (radii.length - 1);
    const i = Math.floor(f), k = f - i;
    return lerp(radii[i], radii[Math.min(radii.length - 1, i + 1)], smooth(k));
  };
  const pos = [], idx = [];
  const B = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const P = curve.getPointAt(u);
    curve.getTangentAt(u, T).normalize();
    B.crossVectors(T, ref);
    if (B.lengthSq() < 0.0001) B.set(1, 0, 0);
    B.normalize();
    N.crossVectors(B, T).normalize();
    const r = Math.max(0.0008, radiusAt(u));
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * TAU;
      const cs = Math.cos(a), sn = Math.sin(a);
      pos.push(P.x + B.x * cs * r * width + N.x * sn * r * depth,
        P.y + B.y * cs * r * width + N.y * sn * r * depth,
        P.z + B.z * cs * r * width + N.z * sn * r * depth);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const j2 = (j + 1) % radial;
    const a = i * radial + j, b = i * radial + j2, c = (i + 1) * radial + j, d = (i + 1) * radial + j2;
    idx.push(a, c, b, b, c, d);
  }
  if (opts.caps !== false) {
    const s0 = curve.getPointAt(0), s1 = curve.getPointAt(1);
    const ci0 = pos.length / 3; pos.push(s0.x, s0.y, s0.z);
    for (let j = 0; j < radial; j++) idx.push(ci0, j, (j + 1) % radial);
    const ci1 = pos.length / 3; pos.push(s1.x, s1.y, s1.z); const base = seg * radial;
    for (let j = 0; j < radial; j++) idx.push(ci1, base + (j + 1) % radial, base + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* flattened tapered hair strand following a curved path.
   center = reference point used to find the outward direction (default head centre). */
function strandGeo(pts, W, TH, opts = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V3(p))), false, 'centripetal');
  const seg = opts.seg || 14, radial = 8;
  const center = V3(opts.center || [0, 0.11, 0]);
  const shape = opts.shape || ((u) => (0.60 + 0.40 * Math.sin(Math.PI * Math.min(1, u * 2.1 + 0.05))) * Math.max(0.015, Math.pow(1 - u, 0.62)));
  const pos = [], idx = [];
  const S = new THREE.Vector3(), Nn = new THREE.Vector3(), O = new THREE.Vector3(), T = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const P = curve.getPointAt(u);
    curve.getTangentAt(u, T).normalize();
    O.subVectors(P, center);
    O.addScaledVector(T, -O.dot(T));
    if (O.lengthSq() < 0.00002) O.set(0, 0, 1);
    O.normalize();
    S.crossVectors(T, O).normalize();
    Nn.crossVectors(S, T).normalize();
    const w = Math.max(0.0012, W * shape(u));
    const th = Math.max(0.001, TH * shape(u));
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * TAU;
      const cs = Math.cos(a) * w, sn = Math.sin(a) * th;
      pos.push(P.x + S.x * cs + Nn.x * sn, P.y + S.y * cs + Nn.y * sn, P.z + S.z * cs + Nn.z * sn);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const j2 = (j + 1) % radial;
    const a = i * radial + j, b = i * radial + j2, c = (i + 1) * radial + j, d = (i + 1) * radial + j2;
    idx.push(a, c, b, b, c, d);
  }
  const s0 = curve.getPointAt(0), s1 = curve.getPointAt(1);
  const ci0 = pos.length / 3; pos.push(s0.x, s0.y + 0.004, s0.z);
  for (let j = 0; j < radial; j++) idx.push(ci0, j, (j + 1) % radial);
  const ci1 = pos.length / 3; pos.push(s1.x, s1.y - 0.002, s1.z); const base = seg * radial;
  for (let j = 0; j < radial; j++) idx.push(ci1, base + (j + 1) % radial, base + j);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* loft along Z (shoes, soles, feet) */
function loftZ(rings, seg = 22) {
  const pos = [], idx = [];
  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const r = rings[i];
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU;
      pos.push((r.cx || 0) + Math.cos(a) * r.rx, r.cy + Math.sin(a) * r.ry, r.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    const a = i * seg + j, b = i * seg + j2, c = (i + 1) * seg + j, d = (i + 1) * seg + j2;
    idx.push(a, b, c, b, d, c);
  }
  const c0 = pos.length / 3; pos.push(rings[0].cx || 0, rings[0].cy, rings[0].z);
  for (let j = 0; j < seg; j++) idx.push(c0, (j + 1) % seg, j);
  const c1 = pos.length / 3; pos.push(rings[n - 1].cx || 0, rings[n - 1].cy, rings[n - 1].z); const base = (n - 1) * seg;
  for (let j = 0; j < seg; j++) idx.push(c1, base + j, base + (j + 1) % seg);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* hair cap shell over the cranium with a hairline that follows the forehead/sides/nape */
function hairCapGeo(dims, opts = {}) {
  const hx = dims.rx + (opts.pad ?? 0.014), hy = dims.ry + (opts.padY ?? 0.014), hz = dims.rz + (opts.padZ ?? 0.017);
  const cy = dims.cy + 0.004;
  const seg = 56, rows = 16;
  const boundary = opts.boundary || ((a) => 1.03 + 0.95 * Math.pow(Math.abs(Math.sin(a / 2)), 0.85) + 0.42 * Math.pow(Math.abs(Math.sin(a / 2)), 4));
  const pos = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU;
      const phi = Math.max(0.006, boundary(a) * v);
      const sp = Math.sin(phi), cp = Math.cos(phi);
      pos.push(hx * sp * Math.sin(a), cy + hy * cp, hz * sp * Math.cos(a));
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    const a = i * seg + j, b = i * seg + j2, d = (i + 1) * seg + j, c = (i + 1) * seg + j2;
    idx.push(a, d, c, a, c, b);
  }
  const ci = pos.length / 3; pos.push(0, cy + hy, 0);
  for (let j = 0; j < seg; j++) idx.push(ci, j, (j + 1) % seg);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* pleated / flowing skirt: top at y=0, hem at y=-len */
function skirtGeo(len, rTop, rHem, opts = {}) {
  const pleats = opts.pleats ?? 14, depth = opts.depth ?? 0.07, fz = opts.fz ?? 0.92;
  const wave = opts.wave ?? 0.012, seg = 72, rows = 24;
  const swirl = opts.swirl ?? 0.25;
  const pos = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const s = i / rows;
    const y = -len * s;
    const r0 = lerp(rTop, rHem, Math.pow(s, 0.82));
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU;
      const foldAmp = depth * Math.pow(s, 0.9);
      const f = 1 + foldAmp * (Math.cos(a * pleats + swirl * Math.sin(s * 2.2)) + 0.32 * Math.cos(a * pleats * 2 + 1.1) * s);
      const rr = r0 * f;
      const yy = y + wave * Math.pow(s, 1.8) * Math.cos(a * pleats + 0.6) * (i === rows ? 1 : 0.6);
      pos.push(Math.sin(a) * rr, yy, Math.cos(a) * rr * fz);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    const a = i * seg + j, b = i * seg + j2, d = (i + 1) * seg + j, c = (i + 1) * seg + j2;
    idx.push(a, d, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* thin ring around the body (belts, cuffs, collars, hems) */
function ring(parent, rx, rz, y, tube, material, x = 0, z = 0, opts = {}) {
  const g = new THREE.TorusGeometry(1, tube, 8, 48, opts.arc || TAU);
  g.rotateX(Math.PI / 2);
  const m = add(parent, g, material, x, y, z);
  m.scale.set(rx, opts.tubeY ?? 1, rz);
  if (opts.rotY) m.rotation.y = opts.rotY;
  return m;
}

/* ============================================================
   anime face texture (1024px, eyes / lashes / brows / lips / blush)
   ============================================================ */
const FACE_FX = 0.100, FACE_FY0 = -0.030, FACE_FY1 = 0.240;
const FACE_FH = FACE_FY1 - FACE_FY0;
const FACE_EYE_Y = 0.100, FACE_EYE_X = 0.043, FACE_MOUTH_Y = 0.050, FACE_NOSE_Y = 0.073;
const faceCache = new Map();
const faceTexCache = new Map();
function lipHex(key) {
  return ({ Pink: 0xe87a9a, Merah: 0xc23a4a, Peach: 0xeda07a, Ungu: 0xa06ab0, Cokelat: 0x9a5a44 })[key] || 0xd96a78;
}

function buildFaceCanvas(cfg, blink) {
  const S = 1024;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const X = (m) => ((m + FACE_FX) / (2 * FACE_FX)) * S;
  const Y = (m) => (1 - (m - FACE_FY0) / FACE_FH) * S;
  const MX = (m) => (m / (2 * FACE_FX)) * S;
  const MY = (m) => (m / FACE_FH) * S;

  const eyeBase = new THREE.Color(col(EYE_COLORS, cfg.eyeColor, 0x8f7bd6));
  const eyeMain = hexStr(eyeBase.getHex());
  const eyeDark = hexStr(eyeBase.clone().multiplyScalar(0.34).getHex());
  const eyeDeep = hexStr(eyeBase.clone().multiplyScalar(0.16).getHex());
  const eyeLight = hexStr(eyeBase.clone().lerp(new THREE.Color(0xffffff), 0.66).getHex());
  const hairDark = hexStr(new THREE.Color(col(HAIR_COLORS, cfg.hairColor, 0x4a3128)).multiplyScalar(0.42).getHex());
  const lipCol = cfg.lipstick ? hexStr(lipHex(cfg.lipstickColor || 'Pink')) : '#d97b8b';
  const lipDark = hexStr(new THREE.Color(lipCol).multiplyScalar(0.55).getHex());
  const mouthIn = '#6e2138';
  const expr = cfg.expression || 'smile';
  const eyeShape = cfg.eyeShape || 'almond';
  const browStyle = cfg.browStyle || 'natural';
  const LASH = '#221424';

  /* soft cheek blush */
  const blushA = (expr === 'happy' || expr === 'laugh') ? 0.42 : 0.30;
  [-1, 1].forEach((s) => {
    const bx = X(s * 0.061), by = Y(0.072);
    const bl = g.createRadialGradient(0, 0, 1, 0, 0, 1);
    bl.addColorStop(0, 'rgba(247,130,152,' + blushA + ')');
    bl.addColorStop(0.6, 'rgba(247,140,160,' + (blushA * 0.45) + ')');
    bl.addColorStop(1, 'rgba(247,140,160,0)');
    g.save(); g.translate(bx, by); g.scale(MX(0.021), MY(0.0115)); g.fillStyle = bl;
    g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = 'rgba(230,110,135,0.30)'; g.lineWidth = MX(0.0011); g.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      g.moveTo(bx + k * MX(0.0055) - MX(0.0022), by + MY(0.0022));
      g.lineTo(bx + k * MX(0.0055) + MX(0.0022), by - MY(0.0022));
      g.stroke();
    }
  });

  const eyeW = eyeShape === 'round' ? 0.0335 : eyeShape === 'sharp' ? 0.0352 : 0.0338;
  let eyeH = eyeShape === 'round' ? 0.0258 : eyeShape === 'sharp' ? 0.0224 : 0.0242;
  const slant = eyeShape === 'sharp' ? 0.085 : eyeShape === 'almond' ? 0.025 : 0;
  if (expr === 'surprised') eyeH *= 1.10;

  function eyeContour(w, h) {
    g.beginPath();
    g.moveTo(-w * 1.02, h * 0.18);
    g.bezierCurveTo(-w * 0.82, -h * 1.10, w * 0.66, -h * 1.26, w * 1.06, -h * 0.18);
    g.bezierCurveTo(w * 0.98, h * 0.52, w * 0.55, h * 1.02, 0, h * 1.02);
    g.bezierCurveTo(-w * 0.55, h * 1.0, -w * 0.94, h * 0.68, -w * 1.02, h * 0.18);
    g.closePath();
  }

  function drawOpenEye(ex, side) {
    const w = MX(eyeW), h = MY(eyeH);
    g.save();
    g.translate(X(ex), Y(FACE_EYE_Y));
    g.scale(side, 1);
    g.rotate(-slant);

    /* white of the eye */
    eyeContour(w, h);
    const sc = g.createLinearGradient(0, -h * 1.2, 0, h * 1.1);
    sc.addColorStop(0, '#dcd7e6'); sc.addColorStop(0.32, '#ffffff'); sc.addColorStop(1, '#fbf5f4');
    g.fillStyle = sc; g.fill();

    /* iris and pupil inside the eye shape */
    g.save(); eyeContour(w, h); g.clip();
    const shrink = expr === 'surprised' ? 0.86 : expr === 'happy' ? 0.97 : 1;
    const iw = w * 0.70 * shrink, ih = h * 0.97 * shrink;
    const ix = -w * 0.025, iy = h * 0.03;
    const ir = g.createLinearGradient(0, iy - ih, 0, iy + ih);
    ir.addColorStop(0, eyeDeep); ir.addColorStop(0.30, eyeDark); ir.addColorStop(0.56, eyeMain);
    ir.addColorStop(0.84, eyeLight); ir.addColorStop(1, eyeLight);
    g.fillStyle = ir; g.beginPath(); g.ellipse(ix, iy, iw, ih, 0, 0, TAU); g.fill();
    /* limbal ring */
    g.strokeStyle = eyeDeep; g.globalAlpha = 0.78; g.lineWidth = w * 0.085;
    g.beginPath(); g.ellipse(ix, iy, iw * 0.97, ih * 0.97, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
    /* lower iris glow */
    const gl = g.createRadialGradient(ix, iy + ih * 0.42, 1, ix, iy + ih * 0.42, iw * 0.92);
    gl.addColorStop(0, 'rgba(255,255,255,0.68)'); gl.addColorStop(0.45, eyeLight + '88'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.beginPath(); g.ellipse(ix, iy + ih * 0.42, iw * 0.86, ih * 0.5, 0, 0, TAU); g.fill();
    /* pupil */
    g.fillStyle = '#170d20';
    g.beginPath(); g.ellipse(ix, iy + ih * 0.06, iw * 0.30, ih * 0.44, 0, 0, TAU); g.fill();
    /* soft dark shade from the upper lash */
    const sh = g.createLinearGradient(0, -h * 1.25, 0, h * 0.1);
    sh.addColorStop(0, 'rgba(17,9,28,0.82)'); sh.addColorStop(0.55, 'rgba(17,9,28,0.28)'); sh.addColorStop(1, 'rgba(17,9,28,0)');
    g.fillStyle = sh; g.fillRect(-w * 1.2, -h * 1.3, w * 2.4, h * 1.45);
    /* highlights */
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ix - w * 0.29, iy - h * 0.42, w * 0.25, h * 0.23, -0.38, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(ix + w * 0.31, iy + h * 0.37, w * 0.115, h * 0.10, 0, 0, TAU); g.fill();
    g.globalAlpha = 0.85;
    g.beginPath(); g.ellipse(ix + w * 0.17, iy - h * 0.48, w * 0.075, h * 0.06, 0.3, 0, TAU); g.fill();
    g.globalAlpha = 1;
    g.restore();

    /* upper lash line, wing and lashes */
    g.strokeStyle = LASH; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = MY(0.0058);
    g.beginPath();
    g.moveTo(-w * 1.05, h * 0.16);
    g.bezierCurveTo(-w * 0.84, -h * 1.20, w * 0.68, -h * 1.36, w * 1.10, -h * 0.22);
    g.stroke();
    g.lineWidth = MY(0.0036);
    g.beginPath(); g.moveTo(w * 1.04, -h * 0.27); g.quadraticCurveTo(w * 1.30, -h * 0.46, w * 1.42, -h * 0.68); g.stroke();
    g.beginPath(); g.moveTo(w * 0.86, -h * 0.72); g.quadraticCurveTo(w * 1.12, -h * 0.98, w * 1.20, -h * 1.16); g.stroke();
    g.beginPath(); g.moveTo(w * 0.62, -h * 1.04); g.quadraticCurveTo(w * 0.82, -h * 1.26, w * 0.90, -h * 1.42); g.stroke();
    /* inner corner */
    g.lineWidth = MY(0.0022);
    g.beginPath(); g.moveTo(-w * 1.0, h * 0.2); g.lineTo(-w * 1.13, h * 0.02); g.stroke();
    /* lower lash line */
    g.strokeStyle = 'rgba(58,34,50,0.62)'; g.lineWidth = MY(0.0018);
    g.beginPath();
    g.moveTo(w * 0.92, h * 0.46);
    g.bezierCurveTo(w * 0.60, h * 0.92, w * 0.10, h * 1.02, -w * 0.36, h * 0.94);
    g.stroke();
    /* eyelid crease */
    g.strokeStyle = 'rgba(126,78,86,0.42)'; g.lineWidth = MY(0.0016);
    g.beginPath(); g.moveTo(-w * 0.74, -h * 1.30); g.quadraticCurveTo(0, -h * 1.58, w * 0.82, -h * 1.18); g.stroke();
    g.restore();
  }

  function drawClosedEye(ex, side, happy) {
    const w = MX(eyeW), h = MY(eyeH);
    g.save(); g.translate(X(ex), Y(FACE_EYE_Y)); g.scale(side, 1); g.rotate(-slant);
    g.strokeStyle = LASH; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = MY(0.0056);
    g.beginPath();
    if (happy) { g.moveTo(-w * 1.02, h * 0.24); g.quadraticCurveTo(0, -h * 1.12, w * 1.06, h * 0.08); }
    else { g.moveTo(-w * 1.02, -h * 0.04); g.quadraticCurveTo(0, h * 0.96, w * 1.06, -h * 0.12); }
    g.stroke();
    g.lineWidth = MY(0.0032);
    g.beginPath();
    g.moveTo(w * 0.86, happy ? -h * 0.34 : h * 0.12);
    g.quadraticCurveTo(w * 1.14, happy ? -h * 0.60 : -h * 0.06, w * 1.28, happy ? -h * 0.80 : -h * 0.44);
    g.stroke();
    g.beginPath();
    g.moveTo(w * 0.58, happy ? -h * 0.58 : h * 0.34);
    g.quadraticCurveTo(w * 0.86, happy ? -h * 0.86 : h * 0.02, w * 1.02, happy ? -h * 1.0 : -h * 0.30);
    g.stroke();
    g.restore();
  }

  const happyEyes = expr === 'happy' || expr === 'laugh';
  if (happyEyes) {
    drawClosedEye(-FACE_EYE_X, -1, true); drawClosedEye(FACE_EYE_X, 1, true);
  } else if (blink) {
    drawClosedEye(-FACE_EYE_X, -1, false); drawClosedEye(FACE_EYE_X, 1, false);
  } else if (expr === 'wink') {
    drawClosedEye(-FACE_EYE_X, -1, false); drawOpenEye(FACE_EYE_X, 1);
  } else {
    drawOpenEye(-FACE_EYE_X, -1); drawOpenEye(FACE_EYE_X, 1);
  }

  /* eyebrows */
  let browLift = 0, browArch = 0.0072;
  if (expr === 'surprised') { browLift = 0.0105; browArch = 0.0115; }
  else if (expr === 'laugh') { browLift = 0.0055; browArch = 0.0085; }
  else if (expr === 'happy') { browLift = 0.003; browArch = 0.0078; }
  else if (expr === 'calm') { browArch = 0.0042; }
  const browW = browStyle === 'bold' ? 0.0046 : browStyle === 'thin' ? 0.0026 : 0.0036;
  [-1, 1].forEach((s) => {
    g.save();
    g.translate(X(s * FACE_EYE_X), Y(FACE_EYE_Y + 0.042 + browLift));
    g.scale(s, 1);
    g.strokeStyle = hairDark; g.lineWidth = MX(browW); g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-MX(0.015), MY(0.0022));
    g.quadraticCurveTo(MX(0.020), -MY(browArch), MX(0.055), MY(0.0012));
    g.stroke();
    g.restore();
  });

  /* small nose shadow + highlight */
  g.strokeStyle = 'rgba(158,96,90,0.5)'; g.lineWidth = MY(0.0016); g.lineCap = 'round';
  g.beginPath(); g.moveTo(X(-0.004), Y(FACE_NOSE_Y + 0.004)); g.quadraticCurveTo(X(0.001), Y(FACE_NOSE_Y - 0.003), X(0.0045), Y(FACE_NOSE_Y + 0.001)); g.stroke();
  g.fillStyle = 'rgba(255,245,235,0.5)';
  g.beginPath(); g.ellipse(X(-0.0015), Y(FACE_NOSE_Y + 0.008), MX(0.0022), MY(0.0026), 0, 0, TAU); g.fill();

  /* mouth / lips */
  const cx = X(0), cy = Y(FACE_MOUTH_Y);
  const mw = MX(0.0165), mh = MY(0.0105);
  function openSmile(w, h, depth) {
    const T = cy - h * 0.3;
    g.beginPath();
    g.moveTo(cx - w, T);
    g.quadraticCurveTo(cx, T + h * 0.42, cx + w, T);
    g.quadraticCurveTo(cx, T + h * depth, cx - w, T);
    g.closePath();
    g.fillStyle = mouthIn; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#fffaf6'; g.beginPath(); g.ellipse(cx, T + h * 0.12, w * 0.82, h * 0.34, 0, 0, TAU); g.fill();
    g.fillStyle = '#ef8fa3'; g.beginPath(); g.ellipse(cx, T + h * (depth * 0.72), w * 0.6, h * 0.52, 0, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = lipDark; g.lineWidth = MY(0.0022); g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(cx - w, T); g.quadraticCurveTo(cx, T + h * 0.42, cx + w, T);
    g.quadraticCurveTo(cx, T + h * depth, cx - w, T);
    g.stroke();
  }
  if (expr === 'laugh') {
    openSmile(mw * 1.42, mh * 1.55, 2.7);
  } else if (expr === 'happy') {
    openSmile(mw * 1.18, mh * 1.22, 2.5);
  } else if (expr === 'smile') {
    openSmile(mw, mh, 2.2);
  } else if (expr === 'wink') {
    openSmile(mw * 0.92, mh * 0.9, 2.1);
  } else if (expr === 'surprised') {
    g.fillStyle = mouthIn; g.beginPath(); g.ellipse(cx, cy + mh * 0.45, mw * 0.52, mh * 1.15, 0, 0, TAU); g.fill();
    g.strokeStyle = lipDark; g.lineWidth = MY(0.0022); g.stroke();
    g.fillStyle = lipCol; g.globalAlpha = 0.55;
    g.beginPath(); g.ellipse(cx, cy + mh * 1.7, mw * 0.55, mh * 0.38, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  } else { /* calm: gentle closed smile */
    g.strokeStyle = lipDark; g.lineWidth = MY(0.0024); g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - mw * 0.9, cy - mh * 0.1);
    g.quadraticCurveTo(cx, cy + mh * 1.05, cx + mw * 0.9, cy - mh * 0.1);
    g.stroke();
    g.fillStyle = lipCol; g.globalAlpha = 0.42;
    g.beginPath(); g.ellipse(cx, cy + mh * 0.82, mw * 0.62, mh * 0.36, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,245,240,0.55)'; g.lineWidth = MY(0.0014);
    g.beginPath(); g.arc(cx, cy + mh * 0.76, mw * 0.3, 0.2, Math.PI - 0.2); g.stroke();
  }
  /* soft lower lip highlight */
  if (expr !== 'calm' && expr !== 'surprised') {
    g.fillStyle = 'rgba(255,220,228,0.5)';
    g.beginPath(); g.ellipse(cx, cy + mh * (expr === 'laugh' ? 2.15 : 1.18), mw * 0.42, mh * 0.13, 0, 0, TAU); g.fill();
  }

  /* freckles */
  if (cfg.freckles) {
    g.fillStyle = 'rgba(150,92,62,0.42)';
    [[-0.070, 0.074], [-0.058, 0.069], [-0.046, 0.074], [-0.064, 0.081], [-0.050, 0.082],
     [0.070, 0.074], [0.058, 0.069], [0.046, 0.074], [0.064, 0.081], [0.050, 0.082],
     [-0.030, 0.070], [0.030, 0.070], [-0.008, 0.077], [0.010, 0.066]].forEach(([fx, fy]) => {
      g.beginPath(); g.arc(X(fx), Y(fy), MX(0.0015), 0, TAU); g.fill();
    });
  }
  /* face mark: small star or moon on the temple */
  if (cfg.faceMark === 'star' || cfg.faceMark === 'moon') {
    const mkx = X(0.071), mky = Y(0.138), r = MX(0.0095);
    g.fillStyle = 'rgba(232,196,106,0.95)';
    if (cfg.faceMark === 'star') {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.44 : r;
        g[i ? 'lineTo' : 'moveTo'](mkx + Math.cos(a) * rr, mky + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
    } else {
      g.beginPath(); g.arc(mkx, mky, r, 0.3, Math.PI * 2 - 0.3, false); g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(mkx + r * 0.42, mky - r * 0.12, r * 0.86, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function faceMaterial(cfg, blink) {
  const key = [cfg.eyeColor, cfg.hairColor, cfg.eyeShape, cfg.expression, cfg.browStyle,
    cfg.lipstick ? (cfg.lipstickColor || 'Pink') : '', cfg.freckles ? 1 : 0, cfg.faceMark || 'none', blink ? 'b' : 'n'].join('|');
  if (faceCache.has(key)) return faceCache.get(key);
  const faceMap = buildFaceCanvas(cfg, !!blink);
  const m = new THREE.MeshBasicMaterial({
    map: faceMap, transparent: true, depthWrite: false, alphaTest: 0.02, toneMapped: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  m.name = 'face';
  m.userData.cached = true;
  faceCache.set(key, m);
  faceTexCache.set(key, m);
  while (faceCache.size > 28) {
    const first = faceCache.keys().next().value;
    const old = faceCache.get(first);
    faceCache.delete(first); faceTexCache.delete(first);
    if (old.map) old.map.dispose();
    old.dispose();
  }
  return m;
}

/* ============================================================
   head shape (shared by head mesh, face decal and hair)
   ============================================================ */
function jawFx(ny, female, faceShape) {
  let f = 1;
  if (ny >= 0) {
    f = 1 + 0.015 * ny;
  } else {
    const t = -ny;
    f = 1 - (female ? 0.46 : 0.34) * Math.pow(t, 1.65);
    f += (female ? 0.05 : 0.04) * Math.exp(-Math.pow((ny + 0.30) / 0.22, 2));
    if (faceShape === 'round') f += 0.035 * t * (1 - t) + 0.02 * t;
    else if (faceShape === 'heart') f -= 0.065 * Math.pow(t, 1.7);
    else if (faceShape === 'angular') f += 0.055 * t;
  }
  return f;
}
function headZ(nx, ny, dims, female) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  let z = nz * dims.rz * (1 - 0.05 * Math.exp(-Math.pow((ny + 0.08) / 0.45, 2)));
  if (nz > 0.001) {
    z += 0.012 * Math.pow(Math.max(0, -ny), 2.0);
    z += 0.011 * Math.exp(-Math.pow((ny + 0.40) / 0.085, 2) - Math.pow(nx / 0.075, 2));
    z -= 0.004 * Math.exp(-Math.pow((ny + 0.14) / 0.12, 2) - Math.pow((Math.abs(nx) - 0.36) / 0.2, 2));
  } else z = 0;
  return z;
}
function makeHeadGeo(dims, female, faceShape) {
  const g = new THREE.SphereGeometry(1, 56, 40);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i);
    const fx = jawFx(ny, female, faceShape);
    let z = nz * dims.rz;
    if (nz > 0) z = headZ(nx, ny, dims, female);
    p.setXYZ(i, nx * dims.rx * fx, dims.cy + ny * dims.ry, z);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
function makeFaceDecalGeo(dims, female) {
  const W = FACE_FX * 2, H = FACE_FH, nx = 34, ny = 38;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= ny; i++) for (let j = 0; j <= nx; j++) {
    const u = j / nx, v = i / ny;
    const x = -W / 2 + u * W, yl = FACE_FY0 + v * H;
    const yn = clamp((yl - dims.cy) / dims.ry, -0.985, 0.985);
    const fx = jawFx(yn, female, 'oval');
    let xn = x / (dims.rx * fx);
    const maxN = Math.sqrt(Math.max(0, 1 - yn * yn));
    xn = clamp(xn, -maxN, maxN);
    const z = headZ(xn, yn, dims, female) + 0.0022;
    pos.push(x, yl, z); uv.push(u, v);
  }
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) {
    const a = i * (nx + 1) + j, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* shake a strand origin so hair layers are never perfectly regular */
const jitter = (i, k = 1) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;

/* ============================================================
   builder
   ============================================================ */
export function createAnimeHuman(cfgIn) {
  const cfg = { ...cfgIn };
  const female = cfg.gender !== 'laki-laki';
  const male = !female;
  const bodyType = cfg.body || (female ? 'normal' : 'athletic');
  const skinColor = cfg._skinHex !== undefined ? cfg._skinHex : col(SKIN_TONES, cfg.skin, 0xf0c9a8);
  const hairColor = (HAIR_COLORS[cfg.hairColor] !== undefined ? HAIR_COLORS[cfg.hairColor] : (COSMIC_COLORS[cfg.hairColor] !== undefined ? COSMIC_COLORS[cfg.hairColor] : 0x4a3128));
  const OUTFIT_EXTRA = { Champagne: 0xecd9ad };
  const outfitColor = col(COSMIC_COLORS, cfg.outfitColor, OUTFIT_EXTRA[cfg.outfitColor] ?? 0x8f7bd6);
  const accentColor = col(COSMIC_COLORS, cfg.accentColor, 0xe8c46a);
  const style = cfg.outfit || 'gown';
  const faceShape = cfg.faceShape || 'oval';

  /* ---------- silhouette ---------- */
  const widthScale = bodyType === 'athletic' ? 1.06 : bodyType === 'curvy' ? 1.09 : bodyType === 'slim' ? 0.90 : bodyType === 'petite' ? 0.93 : 1;
  const heightScale = bodyType === 'petite' ? 0.90 : bodyType === 'tall' ? 1.08 : bodyType === 'slim' ? 1.02 : 1;
  const shoulderMul = (male ? 1.10 : 1) * (bodyType === 'athletic' ? 1.06 : bodyType === 'curvy' ? 0.97 : 1);
  const hipMul = (male ? 0.94 : 1) * (bodyType === 'curvy' ? 1.11 : bodyType === 'athletic' ? 0.97 : bodyType === 'slim' ? 0.95 : 1);
  const waistMul = bodyType === 'curvy' ? 0.94 : bodyType === 'athletic' ? 1.0 : 1;
  const legAmpMix = bodyType === 'tall' ? 1.03 : 1;

  /* ---------- materials ---------- */
  const matName = (m, n) => { m.name = n; return m; };
  const skinBase = new THREE.Color(skinColor).lerp(new THREE.Color(0xd69577), 0.16).multiplyScalar(0.86);
  const outfitBase = new THREE.Color(outfitColor);
  if (cfg.outfitColor === 'Champagne') outfitBase.setHex(0xbe9a68);
  else if (cfg.outfitColor === 'Pearl White') outfitBase.setHex(0xd9d2c3);
  else if (cfg.outfitColor === 'Champagne Gold') outfitBase.setHex(0xc9a25e);
  else outfitBase.multiplyScalar(0.86);
  const hairBase = new THREE.Color(hairColor);
  const hairLum = hairBase.r * 0.3 + hairBase.g * 0.6 + hairBase.b * 0.1;
  if (hairLum > 0.62) hairBase.lerp(new THREE.Color(0x8f96a6), 0.42).multiplyScalar(0.84);
  else hairBase.multiplyScalar(0.84);
  const accentBase = new THREE.Color(accentColor).multiplyScalar(0.92);
  const skinGlow = skinBase.clone().multiplyScalar(0.62);
  const skinMat = matName(meshStd(skinBase, { roughness: 0.5, metalness: 0.0, emissive: skinGlow, emissiveIntensity: 0.46 }), 'skin');
  const skinWarm = matName(meshStd(skinBase.clone().lerp(new THREE.Color(0xc77a70), 0.28), { roughness: 0.6, emissive: skinGlow, emissiveIntensity: 0.4 }), 'skinWarm');
  const clothMat = matName(meshStd(outfitBase, { roughness: 0.72, metalness: 0.03 }), 'cloth');
  const clothLight = matName(meshStd(outfitBase.clone().lerp(new THREE.Color(0xfff6e6), 0.24), { roughness: 0.66 }), 'clothLight');
  const clothDark = matName(meshStd(outfitBase.clone().multiplyScalar(0.56), { roughness: 0.76 }), 'clothDark');
  const clothFar = matName(meshStd(outfitBase.clone().multiplyScalar(0.36), { roughness: 0.8 }), 'clothFar');
  const whiteMat = matName(meshStd(0xe9e3d6, { roughness: 0.78 }), 'white');
  const accentMat = matName(meshStd(accentBase, { roughness: 0.28, metalness: 0.62 }), 'accent');
  const hairMat = matName(meshStd(hairBase, { roughness: 0.46, metalness: 0.07, side: THREE.DoubleSide }), 'hair');
  const hairHi = matName(meshStd(hairBase.clone().lerp(new THREE.Color(0xffffff), hairLum > 0.62 ? 0.28 : 0.13), { roughness: 0.40, metalness: 0.08 }), 'hairHi');
  const lashMat = matName(meshStd(0x241628, { roughness: 0.6 }), 'lash');
  const darkMat = matName(meshStd(0x2a2334, { roughness: 0.6 }), 'dark');
  const soleMat = matName(meshStd(0xe8e2d5, { roughness: 0.62 }), 'sole');
  const glowMat = matName(new THREE.MeshStandardMaterial({ color: accentBase, emissive: accentColor, emissiveIntensity: 1.05, roughness: 0.3, metalness: 0.3 }), 'glow');

  /* ---------- rig root ---------- */
  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.scale.set(widthScale * (male ? 1.03 : 1), heightScale, widthScale * (male ? 1.03 : 1));
  root.add(rig);

  /* ============================================================
     BODY
     ============================================================ */
  const femaleBust = female && bodyType !== 'petite';
  const torsoGroup = new THREE.Group(); rig.add(torsoGroup);

  function silX(y, rx) {
    const t = clamp((y - 0.88) / 0.47, 0, 1);
    let m = lerp(hipMul, shoulderMul, smooth(t));
    m *= lerp(1, waistMul, Math.exp(-Math.pow((y - 1.045) / 0.06, 2)));
    return rx * m;
  }
  const torsoDefs = [
    [0.840, 0.148, 0.101], [0.875, 0.158, 0.107], [0.920, 0.154, 0.104], [0.965, 0.138, 0.094],
    [1.010, 0.121, 0.083], [1.050, 0.113, 0.079], [1.090, 0.114, 0.080], [1.135, 0.123, 0.086],
    [1.180, 0.134, 0.092], [1.225, 0.143, 0.098], [1.270, 0.149, 0.099], [1.306, 0.151, 0.094],
    [1.338, 0.152, 0.086], [1.368, 0.130, 0.074], [1.397, 0.088, 0.061],
    [1.422, 0.060, 0.053], [1.445, 0.046, 0.046]
  ];
  const bustAt = (y) => (male ? 0 : (y < 1.10 ? 0 : Math.max(0, 0.017 * Math.exp(-Math.pow((y - 1.238) / 0.062, 2)))));
  const torsoRings = torsoDefs.map(([y, rx, rz]) => ({ y, rx: silX(y, rx), rz: rz * (male ? 1.05 : 1), bust: bustAt(y) }));
  const torsoMesh = add(torsoGroup, ringLoft(torsoRings, 48, { capBottom: true }), skinMat);
  /* neck */
  const neckPts = [[0, 1.385, -0.002], [0, 1.43, 0.002], [0, 1.475, 0.006], [0, 1.505, 0.010]];
  add(torsoGroup, limbGeo(neckPts, female ? [0.046, 0.038, 0.035, 0.038] : [0.052, 0.046, 0.043, 0.045], { seg: 14, radial: 20, depth: 0.94 }), skinMat);
  ball(torsoGroup, female ? 0.041 : 0.047, 0.022, 0.040, skinMat, 0, 1.452, 0.006, 16);

  /* ============================================================
     LEGS (+ pants / socks / shoes)
     ============================================================ */
  const HIP_Y = 0.90, HIP_X = 0.082 * hipMul, THIGH = 0.425, CALF = 0.400;
  const legRig = {};
  const dressy = female && ['gown', 'dress', 'elegant', 'fantasy', 'casual'].includes(style);
  const longSkirt = female && ['gown', 'dress', 'elegant', 'fantasy'].includes(style);
  const pantsLike = !dressy;
  const sockType = cfg.socks || 'none';
  const shoeType = cfg.shoes || 'sneaker';
  const pantsMat = style === 'astronaut' ? clothLight : style === 'futuristic' ? clothDark : style === 'explorer' ? clothFar : clothDark;
  const shoeMat = meshStd(style === 'astronaut' ? 0xe6e9f0 : style === 'elegant' || style === 'gown' ? new THREE.Color(accentColor).lerp(new THREE.Color(0x4a3b56), 0.55) : 0xf5f0e6, { roughness: 0.5, metalness: 0.1 });
  shoeMat.name = 'shoe';

  function makeShoe(parent, side) {
    const grp = new THREE.Group(); parent.add(grp);
    const G = -0.078;
    const soleTop = G + 0.022;
    /* sole (rounded, no box) */
    const soleRings = [
      [-0.068, 0.012, 0.004, 0.010], [-0.060, 0.030, 0.004, 0.010], [-0.035, 0.044, 0.004, 0.011],
      [0.010, 0.048, 0.004, 0.011], [0.070, 0.052, 0.004, 0.011], [0.125, 0.054, 0.004, 0.010],
      [0.165, 0.045, 0.004, 0.009], [0.188, 0.024, 0.004, 0.008]
    ].map(([z, rx, cy, ry]) => ({ z, rx, cy, ry }));
    add(grp, loftZ(soleRings, 24), shoeType === 'boots' ? clothFar : soleMat);
    if (shoeType === 'sandals') {
      /* bare foot + sandal straps */
      const footRings = [
        [-0.058, 0.022, 0.014, 0.016], [-0.046, 0.036, 0.024, 0.020], [-0.020, 0.040, 0.028, 0.022],
        [0.020, 0.042, 0.026, 0.020], [0.070, 0.046, 0.022, 0.016], [0.120, 0.049, 0.019, 0.014],
        [0.158, 0.040, 0.018, 0.012], [0.180, 0.020, 0.016, 0.010]
      ].map(([z, rx, cy, ry]) => ({ z, rx, cy: soleTop + cy * 0.78, ry }));
      add(grp, loftZ(footRings, 22), skinMat);
      /* ankle strap */
      ring(grp, 0.041, 0.044, -0.018, 0.007, accentMat, 0, -0.008);
      /* toe strap */
      const ts = add(grp, new THREE.TorusGeometry(1, 0.006, 6, 26, Math.PI), accentMat, 0, soleTop + 0.020, 0.118);
      ts.rotation.x = 0.35; ts.scale.set(0.048, 0.036, 1);
      /* heel strap */
      const hs = add(grp, new THREE.TorusGeometry(1, 0.006, 6, 20, Math.PI), accentMat, 0, soleTop + 0.024, -0.012);
      hs.rotation.x = Math.PI / 2; hs.rotation.z = Math.PI; hs.scale.set(0.043, 0.036, 1);
    } else {
      /* upper */
      const upper = [
        [-0.066, 0.024, 0.020], [-0.052, 0.041, 0.034], [-0.022, 0.047, 0.041], [0.018, 0.048, 0.040],
        [0.062, 0.050, 0.033], [0.108, 0.051, 0.027], [0.148, 0.046, 0.023], [0.174, 0.032, 0.018], [0.186, 0.014, 0.011]
      ].map(([z, rx, ry], i) => ({ z, rx, cy: soleTop + ry * 0.94, ry }));
      add(grp, loftZ(upper, 24), shoeMat);
      /* toe cap highlight */
      ball(grp, 0.040, 0.020, 0.030, shoeType === 'boots' ? shoeMat : clothLight, 0, soleTop + 0.022, 0.143, 16);
      /* tongue and laces */
      if (shoeType === 'sneaker') {
        ball(grp, 0.026, 0.012, 0.046, clothLight, 0, soleTop + 0.060, 0.040, 14).rotation.x = -0.55;
        for (let k = 0; k < 3; k++) {
          const lace = add(grp, new THREE.TorusGeometry(1, 0.0045, 6, 16, Math.PI), whiteMat, 0, soleTop + 0.068 - k * 0.006, 0.038 + k * 0.030);
          lace.rotation.x = Math.PI / 2 + 0.45; lace.scale.set(0.030, 0.036, 1);
        }
        /* side stripe */
        const st = add(grp, limbGeo([[0.047, soleTop + 0.028, -0.030], [0.051, soleTop + 0.030, 0.035], [0.052, soleTop + 0.022, 0.100]], [0.006, 0.007, 0.005], { radial: 6, seg: 8 }), accentMat);
        st.visible = side === 1;
        const st2 = add(grp, limbGeo([[-0.047, soleTop + 0.028, -0.030], [-0.051, soleTop + 0.030, 0.035], [-0.052, soleTop + 0.022, 0.100]], [0.006, 0.007, 0.005], { radial: 6, seg: 8 }), accentMat);
        st2.visible = side === -1;
      } else if (shoeType === 'loafer') {
        const strap = add(grp, limbGeo([[-0.047, soleTop + 0.046, 0.045], [0, soleTop + 0.062, 0.055], [0.047, soleTop + 0.046, 0.045]], [0.010, 0.012, 0.010], { radial: 8, seg: 10 }), clothDark);
        ball(grp, 0.012, 0.009, 0.007, accentMat, 0, soleTop + 0.058, 0.060, 12);
      } else if (shoeType === 'boots') {
        /* shaft hugging the calf */
        add(grp, limbGeo([[0, 0.022, -0.006], [0, -0.02, -0.008], [0, -0.085, -0.010]], [0.047, 0.050, 0.053], { seg: 12, radial: 20 }), shoeMat);
        ring(grp, 0.052, 0.056, 0.016, 0.009, accentMat, 0, -0.006);
        ring(grp, 0.052, 0.055, 0.020, 0.004, clothDark, 0, -0.006);
      } else {
        /* simple slip-on */
        const strap = add(grp, limbGeo([[-0.047, soleTop + 0.042, 0.060], [0, soleTop + 0.058, 0.072], [0.047, soleTop + 0.042, 0.060]], [0.012, 0.014, 0.012], { radial: 8, seg: 10 }), accentMat);
      }
    }
    return grp;
  }

  ['L', 'R'].forEach((side) => {
    const s = side === 'L' ? 1 : -1;
    const hip = new THREE.Group(); hip.position.set(HIP_X * s, HIP_Y, 0); rig.add(hip);
    /* thigh: top blends into the hip */
    ball(hip, pantsLike ? 0.092 : 0.080, pantsLike ? 0.090 : 0.082, pantsLike ? 0.096 : 0.090, pantsLike ? pantsMat : skinMat, 0, 0.010, 0, 24);
    const thighPts = [[0, 0.035, 0.004], [0.002 * s, -0.09, 0.008], [0, -0.23, 0.006], [0, -0.36, 0.002], [0, -THIGH, 0]];
    const thighR = pantsLike
      ? (female ? [0.102, 0.101, 0.094, 0.082, 0.070] : [0.098, 0.098, 0.092, 0.080, 0.070])
      : (female ? [0.078, 0.084, 0.073, 0.060, 0.049] : [0.070, 0.078, 0.071, 0.062, 0.051]);
    add(hip, limbGeo(thighPts, thighR, { seg: 24, radial: 20, depth: 1.04 }), pantsLike ? pantsMat : skinMat);
    if (pantsLike) {
      /* side seam highlight */
      add(hip, limbGeo([[s * 0.079, 0.0, 0.0], [s * 0.083, -0.18, 0.008], [s * 0.060, -0.40, 0.002]], [0.006, 0.006, 0.004], { radial: 6, seg: 10 }), clothFar);
    }

    const knee = new THREE.Group(); knee.position.set(0, -THIGH, 0); hip.add(knee);
    if (pantsLike) ball(knee, female ? 0.069 : 0.070, 0.067, 0.069, pantsMat, 0, 0.004, 0.002, 20);
    else ball(knee, female ? 0.045 : 0.050, female ? 0.050 : 0.054, female ? 0.047 : 0.052, skinMat, 0, 0.002, 0.003, 20);
    /* calf with a real calf curve (bulges backward) */
    const calfPts = [[0, 0.02, 0], [0, -0.07, -0.012], [0, -0.16, -0.016], [0, -0.28, -0.008], [0, -0.375, 0], [0, -CALF, 0.004]];
    const calfR = pantsLike
      ? (female ? [0.066, 0.069, 0.065, 0.058, 0.054, 0.051] : [0.068, 0.072, 0.068, 0.061, 0.057, 0.053])
      : (female ? [0.047, 0.052, 0.050, 0.041, 0.034, 0.027] : [0.052, 0.056, 0.053, 0.045, 0.038, 0.032]);
    add(knee, limbGeo(calfPts, calfR, { seg: 24, radial: 20, depth: 1.04 }), pantsLike ? pantsMat : skinMat);

    /* socks (only on bare legs) */
    if (!pantsLike && sockType !== 'none') {
      if (sockType === 'ankle') {
        add(knee, limbGeo([[0, -0.30, -0.002], [0, -0.36, 0.002], [0, -0.402, 0.004]], [0.043, 0.033, 0.029], { seg: 8, radial: 18 }), whiteMat);
        ring(knee, 0.036, 0.036, -0.30, 0.006, whiteMat);
      } else if (sockType === 'knee') {
        add(knee, limbGeo([[0, 0.01, 0], [0, -0.08, -0.012], [0, -0.18, -0.014], [0, -0.30, -0.002], [0, -0.400, 0.004]], [0.049, 0.055, 0.053, 0.044, 0.031], { seg: 18, radial: 20, depth: 1.05 }), whiteMat);
        ring(knee, 0.050, 0.050, -0.012, 0.008, whiteMat);
        ring(knee, 0.050, 0.050, -0.010, 0.004, accentMat);
      } else { /* thigh-high */
        add(knee, limbGeo([[0, 0.01, 0], [0, -0.08, -0.012], [0, -0.18, -0.014], [0, -0.30, -0.002], [0, -0.400, 0.004]], [0.049, 0.055, 0.053, 0.044, 0.031], { seg: 18, radial: 20, depth: 1.05 }), whiteMat);
        add(hip, limbGeo([[0, -0.045, 0.0], [0, -0.12, 0.0], [0, -THIGH + 0.01, 0]], [0.083, 0.083, 0.050], { seg: 14, radial: 20, depth: 1.04 }), whiteMat);
        ring(hip, 0.084, 0.085, -0.055, 0.008, whiteMat);
        ring(hip, 0.084, 0.085, -0.052, 0.004, accentMat);
      }
    }

    const ankle = new THREE.Group(); ankle.position.set(0, -CALF, 0); knee.add(ankle);
    ball(ankle, 0.027, 0.032, 0.028, pantsLike ? pantsMat : skinMat, 0, 0.012, 0.002, 16);
    makeShoe(ankle, s);
    /* shorts under short skirts keep poses modest */
    if (female && ['casual', 'elegant'].includes(style)) {
      add(hip, limbGeo([[0, -0.02, 0.002], [0, -0.12, 0.004], [0, -0.20, 0.004]], [0.085, 0.084, 0.079], { seg: 10, radial: 18, depth: 1.04 }), style === 'casual' ? clothDark : clothLight);
    }
    legRig[side] = { hip, knee, ankle };
  });

  /* ============================================================
     ARMS
     ============================================================ */
  const SH_Y = 1.326, SH_X = 0.150 * shoulderMul;
  const UPPER = 0.255, FORE = 0.228;
  const armRig = {};
  const sleeves = style === 'casual' ? 'short'
    : style === 'fantasy' || style === 'elegant' || style === 'gown' || style === 'dress' ? (style === 'gown' || style === 'dress' ? 'none' : style === 'elegant' ? 'long' : 'bell')
    : (style === 'futuristic' || style === 'astronaut' || style === 'explorer') ? 'long'
    : (male ? 'long' : 'short');
  const sleeveMat = style === 'astronaut' ? clothLight : style === 'futuristic' ? clothDark : clothMat;

  ['L', 'R'].forEach((side) => {
    const s = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(SH_X * s, SH_Y, 0);
    shoulder.rotation.z = s * 0.07;
    rig.add(shoulder);
    /* deltoid: rounded, sloped into the torso */
    ball(shoulder, female ? 0.044 : 0.050, female ? 0.047 : 0.053, female ? 0.049 : 0.054, (sleeves !== 'none') ? (sleeves === 'short' ? clothMat : sleeveMat) : skinMat, s * 0.004, -0.003, 0, 22);
    const armSkinR = female ? [0.045, 0.047, 0.042, 0.037, 0.033] : [0.050, 0.052, 0.047, 0.042, 0.037];
    const upperPts = [[0, 0.012, 0], [0, -0.07, 0.002], [0, -0.16, 0.003], [0, -0.24, 0.0], [0, -UPPER, 0]];
    const upperMat = sleeves === 'short' ? clothMat : (sleeves === 'long' || sleeves === 'bell') ? sleeveMat : skinMat;
    add(shoulder, limbGeo(upperPts, armSkinR, { seg: 22, radial: 18 }), upperMat);
    if (sleeves === 'short') {
      /* puffed short sleeve */
      add(shoulder, limbGeo([[0, 0.026, 0], [0, -0.032, 0.002], [0, -0.098, 0.002], [0, -0.116, 0.002]], [0.050, 0.061, 0.057, 0.050], { seg: 14, radial: 22 }), clothMat);
      ring(shoulder, 0.050, 0.050, -0.112, 0.006, accentMat);
    }

    const elbow = new THREE.Group(); elbow.position.set(0, -UPPER, 0); shoulder.add(elbow);
    ball(elbow, (sleeves === 'long' || sleeves === 'bell') ? (female ? 0.043 : 0.048) : (female ? 0.036 : 0.041), (sleeves === 'long' || sleeves === 'bell') ? (female ? 0.045 : 0.050) : (female ? 0.040 : 0.045), (sleeves === 'long' || sleeves === 'bell') ? (female ? 0.044 : 0.048) : (female ? 0.038 : 0.043), (sleeves === 'long' || sleeves === 'bell') ? sleeveMat : skinMat, 0, 0, -0.004, 18);
    const forePts = [[0, 0.022, 0], [0, -0.06, -0.002], [0, -0.14, 0.002], [0, -FORE, 0]];
    const foreSkinR = female ? [0.035, 0.036, 0.031, 0.025] : [0.040, 0.041, 0.036, 0.029];
    const foreMat = (sleeves === 'long') ? sleeveMat : ((sleeves === 'bell' && style === 'fantasy') ? sleeveMat : skinMat);
    if (style === 'fantasy') {
      /* flowing bell sleeve */
      add(elbow, limbGeo(forePts, [0.040, 0.046, 0.058, 0.078], { seg: 18, radial: 22, caps: false }), clothMat);
      ring(elbow, 0.078, 0.078, -FORE, 0.008, accentMat);
    } else {
      add(elbow, limbGeo(forePts, foreMat === sleeveMat ? (female ? [0.044, 0.045, 0.041, 0.036] : [0.049, 0.050, 0.046, 0.040]) : foreSkinR, { seg: 22, radial: 18 }), foreMat);
    }
    if (sleeves === 'long' && style !== 'astronaut') {
      ring(elbow, foreMat === sleeveMat ? 0.038 : 0.027, foreMat === sleeveMat ? 0.038 : 0.027, -FORE + 0.012, 0.008, accentMat);
    }
    if (style === 'explorer') {
      ring(elbow, 0.043, 0.043, -FORE + 0.065, 0.012, whiteMat);
    }

    const wrist = new THREE.Group(); wrist.position.set(0, -FORE, 0); elbow.add(wrist);
    ball(wrist, 0.025, 0.028, 0.024, sleeveMat === skinMat || sleeves === 'short' || sleeves === 'bell' || sleeves === 'none' ? skinMat : sleeveMat, 0, 0, 0, 16);

    /* hand: palm + 4 fingers + thumb */
    const hand = new THREE.Group(); hand.position.set(0, -0.028, 0.002); wrist.add(hand);
    const palmDepth = 0.46;
    add(hand, limbGeo([[0, 0.028, 0], [0, -0.015, 0.004], [0, -0.062, 0.006]], [0.026, 0.034, 0.031], { seg: 10, radial: 18, depth: palmDepth }), skinMat);
    /* knuckle pad */
    ball(hand, 0.032, 0.018, 0.016, skinMat, 0, -0.062, 0.007, 16);
    const fingers = [
      { x: 0.0235, len: 0.064, z: 0.006, curl: 0.28 },
      { x: 0.0085, len: 0.071, z: 0.008, curl: 0.24 },
      { x: -0.0075, len: 0.068, z: 0.008, curl: 0.26 },
      { x: -0.0225, len: 0.056, z: 0.006, curl: 0.32 }
    ];
    fingers.forEach((f, fi) => {
      const fx = f.x * s;
      const L = f.len;
      const pts = [
        [fx, -0.060, 0.007],
        [fx + 0.0005 * s, -0.060 - L * 0.38, 0.008 + L * f.curl * 0.22],
        [fx + 0.0008 * s, -0.060 - L * 0.72, 0.008 + L * f.curl * 0.62],
        [fx, -0.060 - L * 0.96, 0.008 + L * f.curl * 0.98]
      ];
      add(hand, limbGeo(pts, [0.0082, 0.0078, 0.0070, 0.0052], { seg: 12, radial: 10 }), skinMat);
    });
    /* thumb angles out from the palm */
    const tPts = [
      [s * 0.026, -0.020, 0.010], [s * 0.040, -0.040, 0.018], [s * 0.047, -0.062, 0.027], [s * 0.046, -0.080, 0.035]
    ];
    add(hand, limbGeo(tPts, [0.0105, 0.0098, 0.0086, 0.0062], { seg: 10, radial: 10 }), skinMat);
    if (style === 'astronaut') {
      /* chunky glove cuff */
      ball(wrist, 0.040, 0.034, 0.038, clothLight, 0, -0.012, 0, 16);
      ring(wrist, 0.041, 0.041, -0.008, 0.010, accentMat);
    }
    armRig[side] = { shoulder, elbow, wrist, hand };
  });

  /* ============================================================
     OUTFIT
     ============================================================ */
  function topMesh(fromY, toY, pad, material, opts = {}) {
    const defs = torsoDefs.filter(([y]) => y >= fromY - 0.001 && y <= toY + 0.001);
    const rings = defs.map(([y, rx, rz], i) => {
      const neckish = clamp((y - 1.365) / 0.08, 0, 1);
      const p = pad * (1 - 0.55 * neckish);
      const rr = { y, rx: silX(y, rx) + p, rz: rz * (male ? 1.05 : 1) + p * (opts.flatBack ? 0.5 : 0.8), fz: 1, bust: bustAt(y) + p * 0.4 };
      if (i === defs.length - 1 && opts.edgeFn) rr.edgeFn = opts.edgeFn;
      if (i === defs.length - 2 && opts.edgeFn) rr.edgeFn = (a) => opts.edgeFn(a) * 0.35;
      return rr;
    });
    /* interpolate extra rings for a softer top/bottom edge */
    const g = ringLoft(rings, 44, { capTop: opts.capTop !== false, capBottom: false });
    return add(torsoGroup, g, material);
  }
  const sweetheart = (a) => {
    const front = Math.cos(a) > 0 ? 1 : 0;
    const peak = Math.exp(-Math.pow((Math.abs(a) - 0.56) / 0.36, 2));
    const dip = Math.exp(-Math.pow(a / 0.26, 2));
    return front * (0.014 * peak - 0.013 * dip) * -1 + (front ? 0 : 0.004);
  };

  const WAIST_Y = 1.058;
  const skirtPivot = new THREE.Group(); skirtPivot.position.set(0, WAIST_Y, 0); rig.add(skirtPivot);
  const skirtGroup = new THREE.Group(); skirtGroup.position.y = -WAIST_Y; skirtPivot.add(skirtGroup);
  let skirtMesh = null;

  if (wearSkirtNow(style, female)) {
    /* skirt definitions */
    if (style === 'gown') {
      /* sweetheart bodice */
      topMesh(1.045, 1.318, 0.010, clothMat, { edgeFn: sweetheart });
      ring(torsoGroup, silX(1.06, 0.122) + 0.010, 0.092, 1.062, 0.014, accentMat);
      ball(torsoGroup, 0.017, 0.021, 0.008, accentMat, 0, 1.268, 0.109, 16);
      ring(torsoGroup, 0.022, 0.016, 1.270, 0.004, glowMat, 0, 0.111);
      /* layered A-line gown */
      skirtMesh = add(skirtGroup, skirtGeo(1.035, 0.120, 0.420, { pleats: 16, depth: 0.075, fz: 0.92, wave: 0.014 }), clothMat, 0, WAIST_Y, 0);
      add(skirtGroup, skirtGeo(1.020, 0.128, 0.440, { pleats: 22, depth: 0.095, fz: 0.93, wave: 0.018, swirl: 0.4 }), clothLight, 0, WAIST_Y, 0).material = clothLight;
      ring(skirtGroup, 0.418, 0.386, WAIST_Y - 1.030, 0.010, accentMat);
      /* back train */
      const train = add(skirtGroup, skirtGeo(0.52, 0.150, 0.36, { pleats: 10, depth: 0.05, fz: 0.6, wave: 0.01 }), clothLight, 0, WAIST_Y - 0.02, -0.075);
      train.rotation.x = 0.34;
      /* slim armlets on the upper arms */
      [-1, 1].forEach((s) => ring(armRig[s === 1 ? 'L' : 'R'].shoulder, 0.050, 0.050, -0.085, 0.006, accentMat));
    } else if (style === 'dress') {
      topMesh(1.050, 1.322, 0.010, clothMat, { edgeFn: sweetheart });
      ring(torsoGroup, silX(1.062, 0.122) + 0.010, 0.092, 1.064, 0.013, accentMat);
      /* thin shoulder straps */
      [-1, 1].forEach((s) => {
        const pts = [[s * 0.060, 1.330, 0.098], [s * 0.088, 1.395, 0.050], [s * 0.086, 1.398, -0.030], [s * 0.060, 1.330, -0.085]];
        add(torsoGroup, limbGeo(pts, [0.008, 0.007, 0.007, 0.008], { seg: 12, radial: 8 }), clothMat);
      });
      add(skirtGroup, skirtGeo(0.96, 0.120, 0.365, { pleats: 18, depth: 0.08, fz: 0.92, wave: 0.016 }), clothMat, 0, WAIST_Y, 0);
      add(skirtGroup, skirtGeo(0.94, 0.130, 0.385, { pleats: 24, depth: 0.095, fz: 0.93, wave: 0.018, swirl: 0.35 }), clothLight, 0, WAIST_Y, 0);
      ring(skirtGroup, 0.363, 0.334, WAIST_Y - 0.955, 0.009, accentMat);
      /* back bow */
      [-1, 1].forEach((s) => {
        const loop = ball(skirtGroup, 0.062, 0.036, 0.020, clothLight, s * 0.050, WAIST_Y + 0.012, -0.098, 16);
        loop.rotation.z = s * 0.35;
        const tail = add(skirtGroup, limbGeo([[s * 0.040, WAIST_Y + 0.004, -0.100], [s * 0.060, WAIST_Y - 0.08, -0.108], [s * 0.052, WAIST_Y - 0.17, -0.110]], [0.020, 0.026, 0.013], { radial: 10, seg: 10, depth: 0.4 }), clothLight);
      });
      ball(skirtGroup, 0.024, 0.024, 0.020, accentMat, 0, WAIST_Y + 0.012, -0.100, 12);
    } else if (style === 'elegant') {
      topMesh(1.000, 1.368, 0.010, clothMat, { edgeFn: (a) => 0.004 + 0.012 * Math.max(0, Math.cos(a)) });
      ring(torsoGroup, 0.055, 0.052, 1.402, 0.012, accentMat);
      ring(torsoGroup, silX(1.065, 0.123) + 0.010, 0.093, 1.066, 0.015, accentMat);
      ball(torsoGroup, 0.020, 0.025, 0.010, accentMat, 0, 1.338, 0.092, 14);
      /* column gown with a side slit overlay */
      add(skirtGroup, skirtGeo(1.025, 0.120, 0.255, { pleats: 9, depth: 0.045, fz: 0.88, wave: 0.007 }), clothMat, 0, WAIST_Y, 0);
      add(skirtGroup, skirtGeo(1.000, 0.128, 0.285, { pleats: 13, depth: 0.060, fz: 0.90, wave: 0.010, swirl: 0.3 }), clothLight, 0, WAIST_Y, 0);
      ring(skirtGroup, 0.252, 0.222, WAIST_Y - 1.018, 0.008, accentMat);
      const train = add(skirtGroup, skirtGeo(0.36, 0.130, 0.29, { pleats: 8, depth: 0.04, fz: 0.55 }), clothLight, 0, WAIST_Y - 0.01, -0.06);
      train.rotation.x = 0.30;
    } else if (style === 'fantasy') {
      topMesh(1.045, 1.322, 0.010, clothMat, { edgeFn: (a) => 0.006 + 0.011 * Math.max(0, Math.cos(a)) * Math.cos(a * 3) });
      ring(torsoGroup, silX(1.06, 0.122) + 0.010, 0.092, 1.062, 0.016, accentMat);
      ball(torsoGroup, 0.019, 0.026, 0.010, glowMat, 0, 1.276, 0.108, 14);
      add(skirtGroup, skirtGeo(1.000, 0.120, 0.395, { pleats: 13, depth: 0.10, fz: 0.92, wave: 0.022, swirl: 0.5 }), clothMat, 0, WAIST_Y, 0);
      add(skirtGroup, skirtGeo(0.975, 0.130, 0.420, { pleats: 20, depth: 0.115, fz: 0.93, wave: 0.026, swirl: 0.7 }), clothLight, 0, WAIST_Y, 0);
      ring(skirtGroup, 0.393, 0.362, WAIST_Y - 0.992, 0.009, accentMat);
      /* cape from the shoulders */
      capeOn(rig, clothDark, clothMat, accentMat, 1.40, 0.72, 0.05);
      ring(torsoGroup, 0.064, 0.058, 1.407, 0.014, accentMat);
    } else { /* casual skirt */
      topMesh(1.000, 1.402, 0.009, clothMat, { edgeFn: (a) => 0.004 + 0.006 * Math.cos(a) });
      ring(torsoGroup, 0.050, 0.047, 1.430, 0.007, clothLight);
      ring(torsoGroup, silX(1.055, 0.122) + 0.008, 0.090, 1.058, 0.012, clothDark);
      /* ribbon bow at the collar */
      [-1, 1].forEach((s) => {
        const loop = ball(torsoGroup, 0.030, 0.019, 0.012, accentMat, s * 0.027, 1.352, 0.080, 12);
        loop.rotation.z = s * 0.38;
      });
      ball(torsoGroup, 0.014, 0.014, 0.011, clothDark, 0, 1.352, 0.083, 12);
      add(skirtGroup, skirtGeo(0.375, 0.119, 0.285, { pleats: 18, depth: 0.085, fz: 0.94, wave: 0.010, swirl: 0.2 }), clothDark, 0, WAIST_Y, 0);
      add(skirtGroup, skirtGeo(0.360, 0.126, 0.300, { pleats: 26, depth: 0.095, fz: 0.95, wave: 0.012, swirl: 0.4 }), clothDark, 0, WAIST_Y, 0);
    }
  } else {
    /* pants outfits and male formal wear */
    const hipShell = ringLoft(torsoRings.filter((r) => r.y >= 0.84 && r.y <= 1.075).map((r) => ({ ...r, rx: r.rx + 0.010, rz: r.rz + 0.009 })), 40);
    add(torsoGroup, hipShell, pantsMat);
    ring(torsoGroup, silX(1.058, 0.121) + 0.012, 0.090, 1.060, 0.016, accentMat);

    if (style === 'futuristic') {
      topMesh(1.040, 1.400, 0.010, clothDark, { edgeFn: (a) => 0.006 + 0.008 * Math.cos(a) });
      ring(torsoGroup, 0.052, 0.049, 1.425, 0.009, accentMat);
      ring(torsoGroup, silX(1.18, 0.137) + 0.012, 0.095, 1.180, 0.008, glowMat);
      /* glowing chest core */
      ring(torsoGroup, 0.032, 0.026, 1.288, 0.006, glowMat, 0, 0.105);
      ball(torsoGroup, 0.016, 0.016, 0.010, glowMat, 0, 1.288, 0.106, 14);
      /* vertical light lines */
      add(torsoGroup, limbGeo([[-0.055, 1.10, 0.089], [-0.068, 1.20, 0.099], [-0.060, 1.31, 0.094]], [0.005, 0.005, 0.004], { radial: 6, seg: 10 }), glowMat);
      add(torsoGroup, limbGeo([[0.055, 1.10, 0.089], [0.068, 1.20, 0.099], [0.060, 1.31, 0.094]], [0.005, 0.005, 0.004], { radial: 6, seg: 10 }), glowMat);
    } else if (style === 'astronaut') {
      topMesh(1.035, 1.420, 0.022, clothLight, { edgeFn: (a) => 0.004 });
      ring(torsoGroup, 0.070, 0.064, 1.436, 0.016, accentMat);
      ring(torsoGroup, silX(1.062, 0.124) + 0.024, 0.102, 1.062, 0.018, accentMat);
      /* chest control unit (rounded) */
      const panel = ball(torsoGroup, 0.070, 0.050, 0.030, clothMat, 0, 1.250, 0.112, 20);
      ring(torsoGroup, 0.048, 0.014, 1.254, 0.006, accentMat, 0, 0.138);
      ball(torsoGroup, 0.012, 0.012, 0.008, glowMat, -0.030, 1.272, 0.140, 10);
      ball(torsoGroup, 0.009, 0.009, 0.007, glowMat, 0.000, 1.272, 0.140, 10);
      ball(torsoGroup, 0.009, 0.009, 0.007, accentMat, 0.028, 1.272, 0.140, 10);
      /* backpack life support */
      const pack = ball(torsoGroup, 0.120, 0.160, 0.078, clothMat, 0, 1.235, -0.155, 24);
      ball(torsoGroup, 0.086, 0.090, 0.045, clothLight, 0, 1.190, -0.205, 18);
      ring(torsoGroup, 0.050, 0.050, 1.20, 0.008, accentMat, 0, -0.245);
      const tank = add(torsoGroup, new THREE.TorusGeometry(0.036, 0.012, 8, 20), accentMat, 0, 1.30, -0.214); tank.rotation.y = Math.PI / 2;
    } else if (style === 'explorer') {
      topMesh(1.040, 1.402, 0.010, clothMat, { edgeFn: (a) => 0.006 + 0.010 * Math.cos(a) });
      /* fitted vest / corset in the dark colour */
      topMesh(1.045, 1.300, 0.018, clothFar, { edgeFn: (a) => 0.010 * Math.cos(a) + 0.006, capTop: false });
      ring(torsoGroup, silX(1.065, 0.124) + 0.016, 0.095, 1.066, 0.014, accentMat);
      /* neck scarf */
      ring(torsoGroup, 0.064, 0.056, 1.406, 0.018, clothLight, 0, 0.002);
      add(torsoGroup, limbGeo([[0.030, 1.402, 0.055], [0.052, 1.34, 0.090], [0.062, 1.25, 0.100]], [0.020, 0.030, 0.022], { radial: 10, seg: 12, depth: 0.35 }), clothLight);
      /* belt pouch */
      ball(torsoGroup, 0.042, 0.048, 0.030, clothFar, 0.128 * hipMul, 1.010, 0.040, 16);
      ring(torsoGroup, 0.030, 0.026, 1.030, 0.007, accentMat, 0.130 * hipMul, 0.052);
      /* pocket flaps on the chest */
      [-1, 1].forEach((s) => {
        const pk = ball(torsoGroup, 0.034, 0.032, 0.014, clothMat, s * 0.062, 1.245, 0.102, 14);
        ball(torsoGroup, 0.030, 0.010, 0.014, clothLight, s * 0.062, 1.266, 0.108, 12);
        ball(torsoGroup, 0.008, 0.008, 0.006, accentMat, s * 0.062, 1.265, 0.121, 10);
      });
    } else if (style === 'fantasy' && male) {
      topMesh(1.030, 1.400, 0.012, clothMat, { edgeFn: (a) => 0.006 + 0.012 * Math.cos(a) });
      ring(torsoGroup, silX(1.065, 0.124) + 0.012, 0.095, 1.066, 0.016, accentMat);
      capeOn(rig, clothDark, clothMat, accentMat, 1.42, 0.74, 0.06);
      ring(torsoGroup, 0.064, 0.058, 1.410, 0.014, accentMat);
    } else {
      /* shirt / tunic (casual male, formal male, astronaut fallbacks) */
      topMesh(1.035, 1.402, 0.010, clothMat, { edgeFn: (a) => 0.006 + 0.010 * Math.cos(a) });
      ring(torsoGroup, 0.058, 0.052, 1.422, 0.009, clothMat);
      if (style === 'casual' || style === 'gown' || style === 'dress' || style === 'elegant') {
        /* open collar and buttons */
        [-1, 1].forEach((s) => {
          add(torsoGroup, limbGeo([[s * 0.012, 1.402, 0.060], [s * 0.040, 1.365, 0.078], [s * 0.044, 1.330, 0.086]], [0.016, 0.020, 0.012], { radial: 8, seg: 10, depth: 0.3 }), clothLight);
        });
        for (let k = 0; k < 4; k++) ball(torsoGroup, 0.007, 0.007, 0.005, accentMat, 0, 1.30 - k * 0.060, surfaceZAt(1.30 - k * 0.060) + 0.014, 10);
      }
      if (style === 'casual') {
        ring(torsoGroup, silX(1.06, 0.120) + 0.012, 0.090, 1.06, 0.014, clothFar);
      }
      if (style === 'gown' || style === 'dress' || style === 'elegant') {
        /* long coat tails */
        const tailL = add(rig, skirtGeo(0.62, 0.130, 0.20, { pleats: 5, depth: 0.03, fz: 0.45, wave: 0.005 }), clothMat, 0, WAIST_Y, -0.085);
        tailL.rotation.x = 0.12;
        ring(torsoGroup, 0.022, 0.018, 1.30, 0.005, accentMat, 0, surfaceZAt(1.30) + 0.012);
      }
    }
  }

  function wearSkirtNow(st, fem) {
    return fem && ['gown', 'dress', 'elegant', 'fantasy', 'casual'].includes(st);
  }
  function surfaceZAt(y) {
    const ringR = torsoRings.reduce((best, r) => Math.abs(r.y - y) < Math.abs(best.y - y) ? r : best, torsoRings[0]);
    return ringR.rz + 0.012;
  }
  function capeOn(parent, matOuter, matInner, trimMat, y0, len, zOff) {
    const grp = new THREE.Group(); grp.position.set(0, y0, zOff - 0.075); parent.add(grp);
    const cols = 20, rows = 12, halves = 7;
    /* build as two curved panels that meet at the back with a soft U shape */
    const pos = [], idx = [];
    for (let i = 0; i <= rows; i++) {
      const s = i / rows;
      for (let j = 0; j <= cols; j++) {
        const u = j / cols * 2 - 1;
        const ang = u * 1.18;
        const widthR = lerp(0.145, 0.50, Math.pow(s, 0.8));
        const ripple = Math.sin(u * 7 + s * 2.2) * 0.018 * s;
        const x = Math.sin(ang) * widthR + ripple * Math.sign(u);
        const z = -Math.cos(ang) * (0.070 + 0.10 * s) - Math.pow(Math.abs(u), 1.5) * 0.03 * s + ripple;
        const y = -len * s - 0.02 * Math.cos(ang) * s;
        pos.push(x, y, z);
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const mat = matOuter.clone(); mat.side = THREE.DoubleSide; mat.name = 'cape';
    const mesh = add(grp, g, mat);
    mesh.position.y = 0.0;
    /* clasp chain across the collar */
    ring(grp, 0.150, 0.075, 0.005, 0.010, trimMat, 0, 0);
    return grp;
  }

  /* ============================================================
     HEAD, FACE, HAIR, ACCESSORIES
     ============================================================ */
  const HEAD_PIVOT_Y = 1.455;
  const HEAD_SCALE = female ? 1.13 : 1.09;
  const headPivot = new THREE.Group(); headPivot.position.set(0, HEAD_PIVOT_Y, 0); rig.add(headPivot);
  const head = new THREE.Group(); headPivot.add(head);
  headPivot.scale.setScalar(HEAD_SCALE);
  const faceScale = faceShape === 'round' ? [1.045, 0.985, 1.0] : faceShape === 'heart' ? [1.015, 1.0, 0.985] : faceShape === 'angular' ? [0.97, 1.03, 0.985] : [1, 1.02, 1];
  const dims = {
    rx: 0.108 * faceScale[0], ry: 0.132 * faceScale[1], rz: 0.117 * faceScale[2], cy: 0.115
  };
  const HX = dims.rx + 0.014, HY = dims.ry + 0.014, HZ = dims.rz + 0.017;
  const HCY = dims.cy + 0.004;

  add(head, makeHeadGeo(dims, female, faceShape), skinMat, 0, 0, 0);
  /* subtle ears */
  [-1, 1].forEach((s) => {
    const ear = ball(head, 0.016, 0.031, 0.022, skinMat, s * dims.rx * 0.975, dims.cy - 0.014, -0.006, 18);
    ear.rotation.y = s * 0.22; ear.rotation.z = -s * 0.08;
    const inner = ball(head, 0.008, 0.019, 0.011, skinWarm, s * dims.rx * 0.990, dims.cy - 0.014, 0.001, 12);
    inner.rotation.y = s * 0.22;
  });
  /* face decal */
  const faceMatN = faceMaterial(cfg, false);
  const faceMesh = new THREE.Mesh(makeFaceDecalGeo(dims, female), faceMatN);
  faceMesh.position.set(0, 0, 0);
  faceMesh.castShadow = false; faceMesh.receiveShadow = false; faceMesh.renderOrder = 2;
  faceMesh.name = 'faceDecal';
  head.add(faceMesh);

  /* ---------- hair ---------- */
  const hairGroup = new THREE.Group(); hairGroup.name = 'hair'; head.add(hairGroup);
  const hcenter = [0, dims.cy, -0.01];
  const hairStyle = cfg.hairStyle || 'long';
  const bounceGroups = [];

  function strand(parent, pts, W, TH, mat = hairMat, opts = {}) {
    const m = add(parent, strandGeo(pts, W, TH, { center: opts.center || hcenter, seg: opts.seg || 14 }), mat);
    return m;
  }

  function addCap(opts = {}) {
    const g = hairCapGeo(dims, opts);
    const m = add(hairGroup, g, hairMat);
    return m;
  }

  function addBangs(o = {}) {
    const n = o.n || 9, W = o.W || 0.0255, TH = o.TH || 0.0100;
    const sweep = o.sweep || 0, part = o.part || 0, base = o.base || 0.164;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;             // -0.5 .. 0.5
      const k = i / (n - 1);                      // 0 .. 1
      const rootX = u * 0.118 + part;
      const tipX = u * 0.190 + part * 0.4 + sweep * (0.35 + 0.65 * k);
      const wob = jitter(i, 2.3) * 0.006;
      const tipY = base + (i % 3 === 0 ? 0.008 : i % 3 === 1 ? -0.003 : 0.003) + 0.022 * Math.pow(Math.abs(u) * 2, 2.0) + wob * 0.6;
      const zo = (i % 2 ? 0.006 : 0.0) + (o.z || 0);
      const pts = [
        [rootX * 0.50 + part * 0.5, dims.cy + HY * 0.90, HZ * 0.34],
        [rootX * 0.86 + part * 0.25, dims.cy + HY * 0.76, HZ * 0.72],
        [tipX * 0.90 + sweep * 0.12, dims.cy + (tipY - dims.cy) * 0.58 + 0.014, HZ * 1.03 + zo],
        [tipX * 0.97, tipY + 0.018, HZ * 1.01 + zo],
        [tipX, tipY, HZ * 0.965 + zo]
      ];
      strand(hairGroup, pts, W, TH, i % 3 === 1 ? hairMat : (i % 5 === 2 ? hairHi : hairMat));
    }
    /* a few tiny crown strands to break the hairline */
    for (let i = 0; i < 2; i++) {
      const u = (i + 0.5) / 2 - 0.5;
      const pts = [
        [u * 0.10 + part, dims.cy + HY * 0.985, HZ * 0.12],
        [u * 0.13 + part + 0.01, dims.cy + HY * 0.90, HZ * 0.56],
        [u * 0.15 + part + 0.02 + sweep * 0.4, dims.cy + HY * 0.76, HZ * 0.90]
      ];
      strand(hairGroup, pts, 0.019, 0.007, i % 2 ? hairHi : hairMat);
    }
  }

  function addSideLock(side, o = {}) {
    const s = side;
    const len = o.len ?? 0.16, W = o.W ?? 0.026, TH = o.TH ?? 0.012;
    const curl = o.curl || 0;
    const pts = [
      [s * HX * 0.78, HCY + HY * 0.55, HZ * 0.32],
      [s * HX * 0.99, HCY + HY * 0.23, HZ * 0.60],
      [s * HX * 1.02, HCY - HY * 0.18, HZ * 0.58],
      [s * (HX * 0.94 + curl * 0.02), HCY - HY * 0.52, HZ * 0.52]
    ];
    if (len > 0.13) pts.push([s * (HX * 0.89 + curl * 0.03), HCY - HY * 0.52 - (len - 0.13), HZ * 0.45 + curl * 0.02]);
    strand(hairGroup, pts, W, TH, o.mat || hairMat);
    /* thinner inner wisp in front of the ear */
    strand(hairGroup, [
      [s * HX * 0.70, HCY + HY * 0.42, HZ * 0.56],
      [s * HX * 0.88, HCY + HY * 0.08, HZ * 0.76],
      [s * HX * 0.84, HCY - HY * 0.28, HZ * 0.70]
    ], W * 0.55, TH * 0.6, hairHi);
  }

  function addBack(o = {}) {
    const n = o.n || 9, arc = o.arc ?? 0.96, phi = o.phi ?? 0.95, L = o.L ?? 0.62;
    const W = o.W ?? 0.050, TH = o.TH ?? 0.022, wave = o.wave ?? 0.008, curlIn = o.curlIn || 0;
    const phase = o.phase || 0;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const a = Math.PI + t * arc * (1 - 0.03 * (i % 2));
      const j = jitter(i, phase + 1.7);
      const pts = [[Math.sin(a) * HX * Math.sin(phi) * 0.84, HCY + HY * Math.cos(phi) * 0.98, Math.cos(a) * HZ * Math.sin(phi) * 0.84]];
      const levels = o.levels || [0.24, 0.50, 0.74, 0.92, 1.0];
      for (let li = 0; li < levels.length; li++) {
        const s = clamp(levels[li] + j * 0.035 * (li > 0 && li < levels.length - 1 ? 1 : 0), 0, 1.03);
        const flare = 1 + 0.10 * Math.sin(Math.PI * Math.min(1, s * 1.35)) + 0.045 * s;
        const shrink = 1 - (curlIn ? 0.22 * Math.pow(s, 2.4) : 0.10 * Math.pow(s, 2.2));
        const wx = Math.sin(s * Math.PI * 2.0 + t * 4.2 + phase + j * 1.5) * wave * s;
        const wz = Math.cos(s * Math.PI * 1.7 + t * 3.1 + phase) * wave * 0.7 * s;
        pts.push([
          Math.sin(a) * HX * flare * shrink + wx - t * 0.012 * Math.pow(s, 2),
          HCY + HY * Math.cos(phi) - s * L,
          Math.cos(a) * HZ * flare * 0.98 + 0.022 * s + wz
        ]);
      }
      strand(hairGroup, pts, W * (o.wMul || 1), TH, i % 3 === 1 ? hairMat : (i % 4 === 0 ? hairHi : hairMat), { seg: 16 });
    }
  }

  function addTailBundle(root, ptsBase, count, spreadX, spreadZ, W, TH, mat1 = hairMat, mat2 = hairHi, opts = {}) {
    const grp = new THREE.Group(); hairGroup.add(grp);
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const pts = ptsBase.map((p, k) => {
        const f = k / (ptsBase.length - 1);
        return [p[0] + u * spreadX * (0.25 + 0.75 * Math.sin(f * Math.PI * 0.85 + 0.25)), p[1] + jitter(i, k) * 0.006, p[2] + u * spreadZ * (0.3 + 0.7 * Math.sin(f * Math.PI * 0.8)) + jitter(i, k + 4) * 0.006];
      });
      strand(grp, pts, W, TH, i % 2 ? mat1 : mat2, { center: opts.center || root, seg: 16 });
    }
    bounceGroups.push(grp);
    return grp;
  }

  if (hairStyle === 'buzz') {
    addCap({ pad: 0.004, padY: 0.004, padZ: 0.005 });
  } else if (hairStyle === 'short') {
    addCap();
    addBangs({ n: 9 });
    addSideLock(1, { len: 0.095, W: 0.025 }); addSideLock(-1, { len: 0.095, W: 0.025 });
    const g = new THREE.Group(); hairGroup.add(g); hairGroup.userData.back = g;
    addBack({ n: 9, L: 0.16, W: 0.040, TH: 0.020, phi: 0.92, curlIn: 0.5 });
  } else if (hairStyle === 'bob') {
    addCap({ boundary: (a) => 1.03 + 1.06 * Math.pow(Math.abs(Math.sin(a / 2)), 0.85) + 0.50 * Math.pow(Math.abs(Math.sin(a / 2)), 4) });
    addBangs({ n: 10, base: 0.162 });
    addSideLock(1, { len: 0.20, W: 0.031, curl: -1 }); addSideLock(-1, { len: 0.20, W: 0.031, curl: -1 });
    addBack({ n: 11, L: 0.235, W: 0.052, TH: 0.024, phi: 0.98, arc: 1.02, curlIn: 0.9, wave: 0.004 });
  } else if (hairStyle === 'long' || hairStyle === 'sakura' || hairStyle === 'hime' || hairStyle === 'butterfly' || hairStyle === 'wolfcut' || hairStyle === 'sidetail') {
    addCap();
    addBangs({ n: 10, base: 0.164 });
    addSideLock(1, { len: 0.255, W: 0.028 }); addSideLock(-1, { len: 0.255, W: 0.028 });
    const longL = hairStyle === 'butterfly' || hairStyle === 'wolfcut' ? 0.52 : 0.67;
    addBack({ n: 9, L: longL, W: 0.052, TH: 0.023, phi: 0.94, wave: 0.010, phase: 1 });
    addBack({ n: 8, L: longL * 0.68, W: 0.043, TH: 0.020, phi: 0.78, arc: 1.04, wave: 0.012, phase: 2.4, levels: [0.28, 0.56, 0.80, 1.0] });
    /* two long locks that fall in front of the shoulders */
    [-1, 1].forEach((s) => {
      strand(hairGroup, [
        [s * HX * 0.88, HCY + HY * 0.18, HZ * 0.34],
        [s * HX * 1.14, HCY - HY * 0.30, HZ * 0.46],
        [s * HX * 1.26, HCY - HY * 0.95, HZ * 0.54],
        [s * HX * 1.16, HCY - HY * 1.75, HZ * 0.52]
      ], 0.028, 0.016, s > 0 ? hairMat : hairHi, { seg: 18 });
    });
  } else if (hairStyle === 'wavy') {
    addCap({ pad: 0.016 });
    addBangs({ n: 10, base: 0.163, sweep: 0.008 });
    addSideLock(1, { len: 0.24, W: 0.029, curl: 0.8 }); addSideLock(-1, { len: 0.24, W: 0.029, curl: -0.8 });
    addBack({ n: 10, L: 0.57, W: 0.050, TH: 0.024, phi: 0.95, wave: 0.030, phase: 0.7, levels: [0.20, 0.40, 0.60, 0.80, 1.0] });
    addBack({ n: 7, L: 0.40, W: 0.042, TH: 0.021, phi: 0.80, arc: 1.04, wave: 0.026, phase: 2.1, levels: [0.25, 0.5, 0.75, 1.0] });
  } else if (hairStyle === 'ponytail') {
    addCap();
    addBangs({ n: 9, base: 0.164 });
    addSideLock(1, { len: 0.135 }); addSideLock(-1, { len: 0.135 });
    addBack({ n: 9, L: 0.135, W: 0.040, TH: 0.020, phi: 0.94, curlIn: 0.4 });
    const root = [0, HCY + HY * 0.74, -HZ * 0.68];
    const base = [root, [0, HCY + HY * 1.02, -HZ * 1.42], [0, HCY + HY * 0.86, -HZ * 1.86], [0, dims.cy + 0.10, -HZ * 1.76], [0, dims.cy - 0.13, -HZ * 1.58], [0, dims.cy - 0.37, -HZ * 1.36]];
    addTailBundle(root, base, 5, 0.030, 0.022, 0.036, 0.020, hairMat, hairHi, { center: [0, root[1], root[2] - 0.04] });
    /* hair tie */
    const tie = add(hairGroup, new THREE.TorusGeometry(0.040, 0.012, 8, 22), accentMat, root[0], root[1], root[2] - 0.010);
    tie.rotation.x = Math.PI / 2 - 0.55;
  } else if (hairStyle === 'bun') {
    addCap();
    addBangs({ n: 9, base: 0.164 });
    addSideLock(1, { len: 0.125 }); addSideLock(-1, { len: 0.125 });
    addBack({ n: 9, L: 0.115, W: 0.040, TH: 0.02, phi: 0.94, curlIn: 0.5 });
    const bx = 0, by = HCY + HY * 0.80, bz = -HZ * 0.58;
    const bun = ball(hairGroup, 0.064, 0.060, 0.058, hairMat, bx, by, bz, 22);
    ball(hairGroup, 0.030, 0.030, 0.028, hairHi, bx + 0.022, by + 0.018, bz + 0.030, 14);
    /* swirl strands across the bun */
    [[0.7, 0.7], [-0.7, 0.8], [0.1, 0.2]].forEach(([sx, sy], k) => {
      const pts = [];
      for (let q = 0; q <= 6; q++) {
        const a = (q / 6) * Math.PI * 1.25 + k * 2.0;
        pts.push([bx + Math.cos(a) * 0.058 * (k === 2 ? 0.95 : 1), by + Math.sin(a) * 0.052, bz + 0.052 + Math.sin(a * 0.5 + k) * 0.012 * sx]);
      }
      strand(hairGroup, pts, 0.016, 0.010, k === 1 ? hairHi : hairMat, { center: [bx, by, bz] });
    });
    const tie = add(hairGroup, new THREE.TorusGeometry(0.060, 0.009, 8, 26), accentMat, bx, by - 0.036, bz + 0.020); tie.rotation.x = Math.PI / 2 + 0.5;
  } else if (hairStyle === 'twin') {
    addCap();
    addBangs({ n: 9, base: 0.165 });
    addSideLock(1, { len: 0.115 }); addSideLock(-1, { len: 0.115 });
    addBack({ n: 9, L: 0.105, W: 0.040, TH: 0.020, phi: 0.94, curlIn: 0.5 });
    [-1, 1].forEach((s) => {
      const root = [s * HX * 0.80, HCY + HY * 0.52, -HZ * 0.26];
      const base = [root, [s * HX * 1.34, HCY + HY * 0.64, -HZ * 0.42], [s * HX * 1.46, HCY + HY * 0.10, -HZ * 0.46], [s * HX * 1.42, dims.cy - 0.15, -HZ * 0.34], [s * HX * 1.32, dims.cy - 0.34, -HZ * 0.16]];
      addTailBundle(root, base, 4, 0.030, 0.026, 0.032, 0.019, hairMat, hairHi, { center: [root[0], root[1], root[2] - 0.015] });
      const tie = add(hairGroup, new THREE.TorusGeometry(0.032, 0.010, 8, 20), accentMat, root[0] + s * 0.010, root[1], root[2] - 0.004);
      tie.rotation.x = Math.PI / 2; tie.rotation.z = s * 0.35;
      ball(hairGroup, 0.034, 0.031, 0.031, hairMat, root[0] - s * 0.016, root[1] + 0.018, root[2] + 0.006, 16);
    });
  } else if (hairStyle === 'curly') {
    addCap({ pad: 0.019, padY: 0.018, padZ: 0.020 });
    addBangs({ n: 9, base: 0.167, sweep: 0.006 });
    /* side curls */
    [-1, 1].forEach((s) => {
      const pts = [
        [s * HX * 0.82, HCY + HY * 0.52, HZ * 0.30],
        [s * HX * 1.06, HCY + HY * 0.20, HZ * 0.52],
        [s * HX * 1.10, HCY - HY * 0.10, HZ * 0.46],
        [s * HX * 1.02, HCY - HY * 0.38, HZ * 0.50],
        [s * HX * 1.08, HCY - HY * 0.66, HZ * 0.42]
      ];
      strand(hairGroup, pts, 0.030, 0.022, hairMat);
    });
    /* ringlets around the head */
    const rings = 13;
    for (let i = 0; i < rings; i++) {
      const a = (i / (rings - 1)) * 2.3 - 1.15 + Math.PI; // back half + sides
      const L = 0.30 + 0.08 * Math.abs(Math.sin(a * 1.5 + i));
      const pts = [];
      const phi0 = 0.86 + 0.06 * (i % 3);
      for (let k = 0; k <= 7; k++) {
        const s = k / 7;
        const rad = HX * (1.03 + 0.07 * Math.sin(s * Math.PI)) + 0.014 * Math.sin(s * Math.PI * 5 + i * 1.7);
        const swirl = 0.10 * Math.sin(s * Math.PI * 4.5 + i * 2.1);
        pts.push([
          Math.sin(a + swirl) * rad,
          HCY + HY * Math.cos(phi0) - s * L + 0.015 * Math.cos(s * Math.PI * 5 + i),
          Math.cos(a + swirl) * rad * 0.98 + 0.025 * s
        ]);
      }
      strand(hairGroup, pts, 0.030, 0.024, i % 3 === 0 ? hairHi : hairMat, { seg: 18 });
    }
    /* top curls for volume */
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      ball(hairGroup, 0.040, 0.036, 0.040, i % 2 ? hairHi : hairMat, Math.sin(a) * HX * 0.62, HCY + HY * (0.72 + 0.10 * Math.cos(a * 2)), Math.cos(a) * HZ * 0.62 - 0.006, 14);
    }
  } else if (hairStyle === 'braid') {
    addCap();
    addBangs({ n: 9, base: 0.165 });
    addSideLock(1, { len: 0.11, curl: -0.6 }); addSideLock(-1, { len: 0.11 });
    addBack({ n: 9, L: 0.115, W: 0.040, TH: 0.020, phi: 0.94, curlIn: 0.5 });
    /* side braid resting over the shoulder */
    const path = [];
    for (let k = 0; k <= 10; k++) {
      const s = k / 10;
      path.push([HX * 0.92 + 0.035 * s, HCY - HY * 0.18 - s * 0.50, -HZ * 0.22 + s * 0.155 + 0.020 * Math.sin(s * 3.0)]);
    }
    const braid = new THREE.Group(); hairGroup.add(braid);
    ball(braid, 0.040, 0.038, 0.040, hairMat, path[0][0], path[0][1] + 0.006, path[0][2], 16);
    for (let k = 0; k < 3; k++) {
      const pts = path.map((p, idx) => {
        const s = idx / (path.length - 1);
        const ang = s * Math.PI * 2 * 2.6 + k * TAU / 3;
        return [p[0] + Math.cos(ang) * 0.022, p[1], p[2] + Math.sin(ang) * 0.020];
      });
      strand(braid, pts, 0.019, 0.017, k === 1 ? hairHi : hairMat, { center: [HX * 0.92, HCY - HY * 0.18 - 0.25, -HZ * 0.22 + 0.08], seg: 24 });
    }
    const tie = add(braid, new THREE.TorusGeometry(0.025, 0.009, 8, 20), accentMat, path[10][0], path[10][1] - 0.004, path[10][2]); tie.rotation.x = Math.PI / 2 - 0.25;
    /* tail tuft */
    strand(braid, [[path[10][0], path[10][1] - 0.010, path[10][2]], [path[10][0] + 0.010, path[10][1] - 0.070, path[10][2] + 0.010], [path[10][0] + 0.004, path[10][1] - 0.125, path[10][2] + 0.004]], 0.028, 0.020, hairHi, { seg: 10 });
  } else if (hairStyle === 'spacebuns') {
    addCap();
    addBangs({ n: 9, base: 0.164 });
    addSideLock(1, { len: 0.115 }); addSideLock(-1, { len: 0.115 });
    addBack({ n: 9, L: 0.11, W: 0.040, TH: 0.020, phi: 0.94, curlIn: 0.5 });
    [-1, 1].forEach((s) => {
      const bx = s * HX * 0.72, by = HCY + HY * 0.86, bz = -HZ * 0.14;
      ball(hairGroup, 0.053, 0.050, 0.051, hairMat, bx, by, bz, 20);
      ball(hairGroup, 0.026, 0.026, 0.026, hairHi, bx + s * 0.016, by + 0.014, bz + 0.026, 12);
      const tie = add(hairGroup, new THREE.TorusGeometry(0.040, 0.008, 8, 20), accentMat, bx, by - 0.040, bz + 0.012); tie.rotation.x = Math.PI / 2 - 0.3; tie.rotation.z = s * 0.3;
    });
  } else if (hairStyle === 'sweep') {
    addCap();
    addBangs({ n: 10, base: 0.162, sweep: 0.070, part: 0.018 });
    /* long side-swept fringe piece over the right temple */
    strand(hairGroup, [[0.035, dims.cy + HY * 0.92, HZ * 0.36], [0.086, dims.cy + HY * 0.68, HZ * 0.86], [0.104, dims.cy + HY * 0.10, HZ * 0.84], [0.094, dims.cy - HY * 0.38, HZ * 0.70]], 0.036, 0.014, hairMat);
    addSideLock(1, { len: 0.15 }); addSideLock(-1, { len: 0.20 });
    addBack({ n: 9, L: 0.52, W: 0.050, TH: 0.022, phi: 0.94, wave: 0.010, phase: 0.9 });
    addBack({ n: 7, L: 0.36, W: 0.042, TH: 0.020, phi: 0.78, arc: 1.04, wave: 0.012, phase: 2.2 });
  } else {
    addCap(); addBangs({ n: 9 });
    addSideLock(1, { len: 0.17 }); addSideLock(-1, { len: 0.17 });
    addBack({ n: 9, L: 0.5, W: 0.048, TH: 0.022 });
  }

  /* ---------- accessories ---------- */
  const acc = cfg.accessory;
  if (acc === 'glasses') {
    const gg = new THREE.Group(); head.add(gg);
    const gz = (x) => headZ(clamp(x / dims.rx, -.9, .9), (FACE_EYE_Y - dims.cy) / dims.ry, dims, female) + 0.014;
    const gy = FACE_EYE_Y + dims.cy - 0.013;
    [-1, 1].forEach((s) => {
      const fr = add(gg, new THREE.TorusGeometry(1, 0.12, 8, 30), accentMat, s * FACE_EYE_X, gy, gz(s * FACE_EYE_X));
      fr.scale.set(0.031, 0.025, 0.031);
      const lens = add(gg, new THREE.CircleGeometry(0.028, 24), new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.16, depthWrite: false }), s * FACE_EYE_X, gy, gz(s * FACE_EYE_X) - 0.004);
      lens.scale.set(1, 0.82, 1);
      add(gg, limbGeo([[s * (FACE_EYE_X + 0.030), FACE_EYE_Y + dims.cy, gz(s * FACE_EYE_X) - 0.006], [s * (dims.rx + 0.008), FACE_EYE_Y + dims.cy - 0.004, 0.015], [s * (dims.rx + 0.004), FACE_EYE_Y + dims.cy - 0.020, -0.030]], [0.003, 0.0028, 0.0026], { radial: 6, seg: 10 }), accentMat);
    });
    add(gg, limbGeo([[-0.012, gy, gz(0.012)], [0, gy + 0.004, gz(0) + 0.002], [0.012, gy, gz(0.012)]], [0.003, 0.0034, 0.003], { radial: 6, seg: 8 }), accentMat);
  } else if (acc === 'headphones') {
    const hp = new THREE.Group(); head.add(hp);
    const band = add(hp, new THREE.TorusGeometry(1, 0.013, 8, 48, Math.PI), accentMat, 0, dims.cy + 0.012, -0.006);
    band.scale.set(HX + 0.028, HY + 0.030, 1);
    [-1, 1].forEach((s) => {
      const cup = ball(hp, 0.028, 0.052, 0.052, darkMat, s * (HX + 0.026), dims.cy + 0.004, -0.002, 20);
      const rim = add(hp, new THREE.TorusGeometry(0.042, 0.008, 8, 26), glowMat, s * (HX + 0.046), dims.cy + 0.004, -0.002);
      rim.rotation.y = Math.PI / 2; rim.scale.set(1, 1, 1.12);
    });
  } else if (acc === 'bag') {
    const bgrp = new THREE.Group(); rig.add(bgrp);
    ball(bgrp, 0.118, 0.155, 0.070, clothDark, 0, 1.20, -0.150, 24);
    ball(bgrp, 0.085, 0.075, 0.040, clothMat, 0, 1.165, -0.200, 18);
    ring(bgrp, 0.048, 0.045, 1.19, 0.007, accentMat, 0, -0.238);
    [-1, 1].forEach((s) => {
      const strap = add(bgrp, limbGeo([[s * 0.085, 1.375, 0.085], [s * 0.105, 1.395, 0.020], [s * 0.095, 1.360, -0.070], [s * 0.085, 1.300, -0.150]], [0.016, 0.017, 0.016, 0.014], { radial: 8, seg: 14, depth: 0.45 }), accentMat);
    });
  } else if (acc === 'hat') {
    const hat = new THREE.Group(); head.add(hat);
    const beret = ball(hat, 0.142, 0.040, 0.142, clothDark, 0.026, HCY + HY * 0.94, -0.008, 26);
    beret.rotation.z = 0.14; beret.rotation.x = -0.06;
    ball(hat, 0.130, 0.034, 0.130, clothDark, 0.014, HCY + HY * 0.90, -0.006, 24).rotation.z = 0.14;
    const stem = add(hat, limbGeo([[0.016, HCY + HY * 1.04, -0.008], [0.022, HCY + HY * 1.09, -0.006]], [0.010, 0.007], { radial: 8, seg: 6 }), clothDark);
    const band = ring(hat, 0.128, 0.128, HCY + HY * 0.90, 0.010, accentMat, 0.014, -0.006);
    band.rotation.x = 0.12; band.rotation.z = 0.14;
  } else if (acc === 'jewelry') {
    const jw = new THREE.Group(); rig.add(jw);
    /* necklace: front arc sitting on the collarbone */
    const NAC = ring(jw, 0.060, 0.052, 1.392, 0.0045, accentMat, 0, 0.008, { arc: Math.PI * 0.62 });
    NAC.rotation.y = Math.PI;
    NAC.rotation.x = 0.20;
    ball(jw, 0.012, 0.016, 0.009, accentMat, 0, 1.362, 0.082, 14);
    const pendR = ring(jw, 0.018, 0.016, 1.362, 0.0035, glowMat, 0, 0.083);
    pendR.rotation.x = 0.2;
    /* earrings */
    [-1, 1].forEach((s) => {
      ball(head, 0.009, 0.009, 0.007, accentMat, s * dims.rx * 0.985, dims.cy - 0.050, -0.004, 12);
      ball(head, 0.007, 0.012, 0.006, glowMat, s * dims.rx * 0.985, dims.cy - 0.066, -0.004, 10);
    });
    if (longSkirt) {
      /* delicate tiara resting on the crown */
      const ti = new THREE.Group(); head.add(ti);
      const ty = HCY + HY * 0.84;
      add(ti, limbGeo([[-0.052, ty - 0.012, HZ * 0.44], [-0.030, ty - 0.002, HZ * 0.58], [0, ty + 0.002, HZ * 0.62], [0.030, ty - 0.002, HZ * 0.58], [0.052, ty - 0.012, HZ * 0.44]], [0.004, 0.0055, 0.006, 0.0055, 0.004], { radial: 8, seg: 18 }), accentMat);
      for (let k = -2; k <= 2; k++) {
        const bx = k * 0.019, bz = HZ * 0.61 - Math.abs(k) * 0.008;
        const h = k === 0 ? 0.030 : Math.abs(k) === 1 ? 0.022 : 0.014;
        const by = ty + 0.002 - Math.abs(k) * 0.0035;
        add(ti, limbGeo([[bx, by, bz], [bx, by + h, bz + 0.003]], [0.0062, 0.0010], { radial: 8, seg: 8 }), accentMat);
        if (k === 0) ball(ti, 0.0065, 0.0075, 0.005, glowMat, bx, by + h + 0.004, bz + 0.004, 10);
      }
    }
  } else if (acc === 'cap' || cfg.hat === 'cap') {
    const cp = new THREE.Group(); head.add(cp);
    ball(cp, 0.128, 0.070, 0.128, clothMat, 0, HCY + HY * 0.62, -0.006, 22);
    const brim = ball(cp, 0.105, 0.011, 0.085, clothMat, 0, HCY + HY * 0.68, 0.115, 20);
    brim.rotation.x = 0.12;
    ball(cp, 0.014, 0.014, 0.014, accentMat, 0, HCY + HY * 0.68 + 0.065, -0.004, 10);
  }

  /* ---------- hybrid astral features (ears, horns, tails, wings, fins) ---------- */
  const hybridRig = { ears: [], tails: [], wings: [] };
  if (cfg._hybrid) {
    const furCol = col(COSMIC_COLORS, cfg.furColor, 0xd9a7c7);
    const bellyCol = col(COSMIC_COLORS, cfg.bellyColor, 0xf3eee2);
    const furMat = matName(meshStd(new THREE.Color(furCol).multiplyScalar(0.82), { roughness: 0.66 }), 'fur');
    const bellyMatH = matName(meshStd(new THREE.Color(bellyCol).multiplyScalar(0.86), { roughness: 0.6 }), 'belly');
    const glowH = matName(new THREE.MeshStandardMaterial({ color: accentBase, emissive: accentColor, emissiveIntensity: 1.05, roughness: 0.3, metalness: 0.3 }), 'hybridGlow');
    const wingH = matName(new THREE.MeshStandardMaterial({ color: new THREE.Color(furCol).lerp(new THREE.Color(0xffffff), 0.35), emissive: new THREE.Color(furCol), emissiveIntensity: 0.42, transparent: true, opacity: 0.66, side: THREE.DoubleSide, roughness: 0.36, depthWrite: false }), 'hybridWing');
    const earStyle = cfg.earStyle || 'pointed';
    const earTop = HCY + HY * 0.82;
    /* animal ears (or fin-shaped ears) */
    [-1, 1].forEach((s) => {
      const eg = new THREE.Group(); head.add(eg); hybridRig.ears.push(eg);
      if (earStyle === 'long') {
        const pts = [[s * 0.058, earTop - 0.02, 0.004], [s * 0.072, earTop + 0.075, 0.0], [s * 0.082, earTop + 0.165, -0.02], [s * 0.074, earTop + 0.255, -0.048]];
        add(eg, limbGeo(pts, [0.024, 0.040, 0.034, 0.016, 0.004], { radial: 12, seg: 18, depth: 0.42 }), furMat);
        add(eg, limbGeo(pts.map((q) => [q[0], q[1], q[2] + 0.011]), [0.012, 0.023, 0.019, 0.009, 0.002], { radial: 10, seg: 16, depth: 0.22 }), bellyMatH);
      } else {
        const tall = earStyle === 'wolf' ? 1.15 : earStyle === 'fin' ? 0.85 : 0.98;
        const pts = [[s * 0.058, earTop - 0.03, 0.012], [s * 0.082, earTop + 0.045 * tall, 0.006], [s * 0.106, earTop + 0.118 * tall, -0.008]];
        add(eg, limbGeo(pts, [0.038, 0.034, 0.019, 0.003], { radial: 12, seg: 14, depth: 0.52 }), furMat);
        add(eg, limbGeo(pts.map((q) => [q[0], q[1], q[2] + 0.012]), [0.021, 0.019, 0.010, 0.002], { radial: 10, seg: 12, depth: 0.28 }), bellyMatH);
      }
    });
    /* crystal horns */
    if ((cfg.horns | 0) > 0) {
      const hn = Math.min(4, cfg.horns | 0);
      const offs = hn === 2 ? [-1, 1] : [-1.5, -0.5, 0.5, 1.5];
      offs.forEach((o) => {
        const bx = o * 0.033, by = HCY + HY * 0.80 - Math.abs(o) * 0.016, bz = HZ * 0.52 - Math.abs(o) * 0.03;
        const pts = [[bx, by, bz], [bx + o * 0.018, by + 0.052, bz + 0.008], [bx + o * 0.045, by + 0.098, bz - 0.020], [bx + o * 0.080, by + 0.120, bz - 0.056]];
        add(head, limbGeo(pts, [0.016, 0.013, 0.009, 0.002], { radial: 10, seg: 14, depth: 0.8 }), accentMat);
        ball(head, 0.0038, 0.0038, 0.0038, glowH, pts[3][0], pts[3][1] + 0.004, pts[3][2], 8);
      });
    }
    /* tail(s) */
    const tailType = cfg.tailType || 'none';
    const tailCount = clamp(cfg.tailCount || 1, 1, 2);
    if (tailType !== 'none') {
      for (let ti = 0; ti < tailCount; ti++) {
        const tg = new THREE.Group();
        tg.position.set(ti === 0 ? 0 : 0.07, 0.98, -0.075);
        tg.rotation.y = ti === 0 ? 0 : 0.32; rig.add(tg); hybridRig.tails.push(tg);
        if (tailType === 'fluffy') {
          const pts = [[0, 0.02, 0], [-0.005, 0.03, -0.10], [0, -0.05, -0.22], [0.01, -0.20, -0.30], [0.01, -0.36, -0.27]];
          add(tg, limbGeo(pts, [0.036, 0.060, 0.072, 0.060, 0.034, 0.012], { radial: 14, seg: 22, depth: 0.86 }), furMat);
          ball(tg, 0.050, 0.056, 0.050, bellyMatH, 0.01, -0.33, -0.28, 16);
          ball(tg, 0.025, 0.030, 0.024, furMat, 0.01, -0.41, -0.26, 12);
        } else if (tailType === 'glow') {
          const pts = [[0, 0.02, 0], [0, 0.05, -0.11], [0, -0.02, -0.24], [0, -0.16, -0.33], [0, -0.31, -0.34]];
          add(tg, limbGeo(pts, [0.026, 0.040, 0.038, 0.028, 0.014, 0.004], { radial: 12, seg: 20, depth: 0.86 }), furMat);
          ball(tg, 0.030, 0.030, 0.030, glowH, 0, -0.33, -0.345, 14);
        } else if (tailType === 'fin') {
          const pts = [[0, 0.0, 0], [0, 0.02, -0.10], [0, -0.04, -0.22], [0, -0.16, -0.31], [0, -0.32, -0.31]];
          add(tg, limbGeo(pts, [0.036, 0.060, 0.074, 0.054, 0.024, 0.006], { radial: 12, seg: 20, depth: 0.32 }), wingH);
          add(tg, limbGeo(pts, [0.020, 0.032, 0.040, 0.030, 0.014, 0.004], { radial: 10, seg: 18, depth: 0.42 }), furMat);
        } else {
          const pts = [[0, 0.02, 0], [0, 0.03, -0.11], [0, -0.05, -0.25], [0, -0.22, -0.36], [0, -0.44, -0.36]];
          add(tg, limbGeo(pts, [0.034, 0.050, 0.048, 0.036, 0.022, 0.008], { radial: 12, seg: 22, depth: 0.86 }), furMat);
          ball(tg, 0.028, 0.048, 0.026, bellyMatH, 0, -0.20, -0.36, 14);
        }
      }
    }
    /* cosmic wings */
    if (cfg.wings) {
      [-1, 1].forEach((s) => {
        const wg = new THREE.Group(); wg.position.set(s * 0.050, 1.30, -0.105); rig.add(wg); hybridRig.wings.push(wg);
        wg.userData.baseZ = s * 0.16;
        const feathers = [
          [[0, 0.02, 0], [s * 0.10, 0.10, -0.03], [s * 0.23, 0.16, -0.055], [s * 0.36, 0.11, -0.075]],
          [[0, 0.00, 0], [s * 0.12, 0.035, -0.035], [s * 0.25, -0.015, -0.06], [s * 0.35, -0.10, -0.075]],
          [[0, -0.02, 0], [s * 0.10, -0.055, -0.04], [s * 0.205, -0.13, -0.06], [s * 0.265, -0.215, -0.065]],
          [[0, -0.035, 0], [s * 0.07, -0.10, -0.04], [s * 0.145, -0.19, -0.055], [s * 0.18, -0.275, -0.06]]
        ];
        feathers.forEach((pts, fi) => add(wg, limbGeo(pts, [0.018, 0.036, 0.028, 0.004], { radial: 10, seg: 16, depth: 0.16 }), wingH));
        ball(wg, 0.026, 0.032, 0.022, glowH, 0, 0.0, 0.0, 12);
      });
    }
    /* fins on the forearms + ornament gem + glowing patterns */
    if (cfg.fins) {
      [-1, 1].forEach((s) => {
        const arm = armRig[s === 1 ? 'L' : 'R'];
        const fin = add(arm.elbow, limbGeo([[s * 0.036, -0.03, -0.02], [s * 0.070, -0.075, -0.035], [s * 0.086, -0.145, -0.045]], [0.020, 0.026, 0.022, 0.004], { radial: 10, seg: 12, depth: 0.2 }), wingH);
      });
    }
    if (cfg.ornament) {
      ball(rig, 0.016, 0.020, 0.010, glowH, 0, 1.338, surfaceZAt(1.33) + 0.024, 12);
      ring(rig, 0.026, 0.020, 1.338, 0.0045, accentMat, 0, surfaceZAt(1.33) + 0.025);
      ball(head, 0.007, 0.009, 0.005, glowH, 0, dims.cy + dims.ry * 0.50, headZ(0, 0.50, dims, female) + 0.022, 10);
    }
    if (cfg.pattern) {
      [-1, 1].forEach((s) => {
        ball(head, 0.006, 0.008, 0.004, glowH, s * dims.rx * 0.82, dims.cy - 0.030, dims.rz * 0.55, 8);
        ball(torsoGroup, 0.008, 0.008, 0.005, glowH, s * 0.050, 1.375, 0.070, 8);
      });
    }
  }

  /* ---------- hair bounce root info ---------- */
  head.userData.faceMesh = faceMesh;

  /* ============================================================
     ANIMATION
     ============================================================ */
  let t = Math.random() * 10;
  let blinkTimer = 2.0 + Math.random() * 3.0;
  let blinking = false;
  const faceMatBlink = () => faceMaterial(cfg, true);
  const isLong = longSkirt;
  const pose = {
    hipL: 0, hipR: 0, hipLz: 0, hipRz: 0, kneeL: 0, kneeR: 0, ankleL: 0, ankleR: 0,
    shLx: 0, shRx: 0, shLz: 0.085, shRz: -0.085, elL: -0.16, elR: -0.16, wrL: 0, wrR: 0,
    rigY: 0, lean: 0, roll: 0, skirt: 0, skirtS: 1, torsoY: 0, torsoX: 0, headX: 0, headY: 0, headZ: 0
  };
  const tgt = { ...pose };
  const k = (dt, speed = 12) => clamp(dt * speed, 0, 1);
  const damp = (cur, goal, dt, speed = 12) => lerp(cur, goal, k(dt, speed));

  const defaultPose = {
    hipL: 0, hipR: 0, hipLz: 0, hipRz: 0, kneeL: 0, kneeR: 0, ankleL: 0, ankleR: 0,
    shLx: 0, shRx: 0, shLz: 0.085, shRz: -0.085, elL: -0.16, elR: -0.16, wrL: 0, wrR: 0,
    rigY: 0, lean: 0, roll: 0, skirt: 0, skirtS: 1, torsoY: 0, torsoX: 0, headX: 0, headY: 0, headZ: 0
  };

  function setPose(dt, st) {
    const anim = (st.anim || 'idle').toLowerCase();
    const speed = st.speed || 0;
    Object.assign(tgt, defaultPose);
    const legLimit = isLong ? 0.42 : 1.0;

    if (anim === 'walk') {
      const ph = t * (6.6 + Math.min(2.2, speed * 0.55));
      const sw = 0.46 * (0.8 + 0.25 * Math.min(1, speed / 3));
      tgt.hipL = -Math.sin(ph) * sw * legLimit;
      tgt.hipR = Math.sin(ph) * sw * legLimit;
      tgt.kneeL = Math.max(0, Math.sin(ph + 0.95)) * 0.78 * legLimit;
      tgt.kneeR = Math.max(0, Math.sin(ph + Math.PI + 0.95)) * 0.78 * legLimit;
      tgt.ankleL = Math.sin(ph + 0.4) * 0.12 - 0.04;
      tgt.ankleR = -Math.sin(ph + 0.4) * 0.12 - 0.04;
      tgt.shLx = Math.sin(ph) * 0.34;
      tgt.shRx = -Math.sin(ph) * 0.34;
      tgt.shLz = 0.07; tgt.shRz = -0.07;
      tgt.elL = -0.24 - Math.max(0, Math.sin(ph)) * 0.25;
      tgt.elR = -0.24 - Math.max(0, -Math.sin(ph)) * 0.25;
      tgt.rigY = Math.abs(Math.sin(ph)) * 0.022 - 0.010;
      tgt.lean = 0.035; tgt.roll = Math.sin(ph) * 0.022;
      tgt.torsoY = Math.sin(ph) * 0.055; tgt.torsoX = 0.02;
      tgt.headY = -Math.sin(ph) * 0.045; tgt.headX = -0.02;
      tgt.skirt = isLong ? Math.sin(ph) * 0.045 : 0;
    } else if (anim === 'run') {
      const ph = t * 10.2;
      const sw = 0.82 * legLimit;
      tgt.hipL = -Math.sin(ph) * sw;
      tgt.hipR = Math.sin(ph) * sw;
      tgt.kneeL = Math.max(0, Math.sin(ph + 0.75)) * 1.35 * legLimit;
      tgt.kneeR = Math.max(0, Math.sin(ph + Math.PI + 0.75)) * 1.35 * legLimit;
      tgt.ankleL = -0.15 + Math.sin(ph + 0.4) * 0.18;
      tgt.ankleR = -0.15 - Math.sin(ph + 0.4) * 0.18;
      tgt.shLx = Math.sin(ph) * 0.72;
      tgt.shRx = -Math.sin(ph) * 0.72;
      tgt.shLz = 0.10; tgt.shRz = -0.10;
      tgt.elL = -1.15 - Math.max(0, Math.sin(ph)) * 0.20;
      tgt.elR = -1.15 - Math.max(0, -Math.sin(ph)) * 0.20;
      tgt.rigY = Math.abs(Math.sin(ph)) * 0.050 - 0.020;
      tgt.lean = 0.17; tgt.roll = Math.sin(ph) * 0.035;
      tgt.torsoY = Math.sin(ph) * 0.11; tgt.torsoX = 0.05;
      tgt.headX = -0.10; tgt.headY = -Math.sin(ph) * 0.05;
      tgt.skirt = isLong ? -0.06 + Math.sin(ph) * 0.05 : Math.sin(ph) * 0.06;
    } else if (anim === 'jump') {
      const hold = clamp(0.55 + Math.sin(t * 5) * 0.2, 0, 1);
      tgt.hipL = -0.55 * legLimit; tgt.hipR = -0.25 * legLimit;
      tgt.kneeL = 1.05 * Math.max(0.45, legLimit); tgt.kneeR = 0.72 * Math.max(0.45, legLimit);
      tgt.ankleL = 0.25; tgt.ankleR = 0.25;
      tgt.shLz = 2.25 + Math.sin(t * 6) * 0.10; tgt.shRz = -2.25 - Math.sin(t * 6 + 0.4) * 0.10;
      tgt.shLx = -0.25; tgt.shRx = -0.25;
      tgt.elL = -0.35; tgt.elR = -0.35;
      tgt.rigY = 0.20 + Math.sin(t * 5) * 0.03;
      tgt.lean = -0.05; tgt.headX = -0.12;
    } else if (anim === 'sit') {
      tgt.hipL = -1.50; tgt.hipR = -1.50;
      tgt.kneeL = 1.46; tgt.kneeR = 1.46;
      tgt.ankleL = 0.05; tgt.ankleR = 0.05;
      tgt.hipLz = 0.05; tgt.hipRz = -0.05;
      tgt.rigY = -0.425;
      tgt.shLx = -0.28; tgt.shRx = -0.28;
      tgt.shLz = 0.12; tgt.shRz = -0.12;
      tgt.elL = -0.56; tgt.elR = -0.56;
      tgt.lean = -0.03; tgt.headX = -0.045; tgt.headY = Math.sin(t * 0.8) * 0.10;
      tgt.skirt = isLong ? -0.72 : -0.08;
      tgt.skirtS = isLong ? 0.66 : 1.0;
      if (!isLong) { tgt.hipL = -1.25; tgt.hipR = -1.25; tgt.kneeL = 1.25; tgt.kneeR = 1.25; }
    } else if (anim === 'wave') {
      const wv = Math.sin(t * 9.0);
      tgt.shRz = -0.55; tgt.shRx = -2.30;
      tgt.elR = -1.15 + wv * 0.35;
      tgt.wrR = wv * 0.30;
      tgt.shLz = 0.10; tgt.shLx = 0.05; tgt.elL = -0.25;
      tgt.roll = 0.03 + wv * 0.008;
      tgt.headZ = -0.07; tgt.headY = 0.10 + Math.sin(t * 1.5) * 0.04;
      tgt.rigY = Math.sin(t * 4.5) * 0.006;
    } else if (anim === 'dance') {
      const ph = t * 6.2;
      tgt.rigY = Math.abs(Math.sin(ph)) * 0.045 - 0.012;
      tgt.roll = Math.sin(ph * 0.5) * 0.09;
      tgt.torsoY = Math.sin(ph * 0.5) * 0.22;
      tgt.lean = Math.sin(ph) * 0.035;
      tgt.shLz = 1.95 + Math.sin(ph) * 0.50; tgt.shRz = -1.95 + Math.sin(ph) * 0.50;
      tgt.shLx = -0.25; tgt.shRx = -0.25;
      tgt.elL = -0.55 + Math.sin(ph * 2) * 0.35; tgt.elR = -0.55 - Math.sin(ph * 2) * 0.35;
      tgt.wrL = Math.sin(ph * 2) * 0.35; tgt.wrR = -Math.sin(ph * 2) * 0.35;
      tgt.hipL = -0.10 + Math.sin(ph) * 0.16; tgt.hipR = -0.10 - Math.sin(ph) * 0.16;
      tgt.kneeL = 0.16 + Math.max(0, Math.sin(ph)) * 0.22; tgt.kneeR = 0.16 + Math.max(0, -Math.sin(ph)) * 0.22;
      tgt.headZ = Math.sin(ph * 0.5 + 0.5) * 0.11; tgt.headY = Math.sin(ph * 0.5) * 0.16;
    } else if (anim === 'interact') {
      tgt.shRx = -1.15; tgt.shRz = -0.12; tgt.elR = -0.55; tgt.wrR = 0.15;
      tgt.shLz = 0.10; tgt.elL = -0.22; tgt.lean = 0.04;
      tgt.headX = 0.04;
    } else if (anim === 'look') {
      tgt.headY = Math.sin(t * 0.9) * 0.55;
      tgt.headX = Math.sin(t * 0.45) * 0.08;
      tgt.torsoY = Math.sin(t * 0.9) * 0.10;
    } else {
      /* idle breathing and gentle sway */
      const br = Math.sin(t * 1.7);
      tgt.rigY = br * 0.006;
      tgt.roll = Math.sin(t * 0.85) * 0.014;
      tgt.lean = 0.012 + br * 0.008;
      tgt.shLz = 0.088 + br * 0.014; tgt.shRz = -0.088 - br * 0.014;
      tgt.shLx = 0.02 + Math.sin(t * 1.2) * 0.02; tgt.shRx = 0.02 - Math.sin(t * 1.2) * 0.02;
      tgt.elL = -0.20 - br * 0.03; tgt.elR = -0.20 - br * 0.03;
      tgt.headY = Math.sin(t * 0.55) * 0.10;
      tgt.headZ = Math.sin(t * 0.72 + 0.6) * 0.03;
      tgt.headX = Math.sin(t * 0.5) * 0.025;
      tgt.torsoY = Math.sin(t * 0.55) * 0.03;
      tgt.hipLz = 0.02; tgt.hipRz = -0.02;
      tgt.kneeL = 0.02; tgt.kneeR = 0.02;
    }

    const sp = anim === 'jump' ? 16 : anim === 'walk' || anim === 'run' || anim === 'dance' ? 14 : 10;
    for (const key of Object.keys(pose)) pose[key] = damp(pose[key], tgt[key] ?? 0, dt, sp);

    legRig.L.hip.rotation.set(pose.hipL, 0, pose.hipLz);
    legRig.R.hip.rotation.set(pose.hipR, 0, pose.hipRz);
    legRig.L.knee.rotation.x = pose.kneeL;
    legRig.R.knee.rotation.x = pose.kneeR;
    legRig.L.ankle.rotation.x = pose.ankleL;
    legRig.R.ankle.rotation.x = pose.ankleR;

    armRig.L.shoulder.rotation.set(pose.shLx, 0, pose.shLz);
    armRig.R.shoulder.rotation.set(pose.shRx, 0, pose.shRz);
    armRig.L.elbow.rotation.set(pose.elL, 0, 0);
    armRig.R.elbow.rotation.set(pose.elR, 0, 0);
    armRig.L.wrist.rotation.x = pose.wrL;
    armRig.R.wrist.rotation.x = pose.wrR;
    armRig.L.hand.rotation.y = -0.10; armRig.R.hand.rotation.y = 0.10;

    rig.position.y = pose.rigY;
    rig.rotation.x = pose.lean;
    rig.rotation.z = pose.roll;
    torsoGroup.rotation.y = pose.torsoY;
    torsoGroup.rotation.x = pose.torsoX;
    headPivot.rotation.x = pose.headX;
    headPivot.rotation.y = pose.headY;
    headPivot.rotation.z = pose.headZ;

    skirtPivot.rotation.x = pose.skirt;
    skirtGroup.scale.y = pose.skirtS;
    skirtGroup.position.y = -WAIST_Y * pose.skirtS;

    /* secondary motion: hair bundles swing a little */
    bounceGroups.forEach((grp, i) => {
      grp.rotation.z = Math.sin(t * 2.0 + i * 1.3) * 0.035 + Math.sin(t * 6.0) * 0.012;
      grp.rotation.x = Math.sin(t * 1.7 + i) * 0.028 + (anim === 'run' ? 0.10 : anim === 'jump' ? -0.10 : 0);
    });

    /* hybrid life */
    hybridRig.ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 2.2 + i) * 0.07 - (anim === 'jump' ? 0.16 : 0); });
    hybridRig.tails.forEach((tl, i) => {
      tl.rotation.z = Math.sin(t * 1.8 + i * 1.3) * 0.20 + (anim === 'run' ? -0.10 : 0);
      tl.rotation.x = Math.cos(t * 1.5 + i) * 0.08 + (anim === 'sit' ? 0.25 : 0);
    });
    hybridRig.wings.forEach((w, i) => {
      const s = i === 0 ? 1 : -1;
      w.rotation.z = (w.userData.baseZ || 0) + s * Math.sin(t * (anim === 'jump' ? 7.5 : 2.4) + i) * (anim === 'jump' ? 0.30 : 0.10);
      w.rotation.y = s * (0.16 + Math.sin(t * 2.1 + i) * 0.08);
    });

    /* blink */
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      if (!blinking) { blinking = true; blinkTimer = 0.11; faceMesh.material = faceMatBlink(); }
      else { blinking = false; blinkTimer = 2.4 + Math.random() * 3.6; faceMesh.material = faceMatN; }
    }
  }

  root.userData.type = cfg._hybrid ? 'hybrid' : 'human';
  root.userData.height = 1.70 * heightScale;

  return {
    group: root,
    config: cfg,
    parts: { rig, torso: torsoGroup, arms: armRig, legs: legRig, headPivot, head, hair: hairGroup, skirt: skirtPivot, face: faceMesh },
    setFirstPerson(on) {
      headPivot.visible = !on;
      torsoGroup.visible = !on;
      skirtPivot.visible = !on;
      root.traverse((o) => {
        if (o.userData && o.userData.fpHide) o.visible = !on;
      });
    },
    update(dt, state = {}) { t += dt; setPose(dt, state); },
    setEmote() {},
    dispose() { disposeObject(root); }
  };
}


/* ============================================================
   Hybrid Astral — the same smooth anime body, with ears, horns,
   tails, cosmic wings, fins, ornaments and glowing patterns.
   ============================================================ */
export function createAnimeHybrid(cfgIn) {
  const cfg = { ...cfgIn };
  const fur = col(COSMIC_COLORS, cfg.furColor, 0xd9a7c7);
  const skinHex = new THREE.Color(0xf0c9a8).lerp(new THREE.Color(fur), 0.36).getHex();
  const earStyle = cfg.earStyle || 'pointed';
  const humanCfg = {
    ...cfg,
    type: 'human', _hybrid: true, _skinHex: skinHex,
    gender: cfg.gender || 'perempuan',
    body: cfg.body || 'slim',
    faceShape: cfg.faceShape || 'oval',
    hairStyle: cfg.hairStyle || (earStyle === 'long' ? 'twin' : earStyle === 'cat' ? 'sweep' : 'long'),
    hairColor: cfg.hairColor || cfg.furColor,
    outfit: cfg.outfit || 'futuristic',
    accentColor: cfg.accentColor || 'Champagne Gold',
    shoes: cfg.shoes || 'boots',
    socks: cfg.socks || 'none'
  };
  const ch = createAnimeHuman(humanCfg);
  ch.config = cfg;
  ch.group.userData.type = 'hybrid';
  return ch;
}
