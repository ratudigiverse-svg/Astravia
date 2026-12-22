import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAnimeHuman, SHOES, SOCKS } from './characterAnime.js?v=5';
export { SHOES, SOCKS } from './characterAnime.js?v=5';
import {
  P, COSMIC_COLORS, SKIN_TONES, HAIR_COLORS, EYE_COLORS,
  makeBubbleTexture, clamp, lerp, pick, rand, disposeObject
} from './theme.js?v=111';

/* ============================================================
   ASTRAVIA modular character system
   Base mesh + swappable parts (hair, ears, tails, wings, horns,
   fins, outfits, accessories). No rebuild of the whole world.
   ============================================================ */

export const SPECIES = {
  lunara: {
    name: 'Lunara', mix: 'Rubah × Kucing',
    desc: 'Telinga runcing, ekor lebat, sayap kosmik opsional.',
    fur: 'Nebula Pink', eye: 'Gold', earStyle: 'pointed', tailType: 'fluffy',
    tailCount: 1, wings: true, horns: 0, fins: false
  },
  nebulyn: {
    name: 'Nebulyn', mix: 'Kelinci × Rusa',
    desc: 'Telinga panjang, tanduk kristal, ekor kecil bercahaya.',
    fur: 'Lavender', eye: 'Violet', earStyle: 'long', tailType: 'glow',
    tailCount: 1, wings: false, horns: 2, fins: false
  },
  stellaris: {
    name: 'Stellaris', mix: 'Serigala × Naga',
    desc: 'Telinga serigala, tanduk naga, ekor panjang, ornamen kristal.',
    fur: 'Midnight Blue', eye: 'Ice', earStyle: 'wolf', tailType: 'long',
    tailCount: 1, wings: true, horns: 2, fins: false
  },
  aquaris: {
    name: 'Aquaris', mix: 'Kucing × Naga Laut',
    desc: 'Telinga kucing, sirip laut, ekor bercahaya, sisik kosmik.',
    fur: 'Silver Blue', eye: 'Teal', earStyle: 'cat', tailType: 'fin',
    tailCount: 1, wings: false, horns: 0, fins: true
  }
};

export const HAIR_STYLES = [
  { id: 'short', name: 'Short' }, { id: 'long', name: 'Long' },
  { id: 'ponytail', name: 'Ponytail' }, { id: 'bun', name: 'Bun' },
  { id: 'bob', name: 'Bob' }, { id: 'twin', name: 'Twin Tail' },
  { id: 'curly', name: 'Curly' }, { id: 'bald', name: 'Buzz' },
  { id: 'wavy', name: 'Wavy' }, { id: 'braid', name: 'Braid' },
  { id: 'spacebuns', name: 'Space Buns' }, { id: 'sweep', name: 'Side Sweep' }
];
export const FACE_SHAPES = [
  { id: 'round', name: 'Round' }, { id: 'oval', name: 'Oval' },
  { id: 'heart', name: 'Heart' }, { id: 'angular', name: 'Angular' }
];
export const BODY_TYPES = [
  { id: 'slim', name: 'Slim' }, { id: 'normal', name: 'Normal' },
  { id: 'athletic', name: 'Athletic' }, { id: 'curvy', name: 'Curvy' },
  { id: 'petite', name: 'Petite' }, { id: 'tall', name: 'Tinggi' }
];
export const BROW_STYLES = [
  { id: 'natural', name: 'Natural' }, { id: 'thin', name: 'Tipis' }, { id: 'bold', name: 'Tebal' }
];
export const EYE_SHAPES = [
  { id: 'round', name: 'Round' }, { id: 'almond', name: 'Almond' }, { id: 'sharp', name: 'Sharp' }
];
export const EXPRESSIONS = [
  { id: 'smile', name: 'Senyum' }, { id: 'calm', name: 'Tenang' },
  { id: 'happy', name: 'Ceria' }, { id: 'surprised', name: 'Kaget' },
  { id: 'wink', name: 'Kedip Mata' }, { id: 'laugh', name: 'Tertawa' }
];
export const EAR_STYLES = [
  { id: 'pointed', name: 'Pointed' }, { id: 'long', name: 'Long' },
  { id: 'cat', name: 'Cat' }, { id: 'wolf', name: 'Wolf' }, { id: 'fin', name: 'Fin' }
];
export const TAIL_TYPES = [
  { id: 'fluffy', name: 'Fluffy' }, { id: 'long', name: 'Long' },
  { id: 'glow', name: 'Glow' }, { id: 'fin', name: 'Fin' }, { id: 'none', name: 'Tanpa ekor' }
];

const col = (table, key, fallback = 0xcccccc) => (table && table[key] !== undefined ? table[key] : fallback);

export function defaultConfig(type = 'human', species = 'lunara') {
  if (type === 'spirit') {
    return {
      type: 'spirit', name: 'Explorer', gender: 'perempuan', body: 'slim',
      furColor: 'Silver Blue', bellyColor: 'Cosmic Purple', accentColor: 'Champagne Gold',
      eyeColor: 'Ice', expression: 'calm', faceMark: 'moon',
      glow: true, pattern: true,
      outfit: 'casual', outfitColor: 'Cosmic Purple'
    };
  }
  if (type === 'hybrid') {
    const s = SPECIES[species] || SPECIES.lunara;
    return {
      type: 'hybrid', name: 'Explorer', species: species, gender: 'perempuan', body: 'slim',
      furColor: s.fur, bellyColor: 'Pearl White', eyeColor: s.eye, eyeShape: 'almond', expression: 'smile',
      freckles: false, faceMark: 'none', browStyle: 'natural',
      outfit: 'futuristic', outfitColor: 'Cosmic Purple', accentColor: 'Champagne Gold',
      earStyle: s.earStyle, tailType: s.tailType, tailCount: s.tailCount,
      wings: s.wings, horns: s.horns, fins: s.fins, pattern: true, ornament: true, accessory: ''
    };
  }
  return {
    type: 'human', name: 'Explorer', species: 'human', gender: 'perempuan', body: 'normal',
    faceShape: 'oval', skin: 'Peach', hairStyle: 'long', hairColor: 'Silver',
    eyeShape: 'almond', eyeColor: 'Ice', expression: 'smile',
    freckles: false, faceMark: 'none', browStyle: 'natural',
    outfit: 'gown', outfitColor: 'Champagne', accentColor: 'Champagne Gold',
    accessory: 'jewelry', hat: '', shoes: 'sandals', socks: 'none'
  };
}

export function speciesPreset(cfg, species) {
  const s = SPECIES[species]; if (!s) return cfg;
  return {
    ...cfg, species, furColor: s.fur, eyeColor: s.eye, earStyle: s.earStyle,
    tailType: s.tailType, tailCount: s.tailCount, wings: s.wings, horns: s.horns, fins: s.fins
  };
}

export function randomConfig(cfg) {
  const type = cfg?.type === 'hybrid' ? 'hybrid' : cfg?.type === 'spirit' ? 'spirit' : 'human';
  if (type === 'spirit') {
    return {
      ...defaultConfig('spirit'), name: cfg.name,
      furColor: pick(['Silver Blue', 'Pearl White', 'Lavender', 'Nebula Pink']),
      bellyColor: pick(['Cosmic Purple', 'Lavender', 'Midnight Blue']),
      accentColor: pick(['Champagne Gold', 'Pearl White', 'Silver Blue']),
      expression: pick(['calm', 'smile', 'happy']),
      faceMark: pick(['moon', 'moon', 'star', 'none']),
      glow: Math.random() > 0.2, pattern: Math.random() > 0.3
    };
  }
  if (type === 'hybrid') {
    const sp = pick(Object.keys(SPECIES));
    const base = speciesPreset({ ...defaultConfig('hybrid', sp) }, sp);
    return {
      ...base,
      furColor: pick(Object.keys(COSMIC_COLORS)),
      bellyColor: pick(['Pearl White', 'Lavender', 'Champagne Gold']),
      eyeColor: pick(Object.keys(EYE_COLORS)),
      earStyle: pick(EAR_STYLES).id,
      tailType: pick(TAIL_TYPES.filter((t) => t.id !== 'none')).id,
      tailCount: pick([1, 1, 1, 2]),
      wings: Math.random() > 0.35, horns: pick([0, 0, 2, 2, 4]),
      fins: Math.random() > 0.6, pattern: Math.random() > 0.25, ornament: Math.random() > 0.3,
      freckles: Math.random() > 0.55, faceMark: pick(['none', 'none', 'star', 'moon']),
      browStyle: pick(BROW_STYLES).id,
      outfit: pick(['casual', 'futuristic', 'fantasy', 'explorer', 'elegant', 'astronaut']),
      outfitColor: pick(Object.keys(COSMIC_COLORS)),
      accentColor: pick(['Champagne Gold', 'Pearl White', 'Silver Blue'])
    };
  }
  const base = defaultConfig('human');
  return {
    ...base,
    gender: pick(['perempuan', 'laki-laki']), body: pick(BODY_TYPES).id,
    faceShape: pick(FACE_SHAPES).id,
    skin: pick(Object.keys(SKIN_TONES)), hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(Object.keys(HAIR_COLORS)), eyeShape: pick(EYE_SHAPES).id,
    eyeColor: pick(Object.keys(EYE_COLORS)), expression: pick(EXPRESSIONS).id,
    freckles: Math.random() > 0.5, faceMark: pick(['none', 'none', 'star', 'moon']),
    browStyle: pick(BROW_STYLES).id,
    outfit: pick(['casual', 'futuristic', 'fantasy', 'explorer', 'elegant', 'astronaut']),
    outfitColor: pick(Object.keys(COSMIC_COLORS)),
    accentColor: pick(['Champagne Gold', 'Pearl White', 'Silver Blue'])
  };
}

/* ---------------- geometry helpers ---------------- */
const newMat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.06, ...opts });

function addMesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = false;
  parent.add(m);
  return m;
}
function addSphere(parent, r, material, x, y, z, seg = 16) {
  return addMesh(parent, new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)), material, x, y, z);
}
function addCyl(parent, rt, rb, h, material, x, y, z, seg = 12) {
  return addMesh(parent, new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z);
}
function addBox(parent, w, h, d, material, x = 0, y = 0, z = 0) {
  const minDim = Math.min(w, h, d);
  if (minDim >= 0.05) {
    const radius = Math.min(0.06, minDim * 0.18);
    try {
      return addMesh(parent, new RoundedBoxGeometry(w, h, d, 3, radius), material, x, y, z);
    } catch (e) {
      return addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
    }
  }
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
}

function lipHex(key) {
  const table = { Pink: 0xe87a9a, Merah: 0xc23a4a, Peach: 0xeda07a, Ungu: 0xa06ab0, Cokelat: 0x9a5a44 };
  return table[key] || 0xd96a78;
}
export const LIPSTICKS = ['Pink', 'Merah', 'Peach', 'Ungu', 'Cokelat'];
/* ---- Sakura School Simulator flat anime face (canvas textures) ---- */
function sakuraFaceTexture(cfg){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const g=c.getContext('2d');
  const eyeColHex = '#'+new THREE.Color(col(EYE_COLORS,cfg.eyeColor,0x6b4a8f)).getHexString();
  const hairHex = '#'+new THREE.Color(col(HAIR_COLORS,cfg.hairColor,0x4a3128)).getHexString();
  const lipHexV = cfg.lipstick ? '#'+new THREE.Color(lipHex(cfg.lipstickColor||'Pink')).getHexString() : '#b35a66';
  g.clearRect(0,0,512,512);
  // mouth: small open smile like Sakura characters
  g.fillStyle=lipHexV;
  g.beginPath(); g.ellipse(256,392,26,18,0,0,Math.PI*2); g.fill();
  g.fillStyle='rgba(255,240,245,0.9)';
  g.beginPath(); g.ellipse(256,398,18,7,0,0,Math.PI*2); g.fill();
  if(cfg.expression==='laugh'){ g.fillStyle=lipHexV; g.beginPath(); g.ellipse(256,390,42,26,0,0,Math.PI*2); g.fill(); }
  if(cfg.expression==='surprised'){ g.fillStyle=lipHexV; g.beginPath(); g.ellipse(256,396,14,20,0,0,Math.PI*2); g.fill(); }
  // blush
  g.fillStyle='rgba(240,140,160,0.42)';
  [150,362].forEach(x=>{ g.beginPath(); g.ellipse(x,352,34,14,0,0,Math.PI*2); g.fill(); });
  // nose: tiny line
  g.strokeStyle='rgba(170,110,90,0.55)'; g.lineWidth=5; g.beginPath(); g.moveTo(256,330); g.lineTo(250,344); g.stroke();
  // brows
  g.strokeStyle=hairHex; g.lineWidth=9; g.lineCap='round';
  g.beginPath(); g.moveTo(132,212); g.quadraticCurveTo(176,190,222,206); g.stroke();
  g.beginPath(); g.moveTo(290,206); g.quadraticCurveTo(336,190,380,212); g.stroke();
  // eyes: tall oval anime eyes, upper lash line, iris gradient, highlights
  [176,336].forEach((x,idx)=>{
    const closed = cfg.expression==='wink' && idx===1;
    if(closed){
      g.strokeStyle='#2b1d2e'; g.lineWidth=10;
      g.beginPath(); g.arc(x,255,42,0.15*Math.PI,0.85*Math.PI); g.stroke(); return;
    }
    const grd=g.createLinearGradient(0,205,0,325);
    grd.addColorStop(0,'#2b1d3a'); grd.addColorStop(0.45,eyeColHex); grd.addColorStop(1,'#d9b8ff');
    g.fillStyle=grd;
    g.beginPath(); g.ellipse(x,262,34,52,0,0,Math.PI*2); g.fill();
    // white of eye corners
    g.fillStyle='#ffffff';
    g.beginPath(); g.ellipse(x-20,275,9,17,0,0,Math.PI*2); g.fill();
    g.beginPath(); g.ellipse(x+20,275,9,17,0,0,Math.PI*2); g.fill();
    // pupils
    g.fillStyle='#1d1426';
    g.beginPath(); g.ellipse(x,278,15,26,0,0,Math.PI*2); g.fill();
    // big highlight + small highlight
    g.fillStyle='#ffffff';
    g.beginPath(); g.ellipse(x-9,234,10,13,0,0,Math.PI*2); g.fill();
    g.beginPath(); g.ellipse(x+12,296,6,8,0,0,Math.PI*2); g.fill();
    // thick upper lash
    g.strokeStyle='#24172e'; g.lineWidth=12;
    g.beginPath(); g.ellipse(x,262,36,56,0,Math.PI*1.08,Math.PI*1.92); g.stroke();
    // lower lash thin
    g.lineWidth=5;
    g.beginPath(); g.ellipse(x,262,33,52,0,Math.PI*0.15,Math.PI*0.85); g.stroke();
  });
  const tex=new THREE.CanvasTexture(c); tex.anisotropy=4; tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
const sakuraFaceCache=new Map();
export function sakuraFaceMat(cfg){
  const key=[cfg.eyeColor,cfg.hairColor,cfg.expression,cfg.lipstick?'1':'0',cfg.lipstickColor].join('|');
  if(sakuraFaceCache.has(key)) return sakuraFaceCache.get(key);
  const m=new THREE.MeshBasicMaterial({map:sakuraFaceTexture(cfg),transparent:true});
  sakuraFaceCache.set(key,m); return m;
}
function addFlat(parent,w,h,mat,x,y,z){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.position.set(x,y,z); parent.add(m); return m; }

/* ---------------- builder ---------------- */
export function createCharacter(config) {
  const cfg = { ...defaultConfig(config?.type || 'human'), ...config };
  if (cfg.type === 'spirit') return createSpirit(cfg);
  if (cfg.type !== 'hybrid') return createAnimeHuman(cfg);
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const isHybrid = cfg.type === 'hybrid';
  /* pakaian baru dihapus: save lama yang memakai id itu kembali ke Elegant/Casual */
  if (['campus','campusF','campusM','dress','gown','maid','gym','ymca','party'].includes(cfg.outfit)) cfg.outfit = female0(cfg) ? 'elegant' : 'casual';
  function female0(c){ return (c.gender||'perempuan') !== 'laki-laki'; }
  const female = cfg.gender !== 'laki-laki';
  const bodyType = cfg.body || (female ? 'normal' : 'athletic');
  const skinColor = col(SKIN_TONES, cfg.skin, 0xf0c9a8);
  const furColor = col(COSMIC_COLORS, cfg.furColor, 0xd9a7c7);
  const bellyColor = col(COSMIC_COLORS, cfg.bellyColor, 0xf3eee2);
  const hairColor = col(HAIR_COLORS, cfg.hairColor, 0x4a3128);
  const eyeColor = col(EYE_COLORS, cfg.eyeColor, 0x8f7bd6);
  const outfitColor = col(COSMIC_COLORS, cfg.outfitColor, 0x8f7bd6);
  const accentColor = col(COSMIC_COLORS, cfg.accentColor, 0xe8c46a);
  const skinMat = newMat(isHybrid ? furColor : skinColor, { roughness: 0.72 });
  const bellyMat = newMat(bellyColor, { roughness: 0.7 });
  const clothMat = newMat(outfitColor, { roughness: 0.55, metalness: 0.08 });
  const clothDark = newMat(new THREE.Color(outfitColor).multiplyScalar(0.62), { roughness: 0.6 });
  const accentMat = newMat(accentColor, { roughness: 0.28, metalness: 0.55 });
  const hairMat = newMat(hairColor, { roughness: 0.55 });
  const browMat = newMat(new THREE.Color(hairColor).multiplyScalar(0.62), { roughness: 0.6 });
  const eyeWhiteMat = newMat(0xfbf7ee, { roughness: 0.3 });
  const irisMat = newMat(eyeColor, { roughness: 0.2, emissive: eyeColor, emissiveIntensity: 0.35 });
  const darkMat = newMat(0x241d2e, { roughness: 0.5 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColor, emissive: accentColor, emissiveIntensity: 1.4,
    roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.95
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x9d86dd, emissive: 0x8f7bd6, emissiveIntensity: 0.9,
    transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.3
  });

  /* body scale by type */
  const widthScale = bodyType === 'athletic' ? 1.12 : bodyType === 'curvy' ? 1.12 : bodyType === 'slim' ? 0.92 : bodyType === 'petite' ? 0.95 : 1;
  const heightScale = bodyType === 'slim' ? 1.02 : bodyType === 'petite' ? 0.94 : bodyType === 'tall' ? 1.06 : 1;
  /* chibi: badan lebih pendek dan kecil, kepala lebih besar */
  const chibi = cfg.type !== 'spirit';
  const bodyW = chibi ? widthScale * 0.86 : widthScale;
  const bodyH = chibi ? heightScale * 0.72 : heightScale;
  rig.scale.set(bodyW, bodyH, bodyW);

  /* ---------- legs ---------- */
  const legs = {};
  const pantsMat = (cfg.outfit === 'astronaut') ? newMat(0xe9e2d3, { roughness: 0.6 })
    : (cfg.outfit === 'elegant') ? clothMat : newMat(new THREE.Color(outfitColor).multiplyScalar(0.45), { roughness: 0.65 });
  const shoeMat = newMat(cfg.outfit === 'astronaut' ? 0xcdd3e0 : cfg.outfit === 'elegant' ? 0x3a3350 : 0xf3eee2, { roughness: 0.5, metalness: 0.15 });

  ['L', 'R'].forEach((side) => {
    const s = side === 'L' ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(0.095 * s, 0.78, 0);
    rig.add(hip);
    addCyl(hip, 0.072, 0.062, 0.4, pantsMat, 0, -0.2, 0);
    addSphere(hip, 0.065, pantsMat, 0, -0.02, 0);
    addSphere(hip, 0.052, pantsMat, 0, -0.41, 0).scale.set(1, 1.15, 1);
    addCyl(hip, 0.055, 0.045, 0.36, pantsMat, 0, -0.56, 0);
    const foot = addBox(hip, 0.12, 0.09, 0.22, shoeMat, 0, -0.755, 0.045);
    foot.rotation.x = 0.02;
    addBox(hip, 0.125, 0.025, 0.235, accentMat, 0, -0.795, 0.045);
    if (cfg.outfit === 'futuristic' || cfg.outfit === 'astronaut') {
      const trim = addBox(hip, 0.115, 0.015, 0.2, glowMat, 0, -0.715, 0.045);
      trim.scale.x = 0.98;
    }
    legs[side] = hip;
  });
  const isDress = (cfg.outfit === 'elegant' || cfg.outfit === 'dress' || cfg.outfit === 'gown') && female;
  if (isDress) {
    const wide = cfg.outfit === 'gown' ? 0.5 : cfg.outfit === 'dress' ? 0.42 : 0.33;
    const lng = cfg.outfit === 'gown' ? 0.78 : cfg.outfit === 'dress' ? 0.62 : 0.55;
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(wide, lng, 18, 1, true), new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.45, side: THREE.DoubleSide }));
    skirt.position.set(0, 0.72, 0); rig.add(skirt);
    addCyl(rig, 0.14, wide * 0.85, 0.06, accentMat, 0, 0.46, 0);
    if (cfg.outfit === 'gown') {
      const train = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.5, 14, 1, true), new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.5, side: THREE.DoubleSide }));
      train.position.set(0, 0.5, -0.28); train.rotation.x = 0.35; rig.add(train);
    }
  }
  /* hips */
  addSphere(rig, 0.15, pantsMat, 0, 0.84, 0).scale.set(1, 0.55, 0.78);
  if (!isDress) addCyl(rig, 0.172, 0.158, 0.1, pantsMat, 0, 0.85, 0, 14).scale.z = 0.8;

  /* ---------- torso ---------- */
  const torso = new THREE.Group();
  rig.add(torso);
  const torsoMesh = addCyl(torso, 0.185, 0.155, 0.46, clothMat, 0, 1.06, 0, 14);
  torsoMesh.scale.z = 0.72;
  addSphere(torso, 0.19, clothMat, 0, 1.25, 0).scale.set(1, 0.55, 0.72);
  /* neckline / belly accent */
  addBox(torso, 0.13, 0.05, 0.06, bellyMat, 0, 1.3, 0.11);
  if (cfg.outfit !== 'astronaut') addCyl(torso, 0.1, 0.105, 0.045, accentMat, 0, 1.325, 0, 12).scale.z = 0.78;
  if (isHybrid) {
    addSphere(torso, 0.11, bellyMat, 0, 1.0, 0.075).scale.set(1, 1.1, 0.35);
  }
  /* outfit details */
  if (cfg.outfit === 'futuristic') {
    addBox(torso, 0.2, 0.012, 0.02, glowMat, 0, 1.18, 0.145);
    addBox(torso, 0.012, 0.22, 0.02, glowMat, 0.08, 1.07, 0.14);
    addBox(torso, 0.012, 0.22, 0.02, glowMat, -0.08, 1.07, 0.14);
    addCyl(torso, 0.17, 0.17, 0.09, accentMat, 0, 0.85, 0).scale.z = 0.72;
    addBox(torso, 0.2, 0.03, 0.02, accentMat, 0, 1.31, 0.13);
  } else if (cfg.outfit === 'astronaut') {
    torsoMesh.scale.set(1.18, 1, 0.85);
    addBox(torso, 0.34, 0.2, 0.18, newMat(0xdfe4ee), 0, 1.16, -0.11);
    addBox(torso, 0.22, 0.06, 0.05, accentMat, 0, 1.2, 0.16);
    addSphere(torso, 0.055, glowMat, 0.08, 1.11, 0.16);
    addSphere(torso, 0.035, glowMat, -0.04, 1.2, 0.16);
  } else if (cfg.outfit === 'explorer') {
    addBox(torso, 0.36, 0.3, 0.05, newMat(0x9a8065), 0, 1.06, 0.0).scale.z = 0.9;
    addBox(torso, 0.13, 0.16, 0.03, clothDark, 0.09, 1.07, 0.15);
    addBox(torso, 0.13, 0.16, 0.03, clothDark, -0.09, 1.07, 0.15);
    addCyl(torso, 0.19, 0.19, 0.08, accentMat, 0, 0.84, 0).scale.z = 0.75;
    const scarf = addCyl(torso, 0.13, 0.16, 0.14, newMat(0xd9c4a3), 0, 1.32, 0);
    scarf.scale.z = 0.8;
  } else if (cfg.outfit === 'fantasy') {
    addBox(torso, 0.2, 0.02, 0.02, glowMat, 0, 1.22, 0.145);
    const cape = addBox(rig, 0.5, 0.85, 0.03, newMat(new THREE.Color(outfitColor).multiplyScalar(0.5)), 0, 0.95, -0.16);
    cape.rotation.x = 0.06;
    addBox(torso, 0.14, 0.1, 0.04, accentMat, 0, 1.31, 0.14);
    addSphere(torso, 0.035, glowMat, 0, 1.34, 0.16);
  } else if (cfg.outfit === 'elegant' || cfg.outfit === 'dress' || cfg.outfit === 'gown') {
    addBox(torso, 0.03, 0.3, 0.02, accentMat, 0, 1.1, 0.15);
    addCyl(torso, 0.19, 0.19, 0.07, accentMat, 0, 0.87, 0).scale.z = 0.75;
    addSphere(torso, 0.04, glowMat, 0, 1.31, 0.15);
  } else {
    /* casual */
    const emblem = addBox(torso, 0.075, 0.075, 0.02, accentMat, 0, 1.11, 0.148);
    emblem.rotation.z = Math.PI / 4;
    addBox(torso, 0.2, 0.018, 0.02, accentMat, 0, 0.9, 0.145);
    addBox(torso, 0.16, 0.05, 0.12, newMat(0xe9dfc9, { roughness: 0.7 }), 0, 1.325, -0.01);
  }

  /* ---------- arms ---------- */
  const arms = {};
  const sleeveMat = isDress ? skinMat : clothMat;
  ['L', 'R'].forEach((side) => {
    const s = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(0.222 * s, 1.3, 0);
    rig.add(shoulder);
    addSphere(shoulder, 0.078, clothMat, 0, -0.015, 0);
    addCyl(shoulder, 0.055, 0.05, 0.26, sleeveMat, 0, -0.15, 0);
    addCyl(shoulder, 0.047, 0.042, 0.24, skinMat, 0, -0.39, 0);
    const hand = addSphere(shoulder, 0.055, skinMat, 0, -0.53, 0);
    hand.scale.set(0.85, 1, 0.7);
    if (cfg.outfit === 'astronaut') {
      addCyl(shoulder, 0.07, 0.07, 0.06, newMat(0xdfe4ee), 0, -0.3, 0);
    }
    if (isHybrid && cfg.fins) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 4), wingMat);
      fin.position.set(0.055 * s, -0.4, 0);
      fin.rotation.z = -0.9 * s;
      shoulder.add(fin);
    }
    if (cfg.outfit !== 'elegant') addCyl(shoulder, 0.052, 0.052, 0.028, accentMat, 0, -0.455, 0, 10);
    /* thumb so the hands read as hands */
    const thumb = addSphere(shoulder, 0.022, skinMat, 0.045 * s, -0.535, 0.018, 8);
    thumb.scale.set(0.8, 1, 0.8);
    if (isHybrid) {
      for (let c = 0; c < 3; c++) {
        const claw = addMesh(shoulder, new THREE.ConeGeometry(0.007, 0.026, 4), accentMat, (c - 1) * 0.018, -0.578, 0.02);
        claw.rotation.x = Math.PI;
      }
    }
    arms[side] = shoulder;
  });

  /* ---------- head ---------- */
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.38, 0);
  rig.add(headPivot);
  addCyl(headPivot, 0.06, 0.07, 0.12, skinMat, 0, 0.03, 0);
  const head = new THREE.Group();
  headPivot.add(head);
  const faceScale = cfg.faceShape === 'round' ? [1.06, 0.98, 1] : cfg.faceShape === 'heart' ? [1.02, 1, 0.98] : cfg.faceShape === 'angular' ? [0.97, 1.05, 0.98] : [1, 1.03, 1];
  const headMesh = addSphere(head, 0.198, skinMat, 0, 0.19, 0, 22);
  headMesh.scale.set(faceScale[0], faceScale[1], faceScale[2] * 0.95);
  head.scale.setScalar(chibi ? 1.6 : 1.1);
  /* front surface of the head ellipsoid: keeps face features in front for every face shape */
  const headRx = 0.198 * faceScale[0], headRy = 0.198 * faceScale[1], headRz = 0.198 * faceScale[2] * 0.95;
  const headSurfaceZ = (x, y) => {
    const nx = x / headRx, ny = (y - 0.19) / headRy;
    return headRz * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  };
  const FACE_LIFT = 0.004;
  if (!isHybrid) {
    /* human ears + optional earrings */
    [-1, 1].forEach((s) => {
      const ear = addSphere(head, 0.05, skinMat, 0.192 * s, 0.185, -0.005, 12);
      ear.scale.set(0.5, 0.85, 0.66);
      const inner = addSphere(head, 0.025, newMat(0xd99a92, { roughness: 0.8 }), 0.198 * s, 0.185, 0.018, 10);
      inner.scale.set(0.5, 0.8, 0.4);
      if (cfg.accessory === 'jewelry') addSphere(head, 0.012, glowMat, 0.197 * s, 0.152, 0.004, 8);
    });
  }
  if (isHybrid) {
    /* muzzle / fur mask */
    addSphere(head, 0.11, bellyMat, 0, 0.115, 0.13).scale.set(1, 0.8, 0.6);
    addSphere(head, 0.03, darkMat, 0, 0.14, 0.225).scale.set(1.2, 0.8, 0.8);
    /* cheek fur tufts */
    [-1, 1].forEach((s) => {
      const tuft = addMesh(head, new THREE.ConeGeometry(0.038, 0.11, 4), skinMat, 0.165 * s, 0.12, 0.075);
      tuft.rotation.z = s * 1.15;
      tuft.rotation.x = -0.25;
      const tuft2 = addMesh(head, new THREE.ConeGeometry(0.024, 0.07, 4), bellyMat, 0.155 * s, 0.075, 0.105);
      tuft2.rotation.z = s * 1.3;
    });
  }
  /* Sakura flat anime face — one curved plane with painted eyes (SSS style) */
  const eyes = new THREE.Group();
  head.add(eyes);
  const faceMatFlat = sakuraFaceMat(cfg);
  /* curved face patch that hugs the head surface, so round / oval / heart / angular heads never cover the eyes */
  const FACE_SIZE = 0.34, FACE_Y = 0.185;
  const faceGeo = new THREE.PlaneGeometry(FACE_SIZE, FACE_SIZE, 16, 16);
  const facePos = faceGeo.attributes.position;
  for (let i = 0; i < facePos.count; i++) {
    const fx = facePos.getX(i), fy = FACE_Y + facePos.getY(i);
    facePos.setZ(i, headSurfaceZ(fx, fy) + FACE_LIFT);
  }
  facePos.needsUpdate = true;
  faceGeo.computeBoundingSphere();
  const facePlane = new THREE.Mesh(faceGeo, faceMatFlat);
  facePlane.position.set(0, FACE_Y, 0);
  head.add(facePlane);
  const mouth = new THREE.Group(); mouth.position.set(0, 0.1, 0.18); head.add(mouth);
  /* freckles and a small face mark */
  if (cfg.freckles) {
    const fMat = newMat(isHybrid ? 0xf3e2cf : 0xb9826a, { roughness: 0.85 });
    [[0.1, 0.178, 0.165], [0.125, 0.168, 0.155], [0.085, 0.158, 0.172], [0.145, 0.185, 0.14],
     [-0.1, 0.178, 0.165], [-0.125, 0.168, 0.155], [-0.085, 0.158, 0.172], [-0.145, 0.185, 0.14],
     [0, 0.163, 0.196], [0.03, 0.158, 0.192], [-0.03, 0.158, 0.192]].forEach(([x, y, z]) => {
      addSphere(head, 0.0065, fMat, x, y, headSurfaceZ(x, y) + FACE_LIFT + 0.001, 6);
    });
  }
  if (cfg.faceMark === 'star') {
    addMesh(head, new THREE.OctahedronGeometry(0.024), glowMat, 0.135, 0.262, headSurfaceZ(0.135, 0.262) + FACE_LIFT + 0.001).scale.set(1, 1, 0.4);
  } else if (cfg.faceMark === 'moon') {
    const moon = addMesh(head, new THREE.TorusGeometry(0.024, 0.007, 5, 12, Math.PI * 1.4), accentMat, -0.135, 0.262, headSurfaceZ(-0.135, 0.262) + FACE_LIFT + 0.001);
    moon.rotation.z = -0.7;
  }

  /* ---------- human hair ---------- */
  const hairParts = [];
  if (!isHybrid) {
    const style = ['sakura','butterfly','wolfcut','hime','sidetail'].includes(cfg.hairStyle) ? 'long' : (cfg.hairStyle || 'short');
    const cap = addSphere(head, 0.203, hairMat, 0, 0.245, -0.035, 20);
    cap.scale.set(1.04, 0.8, 1.04);
    if (style !== 'buzz' && style !== 'bob') {
      const fringe = addSphere(head, 0.145, hairMat, 0, 0.305, 0.08, 16);
      fringe.scale.set(1.05, 0.34, 0.72);
    }
    if (style === 'buzz') {
      cap.scale.set(1.02, 0.55, 1.02);
    } else if (style === 'long') {
      addBox(head, 0.31, 0.46, 0.13, hairMat, 0, -0.02, -0.12);
      addBox(head, 0.07, 0.4, 0.12, hairMat, 0.16, 0.02, -0.02).rotation.z = 0.08;
      addBox(head, 0.07, 0.4, 0.12, hairMat, -0.16, 0.02, -0.02).rotation.z = -0.08;
    } else if (style === 'ponytail') {
      addSphere(head, 0.1, hairMat, 0, 0.15, -0.2);
      const tail = addBox(head, 0.1, 0.42, 0.1, hairMat, 0, -0.08, -0.24);
      tail.rotation.x = -0.28;
      hairParts.push(tail);
      addCyl(head, 0.045, 0.055, 0.07, accentMat, 0, 0.18, -0.2, 10);
    } else if (style === 'bun') {
      addSphere(head, 0.105, hairMat, 0, 0.35, -0.12);
      addCyl(head, 0.075, 0.075, 0.03, accentMat, 0, 0.33, -0.12, 12).rotation.x = 1.4;
      addSphere(head, 0.05, hairMat, 0, 0.31, -0.04);
    } else if (style === 'bob') {
      addBox(head, 0.32, 0.34, 0.16, hairMat, 0, 0.06, -0.13);
      addBox(head, 0.085, 0.28, 0.16, hairMat, 0.155, 0.1, -0.04);
      addBox(head, 0.085, 0.28, 0.16, hairMat, -0.155, 0.1, -0.04);
      const fr = addSphere(head, 0.15, hairMat, 0, 0.3, 0.075, 16);
      fr.scale.set(1.02, 0.32, 0.7);
    } else if (style === 'twin') {
      addSphere(head, 0.085, hairMat, 0.185, 0.26, -0.02);
      addSphere(head, 0.085, hairMat, -0.185, 0.26, -0.02);
      const t1 = addBox(head, 0.085, 0.42, 0.085, hairMat, 0.2, -0.01, -0.06);
      const t2 = addBox(head, 0.085, 0.42, 0.085, hairMat, -0.2, -0.01, -0.06);
      t1.rotation.z = -0.1; t2.rotation.z = 0.1;
      hairParts.push(t1, t2);
    } else if (style === 'curly') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        addSphere(head, 0.072, hairMat, Math.cos(a) * 0.15, 0.3 + Math.sin(a * 2) * 0.025, Math.sin(a) * 0.13 - 0.04, 10);
      }
      addSphere(head, 0.1, hairMat, 0, 0.34, -0.08);
    } else if (style === 'wavy') {
      addSphere(head, 0.16, hairMat, 0, 0.17, -0.13, 16).scale.set(1.15, 0.95, 0.55);
      addSphere(head, 0.125, hairMat, 0.085, 0.02, -0.155, 14).scale.set(0.9, 1.2, 0.6);
      addSphere(head, 0.125, hairMat, -0.085, 0.02, -0.155, 14).scale.set(0.9, 1.2, 0.6);
      addSphere(head, 0.09, hairMat, 0.16, 0.1, -0.06, 12).scale.set(0.55, 1.35, 0.6);
      addSphere(head, 0.09, hairMat, -0.16, 0.1, -0.06, 12).scale.set(0.55, 1.35, 0.6);
      const waveFringe = addSphere(head, 0.15, hairMat, 0.03, 0.292, 0.082, 16);
      waveFringe.scale.set(1.05, 0.4, 0.76);
      waveFringe.rotation.z = 0.12;
    } else if (style === 'braid') {
      addSphere(head, 0.11, hairMat, 0.09, 0.06, -0.19, 12).scale.set(0.9, 1.2, 0.7);
      for (let i = 0; i < 5; i++) {
        const seg = addSphere(head, 0.062 - i * 0.007, hairMat, (i % 2 ? 0.012 : -0.012), -0.03 - i * 0.11, -0.215, 12);
        seg.scale.set(1, 1.25, 0.85);
      }
      addCyl(head, 0.03, 0.035, 0.03, accentMat, 0, -0.585, -0.215, 10).rotation.x = Math.PI / 2;
      const braidFringe = addSphere(head, 0.145, hairMat, -0.02, 0.29, 0.088, 16);
      braidFringe.scale.set(1.02, 0.38, 0.74);
    } else if (style === 'spacebuns') {
      addSphere(head, 0.078, hairMat, 0.155, 0.365, -0.02, 14);
      addSphere(head, 0.078, hairMat, -0.155, 0.365, -0.02, 14);
      addCyl(head, 0.045, 0.045, 0.022, glowMat, 0.155, 0.315, -0.02, 12).rotation.x = Math.PI / 2;
      addCyl(head, 0.045, 0.045, 0.022, glowMat, -0.155, 0.315, -0.02, 12).rotation.x = Math.PI / 2;
      const bunFringe = addSphere(head, 0.15, hairMat, 0, 0.292, 0.082, 16);
      bunFringe.scale.set(1.04, 0.38, 0.76);
    } else if (style === 'sweep') {
      const sweep = addSphere(head, 0.16, hairMat, 0.055, 0.295, 0.08, 16);
      sweep.scale.set(1.15, 0.42, 0.8);
      sweep.rotation.z = -0.35;
      const sideLock = addBox(head, 0.078, 0.26, 0.11, hairMat, -0.182, 0.13, -0.02);
      sideLock.rotation.z = 0.18;
      addSphere(head, 0.075, hairMat, -0.175, 0.25, 0.0, 12).scale.set(0.8, 0.7, 0.8);
      addSphere(head, 0.05, hairMat, -0.195, 0.015, -0.01, 10).scale.set(0.7, 1.1, 0.8);
    }
    if (hairParts.length) hairParts.forEach((p) => { p.userData.baseRotZ = p.rotation.z; });
  }

  /* ---------- hybrid ears / horns ---------- */
  const ears = [];
  if (isHybrid) {
    const earStyle = cfg.earStyle || 'pointed';
    [-1, 1].forEach((s) => {
      const ear = new THREE.Group();
      ear.position.set(0.12 * s, 0.3, -0.01);
      head.add(ear);
      let h = 0.2, r = 0.07, shape = 'cone';
      if (earStyle === 'long') { h = 0.4; r = 0.062; shape = 'long'; ear.rotation.z = -0.16 * s; }
      else if (earStyle === 'cat') { h = 0.18; r = 0.085; ear.rotation.z = -0.2 * s; }
      else if (earStyle === 'wolf') { h = 0.16; r = 0.08; ear.rotation.z = -0.55 * s; }
      else if (earStyle === 'fin') { h = 0.24; r = 0.09; shape = 'fin'; ear.rotation.z = -0.6 * s; }
      else ear.rotation.z = -0.15 * s;
      if (shape === 'fin') {
        const finGeo = new THREE.ConeGeometry(r, h, 3);
        const fin = addMesh(ear, finGeo, wingMat, 0, h * 0.4, 0);
        fin.scale.z = 0.25;
      } else {
        if (shape === 'long') {
          addCyl(ear, r * 0.55, r, h, skinMat, 0, h * 0.42, 0, 8);
        } else {
          // rounded, non-pointy ear
          const eb = addSphere(ear, r, skinMat, 0, h * 0.42, 0, 12);
          eb.scale.set(0.72, 1.18, 0.62);
        }
        addCyl(ear, 0.006, r * 0.6, h * 0.72, bellyMat, 0, h * 0.4, 0.012, 8).scale.z = 0.5;
      }
      ear.userData.side = s;
      ears.push(ear);
    });
    if (cfg.horns > 0) {
      const count = cfg.horns;
      const spots = count === 4 ? [[-0.1, 0.34, -0.06], [0.1, 0.34, -0.06], [-0.16, 0.28, -0.1], [0.16, 0.28, -0.1]] : [[-0.09, 0.38, -0.04], [0.09, 0.38, -0.04]];
      spots.forEach(([x, y, z]) => {
        const horn = new THREE.Group();
        horn.position.set(x, y, z);
        head.add(horn);
        const h = 0.2 + Math.random() * 0.08;
        // rounded horn (no sharp tip)
        const cap = new THREE.CapsuleGeometry(0.032, h * 0.7, 6, 10);
        addMesh(horn, cap, glowMat, 0, h * 0.45, 0);
        const cap2 = new THREE.CapsuleGeometry(0.016, h * 0.35, 6, 8);
        addMesh(horn, cap2, accentMat, 0, h * 0.85, 0);
        horn.rotation.z = -x * 1.6;
        horn.rotation.x = -0.16;
      });
    }
  }

  /* ---------- tails ---------- */
  const tails = [];
  if (isHybrid && cfg.tailType !== 'none') {
    const count = cfg.tailCount || 1;
    for (let i = 0; i < count; i++) {
      const tailRoot = new THREE.Group();
      tailRoot.position.set((i === 0 ? 0.09 : i === 1 ? -0.09 : 0), 0.85, -0.13);
      tailRoot.rotation.x = -0.5;
      rig.add(tailRoot);
      const type = cfg.tailType;
      const segs = [];
      let parent = tailRoot;
      const n = type === 'long' ? 6 : 4;
      for (let k = 0; k < n; k++) {
        const seg = new THREE.Group();
        seg.position.set(0, k === 0 ? 0 : 0.14, k === 0 ? 0 : -0.015);
        parent.add(seg);
        let r = 0.075 - k * 0.008;
        if (type === 'fluffy') r = 0.1 - Math.abs(k - 1.2) * 0.02;
        if (type === 'long') r = 0.075 - k * 0.006;
        if (type === 'glow') r = 0.06 - k * 0.006;
        const m = addSphere(seg, Math.max(0.025, r), type === 'glow' ? glowMat : skinMat, 0, 0.08, 0, 14);
        m.scale.set(1, 1.15, 1);
        if (type === 'fin') {
          const fin = addMesh(seg, new THREE.ConeGeometry(0.16, 0.2, 3), wingMat, 0, 0.13, 0);
          fin.scale.z = 0.25;
          fin.rotation.y = Math.PI / 2;
        }
        if (type === 'long' && k > 1) {
          addMesh(seg, new THREE.ConeGeometry(0.03, 0.08, 4), glowMat, 0, 0.16, 0.02);
        }
        segs.push(seg);
        parent = seg;
      }
      if (type === 'fluffy') {
        addSphere(parent, 0.09, bellyMat, 0, 0.12, 0).scale.set(1, 1.3, 1);
      }
      if (count === 2) tailRoot.rotation.z = i === 0 ? 0.3 : -0.3;
      tails.push({ root: tailRoot, segs });
    }
  }

  /* ---------- wings ---------- */
  const wings = [];
  if (isHybrid && cfg.wings) {
    [-1, 1].forEach((s) => {
      const wing = new THREE.Group();
      wing.position.set(0.1 * s, 1.14, -0.15);
      rig.add(wing);
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.45 * s, 0.35, 0.62 * s, 0.02);
      shape.quadraticCurveTo(0.5 * s, -0.18, 0.34 * s, -0.22);
      shape.quadraticCurveTo(0.18 * s, -0.12, 0, 0);
      const geo = new THREE.ShapeGeometry(shape);
      const wm = new THREE.Mesh(geo, wingMat);
      wm.rotation.y = s * 0.4;
      wing.add(wm);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.8 }));
      edge.rotation.y = s * 0.4;
      wing.add(edge);
      addSphere(wing, 0.025, glowMat, 0, 0, 0);
      wings.push(wing);
    });
  }

  /* ---------- cosmic pattern + ornaments ---------- */
  const effectMats = [glowMat];
  if (isHybrid && cfg.pattern) {
    const dotGeo = new THREE.SphereGeometry(0.008, 6, 6);
    const dotMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xfff3d0, emissiveIntensity: 1.3 });
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, y = 0.85 + Math.random() * 0.55;
      const m = new THREE.Mesh(dotGeo, dotMat);
      const rad = 0.135 * (1 - Math.abs(y - 1.1) * 0.4);
      m.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad * 0.7);
      rig.add(m);
    }
    /* nebula gradient patch */
    const smear = addSphere(rig, 0.19, new THREE.MeshBasicMaterial({ color: 0x8f7bd6, transparent: true, opacity: 0.14 }), 0.05, 1.1, 0.02, 12);
    smear.scale.set(1.0, 1.2, 0.9);
    effectMats.push(dotMat);
  }
  if (isHybrid && cfg.ornament) {
    const ornGeo = new THREE.OctahedronGeometry(0.035);
    [[0.2, 1.34], [-0.2, 1.34], [0, 0.88]].forEach(([x, y]) => {
      const o = new THREE.Mesh(ornGeo, glowMat);
      o.position.set(x, y, 0.09);
      rig.add(o);
    });
    addMesh(rig, new THREE.TorusGeometry(0.14, 0.008, 4, 18), accentMat, 0, 1.32, 0).rotation.x = Math.PI / 2;
  }

  /* ---------- accessories ---------- */
  const acc = cfg.accessory;
  if (acc === 'glasses' || acc === 'headphones' || acc === 'bag' || acc === 'hat' || acc === 'jewelry' || acc === 'wings' || acc === 'horns_crystal') {
    if (acc === 'glasses') {
      const gg = new THREE.Group(); head.add(gg);
      [-1, 1].forEach((s) => {
        const lens = addMesh(gg, new THREE.TorusGeometry(0.058, 0.007, 6, 18), accentMat, 0.077 * s, 0.215, 0.185);
        lens.rotation.x = 0.02;
        addMesh(gg, new THREE.CircleGeometry(0.052, 16), new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.22 }), 0.077 * s, 0.215, 0.184);
      });
      addBox(gg, 0.05, 0.012, 0.012, accentMat, 0, 0.22, 0.19);
    }
    if (acc === 'headphones') {
      const hp = new THREE.Group(); head.add(hp);
      const band = addMesh(hp, new THREE.TorusGeometry(0.2, 0.016, 6, 24, Math.PI), accentMat, 0, 0.24, -0.01);
      band.rotation.z = 0;
      [-1, 1].forEach((s) => {
        addCyl(hp, 0.055, 0.055, 0.045, clothDark, 0.195 * s, 0.19, 0, 14).rotation.z = Math.PI / 2;
        addCyl(hp, 0.038, 0.038, 0.05, glowMat, 0.212 * s, 0.19, 0, 14).rotation.z = Math.PI / 2;
      });
    }
    if (acc === 'bag') {
      addBox(rig, 0.26, 0.3, 0.14, newMat(0x9a8065), 0, 1.1, -0.2);
      addBox(rig, 0.05, 0.55, 0.02, accentMat, 0.11, 1.15, 0.13).rotation.z = 0.12;
      addBox(rig, 0.05, 0.55, 0.02, accentMat, -0.11, 1.15, 0.13).rotation.z = -0.12;
      addBox(rig, 0.1, 0.08, 0.03, glowMat, 0, 1.1, -0.13);
    }
    if (acc === 'hat') {
      const hat = new THREE.Group(); head.add(hat);
      addCyl(hat, 0.3, 0.3, 0.02, clothDark, 0, 0.36, 0, 20);
      addCyl(hat, 0.16, 0.18, 0.18, clothMat, 0, 0.45, 0, 18);
      addCyl(hat, 0.17, 0.17, 0.03, accentMat, 0, 0.38, 0, 18);
      addMesh(hat, new THREE.ConeGeometry(0.03, 0.09, 5), glowMat, 0, 0.4, 0.17).rotation.x = 1.4;
    }
    if (acc === 'jewelry') {
      addMesh(rig, new THREE.TorusGeometry(0.1, 0.008, 5, 20), accentMat, 0, 1.34, 0.05).rotation.x = 0.35;
      addMesh(rig, new THREE.OctahedronGeometry(0.03), glowMat, 0, 1.27, 0.13);
    }
  } else if (isHybrid && (cfg.wings || cfg.horns > 0)) {
    /* hybrid already has these parts */
  } else if (!isHybrid && !acc) {
    /* default small pendant */
    addMesh(rig, new THREE.OctahedronGeometry(0.018), accentMat, 0, 1.28, 0.13);
  }

  /* name plate is handled by world/main (sprite), keep char clean */
  root.userData.type = cfg.type;
  root.userData.height = 1.78 * (chibi ? bodyH : heightScale);

  /* ---------------- animation ---------------- */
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

    /* hybrid life */
    ears.forEach((ear, i) => {
      ear.rotation.x = Math.sin(t * 2.2 + i) * 0.08 - (anim === 'jump' ? 0.18 : 0);
    });
    tails.forEach((tl, i) => {
      tl.root.rotation.z = Math.sin(t * 1.8 + i) * 0.22;
      tl.segs.forEach((s, k) => {
        s.rotation.z = Math.sin(t * 2.2 + k * 0.6 + i) * 0.14;
        s.rotation.x = Math.cos(t * 1.9 + k * 0.5) * 0.09;
      });
    });
    wings.forEach((w, i) => {
      const s = i === 0 ? 1 : -1;
      const flap = anim === 'jump' ? 0.5 : anim === 'run' ? 0.35 : 0.16;
      w.rotation.z = s * (0.1 + Math.sin(t * (anim === 'jump' ? 8 : 2.4) + i) * flap);
      w.rotation.y = s * (0.2 + Math.sin(t * 2.1 + i) * 0.1);
    });
    glowMat.emissiveIntensity = 1.1 + Math.sin(t * 2.5) * 0.35;
    wingMat.emissiveIntensity = 0.7 + Math.sin(t * 2 + 1) * 0.3;

    /* blink, wink and laugh squint */
    blinkTimer -= dt;
    if (blinkTimer < 0) { blinkTimer = 2.5 + Math.random() * 4; }
    const blink = blinkTimer < 0.12 ? 0.15 : 1;
    const laughSquint = anim === 'idle' && cfg.expression === 'laugh' ? 0.72 : 1;
    const blinkSquash = blink < 1 ? 0.86 : cfg.expression === 'laugh' && anim === 'idle' ? 0.93 : 1;
    facePlane.scale.y = lerp(facePlane.scale.y, blinkSquash, 0.45);
    if (hairParts.length) hairParts.forEach((p) => { p.rotation.z = (p.userData.baseRotZ || 0) + Math.sin(t * 2) * 0.04; });
  }

  return {
    group: root,
    config: cfg,
    parts: { rig, torso, arms, legs, headPivot },
    /* first-person VR: the head, chest and hip shell are hidden so the
       player sees their own hands and feet from inside the avatar */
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

/* ============================================================
   Roh Bulan — floating jellyfish spirit (spirit type)
   ============================================================ */

let spiritGlowTex = null;
function spiritGlowTexture() {
  if (spiritGlowTex) return spiritGlowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,0.95)');
  rg.addColorStop(0.35, 'rgba(190,235,255,0.42)');
  rg.addColorStop(1, 'rgba(160,210,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  spiritGlowTex = new THREE.CanvasTexture(c);
  return spiritGlowTex;
}

/* Flat petal silhouette, used for the skirt rings. */
function makePetalGeometry(w = 0.115, h = 0.52) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w, -h * 0.22, w * 0.92, -h * 0.72, 0, -h);
  s.bezierCurveTo(-w * 0.92, -h * 0.72, -w, -h * 0.22, 0, 0);
  return new THREE.ShapeGeometry(s, 14);
}

/* Crescent moon made from a thick open ring band. */
function makeCrescentGeometry(r = 0.1, inner = 0.62, start = 0.22, sweep = 1.55) {
  const geo = new THREE.RingGeometry(r * inner, r, 30, 1, Math.PI * start, Math.PI * sweep);
  geo.scale(1, 1.12, 1);
  return geo;
}

function createSpirit(cfg) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.position.y = 0.3;
  rig.scale.setScalar(0.78);
  root.add(rig);

  const bodyBase = col(COSMIC_COLORS, cfg.furColor, 0xa8c3d9);
  const petalBase = col(COSMIC_COLORS, cfg.bellyColor, 0x8f7bd6);
  const moonCol = col(COSMIC_COLORS, cfg.accentColor, 0xe8c46a);
  const eyeCol = col(EYE_COLORS, cfg.eyeColor, 0xdfe9ff);

  const bodyCol = new THREE.Color(bodyBase).lerp(new THREE.Color(0x4cc2ff), 0.58);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyCol, emissive: bodyCol, emissiveIntensity: 0.95,
    transparent: true, opacity: 0.92, roughness: 0.28, metalness: 0.08, side: THREE.DoubleSide
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xe6f7ff, transparent: true, opacity: 0.18 });
  const petalMat = new THREE.MeshStandardMaterial({
    color: petalBase, emissive: petalBase, emissiveIntensity: 0.5,
    transparent: true, opacity: 0.93, roughness: 0.45, metalness: 0.05, side: THREE.DoubleSide
  });
  const petalDeep = petalMat.clone();
  petalDeep.color = new THREE.Color(petalBase).multiplyScalar(0.72);
  petalDeep.emissive = new THREE.Color(petalBase).multiplyScalar(0.7);
  petalDeep.emissiveIntensity = 0.6;
  const moonMat = new THREE.MeshStandardMaterial({
    color: moonCol, emissive: moonCol, emissiveIntensity: 1.0, roughness: 0.25, metalness: 0.6, side: THREE.DoubleSide
  });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x4a4166, roughness: 0.55 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xf3a6c8, transparent: true, opacity: 0.5 });
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfdfbff, transparent: true, opacity: 0.95 });

  /* ---------- head dome ---------- */
  const head = new THREE.Group();
  head.position.y = 1.36;
  rig.add(head);
  const domeMat = bodyMat.clone();
  addSphere(head, 0.42, domeMat, 0, 0, 0, 28).scale.set(1, 1.03, 0.98);

  /* closed, gentle eyes */
  [-1, 1].forEach((s) => {
    const eye = addMesh(head, new THREE.TorusGeometry(0.075, 0.011, 6, 18, Math.PI), faceMat, 0.15 * s, 0.02, 0.365);
    eye.rotation.y = -0.26 * s;
    eye.scale.set(1, 0.8, 1);
    const lash = addMesh(head, new THREE.ConeGeometry(0.017, 0.062, 4), faceMat, 0.225 * s, 0.035, 0.35);
    lash.rotation.z = s * 1.0;
  });

  /* soft smile */
  const mouth = addMesh(head, new THREE.TorusGeometry(0.038, 0.008, 5, 12, Math.PI), faceMat, 0, -0.15, 0.372);
  mouth.rotation.z = Math.PI;

  /* blush */
  [-1, 1].forEach((s) => {
    addSphere(head, 0.055, blushMat, 0.225 * s, -0.075, 0.325, 10).scale.set(1, 0.7, 0.3);
  });

  /* forehead mark */
  const markY = 0.245;
  const markPivot = new THREE.Group();
  markPivot.position.set(0, markY, 0.365);
  head.add(markPivot);
  if (cfg.faceMark === 'moon') {
    const cr = addMesh(markPivot, makeCrescentGeometry(0.125, 0.58, 0.2, 1.5), moonMat, 0, 0, 0.012);
    cr.rotation.z = -0.5;
    cr.material = moonMat.clone();
    cr.material.color = new THREE.Color(0xffd15c);
    cr.material.emissive = new THREE.Color(0xffab24);
    cr.material.emissiveIntensity = 1.1;
    cr.material.roughness = 0.35;
  } else if (cfg.faceMark === 'star') {
    const st = addMesh(markPivot, new THREE.OctahedronGeometry(0.085, 0), moonMat, 0, 0, 0);
    st.scale.set(0.6, 1, 0.25);
  }

  /* collar + moon clasp */
  addMesh(rig, new THREE.TorusGeometry(0.235, 0.026, 6, 26), moonMat, 0, 0.95, 0).rotation.x = Math.PI / 2;
  addMesh(rig, makeCrescentGeometry(0.06, 0.5, 0.2, 1.5), moonMat, 0, 0.95, 0.235);

  /* ---------- petal skirt ---------- */
  const petalGeo = makePetalGeometry(0.16, 0.55);
  const petals = [];
  addCyl(rig, 0.28, 0.19, 0.22, petalDeep, 0, 1.02, 0, 20);
  [
    { n: 10, y: 1.0, r: 0.14, tilt: -0.44, len: 1.0, mat: petalMat, off: 0 },
    { n: 7, y: 1.06, r: 0.1, tilt: -0.24, len: 0.82, mat: petalDeep, off: 0.32 }
  ].forEach((L, li) => {
    for (let i = 0; i < L.n; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = (i / L.n) * Math.PI * 2 + L.off;
      rig.add(pivot);
      const m = new THREE.Mesh(petalGeo, L.mat);
      m.position.set(0, L.y, L.r);
      m.rotation.x = L.tilt;
      m.rotation.z = (i % 2 ? 1 : -1) * 0.05;
      m.scale.setScalar(L.len);
      m.castShadow = true;
      pivot.add(m);
      petals.push({ mesh: m, pivot, layer: li, phase: i * 0.7 });
    }
  });

  /* ---------- ribbon tentacles ---------- */
  const tentacles = [];
  const tentMat = bodyMat.clone();
  tentMat.opacity = 0.78;
  const tentMat2 = petalMat.clone();
  tentMat2.opacity = 0.72;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.31;
    const near = Math.cos(a) > 0.1;
    const rx = Math.cos(a), rz = Math.sin(a);
    const rootR = 0.21;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(rx * 0.12, -0.24, rz * 0.12),
      new THREE.Vector3(rx * 0.06, -0.5, rz * 0.06),
      new THREE.Vector3(rx * 0.16, -0.74, rz * 0.16),
      new THREE.Vector3(rx * 0.1, -0.98, rz * 0.1)
    ];
    const group = new THREE.Group();
    group.position.set(rx * rootR, 0.98, rz * rootR);
    const tube = new THREE.Mesh(
      ribbonGeometry(pts, { segments: 20, width: near ? 0.1 : 0.082, twist: i * 0.4 }),
      near ? tentMat : tentMat2
    );
    tube.castShadow = true;
    group.add(tube);
    rig.add(group);
    tentacles.push({ group, tube, phase: i * 0.6, speed: 1 + (i % 3) * 0.12 });
  }

  /* ---------- halo, aura, sparkles ---------- */
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xd9c8ff, emissive: 0xb9a0ff, emissiveIntensity: 1.5,
    roughness: 0.25, transparent: true, opacity: 0.9
  });
  const halo = addMesh(rig, new THREE.TorusGeometry(0.5, 0.016, 8, 56), haloMat, 0, 1.78, -0.2);
  halo.rotation.x = 1.32;

  const auraMat = new THREE.SpriteMaterial({
    map: spiritGlowTexture(), color: new THREE.Color(0x9fd8ff),
    transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const aura = new THREE.Sprite(auraMat);
  aura.position.set(0, 1.15, 0);
  aura.scale.set(2.2, 2.5, 1);
  rig.add(aura);

  /* sparkle trail shed while walking/running (world space, fades out) */
  const trail = [];
  const trailGeo = new THREE.OctahedronGeometry(0.05, 0);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe9b8 : 0xbfe6ff, transparent: true, opacity: 0 }));
    m.visible = false;
    m.userData.life = 0;
    root.add(m);
    trail.push(m);
  }
  let trailIdx = 0, trailAcc = 0;

  const stars = [];
  const starGeo = new THREE.OctahedronGeometry(0.026, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.8;
    const st = addMesh(rig, starGeo, starMat, Math.cos(a) * 0.62, 0.55 + (i % 4) * 0.32, Math.sin(a) * 0.5);
    st.scale.set(0.6, 1, 0.6);
    stars.push(st);
  }

  /* ---------- animation ---------- */
  let t = Math.random() * 10;
  let emoteT = 0;

  function setPose(dt, st) {
    const anim = st.anim || 'idle';
    const ease = (cur, tg, k) => lerp(cur, tg, clamp(dt * k, 0, 1));
    let bob = 0.3 + Math.sin(t * 1.5) * 0.07;
    trailAcc += dt;
    const moving = anim === 'walk' || anim === 'run';
    if (moving && trailAcc > 0.07) {
      trailAcc = 0;
      const m = trail[trailIdx++ % trail.length];
      const wp = new THREE.Vector3();
      aura.getWorldPosition(wp);
      m.position.copy(wp);
      m.position.y -= 0.55;
      m.position.x += (Math.random() - 0.5) * 0.4;
      m.position.z += (Math.random() - 0.5) * 0.4;
      m.userData.life = 1;
      m.visible = true;
      m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    }
    trail.forEach((m) => {
      if (!m.visible) return;
      m.userData.life -= dt * 1.1;
      if (m.userData.life <= 0) { m.visible = false; m.material.opacity = 0; return; }
      m.material.opacity = m.userData.life * 0.95;
      m.position.y -= dt * 0.25;
      m.rotation.y += dt * 2;
      const sc = 0.6 + (1 - m.userData.life) * 0.8;
      m.scale.setScalar(sc);
    });
    let lean = 0, roll = 0, turnY = Math.sin(t * 0.6) * 0.14;
    if (anim === 'walk') { bob += Math.abs(Math.sin(t * 5)) * 0.05; lean = 0.05; }
    else if (anim === 'run') { bob += Math.abs(Math.sin(t * 8)) * 0.08; lean = 0.2; }
    else if (anim === 'jump') { bob += 0.3; lean = -0.08; }
    else if (anim === 'sit') { bob -= 0.3; }
    else if (anim === 'dance') { roll = Math.sin(t * 4) * 0.2; turnY = Math.sin(t * 2) * 0.4; bob += Math.abs(Math.sin(t * 4)) * 0.06; }
    else if (anim === 'wave') { roll = Math.sin(t * 6) * 0.12; }
    else if (anim === 'interact') { lean = 0.09; }

    rig.position.y = ease(rig.position.y, bob, 6);
    rig.rotation.x = ease(rig.rotation.x, lean, 6);
    rig.rotation.z = ease(rig.rotation.z, roll, 6);
    head.rotation.y = ease(head.rotation.y, turnY, 5);
    head.rotation.z = Math.sin(t * 1.2) * 0.035;

    tentacles.forEach((tn, i) => {
      tn.group.rotation.z = Math.sin(t * 1.5 * tn.speed + tn.phase) * 0.17;
      tn.group.rotation.x = Math.cos(t * 1.2 * tn.speed + tn.phase) * 0.12;
      tn.tube.rotation.y = Math.sin(t * 1.1 + tn.phase) * 0.2;
    });
    petals.forEach((pt) => {
      pt.pivot.rotation.y += Math.sin(t * 1.6 + pt.phase) * 0.0016;
      pt.mesh.rotation.z = (pt.layer % 2 ? -1 : 1) * 0.05 + Math.sin(t * 2.1 + pt.phase) * 0.05;
    });

    halo.rotation.z += dt * 0.35;
    halo.position.y = 1.72 + Math.sin(t * 1.5 + 0.6) * 0.03;
    auraMat.opacity = 0.3 + Math.sin(t * 1.6) * 0.06;
    stars.forEach((s, i) => {
      const k = 0.55 + Math.abs(Math.sin(t * 2.2 + i * 1.1)) * 0.75;
      s.scale.setScalar(k);
      s.scale.z = k * 0.7;
      s.rotation.y += dt * 0.8;
    });
    bodyMat.emissiveIntensity = 0.55 + Math.sin(t * 1.4) * 0.12;
    domeMat.emissiveIntensity = 0.5 + Math.sin(t * 1.4 + 1) * 0.12;
    if (emoteT > 0) emoteT -= dt;
  }

  root.userData.type = 'spirit';
  root.userData.height = 1.55;

  return {
    group: root,
    config: cfg,
    parts: { rig, head },
    /* the spirit has no hands or feet; hide its floating body in VR so the
       dome and tentacles never block the first-person view */
    setFirstPerson(on) { rig.visible = !on; },
    update(dt, state = {}) { t += dt; setPose(dt, state); },
    setEmote() { emoteT = 1; },
    dispose() { disposeObject(root); }
  };
}

/* Flat ribbon tube built along a curve, tapering to the tip. */
function ribbonGeometry(points, { segments = 18, width = 0.07, twist = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segments, false);
  const pos = [], nor = [], uvs = [], idx = [];
  const RAD = 6;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u);
    const w = width * (1 - u * 0.78);
    const N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= RAD; j++) {
      const v = (j / RAD) * Math.PI * 2 + twist * u;
      const cx = Math.cos(v), cy = Math.sin(v) * 0.22;
      const nx = N.x * cx + B.x * cy;
      const ny = N.y * cx + B.y * cy;
      const nz = N.z * cx + B.z * cy;
      pos.push(p.x + nx * w, p.y + ny * w, p.z + nz * w);
      nor.push(nx, ny, nz);
      uvs.push(j / RAD, u);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < RAD; j++) {
      const a = i * (RAD + 1) + j;
      const b = a + RAD + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  return geo;
}

/* Proper GLB/GLTF rigged avatar loading with procedural fallback.
   Supports skeletal animation (mixer + clip actions), morph targets for
   expressions, and material color customization from config. */
export function loadGLB(url) {
  return new Promise((resolve) => {
    try {
      const loader = new GLTFLoader();
      try { loader.setMeshoptDecoder(MeshoptDecoder); } catch (e) { /* ignore */ }
      loader.load(url, (gltf) => resolve(gltf), undefined, () => resolve(null));
    } catch (e) { resolve(null); }
  });
}

export async function createAvatarWithFallback(config, glbUrl = 'assets/avatar.glb') {
  const gltf = await loadGLB(glbUrl);
  const built = createCharacter(config);
  if (!gltf || !gltf.scene) return built;
  try {
    const holder = new THREE.Group();
    const src = gltf.scene.clone(true);
    const bbox = new THREE.Box3().setFromObject(src);
    const size = bbox.getSize(new THREE.Vector3());
    const s = 1.75 / Math.max(0.001, size.y);
    src.scale.setScalar(s);
    bbox.setFromObject(src);
    src.position.y = -bbox.min.y;
    holder.add(src);

    const outfitColor = (config && config.outfitColor) ? config.outfitColor : null;
    src.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.color && outfitColor && m.name && /cloth|outfit|shirt|dress/i.test(m.name)) {
            m.color.set(outfitColor);
          }
        });
      }
    });

    let mixer = null;
    const actions = {};
    if (gltf.animations && gltf.animations.length) {
      mixer = new THREE.AnimationMixer(src);
      gltf.animations.forEach((clip) => {
        const a = mixer.clipAction(clip);
        actions[clip.name] = a;
        a.play();
      });
    }
    const morphMeshes = [];
    src.traverse((o) => { if (o.isMesh && o.morphTargetDictionary) morphMeshes.push(o); });

    function setExpression(name) {
      morphMeshes.forEach((m) => {
        const dict = m.morphTargetDictionary || {};
        Object.keys(dict).forEach((k) => {
          const idx = dict[k];
          if (m.morphTargetInfluences) m.morphTargetInfluences[idx] = (k.toLowerCase().includes(name.toLowerCase()) ? 1 : 0);
        });
      });
    }

    return {
      group: holder, config, mixer, actions, morphMeshes,
      update(dt, st) {
        if (mixer) mixer.update(dt);
        if (st && st.emote) setExpression(st.emote);
      },
      setEmote(name) { setExpression(name); },
      dispose() { disposeObject(holder); }
    };
  } catch (e) {
    return built;
  }
}

export function createNPC(name, cfg, emote = '✦') {
  const c = createCharacter(cfg);
  const label = makeBubbleTexture('');
  const npc = {
    ...c,
    name,
    emote,
    bubble: null
  };
  return npc;
}
