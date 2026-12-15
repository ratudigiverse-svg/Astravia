import * as THREE from 'three';
import { P, COSMIC_COLORS, makeNebulaTexture, makeLabel, mat, glow, rand, pick, mergeStatic, stoneTexture, marbleTexture, woodTexture, plasterTexture, fabricTexture, curtainTexture, bookSpineTexture } from './theme.js?v=110';

/* ============================================================
   ASTRAVIA world builder
   ============================================================ */

export const LOC_META = {
  city: { name: 'Kota Astravia', spawn: [0, 0, 13], bounds: { minX: -42, maxX: 42, minZ: -42, maxZ: 42 } },
  library: { name: 'Elegant Galaxy Library', spawn: [0, 0, 4.4], bounds: { minX: -13.9, maxX: 13.9, minZ: -12.45, maxZ: 12.1 } },
  cafe: { name: 'Cozy Café', spawn: [0, 0, 2.6], bounds: { minX: -8.2, maxX: 8.2, minZ: -3.4, maxZ: 7.5 } },
  mall: { name: 'Mini Mall & Fashion Store', spawn: [0, 0, 2.2], bounds: { minX: -11, maxX: 11, minZ: -8.5, maxZ: 9 } },
  outdoor: { name: 'Outdoor Learning Space', spawn: [0, 0, 9], bounds: { minX: -16, maxX: 16, minZ: -14, maxZ: 14 } },
  moon: { name: 'Moonwalk Station', spawn: [0, 0, 10], bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 } },
  story_hist: { name: 'Sejarah Peradaban Dunia', spawn: [0, 0, 14], bounds: { minX: -22, maxX: 22, minZ: -22, maxZ: 16 } },
  story_atom: { name: 'Fabel Sains: Petualangan Atom', spawn: [0, 0, 10], bounds: { minX: -16, maxX: 16, minZ: -16, maxZ: 12 } },
  story_nusa: { name: 'Misteri Nusantara', spawn: [0, 0, 12], bounds: { minX: -22, maxX: 22, minZ: -22, maxZ: 16 } },
  observatory: { name: 'Observatorium Astra', spawn: [0, 0, 9], bounds: { minX: -12.4, maxX: 12.4, minZ: -12.4, maxZ: 12.2 } },
  mosque: { name: 'Masjid Al-Astra', spawn: [0, 0, 8.5], bounds: { minX: -12.4, maxX: 12.4, minZ: -12.4, maxZ: 12.2 } },
  station: { name: 'Stasiun Kereta Astravia', spawn: [0, 0, 6], bounds: { minX: -13.2, maxX: 13.2, minZ: -12.6, maxZ: 12.6 } },
  aurora: { name: 'Kota Aurora', spawn: [0, 0, -5.5], bounds: { minX: -42, maxX: 42, minZ: -42, maxZ: 42 } },
  academy: { name: 'Akademi Aurora', spawn: [0, 0, 13.5], bounds: { minX: -27, maxX: 27, minZ: -16.5, maxZ: 14.5 } },
  galaxy: { name: 'Galaxy Gallery', spawn: [0, 0, 7.6], bounds: { minX: -15.6, maxX: 15.6, minZ: -11.6, maxZ: 12.0 } }
};

/* ============================================================
   Perpustakaan tiga tingkat:
   lantai 1 (0) -> tangga 1 (kiri) -> lantai 2 / Balkon Baca (5.38,
   balkon kiri-kanan + Jembatan Bintang di depan jendela) -> tangga 2
   (kanan) -> lantai 3 / Galeri Atas (8.95, galeri kiri-kanan +
   jembatan + pendaratan tangga). Semua ketinggian pijakan dihitung
   di floorHeightAt() supaya pemain tidak tembus dan tidak jatuh.
   ============================================================ */
export const STAIR = { x0: -9.55, x1: -6.25, zBot: 3.2, zTop: -11, topY: 5.38 };
export const STAIR2 = { x0: 6.25, x1: 9.55, zBot: -10.5, zTop: 3.9, botY: 5.38, topY: 8.95 };
export const LIB_LEVELS = { two: 5.38, three: 8.95 };
export const AURORA_LEVELS = { two: 5.2, three: 10.4 };
export const LIFT_SHAFT = { x0: -1.7, x1: 1.7, z0: -4.2, z1: -0.8 };
export function stairHeightAt(z) {
  const halfDepth = 0.65;
  const center0 = 2.55;
  const steps = 14;
  let best = 0;
  for (let i = 0; i < steps; i++) {
    const center = center0 - i;
    const lo = center - halfDepth;
    const hi = center + halfDepth;
    if (z >= lo && z <= hi) {
      const h = (STAIR.topY * (i + 1)) / steps;
      if (h > best) best = h;
    }
  }
  return best;
}
export function stair2HeightAt(z) {
  const t = Math.max(0, Math.min(1, (z - STAIR2.zBot) / (STAIR2.zTop - STAIR2.zBot)));
  return STAIR2.botY + t * (STAIR2.topY - STAIR2.botY);
}
/* ground height under the player: only the library has extra floors */
export function floorHeightAt(loc, x, z, curY = 0) {
  if (loc === 'aurora') {
    /* dalam poros lift: ikut tinggi kabin lift (diganti update di activities) */
    if (x >= LIFT_SHAFT.x0 && x <= LIFT_SHAFT.x1 && z >= LIFT_SHAFT.z0 && z <= LIFT_SHAFT.z1) return 0;
    const inL2 = Math.abs(x) <= 40 && z >= 0 && z <= 32;
    const inL3 = z >= -40 && z <= -13 && Math.abs(x) <= 40;
    if (curY > 2.6) {
      if (inL3 && curY > 7.8) return AURORA_LEVELS.three;
      if (inL2) return AURORA_LEVELS.two;
    }
    if (inL3 && curY > 26) return AURORA_LEVELS.three;
    return 0;
  }
  if (loc !== 'library') return 0;
  const inStair = x >= STAIR.x0 && x <= STAIR.x1 && z <= STAIR.zBot && z >= STAIR.zTop;
  const inStair2 = x >= STAIR2.x0 && x <= STAIR2.x1 && z >= STAIR2.zBot && z <= STAIR2.zTop;
  const sideFloor = ((x >= -13.65 && x <= -9.5) || (x >= 9.5 && x <= 13.65)) && z >= -12.45 && z <= 9;
  const bridge = x >= -9.5 && x <= 9.5 && z >= -12.45 && z <= -10.55;
  const landing = x >= 6.25 && x <= 9.5 && z > 3.9 && z <= 5.7;
  /* tangga 1: lantai 1 -> lantai 2 */
  if (inStair) {
    const sy = stairHeightAt(z);
    if (curY > 2.5 || sy - curY <= 0.6) return sy;
  }
  /* lantai 3: galeri kiri/kanan, jembatan, pendaratan tangga 2 */
  if (curY > 7.2) {
    if (inStair2 && (curY > 8.6 || stair2HeightAt(z) - curY <= 0.6)) return stair2HeightAt(z);
    if (sideFloor || bridge || landing) return LIB_LEVELS.three;
  }
  /* tangga 2: lantai 2 -> lantai 3 (boleh lewat di bawahnya dari lantai 1) */
  if (inStair2 && curY > 5.2) {
    const s2 = stair2HeightAt(z);
    if (curY > 6 || s2 - curY <= 0.6) return s2;
  }
  /* lantai 2: balkon kiri/kanan + Jembatan Bintang */
  if ((sideFloor || bridge) && curY > 2.6) return LIB_LEVELS.two;
  if (inStair) return stairHeightAt(z);
  return 0;
}

const B = (x0, x1, z0, z1, y1 = 99, y0 = 0) => ({ x0, x1, z0, z1, y0, y1 });
const C = (x, z, r, y1 = 99) => ({ x, z, r, y0: 0, y1 });
const shelfBoxes = [];
[-1, 1].forEach((side) => {
  for (let bay = 0; bay < 4; bay++) {
    const z = -8.4 + bay * 4.6;
    shelfBoxes.push(side < 0 ? B(-15.2, -13.25, z - 2.3, z + 2.3, 8.4) : B(13.25, 15.2, z - 2.3, z + 2.3, 8.4));
  }
});

/* Galaxy Gallery: 10 diorama luar angkasa di dua baris lorong museum.
   pos = [x, z]; side menentukan lorong tempat pengunjung berdiri. */
export const GALAXY_EXHIBITS = [
  { id: 'sun', name: 'Matahari', type: 'Bintang · Pusat Tata Surya', side: 'left', pos: [-7.8, -8.0],
    short: 'Bintang raksasa yang memberi cahaya dan panas ke seluruh Tata Surya.',
    desc: 'Matahari adalah bintang berusia sekitar 4,6 miliar tahun. Suhu permukaannya sekitar 5.500 °C. Cahayanya butuh 8 menit 20 detik untuk sampai ke Bumi.' },
  { id: 'earth', name: 'Bumi & Bulan', type: 'Planet & Satelit Alami', side: 'left', pos: [-7.8, -4.8],
    short: 'Rumah bagi semua kehidupan yang kita kenal.',
    desc: 'Bumi adalah satu-satunya planet yang diketahui memiliki kehidupan. Bulan mengelilingi Bumi dan menarik air laut sehingga terjadi pasang surut.' },
  { id: 'mars', name: 'Mars', type: 'Planet Batuan', side: 'left', pos: [-7.8, -1.6],
    short: 'Planet merah yang dingin dan berdebu.',
    desc: 'Warna merah Mars berasal dari besi oksida di permukaannya. Di sana ada Olympus Mons, gunung berapi tertinggi di Tata Surya.' },
  { id: 'saturn', name: 'Saturnus', type: 'Planet Gas Raksasa', side: 'left', pos: [-7.8, 1.6],
    short: 'Planet indah dengan cincin es dan batu.',
    desc: 'Cincin Saturnus sangat lebar dan tipis. Cincin itu terdiri dari jutaan bongkahan es, debu, dan batu yang mengorbit planet.' },
  { id: 'comet', name: 'Komet', type: 'Benda Es Tata Surya', side: 'left', pos: [-7.8, 4.6],
    short: 'Bola es yang berekor saat mendekati Matahari.',
    desc: 'Komet tersusun dari es, debu, dan batuan. Ketika mendekat ke Matahari, es menguap dan membentuk ekor cahaya yang panjang.' },
  { id: 'jupiter', name: 'Jupiter', type: 'Planet Gas Raksasa', side: 'right', pos: [7.8, -8.0],
    short: 'Planet terbesar di Tata Surya.',
    desc: 'Jupiter lebih besar dari semua planet lain bila digabung. Badai Merah Raksasanya sudah berputar ratusan tahun dan ukurannya lebih besar dari Bumi.' },
  { id: 'blackhole', name: 'Lubang Hitam', type: 'Fenomena Gravitasi Ekstrem', side: 'right', pos: [7.8, -4.8],
    short: 'Gravitasinya menarik cahaya sekalipun.',
    desc: 'Lubang hitam terbentuk saat bintang raksasa runtuh. Gravitasi di sekitarnya sangat kuat. Materi yang berputar di cakramnya berpijar terang.' },
  { id: 'galaxy', name: 'Galaksi Andromeda', type: 'Galaksi Spiral', side: 'right', pos: [7.8, -1.6],
    short: 'Galaksi tetangga berisi ratusan miliar bintang.',
    desc: 'Andromeda berjarak 2,5 juta tahun cahaya dari Bumi. Ia galaksi terdekat dan akan bertabrakan dengan Bima Sakti miliaran tahun lagi.' },
  { id: 'rocket', name: 'Roket & Stasiun Angkasa', type: 'Teknologi Antariksa', side: 'right', pos: [7.8, 1.6],
    short: 'Kendaraan manusia untuk menjelajah luar angkasa.',
    desc: 'Roket membawa astronaut dan satelit melewati gravitasi Bumi. Stasiun angkasa seperti ISS mengorbit Bumi dan menjadi tempat tinggal astronaut.' },
  { id: 'astronaut', name: 'Baju Astronaut', type: 'Perlengkapan Eksplorasi', side: 'right', pos: [7.8, 4.6],
    short: 'Pelindung astronaut di luar angkasa.',
    desc: 'Baju antariksa menjaga tubuh astronaut dari hampa udara, suhu ekstrem, dan radiasi. Di dalamnya ada oksigen dan alat komunikasi.' }
];

/* fixed positions shared by meshes and colliders, so nothing can be walked through */
export const MOON_ROCK_SPOTS = [[-6, -2], [7, -6], [-9, 6], [10, 7]];
const HIST_RUINS = [[-8, 4], [-6.4, 4], [-4.8, 4], [-3.2, 4], [-1.6, 4]];
const HIST_PALMS = [[-16, 4], [-13, -2], [-10, 6], [12, 4], [16, 1], [18, -3], [8, 6], [14, 6], [-17, -4]];
const NUSA_PALMS = [[-17, 3], [-4, 7], [3, 5], [7, 1], [15, 5], [18, -2], [19, 4], [-2, -14], [-19, -16], [1, -15]];
const OUTDOOR_TREES = [];
for (let i = 0; i < 22; i++) {
  const a = i * 2.399963, r = 9.5 + ((i * 3.7) % 16);
  OUTDOOR_TREES.push([Math.cos(a) * r, Math.sin(a) * r]);
}
/* glass dome fence for the outdoor gazebo, with an entrance gap at the south (spawn side) */
const OUT_FENCE = [];
for (let i = 0; i < 36; i++) {
  const a = (i / 36) * Math.PI * 2;
  let d = Math.abs(a - Math.PI / 2); if (d > Math.PI) d = Math.PI * 2 - d;
  if (d < 0.42) continue;
  OUT_FENCE.push(C(Math.cos(a) * 7, Math.sin(a) * 7, 0.55));
}
/* safety fence around the edge of the atom platform */
const ATOM_FENCE = [];
for (let i = 0; i < 48; i++) {
  const a = (i / 48) * Math.PI * 2;
  ATOM_FENCE.push(C(Math.cos(a) * 12.3, Math.sin(a) * 12.3, 0.55));
}

/* perpustakaan: pagar pengaman tiap tingkat, rak dinding lantai 3, rel tangga 2,
   dan perabot lantai atas (y0/y1 mengikuti tinggi lantainya).
   Pagar sengaja lebih tinggi dari lompatan pemain (1.28 m) supaya tidak bisa dilompati. */
const libExtraSolids = [
  /* lantai 2: pagar balkon + Jembatan Bintang (balkon menjorok sampai z -12.45,
     menyatu dengan jembatan di depan jendela) */
  B(-9.62, -9.38, -8.9, 9.0, 7.0, 5.38),
  B(9.38, 9.62, -9.4, 9.0, 7.0, 5.38),
  B(-13.65, 13.65, -12.55, -12.35, 7.0, 5.38),
  B(-6.2, 6.2, -10.65, -10.45, 7.0, 5.38),
  B(-13.65, -9.5, 8.95, 9.15, 7.0, 5.38), B(9.5, 13.65, 8.95, 9.15, 7.0, 5.38),
  B(-15.2, -13.65, -12.6, 9.2, 7.0, 5.38), B(13.65, 15.2, -12.6, 9.2, 7.0, 5.38),   /* tepi luar balkon: tidak bisa jatuh ke celah rak */
  B(4.0, 5.0, -12.5, -11.7, 7.2, 5.38),
  /* lantai 3: pagar galeri, jembatan, pendaratan tangga 2 */
  B(-9.62, -9.38, -10.55, 9.0, 10.6, 8.95),
  B(9.38, 9.62, -10.55, 3.9, 10.6, 8.95), B(9.38, 9.62, 5.7, 9.0, 10.6, 8.95),
  B(-13.65, 13.65, -12.55, -12.35, 10.6, 8.95),
  B(-9.5, 9.5, -10.65, -10.45, 10.6, 8.95),
  B(-13.65, -9.5, 8.95, 9.15, 10.6, 8.95), B(9.5, 13.65, 8.95, 9.15, 10.6, 8.95),
  B(6.13, 6.37, 3.9, 5.7, 10.6, 8.95), B(6.25, 9.5, 5.58, 5.82, 10.6, 8.95),
  B(-15.2, -13.65, -12.6, 9.2, 10.6, 8.95), B(13.65, 15.2, -12.6, 9.2, 10.6, 8.95), /* tepi luar galeri atas */
  /* perabot lantai 3: pojok baca (kiri) + lemari buku langka (kanan) */
  B(-12.6, -11.5, 1.15, 2.05, 10.6, 8.95), B(-12.35, -11.45, 2.9, 3.7, 10.05, 8.95), B(-12.6, -11.5, 4.45, 5.35, 10.6, 8.95),
  B(11.05, 12.35, 6.25, 6.95, 10.6, 8.95),
  /* rak kecil pojok baca (lantai 3), tanaman hias, lampu lantai galeri */
  B(-13.25, -12.72, 2.33, 4.27, 10.9, 8.95),
  B(-13.2, -12.6, 8.05, 8.65, 10.15, 8.95), B(12.6, 13.2, 8.05, 8.65, 10.15, 8.95),
  B(-13.2, -12.6, -10.85, -10.25, 10.15, 8.95), B(12.6, 13.2, -10.85, -10.25, 10.15, 8.95),
  B(-13.4, -13.04, -1.73, -1.37, 11.15, 8.95), B(13.04, 13.4, -1.73, -1.37, 11.15, 8.95),
  B(13.04, 13.4, 2.97, 3.33, 11.15, 8.95), B(-13.4, -13.04, 6.12, 6.48, 11.15, 8.95),
  /* tanaman kecil di ujung Jembatan Bintang (lantai 2) */
  B(-9.2, -8.6, -12.45, -11.85, 6.5, 5.38), B(8.6, 9.2, -12.45, -11.85, 6.5, 5.38),
  /* tiang ujung rel tangga 2 di lantai 2 */
  B(6.18, 6.46, -10.64, -10.36, 7.0, 5.38), B(9.36, 9.64, -9.04, -8.76, 7.0, 5.38)
];
/* rak dinding lantai 3 (di atas rak lantai 1) */
[-8.4, -3.8, 0.8, 5.4].forEach((z) => {
  libExtraSolids.push(B(-15.2, -13.25, z - 2.3, z + 2.3, 12.9, 8.95));
  libExtraSolids.push(B(13.25, 15.2, z - 2.3, z + 2.3, 12.9, 8.95));
});
/* rel samping tangga 1 (agar pemain tidak jatuh dari sisi tangga):
   kanan penuh sepanjang tangga, kiri hanya di bawah bukaan balkon (z -8.6..3.2) */
for (let j = 0; j < 7; j++) {
  const rRun = (STAIR.zBot - STAIR.zTop) / 7;
  const r0 = STAIR.zBot - (j + 1) * rRun, r1 = STAIR.zBot - j * rRun;
  libExtraSolids.push(B(-6.4, -6.2, r0, r1, stairHeightAt(r0) + 1.7, Math.max(0, stairHeightAt(r1) - 0.25)));
  const lRun = (STAIR.zBot + 8.9) / 7;
  const l0 = STAIR.zBot - (j + 1) * lRun, l1 = STAIR.zBot - j * lRun;
  libExtraSolids.push(B(-9.6, -9.4, l0, l1, stairHeightAt(l0) + 1.7, Math.max(0, stairHeightAt(l1) - 0.25)));
}
/* rel samping tangga 2 (bertahap; lantai 1 di bawahnya tetap bisa dilewati) */
for (let j = 0; j < 7; j++) {
  const run = (STAIR2.zTop - STAIR2.zBot) / 7;
  const z0 = STAIR2.zBot + j * run, z1 = STAIR2.zBot + (j + 1) * run;
  const yLo = stair2HeightAt(z0) - 0.25, yHi = stair2HeightAt(z1) + 1.7;
  libExtraSolids.push(B(6.2, 6.4, z0, z1, yHi, yLo));           /* rel kiri penuh */
  if (z1 > -8.9) {                                              /* rel kanan mulai pintu masuk balkon */
    const ze = Math.max(z0, -8.9);
    libExtraSolids.push(B(9.4, 9.6, ze, z1, yHi, stair2HeightAt(ze) - 0.25));
  }
}

/* solid shapes per location: boxes {x0,x1,z0,z1,y0,y1} and circles {x,z,r,y0,y1} */
export const COLLIDERS = {
  city: [
    C(0, 0, 4.35, 2.2),
    B(-18.3, 18.3, -41, -21.3),
    B(-37.4, -20.6, -12.9, 0.7),
    B(18.5, 39.5, -15.4, 2.7),
    B(-31.4, -18.6, 13.1, 22.9),
    C(25, 18, 5.95),
    B(19.1, 30.9, -30.4, -19.5),
    B(-30.2, -27.0, -27.2, -24.9, 1.5),
    B(-26.6, -23.4, -27.2, -24.9, 1.5),
    B(-23.0, -19.8, -27.2, -24.9, 1.5),
    B(-30.8, -28.0, -22.2, -21.0, 1.8),
    B(-22.0, -19.2, -22.2, -21.0, 1.8),
    B(-39.3, -36.1, 28.6, 29.8, 1.1),
    C(-39, 24, 0.45), C(-31, 24, 0.45), C(-39, 30, 0.45), C(-31, 30, 0.45),
    B(-3.6, 3.6, 24.1, 24.8, 3.2),
    C(6, 29, 0.55), C(3, 34.2, 0.55), C(-3, 34.2, 0.55), C(-6, 29, 0.55), C(-3, 23.8, 0.55), C(3, 23.8, 0.55),
    C(8.7, 32.7, 1.8, 1.2), C(-3.7, 37.8, 1.8, 1.2), C(-8.7, 25.3, 1.8, 1.2), C(3.7, 20.2, 1.8, 1.2),
    C(-6.5, 7, 1.15, 1.6), C(6.5, 7, 1.15, 1.6), C(-6.5, 15, 1.15, 1.6), C(6.5, 15, 1.15, 1.6),
    B(-6.2, -5.0, 8.8, 12.2, 1.2), B(5.0, 6.2, 8.8, 12.2, 1.2),
    C(-36, 3, 1.0, 1.2), C(-30.5, 3, 1.0, 1.2), C(-25, 3, 1.0, 1.2),
    C(15.6, 24.5, 1.25, 1.2), C(-15.6, 24.5, 1.25, 1.2), C(24.5, 33.65, 1.25, 1.2), C(-24.5, 33.65, 1.25, 1.2),
    B(28.65, 41.65, 25.85, 40.15),
    B(29.32, 29.82, 26.42, 39.58),
    C(27.6, 38.4, 1.8, 1.2),
    B(-18, -2.8, -19.2, -17.2, 1.2), B(2.8, 18, -19.2, -17.2, 1.2),
    /* stasiun kereta (bangunan luar di sisi selatan) */
    B(-38.2, -17.8, 34.6, 39.4, 7.2),   /* bangunan utama: muka gedung di z=35 */
    B(-32.2, -14.8, 27.7, 30.3, 4.2),   /* kereta Astravia Express di rel luar */
    C(-34, 31, 0.4), C(-22, 31, 0.4),   /* tiang kanopi */
    C(-31.4, 32.8, 0.3), C(-24.6, 32.8, 0.3) /* lampu taman di sisi pintu */
  ],
  library: [
    ...shelfBoxes,
    B(-15, -4, 12.6, 13.4, 9), B(4, 15, 12.6, 13.4, 9),
    B(-11.25, -10.75, -6, 6, 7.0, 5.0),
    /* meja baca bundar */
    C(-4.6, 2.8, 1.18, 1.15), C(6, 2.5, 1.18, 1.15), C(0, -4.2, 1.18, 1.15), C(6, -7, 1.18, 1.15),
    /* sofa di dekat meja bundar */
    B(-8.35, -5.65, 4.75, 6.05, 1.2), B(-3.55, -0.85, 4.75, 6.05, 1.2),
    B(2.25, 4.95, 4.45, 5.75, 1.2), B(7.05, 9.75, 4.45, 5.75, 1.2),
    /* meja baca panjang + kursi (sampai sandaran kursi) */
    B(3.7, 7.5, 6.0, 9.2, 1.15), B(9.1, 12.9, 6.3, 9.5, 1.15),
    /* meja StarWish */
    B(-13.2, -9.8, -4.9, -3.1, 1.15),
    /* AstroWalk + bola bulan */
    C(7, -4, 1.65, 1.4), C(5.1, -3.3, 1.0, 2.6),
    /* podium Story Portal */
    C(0, -9.6, 3.55, 1.1),
    /* Digital Learning Corner: layar di dinding depan + sofa */
    B(-13.45, -4.35, 11.85, 12.6, 3.8), B(-11.75, -6.05, 8.05, 9.85, 1.3),
    /* rak KOLEKSI BESAR di dinding depan */
    B(2.2, 7.4, 9.7, 11.0, 8.7), B(7.3, 12.5, 9.7, 11.0, 8.7),
    /* pot besar sudut, pot kecil, lampu lantai */
    C(-13.2, 10.9, 1.1, 2.2), C(13.45, 11.6, 1.1, 2.2), C(-12.7, -11.4, 1.1, 2.2), C(12.7, -11.4, 1.1, 2.2),
    C(-12.5, 8.9, 0.7, 2.2), C(-5.2, 8.6, 0.7, 2.2), C(-10.6, -8.2, 0.7, 2.2), C(10.6, -8.2, 0.7, 2.2),
    C(-12.7, 5.6, 0.2, 2.6), C(11.5, 0, 0.2, 2.6), C(-11.5, -7, 0.2, 2.6), C(11.5, -7, 0.2, 2.6),
    ...libExtraSolids
  ],
  cafe: [
    B(-9.4, 9.4, -8.4, -7.7), B(-9.4, -8.7, -8, 8), B(8.7, 9.4, -8, 8),
    B(-9.4, -4.8, 7.7, 8.4), B(4.8, 9.4, 7.7, 8.4),
    B(-6.3, 6.3, -6.6, -4.6, 1.3),
    C(-5, 2, 1.1, 1.1), C(5, 2, 1.1, 1.1), C(-3, 5.5, 1.1, 1.1), C(3, 5.5, 1.1, 1.1),
    C(-7.5, 6.5, 0.8, 1.8), C(7.5, 6.5, 0.8, 1.8), C(-7.8, -1, 0.8, 1.8)
  ],
  mall: [
    B(-12.4, 12.4, -10.4, -9.7), B(-12.4, -11.7, -10, 10), B(11.7, 12.4, -10, 10),
    B(-12.4, -5.8, 9.7, 10.4), B(5.8, 12.4, 9.7, 10.4),
    B(-12.4, -5.6, -9.9, -9.3, 4.8), B(5.6, 12.4, -9.9, -9.3, 4.8),
    B(-8.15, -5.85, -7.0, -6.0, 1.8), B(5.85, 8.15, -7.0, -6.0, 1.8),
    B(-8.15, -5.85, -3.9, -2.9, 1.8), B(5.85, 8.15, -3.9, -2.9, 1.8),
    C(-4.5, -6.5, 0.9, 2.4), C(4.5, -6.5, 0.9, 2.4),
    C(0, -7.3, 3.4, 1.0),
    C(-10.5, 7, 0.9, 1.8), C(10.5, 7, 0.9, 1.8)
  ],
  outdoor: [
    B(-4.8, 4.8, -5.3, -4.7, 4.6),
    C(0, 0, 2.1, 1.1),
    C(4.5, 0.9, 1.5, 1.1), C(1.8, 4.2, 1.5, 1.1), C(-2.7, 3.3, 1.5, 1.1),
    C(-4.5, -0.9, 1.5, 1.1), C(-1.8, -4.2, 1.5, 1.1), C(2.7, -3.3, 1.5, 1.1),
    C(7, 0, 0.5), C(4.95, 4.95, 0.5), C(-4.95, 4.95, 0.5),
    ...OUT_FENCE,
    ...OUTDOOR_TREES.map(([x, z]) => C(x, z, 0.45))
  ],
  moon: [C(0, -3, 0.5, 4.4), C(11, -11, 3.35), ...MOON_ROCK_SPOTS.map(([x, z], i) => ({ ...C(x, z, 1.05, 1.2), rock: i }))],
  story_hist: [B(-9.4, 1.4, -10.4, -1.6), B(2.2, 3.8, 1.2, 2.8),
    B(1.5, 16.5, -16.5, -1.5), B(-16.5, -5.5, -18.5, -7.5), B(10.8, 19.2, -20.2, -11.8),
    C(-17, 2, 0.45), C(-11, 2, 0.45),
    ...HIST_RUINS.map(([x, z]) => C(x, z, 0.55)),
    ...HIST_PALMS.map(([x, z]) => C(x, z, 0.5))],
  story_atom: [B(3.6, 5.4, 0.6, 2.4, 1.5), C(3.6, 0, 1.15, 1.2), C(0, 0, 1.45), ...ATOM_FENCE],
  story_nusa: [B(-9.9, -2.1, -5.9, -0.1, 3), C(-11, 7, 2.5, 2.2), C(-12, -8, 9.3, 6), C(11, -12, 10.05),
    ...NUSA_PALMS.map(([x, z]) => C(x, z, 0.5))],
  observatory: [
    B(-6.8, -5.2, -12.1, -11.6), B(5.2, 6.8, -12.1, -11.6),
    B(-12.1, -11.4, -12.1, 12.1), B(11.4, 12.1, -12.1, 12.1),
    B(-12.1, -2.0, 11.4, 12.1), B(2.0, 12.1, 11.4, 12.1),
    C(0, -4.8, 1.45, 2.0), C(0, -4.8, 0.55, 3.0),
    C(0, -7.4, 0.7, 1.6),
    B(-6.6, -3.4, 1.4, 4.6, 1.15), B(3.4, 6.6, 1.4, 4.6, 1.15),
    B(-9.4, -6.2, -3.8, -0.6, 1.2), B(6.2, 9.4, -3.8, -0.6, 1.2),
    B(-9.4, -6.2, -7.4, -4.2, 1.2), B(6.2, 9.4, -7.4, -4.2, 1.2),
    C(8.6, 7.6, 1.25, 1.6), C(-8.6, 7.6, 1.25, 1.6),
    C(-9.4, 10.2, 0.55), C(9.4, 10.2, 0.55), C(-9.4, -9.8, 0.55), C(9.4, -9.8, 0.55)
  ],
  mosque: [
    B(-6.8, -5.2, -12.1, -11.6), B(5.2, 6.8, -12.1, -11.6),
    B(-12.1, -11.4, -12.1, 12.1), B(11.4, 12.1, -12.1, 12.1),
    B(-12.1, -2.0, 11.4, 12.1), B(2.0, 12.1, 11.4, 12.1),
    C(0, -9.4, 1.6, 1.1),
    B(-8.6, -4.2, -6.2, -5.4, 1.15),
    B(4.2, 8.6, -6.2, -5.4, 1.15),
    C(-8.6, 3.2, 0.95, 1.6), B(11.45, 12.1, 0.4, 6.0, 4.0), B(9.5, 11.3, 2.3, 4.1, 1.0),
    C(-9.4, 10.2, 0.55), C(9.4, 10.2, 0.55), C(-9.4, -9.8, 0.55), C(9.4, -9.8, 0.55)
  ],
  station: [
    /* dinding sekeliling, pintu keluar terbuka di tengah sisi selatan */
    B(-13.6, 13.6, -13.4, -12.6, 9),
    B(-13.6, -12.8, -13.4, 13.4, 9), B(12.8, 13.6, -13.4, 13.4, 9),
    B(-13.6, -2.2, 12.6, 13.4, 9), B(2.2, 13.6, 12.6, 13.4, 9),
    /* kereta di rel jauh (tidak bisa ditembus) */
    B(-10.6, 10.6, -11.2, -7.8, 4.2),
    /* loket tiket */
    B(-12.6, -8.6, 3.0, 5.4, 1.35),
    /* bangku tunggu */
    B(-5.2, -1.6, 1.3, 2.5, 1.2), B(1.6, 5.2, 1.3, 2.5, 1.2),
    /* koper besar di dekat bangku */
    B(-8.0, -7.0, 3.4, 4.2, 1.3), B(5.6, 6.6, 3.4, 4.2, 1.3),
    /* papan keberangkatan: dua tiang penyangga */
    B(-4.3, -3.9, -8.1, -7.7, 5.2), B(3.9, 4.3, -8.1, -7.7, 5.2),
    /* pot tanaman sudut */
    C(-11.8, 10.8, 0.65), C(11.8, 10.8, 0.65), C(-11.8, -11.8, 0.65),
    /* tiang peron */
    C(-11, -4, 0.45), C(11, -4, 0.45), C(-11, 0, 0.45), C(11, 0, 0.45),
    C(-11, 4, 0.45), C(11, 4, 0.45), C(-11, 8, 0.45), C(11, 8, 0.45)
  ],
  aurora: [
    /* lantai 1 (y=0): air mancur, stasiun, galeri, kafe, kubah, balon */
    C(0, 5, 3.55, 2.2),
    B(-11.2, 11.2, -18.2, -12.9, 6.6),
    B(-12.2, 8.2, -11.5, -8.5, 4.2),
    B(-19.2, -8.8, -0.2, 8.2, 7.5),
    B(8.8, 19.2, -0.2, 8.2, 6.5),
    C(-6, -11, 0.6), C(6, -11, 0.6),
    C(-3, 14, 0.6), C(3, 14, 0.6),
    C(0, -4, 1.35),
    C(-8, -4, 0.45), C(8, -4, 0.45), C(-22, 12, 0.45), C(16, 16, 0.45),
    C(-24, -8, 0.45), C(24, -8, 0.45),
    C(-6, 12, 0.45), C(6, 12, 0.45),
    C(-5, -6, 0.3), C(5, -6, 0.3), C(-5, 10, 0.3), C(5, 10, 0.3),
    B(-5.6, -2.4, 8.9, 9.9, 1.2), B(2.4, 5.6, 8.9, 9.9, 1.2),
    B(-12.4, -7.6, 8.9, 9.9, 1.2), B(7.6, 12.4, 8.9, 9.9, 1.2),
    B(19.55, 20.45, -6.45, -5.55, 1.0),
    /* lantai lantai 2 (y=5.2): kafe langit + taman salju */
    B(-17.6, -8.1, 1.6, 10.6, 8.6, 5.2),
    B(-19.2, -13.6, 6.2, 12.4, 6.4, 5.2),
    B(7.6, 12.4, 2.6, 3.4, 6.4, 5.2),
    C(11, 8.5, 0.75, 6.4),
    B(16.0, 18.2, 2.2, 3.0, 6.4, 5.2),
    C(21, 8.5, 0.9, 6.4), C(-6, 15.5, 0.7, 6.4),
    /* pagar tepi lantai 2 (y=5.2) */
    B(-41.5, -40.5, 0, 31.5, 6.4, 5.2), B(40.5, 41.5, 0, 31.5, 6.4, 5.2),
    B(-41.5, -1.7, 31.6, 32.5, 6.4, 5.2), B(1.7, 41.5, 31.6, 32.5, 6.4, 5.2),
    /* lantai 3 (y=10.4): pagar tepi */
    B(-41.5, -40.5, -39.5, -13.5, 11.6, 10.4), B(40.5, 41.5, -39.5, -13.5, 11.6, 10.4),
    B(-41.5, -1.7, -40.0, -39.2, 11.6, 10.4), B(1.7, 41.5, -40.0, -39.2, 11.6, 10.4),
    B(-16.2, 16.2, -25.9, -24.6, 20.0, 10.4)
  ],
  academy: [
    /* dinding sekeliling, pintu keluar terbuka di tengah sisi selatan */
    B(-27.5, 27.5, -16.9, -16.1, 16),
    B(-27.5, -26.7, -16.9, 15.9, 16), B(26.7, 27.5, -16.9, 15.9, 16),
    B(-27.5, -2.2, 15.1, 15.9, 16), B(2.2, 27.5, 15.1, 15.9, 16),
    /* meja belajar tengah */
    B(-5.4, -3.6, -1.6, 1.6, 1.2), B(-1.8, 1.8, -1.6, 1.6, 1.2), B(3.6, 5.4, -1.6, 1.6, 1.2),
    B(-5.4, -3.6, 4.4, 7.6, 1.2), B(-1.8, 1.8, 4.4, 7.6, 1.2), B(3.6, 5.4, 4.4, 7.6, 1.2),
    /* rak buku dinding barat/timur/utara */
    B(-23.8, -21.8, -13.5, 11.5, 4.6), B(21.8, 23.8, -13.5, 11.5, 4.6),
    B(-23.8, 23.8, -15.9, -13.9, 4.6),
    /* kubah aurora tengah: alas + tiang; bola kaca di atas jangkauan */
    C(0, -5, 1.5),
    /* model balon cuaca */
    B(-11.55, -10.45, 5.95, 7.05, 3.4), C(-11, 6.5, 0.55),
    /* meja guru + podium */
    B(-2.4, 2.4, -10.6, -9.4, 1.3), B(-1.1, 1.1, -12.6, -11.6, 1.5),
    /* pot sudut */
    C(-24.5, 13.5, 0.65), C(24.5, 13.5, 0.65), C(-24.5, -14.5, 0.65), C(24.5, -14.5, 0.65)  ],
  galaxy: [
    B(-16.3, -15.7, -12.3, 12.3), B(15.7, 16.3, -12.3, 12.3),
    B(-16.3, 16.3, -12.3, -11.7),
    B(-16.3, -2.6, 11.7, 12.3), B(2.6, 16.3, 11.7, 12.3),
    ...GALAXY_EXHIBITS.map((e) => B(e.pos[0] - 0.95, e.pos[0] + 0.95, e.pos[1] - 0.95, e.pos[1] + 0.95, 1.1)),
    B(14.95, 15.62, 6.0, 10.0),
    C(11.2, 5.6, 0.42, 1.8), C(10.0, 6.2, 0.28, 2.4), C(10.0, 9.8, 0.28, 2.4)
  ]
};

export const SPOTS = {
  city: [
    { id: 'enter_library', label: 'Masuk Perpustakaan', pos: [0, 0, -16.5], radius: 6.0, icon: '📚', action: 'goto:library' },
    { id: 'enter_cafe', label: 'Masuk Cozy Café', pos: [-29, 0, 2.5], radius: 5.0, icon: '☕', action: 'goto:cafe' },
    { id: 'enter_mall', label: 'Masuk Mini Mall', pos: [29, 0, 5.5], radius: 5.0, icon: '🛍', action: 'goto:mall' },
    { id: 'enter_outdoor', label: 'Outdoor Learning Space', pos: [0, 0, 21.5], radius: 5.0, icon: '🌿', action: 'goto:outdoor' },
    { id: 'enter_observatory', label: 'Masuk Observatorium Astra', pos: [25, 0, 9.5], radius: 5.0, icon: '🔭', action: 'goto:observatory' },
    { id: 'city_guide', label: 'Pemandu Kota', pos: [4, 0, 6], radius: 2.6, icon: '✦', action: 'dialog:guide' },
    { id: 'city_cafe_work', label: 'Shift di Cozy Café', pos: [-29, 0, 2.5], radius: 5.0, icon: '⏱', action: 'goto:cafe' },
    { id: 'enter_mosque', label: 'Masuk Masjid Al-Astra', pos: [27.0, 0, 33], radius: 9.0, icon: '🕌', action: 'goto:mosque' },
    { id: 'enter_station', label: 'Masuk Stasiun Kereta', pos: [-28, 0, 27.5], radius: 4.5, icon: '🚆', action: 'goto:station' },
    { id: 'enter_galaxy', label: 'Masuk Galaxy Gallery', pos: [-25, 0, 10.2], radius: 5.0, icon: '🖼', action: 'goto:galaxy' }
  ],
  library: [
    { id: 'starwish', label: 'StarWish Corner', pos: [-11.5, 0, -4], radius: 4.0, icon: '✦', action: 'panel:starwish' },
    { id: 'astrowalk', label: 'AstroWalk', pos: [7, 0, -4], radius: 4.0, icon: '🪐', action: 'panel:astrowalk' },
    { id: 'bookshelf', label: '📚 Pilih Buku di Rak', pos: [-11.5, 0, 3], radius: 4.0, icon: '📚', action: 'panel:bookshelf' },
    { id: 'textbooks', label: '📚 Rak Buku Pelajaran (Lantai 2)', pos: [-11.3, 5.38, 0.6], radius: 4.0, icon: '📚', action: 'panel:textbooks' },
    { id: 'story_portal', label: 'Masuk Dunia Cerita', pos: [0, 0, -8.6], radius: 4.5, icon: '📖', action: 'panel:stories' },
    { id: 'digital', label: 'Digital Learning Corner', pos: [-7.2, 0, 9.0], radius: 4.0, icon: '💡', action: 'panel:learn' },
    { id: 'librarian', label: 'Bicara dengan Kurator', pos: [-3, 0, 4], radius: 3.5, icon: '✧', action: 'dialog:librarian' },
    { id: 'star_bridge', label: '✨ Jembatan Bintang', pos: [0, 5.38, -11.5], radius: 3.8, icon: '✨', action: 'panel:starbridge' },
    { id: 'shelf_top', label: '📚 Rak Galeri Atas', pos: [-10.9, 8.95, 0.8], radius: 4.0, icon: '📚', action: 'panel:bookshelf' },
    { id: 'shelf_top2', label: '📚 Rak Galeri Atas', pos: [10.9, 8.95, 0.8], radius: 4.0, icon: '📚', action: 'panel:bookshelf' },
    { id: 'rare_case', label: '💎 Lemari Buku Langka', pos: [10.3, 8.95, 6.4], radius: 3.2, icon: '💎', action: 'panel:rarecase' },
    { id: 'nook', label: '🛋 Pojok Baca Atas', pos: [-10.7, 8.95, 3.3], radius: 3.4, icon: '🛋', action: 'panel:nook' },
    { id: 'exit_library', label: 'Keluar ke Kota', pos: [0, 0, 12], radius: 4.0, icon: '↩', action: 'goto:city' }
  ],
  cafe: [
    { id: 'barista', label: 'Bicara dengan Barista', pos: [0, 0, -2.2], radius: 2.6, icon: '☕', action: 'dialog:barista' },
    { id: 'cafe_work', label: 'Bekerja Shift (30 Detik)', pos: [0, 0, -2.2], radius: 3, icon: '⏱', action: 'minigame:cafe' },
    { id: 'cafe_menu', label: 'Lihat Menu', pos: [4.6, 0, -3.1], radius: 2.4, icon: '📋', action: 'panel:cafemenu' },
    { id: 'exit_cafe', label: 'Keluar ke Kota', pos: [0, 0, 7], radius: 4.0, icon: '↩', action: 'goto:city' }
  ],
  mall: [
    { id: 'shopkeeper', label: 'Bicara dengan Penjaga Toko', pos: [5, 0, -3.5], radius: 2.8, icon: '✧', action: 'dialog:shopkeeper' },
    { id: 'shop', label: 'Buka Toko Fashion', pos: [6.5, 0, -2], radius: 3, icon: '🛍', action: 'panel:shop' },
    { id: 'studio', label: 'Character Studio', pos: [0, 0, -6.4], radius: 3.4, icon: '◍', action: 'panel:studio' },
    { id: 'mall_work', label: 'Bekerja Shift (30 Detik)', pos: [5, 0, -3.5], radius: 3, icon: '⏱', action: 'minigame:fashion' },
    { id: 'exit_mall', label: 'Keluar ke Kota', pos: [0, 0, 9], radius: 4.0, icon: '↩', action: 'goto:city' }
  ],
  outdoor: [
    { id: 'outdoor_screen', label: 'Layar Informasi Digital', pos: [0, 0, -3], radius: 3, icon: '🖥', action: 'panel:learn' },
    { id: 'outdoor_group', label: 'Mulai Diskusi Kelompok', pos: [5, 0, 2], radius: 2.6, icon: '👥', action: 'dialog:discussion' },
    { id: 'exit_outdoor', label: 'Kembali ke Kota', pos: [0, 0, 13], radius: 4.0, icon: '↩', action: 'goto:city' }
  ],
  moon: [
    { id: 'flag', label: 'Tancapkan Bendera ASTRAVIA', pos: [0, 0, -3], radius: 2.8, icon: '⚑', action: 'moon:flag' },
    { id: 'meteor1', label: 'Ambil Batu Meteor', pos: [-6, 0.3, -2], radius: 2.4, icon: '✦', action: 'moon:meteor:0' },
    { id: 'meteor2', label: 'Ambil Batu Meteor', pos: [7, 0.3, -6], radius: 2.4, icon: '✦', action: 'moon:meteor:1' },
    { id: 'meteor3', label: 'Ambil Batu Meteor', pos: [-9, 0.3, 6], radius: 2.4, icon: '✦', action: 'moon:meteor:2' },
    { id: 'meteor4', label: 'Ambil Batu Meteor', pos: [10, 0.3, 7], radius: 2.4, icon: '✦', action: 'moon:meteor:3' },
    { id: 'exit_moon', label: 'Kembali ke AstroWalk', pos: [0, 0, 13], radius: 4.0, icon: '↩', action: 'goto:library' }
  ],
  story_hist: [
    { id: 'hist_scribe', label: 'Dengar Kisah Penulis', pos: [-2, 0, 2], radius: 2.8, icon: '📜', action: 'story:hist:scribe' },
    { id: 'hist_pyramid', label: 'Periksa Piramida', pos: [7, 0, -4], radius: 3.2, icon: '△', action: 'story:hist:pyramid' },
    { id: 'hist_observe', label: 'Amati Obyek', pos: [2, 0, -4], radius: 3.0, icon: '✦', action: 'story:hist:observe' },
    { id: 'exit_story', label: 'Kembali ke Perpustakaan', pos: [0, 0, 14], radius: 4.0, icon: '↩', action: 'goto:library' }
  ],
  story_atom: [
    { id: 'atom_nucleus', label: 'Sentuh Inti Atom', pos: [0, 0, -1], radius: 2.8, icon: '⚛', action: 'story:atom:nucleus' },
    { id: 'atom_electron', label: 'Ikuti Elektron', pos: [3.5, 0, 0], radius: 2.4, icon: '✧', action: 'story:atom:electron' },
    { id: 'atom_guide', label: 'Dengar Penjelasan', pos: [-3.5, 0, 0], radius: 2.6, icon: '✧', action: 'story:atom:guide' },
    { id: 'exit_story', label: 'Kembali ke Perpustakaan', pos: [0, 0, 11], radius: 4.0, icon: '↩', action: 'goto:library' }
  ],
  story_nusa: [
    { id: 'nusa_elder', label: 'Dengar Cerita Rakyat', pos: [-3, 0, 2], radius: 2.8, icon: '✧', action: 'story:nusa:elder' },
    { id: 'nusa_volcano', label: 'Amati Gunung', pos: [5, 0, -1], radius: 3.2, icon: '▲', action: 'story:nusa:volcano' },
    { id: 'nusa_boat', label: 'Naiki Perahu', pos: [-7, 0, 5], radius: 2.8, icon: '⛵', action: 'story:nusa:boat' },
    { id: 'exit_story', label: 'Kembali ke Perpustakaan', pos: [0, 0, 14], radius: 4.0, icon: '↩', action: 'goto:library' }
  ],
  observatory: [
    { id: 'obs_scope', label: 'Teleskop Kamera HP — Foto Langit', pos: [0, 0, -3.2], radius: 3.0, icon: '📱', action: 'panel:scope' },
    { id: 'obs_tools', label: 'Meja Alat Astronomi', pos: [-4.8, 0, 3.0], radius: 3.2, icon: '🧭', action: 'panel:obsTools' },
    { id: 'obs_solarsys', label: 'Model Tata Surya', pos: [4.8, 0, 3.0], radius: 3.2, icon: '🪐', action: 'panel:obsSolar' },
    { id: 'obs_sky', label: 'Peta Langit & Cuaca Antariksa', pos: [-7.8, 0, -2.2], radius: 3.0, icon: '🌌', action: 'panel:obsSky' },
    { id: 'obs_planetarium', label: 'Kubah Proyeksi Langit', pos: [7.8, 0, -2.2], radius: 3.0, icon: '✨', action: 'panel:obsDome' },
    { id: 'obs_charts', label: 'Meja Bagan Bintang', pos: [-7.8, 0, -5.8], radius: 2.8, icon: '🗺', action: 'panel:obsCharts' },
    { id: 'obs_radio', label: 'Antena Radio & Meteor', pos: [7.8, 0, -5.8], radius: 2.8, icon: '📡', action: 'panel:obsRadio' },
    { id: 'obs_daynight', label: 'Ganti Siang / Malam', pos: [0, 0, -7.2], radius: 2.8, icon: '☀', action: 'panel:obsDayNight' },
    { id: 'exit_observatory', label: 'Keluar ke Kota', pos: [0, 0, 11.2], radius: 2.6, icon: '↩', action: 'goto:city' }
  ],
  mosque: [
    { id: 'mq_mihrab', label: 'Duduk di Ruang Salat — Tafakur', pos: [0, 0, -3.2], radius: 3.0, icon: '🕌', action: 'panel:mosquePray' },
    { id: 'mq_wudu', label: 'Tempat Wudu', pos: [-8.6, 0, 3.2], radius: 3.0, icon: '💧', action: 'panel:mosqueWudu' },
    { id: 'mq_books', label: 'Rak Al-Qur\u2019an & Buku', pos: [10.2, 0, 3.2], radius: 3.4, icon: '📚', action: 'panel:mosqueBooks' },
    { id: 'mq_keeper', label: 'Bicara dengan Penjaga Masjid', pos: [3.2, 0, 5.4], radius: 2.6, icon: '✧', action: 'dialog:keeper' },
    { id: 'exit_mosque', label: 'Keluar ke Kota', pos: [0, 0, 11.2], radius: 2.6, icon: '↩', action: 'goto:city' }
  ],
  station: [
    { id: 'st_ticket', label: 'Loket Tiket Kereta', pos: [-10.5, 0, 6.8], radius: 3.2, icon: '🎫', action: 'dialog:station_clerk' },
    { id: 'st_train', label: 'Naik Kereta ke Kota Aurora (30 koin)', pos: [0, 0, -6.4], radius: 3.4, icon: '🚆', action: 'panel:train' },
    { id: 'st_exit', label: 'Keluar ke Kota', pos: [0, 0, 11.4], radius: 2.6, icon: '↩', action: 'goto:city' }
  ],
  aurora: [
    { id: 'aurora_train', label: 'Naik Kereta ke Kota Astravia (30 koin)', pos: [0, 0, -7.5], radius: 3.5, icon: '🚆', action: 'panel:train' },
    { id: 'aurora_info', label: 'Papan Info Kota Aurora', pos: [0, 0, 11], radius: 3.0, icon: '✦', action: 'panel:auroraInfo' },
    { id: 'aurora_mission', label: 'Misi Jelajah Kota Aurora', pos: [0, 0, 12.2], radius: 3.0, icon: '🧭', action: 'panel:auroraMission' },
    { id: 'aurora_gallery', label: 'Lihat Galeri Aurora', pos: [-7.5, 0, 4], radius: 3.0, icon: '🎨', action: 'panel:auroraInfo' },
    { id: 'aurora_dome', label: 'Kubah Polaris — Pusat Cahaya Kutub', pos: [0, 0, -1.2], radius: 3.4, icon: '🌈', action: 'panel:auroraPolar' },
    { id: 'aurora_cafe', label: 'Mampir Kafe Aurora', pos: [14, 0, 9.5], radius: 3.2, icon: '☕', action: 'panel:auroraInfo' },
    { id: 'aurora_balloon', label: 'Baca Cuaca di Balon Cuaca', pos: [20, 0, -3.6], radius: 3.4, icon: '🎈', action: 'panel:auroraBalloon' },
    { id: 'skycafe', label: 'Mampir ke Kafe Langit', pos: [0, 5.2, 13.2], radius: 4.0, icon: '☕', action: 'panel:skyCafe' },
    { id: 'snowplay', label: 'Main di Taman Bermain Salju', pos: [0, 5.2, 8.5], radius: 4.0, icon: '⛄', action: 'panel:snowPlay' },
    { id: 'lift_foot', label: 'Naik Lift ke Teras Langit (Lantai 2)', pos: [0, 5.2, 1.6], radius: 2.8, icon: '🛗', action: 'panel:liftUp' },
    { id: 'lift_mid', label: 'Naik Lift ke Akademi (Lantai 3)', pos: [0, 10.4, -5.6], radius: 2.8, icon: '🛗', action: 'panel:liftUpTop' },
    { id: 'lift_down', label: 'Turun Lift ke Plaza (Lantai 1)', pos: [0, 5.2, 1.6], radius: 2.8, icon: '🛗', action: 'panel:liftDown' },
    { id: 'lift_topdown', label: 'Turun Lift ke Plaza (Lantai 1)', pos: [0, 10.4, -5.6], radius: 2.8, icon: '🛗', action: 'panel:liftDown' },
    { id: 'aurora_academy', label: 'Lihat Akademi Aurora', pos: [0, 10.4, -19.5], radius: 3.4, icon: '🎓', action: 'panel:auroraAcademy' }
  ],
  academy: [
    { id: 'ac_exit', label: 'Keluar ke Plaza Akademi', pos: [0, 0, 13.5], radius: 2.8, icon: '↩', action: 'goto:auroraTop' },
    { id: 'ac_polar', label: 'Belajar Cahaya Kutub', pos: [0, 0, -2.2], radius: 3.4, icon: '🌈', action: 'panel:auroraAcademyPolar' },
    { id: 'ac_weather', label: 'Belajar Udara & Cuaca', pos: [-11, 0, 9.2], radius: 3.2, icon: '🎈', action: 'panel:auroraAcademyWeather' },
    { id: 'ac_quiz', label: 'Kuis Cahaya Kutub & Udara', pos: [0, 0, -8.2], radius: 3.2, icon: '📝', action: 'panel:auroraQuizStart' },
    { id: 'ac_dome', label: 'Lihat Kubah Aurora', pos: [0, 0, -2.2], radius: 3.2, icon: '✦', action: 'panel:auroraAcademyPolar' }  ],
  galaxy: [
    ...GALAXY_EXHIBITS.map((e) => ({
      id: 'ex_' + e.id, label: e.name + ' — lihat penjelasan',
      pos: [e.side === 'left' ? -5.5 : 5.5, 0, e.pos[1]], radius: 2.9, icon: '🪐', action: 'panel:exhibit:' + e.id
    })),
    { id: 'galaxy_photo', label: '📸 Photobooth — ambil foto bersama', pos: [12.9, 0, 8.0], radius: 2.7, icon: '📸', action: 'panel:photobooth' },
    { id: 'exit_galaxy', label: 'Keluar ke Kota', pos: [0, 0, 11.0], radius: 2.4, icon: '↩', action: 'goto:city' }
  ]
};

/* ---------------- helpers ---------------- */

/* Layar Kota melayang: ganti id di bawah untuk mengganti video YouTube */
export const YOUTUBE_VIDEO = {
  id: 'aqz-KE-bpKQ',
  title: 'ASTRAVIA — Video Kota'
};
const cache = new Map();
function M(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.66, metalness: 0.06, ...opts }));
  return cache.get(key);
}
function G(color, intensity = 1.3) {
  const key = 'g' + color + intensity;
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.35, metalness: 0.2 }));
  return cache.get(key);
}
function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (p, w, h, d, color, x, y, z, opts) => mesh(p, new THREE.BoxGeometry(w, h, d), M(color, opts), x, y, z);
const cyl = (p, rt, rb, h, color, x, y, z, seg = 16, opts) => mesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), M(color, opts), x, y, z);
const sph = (p, r, color, x, y, z, seg = 16, opts) => mesh(p, new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)), M(color, opts), x, y, z);
const plane = (p, w, h, colorOrMat, x, y, z, opts = {}) => {
  const material = colorOrMat instanceof THREE.Material ? colorOrMat : M(colorOrMat, opts);
  return mesh(p, new THREE.PlaneGeometry(w, h), material, x, y, z);
};
function goldTrim(p, w, h, d, x, y, z) { return box(p, w, h, d, P.gold, x, y, z, { metalness: 0.7, roughness: 0.25 }); }
const rawBox = (p, w, h, d, m, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
const rawCyl = (p, rt, rb, h, m, x, y, z, seg = 16) => mesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

function signTexture(text, sub = '') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 256);
  ctx.fillStyle = 'rgba(247,241,228,0.96)';
  ctx.strokeStyle = 'rgba(232,196,106,1)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.roundRect(12, 12, 1000, 232, 36); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b2340'; ctx.textAlign = 'center';
  ctx.font = '600 84px Georgia, serif';
  ctx.fillText(text, 512, sub ? 128 : 156);
  if (sub) { ctx.fillStyle = '#8a6a2f'; ctx.font = '34px system-ui, sans-serif'; ctx.fillText(sub, 512, 190); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true });
}
function sign(p, text, sub, w, h, x, y, z, ry = 0) {
  const m = mesh(p, new THREE.PlaneGeometry(w, h), signTexture(text, sub), x, y, z);
  m.rotation.y = ry; return m;
}

function starField(count = 1600, radius = 260) {
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c1 = new THREE.Color(0xf7f1e4), c2 = new THREE.Color(0x9d86dd), c3 = new THREE.Color(0xe8c46a);
  for (let i = 0; i < count; i++) {
    const r = radius * (0.55 + Math.random() * 0.45);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(rand(-1, 1));
    arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    arr[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.7 + 5;
    arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = Math.random() > 0.75 ? c3 : Math.random() > 0.55 ? c2 : c1;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, opacity: 0.95, sizeAttenuation: true, depthWrite: false }));
}

function makePlanet(r, color, ringColor) {
  const g = new THREE.Group();
  const p = sph(g, r, color, 0, 0, 0, 24, { roughness: 0.8 });
  if (ringColor) {
    const ring = mesh(g, new THREE.RingGeometry(r * 1.35, r * 2.05, 40), M(ringColor, { side: THREE.DoubleSide, transparent: true, opacity: 0.6, metalness: 0.4 }), 0, 0, 0);
    ring.rotation.x = Math.PI / 2.3;
  }
  return { group: g, planet: p };
}

/* ================= CITY ================= */
/* footprints of the extra buildings; trees and lamps stay out of them */
const DISTRICT_ZONES = [
  [-25, 18, 14, 11], [25, 18, 13, 11], [25, -25, 13, 13],
  [-25, -25, 14, 11], [-35, 27, 12, 9], [34, 33, 18, 18]
];
const inDistrict = (x, z) => DISTRICT_ZONES.some(([bx, bz, bw, bd]) =>
  Math.abs(x - bx) < bw / 2 + 2.2 && Math.abs(z - bz) < bd / 2 + 2.2);

/* cheap soft glow used around lamps and neon */
let _halo = null;
function haloTexture() {
  if (_halo) return _halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  _halo = new THREE.CanvasTexture(c);
  return _halo;
}
function halo(parent, color, size, x, y, z, opacity = 0.5) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  sp.scale.set(size, size, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

const marbleTex = marbleTexture(); marbleTex.repeat.set(8, 8);
const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xffffff, roughness: 0.28, metalness: 0.12, envMapIntensity: 1.1 });
/* bahan kota/kafe/mal: tekstur prosedural yang sama seperti perpustakaan */
const cityMarbleTex = marbleTexture(1024); cityMarbleTex.repeat.set(6, 6);
const cityMarbleMat = new THREE.MeshStandardMaterial({ map: cityMarbleTex, color: 0xffffff, roughness: 0.3, metalness: 0.1, envMapIntensity: 1.15 });
const cityPlasterTex = plasterTexture('#f2e9d8'); cityPlasterTex.repeat.set(5, 2);
const cityWallMat = new THREE.MeshStandardMaterial({ map: cityPlasterTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
const cityPlasterTex2 = plasterTexture('#e9e6dd'); cityPlasterTex2.repeat.set(4, 3);
const cityWallMat2 = new THREE.MeshStandardMaterial({ map: cityPlasterTex2, color: 0xe9e6dd, roughness: 0.82, metalness: 0.03 });
const cityWoodTex = woodTexture('#8a6a50', '#6d513d', '#a9886c'); cityWoodTex.repeat.set(3, 2);
const cityWoodMat = new THREE.MeshStandardMaterial({ map: cityWoodTex, color: 0xffffff, roughness: 0.62, metalness: 0.04 });
const cityWoodLightTex = woodTexture('#b08d6c', '#8f6f4e', '#c8ab88'); cityWoodLightTex.repeat.set(2, 1);
const cityWoodLightMat = new THREE.MeshStandardMaterial({ map: cityWoodLightTex, color: 0xffffff, roughness: 0.58, metalness: 0.04 });
const cityWoodDarkMat = new THREE.MeshStandardMaterial({ map: cityWoodTex, color: 0xa8886c, roughness: 0.66, metalness: 0.04 });
const cityFabricTex = fabricTexture('#d9a7c7'); cityFabricTex.repeat.set(3, 1);
const cityFabricMat = new THREE.MeshStandardMaterial({ map: cityFabricTex, color: 0xffffff, roughness: 0.92, metalness: 0.0 });
const cityFabricCreamTex = fabricTexture('#f1e3c8'); cityFabricCreamTex.repeat.set(3, 1);
const cityFabricCreamMat = new THREE.MeshStandardMaterial({ map: cityFabricCreamTex, color: 0xffffff, roughness: 0.95, metalness: 0.0 });
const cityGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x9db4d8, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5, side: THREE.DoubleSide });
/* bahan luar ruangan: tanah, daun, dan air yang lebih nyata, tangkai halus */
const leafTexA = fabricTexture('#87ab8b'); leafTexA.repeat.set(3, 2);
const leafMatA = new THREE.MeshStandardMaterial({ map: leafTexA, color: 0xd7e8d2, roughness: 0.95, metalness: 0 });
const leafTexB = fabricTexture('#a4c099'); leafTexB.repeat.set(3, 2);
const leafMatB = new THREE.MeshStandardMaterial({ map: leafTexB, color: 0xe2efdc, roughness: 0.95, metalness: 0 });
const leafTexC = fabricTexture('#8fa8c8'); leafTexC.repeat.set(3, 2);
const leafMatC = new THREE.MeshStandardMaterial({ map: leafTexC, color: 0xdde8f5, roughness: 0.95, metalness: 0 });
const leafMats = [leafMatA, leafMatB, leafMatC];
const grassTex = stoneTexture('#2e463d', 'rgba(230,255,230,0.10)', 512, 10); grassTex.repeat.set(14, 14);
const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xb9d2c2, roughness: 0.96, metalness: 0.01 });
const sandTex = stoneTexture('#cdb083', 'rgba(255,250,230,0.20)', 512, 8); sandTex.repeat.set(12, 12);
const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xf0dfba, roughness: 0.9, metalness: 0.02 });
const nusaGroundTex = stoneTexture('#466b4e', 'rgba(240,255,230,0.12)', 512, 10); nusaGroundTex.repeat.set(12, 12);
const nusaGroundMat = new THREE.MeshStandardMaterial({ map: nusaGroundTex, color: 0xc4dcbc, roughness: 0.95, metalness: 0.01 });
const waterTex = marbleTexture(256); waterTex.repeat.set(2, 2);
const waterMat = new THREE.MeshPhysicalMaterial({ map: waterTex, color: 0x8ec7e8, transparent: true, opacity: 0.88, roughness: 0.1, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.4, emissive: 0x1c4a66, emissiveIntensity: 0.3 });
const waterMatSoft = new THREE.MeshPhysicalMaterial({ color: 0x9fd4ec, transparent: true, opacity: 0.8, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.3, emissive: 0x1f546e, emissiveIntensity: 0.28 });
const smoothSeg = (geo) => { geo.computeVertexNormals(); return geo; };
function buildCity(nebulaTex) {
  const g = new THREE.Group();
  /* ground */
  const groundTex = stoneTexture('#232f52', 'rgba(247,241,228,0.10)', 512, 10);
  groundTex.repeat.set(20, 20);
  const ground = plane(g, 200, 200, new THREE.MeshStandardMaterial({ map: groundTex, color: 0xffffff, roughness: 0.95, metalness: 0.02 }), 0, -0.02, 0);
  ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  /* plaza stone */
  const plazaTex = stoneTexture('#35436b', 'rgba(247,241,228,0.18)', 1024, 8);
  plazaTex.repeat.set(16, 16);
  const plaza = plane(g, 94, 94, new THREE.MeshPhysicalMaterial({ map: plazaTex, color: 0xffffff, roughness: 0.34, metalness: 0.08, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1.15 }), 0, 0.0, 0);
  plaza.rotation.x = -Math.PI / 2;
  plaza.castShadow = false;
  /* paths */
  const pathMat = cityMarbleMat;
  [[0, 0.02, 0, 10, 80], [0, 0.02, 0, 70, 8]].forEach(([x, y, z, w, d]) => {
    const p = plane(g, w, d, pathMat, x, y, z); p.rotation.x = -Math.PI / 2;
  });
  const trim = plane(g, 3, 72, P.gold, 0, 0.03, 0, { metalness: 0.6 });
  trim.rotation.x = -Math.PI / 2; trim.material.transparent = true; trim.material.opacity = 0.25;

  /* library facade */
  const lib = new THREE.Group(); lib.position.set(0, 0, -31); g.add(lib);
  rawBox(lib, 36, 3, 26, cityWallMat, 0, 1.5, 0);
  rawBox(lib, 32, 15, 20, cityWallMat, 0, 9, -1);
  rawBox(lib, 33, 1, 21, cityWallMat2, 0, 4, -1);
  rawBox(lib, 30, 2, 19, cityMarbleMat, 0, 16.5, -1);
  /* gold trims */
  for (let i = 0; i < 4; i++) goldTrim(lib, 33, 0.28, 0.4, 0, 2.2 + i * 4.2, 9.2);
  goldTrim(lib, 33, 0.5, 21.5, 0, 12.6, -1);
  /* columns */
  for (let i = -3; i <= 3; i++) {
    rawCyl(lib, 0.75, 0.85, 12, cityMarbleMat, i * 4.6, 8, 9.2, 14);
    cyl(lib, 1.05, 1.05, 0.4, P.gold, i * 4.6, 14.1, 9.2, 14, { metalness: 0.7 });
    cyl(lib, 1.0, 1.0, 0.35, P.gold, i * 4.6, 1.95, 9.2, 14, { metalness: 0.7 });
  }
  /* glass front */
  const glass = plane(lib, 30, 11, new THREE.MeshPhysicalMaterial({
    color: 0x8fb4d8, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6, side: THREE.DoubleSide
  }), 0, 8.3, 9.4);
  /* mullions */
  for (let i = -5; i <= 5; i++) goldTrim(lib, 0.14, 11, 0.22, i * 3, 8.3, 9.45);
  goldTrim(lib, 30, 0.14, 0.22, 0, 8.3, 9.45);
  goldTrim(lib, 30, 0.14, 0.22, 0, 4.2, 9.45);
  /* warm interior glow from door */
  plane(lib, 5.2, 7.6, G(0xffe4a8, 0.85), 0, 3.9, 9.5);
  /* steps */
  for (let i = 0; i < 4; i++) rawBox(lib, 15 - i * 1.2, 0.35, 1.6 + i * 1.1, cityMarbleMat, 0, 0.18 + i * 0.34, 10.2 + i * 0.9);
  /* dome */
  const dome = mesh(lib, smoothSeg(new THREE.SphereGeometry(8, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)), M(0x33406b, { roughness: 0.34, metalness: 0.42, envMapIntensity: 1.2 }), 0, 20, -2);
  dome.scale.set(1, 0.65, 1);
  mesh(lib, new THREE.TorusGeometry(8, 0.22, 8, 40), M(P.gold, { metalness: 0.8, roughness: 0.2 }), 0, 20, -2).rotation.x = Math.PI / 2;
  /* spire */
  cyl(lib, 0.06, 0.34, 4.5, P.gold, 0, 25, -2, 8, { metalness: 0.85 });
  sph(lib, 0.45, P.gold, 0, 27.5, -2, 12, { metalness: 0.8, emissive: 0x8a6a2f, emissiveIntensity: 0.4 });
  /* sign */
  sign(lib, 'ASTRAVIA LIBRARY', 'Elegant Galaxy Library', 13, 3.2, 0, 17.3, 9.35);
  /* hanging banners and star emblems on the facade */
  [-11.8, 11.8].forEach((bx) => {
    goldTrim(lib, 1.8, 0.16, 0.18, bx, 13.4, 9.3);
    plane(lib, 1.5, 5.6, M(0x5c4d8f, { roughness: 0.6 }), bx, 10.4, 9.32);
    mesh(lib, new THREE.CircleGeometry(0.34, 16), G(0xe8c46a, 1.2), bx, 11.6, 9.36);
    goldTrim(lib, 1.6, 0.12, 0.16, bx, 7.55, 9.32);
  });
  const spot1 = new THREE.SpotLight(0xffe8bd, 60, 46, 0.7, 0.6, 1.6); spot1.position.set(0, 13, 10); lib.add(spot1);
  spot1.castShadow = true; spot1.shadow.mapSize.set(1024, 1024); spot1.shadow.bias = -0.002;
  const st = new THREE.Object3D(); st.position.set(0, 0, 0); lib.add(st); spot1.target = st;

  /* cafe */
  const cafe = new THREE.Group(); cafe.position.set(-29, 0, -6); g.add(cafe);
  rawBox(cafe, 16, 6, 13, cityWallMat, 0, 3, 0);
  rawBox(cafe, 16.6, 0.6, 13.6, cityWoodLightMat, 0, 6.2, 0);
  plane(cafe, 10, 3.2, G(0xffcf8f, 0.8), 0, 2.6, 6.55);
  for (let i = -4; i <= 4; i++) box(cafe, 0.16, 3.4, 0.3, P.wood, i * 1.6, 2.6, 6.55);
  /* awning */
  for (let i = 0; i < 6; i++) {
    const a = rawBox(cafe, 2.6, 0.16, 3, i % 2 ? cityFabricCreamMat : cityFabricMat, -6.5 + i * 2.6, 4.6, 7.4);
    a.rotation.x = -0.22;
  }
  sign(cafe, 'COZY CAFÉ', 'Korean cozy corner', 7, 1.7, 0, 5.6, 6.7);
  mesh(cafe, new THREE.BoxGeometry(15.6, 0.08, 0.08), G(0xffd9a0, 1.2), 0, 5.95, 6.62);
  const cafeFront = new THREE.PointLight(0xffd9a0, 36, 16, 1.8); cafeFront.position.set(0, 3.2, 8.2); cafe.add(cafeFront);
  mesh(cafe, new THREE.BoxGeometry(0.08, 0.08, 12.6), G(0xe8c46a, 1), 7.5, 5.95, 0);
  /* outdoor tables */
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Group(); t.position.set(-36 + i * 5.5, 0, 3); g.add(t);
    rawCyl(t, 0.7, 0.7, 0.1, cityMarbleMat, 0, 1, 0, 14);
    rawCyl(t, 0.1, 0.12, 1, cityWoodDarkMat, 0, 0.5, 0, 8);
    cyl(t, 0.45, 0.5, 0.08, 0xcfd8d0, 0, 0.42, 0, 10);
    for (let k = 0; k < 2; k++) {
      const ch = new THREE.Group(); ch.position.set(k ? 1.15 : -1.15, 0, 0); t.add(ch);
      rawBox(ch, 0.55, 0.08, 0.55, cityWoodLightMat, 0, 0.5, 0);
      rawBox(ch, 0.55, 0.6, 0.08, cityWoodLightMat, 0, 0.85, -0.26);
      [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([x, z]) => box(ch, 0.06, 0.5, 0.06, P.wood, x, 0.25, z));
    }
  }

  /* mall */
  const mall = new THREE.Group(); mall.position.set(29, 0, -6); g.add(mall);
  rawBox(mall, 20, 12, 18, cityWallMat2, 0, 6, 0);
  rawBox(mall, 21, 1, 19, cityMarbleMat, 0, 12.5, 0);
  const mallGlass = plane(mall, 16, 9, cityGlassMat, 0, 5.5, 9.05);
  mallGlass.material.side = THREE.DoubleSide;
  for (let i = -3; i <= 3; i++) goldTrim(mall, 0.14, 9, 0.2, i * 2.7, 5.5, 9.1);
  for (let i = 0; i < 3; i++) goldTrim(mall, 17, 0.14, 0.2, 0, 2 + i * 3.2, 9.1);
  const mallRoof = mesh(mall, new THREE.CylinderGeometry(11, 11, 18, 24, 1, false, 0, Math.PI), cityMarbleMat, 0, 12.4, 0);
  mesh(mall, new THREE.BoxGeometry(21, 0.22, 0.22), G(0xe8c46a, 0.9), 0, 12.2, 9.0);
  mesh(mall, new THREE.BoxGeometry(21, 0.22, 0.22), G(0xe8c46a, 0.9), 0, 12.2, -9.0);
  mesh(mall, new THREE.BoxGeometry(0.22, 0.22, 18), G(0xe8c46a, 0.9), 9.5, 12.2, 0);
  mesh(mall, new THREE.BoxGeometry(0.22, 0.22, 18), G(0xe8c46a, 0.9), -9.5, 12.2, 0);
  mallRoof.rotation.z = Math.PI / 2; mallRoof.rotation.y = Math.PI / 2; mallRoof.scale.set(1, 0.55, 1);
  sign(mall, 'MINI MALL', 'Fashion · Studio · Decor', 9, 2, 0, 10.1, 9.2);
  plane(mall, 6, 6, G(0xfff0c6, 0.65), 0, 3.3, 9.2);
  mesh(mall, new THREE.BoxGeometry(17.5, 0.09, 0.09), G(0xffe2a8, 1.3), 0, 9.6, 9.16);
  mesh(mall, new THREE.BoxGeometry(0.09, 0.09, 17.4), G(0xe8c46a, 1.1), 9.55, 9.6, 0);
  mesh(mall, new THREE.BoxGeometry(0.09, 0.09, 17.4), G(0xe8c46a, 1.1), -9.55, 9.6, 0);
  const mallFront = new THREE.PointLight(0xffe2a8, 44, 20, 1.8); mallFront.position.set(0, 4, 11); mall.add(mallFront);

  /* outdoor learning gazebo */
  const out = new THREE.Group(); out.position.set(0, 0, 29); g.add(out);
  rawCyl(out, 7, 7, 0.4, cityMarbleMat, 0, 0.2, 0, 48);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    cyl(out, 0.14, 0.14, 4.6, P.gold, Math.cos(a) * 6, 2.5, Math.sin(a) * 6, 8, { metalness: 0.6 });
  }
  const gdome = mesh(out, smoothSeg(new THREE.SphereGeometry(6.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)), new THREE.MeshPhysicalMaterial({
    color: 0xcfe0ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide
  }), 0, 0.35, 0);
  gdome.scale.y = 0.62;
  mesh(out, new THREE.TorusGeometry(6.4, 0.16, 6, 40), M(P.gold, { metalness: 0.7 }), 0, 0.5, 0).rotation.x = Math.PI / 2;
  rawBox(out, 7, 2.6, 0.3, new THREE.MeshStandardMaterial({ color: 0x22305c, roughness: 0.35, metalness: 0.25, envMapIntensity: 1.1 }), 0, 2.4, -4.6);
  sign(out, 'OUTDOOR LEARNING', 'Belajar di bawah bintang', 6.4, 1.6, 0, 4.3, -4.4);
  /* benches around */
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const b = new THREE.Group(); b.position.set(Math.cos(a) * 9.5, 0, Math.sin(a) * 9.5); b.rotation.y = -a; out.add(b);
    rawBox(b, 3, 0.14, 0.8, cityFabricCreamMat, 0, 0.5, 0);
    rawBox(b, 3, 0.6, 0.12, cityWoodLightMat, 0, 0.85, -0.36);
    box(b, 0.12, 0.5, 0.7, P.gold, -1.3, 0.25, 0);
    box(b, 0.12, 0.5, 0.7, P.gold, 1.3, 0.25, 0);
  }

  /* fountain */
  const f = new THREE.Group(); f.position.set(0, 0, 0); g.add(f);
  rawCyl(f, 4, 4.2, 0.6, cityMarbleMat, 0, 0.3, 0, 32);
  const fw1 = cyl(f, 3.6, 3.6, 0.15, 0x6ea8c8, 0, 0.62, 0, 48); fw1.material = waterMat; fw1.castShadow = false;
  rawCyl(f, 0.5, 0.9, 1.6, cityMarbleMat, 0, 1.2, 0, 16);
  rawCyl(f, 2.2, 2.2, 0.16, cityMarbleMat, 0, 2, 0, 24);
  const fw2 = cyl(f, 1.9, 1.9, 0.1, 0x7fb9d8, 0, 2.1, 0, 40); fw2.material = waterMatSoft; fw2.castShadow = false;
  sph(f, 0.4, P.gold, 0, 2.6, 0, 14, { metalness: 0.9, roughness: 0.2 });
  const fountainLight = new THREE.PointLight(0xa9d8ff, 16, 20); fountainLight.position.set(0, 2.4, 0); f.add(fountainLight);
  const fountainWarm = new THREE.PointLight(0xffe6b8, 6, 12, 1.8); fountainWarm.position.set(0, 3.4, 0); f.add(fountainWarm);
  halo(f, 0xa9d8ff, 6.2, 0, 1.4, 0, 0.22);
  halo(f, 0xffe9b8, 2.4, 0, 2.6, 0, 0.45);
  [[6.2, 0.6], [8.6, 0.4]].forEach(([r, op]) => {
    const ring = mesh(f, new THREE.RingGeometry(r, r + 0.12, 64), M(P.gold, { metalness: 0.6, transparent: true, opacity: op, side: THREE.DoubleSide }), 0, 0.03, 0);
    ring.rotation.x = -Math.PI / 2;
  });

  /* trees & lamps */
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.2;
    const r = rand(11, 22);
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85;
    if (Math.abs(x) < 9 || Math.abs(z) < 10) continue;
    if (inDistrict(x, z)) continue;
    const tr = new THREE.Group(); tr.position.set(x, 0, z); g.add(tr);
    rawCyl(tr, 0.22, 0.32, 2.4, cityWoodDarkMat, 0, 1.2, 0, 20);
    const cr = rand(1.2, 1.8), lm = leafMats[i % 3];
    mesh(tr, smoothSeg(new THREE.SphereGeometry(cr, 28, 20)), lm, 0, 3.35, 0);
    mesh(tr, smoothSeg(new THREE.SphereGeometry(cr * 0.62, 22, 16)), lm, 0.72, 2.75, 0.28);
    mesh(tr, smoothSeg(new THREE.SphereGeometry(cr * 0.55, 22, 16)), lm, -0.66, 2.85, -0.24);
    sph(tr, 0.7, P.cream, 0.6, 2.6, 0.3, 18, { emissive: 0x6a7fb0, emissiveIntensity: 0.2 });
  }
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = Math.cos(a) * 26, z = Math.sin(a) * 22;
    if (Math.abs(x) < 8 && z > -20) continue;
    if (inDistrict(x, z)) continue;
    const lamp = new THREE.Group(); lamp.position.set(x, 0, z); g.add(lamp);
    cyl(lamp, 0.1, 0.16, 4.2, P.gold, 0, 2.1, 0, 8, { metalness: 0.7 });
    sph(lamp, 0.42, 0xffe9b8, 0, 4.4, 0, 12, { emissive: 0xffd98a, emissiveIntensity: 1.8 });
    const pool = mesh(lamp, new THREE.CircleGeometry(2, 20), poolMat, 0, 0.045, 0);
    pool.rotation.x = -Math.PI / 2;
    halo(lamp, 0xffd98a, 3.4, 0, 4.4, 0, 0.5);
  }
  /* lampu hangat kecil di tiang yang sudah ada (di atas kepala pemain) */
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = Math.cos(a) * 26, z = Math.sin(a) * 22;
    if (Math.abs(x) < 8 && z > -20) continue;
    if (inDistrict(x, z)) continue;
    const pl2 = new THREE.PointLight(0xffd98a, 7, 11, 1.8); pl2.position.set(x, 4.1, z); g.add(pl2);
  }
  /* floating crystals */
  const crystalGeo = new THREE.OctahedronGeometry(0.4);
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(8, 30);
    const c = new THREE.Mesh(crystalGeo, G(i % 2 ? 0xc4b5e8 : 0xe8c46a, 0.9));
    c.position.set(Math.cos(a) * r, rand(5, 12), Math.sin(a) * r);
    c.userData.float = Math.random() * 6;
    c.userData.noMerge = true;
    g.add(c);
    g.userData.crystals = g.userData.crystals || [];
    g.userData.crystals.push(c);
  }
  /* lanterns & fireflies */
  const pts = [];
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(3, 40);
    pts.push(Math.cos(a) * r, rand(0.4, 9), Math.sin(a) * r);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe6b0, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })));

  /* street detail near the plaza */
  [[-6.5, 7], [6.5, 7], [-6.5, 15], [6.5, 15]].forEach(([x, z], i) => {
    const pl = new THREE.Group(); pl.position.set(x, 0, z); g.add(pl);
    rawCyl(pl, 0.75, 0.6, 0.9, cityMarbleMat, 0, 0.45, 0, 12);
    mesh(pl, smoothSeg(new THREE.SphereGeometry(0.9, 26, 18)), leafMats[i % 3], 0, 1.55, 0);
    sph(pl, 0.42, 0xe8c46a, 0.32, 1.9, 0.28, 10, { emissive: 0xc99a3a, emissiveIntensity: 0.35 });
    sph(pl, 0.3, 0xd9a7c7, -0.35, 1.75, 0.3, 10, { emissive: 0x9a5a78, emissiveIntensity: 0.3 });
  });
  [[-5.6, 10.5], [5.6, 10.5]].forEach(([x, z]) => {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(b);
    rawBox(b, 3, 0.16, 0.9, cityWoodLightMat, 0, 0.55, 0);
    rawBox(b, 3, 0.7, 0.14, cityWoodLightMat, 0, 0.9, -0.38);
    box(b, 0.14, 0.55, 0.8, P.gold, -1.25, 0.28, 0, { metalness: 0.4 });
    box(b, 0.14, 0.55, 0.8, P.gold, 1.25, 0.28, 0, { metalness: 0.4 });
  });

  /* extra districts, market, hotel and observatory */
  addCityDistricts(g);

  /* mosque on the east side of the plaza */
  addMosque(g);

  /* stasiun kereta di tepi selatan */
  addStation(g);

  /* floating YouTube screen above the plaza */
  addYoutubeScreen(g);

  /* beacon doors markers */
  addDoorMarker(g, 'library', 0, -16.5);
  addDoorMarker(g, 'cafe', -29, 2.5);
  addDoorMarker(g, 'mall', 29, 5.5);
  addDoorMarker(g, 'outdoor', 0, 21.5);
  addDoorMarker(g, 'observatory', 25, 9.5);
  addDoorMarker(g, 'mosque', 27.0, 33);
  addDoorMarker(g, 'station', -28, 27.5);
  addDoorMarker(g, 'galaxy', -25, 9.8);

  return g;
}

/* Masjid Al-Astra: dome, four minarets, arched entrance and a courtyard.
   Front faces -x, toward the plaza. */
function addMosque(g) {
  const mq = new THREE.Group(); mq.position.set(34, 0, 33); g.add(mq);
  const wall = 0xf4eddd, domeColor = 0x2e8b83;

  /* marble courtyard */
  const court = mesh(mq, new THREE.BoxGeometry(16, 0.35, 16), marbleMat, 0, 0.17, 0);
  court.castShadow = false;
  /* path from the plaza to the gate */
  const path = plane(mq, 14, 3, P.cream, -15, 0.36, 0, { roughness: 0.5 });
  path.rotation.x = -Math.PI / 2;

  /* prayer hall */
  rawBox(mq, 11, 9, 14, cityWallMat, 1.2, 4.5, 0);
  rawBox(mq, 11.8, 0.6, 14.8, cityMarbleMat, 1.2, 9.3, 0);
  goldTrim(mq, 0.3, 0.24, 14.2, -4.32, 8.4, 0);
  goldTrim(mq, 0.3, 0.24, 14.2, 6.72, 8.4, 0);
  goldTrim(mq, 11.2, 0.24, 0.3, 1.2, 8.4, 7.32);
  goldTrim(mq, 11.2, 0.24, 0.3, 1.2, 8.4, -7.32);

  /* dome drum and dome */
  rawCyl(mq, 4.3, 4.5, 1.8, cityWallMat, 1.2, 10.5, 0, 48);
  mesh(mq, new THREE.TorusGeometry(4.45, 0.2, 8, 40), M(P.gold, { metalness: 0.8, roughness: 0.22 }), 1.2, 11.4, 0).rotation.x = Math.PI / 2;
  const dome = mesh(mq, smoothSeg(new THREE.SphereGeometry(4.8, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)), M(domeColor, { roughness: 0.16, metalness: 0.5, envMapIntensity: 1.4 }), 1.2, 11.4, 0);
  dome.scale.y = 1.02;
  /* gold ribs over the dome */
  for (let i = 0; i < 4; i++) {
    const rib = mesh(mq, new THREE.TorusGeometry(4.82, 0.07, 6, 28, Math.PI), M(P.gold, { metalness: 0.75, roughness: 0.25 }), 1.2, 11.42, 0);
    rib.rotation.z = Math.PI / 2;
    rib.rotation.y = (i / 4) * Math.PI;
  }

  /* finial and crescent */
  cyl(mq, 0.1, 0.22, 2.2, P.gold, 1.2, 16.6, 0, 8, { metalness: 0.85 });
  const crescent = mesh(mq, new THREE.TorusGeometry(0.85, 0.2, 8, 24, Math.PI * 1.35), M(P.gold, { metalness: 0.9, roughness: 0.2, emissive: 0x8a6a2f, emissiveIntensity: 0.35 }), 1.2, 18.3, 0);
  crescent.rotation.set(0, -Math.PI / 2, Math.PI * 0.35);
  halo(mq, 0x7fe0d0, 24, 1.2, 12, 0, 0.14);

  /* four minarets */
  [[-4.6, -7.6], [-4.6, 7.6], [6.6, -7.6], [6.6, 7.6]].forEach(([mx, mz]) => {
    rawBox(mq, 2, 3.2, 2, cityWallMat, mx, 1.6, mz);
    goldTrim(mq, 1.9, 0.2, 1.9, mx, 3.3, mz);
    rawCyl(mq, 0.72, 0.92, 10.5, cityWallMat, mx, 8.5, mz, 32);
    cyl(mq, 1.25, 1.0, 0.4, P.cream, mx, 13.9, mz, 16);
    mesh(mq, new THREE.TorusGeometry(1.3, 0.1, 6, 24), M(P.gold, { metalness: 0.8 }), mx, 14.1, mz).rotation.x = Math.PI / 2;
    cyl(mq, 0.55, 0.65, 2.4, wall, mx, 15.3, mz, 12);
    const cap = mesh(mq, smoothSeg(new THREE.SphereGeometry(1.0, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), M(domeColor, { roughness: 0.28, metalness: 0.4, envMapIntensity: 1.3 }), mx, 16.4, mz);
    cap.scale.y = 1.1;
    cyl(mq, 0.07, 0.14, 1.2, P.gold, mx, 18.4, mz, 6, { metalness: 0.85 });
    sph(mq, 0.16, P.gold, mx, 19.1, mz, 10, { emissive: 0x8a6a2f, emissiveIntensity: 0.5 });
  });

  /* arched entrance on the plaza side */
  box(mq, 0.24, 6.8, 5.2, P.gold, -4.42, 3.4, 0, { metalness: 0.6, roughness: 0.3 });
  const doorGlow = plane(mq, 4.4, 6.2, G(0xffe8bd, 0.5), -4.57, 3.3, 0);
  doorGlow.rotation.y = -Math.PI / 2;
  const arch = mesh(mq, new THREE.TorusGeometry(2.1, 0.24, 8, 28, Math.PI), M(P.gold, { metalness: 0.7, roughness: 0.25 }), -4.42, 5.7, 0);
  arch.rotation.set(0, -Math.PI / 2, 0);
  /* entry steps */
  for (let i = 0; i < 3; i++) box(mq, 0.9, 0.28, 7.6 - i * 0.6, P.cream, -5.0 - i * 0.85, 0.14 + i * 0.26, 0);
  /* sign over the door */
  sign(mq, 'MASJID AL-ASTRA', 'Rumah ibadah & ketenangan', 8.4, 1.5, -4.6, 8.35, 0, -Math.PI / 2);

  /* arched windows on the front */
  [-4.4, 4.4].forEach((wz) => {
    box(mq, 0.22, 2.9, 2.0, P.gold, -4.42, 3.6, wz, { metalness: 0.6 });
    const win = plane(mq, 1.6, 2.4, G(0xffe2b0, 0.6), -4.56, 3.6, wz);
    win.rotation.y = -Math.PI / 2;
  });
  /* side windows */
  [-2, 1.4, 4.8].forEach((wx) => {
    box(mq, 1.9, 2.9, 0.22, P.gold, wx, 4.2, 7.02, { metalness: 0.6 });
    plane(mq, 1.6, 2.4, G(0xffdda8, 0.55), wx, 4.2, 7.15);
    box(mq, 1.9, 2.9, 0.22, P.gold, wx, 4.2, -7.02, { metalness: 0.6 });
    plane(mq, 1.6, 2.4, G(0xffdda8, 0.55), wx, 4.2, -7.15).rotation.y = Math.PI;
  });

  /* wudu fountain in the courtyard */
  cyl(mq, 1.2, 1.4, 0.6, P.marble, -6.4, 0.5, 5.4, 20);
  cyl(mq, 1.0, 1.0, 0.12, 0x6ea8c8, -6.4, 0.72, 5.4, 20, { roughness: 0.1, metalness: 0.5 });
  cyl(mq, 0.22, 0.36, 0.9, P.marble, -6.4, 1.1, 5.4, 12);
  sph(mq, 0.28, P.gold, -6.4, 1.7, 5.4, 12, { metalness: 0.85 });

  /* courtyard lanterns */
  [[-7, -7], [-7, 7]].forEach(([lx, lz]) => {
    cyl(mq, 0.09, 0.13, 4.4, P.gold, lx, 2.2, lz, 8, { metalness: 0.7 });
    sph(mq, 0.36, 0xffe9b8, lx, 4.6, lz, 12, { emissive: 0xffd98a, emissiveIntensity: 1.6 });
    halo(mq, 0xffd98a, 3, lx, 4.6, lz, 0.45);
  });

  return mq;
}

/* extra city districts: gallery, observatory, hotel, market, transit stop, skyline */
function addCityDistricts(g) {
  /* --- Galaxy Gallery --- */
  const gal = new THREE.Group(); gal.position.set(-25, 0, 18); g.add(gal);
  rawBox(gal, 12, 7.5, 9, cityWallMat, 0, 3.75, 0);
  rawBox(gal, 13.2, 0.6, 9.9, cityMarbleMat, 0, 7.75, 0);
  goldTrim(gal, 13, 0.22, 0.3, 0, 6.4, -4.68);
  goldTrim(gal, 13, 0.22, 0.3, 0, 0.9, -4.68);
  for (let i = -2; i <= 2; i++) cyl(gal, 0.26, 0.3, 4.9, P.ivory, i * 2.3, 2.45, -4.72, 10);
  [0xd9a7c7, 0xc4b5e8, 0xe8c46a].forEach((c, i) => {
    mesh(gal, new THREE.PlaneGeometry(2.2, 4), G(c, 0.5), -3 + i * 3, 3.05, -4.62).rotation.y = Math.PI;
  });
  mesh(gal, new THREE.BoxGeometry(8, 0.22, 5), new THREE.MeshPhysicalMaterial({ color: 0xbcd0ea, transparent: true, opacity: 0.42, roughness: 0.07, metalness: 0.2 }), 0, 8.4, 0);
  sign(gal, 'GALAXY GALLERY', 'Museum luar angkasa · 10 diorama', 7.6, 1.8, 0, 6.05, -4.9, Math.PI);
  /* lit display windows on the plaza-facing side */
  [[3.1, 0xd9a7c7], [3.1, 0xc4b5e8], [5.4, 0xe8c46a]].forEach(([wy, c], i) => {
    mesh(gal, new THREE.PlaneGeometry(1.8, 2.2), G(c, 0.55), 6.03, wy, -2.4 + i * 2.4).rotation.y = Math.PI / 2;
  });
  mesh(gal, new THREE.CircleGeometry(0.55, 18), G(0xe8c46a, 0.9), 6.05, 6.1, 1.2).rotation.y = Math.PI / 2;
  [-5.2, 5.2].forEach((px) => {
    box(gal, 2.2, 0.9, 1.4, P.cream, px, 0.45, -4.1);
    mesh(gal, smoothSeg(new THREE.SphereGeometry(0.62, 24, 16)), leafMatA, px, 1.25, -4.1);
    sph(gal, 0.3, 0xd9a7c7, px + 0.4, 1.5, -4.2, 10, { emissive: 0x9a5a78, emissiveIntensity: 0.25 });
  });

  /* --- Astra Observatory --- */
  const obs = new THREE.Group(); obs.position.set(25, 0, 18); g.add(obs);
  rawCyl(obs, 5.3, 5.8, 4.7, cityWallMat2, 0, 2.35, 0, 48);
  cyl(obs, 5.55, 5.55, 0.32, P.gold, 0, 4.78, 0, 28, { metalness: 0.75 });
  const dome = mesh(obs, smoothSeg(new THREE.SphereGeometry(4.75, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)), M(0x33406b, { roughness: 0.32, metalness: 0.45, envMapIntensity: 1.25 }), 0, 4.9, 0);
  dome.scale.y = 0.85;
  mesh(obs, new THREE.TorusGeometry(4.78, 0.16, 8, 40), M(P.gold, { metalness: 0.8 }), 0, 4.92, 0).rotation.x = Math.PI / 2;
  mesh(obs, new THREE.BoxGeometry(0.7, 0.08, 6.2), G(0x9d86dd, 0.7), 0, 8.3, 0);
  const tube = cyl(obs, 0.4, 0.58, 6, 0xc9d4e6, 1.2, 9.1, -0.8, 14, { metalness: 0.6, roughness: 0.3 });
  tube.rotation.set(1.15, 0, 0.3);
  sph(obs, 0.34, P.gold, 3.4, 10.5, -1.8, 12, { metalness: 0.85 });
  plane(obs, 1.9, 2.9, G(0xffe2a8, 0.85), 0, 1.45, -5.82).rotation.y = Math.PI;
  sign(obs, 'ASTRA OBSERVATORY', 'Amati bintang', 7.4, 1.8, 0, 6.2, -5.95, Math.PI);
  halo(obs, 0xc4b5e8, 9, 0, 6.4, 0, 0.16);
  for (let i = 0; i < 3; i++) box(obs, 5 - i * 0.8, 0.28, 1.2 + i * 0.8, P.cream, 0, 0.14 + i * 0.26, 5.9 + i * 0.6);
  /* round portholes around the base */
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const px = Math.cos(a) * 5.62, pz = Math.sin(a) * 5.62;
    const hole = mesh(obs, new THREE.CircleGeometry(0.28, 14), G(0xffe0a8, 0.85), px, 3.4, pz);
    hole.rotation.y = Math.atan2(px, pz);
  }

  /* --- Aurora Hotel --- */
  const hotel = new THREE.Group(); hotel.position.set(25, 0, -25); g.add(hotel);
  rawBox(hotel, 11, 17, 10, cityWallMat2, 0, 8.5, 0);
  rawBox(hotel, 12.2, 0.7, 11.2, cityMarbleMat, 0, 17.3, 0);
  goldTrim(hotel, 11.4, 0.28, 0.3, 0, 16.5, 5.1);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      if (Math.random() < 0.08) continue;
      mesh(hotel, new THREE.PlaneGeometry(1.2, 1.5), G(0xffe0a8, 0.8), -4.5 + col * 1.8, 2.6 + row * 2.5, 5.06);
      mesh(hotel, new THREE.PlaneGeometry(1.1, 1.45), G(0xffd9a0, 0.65), -5.56, 2.6 + row * 2.5, -3.6 + col * 1.45).rotation.y = -Math.PI / 2;
      mesh(hotel, new THREE.PlaneGeometry(1.1, 1.45), G(0xffd9a0, 0.65), 5.56, 2.6 + row * 2.5, -3.6 + col * 1.45).rotation.y = Math.PI / 2;
    }
    goldTrim(hotel, 11.2, 0.1, 0.12, 0, 1.85 + row * 2.5, 5.1);
  }
  goldTrim(hotel, 0.18, 15.4, 0.2, 0, 8.6, 5.08);
  plane(hotel, 3.2, 3.4, G(0xfff0c6, 0.85), 0, 1.7, 5.08);
  box(hotel, 5.4, 0.3, 2.2, P.gold, 0, 3.7, 6);
  sign(hotel, 'AURORA HOTEL', 'Kamar bintang', 7.2, 1.7, 0, 15.2, 5.2);
  cyl(hotel, 0.08, 0.16, 4, P.gold, 3.6, 19.6, 0, 6, { metalness: 0.8 });
  sph(hotel, 0.3, 0xffe9b8, 3.6, 21.7, 0, 10, { emissive: 0xffd98a, emissiveIntensity: 1.5 });
  halo(hotel, 0xffd98a, 2.6, 3.6, 21.7, 0, 0.5);
  halo(hotel, 0xffe0a8, 7, 0, 8, 5.4, 0.12);

  /* --- Nebula Market --- */
  const mk = new THREE.Group(); mk.position.set(-25, 0, -25); g.add(mk);
  rawBox(mk, 12, 0.3, 9, cityWoodMat, 0, 0.15, 0);
  [[-5.4, -3.8], [5.4, -3.8], [-5.4, 3.8], [5.4, 3.8]].forEach(([px, pz]) => {
    rawCyl(mk, 0.16, 0.2, 4.4, cityWoodDarkMat, px, 2.2, pz, 8);
  });
  for (let i = 0; i < 5; i++) {
    const strip = rawBox(mk, 2.7, 0.14, 9.6, i % 2 ? cityFabricCreamMat : cityFabricMat, -5.1 + i * 2.55, 4.55, 0);
    strip.rotation.z = 0.1;
  }
  mesh(mk, new THREE.BoxGeometry(12.2, 0.1, 0.1), G(0xffe2a8, 1.2), 0, 4.2, 4.86);
  sign(mk, 'NEBULA MARKET', 'Buah & kerajinan', 7, 1.6, 0, 5.35, 4.9);
  [[-3.6, -1], [0, -1], [3.6, -1]].forEach(([px, pz], i) => {
    rawBox(mk, 2.8, 1, 1.6, cityWoodLightMat, px, 0.5, pz);
    rawBox(mk, 2.5, 0.14, 1.3, cityMarbleMat, px, 1.05, pz);
    for (let k = 0; k < 5; k++) {
      sph(mk, 0.18, [0xe8a06a, 0xd9a7c7, 0x9dbb9a, 0xe8c46a, 0xd88a6a][(i + k) % 5], px - 0.9 + k * 0.45, 1.24, pz + (k % 2 ? 0.18 : -0.18), 8, { roughness: 0.75 });
    }
    cyl(mk, 0.035, 0.035, 0.8, P.gold, px, 3.7, pz, 6);
    sph(mk, 0.22, 0xffe9b8, px, 3.35, pz, 10, { emissive: 0xffd98a, emissiveIntensity: 1.4 });
    halo(mk, 0xffd98a, 1.9, px, 3.35, pz, 0.5);
  });
  rawBox(mk, 2.6, 1.6, 0.7, cityWoodLightMat, -4.4, 0.8, 3.4);
  rawBox(mk, 2.4, 1.4, 0.6, cityWoodLightMat, 4.4, 0.7, 3.4);

  /* --- Astra Transit --- */
  const tr = new THREE.Group(); tr.position.set(-35, 0, 27); g.add(tr);
  rawBox(tr, 9, 0.28, 7, cityMarbleMat, 0, 0.14, 0);
  [[-4, -3], [4, -3], [-4, 3], [4, 3]].forEach(([px, pz]) => cyl(tr, 0.12, 0.14, 4.2, P.gold, px, 2.1, pz, 8, { metalness: 0.7 }));
  const roof = mesh(tr, new THREE.BoxGeometry(9.4, 0.2, 7.4), new THREE.MeshPhysicalMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.4, roughness: 0.06, metalness: 0.2 }), 0, 4.25, 0);
  mesh(tr, new THREE.BoxGeometry(9.4, 0.12, 0.12), G(0x9d86dd, 1.1), 0, 4.12, 3.6);
  plane(tr, 3.4, 1.9, G(0x9d86dd, 0.5), 4.62, 2.7, 0).rotation.y = Math.PI / 2;
  halo(tr, 0x9d86dd, 3.6, 4.4, 2.7, 0, 0.25);
  sign(tr, 'ASTRA TRANSIT', 'Keliling kota', 5.4, 1.4, 4.55, 3.6, 0, Math.PI / 2);
  box(tr, 2.4, 0.14, 0.7, P.cream, -2.8, 0.55, 2.2);
  box(tr, 2.4, 0.6, 0.12, P.cream, -2.8, 0.85, 1.86);
  box(tr, 0.12, 0.55, 0.6, P.gold, -3.9, 0.3, 2.2);
  box(tr, 0.12, 0.55, 0.6, P.gold, -1.7, 0.3, 2.2);

  /* --- distant skyline towers --- */
  const towerColors = [0x1f2948, 0x2a3557, 0x39426a];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.24;
    const r = rand(58, 82);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = rand(22, 48), w = rand(4.2, 7), d = rand(4.2, 7);
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    box(t, w, h, d, towerColors[i % 3], 0, h / 2, 0);
    const rows = Math.max(2, Math.floor(h / 3.2));
    for (let rr = 1; rr <= rows; rr++) {
      if (Math.random() < 0.3) continue;
      const wm = G(i % 2 ? 0xffe0a8 : 0xc4d6ff, 0.55);
      mesh(t, new THREE.PlaneGeometry(w * 0.6, 0.45), wm, 0, rr * 3.2 - 1.4, d / 2 + 0.04);
      mesh(t, new THREE.PlaneGeometry(w * 0.6, 0.45), wm, 0, rr * 3.2 - 1.4, -d / 2 - 0.04).rotation.y = Math.PI;
      if (i % 2) mesh(t, new THREE.PlaneGeometry(d * 0.55, 0.45), wm, w / 2 + 0.04, rr * 3.2 - 1.4, 0).rotation.y = Math.PI / 2;
    }
    box(t, w + 0.8, 0.5, d + 0.8, 0x4a5378, 0, h + 0.2, 0);
    mesh(t, new THREE.BoxGeometry(w * 0.9, 0.08, d * 0.9), G(0xffe0a8, 1.1), 0, h + 0.5, 0);
    if (i % 2 === 0) {
      cyl(t, 0.05, 0.2, rand(4, 9), P.gold, 0, h + 4.2, 0, 6, { metalness: 0.75 });
      sph(t, 0.24, P.gold, 0, h + 8.4, 0, 10, { emissive: 0xc99a3a, emissiveIntensity: 0.9 });
      halo(t, 0xffd98a, 1.6, 0, h + 8.4, 0, 0.4);
    }
  }
}


function addYoutubeScreen(parent) {
  const grp = new THREE.Group(); grp.position.set(0, 12.5, 0); grp.rotation.x = 0.2; grp.userData.noMerge = true;
  grp.userData.youtubeScreen = true;
  parent.add(grp);
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = 1024; faceCanvas.height = 576;
  const tex = (() => {
    const c = faceCanvas;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 0, 576);
    grd.addColorStop(0, '#232a52'); grd.addColorStop(0.55, '#141c38'); grd.addColorStop(1, '#0d1428');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 1024, 576);
    for (let i = 0; i < 130; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random()*0.85})`; ctx.fillRect(Math.random()*1024, Math.random()*576, 2, 2); }
    ctx.fillStyle = 'rgba(232,196,106,0.16)'; ctx.beginPath(); ctx.arc(820,140,120,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#e8c46a'; ctx.beginPath(); ctx.arc(820,140,36,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0d1428'; ctx.font='600 34px system-ui, sans-serif'; ctx.textAlign='center'; ctx.fillText('✦',820,152);
    ctx.fillStyle = '#f7f1e4'; ctx.textAlign='left'; ctx.font='600 72px Georgia, serif'; ctx.fillText('ASTRAVIA',64,170);
    ctx.fillStyle = '#e8c46a'; ctx.font='34px system-ui, sans-serif'; ctx.fillText('Layar Kota',64,230);
    ctx.fillStyle = 'rgba(247,241,228,0.85)'; ctx.font='28px system-ui, sans-serif'; ctx.fillText('Tekan ▶ untuk menonton video',64,430);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  box(grp, 18.4, 10.6, 0.7, 0x0d1428, 0, 0, -0.15, { roughness: 0.35, metalness: 0.4 });
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  plane(grp, 17.6, 9.9, faceMat, 0, 0, 0.22);
  const back = plane(grp, 17.6, 9.9, faceMat, 0, 0, -0.52); back.rotation.y = Math.PI;
  const playTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d'); ctx.clearRect(0,0,256,256);
    ctx.fillStyle='rgba(255,255,255,0.97)'; ctx.beginPath(); ctx.arc(128,128,88,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#ff0033'; ctx.beginPath(); ctx.moveTo(102,86); ctx.lineTo(102,170); ctx.lineTo(176,128); ctx.closePath(); ctx.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const playMat = new THREE.MeshBasicMaterial({ map: playTex, transparent: true, depthWrite: false });
  const playFront = plane(grp, 3.6, 3.6, playMat, 0, 0, 0.3);
  const playBack = plane(grp, 3.6, 3.6, playMat, 0, 0, -0.6); playBack.rotation.y = Math.PI;
  goldTrim(grp, 18.8, 0.35, 0.5, 0, 5.45, 0);
  goldTrim(grp, 18.8, 0.35, 0.5, 0, -5.45, 0);
  goldTrim(grp, 0.35, 11.1, 0.5, -9.35, 0, 0);
  goldTrim(grp, 0.35, 11.1, 0.5, 9.35, 0, 0);
  [-6,0,6].forEach((x)=> cyl(grp,0.09,0.09,3.2,P.gold,x,-6.9,0,6,{metalness:0.8}));
  const glow = halo(grp, 0x9d86dd, 22, 0, 0, -1.2, 0.22); glow.userData.noMerge = true;
  grp.userData.play = [playFront, playBack]; grp.userData.glow = glow;
  grp.userData.faceTex = tex; grp.userData.faceCanvas = faceCanvas; grp.userData.videoTitle = String(YOUTUBE_VIDEO.title || 'ASTRAVIA');
  parent.userData.youtubeScreen = grp;
  return grp;
}


/* Stasiun kereta di sisi selatan kota: bangunan utama, kanopi peron,
   rel, kereta, papan nama, dan lampu hangat. Pintu masuk menghadap
   kota (sisi -z), bentuknya sambutan pertama dari plaza. */
function addStation(g) {
  const st = new THREE.Group(); st.position.set(-28, 0, 35); g.add(st);
  const railMetal = M(P.gold, { metalness: 0.85, roughness: 0.3 });
  const sleeperMat = cityWoodDarkMat;

  /* lantai halaman stasiun */
  rawBox(st, 26, 0.3, 18, cityMarbleMat, 0, 0.15, 0);

  /* bangunan utama */
  rawBox(st, 20, 6.4, 8, cityWallMat, 0, 3.2, 4);
  rawBox(st, 21.4, 0.6, 9.2, cityMarbleMat, 0, 6.7, 4);
  goldTrim(st, 20.4, 0.22, 0.3, 0, 5.9, -0.15);
  /* menara jam tengah */
  rawBox(st, 5, 3.4, 3, cityMarbleMat, 0, 8.5, 4);
  rawBox(st, 5.8, 0.4, 3.6, new THREE.MeshStandardMaterial({ color: 0x33406b, roughness: 0.35, metalness: 0.35 }), 0, 10.35, 4);
  cyl(st, 0.08, 0.18, 2.2, P.gold, 0, 11.6, 4, 8, { metalness: 0.85 });
  sph(st, 0.32, P.gold, 0, 12.85, 0 + 4, 12, { metalness: 0.85, emissive: 0x8a6a2f, emissiveIntensity: 0.4 });

  /* jendela kaca hangat di muka bangunan */
  [-7, -4.2, 4.2, 7].forEach((wx) => {
    plane(st, 2, 2.6, G(0xffdf9e, 0.85), wx, 3.4, -0.08).rotation.y = Math.PI;
    goldTrim(st, 2.3, 0.14, 0.14, wx, 4.75, -0.1);
  });
  /* jam bundar emas di menara */
  const clockFace = mesh(st, smoothSeg(new THREE.CylinderGeometry(1.25, 1.25, 0.16, 28)), G(0xffe9b8, 0.9), 0, 8.6, 2.42);
  clockFace.rotation.x = Math.PI / 2;
  mesh(st, new THREE.TorusGeometry(1.3, 0.09, 8, 28), M(P.gold, { metalness: 0.8, roughness: 0.22 }), 0, 8.6, 2.48);
  box(st, 0.09, 0.85, 0.06, 0x1b2340, 0.18, 8.82, 2.55);
  box(st, 0.75, 0.09, 0.06, 0x1b2340, 0.28, 8.45, 2.55);

  /* pintu masuk besar menyala */
  plane(st, 4.6, 3.8, G(0xffe4a8, 0.95), 0, 2, -0.06).rotation.y = Math.PI;
  [-1.2, 0, 1.2].forEach((px) => goldTrim(st, 0.14, 3.8, 0.14, px, 2, -0.12));
  goldTrim(st, 4.9, 0.16, 0.16, 0, 3.95, -0.12);

  /* papan nama stasiun */
  sign(st, 'STASIUN KERETA', 'Astravia — Antar Kota', 9.5, 2.1, 0, 5.35, -0.2, Math.PI);

  /* kanopi peron di depan bangunan */
  [-6, 6].forEach((px) => rawCyl(st, 0.3, 0.36, 4.4, cityMarbleMat, px, 2.2, -4.0, 12));
  const canopy = rawBox(st, 17, 0.22, 5.6, cityMarbleMat, 0, 4.55, -2.6);
  canopy.rotation.x = 0.1;
  mesh(st, new THREE.BoxGeometry(17, 0.1, 0.18), G(0xffe2a8, 1.1), 0, 4.28, -5.25);

  /* rel kereta membentang kiri-kanan di depan kanopi */
  [-1, 1].forEach((s) => {
    const rail = rawBox(st, 26, 0.12, 0.16, railMetal, 0, 0.36, -6 + s * 0.75);
    rail.castShadow = false;
  });
  for (let i = 0; i < 13; i++) rawBox(st, 0.5, 0.14, 2.2, sleeperMat, -12 + i * 2, 0.24, -6);

  /* kereta panjang ungu-emas berhenti di rel */
  const train = new THREE.Group(); train.position.set(4.5, 0, -6); st.add(train);
  rawBox(train, 17, 2.5, 2.6, M(0x4a3a7d, { roughness: 0.4, metalness: 0.3, envMapIntensity: 1.1 }), 0, 2.05, 0);
  rawBox(train, 17.4, 0.32, 2.9, M(P.gold, { metalness: 0.8, roughness: 0.24 }), 0, 3.45, 0);
  rawBox(train, 17.4, 0.3, 2.9, M(P.gold, { metalness: 0.8, roughness: 0.24 }), 0, 0.85, 0);
  for (let i = 0; i < 7; i++) {
    mesh(train, new THREE.PlaneGeometry(1.5, 1.15), G(0xbfe3ff, 0.95), -7.2 + i * 2.4, 2.5, 1.32);
    mesh(train, new THREE.PlaneGeometry(1.5, 1.15), G(0xbfe3ff, 0.95), -7.2 + i * 2.4, 2.5, -1.32).rotation.y = Math.PI;
  }
  [-8.35, 0, 8.35].forEach((wx) => {
    rawCyl(train, 0.42, 0.42, 0.5, M(0x232a48, { roughness: 0.5, metalness: 0.4 }), wx, 0.42, 1, 12).rotation.x = Math.PI / 2;
    rawCyl(train, 0.42, 0.42, 0.5, M(0x232a48, { roughness: 0.5, metalness: 0.4 }), wx, 0.42, -1, 12).rotation.x = Math.PI / 2;
  });
  /* lampu depan kereta */
  sph(train, 0.32, 0xffe9b8, -8.65, 2.2, 0.8, 14, { emissive: 0xffd98a, emissiveIntensity: 2 });
  sph(train, 0.32, 0xffe9b8, -8.65, 2.2, -0.8, 14, { emissive: 0xffd98a, emissiveIntensity: 2 });
  halo(train, 0xffd98a, 3.2, -8.8, 2.2, 0, 0.55);
  const trainLight = new THREE.PointLight(0xffd98a, 18, 15, 1.8);
  trainLight.position.set(-9, 2.4, 0); train.add(trainLight);
  sign(train, 'ASTRAVIA EXPRESS', '', 6, 1.2, 2, 1.75, 1.36);

  /* lampu taman di dua sisi pintu masuk */
  [-3.4, 3.4].forEach((lx) => {
    cyl(st, 0.1, 0.16, 3.6, P.gold, lx, 1.8, -2.2, 8, { metalness: 0.7 });
    sph(st, 0.36, 0xffe9b8, lx, 3.8, -2.2, 12, { emissive: 0xffd98a, emissiveIntensity: 1.8 });
    halo(st, 0xffd98a, 2.8, lx, 3.8, -2.2, 0.5);
    const lamp = new THREE.PointLight(0xffd98a, 20, 14, 1.8);
    lamp.position.set(lx, 3.8, -2.2); st.add(lamp);
  });

  /* jalur pejalan kaki ke plaza */
  const walk = plane(st, 4.5, 10, P.cream, 0, 0.33, -10);
  walk.rotation.x = -Math.PI / 2; walk.castShadow = false;

  return st;
}

function addDoorMarker(parent, id, x, z) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); parent.add(grp);
  const ring = mesh(grp, new THREE.TorusGeometry(1.6, 0.07, 8, 40), G(0xe8c46a, 1.1), 0, 1.7, 0);
  ring.rotation.x = 0;
  const disc = mesh(grp, new THREE.CircleGeometry(1.45, 32), new THREE.MeshBasicMaterial({ color: 0x8f7bd6, transparent: true, opacity: 0.14, side: THREE.DoubleSide }), 0, 1.7, 0);
  const p = mesh(grp, new THREE.CylinderGeometry(1.9, 1.9, 0.05, 32), new THREE.MeshBasicMaterial({ color: 0xe8c46a, transparent: true, opacity: 0.22 }), 0, 0.03, 0);
  grp.userData.spin = ring;
  grp.userData.id = id;
  grp.userData.noMerge = true;
  parent.userData.markers = parent.userData.markers || [];
  parent.userData.markers.push(grp);
}

/* ================= LIBRARY ================= */
function buildLibrary(nebulaTex) {
  const g = new THREE.Group();
  /* bahan perpustakaan: marmer bertekstur, plester dinding, kayu rak,
     kain sofa/karpet, tirai jendela, dan lembaran kulit buku. */
  const libFloorTex = marbleTexture(1024); libFloorTex.repeat.set(5, 4);
  const libFloorMat = new THREE.MeshStandardMaterial({ map: libFloorTex, color: 0xffffff, roughness: 0.32, metalness: 0.08, envMapIntensity: 1.15 });
  const libMarbleTex = marbleTexture(512); libMarbleTex.repeat.set(4, 1);
  const libMarbleMat = new THREE.MeshStandardMaterial({ map: libMarbleTex, color: 0xf7f1e4, roughness: 0.3, metalness: 0.1, envMapIntensity: 1.15 });
  const wallTex = plasterTexture('#f4ecdb'); wallTex.repeat.set(6, 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const wallTex2 = plasterTexture('#efe3cb'); wallTex2.repeat.set(4, 2);
  const wallMat2 = new THREE.MeshStandardMaterial({ map: wallTex2, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const woodTex = woodTexture('#7a5c46', '#5a4030', '#9a7a5e'); woodTex.repeat.set(2, 2);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xffffff, roughness: 0.62, metalness: 0.04 });
  const woodLightTex = woodTexture('#b08d6c', '#8f6f4e', '#c8ab88'); woodLightTex.repeat.set(2, 1);
  const woodLightMat = new THREE.MeshStandardMaterial({ map: woodLightTex, color: 0xffffff, roughness: 0.58, metalness: 0.04 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9a7c66, roughness: 0.66, metalness: 0.04 });
  const fabricTex = fabricTexture('#d9c4a3'); fabricTex.repeat.set(4, 2);
  const fabricMat = new THREE.MeshStandardMaterial({ map: fabricTex, color: 0xffffff, roughness: 0.95, metalness: 0.0 });
  const fabricTex2 = fabricTexture('#e6d7ba'); fabricTex2.repeat.set(4, 2);
  const fabricMat2 = new THREE.MeshStandardMaterial({ map: fabricTex2, color: 0xffffff, roughness: 0.95, metalness: 0.0 });
  const chairVelvetTex = fabricTexture('#7a5c9e'); chairVelvetTex.repeat.set(3, 2);
  const chairVelvetMat = new THREE.MeshStandardMaterial({ map: chairVelvetTex, color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  const chairVelvetTex2 = fabricTexture('#6a4d8c'); chairVelvetTex2.repeat.set(3, 2);
  const chairVelvetMat2 = new THREE.MeshStandardMaterial({ map: chairVelvetTex2, color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  const curtainTex = curtainTexture('#8d7fc4'); curtainTex.repeat.set(6, 1);
  const curtainMat = new THREE.MeshStandardMaterial({ map: curtainTex, color: 0xffffff, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
  const shelfMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xcdb59e, roughness: 0.68, metalness: 0.03 });
  const bookMats = [0x8f7bd6, 0xc9d4e6, 0xe8c46a, 0xd9a7c7, 0xd9c4a3, 0x7fb9ae, 0xf3eee2, 0x5c4d8f, 0xa8c3d9, 0xe8a06a]
    .map((c) => new THREE.MeshStandardMaterial({ map: bookSpineTexture('#' + c.toString(16).padStart(6, '0')), color: 0xffffff, roughness: 0.62, metalness: 0.03 }));
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c46a, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3 });
  const rawBox = (p, w, h, d, m, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
    /* marble floor */
  const floor = rawBox(g, 30, 0.3, 26, libFloorMat, 0, -0.15, 0);
  /* floor inlay */
  const inlay = mesh(g, new THREE.RingGeometry(4.1, 4.65, 48), M(P.gold, { metalness: 0.45, roughness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }), 0, 0.02, -1);
  inlay.rotation.x = -Math.PI / 2;
  const inlay2 = mesh(g, new THREE.RingGeometry(1.2, 1.33, 40), M(P.cream, { side: THREE.DoubleSide }), 0, 0.021, -1);
  inlay2.rotation.x = -Math.PI / 2;

  /* walls */
  rawBox(g, 0.6, 13, 26, wallMat, -15, 6.5, 0);
  rawBox(g, 0.6, 13, 26, wallMat, 15, 6.5, 0);
  rawBox(g, 30, 13, 0.6, wallMat, 0, 6.5, 13);
  /* front door wall pieces */
  rawBox(g, 11, 13, 0.6, wallMat, -9.5, 6.5, 13);
  rawBox(g, 11, 13, 0.6, wallMat, 9.5, 6.5, 13);
  rawBox(g, 8, 4, 0.6, wallMat2, 0, 11, 13);
  /* back cosmic window frame */
  rawBox(g, 30, 1.6, 0.7, wallMat, 0, 0.8, -13);
  rawBox(g, 30, 1.6, 0.7, wallMat, 0, 12.2, -13);
  rawBox(g, 1.4, 13, 0.7, wallMat, -14.3, 6.5, -13);
  rawBox(g, 1.4, 13, 0.7, wallMat, 14.3, 6.5, -13);
  /* big window glass */
  const win = plane(g, 27.4, 10.4, new THREE.MeshPhysicalMaterial({ color: 0xa4b8e8, transparent: true, opacity: 0.14, roughness: 0.04, metalness: 0.1, side: THREE.DoubleSide }), 0, 6.8, -13.05);
  for (let i = -4; i <= 4; i++) goldTrim(g, 0.1, 10.4, 0.16, i * 3.05, 6.8, -13.0);
  for (let i = 0; i < 3; i++) goldTrim(g, 27.4, 0.1, 0.16, 0, 2.2 + i * 3.4, -13.0);

  /* cosmic view beyond window */
  const view = new THREE.Group(); view.position.set(0, 6.9, -30); view.userData.noMerge = true; g.add(view);
  plane(view, 46, 22, new THREE.MeshBasicMaterial({ map: nebulaTex }), 0, 1.5, 1.5);
  const p1 = makePlanet(2.6, 0xb7a6e0, 0xd9c4a3); p1.group.position.set(-6.5, 4.5, -1); view.add(p1.group);
  const p2 = makePlanet(1.7, 0xe0b6c9, null); p2.group.position.set(6, -1.8, 0.4); view.add(p2.group);
  const p3 = makePlanet(0.9, 0x9dc8e8, null); p3.group.position.set(8.5, 4.5, -1); view.add(p3.group);
  const vstars = starField(320, 18); vstars.material.size = 0.09; view.add(vstars);
  g.userData.viewPlanets = [p1, p2, p3];

  /* bookshelf walls (left & right) */
  const bookColors = [0x8f7bd6, 0xc9d4e6, 0xe8c46a, 0xd9a7c7, 0xd9c4a3, 0x7fb9ae, 0xf3eee2, 0x5c4d8f];

  [-1, 1].forEach((side) => {
    for (let bay = 0; bay < 4; bay++) {
      const z = -8.4 + bay * 4.6;
      rawBox(g, 1.1, 8.2, 4.2, woodMat, side * 14.2, 4.1, z);
      for (let lvl = 0; lvl < 5; lvl++) {
        rawBox(g, 1.25, 0.12, 4.2, woodLightMat, side * 14.2, 0.6 + lvl * 1.55, z);
        const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.72, 0.16), pick(bookMats), 14);
        inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        const dummy = new THREE.Object3D();
        for (let b = 0; b < 14; b++) {
          dummy.position.set(side * (13.6 + rand(-0.06, 0.06)), 1.0 + lvl * 1.55, z - 1.7 + b * 0.245);
          dummy.rotation.set(0, rand(-0.1, 0.1), rand(-0.06, 0.04));
          dummy.scale.set(1, rand(0.8, 1.2), 1);
          dummy.updateMatrix();
          inst.setMatrixAt(b, dummy.matrix);
          /* warna dari bahan kulit buku */
        }
        g.add(inst);
      }
      box(g, 0.9, 0.3, 4.6, P.gold, side * 14.2, 8.2, z, { metalness: 0.7 });
    }
  });

  /* balconies (lantai 2): left one is reached by stair 1, right one by the
     Jembatan Bintang and stair 2. Glass + gold rails are added below. */
  [-1, 1].forEach((side) => {
    rawBox(g, 4.2, 0.35, 21.45, libMarbleMat, side * 11.6, 5.2, -1.725);
    goldTrim(g, 0.1, 0.2, 21.45, side * 13.66, 5.2, -1.725);
    goldTrim(g, 4.2, 0.2, 0.1, side * 11.6, 5.2, 9.0);
  });

  /* tanda lantai 2: buku pelajaran */
  sign(g, 'BUKU PELAJARAN', 'Lantai 2 — Kurikulum Merdeka & Cambridge', 8.6, 2.0, -9.6, 6.2, 2.0, -Math.PI / 2);
  /* sign dipindah ke samping (kiri) agar tidak menutup jalan tangga */
  sign(g, 'TANGGA KE LANTAI 2', 'Rak buku pelajaran', 7.2, 1.6, -13.42, 2.75, 0.0, Math.PI / 2);

  /* straight staircase (left): rises from the open floor to the balcony.
     Walkable height is handled by floorHeightAt() above. */
  const stairs = new THREE.Group(); g.add(stairs);
  const STAIR_STEPS = 14, STAIR_TOP = 5.38;
  for (let i = 0; i < STAIR_STEPS; i++) {
    const topY = (STAIR_TOP * (i + 1)) / STAIR_STEPS;
    const zc = 2.55 - i * 1.0;
    rawBox(stairs, 3.2, topY, 1.15, libMarbleMat, -7.9, topY / 2, zc);
    goldTrim(stairs, 3.2, 0.07, 0.18, -7.9, topY - 0.02, zc + 0.5);
  }
  /* sloped handrails + posts on both sides */
  const slopeAng = Math.atan2(STAIR_TOP, 13.6);
  /* rel kanan penuh sepanjang tangga */
  box(stairs, 0.12, 0.12, 14.6, P.gold, -6.38, STAIR_TOP / 2 + 1.02, -3.8, { metalness: 0.8, roughness: 0.25 }).rotation.x = slopeAng;
  /* rel kiri berhenti di z -8.9; sisanya bukaan menuju balkon lantai 2 */
  box(stairs, 0.12, 0.12, 12.35, P.gold, -9.42, STAIR_TOP * 5.925 / 14.2 + 1.02, -2.725, { metalness: 0.8, roughness: 0.25 }).rotation.x = slopeAng;
  for (let i = 1; i < STAIR_STEPS; i += 2) {
    const topY = (STAIR_TOP * (i + 1)) / STAIR_STEPS;
    const pz = 2.55 - i * 1.0;
    cyl(stairs, 0.045, 0.045, 1.0, P.gold, -6.38, topY + 0.5, pz, 6, { metalness: 0.8 });
    if (pz > -8.9) cyl(stairs, 0.045, 0.045, 1.0, P.gold, -9.42, topY + 0.5, pz, 6, { metalness: 0.8 });
  }
  /* tiang ujung rel kiri di bukaan balkon */
  const lEndY = stairHeightAt(-8.9);
  cyl(stairs, 0.11, 0.14, 1.25, P.gold, -9.42, lEndY + 0.55, -8.9, 8, { metalness: 0.8 });
  sph(stairs, 0.17, 0xffe9b8, -9.42, lEndY + 1.28, -8.9, 10, { emissive: 0xffd98a, emissiveIntensity: 1.2 });
  /* newel posts with glowing finials at stair foot and top */
  [[2.9, 0.35], [-10.7, STAIR_TOP + 0.1]].forEach(([nz, ny]) => {
    cyl(stairs, 0.11, 0.14, 1.25, P.gold, -6.38, ny + 0.55, nz, 8, { metalness: 0.8 });
    sph(stairs, 0.17, 0xffe9b8, -6.38, ny + 1.28, nz, 10, { emissive: 0xffd98a, emissiveIntensity: 1.2 });
  });

  /* chandelier */
  const ch = new THREE.Group(); ch.position.set(0, 11.2, -1); ch.userData.noMerge = true; g.add(ch);
  const rod = cyl(ch, 0.05, 0.05, 5, P.gold, 0, 2.5, 0, 6, { metalness: 0.9 });
  mesh(ch, new THREE.TorusGeometry(1.9, 0.09, 8, 40), M(P.gold, { metalness: 0.85 }), 0, 0, 0).rotation.x = Math.PI / 2;
  mesh(ch, new THREE.TorusGeometry(1.1, 0.06, 8, 32), M(P.gold, { metalness: 0.85 }), 0, 0.9, 0).rotation.x = Math.PI / 2;
  const crystalGeo = new THREE.OctahedronGeometry(0.16);
  const crystals = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, r = i % 2 ? 1.9 : 1.1;
    const c = new THREE.Mesh(crystalGeo, G(0xfff2c8, 1.5));
    c.position.set(Math.cos(a) * r, -0.25 - (i % 3) * 0.18, Math.sin(a) * r);
    ch.add(c); crystals.push(c);
  }
  const chLight = new THREE.PointLight(0xffe2ae, 60, 34, 1.4); chLight.position.set(0, -1, 0); ch.add(chLight);
  chLight.castShadow = true; chLight.shadow.mapSize.set(1024, 1024); chLight.shadow.bias = -0.002;
  g.userData.chandelier = { ch, crystals };

  /* reading tables + sofas */
  const tableSpots = [[-4.6, 2.8], [6, 2.5], [0, -4.2], [6, -7]];
  tableSpots.forEach(([x, z], idx) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    mesh(t, new THREE.CylinderGeometry(1.15, 1.15, 0.12, 24), libMarbleMat, 0, 0.78, 0);
    cyl(t, 0.14, 0.3, 0.75, P.gold, 0, 0.38, 0, 10, { metalness: 0.7 });
    /* books on table */
    box(t, 0.6, 0.09, 0.42, pick([P.purple, P.gold, 0xd9a7c7]), 0.1, 0.87, 0.05);
    box(t, 0.5, 0.07, 0.36, P.cream, -0.05, 0.95, -0.02);
    /* lamp */
    cyl(t, 0.03, 0.03, 0.5, P.gold, -0.7, 1.05, -0.3, 6);
    sph(t, 0.15, 0xffeec2, -0.7, 1.32, -0.3, 12, { emissive: 0xffd98a, emissiveIntensity: 1.3 });
    if (idx < 2) {
      /* sofas */
      [[-2.4, 0], [2.4, 0]].forEach(([ox, oz]) => {
        const s = new THREE.Group(); s.position.set(x + ox, 0, z + 2.6); s.rotation.y = Math.PI; g.add(s);
        rawBox(s, 2.4, 0.5, 0.95, fabricMat, 0, 0.35, 0);
        rawBox(s, 2.4, 0.9, 0.28, fabricMat, 0, 0.8, -0.34);
        rawBox(s, 0.2, 0.62, 0.95, woodMat, -1.12, 0.55, 0);
        rawBox(s, 0.2, 0.62, 0.95, woodMat, 1.12, 0.55, 0);
        box(s, 0.6, 0.42, 0.6, P.gold, -0.6, 0.78, 0.05, { roughness: 0.8 });
        box(s, 0.6, 0.42, 0.6, 0x8f7bd6, 0.6, 0.78, 0.05, { roughness: 0.9 });
      });
    }
  });

  /* Zone A: StarWish desk */
  /* dipindah ke kiri (di bawah balkon) agar tidak menutup jalan tangga */
  const sw = new THREE.Group(); sw.position.set(-11.5, 0, -4); g.add(sw);
  box(sw, 3.4, 0.14, 1.8, P.marble, 0, 0.92, 0, { roughness: 0.25 });
  [[-1.5, -0.7], [1.5, -0.7], [-1.5, 0.7], [1.5, 0.7]].forEach(([x, z]) => box(sw, 0.12, 0.92, 0.12, P.gold, x, 0.46, z, { metalness: 0.75 }));
  box(sw, 1.1, 0.06, 0.8, 0xfdf8ea, -0.4, 1.03, 0);
  box(sw, 0.9, 0.04, 0.62, 0xfdf8ea, 0.4, 1.08, 0.1).rotation.y = 0.3;
  /* little lanterns */
  [-1.35, 1.35].forEach((x) => {
    cyl(sw, 0.16, 0.2, 0.4, P.wood, x, 1.2, -0.6, 8);
    sph(sw, 0.22, 0xffe6b0, x, 1.45, -0.6, 12, { emissive: 0xffc978, emissiveIntensity: 1.5 });
  });
  cyl(sw, 1.0, 1.0, 0.06, 0x8f7bd6, 0, 0.04, 0.4, 20, { emissive: 0x5c4d8f, emissiveIntensity: 0.5 });
  sign(sw, 'STARWISH', 'Tulis harapanmu', 3.6, 0.9, 0, 2.4, -0.6);
  g.userData.starwishDesk = sw;

  /* Zone B: AstroWalk telescope + moon globe */
  const aw = new THREE.Group(); aw.position.set(7, 0, -4); g.add(aw);
  cyl(aw, 1.4, 1.6, 0.2, 0x2b3558, 0, 0.1, 0, 20);
  const tele = new THREE.Group(); tele.position.set(0, 1.2, 0); aw.add(tele);
  cyl(tele, 0.12, 0.2, 2.3, 0x8f7bd6, 0, 0.3, 0, 10).rotation.z = 0.5;
  cyl(tele, 0.3, 0.36, 1.4, 0x2b3558, 0.85, 1.0, 0, 12).rotation.z = 0.5;
  mesh(tele, new THREE.TorusGeometry(0.36, 0.06, 6, 16), M(P.gold, { metalness: 0.8 }), 0.85, 1.0, 0).rotation.z = 0.5;
  cyl(aw, 0.06, 0.08, 1.2, P.gold, 0, 0.6, 0, 8);
  /* moon globe */
  sph(aw, 0.9, 0xd9d4c8, -1.9, 1.5, 0.7, 20, { roughness: 0.95 });
  sph(aw, 0.16, 0xb9b4a6, -1.55, 1.75, 1.1, 10);
  sph(aw, 0.1, 0xa9a496, -2.2, 1.25, 1.3, 10);
  sph(aw, 0.12, 0xc8c3b6, -1.9, 1.9, 0.5, 10);
  sign(aw, 'ASTROWALK', 'Teleskop & Moonwalk', 3.6, 0.9, 0, 2.9, -0.4);

  /* Zone C: Book portal podium */
  const bp = new THREE.Group(); bp.position.set(0, 0, -9.6); g.add(bp);
  cyl(bp, 3.1, 3.4, 0.3, P.marble, 0, 0.15, 0, 32, { roughness: 0.2, metalness: 0.25 });
  const ring = mesh(bp, new THREE.TorusGeometry(2.9, 0.09, 8, 48), G(0xe8c46a, 1.0), 0, 0.35, 0);
  ring.rotation.x = Math.PI / 2;
  sign(bp, 'STORY PORTAL', 'Tiga dunia cerita', 4.4, 1.1, 0, 3.9, -0.8);
  const bookConfigs = [
    { x: -2.1, color: 0xb08d6c, title: 'Sejarah Peradaban Dunia', loc: 'story_hist' },
    { x: 0, color: 0x8f7bd6, title: 'Fabel Sains: Petualangan Atom', loc: 'story_atom' },
    { x: 2.1, color: 0x7fb9ae, title: 'Misteri Nusantara', loc: 'story_nusa' }
  ];
  g.userData.books = [];
  bookConfigs.forEach((bc) => {
    const bg = new THREE.Group(); bg.position.set(bc.x, 1.35, 0); bg.rotation.y = -0.15 * Math.sign(bc.x); bg.userData.noMerge = true; bp.add(bg);
    const cover = box(bg, 1.1, 0.12, 1.5, bc.color);
    box(bg, 1.0, 0.3, 1.35, P.cream, 0, 0.16, 0);
    const top = box(bg, 1.05, 0.06, 1.4, bc.color, 0, 0.34, 0);
    box(bg, 0.06, 0.34, 1.35, P.gold, 0.52, 0.16, 0, { metalness: 0.8 });
    const gems = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), G(0xfff0c0, 1.3));
    gems.position.set(0, 0.42, 0); bg.add(gems);
    bg.userData.story = bc.loc;
    bg.userData.title = bc.title;
    bg.userData.gems = gems;
    g.userData.books.push(bg);
    bg.position.y = 1.9;
  });

  /* Zone D: Digital corner */
  const dc = new THREE.Group(); dc.position.set(-8.9, 0, 10.5); dc.rotation.y = Math.PI; g.add(dc);
  box(dc, 9, 3.6, 0.35, 0x1b2444, 0, 2, -1.7);
  const screenTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 420;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 1024, 420);
    grd.addColorStop(0, '#141c38'); grd.addColorStop(1, '#2b2450');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 1024, 420);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * .8})`; ctx.fillRect(Math.random() * 1024, Math.random() * 420, 2, 2); }
    ctx.fillStyle = '#f7f1e4'; ctx.font = '600 62px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('DIGITAL LEARNING', 512, 150);
    ctx.fillStyle = '#e8c46a'; ctx.font = '34px system-ui';
    ctx.fillText('Informatika · Sains · Teknologi · Kreativitas', 512, 220);
    ctx.fillStyle = 'rgba(247,241,228,.75)'; ctx.font = '28px system-ui';
    ctx.fillText('Sentuh layar untuk mulai belajar', 512, 300);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const screen = mesh(dc, new THREE.PlaneGeometry(8.2, 3.3), new THREE.MeshBasicMaterial({ map: screenTex }), 0, 2.1, -1.5);
  const dcLight = new THREE.PointLight(0x9fc4ff, 20, 14); dcLight.position.set(0, 2.2, 0); dc.add(dcLight);
  /* sofa */
  const sofa = new THREE.Group(); sofa.position.set(0, 0, 1.6); sofa.rotation.y = Math.PI; dc.add(sofa);
  rawBox(sofa, 5.4, 0.55, 1.4, fabricMat2, 0, 0.4, 0);
  rawBox(sofa, 5.4, 1.0, 0.35, fabricMat2, 0, 0.85, -0.55);
  rawBox(sofa, 0.3, 0.75, 1.4, woodMat, -2.55, 0.6, 0);
  rawBox(sofa, 0.3, 0.75, 1.4, woodMat, 2.55, 0.6, 0);
  box(sofa, 1.1, 0.4, 0.5, P.gold, -1.2, 0.85, 0.1);
  box(sofa, 1.1, 0.4, 0.5, 0x8f7bd6, 1.2, 0.85, 0.1);
  sign(dc, 'LEARNING CORNER', null, 4.4, 0.9, 0, 4.5, 0);

  /* rug */
  const rugTex = fabricTexture('#453a63'); rugTex.repeat.set(8, 8);
  const rug = mesh(g, new THREE.CircleGeometry(3.3, 40), new THREE.MeshStandardMaterial({ map: rugTex, color: 0xffffff, roughness: 0.98, metalness: 0.0 }), 0, 0.012, 3);
  const rugRing = mesh(g, new THREE.RingGeometry(2.85, 3.05, 48), M(P.gold, { metalness: 0.35, roughness: 0.5, side: THREE.DoubleSide }), 0, 0.013, 3);
  rugRing.rotation.x = -Math.PI / 2;
  rug.rotation.x = -Math.PI / 2;

  /* central reading tables with warm lamps (new) */
  function readingTable(x, z, ry) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
    rawBox(t, 3.6, 0.16, 1.6, woodLightMat, 0, 0.85, 0);
    goldTrim(t, 3.7, 0.07, 1.7, 0, 0.76, 0);
    [[-1.6, -0.65], [1.6, -0.65], [-1.6, 0.65], [1.6, 0.65]].forEach(([lx, lz]) => rawBox(t, 0.12, 0.78, 0.12, woodDarkMat, lx, 0.39, lz));
    // chairs
    [-1.1, 0, 1.1].forEach((cx) => {
      [-1.25, 1.25].forEach((cz) => {
        rawBox(t, 0.55, 0.08, 0.55, fabricMat2, cx, 0.48, cz);
        rawBox(t, 0.55, 0.65, 0.08, fabricMat2, cx, 0.85, cz + Math.sign(cz) * 0.25);
        [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => rawBox(t, 0.06, 0.46, 0.06, woodDarkMat, cx + lx, 0.23, cz + lz));
      });
    });
    // books + cup on the table
    const pal = [0xb08d6c, 0x8f7bd6, 0x7fb9ae, 0xc9a24b];
    for (let i = 0; i < 4; i++) {
      const bx = -1.3 + i * 0.85;
      box(t, 0.5, 0.1, 0.68, pal[i], bx, 0.98, (i % 2 ? 0.3 : -0.3));
      box(t, 0.44, 0.06, 0.6, P.cream, bx, 1.05, (i % 2 ? 0.3 : -0.3));
    }
    cyl(t, 0.09, 0.07, 0.14, P.cream, 1.45, 1.0, 0.45, 10);
    // warm lamp in the middle
    cyl(t, 0.16, 0.2, 0.1, P.gold, 0, 0.98, 0, 12, { metalness: 0.7 });
    cyl(t, 0.05, 0.05, 0.5, P.gold, 0, 1.25, 0, 8, { metalness: 0.7 });
    sph(t, 0.22, 0xffe9b8, 0, 1.55, 0, 14, { emissive: 0xffd98a, emissiveIntensity: 1.6 });
    return t;
  }
  readingTable(5.6, 7.6, 0);
  readingTable(11.0, 7.9, 0);

  /* planters */
  [[-13.2, 10.9], [13.45, 11.6], [-12.7, -11.4], [12.7, -11.4]].forEach(([x, z]) => {
    cyl(g, 0.8, 0.65, 0.9, P.beige, x, 0.45, z, 14);
    sph(g, 1.0, 0x8fb9a8, x, 1.6, z, 12, { roughness: 0.9 });
    sph(g, 0.7, 0xa8c6a0, x + 0.3, 2.2, z - 0.2, 10);
  });

  /* warm ambient lights */
  const l1 = new THREE.PointLight(0xffe0b0, 30, 26); l1.position.set(-5, 5.5, 2); g.add(l1);
  const l3 = new THREE.PointLight(0xc4b5e8, 22, 24); l3.position.set(6, 5, 1); g.add(l3);
  /* cahaya hangat di bawah balkon (lantai 1 agak gelap) */
  const und1 = new THREE.PointLight(0xffd9a0, 46, 26, 1.6); und1.position.set(-11.6, 4.0, 0); g.add(und1);
  const und2 = new THREE.PointLight(0xffd9a0, 46, 26, 1.6); und2.position.set(11.6, 4.0, 0); g.add(und2);
  const undLampMat = new THREE.MeshStandardMaterial({ color: 0xffe9b8, emissive: 0xffd98a, emissiveIntensity: 1.6, roughness: 0.4 });
  [-11.6, 11.6].forEach((ux) => {
    for (let i = 0; i < 4; i++) {
      const uz = -6 + i * 4;
      mesh(g, new THREE.SphereGeometry(0.09, 10, 8), undLampMat, ux, 4.98, uz);
      cyl(g, 0.02, 0.02, 0.12, P.goldDeep, ux, 5.08, uz, 6, { metalness: 0.7 });
    }
  });

  /* === grand expansion: more shelves, a reading lounge, gold lamps === */
  const extraCols = [0x8f7bd6, 0xc9d4e6, 0xe8c46a, 0xd9a7c7, 0xd9c4a3, 0x7fb9ae, 0x5c4d8f, 0xa8c3d9, 0xe8a06a, 0x9dbb9a];
  [[9.9, 10.3], [4.8, 10.3]].forEach(([sx, sz]) => {
    const sh = new THREE.Group(); sh.position.set(sx, 0, sz); sh.rotation.y = Math.PI; g.add(sh);
    rawBox(sh, 5.2, 8.4, 0.9, woodMat, 0, 4.2, 0);
    for (let lvl = 0; lvl < 7; lvl++) {
      rawBox(sh, 5.2, 0.12, 1.05, woodLightMat, 0, 0.7 + lvl * 1.1, 0.08);
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), pick(bookMats), 18);
      const d = new THREE.Object3D();
      for (let b = 0; b < 18; b++) {
        d.position.set(-2.35 + b * 0.27, 1.12 + lvl * 1.1, 0.34);
        d.rotation.set(0, rand(-0.08, 0.08), rand(-0.05, 0.04));
        d.scale.set(1, rand(0.8, 1.25), 1);
        d.updateMatrix();
        inst.setMatrixAt(b, d.matrix);
      }
      sh.add(inst);
    }
    box(sh, 5.6, 0.3, 1.1, P.gold, 0, 8.55, 0, { metalness: 0.7 });
    sign(sh, 'KOLEKSI BESAR', 'Ribuan buku untukmu', 3.4, 0.85, 0, 9.0, 0.6);
  });
  /* extra potted plants + gold floor lamps */
  [[-12.5, 8.9], [-5.2, 8.6], [-10.6, -8.2], [10.6, -8.2]].forEach(([x, z]) => {
    const pl = new THREE.Group(); pl.position.set(x, 0, z); g.add(pl);
    cyl(pl, 0.5, 0.62, 0.8, 0xd9c4a3, 0, 0.4, 0, 14);
    sph(pl, 0.85, 0x8fb9a8, 0, 1.35, 0, 14, { roughness: 0.9 });
    sph(pl, 0.55, 0xa8c6a0, 0.35, 1.9, -0.2, 12);
  });
  [[-12.7, 5.6], [11.5, 0], [-11.5, -7], [11.5, -7]].forEach(([x, z]) => {
    cyl(g, 0.07, 0.12, 2.6, P.gold, x, 1.3, z, 8, { metalness: 0.75 });
    sph(g, 0.3, 0xffe9b8, x, 2.75, z, 12, { emissive: 0xffd98a, emissiveIntensity: 1.5 });
  });

  /* ============================================================
     TIGA TINGKAT: lantai 2 (Balkon Baca + Jembatan Bintang + tangga 2)
     dan lantai 3 (Galeri Atas + pojok baca + lemari buku langka).
     ============================================================ */
  const L2Y = LIB_LEVELS.two, L3Y = LIB_LEVELS.three;
  /* pagar kaca + emas: satu segmen lurus dari (x0,z0) ke (x1,z1) setinggi y..y+1.15 */
  const glassRailMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe0f5, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const railRun = (x0, z0, x1, z1, y) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const grp = new THREE.Group();
    grp.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    grp.rotation.y = Math.atan2(dx, dz);
    g.add(grp);
    mesh(grp, new THREE.BoxGeometry(0.04, 0.88, len - 0.1), glassRailMat, 0, 0.6, 0);
    goldTrim(grp, 0.1, 0.1, len, 0, 1.12, 0);
    goldTrim(grp, 0.08, 0.06, len, 0, 0.16, 0);
    const n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) goldTrim(grp, 0.09, 1.14, 0.09, 0, 0.57, -len / 2 + (i * len) / n);
  };

  /* --- Jembatan Bintang: lantai 2, membentang di depan jendela kosmik --- */
  rawBox(g, 19, 0.35, 1.9, libMarbleMat, 0, L2Y - 0.18, -11.5);
  goldTrim(g, 19, 0.2, 0.1, 0, L2Y - 0.18, -12.46);
  /* --- Galeri Atas: lantai 3, galeri kiri-kanan + jembatan + pendaratan tangga 2 --- */
  [-1, 1].forEach((side) => {
    rawBox(g, 4.2, 0.35, 21.45, libMarbleMat, side * 11.6, L3Y - 0.18, -1.725);
    goldTrim(g, 0.1, 0.2, 21.45, side * 13.66, L3Y - 0.18, -1.725);
    goldTrim(g, 4.2, 0.2, 0.1, side * 11.6, L3Y - 0.18, 9.0);
  });
  rawBox(g, 19, 0.35, 1.9, libMarbleMat, 0, L3Y - 0.18, -11.5);
  rawBox(g, 3.25, 0.35, 1.8, libMarbleMat, 7.875, L3Y - 0.18, 4.8);
  goldTrim(g, 3.3, 0.2, 0.1, 7.875, L3Y - 0.18, 5.71);

  /* --- pagar kaca lantai 2 (bukaan: tangga 1 di kiri z -12.45..-8.6, tangga 2 di kanan z -12.45..-9.4) --- */
  railRun(-9.5, -8.9, -9.5, 9.0, L2Y);
  railRun(9.5, -9.4, 9.5, 9.0, L2Y);
  railRun(-13.65, 9.0, -9.5, 9.0, L2Y); railRun(9.5, 9.0, 13.65, 9.0, L2Y);
  railRun(-13.65, -12.45, 13.65, -12.45, L2Y);   /* pagar belakang menerus di depan jendela */
  railRun(-6.2, -10.55, 6.2, -10.55, L2Y);       /* pagar depan tengah Jembatan Bintang */
  /* --- pagar kaca lantai 3 (bukaan: tangga 2 di pendaratan x 6.25..9.5, z 3.9..5.7) --- */
  railRun(-9.5, -10.55, -9.5, 9.0, L3Y);
  railRun(9.5, -10.55, 9.5, 3.9, L3Y); railRun(9.5, 5.7, 9.5, 9.0, L3Y);
  railRun(-13.65, 9.0, -9.5, 9.0, L3Y); railRun(9.5, 9.0, 13.65, 9.0, L3Y);
  railRun(-13.65, -12.45, 13.65, -12.45, L3Y);
  railRun(-9.5, -10.55, 9.5, -10.55, L3Y);
  railRun(6.25, 3.9, 6.25, 5.7, L3Y); railRun(6.25, 5.7, 9.5, 5.7, L3Y);

  /* --- Tangga 2 (kanan): 14 anak tangga melayang, lantai 2 -> lantai 3 --- */
  const st2 = new THREE.Group(); g.add(st2);
  const S2_STEPS = 14, S2_RUN = (STAIR2.zTop - STAIR2.zBot) / S2_STEPS, S2_RISE = (L3Y - L2Y) / S2_STEPS;
  for (let i = 0; i < S2_STEPS; i++) {
    const topY = L2Y + S2_RISE * (i + 1), zc = STAIR2.zBot + (i + 0.5) * S2_RUN;
    rawBox(st2, 3.2, 0.16, S2_RUN + 0.08, libMarbleMat, 7.9, topY - 0.08, zc);
    goldTrim(st2, 3.2, 0.05, 0.1, 7.9, topY - 0.03, zc + S2_RUN / 2 - 0.03);
  }
  /* gelagar emas tengah + kaca & pegangan miring di kedua sisi */
  const spine2 = goldTrim(st2, 0.14, 0.14, Math.hypot(STAIR2.zTop - STAIR2.zBot, L3Y - L2Y), 7.9, (L2Y + L3Y) / 2 - 0.28, (STAIR2.zBot + STAIR2.zTop) / 2);
  spine2.rotation.x = -Math.atan2(L3Y - L2Y, STAIR2.zTop - STAIR2.zBot);
  const stairSide = (sx, zStart) => {
    const dz = STAIR2.zTop - zStart, dy = L3Y - stair2HeightAt(zStart), len = Math.hypot(dz, dy), ang = Math.atan2(dy, dz);
    const zm = (zStart + STAIR2.zTop) / 2, ym = (stair2HeightAt(zStart) + L3Y) / 2;
    const stringer = goldTrim(st2, 0.1, 0.24, len + 0.1, sx, ym - 0.06, zm); stringer.rotation.x = -ang;
    const glass = mesh(st2, new THREE.BoxGeometry(0.04, 0.86, len - 0.1), glassRailMat, sx, ym + 0.46, zm); glass.rotation.x = -ang;
    const hand = goldTrim(st2, 0.11, 0.1, len + 0.16, sx, ym + 0.94, zm); hand.rotation.x = -ang;
    for (let i = 0; i <= 6; i++) {
      const z = zStart + (i * dz) / 6;
      goldTrim(st2, 0.07, 1.0, 0.07, sx, stair2HeightAt(z) + 0.48, z);
    }
  };
  stairSide(6.32, STAIR2.zBot);   /* rel kiri penuh */
  stairSide(9.5, -8.9);           /* rel kanan mulai pintu masuk dari balkon */
  [[6.32, STAIR2.zBot, L2Y], [9.5, -8.9, stair2HeightAt(-8.9)], [6.32, STAIR2.zTop, L3Y], [9.5, STAIR2.zTop, L3Y]].forEach(([nx, nz, ny]) => {
    cyl(st2, 0.11, 0.14, 1.3, P.gold, nx, ny + 0.58, nz, 8, { metalness: 0.8 });
    sph(st2, 0.17, 0xffe9b8, nx, ny + 1.36, nz, 10, { emissive: 0xffd98a, emissiveIntensity: 1.2 });
  });

  /* --- rak dinding lantai 3 (di atas rak lantai 1) + buku-bukunya --- */
  const l3Cols = [0x8f7bd6, 0xc9d4e6, 0xe8c46a, 0xd9a7c7, 0xd9c4a3, 0x7fb9ae, 0x5c4d8f, 0xa8c3d9, 0xf3eee2];
  [-1, 1].forEach((side) => {
    for (let bay = 0; bay < 4; bay++) {
      const z = -8.4 + bay * 4.6;
      rawBox(g, 1.1, 3.45, 4.2, woodMat, side * 14.2, L3Y + 1.725, z);
      for (let lvl = 0; lvl < 3; lvl++) {
        const sy = L3Y + 0.35 + lvl * 0.96;
        rawBox(g, 1.25, 0.1, 4.2, woodLightMat, side * 14.2, sy, z);
        const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.62, 0.15), pick(bookMats), 16);
        const dummy = new THREE.Object3D();
        for (let b = 0; b < 16; b++) {
          dummy.position.set(side * (13.6 + rand(-0.05, 0.05)), sy + 0.36 + rand(0, 0.03), z - 1.85 + b * 0.245);
          dummy.rotation.set(0, rand(-0.1, 0.1), rand(-0.06, 0.04));
          dummy.scale.set(1, rand(0.82, 1.15), 1);
          dummy.updateMatrix();
          inst.setMatrixAt(b, dummy.matrix);
          /* warna dari bahan kulit buku */
        }
        g.add(inst);
      }
      box(g, 1.0, 0.24, 4.5, P.gold, side * 14.2, L3Y + 3.33, z, { metalness: 0.7 });
    }
  });

  /* --- Jembatan Bintang: teleskop bintang di pagar belakang --- */
  const scope = new THREE.Group(); scope.position.set(4.5, L2Y, -12.2); g.add(scope);
  cyl(scope, 0.34, 0.4, 0.22, P.marble, 0, 0.11, 0, 14);
  cyl(scope, 0.06, 0.09, 0.3, P.gold, 0, 0.36, 0, 8, { metalness: 0.8 });
  cyl(scope, 0.035, 0.035, 0.7, P.gold, 0, 0.72, 0, 6, { metalness: 0.8 });
  const tube = new THREE.Group(); tube.position.set(0, 1.0, 0); tube.rotation.order = 'YXZ'; tube.rotation.y = -0.85; tube.rotation.x = -0.55; scope.add(tube);
  const tubeMesh = mesh(tube, new THREE.CylinderGeometry(0.15, 0.2, 1.5, 18), M(0x5c4d8f, { metalness: 0.5, roughness: 0.3 }), 0, 0, 0.1); tubeMesh.rotation.x = Math.PI / 2;
  mesh(tube, new THREE.TorusGeometry(0.2, 0.035, 8, 20), M(P.gold, { metalness: 0.85 }), 0, 0, 0.85);
  mesh(tube, new THREE.TorusGeometry(0.16, 0.03, 8, 20), M(P.gold, { metalness: 0.85 }), 0, 0, 0.55);
  sph(tube, 0.14, 0xcfe0ff, 0, 0, 0.86, 12, { emissive: 0xbcd2ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
  /* dua tanaman kecil di ujung jembatan */
  [[-8.9, -12.15], [8.9, -12.15]].forEach(([x, z]) => {
    cyl(g, 0.26, 0.2, 0.4, P.beige, x, L2Y + 0.2, z, 12);
    sph(g, 0.38, 0x8fb9a8, x, L2Y + 0.72, z, 10, { roughness: 0.9 });
  });

  /* --- Pojok Baca Atas (lantai 3, galeri kiri): karpet, dua kursi empuk, meja kecil --- */
  const nook = new THREE.Group(); nook.position.set(-11.6, L3Y, 3.3); g.add(nook);
  const nookRugTex = fabricTexture('#4a3f7a'); nookRugTex.repeat.set(6, 6);
  const nookRug = mesh(nook, new THREE.CircleGeometry(2.0, 40), new THREE.MeshStandardMaterial({ map: nookRugTex, color: 0xffffff, roughness: 0.98, metalness: 0.0, side: THREE.DoubleSide }), -0.1, 0.015, 0); nookRug.rotation.x = -Math.PI / 2;
  const nookRugRing = mesh(nook, new THREE.RingGeometry(1.72, 1.86, 40), M(0xe8c46a, { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }), -0.1, 0.02, 0); nookRugRing.rotation.x = -Math.PI / 2;
  const armchair = (ax, az) => {
    const c = new THREE.Group(); c.position.set(ax, L3Y, az); g.add(c);
    rawBox(c, 0.95, 0.36, 0.95, chairVelvetMat, 0, 0.36, 0);
    rawBox(c, 0.2, 0.85, 0.98, chairVelvetMat2, -0.42, 0.75, 0);
    rawBox(c, 0.92, 0.52, 0.12, chairVelvetMat2, 0.02, 0.56, 0.46);
    rawBox(c, 0.92, 0.52, 0.12, chairVelvetMat2, 0.02, 0.56, -0.46);
    rawBox(c, 0.74, 0.1, 0.7, fabricMat2, 0.06, 0.6, 0);
    goldTrim(c, 0.98, 0.08, 0.98, 0, 0.14, 0);
    [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([lx, lz]) => cyl(c, 0.04, 0.05, 0.12, P.gold, lx, 0.06, lz, 6, { metalness: 0.7 }));
  };
  armchair(-12.05, 1.6); armchair(-12.05, 4.9);
  /* meja samping bundar + lampu hangat + buku */
  const nt = new THREE.Group(); nt.position.set(-11.9, L3Y, 3.3); g.add(nt);
  cyl(nt, 0.04, 0.06, 0.62, P.gold, 0, 0.31, 0, 8, { metalness: 0.8 });
  cyl(nt, 0.28, 0.32, 0.06, P.gold, 0, 0.03, 0, 14, { metalness: 0.8 });
  cyl(nt, 0.42, 0.42, 0.06, P.marble, 0, 0.64, 0, 20, { roughness: 0.25 });
  cyl(nt, 0.1, 0.13, 0.06, P.gold, 0.14, 0.7, -0.12, 10, { metalness: 0.75 });
  cyl(nt, 0.03, 0.03, 0.24, P.gold, 0.14, 0.84, -0.12, 6, { metalness: 0.75 });
  const nookLamp = sph(nt, 0.16, 0xffe9b8, 0.14, 1.02, -0.12, 12, { emissive: 0xffd98a, emissiveIntensity: 1.6 });
  box(nt, 0.3, 0.06, 0.22, P.purple, -0.16, 0.7, 0.12); box(nt, 0.26, 0.04, 0.18, P.cream, -0.16, 0.75, 0.12);
  box(nt, 0.26, 0.05, 0.2, P.gold, -0.14, 0.7, -0.14); box(nt, 0.22, 0.04, 0.17, P.cream, -0.14, 0.745, -0.14);
  /* rak buku kecil di dinding pojok baca */
  const nshelf = new THREE.Group(); nshelf.position.set(-12.95, L3Y, 3.3); g.add(nshelf);
  rawBox(nshelf, 0.42, 1.9, 1.9, woodMat, 0, 0.95, 0);
  for (let lvl = 0; lvl < 3; lvl++) {
    rawBox(nshelf, 0.5, 0.07, 1.9, woodLightMat, 0.02, 0.42 + lvl * 0.56, 0);
    for (let b = 0; b < 6; b++) rawBox(nshelf, 0.26, 0.34, 0.12, pick(bookMats), 0.12, 0.62 + lvl * 0.56, -0.72 + b * 0.29);
  }
  goldTrim(nshelf, 0.46, 0.08, 1.96, 0, 1.92, 0);

  /* --- Lemari Buku Langka (lantai 3, galeri kanan) --- */
  const rare = new THREE.Group(); rare.position.set(11.7, L3Y, 6.6); g.add(rare);
  box(rare, 1.3, 0.8, 0.7, P.marble, 0, 0.4, 0, { roughness: 0.3, metalness: 0.15 });
  goldTrim(rare, 1.36, 0.08, 0.76, 0, 0.82, 0);
  goldTrim(rare, 1.4, 0.14, 0.8, 0, 0.1, 0);
  const caseGlass = mesh(rare, new THREE.BoxGeometry(1.2, 0.82, 0.6), glassRailMat, 0, 1.28, 0);
  const rareGlass = new THREE.MeshPhysicalMaterial({ color: 0xd8e6ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  caseGlass.material = rareGlass;
  goldTrim(rare, 1.26, 0.06, 0.66, 0, 1.71, 0);
  [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]].forEach(([lx, lz]) => goldTrim(rare, 0.05, 0.84, 0.05, lx, 1.28, lz));
  /* buku terbuka di dalam lemari */
  const ob1 = box(rare, 0.46, 0.05, 0.5, P.cream, -0.2, 0.99, 0); ob1.rotation.z = 0.16;
  const ob2 = box(rare, 0.46, 0.05, 0.5, P.cream, 0.2, 0.99, 0); ob2.rotation.z = -0.16;
  box(rare, 1.02, 0.03, 0.56, P.purple, 0, 0.93, 0);
  const gem = mesh(rare, new THREE.OctahedronGeometry(0.12), G(0xffe2a0, 1.6), 0, 1.4, 0); gem.userData.noMerge = true;
  const rareLight = new THREE.PointLight(0xffe2b0, 10, 6); rareLight.position.set(0, 1.55, 0); rare.add(rareLight);

  /* --- lampu lantai galeri atas + tanaman kecil --- */
  [[-13.22, -1.55], [13.22, -1.55], [13.22, 3.15], [-13.22, 6.3]].forEach(([x, z]) => {
    cyl(rare.parent, 0.06, 0.1, 2.3, P.gold, x, L3Y + 1.15, z, 8, { metalness: 0.75 });
    sph(rare.parent, 0.24, 0xffe9b8, x, L3Y + 2.42, z, 12, { emissive: 0xffd98a, emissiveIntensity: 1.5 });
  });
  [[-12.9, 8.35], [12.9, 8.35], [-12.9, -10.55], [12.9, -10.55]].forEach(([x, z]) => {
    cyl(g, 0.28, 0.22, 0.42, P.beige, x, L3Y + 0.21, z, 12);
    sph(g, 0.42, 0x8fb9a8, x, L3Y + 0.78, z, 10, { roughness: 0.9 });
  });

  /* --- papan penunjuk tingkat --- */
  sign(g, 'LANTAI 2 ↑', 'Balkon Baca · Tangga Kiri', 2.8, 0.7, -7.9, 2.7, 4.4);
  sign(g, 'JEMBATAN BINTANG', 'Lantai 2 · Jalan bintang di depan jendela', 3.6, 0.85, 0, 9.6, -10.42);
  sign(g, 'LANTAI 3 ↑', 'Galeri Atas · Tangga Kanan', 2.8, 0.7, 8.2, 7.6, -9.3, Math.PI / 2);
  sign(g, 'GALERI ATAS', 'Pojok Baca · Lemari Buku Langka · Rak Baru', 3.6, 0.85, 7.9, 10.6, 5.86);

  /* --- lampu hangat lantai atas (2 buah) --- */
  const lNook = new THREE.PointLight(0xffdfb0, 20, 14); lNook.position.set(-11.6, L3Y + 2.7, 3.0); g.add(lNook);
  const lTop = new THREE.PointLight(0xd4c6f2, 20, 16); lTop.position.set(11.4, L3Y + 2.7, 1.5); g.add(lTop);


  return g;
}

/* ================= CAFE ================= */
function buildCafe() {
  const g = new THREE.Group();
  const cafeFloorTex = woodTexture('#8a6a50', '#6d513d', '#a9886c', 1024); cafeFloorTex.repeat.set(4, 4);
  const cafeFloorMat = new THREE.MeshStandardMaterial({ map: cafeFloorTex, color: 0xffffff, roughness: 0.55, metalness: 0.05, envMapIntensity: 1.1 });
  const cafeWallTex = plasterTexture('#f6eddb'); cafeWallTex.repeat.set(6, 3);
  const cafeWallMat = new THREE.MeshStandardMaterial({ map: cafeWallTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const cafeCreamTex = plasterTexture('#efe0c6'); cafeCreamTex.repeat.set(4, 2);
  const cafeCreamMat = new THREE.MeshStandardMaterial({ map: cafeCreamTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const cafeCurtainTex = curtainTexture('#c9a0b8'); cafeCurtainTex.repeat.set(4, 1);
  const cafeCurtainMat = new THREE.MeshStandardMaterial({ map: cafeCurtainTex, color: 0xffffff, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
  const cafeRugTex = fabricTexture('#d9c8ae'); cafeRugTex.repeat.set(6, 6);
  const cafeRugMat = new THREE.MeshStandardMaterial({ map: cafeRugTex, color: 0xffffff, roughness: 0.97, metalness: 0.0 });
  const cafeCeilTex = plasterTexture('#fff6e6'); cafeCeilTex.repeat.set(5, 4);
  const cafeCeilMat = new THREE.MeshStandardMaterial({ map: cafeCeilTex, color: 0xffffff, roughness: 0.9, metalness: 0.0 });
  const cafeMarbleTex = marbleTexture(512); cafeMarbleTex.repeat.set(3, 1);
  const cafeMarbleMat = new THREE.MeshStandardMaterial({ map: cafeMarbleTex, color: 0xffffff, roughness: 0.24, metalness: 0.12, envMapIntensity: 1.25 });
  rawBox(g, 18, 0.25, 16, cafeFloorMat, 0, -0.12, 0);
  /* plank lines */
  for (let i = -8; i <= 8; i++) box(g, 0.03, 0.02, 16, 0x6d513d, i, 0.01, 0);
  /* walls */
  rawBox(g, 18, 6, 0.4, cafeWallMat, 0, 3, -8);
  rawBox(g, 0.4, 6, 16, cafeWallMat, -9, 3, 0);
  rawBox(g, 0.4, 6, 16, cafeWallMat, 9, 3, 0);
  rawBox(g, 4, 6, 0.3, cafeWallMat, -7, 3, 8);
  rawBox(g, 4, 6, 0.3, cafeWallMat, 7, 3, 8);
  rawBox(g, 10, 2.4, 0.3, cafeCreamMat, 0, 4.8, 8);
  /* wood wall panel */
  rawBox(g, 10, 3.2, 0.2, cityWoodDarkMat, 0, 1.7, -7.8);
  /* counter */
  rawBox(g, 12, 1.1, 1.5, cityWoodDarkMat, 0, 0.6, -5.6);
  rawBox(g, 12.4, 0.14, 1.9, cafeMarbleMat, 0, 1.2, -5.6);
  /* display shelves */
  for (let i = 0; i < 3; i++) rawBox(g, 11, 0.12, 0.5, cityWoodLightMat, 0, 2.0 + i * 0.75, -7.4);
  for (let i = 0; i < 16; i++) {
    const x = -4.6 + (i % 8) * 1.25, y = 2.16 + Math.floor(i / 8) * 0.75;
    cyl(g, 0.16, 0.13, 0.24, pick([0xf3eee2, 0xd9a7c7, 0xe8c46a, 0x8fb9a8]), x, y, -7.4, 10);
  }
  /* espresso machine */
  box(g, 1.5, 0.7, 0.8, 0x2b3558, 2.6, 1.6, -6.1, { metalness: 0.5, roughness: 0.3 });
  box(g, 1.2, 0.28, 0.5, 0xe8c46a, 2.6, 2.1, -6.1, { metalness: 0.8 });
  cyl(g, 0.09, 0.09, 0.4, 0x9aa0b8, 2.25, 1.25, -5.7, 8);
  cyl(g, 0.09, 0.09, 0.4, 0x9aa0b8, 2.95, 1.25, -5.7, 8);
  /* menu board */
  const menuTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 640;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1f2a44'; ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = '#e8c46a'; ctx.lineWidth = 10; ctx.strokeRect(16, 16, 480, 608);
    ctx.fillStyle = '#f7f1e4'; ctx.textAlign = 'center'; ctx.font = '600 48px Georgia';
    ctx.fillText('COZY CAFÉ', 256, 96);
    ctx.fillStyle = '#e8c46a'; ctx.font = '22px system-ui'; ctx.fillText('— MENU —', 256, 140);
    ctx.textAlign = 'left'; ctx.font = '26px system-ui'; ctx.fillStyle = '#f3e5cc';
    const items = [['Nebula Latte', '35'], ['Star Mocha', '40'], ['Honey Croissant', '28'], ['Galaxy Cake', '45'], ['Matcha Cloud', '38'], ['Moon Tart', '30']];
    items.forEach(([n, p], i) => {
      ctx.fillText(n, 60, 220 + i * 58);
      ctx.textAlign = 'right'; ctx.fillText(p, 452, 220 + i * 58); ctx.textAlign = 'left';
    });
    ctx.fillStyle = '#e8c46a'; ctx.font = '22px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Semua harga dalam koin ASTRAVIA', 256, 590);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  mesh(g, new THREE.PlaneGeometry(2.6, 3.3), new THREE.MeshBasicMaterial({ map: menuTex }), 5.9, 3.1, -7.55);
  /* pendant lights */
  const cafeCeil = rawBox(g, 18, 0.25, 16, cafeCeilMat, 0, 5.95, 0);
  /* decorative beams under the new ceiling (ceiling is above reach; no collider needed) */
  for (let bi = -2; bi <= 2; bi++) rawBox(g, 0.35, 0.3, 14, cityWoodDarkMat, bi * 3.6, 5.7, 0);
  for (let i = -1; i <= 1; i++) {
    cyl(g, 0.02, 0.02, 2.2, 0x2b3558, i * 4, 4.9, 0.5, 5);
    const shade = mesh(g, new THREE.ConeGeometry(0.55, 0.6, 16, 1, true), M(0xd9c4a3, { side: THREE.DoubleSide }), i * 4, 3.7, 0.5);
    sph(g, 0.18, 0xffe6b0, i * 4, 3.55, 0.5, 10, { emissive: 0xffd98a, emissiveIntensity: 1.6 });
    const pl = new THREE.PointLight(0xffdba8, 34, 17, 1.7); pl.position.set(i * 4, 3.35, 0.5); g.add(pl);
    if (i === 0) { pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.004; }
  }
  /* tables */
  [[-5, 2], [5, 2], [-3, 5.5], [3, 5.5]].forEach(([x, z]) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    rawCyl(t, 0.75, 0.75, 0.12, cafeMarbleMat, 0, 0.78, 0, 18);
    rawCyl(t, 0.09, 0.16, 0.75, cityWoodDarkMat, 0, 0.38, 0, 8);
    cyl(t, 0.32, 0.4, 0.06, 0xcfd8d0, 0, 0.1, 0, 12);
    /* cup + plate */
    cyl(t, 0.12, 0.1, 0.14, 0xf7f1e4, 0.2, 0.9, 0.1, 12);
    cyl(t, 0.18, 0.18, 0.02, P.cream, 0.2, 0.84, 0.1, 16);
    sph(t, 0.2, 0xd9a7c7, -0.25, 0.9, -0.05, 10);
    /* chairs */
    [[-1.1, 0], [1.1, 0]].forEach(([ox, oz]) => {
      const c2 = new THREE.Group(); c2.position.set(ox, 0, oz); t.add(c2);
      rawCyl(c2, 0.32, 0.34, 0.1, cityWoodLightMat, 0, 0.46, 0, 12);
      rawBox(c2, 0.6, 0.55, 0.09, cityWoodLightMat, 0, 0.78, -0.3);
      [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => cyl(c2, 0.035, 0.035, 0.45, P.wood, lx, 0.23, lz, 5));
    });
  });
  /* plants + rug */
  [[-7.5, 6.5], [7.5, 6.5], [-7.8, -1]].forEach(([x, z]) => {
    cyl(g, 0.45, 0.36, 0.6, P.beige, x, 0.3, z, 12);
    sph(g, 0.75, 0x8fb9a8, x, 1.1, z, 12);
    sph(g, 0.45, 0xa8c6a0, x + 0.2, 1.6, z, 10);
  });
  const rug = mesh(g, new THREE.CircleGeometry(5.5, 36), cafeRugMat, 0, 0.02, 3.2);
  rug.rotation.x = -Math.PI / 2;
  /* sign above counter */
  sign(g, 'COZY CAFÉ', 'Korean cozy aesthetic', 5.4, 1.3, 0, 4.4, -7.65);
  /* tirai di sisi pintu kaca depan (menempel bangunan, di luar jangkauan jalan) */
  [-5.1, 5.1].forEach((cx) => {
    plane(g, 2.2, 5.6, cafeCurtainMat, cx, 2.8, 7.8).rotation.y = Math.PI;
  });
  const warm = new THREE.PointLight(0xffe0b0, 34, 18, 1.6); warm.position.set(0, 3, 2); g.add(warm);
  const counterLight = new THREE.PointLight(0xffd9a8, 20, 11, 1.7); counterLight.position.set(0, 3.1, -4.2); g.add(counterLight);
  return g;
}

/* ================= MALL ================= */
function buildMall() {
  const g = new THREE.Group();
  const mallFloorTex = marbleTexture(1024); mallFloorTex.repeat.set(6, 5);
  const mallFloorMat = new THREE.MeshStandardMaterial({ map: mallFloorTex, color: 0xffffff, roughness: 0.2, metalness: 0.15, envMapIntensity: 1.35 });
  const mallWallTex = plasterTexture('#f0eef4'); mallWallTex.repeat.set(6, 3);
  const mallWallMat = new THREE.MeshStandardMaterial({ map: mallWallTex, color: 0xffffff, roughness: 0.82, metalness: 0.03 });
  const mallTopTex = plasterTexture('#e3e0ee'); mallTopTex.repeat.set(5, 2);
  const mallTopMat = new THREE.MeshStandardMaterial({ map: mallTopTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const mallCeilTex = plasterTexture('#fbf9ff'); mallCeilTex.repeat.set(6, 5);
  const mallCeilMat = new THREE.MeshStandardMaterial({ map: mallCeilTex, color: 0xffffff, roughness: 0.88, metalness: 0.02 });
  const mallFabricPinkTex = fabricTexture('#d9a7c7'); mallFabricPinkTex.repeat.set(2, 2);
  const mallFabricPinkMat = new THREE.MeshStandardMaterial({ map: mallFabricPinkTex, color: 0xffffff, roughness: 0.95, metalness: 0.0 });
  const mallFabricGoldTex = fabricTexture('#e8c46a'); mallFabricGoldTex.repeat.set(2, 2);
  const mallFabricGoldMat = new THREE.MeshStandardMaterial({ map: mallFabricGoldTex, color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  const mallGoldMat = new THREE.MeshStandardMaterial({ color: 0xe8c46a, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3 });
  const mallGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x9db4d8, transparent: true, opacity: 0.32, roughness: 0.06, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const mallClothMats = [0x8f7bd6, 0xd9a7c7, 0xf3eee2, 0xd9c4a3, 0x7fb9ae, 0x2b3a6b].map((c) => {
    const t = fabricTexture('#' + c.toString(16).padStart(6, '0')); t.repeat.set(2, 2);
    return new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.93, metalness: 0.0 });
  });
  rawBox(g, 24, 0.25, 20, mallFloorMat, 0, -0.12, 0);
  /* inlay stripe */
  [[0, 0, 0, 18, 0.05, 1.2], [0, 0, -4, 18, 0.05, 0.4]].forEach(() => {});
  const stripe = mesh(g, new THREE.PlaneGeometry(16, 1.2), M(P.gold, { metalness: 0.8, transparent: true, opacity: 0.35 }), 0, 0.02, 1);
  stripe.rotation.x = -Math.PI / 2;
  /* walls */
  rawBox(g, 24, 7, 0.4, mallWallMat, 0, 3.5, -10);
  rawBox(g, 0.4, 7, 20, mallWallMat, -12, 3.5, 0);
  rawBox(g, 0.4, 7, 20, mallWallMat, 12, 3.5, 0);
  rawBox(g, 6, 7, 0.4, mallWallMat, -9, 3.5, 10);
  rawBox(g, 6, 7, 0.4, mallWallMat, 9, 3.5, 10);
  rawBox(g, 12, 2.5, 0.4, mallTopMat, 0, 5.8, 10);
  /* ceiling arches */
  for (let i = -1; i <= 1; i++) {
    const arch = mesh(g, new THREE.TorusGeometry(3.4, 0.16, 8, 24, Math.PI), M(P.gold, { metalness: 0.8 }), i * 7, 6.2, 0);
  }
  /* storefronts */
  const storefront = (x, z, name, color, shopMat) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); g.add(s);
    rawBox(s, 6.4, 4.6, 0.3, shopMat, 0, 2.4, 0);
    plane(s, 5.2, 3.2, mallGlassMat, 0, 2.1, 0.18);
    plane(s, 5.2, 3.2, M(0xffeec4, { emissive: 0xffd98a, emissiveIntensity: 0.28, transparent: true, opacity: 0.5 }), 0, 2.1, 0.12);
    for (let i = -1; i <= 1; i++) goldTrim(s, 0.1, 4.4, 0.3, i * 2.5, 2.3, 0.1);
    sign(s, name, null, 4.4, 1, 0, 5.1, 0.2);
    return s;
  };
  storefront(-9, -9.6, 'FASHION', 0xd9c4e8, mallFabricPinkMat);
  storefront(9, -9.6, 'ACCESSORIES', 0xe8dcc4, mallFabricGoldMat);
  /* clothing racks */
  const rackColors = [0x8f7bd6, 0xd9a7c7, 0xf3eee2, 0xd9c4a3, 0x7fb9ae, 0x2b3a6b];
  [[-7, -6.5], [7, -6.5], [-7, -3.4], [7, -3.4]].forEach(([x, z], ri) => {
    const rack = new THREE.Group(); rack.position.set(x, 0, z); g.add(rack);
    cyl(rack, 0.05, 0.05, 1.7, P.gold, -0.95, 0.85, 0, 6, { metalness: 0.8 });
    cyl(rack, 0.05, 0.05, 1.7, P.gold, 0.95, 0.85, 0, 6, { metalness: 0.8 });
    cyl(rack, 0.035, 0.035, 2, P.gold, 0, 1.7, 0, 6, { metalness: 0.8 }).rotation.z = Math.PI / 2;
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 8), mallClothMats[(i + ri) % mallClothMats.length]);
      c.castShadow = true; c.receiveShadow = true;
      c.position.set(-0.75 + i * 0.25, 1.18, 0); rack.add(c);
      const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 4, 10), M(0x9aa0b8, { metalness: 0.7 }));
      hanger.position.set(-0.75 + i * 0.25, 1.66, 0); rack.add(hanger);
    }
  });
  /* mannequins */
  [[-4.5, -6.5, 0x8f7bd6], [4.5, -6.5, 0xf3eee2]].forEach(([x, z, color]) => {
    const mq = new THREE.Group(); mq.position.set(x, 0, z); g.add(mq);
    cyl(mq, 0.6, 0.8, 0.1, 0x2b3558, 0, 0.05, 0, 16);
    cyl(mq, 0.06, 0.06, 1.1, P.gold, 0, 0.6, 0, 6);
    const body = rawCyl(mq, 0.24, 0.32, 0.9, color === 0x8f7bd6 ? mallClothMats[0] : mallClothMats[2], 0, 1.5, 0, 14);
    sph(mq, 0.17, 0xf3e5cc, 0, 2.15, 0, 14);
    sign(mq, 'NEW', null, 1.5, 0.5, 0, 2.6, 0);
  });
  /* Character Studio booth at back center */
  const studio = new THREE.Group(); studio.position.set(0, 0, -7.3); g.add(studio);
  cyl(studio, 3.3, 3.5, 0.25, 0x2b3558, 0, 0.12, 0, 32);
  const halo = mesh(studio, new THREE.TorusGeometry(2.6, 0.1, 8, 48), G(0xe8c46a, 1.3), 0, 2.2, -0.6);
  const halo2 = mesh(studio, new THREE.TorusGeometry(2.0, 0.05, 8, 40), G(0xc4b5e8, 1.1), 0, 2.2, -0.5);
  for (let i = -2; i <= 2; i++) {
    const mir = box(studio, 1.1, 3.2, 0.1, 0xcfe0f0, i * 1.25, 2.2, -1.5, { metalness: 0.9, roughness: 0.1 });
    goldTrim(studio, 1.25, 0.12, 0.16, i * 1.25, 3.85, -1.5);
    goldTrim(studio, 1.25, 0.12, 0.16, i * 1.25, 0.6, -1.5);
  }
  sign(studio, 'CHARACTER STUDIO', 'Ubah penampilanmu', 6.4, 1.5, 0, 4.8, -0.8);
  const studioLight = new THREE.PointLight(0xd9c9ff, 30, 18); studioLight.position.set(0, 3.4, 0.5); studio.add(studioLight);
  /* podium light ring */
  const ring = mesh(studio, new THREE.RingGeometry(1.6, 2.0, 40), new THREE.MeshBasicMaterial({ color: 0xe8c46a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), 0, 0.28, 0);
  ring.rotation.x = -Math.PI / 2;
  /* decorations */
  [[-10.5, 7], [10.5, 7]].forEach(([x, z]) => {
    cyl(g, 0.55, 0.45, 0.8, P.beige, x, 0.4, z, 14);
    sph(g, 0.9, 0x8fb9a8, x, 1.7, z, 12);
  });
  const l1 = new THREE.PointLight(0xffe6c0, 34, 24, 1.6); l1.position.set(0, 5.4, 3); g.add(l1);
  const l2 = new THREE.PointLight(0xc9d8ff, 22, 20, 1.6); l2.position.set(0, 4.6, -5); g.add(l2);
  /* plafond mall (di atas jangkauan pemain; tidak perlu collider) */
  rawBox(g, 24, 0.25, 20, mallCeilMat, 0, 6.9, 0);
  for (let bi = -2; bi <= 2; bi++) rawBox(g, 0.4, 0.28, 16, mallGoldMat, bi * 4.4, 6.68, 0);
  /* lampu display toko: menyala pada panel yang sudah ada */
  [-9, 9].forEach((sx) => {
    const sl = new THREE.PointLight(0xffe2b8, 18, 11, 1.8); sl.position.set(sx, 3.4, -8.4); g.add(sl);
  });
  return g;
}

/* ================= OUTDOOR ================= */
function buildOutdoor(nebulaTex) {
  const g = new THREE.Group();
  const grass = plane(g, 70, 70, grassMat, 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false;
  /* glass gazebo dome */
  const dome = mesh(g, smoothSeg(new THREE.SphereGeometry(7.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)), new THREE.MeshPhysicalMaterial({
    color: 0xcfe0ff, transparent: true, opacity: 0.26, roughness: 0.04, metalness: 0.15, side: THREE.DoubleSide
  }), 0, 0.2, 0);
  dome.scale.y = 0.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(g, 0.12, 0.14, 4.4, P.gold, Math.cos(a) * 7, 2.2, Math.sin(a) * 7, 8, { metalness: 0.7 });
  }
  rawCyl(g, 6.4, 6.4, 0.25, cityMarbleMat, 0, 0.1, 0, 48);
  /* info screen */
  rawBox(g, 9, 4, 0.4, new THREE.MeshStandardMaterial({ color: 0x1f2a52, roughness: 0.32, metalness: 0.3, envMapIntensity: 1.1 }), 0, 2.6, -5);
  const infoTex = (() => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 400;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 900, 400);
    grd.addColorStop(0, '#182142'); grd.addColorStop(1, '#3b2b5e');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 900, 400);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(Math.random() * 900, Math.random() * 400, 2, 2); }
    ctx.fillStyle = '#f7f1e4'; ctx.textAlign = 'center'; ctx.font = '600 52px Georgia';
    ctx.fillText('OUTDOOR LEARNING', 450, 130);
    ctx.fillStyle = '#e8c46a'; ctx.font = '30px system-ui';
    ctx.fillText('Sains · Teknologi · Diskusi · Kreativitas', 450, 190);
    ctx.fillStyle = 'rgba(247,241,228,.8)'; ctx.font = '26px system-ui';
    ctx.fillText('Duduk, berdiskusi, dan temukan ide baru', 450, 250);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  mesh(g, new THREE.PlaneGeometry(8.4, 3.6), new THREE.MeshBasicMaterial({ map: infoTex }), 0, 2.6, -4.78);
  /* floor and seating under dome */
  const circle = mesh(g, smoothSeg(new THREE.CircleGeometry(6.2, 64)), cityFabricCreamMat, 0, 0.14, 0);
  circle.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const b = new THREE.Group(); b.position.set(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6); b.rotation.y = -a; g.add(b);
    rawBox(b, 2.2, 0.14, 0.7, cityFabricCreamMat, 0, 0.5, 0);
    rawBox(b, 2.2, 0.5, 0.1, cityWoodLightMat, 0, 0.75, -0.3);
    box(b, 0.1, 0.45, 0.6, P.gold, -1, 0.24, 0);
    box(b, 0.1, 0.45, 0.6, P.gold, 1, 0.24, 0);
  }
  /* central table + hologram */
  rawCyl(g, 1.8, 1.8, 0.14, cityMarbleMat, 0, 0.95, 0, 40);
  cyl(g, 0.3, 0.5, 0.9, P.gold, 0, 0.45, 0, 10);
  const holo = mesh(g, new THREE.IcosahedronGeometry(0.85, 1), new THREE.MeshBasicMaterial({ color: 0x9d86dd, wireframe: true, transparent: true, opacity: 0.6 }), 0, 1.9, 0);
  holo.userData.noMerge = true;
  g.userData.holo = holo;
  const hl = new THREE.PointLight(0x9d86dd, 22, 14); hl.position.set(0, 2, 0); g.add(hl);
  /* plants, stones, lanterns */
  OUTDOOR_TREES.forEach(([x, z], i) => {
    const tr = new THREE.Group(); tr.position.set(x, 0, z); g.add(tr);
    rawCyl(tr, 0.16, 0.26, 2.8, cityWoodDarkMat, 0, 1.4, 0, 18);
    const or2 = 0.9 + ((i * 1.3) % 0.7), olm = leafMats[i % 3];
    mesh(tr, smoothSeg(new THREE.SphereGeometry(or2, 26, 18)), olm, 0, 3.15, 0);
    mesh(tr, smoothSeg(new THREE.SphereGeometry(or2 * 0.6, 20, 14)), olm, or2 * 0.55, 2.65, 0.18);
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    sph(g, 0.18, 0xffe6b0, Math.cos(a) * 10, 1.5 + Math.sin(i) * 0.4, Math.sin(a) * 10, 8, { emissive: 0xffd98a, emissiveIntensity: 1.4 });
  }
  sign(g, 'OUTDOOR LEARNING', 'Gazebo kaca untuk berdiskusi', 6, 1.5, 0, 6.2, -4.8);
  const warm = new THREE.PointLight(0xffe6c0, 26, 24); warm.position.set(0, 4, 2); g.add(warm);
  return g;
}

/* ================= MOON ================= */
function buildMoon() {
  const g = new THREE.Group();
  const groundGeo = new THREE.PlaneGeometry(120, 120, 48, 48);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const h = Math.sin(x * 0.25) * Math.cos(y * 0.3) * 0.25 + Math.sin(x * 0.7 + y * 0.5) * 0.08;
    pos.setZ(i, h);
  }
  groundGeo.computeVertexNormals();
  const ground = mesh(g, groundGeo, M(0x9c978b, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05;
  /* craters */
  const craterMat = M(0x8b867a, { roughness: 1 });
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(3, 38);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const cr = mesh(g, new THREE.CylinderGeometry(rand(1, 3.4), rand(1.2, 3.8), 0.25, 18, 1, true), craterMat, x, 0.05, z);
    const ring = mesh(g, new THREE.TorusGeometry(rand(1, 3), 0.12, 6, 24), M(0xc9c4b8, { roughness: 1 }), x, 0.12, z);
    ring.rotation.x = Math.PI / 2;
  }
  /* flag */
  const flag = new THREE.Group(); flag.position.set(0, 0, -3); g.add(flag);
  cyl(flag, 0.06, 0.08, 4.2, P.silver, 0, 2.1, 0, 8, { metalness: 0.8 });
  const cloth = box(flag, 2.2, 1.3, 0.04, 0x8f7bd6, 1.15, 3.4, 0);
  box(flag, 0.9, 0.09, 0.06, P.gold, 1.1, 3.4, 0.04);
  const star = mesh(flag, new THREE.OctahedronGeometry(0.12), G(0xe8c46a, 1.5), 1.15, 3.4, 0.1);
  /* meteor rocks */
  g.userData.meteors = [];
  MOON_ROCK_SPOTS.forEach(([x, z], i) => {
    const rock = new THREE.Group(); rock.position.set(x, 0.3, z); rock.userData.noMerge = true; g.add(rock);
    const m = mesh(rock, new THREE.DodecahedronGeometry(0.5, 0), M(0x4a4658, { roughness: 0.85, metalness: 0.2 }), 0, 0, 0);
    m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
    const cr = mesh(rock, new THREE.OctahedronGeometry(0.14), G(0x9d86dd, 1.6), 0, 0.55, 0);
    rock.userData.base = rock.position.y;
    rock.userData.glow = cr;
    g.userData.meteors.push(rock);
  });
  /* earth in the sky */
  const earth = new THREE.Group(); earth.position.set(-22, 26, -40); earth.userData.noMerge = true; g.add(earth);
  const e = sph(earth, 7, 0x3f6fa8, 0, 0, 0, 28, { roughness: 0.7, emissive: 0x1a3352, emissiveIntensity: 0.4 });
  sph(earth, 7.02, 0x7fb9ae, 1.6, 1.2, 3, 18, { transparent: true, opacity: 0.5, roughness: 0.8 });
  sph(earth, 7.05, 0xffffff, -2, 3, 2.5, 16, { transparent: true, opacity: 0.25, roughness: 1 });
  g.userData.earth = earth;
  /* astro outpost */
  const outpost = new THREE.Group(); outpost.position.set(11, 0, -11); g.add(outpost);
  cyl(outpost, 3, 3, 2.4, 0xd9d4c8, 0, 1.2, 0, 18);
  const dome2 = mesh(outpost, new THREE.SphereGeometry(3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe8e2d4, { roughness: 0.4, metalness: 0.3 }), 0, 2.4, 0);
  dome2.scale.y = 0.7;
  box(outpost, 0.6, 1.6, 0.6, P.gold, 0, 2.2, 3, { metalness: 0.7 });
  sph(outpost, 0.3, 0xffe6b0, 0, 3.1, 3, 8, { emissive: 0xffd98a, emissiveIntensity: 1.4 });
  const slim = new THREE.PointLight(0xbfd8ff, 20, 26); slim.position.set(0, 8, 4); g.add(slim);
  sign(g, 'MOONWALK', 'Gravitasi rendah · Tanam bendera', 5, 1.2, 0, 5, 4);
  return g;
}

/* ================= STORY WORLDS ================= */
function buildStoryHist() {
  const g = new THREE.Group();
  const sand = plane(g, 90, 90, sandMat, 0, 0, 0); sand.rotation.x = -Math.PI / 2; sand.castShadow = false;
  /* pyramids */
  const pyr = (x, z, h, color) => {
    const p = mesh(g, new THREE.ConeGeometry(h * 0.95, h, 4), M(color, { roughness: 0.95 }), x, h / 2, z);
    p.rotation.y = Math.PI / 4; return p;
  };
  pyr(9, -9, 11, 0xcbb083);
  pyr(-11, -13, 8, 0xc2a87c);
  pyr(15, -16, 6, 0xd3bd93);
  /* temple */
  const temple = new THREE.Group(); temple.position.set(-4, 0, -6); g.add(temple);
  box(temple, 10, 1, 8, 0xcdbb99, 0, 0.5, 0);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
    cyl(temple, 0.45, 0.5, 5, 0xe2d4b4, -3.6 + i * 2.4, 3.5, k ? 2.5 : -2.5, 12);
  }
  box(temple, 11, 0.6, 8.4, 0xd9c9a6, 0, 6, 0);
  const roof = mesh(g, new THREE.ConeGeometry(7, 3, 4), M(0xc7b48f, { roughness: 0.9 }), -4, 7.6, -6);
  roof.rotation.y = Math.PI / 4;
  /* obelisk */
  box(g, 1.2, 7, 1.2, 0xd2c2a2, 3, 3.5, 2);
  const op = mesh(g, new THREE.ConeGeometry(0.85, 1.6, 4), G(0xe8c46a, 0.9), 3, 7.6, 2);
  op.rotation.y = Math.PI / 4;
  /* columns ruins */
  HIST_RUINS.forEach(([x, z], i) => {
    cyl(g, 0.4, 0.45, 2 + ((i * 0.7) % 2.4), 0xcbb995, x, 1.5, z, 10);
  });
  /* scroll arch (portal look) */
  const arch = mesh(g, new THREE.TorusGeometry(3, 0.25, 8, 32, Math.PI), M(0xb08d6c), -14, 0.1, 2);
  box(g, 0.9, 0.5, 0.9, 0xb08d6c, -17, 0.25, 2);
  box(g, 0.9, 0.5, 0.9, 0xb08d6c, -11, 0.25, 2);
  arch.rotation.z = 0;
  /* palms */
  HIST_PALMS.forEach(([x, z]) => {
    cyl(g, 0.2, 0.3, 4, 0x7a5c46, x, 2, z, 7);
    for (let k = 0; k < 5; k++) {
      const leaf = box(g, 2.2, 0.06, 0.5, 0x6f8f6a, x, 4.2, z);
      leaf.rotation.y = (k / 5) * Math.PI * 2; leaf.rotation.z = -0.35; leaf.position.x += Math.cos((k / 5) * Math.PI * 2) * 0.9; leaf.position.z += Math.sin((k / 5) * Math.PI * 2) * 0.9;
    }
  });
  /* glowing story tokens */
  [[7, -4], [-2, 2], [2, -4]].forEach(([x, z], i) => {
    const t = mesh(g, new THREE.OctahedronGeometry(0.32), G(i === 1 ? 0xe8c46a : 0xc4b5e8, 1.2), x, 1.4, z);
    t.userData.token = i;
  });
  const warm = new THREE.DirectionalLight(0xffd8a0, 2.2); warm.position.set(6, 12, 6); g.add(warm);
  const amb = new THREE.HemisphereLight(0xffe6c0, 0x6a5535, 0.9); g.add(amb);
  sign(g, 'SEJARAH PERADABAN DUNIA', 'Dari sungai pertama hingga kota modern', 9, 1.8, 0, 5.6, 10);
  return g;
}

function buildStoryAtom() {
  const g = new THREE.Group();
  const platform = mesh(g, new THREE.CylinderGeometry(13, 13.6, 0.4, 40), M(0x1a2340, { roughness: 0.4, metalness: 0.5 }), 0, -0.2, 0);
  const ring2 = mesh(g, new THREE.TorusGeometry(12.4, 0.08, 8, 60), G(0x9d86dd, 1.2), 0, 0.05, 0); ring2.rotation.x = Math.PI / 2;
  /* nucleus */
  const nucleus = new THREE.Group(); nucleus.position.set(0, 2.1, 0); g.add(nucleus);
  sph(nucleus, 0.9, 0xffb8c8, 0, 0, 0, 24, { emissive: 0xff7fa0, emissiveIntensity: 1.3, roughness: 0.3 });
  sph(nucleus, 0.55, 0xe8c46a, 0.2, 0.1, 0.1, 16, { emissive: 0xe8c46a, emissiveIntensity: 1.2 });
  const nl = new THREE.PointLight(0xff9fbc, 40, 22); nl.position.set(0, 2.4, 0); g.add(nl);
  /* orbit rings + electrons */
  g.userData.orbits = [];
  for (let i = 0; i < 3; i++) {
    const orbit = new THREE.Group(); orbit.position.set(0, 2.2, 0); orbit.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3)); orbit.userData.noMerge = true; g.add(orbit);
    const ring = mesh(orbit, new THREE.TorusGeometry(3.4 + i * 0.7, 0.035, 6, 80), G(0x9dc8e8, 1.0), 0, 0, 0);
    const e1 = sph(orbit, 0.18, 0xbfe6ff, 3.4 + i * 0.7, 0, 0, 12, { emissive: 0x9dc8e8, emissiveIntensity: 1.6 });
    const e2 = sph(orbit, 0.12, 0xd9c4ff, -(3.4 + i * 0.7), 0, 0, 10, { emissive: 0xc4b5e8, emissiveIntensity: 1.6 });
    g.userData.orbits.push({ orbit, ring, speed: 0.35 + i * 0.15 });
  }
  /* floating knowledge glyphs */
  const glyphs = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const gm = mesh(g, new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), Math.cos(a) * 9, 1.4 + Math.sin(i * 1.7) * 0.8, Math.sin(a) * 9);
    gm.rotation.y = -a; gm.userData.noMerge = true; glyphs.push(gm);
  }
  /* atom character spot */
  box(g, 1.4, 1.4, 1.4, 0x2b3558, 4.5, 0.7, 1.5);
  const npc = new THREE.Group(); npc.position.set(3.6, 0, 0); g.add(npc);
  cyl(npc, 0.7, 0.9, 0.4, 0x8f7bd6, 0, 0.2, 0, 18, { emissive: 0x5c4d8f, emissiveIntensity: 0.4 });
  /* energy beams */
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const beam = mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 6, 6), G(0x9dc8e8, 0.8), Math.cos(a) * 8, 1.2, Math.sin(a) * 8);
    beam.rotation.z = Math.cos(a) * 0.2;
  }
  sign(g, 'PETUALANGAN ATOM', 'Materi, energi, dan ikatan', 8, 1.6, 0, 5.4, 8);
  g.userData.glyphs = glyphs;
  return g;
}

function buildStoryNusa() {
  const g = new THREE.Group();
  const ground = plane(g, 90, 90, nusaGroundMat, 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  /* rice terraces */
  for (let i = 0; i < 5; i++) {
    rawCyl(g, 9 - i * 0.7, 9.3 - i * 0.7, 0.45, i % 2 ? leafMatB : leafMatA, -12, 0.22 + i * 0.4, -8, 40);
  }
  /* volcano */
  const vol = mesh(g, new THREE.ConeGeometry(10, 15, 24), M(0x5d6b5a, { roughness: 1 }), 11, 7.5, -12);
  const crater = mesh(g, new THREE.TorusGeometry(2.2, 0.5, 8, 24), M(0x8a5a48), 11, 14.8, -12); crater.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    sph(g, rand(0.8, 1.6), 0xcfd8d8, 11 + rand(-2, 2), 16 + rand(0, 3), -12 + rand(-2, 2), 8, { transparent: true, opacity: 0.18 });
  }
  /* traditional house */
  const house = new THREE.Group(); house.position.set(-6, 0, -3); g.add(house);
  box(house, 7, 2.6, 5, 0x8a6a50, 0, 1.3, 0);
  for (let i = 0; i < 4; i++) cyl(house, 0.2, 0.24, 2.6, 0x6d513d, -3 + i * 2, 1.3, 2.4, 6);
  const roof1 = box(house, 9, 0.35, 3.2, 0x4a3a2e, 0, 3.1, -1.4); roof1.rotation.x = 0.4;
  const roof2 = box(house, 9, 0.35, 3.2, 0x4a3a2e, 0, 3.6, 0); roof2.rotation.x = 0;
  const roof3 = box(house, 9, 0.35, 3.2, 0x4a3a2e, 0, 3.1, 1.4); roof3.rotation.x = -0.4;
  for (let i = 0; i < 3; i++) box(house, 1.1, 1.1, 0.1, G(0xffd98a, 0.7), -1.8 + i * 1.8, 1.7, 2.55);
  /* boat */
  const boat = new THREE.Group(); boat.position.set(-11, 0.3, 7); g.add(boat);
  const hull = mesh(boat, new THREE.CapsuleGeometry(0.7, 3.4, 6, 12), M(0x8a6a50), 0, 0.3, 0);
  hull.rotation.z = Math.PI / 2; hull.scale.set(1, 0.6, 0.8);
  box(boat, 4.4, 0.1, 1.1, 0xd9c4a3, 0, 0.6, 0);
  cyl(boat, 0.05, 0.05, 3, 0x6d513d, 0, 2, 0, 6);
  const sail = box(boat, 1.6, 1.8, 0.05, 0xf3eee2, 0.9, 1.9, 0);
  /* palms */
  NUSA_PALMS.forEach(([x, z]) => {
    cyl(g, 0.18, 0.3, 4.5, 0x7a5c46, x, 2.4, z, 7);
    for (let k = 0; k < 6; k++) {
      const leaf = box(g, 2.4, 0.06, 0.5, 0x6f8f6a, x, 4.6, z);
      leaf.rotation.y = (k / 6) * Math.PI * 2; leaf.rotation.z = -0.4;
      leaf.position.x += Math.cos((k / 6) * Math.PI * 2) * 1.0; leaf.position.z += Math.sin((k / 6) * Math.PI * 2) * 1.0;
    }
  });
  /* fireflies */
  const pts = [];
  for (let i = 0; i < 160; i++) pts.push(rand(-20, 20), rand(0.4, 6), rand(-18, 14));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe6a0, size: 0.14, transparent: true, opacity: 0.9, depthWrite: false })));
  sign(g, 'MISTERI NUSANTARA', 'Budaya, alam, dan cerita rakyat', 8.4, 1.7, 0, 5.4, 10);
  const warm = new THREE.HemisphereLight(0xffe6c0, 0x3a4a35, 1.1); g.add(warm);
  const sun = new THREE.DirectionalLight(0xffd8a8, 2.2); sun.position.set(-8, 14, 8); g.add(sun);
  return g;
}

/* ================= WORLD ================= */
/* ================= OBSERVATORY ================= */
function buildObservatory(nebulaTex) {
  const g = new THREE.Group();
  box(g, 26, 0.3, 26, 0xe6e0d3, 0, -0.15, 0, { roughness: 0.45, metalness: 0.1 });
  const floorRing = mesh(g, new THREE.RingGeometry(5.6, 6.1, 48), M(P.gold, { metalness: 0.45, roughness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }), 0, 0.02, -1);
  floorRing.rotation.x = -Math.PI / 2;
  const floorRing2 = mesh(g, new THREE.RingGeometry(1.8, 1.95, 40), M(P.cream, { side: THREE.DoubleSide }), 0, 0.021, -1);
  floorRing2.rotation.x = -Math.PI / 2;
  // walls, entrance gap at south (+z)
  box(g, 0.6, 7.5, 24.8, P.ivory, -12.2, 3.75, 0);
  box(g, 0.6, 7.5, 24.8, P.ivory, 12.2, 3.75, 0);
  box(g, 24.4, 7.5, 0.6, P.ivory, 0, 3.75, -12.2);
  box(g, 9.6, 7.5, 0.6, P.ivory, -7.3, 3.75, 12.2);
  box(g, 9.6, 7.5, 0.6, P.ivory, 7.3, 3.75, 12.2);
  box(g, 5.0, 2.6, 0.6, P.cream, 0, 6.2, 12.2);
  // dome ceiling
  const dome = mesh(g, new THREE.SphereGeometry(13.5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x2b3558, transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0.25, side: THREE.DoubleSide }), 0, 7.0, 0);
  dome.scale.y = 0.45;
  const domeRing = mesh(g, new THREE.TorusGeometry(12.4, 0.2, 8, 48), M(P.gold, { metalness: 0.8, roughness: 0.25 }), 0, 7.35, 0);
  domeRing.rotation.x = Math.PI / 2;
  // star points under dome
  const starPts = starField(900, 40);
  starPts.position.set(0, -2, 0);
  starPts.userData.noMerge = true;
  g.add(starPts);
  g.userData.domeStars = starPts;
  // main telescope on mount (center north)
  const scope = new THREE.Group(); scope.position.set(0, 0, -4.8); g.add(scope);
  cyl(scope, 0.55, 0.75, 0.5, 0x39426a, 0, 0.25, 0, 20);
  cyl(scope, 0.22, 0.3, 1.15, P.gold, 0, 1.05, 0, 12, { metalness: 0.7 });
  sph(scope, 0.42, 0x2b3558, 0, 1.85, 0, 16, { metalness: 0.5 });
  const tube = new THREE.Group(); tube.position.set(0, 2.0, 0); tube.rotation.x = 0.72; scope.add(tube);
  cyl(tube, 0.34, 0.46, 3.4, 0xc9d4e6, 0, 0.9, 0, 20, { metalness: 0.6, roughness: 0.3 });
  cyl(tube, 0.5, 0.5, 0.22, P.gold, 0, 2.55, 0, 20, { metalness: 0.8 });
  const lens = mesh(tube, new THREE.CircleGeometry(0.34, 24), G(0x9d86dd, 1.2), 0, 2.67, 0);
  lens.rotation.x = -Math.PI / 2;
  cyl(tube, 0.16, 0.2, 0.8, 0x39426a, 0, -1.0, 0, 12, { metalness: 0.5 });
  // phone on telescope eyepiece
  const phone = new THREE.Group(); phone.position.set(0, 1.15, 1.05); phone.rotation.x = 0.72 + Math.PI / 2; scope.add(phone);
  box(phone, 0.55, 0.95, 0.08, 0x141c38, 0, 0, 0, { roughness: 0.3, metalness: 0.4 });
  const scr = mesh(phone, new THREE.PlaneGeometry(0.46, 0.84), G(0x9d86dd, 1.4), 0, 0, 0.05);
  sph(phone, 0.05, 0x111111, 0, 0.32, 0.06, 8);
  g.userData.tube = tube;
  // work tables with instruments (south pair)
  function table(x, z, ry) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
    box(t, 3.0, 0.14, 1.1, 0xf3e5cc, 0, 1.08, 0);
    [[-1.4, -0.45], [1.4, -0.45], [-1.4, 0.45], [1.4, 0.45]].forEach(([lx, lz]) => box(t, 0.1, 1.05, 0.1, P.wood, lx, 0.53, lz));
    return t;
  }
  const t1 = table(-5, 3, 0.25);
  cyl(t1, 0.16, 0.22, 0.7, P.gold, -0.8, 1.5, 0, 10, { metalness: 0.6 });
  const mini1 = cyl(t1, 0.09, 0.13, 0.65, 0xc9d4e6, -0.8, 1.95, 0, 10, { metalness: 0.6 });
  mini1.rotation.z = 0.7;
  box(t1, 0.7, 0.35, 0.5, 0x39426a, 0.2, 1.32, 0);
  sph(t1, 0.22, 0xe8c46a, 0.95, 1.37, 0.1, 10, { emissive: 0xc99a3a, emissiveIntensity: 0.3 });
  box(t1, 0.55, 0.08, 0.4, 0x9d86dd, 1.15, 1.2, -0.15);
  const t2 = table(5, 3, -0.25);
  sph(t2, 0.5, 0xe8c46a, -0.9, 1.65, 0, 18, { emissive: 0x8a6a2f, emissiveIntensity: 0.25 });
  const orbitR = mesh(t2, new THREE.TorusGeometry(0.85, 0.03, 6, 28), M(P.gold, { metalness: 0.7 }), -0.9, 1.65, 0);
  orbitR.rotation.x = 1.1;
  sph(t2, 0.16, 0x9dc8e8, -0.9, 1.65, 0, 12);
  t2.userData.planet = t2.children[t2.children.length - 2];
  box(t2, 0.8, 0.12, 0.55, P.ivory, 0.8, 1.2, 0);
  cyl(t2, 0.12, 0.14, 0.45, 0x8fb9a8, 1.15, 1.37, 0.1, 10);
  // side workstations NW/NE (charts, radio)
  function station(x, z, ry, accent) {
    const st = new THREE.Group(); st.position.set(x, 0, z); st.rotation.y = ry; g.add(st);
    box(st, 3.0, 1.0, 0.75, 0x39426a, 0, 0.5, 0);
    box(st, 3.1, 0.12, 0.85, P.cream, 0, 1.06, 0);
    box(st, 1.3, 0.85, 0.08, 0x141c38, -0.55, 1.62, 0);
    mesh(st, new THREE.PlaneGeometry(1.15, 0.7), G(accent, 1.1), -0.55, 1.62, 0.05);
    box(st, 0.9, 0.08, 0.4, P.ivory, 0.75, 1.16, 0.1);
    cyl(st, 0.04, 0.04, 1.5, P.gold, 1.25, 1.8, -0.1, 8, { metalness: 0.7 });
    sph(st, 0.09, 0xffe9b8, 1.25, 2.6, -0.1, 8, { emissive: 0xffd98a, emissiveIntensity: 1.5 });
    return st;
  }
  station(-7.8, -5.8, 0.7, 0xc4b5e8);
  station(7.8, -5.8, -0.7, 0x8fb6dd);
  station(-7.8, -2.2, 0.5, 0xe8c46a);
  station(7.8, -2.2, -0.5, 0xd9a7c7);
  // day/night control pedestal
  const ped = new THREE.Group(); ped.position.set(0, 0, -7.4); g.add(ped);
  cyl(ped, 0.45, 0.6, 1.15, 0x39426a, 0, 0.58, 0, 14);
  sph(ped, 0.34, 0xffe9b8, 0, 1.35, 0, 16, { emissive: 0xffd98a, emissiveIntensity: 1.6 });
  const pedLight = new THREE.PointLight(0xffd98a, 18, 16); pedLight.position.set(0, 2.2, 0); ped.add(pedLight);
  g.userData.pedLight = pedLight; g.userData.pedOrb = ped.children[ped.children.length - 2];
  // sign
  sign(g, 'OBSERVATORIUM ASTRA', 'Teleskop Kamera HP · Siang & Malam', 8.5, 1.5, 0, 5.4, -11.85);
  // plants corners
  [[-10.4, 9.8], [10.4, 9.8], [-10.4, -10.4], [10.4, -10.4]].forEach(([x, z]) => {
    const pl = new THREE.Group(); pl.position.set(x, 0, z); g.add(pl);
    cyl(pl, 0.45, 0.55, 0.7, 0xd9c4a3, 0, 0.35, 0, 12);
    sph(pl, 0.75, 0x8fb9a8, 0, 1.25, 0, 12, { roughness: 0.9 });
  });
  const dl = new THREE.PointLight(0xffe6b8, 26, 30); dl.position.set(0, 5.5, 2); g.add(dl);
  g.userData.dayLight = dl;
  return g;
}

function buildMosqueInterior(nebulaTex) {
  const g = new THREE.Group();
  const mf = mesh(g, new THREE.BoxGeometry(26, 0.3, 26), marbleMat, 0, -0.15, 0);
  mf.castShadow = false;
  mf.receiveShadow = true;
  // prayer carpet rows
  const carpet = box(g, 20, 0.05, 14, 0x9c3f46, 0, 0.03, -2, { roughness: 0.95 });
  carpet.material.side = THREE.DoubleSide;
  for (let r = 0; r < 4; r++) {
    goldTrim(g, 17, 0.03, 0.12, 0, 0.07, -7.4 + r * 3.2);
    for (let c = 0; c < 7; c++) {
      box(g, 1.5, 0.03, 2.2, r % 2 ? P.cream : P.gold, -9 + c * 3, 0.075, -5.6 + r * 3.2, { roughness: 0.9 });
    }
  }
  // walls, entrance gap at south (+z)
  distWall(g, P.ivory);
  // mihrab niche on the north wall
  const niche = new THREE.Group(); niche.position.set(0, 0, -11.7); g.add(niche);
  box(niche, 3.4, 5.4, 0.5, 0xf4eddd, 0, 2.7, 0);
  box(niche, 2.2, 3.8, 0.22, P.gold, 0, 2.2, 0.32, { metalness: 0.7 });
  const archT = mesh(niche, new THREE.TorusGeometry(1.1, 0.18, 8, 24, Math.PI), M(P.gold, { metalness: 0.8 }), 0, 4.1, 0.05);
  mesh(niche, new THREE.CircleGeometry(0.55, 20), G(0xffe8bd, 1.1), 0, 4.6, 0.3);
  sph(niche, 0.3, 0xffe9b8, 0, 3.1, 0.5, 12, { emissive: 0xffd98a, emissiveIntensity: 1.4 });
  // minbar beside the mihrab
  const mb = new THREE.Group(); mb.position.set(3.2, 0, -10.4); g.add(mb);
  box(mb, 1.1, 0.5, 1.6, 0xd9c4a3, 0, 0.25, 0);
  box(mb, 0.9, 1.1, 0.5, 0xd9c4a3, 0, 1.0, -0.5);
  box(mb, 0.9, 0.8, 0.5, 0xd9c4a3, 0, 1.9, -0.9);
  cyl(mb, 0.65, 0.8, 0.7, 0x2e8b83, 0, 2.75, -1.1, 12);
  sph(mb, 0.2, P.gold, 0, 3.3, -1.1, 10, { emissive: 0xc99a3a, emissiveIntensity: 0.5 });
  sign(g, 'MIHRAB', 'Arah kiblat', 3.4, 0.8, 0, 6.1, -11.7);
  // chandelier ring under the dome
  const ch = new THREE.Group(); ch.position.set(0, 8.6, -2); ch.userData.noMerge = true; g.add(ch);
  mesh(ch, new THREE.TorusGeometry(3.2, 0.14, 8, 44), M(P.gold, { metalness: 0.85 }), 0, 0, 0).rotation.x = Math.PI / 2;
  cyl(ch, 0.05, 0.05, 4.5, P.gold, 0, 2.2, 0, 6, { metalness: 0.9 });
  const crystals = [];
  const crystalGeo = new THREE.OctahedronGeometry(0.17);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const c = new THREE.Mesh(crystalGeo, G(0xfff2c8, 1.3));
    c.position.set(Math.cos(a) * 3.2, -0.3, Math.sin(a) * 3.2);
    ch.add(c); crystals.push(c);
  }
  const chLight = new THREE.PointLight(0xffdfae, 40, 30, 1.4); chLight.position.set(0, -1, 0); ch.add(chLight);
  g.userData.chandelier = { ch, crystals };
  // dome ceiling (warm, opaque)
  const dome = mesh(g, new THREE.SphereGeometry(13.5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2e8b83, { roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide }), 0, 7.0, 0);
  dome.scale.y = 0.42;
  const domeRing = mesh(g, new THREE.TorusGeometry(12.4, 0.2, 8, 48), M(P.gold, { metalness: 0.8, roughness: 0.25 }), 0, 7.3, 0);
  domeRing.rotation.x = Math.PI / 2;
  // wudu corner (west)
  const wd = new THREE.Group(); wd.position.set(-8.6, 0, 3.2); g.add(wd);
  cyl(wd, 0.95, 1.1, 0.85, P.marble, 0, 0.42, 0, 20);
  cyl(wd, 0.8, 0.8, 0.1, 0x6ea8c8, 0, 0.86, 0, 20, { roughness: 0.1, metalness: 0.5 });
  sph(wd, 0.28, P.gold, 0, 1.35, 0, 12, { emissive: 0xc99a3a, emissiveIntensity: 0.4 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    cyl(wd, 0.06, 0.08, 0.9, P.gold, Math.cos(a) * 0.8, 1.1, Math.sin(a) * 0.8, 8, { metalness: 0.75 });
  }
  sign(wd, 'TEMPAT WUDU', null, 2.6, 0.65, 0, 2.6, 1.4);
  // bookshelf attached to the east wall: back touches the wall, facing -x into the hall
  const bs = new THREE.Group(); bs.position.set(11.45, 0, 3.2); bs.rotation.y = -Math.PI / 2; g.add(bs);
  // wall panel the shelf is mounted on (gold-framed, longer than the shelf)
  box(bs, 5.4, 4.3, 0.14, P.cream, 0, 2.15, -0.42);
  goldTrim(bs, 5.55, 0.16, 0.2, 0, 4.32, -0.42);
  goldTrim(bs, 5.55, 0.16, 0.2, 0, 0.1, -0.42);
  goldTrim(bs, 0.16, 4.35, 0.2, -2.68, 2.2, -0.42);
  goldTrim(bs, 0.16, 4.35, 0.2, 2.68, 2.2, -0.42);
  // shelf body flush against the panel
  box(bs, 4.6, 3.6, 0.6, P.wood, 0, 1.85, -0.05);
  goldTrim(bs, 4.8, 0.18, 0.75, 0, 3.7, -0.05);
  goldTrim(bs, 4.8, 0.14, 0.7, 0, 0.1, -0.05);
  for (let lvl = 0; lvl < 3; lvl++) {
    box(bs, 4.5, 0.09, 0.68, P.woodLight, 0, 0.72 + lvl * 1.06, -0.02);
    // fill the whole shelf with books, every book gets its own colour
    const bookCols = [
      0x2e8b83, 0xc9a24b, 0xf1e6cf, 0x1e6b63, 0xb98a4b, 0x7fb3a8, 0xd9c4a3,
      0x8f7bd6, 0x4a6fa5, 0xa55a5a, 0x6a9a5b, 0xc97b9a, 0x5a7f8f, 0xd98a4b,
      0x9a6ab5, 0x3f8f5f, 0xb54a6a, 0xd4b84a, 0x6a8fc9, 0xa56a3f,
      0x87b8a8, 0xe0a37b, 0x7a9e6a, 0xbf8fb8, 0x4a8fa5, 0xc46a5a,
      0xe8d49a, 0x5f708c, 0x8a6a4a, 0x3a7f7f, 0xc9853f, 0x9dbb9a,
      0xd97b8f, 0x6a5a9a, 0x4a9a6a, 0xb54a3f, 0xe0c46a, 0x6aaa9a,
      0x9a5a7a, 0x3f6a8f, 0xc9a24b, 0x7fb35a, 0x8f4a5a, 0x5a8f4a,
      0xd4a05a, 0x6a7fbf, 0xa54a8a, 0x4a7f8f, 0xbf7a3f, 0x8a9a5a,
      0xe09ab0, 0x5a6a9a, 0x9a7a3f, 0x3f9a7a, 0xc95a5a, 0x6a9a3f,
      0xf0e0b8, 0x7a5aa5, 0x4a8aa5, 0xb58a5a, 0x5a9a8a, 0xd49a6a
    ];
    const baseY = 0.765 + lvl * 1.06;
    let bx = -2.22;
    let n = 0;
    while (bx < 2.2) {
      const seed = lvl * 91 + n * 17 + 5;
      // leave the center of the middle shelf for the big green Qur'an
      if (lvl === 1 && bx + 0.2 > -0.26 && bx < 0.26) {
        box(bs, 0.42, 0.78, 0.5, 0x1e6b63, 0, baseY + 0.39, 0.08);
        goldTrim(bs, 0.44, 0.1, 0.52, 0, baseY + 0.52, 0.08);
        goldTrim(bs, 0.44, 0.06, 0.52, 0, baseY + 0.22, 0.08);
        bx = 0.27; n++; continue;
      }
      let w = 0.16 + ((seed * 7) % 10) / 10 * 0.13;
      if (bx + w > 2.24) w = 2.24 - bx;
      const h = 0.56 + ((seed * 11) % 10) / 10 * 0.24;
      const fz = -0.05 + ((seed * 3) % 10) / 10 * 0.07;
      box(bs, w, h, 0.42, bookCols[(lvl * 31 + n) % bookCols.length], bx + w / 2, baseY + h / 2, fz);
      if (seed % 3 === 0) goldTrim(bs, w + 0.02, 0.05, 0.44, bx + w / 2, baseY + h * 0.74, fz);
      bx += w + 0.015; n++;
    }
  }
  sign(bs, 'RAK AL-QUR\u2019AN', null, 3.2, 0.65, 0, 4.02, 0.3);
  // small reading table (rehal) in front of the shelf
  const rt = new THREE.Group(); rt.position.set(10.3, 0, 3.2); rt.rotation.y = -Math.PI / 2; g.add(rt);
  box(rt, 1.5, 0.09, 0.9, P.woodLight, 0, 0.62, 0);
  [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]].forEach(([lx, lz]) => box(rt, 0.08, 0.62, 0.08, P.wood, lx, 0.31, lz));
  const quranTop = box(rt, 0.62, 0.12, 0.45, 0x1e6b63, -0.25, 0.73, 0);
  quranTop.rotation.y = 0.25;
  goldTrim(rt, 0.64, 0.05, 0.47, -0.25, 0.76, 0).rotation.y = 0.25;
  box(rt, 0.5, 0.1, 0.38, 0xc9a24b, 0.35, 0.72, 0.05).rotation.y = -0.3;
  // low benches facing the mihrab
  [-6.4, 6.4].forEach((bx) => {
    box(g, 4.4, 0.5, 0.8, 0xd9c4a3, bx, 0.25, -5.8, { roughness: 0.9 });
    box(g, 4.4, 0.55, 0.18, bx < 0 ? P.gold : 0x8f7bd6, bx, 0.7, -6.15);
  });
  // plants
  [[-10.4, 9.8], [10.4, 9.8], [-10.4, -10.4], [10.4, -10.4]].forEach(([x, z]) => {
    const pl = new THREE.Group(); pl.position.set(x, 0, z); g.add(pl);
    cyl(pl, 0.45, 0.55, 0.7, 0xd9c4a3, 0, 0.35, 0, 12);
    sph(pl, 0.75, 0x8fb9a8, 0, 1.25, 0, 12, { roughness: 0.9 });
  });
  const l1 = new THREE.PointLight(0xffe6b8, 30, 28); l1.position.set(0, 5.5, 2); g.add(l1);
  const l2 = new THREE.PointLight(0x7fe0d0, 14, 20); l2.position.set(0, 3, -8); g.add(l2);
  g.userData.mosqueLight = l1;
  return g;
}

function distWall(g, matColor) {
  box(g, 0.6, 7.5, 24.8, matColor, -12.2, 3.75, 0);
  box(g, 0.6, 7.5, 24.8, matColor, 12.2, 3.75, 0);
  box(g, 24.4, 7.5, 0.6, matColor, 0, 3.75, -12.2);
  box(g, 9.6, 7.5, 0.6, matColor, -7.3, 3.75, 12.2);
  box(g, 9.6, 7.5, 0.6, matColor, 7.3, 3.75, 12.2);
  box(g, 5.0, 2.6, matColor, 0, 6.2, 12.2);
}



/* ================= STASIUN KERETA (interior) ================= */
/* Ruang stasiun: lantai marmer, dinding krem, langit-langit tinggi,
   peron di sisi utara, rel + kereta di jauh utara, loket tiket di
   barat, deret bangku tunggu, papan keberangkatan, dan pintu keluar
   di selatan. Perjalanan kereta ke Kota Aurora sudah aktif. */
function buildStation() {
  const g = new THREE.Group();
  const railMetal = M(P.gold, { metalness: 0.85, roughness: 0.3 });

  /* lantai marmer + karpet jalur tengah */
  rawBox(g, 27.4, 0.3, 27, cityMarbleMat, 0, -0.15, 0);
  const carpet = plane(g, 4, 20, M(0x5c4d8f, { roughness: 0.95 }), 0, 0.02, 2);
  carpet.rotation.x = -Math.PI / 2; carpet.castShadow = false;
  goldTrim(g, 0.18, 0.04, 20, -2.05, 0.03, 2);
  goldTrim(g, 0.18, 0.04, 20, 2.05, 0.03, 2);

  /* dinding krem */
  rawBox(g, 27.2, 8, 0.8, cityWallMat, 0, 4, -13);
  rawBox(g, 0.8, 8, 27, cityWallMat, -13.2, 4, 0);
  rawBox(g, 0.8, 8, 27, cityWallMat, 13.2, 4, 0);
  rawBox(g, 11.4, 8, 0.8, cityWallMat, -7.9, 4, 13);
  rawBox(g, 11.4, 8, 0.8, cityWallMat, 7.9, 4, 13);
  /* pintu keluar: kusen + panel kaca hangat */
  plane(g, 4.4, 5.2, G(0xffe4a8, 0.8), 0, 2.6, 12.68).rotation.y = Math.PI;
  goldTrim(g, 0.18, 5.4, 0.2, -2.2, 2.7, 12.55);
  goldTrim(g, 0.18, 5.4, 0.2, 2.2, 2.7, 12.55);
  goldTrim(g, 4.6, 0.2, 0.2, 0, 5.35, 12.55);

  /* langit-langit + lis emas */
  rawBox(g, 27.4, 0.4, 27, cityWallMat2, 0, 8.2, 0);
  goldTrim(g, 26, 0.18, 0.3, 0, 7.85, -12.45);
  goldTrim(g, 0.3, 0.18, 26, -12.45, 7.85, 0);
  goldTrim(g, 0.3, 0.18, 26, 12.45, 7.85, 0);

  /* jendela lengkung besar di dinding utara dan timur */
  for (let i = -1; i <= 1; i++) {
    plane(g, 4.6, 4.4, G(0x9fc4e8, 0.55), i * 7.5, 4.6, -12.55);
    goldTrim(g, 5, 0.16, 0.16, i * 7.5, 6.85, -12.5);
    goldTrim(g, 5, 0.16, 0.16, i * 7.5, 2.35, -12.5);
    plane(g, 4.6, 4.4, G(0x9fc4e8, 0.55), 12.75, 4.6, i * 7.5).rotation.y = -Math.PI / 2;
  }

  /* peron utara di depan rel (garis aman emas) */
  rawBox(g, 25, 0.22, 5, cityMarbleMat, 0, 0.11, -5);
  goldTrim(g, 25, 0.05, 0.3, 0, 0.24, -7.35);

  /* rel + bantalan kayu di ujung utara */
  [-1, 1].forEach((s) => {
    const rail = rawBox(g, 26, 0.12, 0.16, railMetal, 0, 0.28, -9.5 + s * 0.75);
    rail.castShadow = false;
  });
  for (let i = 0; i < 13; i++) rawBox(g, 0.5, 0.12, 2.2, cityWoodDarkMat, -12 + i * 2, 0.16, -9.5);

  /* kereta ungu-emas di rel (sama seperti versi luar) */
  const train = new THREE.Group(); train.position.set(0, 0, -9.5); train.userData.noMerge = true; g.add(train);
  g.userData.train = train;
  rawBox(train, 21, 2.5, 2.8, M(0x4a3a7d, { roughness: 0.4, metalness: 0.3, envMapIntensity: 1.1 }), 0, 2.05, 0);
  rawBox(train, 21.4, 0.32, 3.1, M(P.gold, { metalness: 0.8, roughness: 0.24 }), 0, 3.45, 0);
  rawBox(train, 21.4, 0.3, 3.1, M(P.gold, { metalness: 0.8, roughness: 0.24 }), 0, 0.85, 0);
  for (let i = 0; i < 8; i++) {
    mesh(train, new THREE.PlaneGeometry(1.5, 1.15), G(0xbfe3ff, 0.95), -8.5 + i * 2.4, 2.5, 1.42);
  }
  [-9, -3, 3, 9].forEach((wx) => {
    rawCyl(train, 0.42, 0.42, 0.5, M(0x232a48, { roughness: 0.5, metalness: 0.4 }), wx, 0.42, 1.1, 12).rotation.x = Math.PI / 2;
    rawCyl(train, 0.42, 0.42, 0.5, M(0x232a48, { roughness: 0.5, metalness: 0.4 }), wx, 0.42, -1.1, 12).rotation.x = Math.PI / 2;
  });
  sph(train, 0.32, 0xffe9b8, -10.65, 2.2, 0.85, 14, { emissive: 0xffd98a, emissiveIntensity: 2 });
  sph(train, 0.32, 0xffe9b8, -10.65, 2.2, -0.85, 14, { emissive: 0xffd98a, emissiveIntensity: 2 });
  halo(train, 0xffd98a, 3.2, -10.8, 2.2, 0, 0.55);
  sign(train, 'ASTRAVIA EXPRESS', '', 6.5, 1.3, 3, 1.75, 1.46);
  const trainLight = new THREE.PointLight(0xffd98a, 16, 14, 1.8);
  trainLight.position.set(-11, 2.4, 0); train.add(trainLight);

  /* papan keberangkatan: layar lebar biru tua + teks kota tujuan */
  rawBox(g, 8.6, 3.4, 0.35, new THREE.MeshStandardMaterial({ color: 0x1f2a52, roughness: 0.35, metalness: 0.3, envMapIntensity: 1.1 }), 0, 4.4, -7.9);
  const boardTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 400;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 1024, 400);
    grd.addColorStop(0, '#182142'); grd.addColorStop(1, '#2c2154');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 1024, 400);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(Math.random() * 1024, Math.random() * 400, 2, 2); }
    ctx.fillStyle = '#e8c46a'; ctx.textAlign = 'center';
    ctx.font = '600 56px Georgia, serif'; ctx.fillText('KEBERANGKATAN', 512, 84);
    ctx.font = '38px system-ui, sans-serif'; ctx.fillStyle = '#f7f1e4';
    ctx.fillText('Kota Astravia  ·  Peron 1', 512, 170);
    ctx.fillStyle = '#cbb98a'; ctx.font = '30px system-ui, sans-serif';
    ctx.fillText('Kota Aurora · Peron 1 — Tiket 30 koin', 512, 240);
    ctx.fillStyle = 'rgba(247,241,228,.75)'; ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('Kereta berangkat dari peron di depanmu', 512, 300);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  mesh(g, new THREE.PlaneGeometry(8.2, 3.1), new THREE.MeshBasicMaterial({ map: boardTex }), 0, 4.4, -7.7);
  [-4.1, 4.1].forEach((px) => cyl(g, 0.09, 0.11, 3, P.gold, px, 1.5, -7.9, 8, { metalness: 0.7 }));

  /* loket tiket di sisi barat */
  rawBox(g, 4, 1.35, 2.4, cityWoodLightMat, -10.6, 0.68, 4.2);
  rawBox(g, 4.4, 0.12, 2.8, cityMarbleMat, -10.6, 1.42, 4.2);
  goldTrim(g, 4.2, 0.1, 2.6, -10.6, 1.05, 4.2);
  sign(g, 'LOKET TIKET', '', 3.2, 0.8, -10.6, 3.1, 5.6);
  rawBox(g, 3.6, 1.8, 0.15, cityGlassMat, -10.6, 2.4, 5.35);

  /* deret bangku tunggu menghadap peron */
  [[-3.4, 1.9], [3.4, 1.9]].forEach(([bx, bz]) => {
    rawBox(g, 3.6, 0.16, 1.2, cityWoodLightMat, bx, 0.58, bz);
    rawBox(g, 3.6, 0.85, 0.14, cityWoodLightMat, bx, 1.05, bz + 0.58);
    box(g, 0.14, 0.55, 1.05, P.gold, bx - 1.6, 0.28, bz, { metalness: 0.4 });
    box(g, 0.14, 0.55, 1.05, P.gold, bx + 1.6, 0.28, bz, { metalness: 0.4 });
  });

  /* koper besar berwarna di samping bangku */
  [[-7.5, 3.8, 0xd9a7c7], [6.1, 3.8, 0x9db4d8]].forEach(([kx, kz, kc]) => {
    rawBox(g, 1, 1.3, 0.8, M(kc, { roughness: 0.6 }), kx, 0.65, kz);
    goldTrim(g, 1.04, 0.1, 0.84, kx, 1.0, kz);
    box(g, 0.4, 0.08, 0.1, P.gold, kx, 1.36, kz);
  });

  /* tiang peron + lampu hangat di bawah langit-langit */
  [-11, 11].forEach((px) => {
    [-4, 0, 4, 8].forEach((pz) => {
      rawCyl(g, 0.22, 0.28, 7.6, cityMarbleMat, px, 3.8, pz, 12);
    });
  });
  [-8, 0, 8].forEach((lx) => {
    const pl = new THREE.PointLight(0xffe6c0, 30, 18, 1.8);
    pl.position.set(lx, 6.4, 2); g.add(pl);
  });
  const peronLight = new THREE.PointLight(0xffe6c0, 22, 16, 1.8);
  peronLight.position.set(0, 5.5, -6); g.add(peronLight);

  /* papan nama di atas pintu keluar (sisi dalam) */
  sign(g, 'STASIUN KERETA', 'Astravia — Antar Kota', 8, 1.8, 0, 6.2, 12.45, Math.PI);

  /* tanaman hias sudut */
  [[-11.8, 10.8], [11.8, 10.8], [-11.8, -11.8]].forEach(([px, pz], i) => {
    rawCyl(g, 0.55, 0.42, 0.9, cityMarbleMat, px, 0.45, pz, 14);
    mesh(g, smoothSeg(new THREE.SphereGeometry(0.85, 22, 16)), leafMats[i % 3], px, 1.6, pz);
  });

  return g;
}

/* ================= KOTA AURORA (kota tujuan kereta) ================= */
/* Kota kecil di ujung rel: stasiun mungil di utara, plaza bundar dengan
   air mancur bertiang cahaya, dua sayap gedung galeri & kafe di barat/timur,
   taman dan lampu. Tirai cahaya aurora hijau-ungu bergelombang di langit.
   Kota lain menyusul setelah peta rel diperluas. */
/* ================= AKADEMI AURORA (interior yang bisa dimasuki) ================= */
/* Ruang belajar cahaya kutub & udara: aula besar 54x32 di lantai 3 Aurora.
   Pintu selatan terbuka ke Plaza Akademi. Di dalamnya: kubah aurora mini,
   model balon cuaca, meja-meja belajar, rak buku, dan meja guru. */
function buildAcademy(nebulaTex) {
  const g = new THREE.Group();

  /* lantai marmer biru es + karpet tengah hijau aurora */
  rawBox(g, 55, 0.3, 32.5, cityMarbleMat, 0, -0.15, 0);
  const carpet = plane(g, 5, 26, M(0x2f6b57, { roughness: 0.95 }), 0, 0.02, 0);
  carpet.rotation.x = -Math.PI / 2; carpet.castShadow = false;
  goldTrim(g, 0.18, 0.04, 26, -2.55, 0.03, 0);
  goldTrim(g, 0.18, 0.04, 26, 2.55, 0.03, 0);

  /* dinding krem es — pintu selatan terbuka di tengah */
  rawBox(g, 55, 11, 0.8, cityWallMat, 0, 5.5, -16.5);
  rawBox(g, 0.8, 11, 32, cityWallMat, -27.1, 5.5, 0);
  rawBox(g, 0.8, 11, 32, cityWallMat, 27.1, 5.5, 0);
  rawBox(g, 24.9, 11, 0.8, cityWallMat, -14.65, 5.5, 15.5);
  rawBox(g, 24.9, 11, 0.8, cityWallMat, 14.65, 5.5, 15.5);
  /* pintu kaca hangat + kusen emas */
  plane(g, 4.4, 6.4, G(0xffe4a8, 0.75), 0, 3.2, 15.15).rotation.y = Math.PI;
  goldTrim(g, 0.18, 6.6, 0.2, -2.2, 3.3, 15.05);
  goldTrim(g, 0.18, 6.6, 0.2, 2.2, 3.3, 15.05);
  goldTrim(g, 4.6, 0.2, 0.2, 0, 6.6, 15.05);
  sign(g, 'AKADEMIA AURORA', 'Ruang belajar cahaya kutub & udara', 8, 1.8, 0, 8.2, 15.0, Math.PI);

  /* langit-langit tinggi + lis emas */
  rawBox(g, 55, 0.4, 32.5, cityWallMat2, 0, 11.2, 0);
  goldTrim(g, 52, 0.18, 0.3, 0, 10.85, -15.95);
  goldTrim(g, 0.3, 0.18, 31, -26.5, 10.85, 0);
  goldTrim(g, 0.3, 0.18, 31, 26.5, 10.85, 0);

  /* jendela lengkung besar di dinding utara & barat/timur */
  for (let i = -2; i <= 2; i++) {
    plane(g, 5, 5, G(0x9fc4e8, 0.5), i * 10, 5.8, -16.05);
    goldTrim(g, 5.4, 0.16, 0.16, i * 10, 8.4, -16.0);
    goldTrim(g, 5.4, 0.16, 0.16, i * 10, 3.2, -16.0);
  }
  [-8, 0, 8].forEach((pz) => {
    plane(g, 5, 5, G(0x9fc4e8, 0.5), -26.65, 5.8, pz).rotation.y = Math.PI / 2;
    plane(g, 5, 5, G(0x9fc4e8, 0.5), 26.65, 5.8, pz).rotation.y = -Math.PI / 2;
  });

  /* KUBAH AURORA mini di tengah aula: alas bundar + tiang cahaya + bola kaca */
  rawCyl(g, 1.3, 1.5, 0.5, cityMarbleMat, 0, 0.25, -5, 24);
  cyl(g, 0.16, 0.22, 2.2, P.gold, 0, 1.6, -5, 10, { metalness: 0.8 });
  const orb = sph(g, 1.05, 0xd9ffe8, 0, 4.4, -5, 24, { emissive: 0x4fc98a, emissiveIntensity: 1.1, transparent: true, opacity: 0.85 });
  orb.castShadow = false;
  halo(g, 0x9ff0c8, 5.5, 0, 4.4, -5, 0.4);
  const orbLight = new THREE.PointLight(0x9ff0c8, 26, 22, 1.8); orbLight.position.set(0, 4.4, -5); g.add(orbLight);
  sign(g, 'KUBAH AURORA', 'Cahaya kutub dalam kaca', 4, 1, 0, 2.2, -3.4);

  /* meja guru + podium di utara, menghadap pintu */
  rawBox(g, 4.8, 1.3, 1.2, cityWoodLightMat, 0, 0.65, -10);
  rawBox(g, 5.2, 0.14, 1.6, cityMarbleMat, 0, 1.37, -10);
  rawBox(g, 2.2, 1.1, 1.0, cityWoodDarkMat, 0, 0.55, -12.1);
  sign(g, 'MEJA GURU', 'Tempat Berbagi Ilmu', 3.4, 0.9, 0, 2.6, -10.9);

  /* meja-meja belajar siswa (3 kolom x 2 baris) */
  [[-4.5, 0], [0, 0], [4.5, 0], [-4.5, 6], [0, 6], [4.5, 6]].forEach(([mx, mz]) => {
    rawBox(g, 1.8, 0.1, 3.2, cityWoodLightMat, mx, 0.78, mz);
    box(g, 0.12, 0.72, 0.12, P.gold, mx - 0.75, 0.36, mz - 1.4, { metalness: 0.4 });
    box(g, 0.12, 0.72, 0.12, P.gold, mx + 0.75, 0.36, mz - 1.4, { metalness: 0.4 });
    box(g, 0.12, 0.72, 0.12, P.gold, mx - 0.75, 0.36, mz + 1.4, { metalness: 0.4 });
    box(g, 0.12, 0.72, 0.12, P.gold, mx + 0.75, 0.36, mz + 1.4, { metalness: 0.4 });
    rawBox(g, 0.7, 0.08, 1.0, M(0xf7f1e4, { roughness: 0.8 }), mx, 0.87, mz);
    rawBox(g, 0.55, 0.16, 0.8, M(0x7fe0a8, { roughness: 0.6 }), mx, 0.95, mz);
  });

  /* rak buku tinggi di dinding barat, timur, utara */
  const shelfMat = cityWoodDarkMat;
  [-22.8, 22.8].forEach((rx) => {
    for (let i = 0; i < 6; i++) rawBox(g, 2, 4.6, 4, shelfMat, rx, 2.3, -12.5 + i * 4.4);
    goldTrim(g, 2.2, 0.18, 24.6, rx, 4.75, 0);
  });
  for (let i = 0; i < 10; i++) rawBox(g, 4.6, 4.6, 2, shelfMat, -21.6 + i * 4.8, 2.3, -14.9);
  rawBox(g, 48, 0.16, 2.2, cityMarbleMat, 0, 4.75, -14.9);

  /* sudut cuaca barat: model balon cuaca + termometer */
  const bal = new THREE.Group(); bal.position.set(-11, 0, 6.5); g.add(bal);
  sph(bal, 1.15, 0xffb36b, 0, 5.4, 0, 20, { roughness: 0.55 });
  sph(bal, 0.34, 0xfff3d6, 0, 4.6, 0, 12, { emissive: 0xffc98a, emissiveIntensity: 1.2 });
  cyl(bal, 0.05, 0.05, 1.2, P.gold, 0, 3.7, 0, 6, { metalness: 0.6 });
  box(bal, 0.55, 0.5, 0.55, cityWoodDarkMat, 0, 2.9, 0);
  rawCyl(bal, 0.35, 0.45, 2.6, M(0x232a48, { roughness: 0.5 }), 0, 1.3, 0, 12);
  sign(bal, 'BALON CUACA', 'Baca suhu & angin', 2.6, 0.8, 0, 2.0, 0.45);
  /* termometer raksasa di dinding barat */
  const th = new THREE.Group(); th.position.set(-25.8, 0, -4); g.add(th);
  rawBox(th, 0.5, 6, 0.3, M(0xf4fafd, { roughness: 0.4 }), 0, 3.4, 0);
  rawBox(th, 0.2, 3.6, 0.34, M(0xe07a5f, { roughness: 0.5 }), 0, 2.6, 0.02);
  sph(th, 0.22, 0xe07a5f, 0, 0.7, 0.02, 12, { emissive: 0xc85a3a, emissiveIntensity: 0.6 });

  /* sudut baca timur: dua kursi baca + lampu */
  [[14, 8], [17, 8]].forEach(([cx, cz]) => {
    rawBox(g, 1.4, 0.5, 1.3, cityFabricMat, cx, 0.35, cz);
    rawBox(g, 1.4, 1.1, 0.3, cityFabricMat, cx, 0.9, cz + 0.55);
  });
  const rl = new THREE.PointLight(0xffe6c0, 22, 18, 1.8); rl.position.set(15.5, 4.5, 8); g.add(rl);

  /* lampu hangat di bawah langit-langit */
  [-12, 0, 12].forEach((lx) => {
    const pl = new THREE.PointLight(0xffe6c0, 30, 22, 1.8);
    pl.position.set(lx, 8.5, 4); g.add(pl);
  });
  const tl = new THREE.PointLight(0xffe6c0, 22, 18, 1.8); tl.position.set(0, 6, -10); g.add(tl);

  /* tanaman hias sudut */
  [[-24.5, 13.5], [24.5, 13.5], [-24.5, -14.5], [24.5, -14.5]].forEach(([px, pz], i) => {
    rawCyl(g, 0.55, 0.42, 0.9, cityMarbleMat, px, 0.45, pz, 14);
    mesh(g, smoothSeg(new THREE.SphereGeometry(0.85, 22, 16)), leafMats[i % 3], px, 1.6, pz);
  });

  return g;
}

function buildAurora() {
  const g = new THREE.Group();
  const railMetal = M(P.gold, { metalness: 0.85, roughness: 0.3 });

  /* tanah salju + plaza es biru muda — tanda kota kutub, beda dari Astravia */
  const groundTex = stoneTexture('#cfe4ef', 'rgba(255,255,255,0.55)', 512, 10); groundTex.repeat.set(12, 12);
  const ground = plane(g, 160, 140, new THREE.MeshStandardMaterial({ map: groundTex, color: 0xeaf4fa, roughness: 0.92 }), 0, -0.03, 0);
  ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const plazaTex = stoneTexture('#9fc3d8', 'rgba(230,248,255,0.35)', 512, 8); plazaTex.repeat.set(10, 10);
  const plaza = plane(g, 56, 40, new THREE.MeshStandardMaterial({ map: plazaTex, color: 0xd6ecf7, roughness: 0.32, metalness: 0.12 }), 0, 0, 0);
  plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
  const walkA = plane(g, 3.4, 22, cityMarbleMat, 0, 0.02, -1); walkA.rotation.x = -Math.PI / 2;
  const walkB = plane(g, 34, 3.4, cityMarbleMat, 0, 0.02, 9.4); walkB.rotation.x = -Math.PI / 2;
  goldTrim(g, 0.16, 0.04, 22, -1.75, 0.04, -1);
  goldTrim(g, 0.16, 0.04, 22, 1.75, 0.04, -1);

  /* stasiun mungil di utara */
  const st = new THREE.Group(); st.position.set(0, 0, -15.5); g.add(st);
  rawBox(st, 22, 6, 5.4, cityWallMat, 0, 3, 0);
  rawBox(st, 23.2, 0.55, 6.4, cityMarbleMat, 0, 6.25, 0);
  rawBox(st, 6, 2.6, 3, cityMarbleMat, 0, 7.8, 0);
  mesh(st, smoothSeg(new THREE.SphereGeometry(2.2, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2)), M(0x8f7bd6, { roughness: 0.4, metalness: 0.35 }), 0, 6.5, 0);
  cyl(st, 0.06, 0.2, 2, P.gold, 0, 9.9, 0, 8, { metalness: 0.85 });
  sph(st, 0.28, P.gold, 0, 11, 0, 12, { metalness: 0.85, emissive: 0x8a6a2f, emissiveIntensity: 0.4 });
  sign(st, 'STASIUN AURORA', 'Kereta ke Kota Astravia', 9, 2, 0, 4.9, 2.75);
  plane(st, 4.4, 3.2, G(0xffe4a8, 0.95), 0, 1.9, 2.72);
  [-1.2, 0, 1.2].forEach((px) => goldTrim(st, 0.14, 3.2, 0.14, px, 1.9, 2.78));
  goldTrim(st, 4.7, 0.16, 0.16, 0, 3.6, 2.78);
  [-7, -4.2, 4.2, 7].forEach((wx) => {
    plane(st, 2, 2.4, G(0xffe2a8, 0.8), wx, 3.2, 2.72);
    goldTrim(st, 2.3, 0.14, 0.14, wx, 4.5, 2.78);
  });
  /* kanopi peron + tiang */
  [-6, 6].forEach((px) => rawCyl(st, 0.28, 0.34, 4.2, cityMarbleMat, px, 2.1, 4.5, 12));
  const can = rawBox(st, 16, 0.22, 5, cityMarbleMat, 0, 4.3, 2.4); can.rotation.x = 0.08;
  mesh(st, new THREE.BoxGeometry(16, 0.1, 0.18), G(0x9ff0c8, 1), 0, 4.05, 4.7);
  /* rel + bantalan */
  [-1, 1].forEach((s) => { const r = rawBox(st, 24, 0.12, 0.16, railMetal, 0, 0.3, 5.5 + s * 0.75); r.castShadow = false; });
  for (let i = 0; i < 12; i++) rawBox(st, 0.5, 0.14, 2.2, cityWoodDarkMat, -11 + i * 2, 0.18, 5.5);
  /* kereta hijau-ungu berhenti di rel Aurora (di-parkir sebagai penanda) */
  const train = new THREE.Group(); train.position.set(-2, 0, -10); train.userData.noMerge = true; g.add(train);
  const auroraTrainBody = new THREE.Group(); auroraTrainBody.position.set(0, 0, 0); train.add(auroraTrainBody);
  rawBox(auroraTrainBody, 20, 2.5, 2.8, M(0x2f6b57, { roughness: 0.4, metalness: 0.3, envMapIntensity: 1.1 }), 0, 2.05, 0);
  rawBox(auroraTrainBody, 20.4, 0.3, 3.1, M(P.gold, { metalness: 0.8, roughness: 0.24 }), 0, 3.45, 0);
  rawBox(auroraTrainBody, 20.4, 0.28, 3.1, M(P.gold, { metalness: 0.8, roughness: 0.24 }), 0, 0.85, 0);
  for (let i = 0; i < 8; i++) mesh(auroraTrainBody, new THREE.PlaneGeometry(1.5, 1.15), G(0xc8ffd9, 0.95), -8.5 + i * 2.4, 2.5, 1.42);
  sph(auroraTrainBody, 0.32, 0xd9ffe8, -10.2, 2.2, 0.85, 14, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
  sph(auroraTrainBody, 0.32, 0xd9ffe8, -10.2, 2.2, -0.85, 14, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
  halo(auroraTrainBody, 0x7fe0a8, 3.2, -10.4, 2.2, 0, 0.5);
  sign(auroraTrainBody, 'AURORA EXPRESS', '', 6.5, 1.3, 3, 1.75, 1.46);
  const trLight = new THREE.PointLight(0x9ff0c8, 16, 14, 1.8); trLight.position.set(-10.5, 2.4, 0); auroraTrainBody.add(trLight);
  g.userData.train = train;

  /* plaza: air mancur tiang cahaya */
  const f = new THREE.Group(); f.position.set(0, 0, 5); g.add(f);
  rawCyl(f, 3.2, 3.4, 0.55, cityMarbleMat, 0, 0.28, 0, 32);
  const fw = cyl(f, 2.9, 2.9, 0.14, 0x6ea8c8, 0, 0.52, 0, 40); fw.material = waterMatSoft; fw.castShadow = false;
  rawCyl(f, 0.35, 0.65, 1.8, cityMarbleMat, 0, 1.4, 0, 16);
  rawCyl(f, 1.7, 1.7, 0.14, cityMarbleMat, 0, 2.3, 0, 24);
  const fw2 = cyl(f, 1.45, 1.45, 0.12, 0x7fb9d8, 0, 2.36, 0, 32); fw2.material = waterMat; fw2.castShadow = false;
  const beam = cyl(f, 0.22, 0.05, 5.5, 0x9ff0c8, 0, 4.6, 0, 10, { emissive: 0x7fe0a8, emissiveIntensity: 1.6, transparent: true, opacity: 0.75 });
  beam.castShadow = false;
  sph(f, 0.42, 0xc8ffe0, 0, 7.6, 0, 14, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
  halo(f, 0x9ff0c8, 4.4, 0, 5.2, 0, 0.4);
  const fl = new THREE.PointLight(0x9ff0c8, 18, 20, 1.8); fl.position.set(0, 3.4, 0); f.add(fl);
  [[5.2, 0.55], [7, 0.4]].forEach(([r, op]) => {
    const ring = mesh(f, new THREE.RingGeometry(r, r + 0.12, 64), M(P.gold, { metalness: 0.6, transparent: true, opacity: op, side: THREE.DoubleSide }), 0, 0.03, 0);
    ring.rotation.x = -Math.PI / 2;
  });

  /* dua sayap kota: galeri (barat) dan kafe kecil (timur) */
  const west = new THREE.Group(); west.position.set(-14, 0, 4); g.add(west);
  rawBox(west, 10, 7.5, 8.4, cityWallMat, 0, 3.75, 0);
  rawBox(west, 10.8, 0.5, 9.2, cityMarbleMat, 0, 7.75, 0);
  rawBox(west, 4.5, 1.2, 5, M(0x8f7bd6, { roughness: 0.45, metalness: 0.3 }), 0, 8.6, 0);
  plane(west, 7.5, 3, G(0xffe2a8, 0.7), 0, 3.6, 4.22);
  for (let i = -2; i <= 2; i++) goldTrim(west, 0.14, 3, 0.2, i * 1.9, 3.6, 4.28);
  goldTrim(west, 7.8, 0.16, 0.2, 0, 5.25, 4.28);
  sign(west, 'GALLERY AURORA', 'Cahaya langit & udara kutub', 7.5, 1.7, 0, 6.4, 4.28);
  const wl = new THREE.PointLight(0xffe6b8, 20, 16, 1.8); wl.position.set(0, 3.5, 6); west.add(wl);

  const east = new THREE.Group(); east.position.set(14, 0, 4); g.add(east);
  rawBox(east, 10, 6.5, 8.4, cityWallMat2, 0, 3.25, 0);
  rawBox(east, 10.8, 0.5, 9.2, cityWoodLightMat, 0, 6.75, 0);
  plane(east, 6.5, 2.6, G(0xffcf8f, 0.75), 0, 2.4, 4.22);
  for (let i = -3; i <= 3; i++) box(east, 0.15, 2.7, 0.28, P.wood, i * 1.5, 2.4, 4.24);
  for (let i = 0; i < 5; i++) {
    const a = rawBox(east, 2.2, 0.14, 2.6, i % 2 ? cityFabricCreamMat : cityFabricMat, -4.4 + i * 2.2, 4.2, 5);
    a.rotation.x = -0.22;
  }
  sign(east, 'KAFE AURORA', 'Hangat di malam polar', 6.5, 1.5, 0, 5.2, 4.26);
  const el2 = new THREE.PointLight(0xffd9a0, 20, 15, 1.8); el2.position.set(0, 3.2, 6); east.add(el2);
  /* meja kafe di depan */
  [-2.6, 0, 2.6].forEach((mx) => {
    rawCyl(east, 0.55, 0.55, 0.08, cityMarbleMat, mx, 0.95, 5.4, 12);
    rawCyl(east, 0.08, 0.1, 0.95, cityWoodDarkMat, mx, 0.48, 5.4, 8);
  });

  /* KUBAH POLARIS — pusat belajar cahaya kutub & atmosfer (pembeda dari Astravia) */
  const domeG = new THREE.Group(); domeG.position.set(0, 0, -4); g.add(domeG);
  rawCyl(domeG, 1.0, 1.15, 0.5, cityMarbleMat, 0, 0.25, 0, 20);
  const domeGlass = mesh(domeG, smoothSeg(new THREE.SphereGeometry(0.95, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)), M(0x9ff0c8, { transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.1, emissive: 0x2f9d6e, emissiveIntensity: 0.35, side: THREE.DoubleSide }), 0, 0.45, 0);
  domeGlass.castShadow = false;
  sph(domeG, 0.22, 0xe8fff2, 0, 1.55, 0, 12, { emissive: 0x7fe0a8, emissiveIntensity: 1.8 });
  halo(domeG, 0x9ff0c8, 2.2, 0, 0.9, 0, 0.4);
  const dl = new THREE.PointLight(0x9ff0c8, 12, 12, 1.8); dl.position.set(0, 1.6, 0); domeG.add(dl);
  sign(domeG, 'KUBAH POLARIS', 'Belajar cahaya kutub', 3.2, 0.85, 0, 0.95, 1.12);

  /* Balon cuaca mini di sisi timur plaza — tugas membaca udara */
  const balloonG = new THREE.Group(); balloonG.position.set(20, 0, -6); g.add(balloonG);
  sph(balloonG, 1.1, 0xffb36b, 0, 5.2, 0, 20, { roughness: 0.55 });
  sph(balloonG, 0.34, 0xfff3d6, 0, 4.45, 0, 12, { emissive: 0xffc98a, emissiveIntensity: 1.2 });
  cyl(balloonG, 0.05, 0.05, 1.1, P.gold, 0, 3.6, 0, 6, { metalness: 0.6 });
  box(balloonG, 0.55, 0.5, 0.55, cityWoodDarkMat, 0, 2.8, 0);
  sign(balloonG, 'BALON CUACA', 'Baca udara & angin', 2.2, 0.7, 0, 1.9, 0.32);

  /* Gunung es mungil + gundukan salju (hiasan tepi, di atas jangkauan selain tiangnya) */
  [[-23, -13, 1.15], [23, -13, 1.0]].forEach(([ix, iz, sc]) => {
    const ice = mesh(g, smoothSeg(new THREE.ConeGeometry(2.4 * sc, 4.6 * sc, 7)), M(0xbfe0f2, { roughness: 0.25, metalness: 0.08, transparent: true, opacity: 0.92 }), ix, 2.2 * sc, iz);
    ice.rotation.y = ix * 0.3;
  });
  [[-20, 15], [20, 15], [-8, 17], [8, 17]].forEach(([sx, sz]) => {
    const mound = mesh(g, smoothSeg(new THREE.SphereGeometry(2.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M(0xf4fafd, { roughness: 0.95 }), sx, 0, sz);
    mound.scale.y = 0.35; mound.castShadow = false;
  });

  /* papan info di selatan plaza */
  const info = new THREE.Group(); info.position.set(0, 0, 14); g.add(info);
  [-3, 3].forEach((px) => rawCyl(info, 0.12, 0.15, 3.4, cityMarbleMat, px, 1.7, 0, 10));
  rawBox(info, 7.4, 2.2, 0.25, new THREE.MeshStandardMaterial({ color: 0x1f2a52, roughness: 0.35, metalness: 0.3 }), 0, 2.6, 0);
  sign(info, 'KOTA AURORA', 'Stasiun Aurora di utara · Galeri di barat', 6.8, 1.8, 0, 2.6, 0.16);

  /* bangku plaza */
  [[-4, 9.4], [4, 9.4]].forEach(([bx, bz]) => {
    rawBox(g, 3.2, 0.15, 1, cityWoodLightMat, bx, 0.55, bz);
    rawBox(g, 3.2, 0.65, 0.13, cityWoodLightMat, bx, 0.92, bz + 0.5);
    box(g, 0.13, 0.55, 0.9, P.gold, bx - 1.45, 0.28, bz, { metalness: 0.4 });
    box(g, 0.13, 0.55, 0.9, P.gold, bx + 1.45, 0.28, bz, { metalness: 0.4 });
  });

  /* pohon + lampu taman */
  [[-8, -4], [8, -4], [-22, 12], [22, 12], [-24, -8], [24, -8], [-16, 16], [16, 16]].forEach(([tx, tz], i) => {
    const tr = new THREE.Group(); tr.position.set(tx, 0, tz); g.add(tr);
    rawCyl(tr, 0.2, 0.3, 2.3, cityWoodDarkMat, 0, 1.15, 0, 12);
    mesh(tr, smoothSeg(new THREE.SphereGeometry(1.45, 24, 16)), leafMats[i % 3], 0, 3.2, 0);
    mesh(tr, smoothSeg(new THREE.SphereGeometry(0.9, 20, 14)), leafMats[(i + 1) % 3], 0.6, 2.7, 0.25);
  });
  [[-6, 12], [6, 12], [-5, -6], [5, -6], [-12, -2], [12, -2]].forEach(([lx, lz]) => {
    const lamp = new THREE.Group(); lamp.position.set(lx, 0, lz); g.add(lamp);
    cyl(lamp, 0.09, 0.14, 3.4, P.gold, 0, 1.7, 0, 8, { metalness: 0.7 });
    sph(lamp, 0.36, 0xd9ffe8, 0, 3.6, 0, 12, { emissive: 0x7fe0a8, emissiveIntensity: 1.7 });
    halo(lamp, 0x9ff0c8, 2.6, 0, 3.6, 0, 0.45);
    const pl = new THREE.PointLight(0xd9ffe8, 10, 12, 1.8); pl.position.set(0, 3.6, 0); lamp.add(pl);
  });
  /* pagar pembatas tepi kota */
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const x = Math.cos(a) * 26, z = Math.sin(a) * 18;
    if (Math.abs(x) < 4 && z < 0) continue;
    box(g, 0.18, 1.1, 0.18, P.gold, x, 0.55, z, { metalness: 0.5 });
  }

  /* ===== KOTA BERTINGKAT 3 LANTAI =====
     L1 y=0 (plaza lama) · L2 y=5.2 (selatan, taman gantung) ·
     L3 y=10.4 (utara, Akademi Aurora). Lift di tengah (0,-2.5). */
  const L2Y = AURORA_LEVELS.two, L3Y = AURORA_LEVELS.three;
  const iceGlass = M(0xa8d4e8, { transparent: true, opacity: 0.45, roughness: 0.2, metalness: 0.1 });
  const snowMat = M(0xf4fafd, { roughness: 0.95 });

  /* --- poros + kabin lift (kabin digerakkan di activities.update) --- */
  const shaft = new THREE.Group(); shaft.position.set(0, 0, -2.5); shaft.userData.noMerge = true; g.add(shaft);
  [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([px, pz]) => cyl(shaft, 0.16, 0.2, 13, P.gold, px, 6.5, pz, 10, { metalness: 0.8 }));
  [0, 5.2, 10.4].forEach((fy) => {
    rawBox(shaft, 3.9, 0.2, 0.25, cityMarbleMat, 0, fy + 2.6, 1.85);
    rawBox(shaft, 3.9, 0.2, 0.25, cityMarbleMat, 0, fy + 2.6, -1.85);
    mesh(shaft, new THREE.BoxGeometry(3.7, 0.12, 0.14), G(0x9ff0c8, 1), 0, fy + 2.45, 1.85).castShadow = false;
  });
  rawBox(shaft, 4.4, 0.5, 4.4, cityMarbleMat, 0, 13.2, 0);
  sph(shaft, 0.4, 0xc8ffe0, 0, 13.9, 0, 14, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
  halo(shaft, 0x9ff0c8, 4, 0, 13.9, 0, 0.4);
  const cabin = new THREE.Group(); cabin.position.set(0, 0, 0); cabin.userData.noMerge = true; shaft.add(cabin);
  rawBox(cabin, 2.9, 0.18, 2.9, cityMarbleMat, 0, 0.09, 0);
  goldTrim(cabin, 2.9, 0.1, 2.9, 0, 0.24, 0);
  const cabGlass = mesh(cabin, new THREE.CylinderGeometry(1.42, 1.42, 2.4, 16, 1, true), iceGlass, 0, 1.35, 0);
  cabGlass.castShadow = false;
  rawBox(cabin, 3.0, 0.16, 3.0, cityMarbleMat, 0, 2.62, 0);
  sph(cabin, 0.2, 0xd9ffe8, 0, 2.85, 0, 12, { emissive: 0x7fe0a8, emissiveIntensity: 1.8 });
  const cabLight = new THREE.PointLight(0x9ff0c8, 14, 12, 1.8); cabLight.position.set(0, 2, 0); cabin.add(cabLight);
  g.userData.liftCabin = cabin;
  g.userData.liftShaft = shaft;

  /* --- LANTAI 2 (y=5.2): teras selatan menempel tebing, taman gantung --- */
  const l2 = new THREE.Group(); l2.position.set(0, L2Y, 0); g.add(l2);
  rawBox(l2, 82, 0.5, 32, cityMarbleMat, 0, -0.25, 16);
  rawBox(l2, 82.6, 0.18, 32.6, snowMat, 0, 0.06, 16);
  /* tebing batu di bawah teras (muka selatan) */
  rawBox(l2, 82, L2Y, 0.8, M(0x7d94a8, { roughness: 0.85 }), 0, -L2Y / 2, 32);
  /* pagar tepi */
  [[-41, 0, 0.35, 32], [41, 0, 0.35, 32]].forEach(([px, pz, w, d]) => rawBox(l2, w, 1.15, d, cityMarbleMat, px, 0.58, pz + 16));
  rawBox(l2, 38.6, 1.15, 0.35, cityMarbleMat, -21.7, 0.58, 31.9);
  rawBox(l2, 38.6, 1.15, 0.35, cityMarbleMat, 21.7, 0.58, 31.9);
  for (let i = 0; i <= 10; i++) { const px = -28 + i * 5.6; sph(l2, 0.17, 0xd9ffe8, px, 1.28, 22.1, 10, { emissive: 0x7fe0a8, emissiveIntensity: 1.4 }); }
  /* taman gantung: pot bunga es + pohon pinus salju */
  [[-18, 8], [-8, 15], [9, 15], [18, 8]].forEach(([px, pz]) => {
    rawCyl(l2, 1.1, 1.4, 0.7, M(0xb9d2de, { roughness: 0.3 }), px, 0.35, pz, 16);
    sph(l2, 0.45, 0x9ff0c8, px, 0.95, pz, 12, { emissive: 0x4fc98a, emissiveIntensity: 0.9 });
  });
  [[-24, 18], [24, 18], [-14, 18.5], [14, 18.5]].forEach(([px, pz]) => {
    const tg = new THREE.Group(); tg.position.set(px, 0, pz); l2.add(tg);
    rawCyl(tg, 0.16, 0.24, 1.6, cityWoodDarkMat, 0, 0.8, 0, 10);
    mesh(tg, smoothSeg(new THREE.ConeGeometry(1.25, 2.6, 12)), M(0x3f7355, { roughness: 0.9 }), 0, 2.8, 0);
    mesh(tg, smoothSeg(new THREE.ConeGeometry(0.85, 1.9, 12)), snowMat, 0, 4.2, 0);
  });
  /* --- KAFE LANGIT di barat laut teras --- */
  const sk = new THREE.Group(); sk.position.set(-12.8, 0, 6); l2.add(sk);
  rawBox(sk, 9, 3.1, 8.4, cityWallMat, 0, 1.55, 0);
  rawBox(sk, 9.8, 0.4, 9.2, M(0x5f7f9e, { roughness: 0.5 }), 0, 3.3, 0);
  rawBox(sk, 10.2, 0.2, 9.6, snowMat, 0, 3.55, 0);
  const skRoof = rawBox(sk, 5.2, 0.2, 9.6, M(0x5f7f9e, { roughness: 0.5 }), 0, 4.5, 0); skRoof.rotation.z = 0.28;
  /* jendela kaca hangat menghadap tengah */
  plane(sk, 6.5, 2.2, G(0xffe2a8, 0.8), 4.55, 1.7, -1.2).rotation.y = Math.PI / 2;
  plane(sk, 6.5, 2.2, G(0xffe2a8, 0.8), 4.55, 1.7, 1.8).rotation.y = Math.PI / 2;
  /* pintu di sisi selatan */
  plane(sk, 1.8, 2.6, G(0xffcf8f, 0.9), 2.5, 1.3, 4.25);
  goldTrim(sk, 0.14, 2.7, 0.14, 1.55, 1.35, 4.28);
  goldTrim(sk, 0.14, 2.7, 0.14, 3.45, 1.35, 4.28);
  /* kanopi + papan nama */
  rawBox(sk, 5, 0.16, 2, M(0x8f7bd6, { roughness: 0.7 }), 2.5, 2.95, 5.2);
  sign(sk, 'KAFE LANGIT', 'Hangat di atas awan', 5.5, 1.3, 1.2, 3.6, 4.6);
  /* meja bundar di depan kafe */
  [[-4.5, 6.5], [-1, 7.5], [2, 6.2]].forEach(([mx, mz]) => {
    rawCyl(sk, 0.85, 0.85, 0.12, cityMarbleMat, mx, 0.72, mz, 16);
    cyl(sk, 0.09, 0.14, 0.66, P.gold, mx, 0.36, mz, 8, { metalness: 0.6 });
    sph(sk, 0.16, 0xfff3d6, mx, 0.95, mz, 10, { emissive: 0xffc98a, emissiveIntensity: 1 });
  });
  const skLight = new THREE.PointLight(0xffe6c0, 20, 18, 1.8); skLight.position.set(3, 2.5, 3); sk.add(skLight);

  /* --- TAMAN BERMAIN SALJU di timur laut teras --- */
  const sp2 = new THREE.Group(); sp2.position.set(12, 0, 10); l2.add(sp2);
  /* gerbang salju */
  const snowM = M(0xf4fafd, { roughness: 0.95 });
  rawBox(sp2, 4.6, 0.6, 0.7, snowM, -2.2, 0.3, -6.2);
  rawBox(sp2, 4.6, 0.6, 0.7, snowM, 2.2, 0.3, -6.2);
  rawBox(sp2, 5.1, 0.8, 0.8, snowM, 0, 3.3, -6.2);
  sph(sp2, 0.5, 0x9ff0c8, 0, 4.05, -6.2, 12, { emissive: 0x4fc98a, emissiveIntensity: 1.1 });
  sign(sp2, 'TAMAN SALJU', 'Main di Teras Langit', 4.6, 1.1, 0, 3.3, -5.75);
  /* manusia salju */
  const sm = new THREE.Group(); sm.position.set(-3.4, 0, -2.5); sp2.add(sm);
  mesh(sm, smoothSeg(new THREE.SphereGeometry(1.05, 20, 14)), snowM, 0, 0.95, 0);
  mesh(sm, smoothSeg(new THREE.SphereGeometry(0.62, 20, 14)), snowM, 0, 2.45, 0);
  cyl(sm, 0.05, 0.05, 1.3, cityWoodDarkMat, -0.9, 1.5, 0, 6).rotation.z = 0.9;
  cyl(sm, 0.05, 0.05, 1.3, cityWoodDarkMat, 0.9, 1.5, 0, 6).rotation.z = -0.9;
  rawBox(sm, 0.55, 1.4, 0.8, M(0x8f7bd6, { roughness: 0.8 }), 0, 1.6, 0);
  sph(sm, 0.12, 0x232a48, -0.22, 2.6, 0.55, 8);
  sph(sm, 0.12, 0x232a48, 0.22, 2.6, 0.55, 8);
  /* iglo kecil */
  const ig = mesh(sp2, smoothSeg(new THREE.SphereGeometry(1.7, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), snowM, 5, 0, 2);
  ig.castShadow = false;
  rawBox(sp2, 0.9, 1.2, 1.2, snowM, 5, 0.5, 3.8);
  /* toboggan biru es */
  const tob = new THREE.Group(); tob.position.set(-4.5, 0, 5); tob.rotation.y = -0.5; sp2.add(tob);
  mesh(tob, smoothSeg(new THREE.SphereGeometry(1.9, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)), snowM, 0, 0, 2.6).scale.set(1, 0.45, 1);
  const ramp = plane(tob, 1.1, 5.2, M(0x7db8d9, { roughness: 0.35 }), 0, 0.65, 0.4); ramp.rotation.x = -Math.PI / 2 + 0.32;
  const tobWall = rawBox(tob, 1.3, 0.25, 0.14, M(0x7db8d9, { roughness: 0.35 }), 0, 0.3, -2.4); tobWall.rotation.x = 0.32;
  /* bola salju besar */
  mesh(sp2, smoothSeg(new THREE.SphereGeometry(0.9, 20, 14)), snowM, 1.5, 0.85, 4.5);
  const spLight = new THREE.PointLight(0xd9ffe8, 16, 18, 1.8); spLight.position.set(0, 3, -1); sp2.add(spLight);

  sign(l2, 'TERAS LANGIT', 'Taman gantung Kota Aurora', 7, 1.6, 0, 2.2, 0.4);  sign(l2, 'TERAS LANGIT', 'Taman gantung Kota Aurora', 7, 1.6, 0, 2.2, 0.4);
  const l2l = new THREE.PointLight(0xd9ffe8, 16, 20, 1.8); l2l.position.set(0, 3, 12); l2.add(l2l);

  /* --- LANTAI 3 (y=10.4): plaza akademi di utara --- */
  const l3 = new THREE.Group(); l3.position.set(0, L3Y, 0); g.add(l3);
  rawBox(l3, 82, 0.5, 27, cityMarbleMat, 0, -0.25, -26.5);
  rawBox(l3, 82.6, 0.18, 27.6, snowMat, 0, 0.06, -26.5);
  rawBox(l3, 82, L3Y, 0.8, M(0x7d94a8, { roughness: 0.85 }), 0, -L3Y / 2, -13.4);
  [[-41, -26.5], [41, -26.5]].forEach(([px, pz]) => rawBox(l3, 0.35, 1.15, 26.5, cityMarbleMat, px, 0.58, pz));
  rawBox(l3, 38.6, 1.15, 0.35, cityMarbleMat, -21.7, 0.58, -39.8);
  rawBox(l3, 38.6, 1.15, 0.35, cityMarbleMat, 21.7, 0.58, -39.8);
  for (let i = 0; i <= 10; i++) { const px = -28 + i * 5.6; sph(l3, 0.17, 0xd9ffe8, px, 1.28, -26.1, 10, { emissive: 0x7fe0a8, emissiveIntensity: 1.4 }); }
  /* jalan pintas marmer dari lift ke akademi */
  const walk3 = plane(l3, 4, 12, cityMarbleMat, 0, 0.17, -19.5); walk3.rotation.x = -Math.PI / 2;

  /* --- AKADEMI AURORA: megah, lebih besar dari Perpustakaan --- */
  const ac = new THREE.Group(); ac.position.set(0, L3Y, -24.6); g.add(ac);
  const acWall = M(0xe6dcc4, { roughness: 0.55 });
  const acRoof = M(0x5f7f9e, { roughness: 0.45, metalness: 0.25 });
  rawBox(ac, 30, 9, 6, acWall, 0, 4.5, 0);
  rawBox(ac, 31.4, 0.6, 7.2, cityMarbleMat, 0, 9.3, 0);
  rawBox(ac, 31.4, 0.5, 7.2, cityMarbleMat, 0, 0.25, 0);
  /* atap segitiga */
  const roofL = rawBox(ac, 31.8, 0.3, 4.6, acRoof, 0, 10.9, -1.9); roofL.rotation.x = 0.62;
  const roofR = rawBox(ac, 31.8, 0.3, 4.6, acRoof, 0, 10.9, 1.9); roofR.rotation.x = -0.62;
  rawBox(ac, 31.8, 0.4, 0.5, P.gold, 0, 12.35, 0);
  /* sayap samping */
  rawBox(ac, 6, 6.5, 5, acWall, -17.5, 3.25, 0);
  rawBox(ac, 6, 6.5, 5, acWall, 17.5, 3.25, 0);
  rawBox(ac, 7, 0.45, 6, acRoof, -17.5, 6.8, 0);
  rawBox(ac, 7, 0.45, 6, acRoof, 17.5, 6.8, 0);
  /* menara jam tengah */
  rawBox(ac, 5, 14, 5, acWall, 0, 7, 0.6);
  rawBox(ac, 6, 0.6, 6, cityMarbleMat, 0, 14.3, 0.6);
  mesh(ac, smoothSeg(new THREE.ConeGeometry(3.6, 3.4, 4)), acRoof, 0, 16.3, 0.6).rotation.y = Math.PI / 4;
  sph(ac, 0.4, 0xc8ffe0, 0, 18.4, 0.6, 14, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
  cyl(ac, 0.07, 0.22, 1.6, P.gold, 0, 19.4, 0.6, 8, { metalness: 0.85 });
  const clockFace = mesh(ac, new THREE.CircleGeometry(1.5, 32), G(0xfff2cf, 1.1), 0, 12.4, 3.16); clockFace.castShadow = false;
  mesh(ac, new THREE.TorusGeometry(1.5, 0.12, 8, 32), M(P.gold, { metalness: 0.8 }), 0, 12.4, 3.16);
  rawBox(ac, 0.18, 1.1, 0.08, M(0x33406b), 0.25, 12.7, 3.2).rotation.z = -0.9;
  rawBox(ac, 0.14, 0.8, 0.08, M(0x33406b), -0.2, 12.55, 3.2).rotation.z = 1.2;
  /* kolom-kolom megah di depan */
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    cyl(ac, 0.42, 0.5, 8.2, cityMarbleMat, i * 3.4, 4.1, 4.6, 14);
    rawCyl(ac, 0.62, 0.62, 0.35, P.gold, i * 3.4, 8.35, 4.6, 14);
  }
  rawBox(ac, 24, 0.5, 1.6, cityMarbleMat, 0, 8.7, 4.6);
  /* tangga masuk lebar */
  for (let i = 0; i < 3; i++) rawBox(ac, 8, 0.22, 1.4, cityMarbleMat, 0, 0.12 + i * 0.22, 5.4 - i * 1.1);
  /* jendela bercahaya */
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    const w = plane(ac, 1.7, 2.8, G(0xffe2a8, 0.85), i * 3.3, 4.6, 3.05); w.castShadow = false;
    goldTrim(ac, 2.0, 0.16, 0.16, i * 3.3, 6.15, 3.1);
  }
  plane(ac, 3.4, 4.2, G(0xffcf8f, 0.9), 0, 2.4, 3.06);
  sign(ac, 'AKADEMI AURORA', 'Pusat belajar cahaya kutub & udara', 11, 2.2, 0, 9.9, 4.9);
  const acl = new THREE.PointLight(0xffe6b8, 26, 26, 1.8); acl.position.set(0, 6, 8); ac.add(acl);
  const acl2 = new THREE.PointLight(0x9ff0c8, 18, 20, 1.8); acl2.position.set(0, 13, 5); ac.add(acl2);

  /* ===== PENANDA ARAH MISI JELAJAH =====
     Tiang cahaya hijau + cincin emas melayang di langkah berikutnya.
     Posisi diperbarui di update() dunia dari status misi pemain. */
  const missionMarkers = {};
  const markerSpots = {
    lift2: [0, 0, 1.6], skycafe: [0, 5.2, 13.2], snowplay: [0, 5.2, 8.5],
    lift3: [0, 10.4, -5.6], academy: [0, 10.4, -19.5]
  };
  Object.entries(markerSpots).forEach(([id, [mx, my, mz]]) => {
    const mk = new THREE.Group();
    mk.position.set(mx, my + 3.2, mz);
    mk.userData.noMerge = true;
    mk.userData.stepId = id;
    mk.userData.baseY = my + 3.2;
    mk.userData.phase = Math.random() * 6;
    mk.visible = false;
    g.add(mk);
    const beam = mesh(mk, new THREE.CylinderGeometry(0.09, 0.16, 9, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x7fe0a8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, -2, 0);
    beam.castShadow = false;
    const arrow = mesh(mk, new THREE.ConeGeometry(0.55, 1.5, 14), M(0x9ff0c8, { emissive: 0x4fc98a, emissiveIntensity: 1.2, roughness: 0.4 }), 0, 0.75, 0);
    arrow.rotation.x = Math.PI; arrow.castShadow = false;
    const ring = mesh(mk, new THREE.TorusGeometry(1.15, 0.09, 10, 32), M(P.gold, { metalness: 0.8, emissive: 0xc9a24a, emissiveIntensity: 0.5 }), 0, -3.05, 0);
    ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    sph(mk, 0.28, 0xd9ffe8, 0, 0, 0, 12, { emissive: 0x7fe0a8, emissiveIntensity: 2 });
    halo(mk, 0x9ff0c8, 3.4, 0, 0, 0, 0.4);
    missionMarkers[id] = mk;
  });
  g.userData.missionMarkers = missionMarkers;
  g.userData.missionNext = null;

  /* tirai cahaya aurora di langit */
  const ribbons = [];
  const ribbonCols = [0x7fe0a8, 0x9ff0c8, 0xb79cff, 0x6fd3e8];
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.PlaneGeometry(90, 7 + i * 1.6, 48, 6);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), y = pos.getY(v);
      pos.setY(v, y + Math.sin(x * 0.09 + i) * 2.2 + Math.sin(x * 0.23 + y) * 0.7);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: ribbonCols[i], transparent: true, opacity: 0.3, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    m.position.set(0, 26 + i * 4, -52 - i * 9);
    m.rotation.x = 0.35;
    m.castShadow = false; m.receiveShadow = false;
    m.userData.noMerge = true;
    g.add(m); ribbons.push(m);
  }
  g.userData.ribbons = ribbons;
  return g;
}

/* ================= GALAXY GALLERY ================= */
/* placard kecil di depan tiap diorama: nama, jenis, dan penjelasan singkat */
function exhibitPlaque(name, type, short) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 768, 384);
  ctx.fillStyle = 'rgba(13,20,40,0.94)';
  ctx.strokeStyle = 'rgba(232,196,106,0.9)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.roundRect(10, 10, 748, 364, 28); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c46a'; ctx.font = '600 28px system-ui, sans-serif';
  ctx.fillText(type.toUpperCase(), 384, 72, 660);
  ctx.fillStyle = '#f7f1e4'; ctx.font = '600 62px Georgia, serif';
  ctx.fillText(name, 384, 150, 700);
  ctx.fillStyle = 'rgba(232,228,212,0.92)'; ctx.font = '33px system-ui, sans-serif';
  const words = short.split(' '); let line = '', lines = [];
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > 660 && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 384, 224 + i * 46, 700));
  ctx.fillStyle = 'rgba(203,185,138,0.9)'; ctx.font = '25px system-ui, sans-serif';
  ctx.fillText('✦ Tekan untuk membaca penjelasan', 384, 352);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
}

/* satu diorama 3D per benda luar angkasa; kembali sebagai grup di titik (0,0,0) */
function buildGalaxyDiorama(id) {
  const d = new THREE.Group();
  if (id === 'sun') {
    sph(d, 0.6, 0xffb347, 0, 0, 0, 24, { emissive: 0xff8a1e, emissiveIntensity: 1.5, roughness: 0.5 });
    const cor = mesh(d, new THREE.TorusGeometry(0.86, 0.05, 8, 40), G(0xffd27a, 2.0), 0, 0, 0);
    cor.rotation.x = 1.15;
    halo(d, 0xffc46a, 3.6, 0, 0, 0, 0.55);
  } else if (id === 'earth') {
    sph(d, 0.5, 0x2f6fb0, 0, 0, 0, 24, { roughness: 0.7, emissive: 0x12365e, emissiveIntensity: 0.25 });
    [[0.26, 0.16, 0.3, 0x5fae7a, 0.24], [-0.24, 0.1, -0.28, 0x6fbf8a, 0.22], [0.04, -0.26, 0.32, 0x79c08e, 0.2], [-0.3, 0.28, 0.18, 0x5fae7a, 0.18]].forEach(([x, y, z, c, r]) => sph(d, r, c, x, y, z, 10, { roughness: 0.9 }));
    sph(d, 0.13, 0xcfcfd6, 0.95, 0.15, 0, 12, { roughness: 1 });
    halo(d, 0x6fa8ff, 2.2, 0, 0, 0, 0.22);
  } else if (id === 'mars') {
    sph(d, 0.42, 0xc1502e, 0, 0, 0, 22, { roughness: 0.9 });
    sph(d, 0.12, 0xf3eee2, 0, 0.36, 0, 10, { roughness: 1 });
    sph(d, 0.07, 0x8f3a22, 0.24, -0.12, 0.32, 8, { roughness: 1 });
    halo(d, 0xff7a4a, 2.0, 0, 0, 0, 0.22);
  } else if (id === 'saturn') {
    sph(d, 0.4, 0xe3c98a, 0, 0, 0, 22, { roughness: 0.75 });
    const ring = mesh(d, new THREE.RingGeometry(0.58, 0.98, 44), M(0xd9c08a, { side: THREE.DoubleSide, transparent: true, opacity: 0.78, roughness: 0.6 }), 0, 0, 0);
    ring.rotation.x = Math.PI / 2.2;
    const ring2 = mesh(d, new THREE.RingGeometry(0.5, 0.55, 36), M(0xf3e2b0, { side: THREE.DoubleSide, transparent: true, opacity: 0.6 }), 0, 0, 0);
    ring2.rotation.x = Math.PI / 2.2;
    halo(d, 0xf3e2b0, 2.4, 0, 0, 0, 0.2);
  } else if (id === 'comet') {
    sph(d, 0.26, 0xbfe6ff, 0, 0, 0, 16, { emissive: 0x6fb8ff, emissiveIntensity: 0.9, roughness: 0.35 });
    const tail = mesh(d, new THREE.ConeGeometry(0.34, 1.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), 0.9, 0, 0);
    tail.rotation.z = -Math.PI / 2;
    [[0.55, 0.14, 0.1], [0.95, -0.12, -0.08], [1.3, 0.06, 0.06]].forEach(([x, y, z]) => sph(d, 0.05, 0xcfeaff, x, y, z, 6, { emissive: 0x9fd8ff, emissiveIntensity: 1.2 }));
    halo(d, 0x8fd0ff, 2.2, 0, 0, 0, 0.24);
  } else if (id === 'jupiter') {
    sph(d, 0.62, 0xd8a878, 0, 0, 0, 26, { roughness: 0.8 });
    [0.22, -0.2].forEach((y, i) => {
      const band = mesh(d, new THREE.TorusGeometry(Math.sqrt(Math.max(0.05, 0.62 * 0.62 - y * y)) + 0.015, 0.035, 6, 32), M(i ? 0xc08a5c : 0xe9d2b4, { roughness: 0.8 }), 0, y, 0);
      band.rotation.x = Math.PI / 2;
    });
    sph(d, 0.15, 0xc45a3a, 0.3, -0.24, 0.47, 12, { roughness: 0.8 });
    halo(d, 0xf0c99a, 2.8, 0, 0, 0, 0.22);
  } else if (id === 'blackhole') {
    sph(d, 0.36, 0x05060c, 0, 0, 0, 20, { roughness: 0.4, metalness: 0.2 });
    const disc = mesh(d, new THREE.TorusGeometry(0.74, 0.1, 10, 48), G(0xff9a3a, 2.0), 0, 0, 0);
    disc.rotation.x = 1.12;
    const disc2 = mesh(d, new THREE.TorusGeometry(0.56, 0.045, 8, 40), G(0xffe0a0, 2.2), 0, 0, 0);
    disc2.rotation.x = 1.12;
    halo(d, 0xff8a4a, 3.2, 0, 0, 0, 0.5);
  } else if (id === 'galaxy') {
    const pts = [];
    for (let i = 0; i < 320; i++) {
      const r = 0.1 + (i / 320) * 1.0, a = i * 0.42;
      pts.push(Math.cos(a) * r, (Math.random() - 0.5) * 0.1, Math.sin(a) * r);
      pts.push(-Math.cos(a) * r, (Math.random() - 0.5) * 0.1, -Math.sin(a) * r);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const spiral = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xd8e2ff, size: 0.06, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    d.add(spiral);
    sph(d, 0.18, 0xfff2cc, 0, 0, 0, 14, { emissive: 0xffe2a0, emissiveIntensity: 1.8 });
    halo(d, 0xd8e2ff, 2.8, 0, 0, 0, 0.4);
    d.rotation.x = 0.5;
  } else if (id === 'rocket') {
    cyl(d, 0.17, 0.2, 0.9, 0xf3eee2, 0, 0, 0, 16, { metalness: 0.3, roughness: 0.4 });
    mesh(d, new THREE.ConeGeometry(0.18, 0.42, 16), M(0xc94a3b, { roughness: 0.5 }), 0, 0.66, 0);
    sph(d, 0.09, 0x9dc8e8, 0, 0.18, 0.175, 10, { emissive: 0x4a90c8, emissiveIntensity: 0.4 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fin = box(d, 0.06, 0.42, 0.3, 0xc94a3b, Math.cos(a) * 0.24, -0.34, Math.sin(a) * 0.24);
      fin.rotation.y = -a;
    }
    const flame = mesh(d, new THREE.ConeGeometry(0.14, 0.5, 12), G(0xffb347, 1.8), 0, -0.72, 0);
    flame.rotation.x = Math.PI;
    halo(d, 0xffb347, 2.6, 0, -0.5, 0, 0.35);
  } else if (id === 'astronaut') {
    mesh(d, new THREE.CapsuleGeometry(0.26, 0.46, 6, 14), M(0xf3eee2, { roughness: 0.55 }), 0, 0, 0);
    sph(d, 0.24, 0xf3eee2, 0, 0.52, 0, 16, { roughness: 0.45 });
    const visor = sph(d, 0.2, 0x22345c, 0, 0.52, 0.1, 14, { roughness: 0.12, metalness: 0.6, emissive: 0x16305e, emissiveIntensity: 0.5 });
    visor.scale.z = 0.7;
    box(d, 0.42, 0.5, 0.22, 0xd9d4c8, 0, 0.05, -0.27);
    [-1, 1].forEach((s) => {
      const arm = cyl(d, 0.08, 0.09, 0.5, 0xf3eee2, s * 0.36, 0.02, 0, 10);
      arm.rotation.z = s * 0.5;
      const glove = sph(d, 0.1, P.gold, s * 0.48, -0.24, 0, 10, { metalness: 0.5, roughness: 0.4 });
      cyl(d, 0.095, 0.1, 0.5, 0xf3eee2, s * 0.13, -0.46, 0, 10);
      box(d, 0.2, 0.14, 0.3, 0xd9d4c8, s * 0.13, -0.76, 0.05);
    });
    halo(d, 0xcfe0ff, 2.2, 0, 0.2, 0, 0.16);
  }
  d.userData.noMerge = true;
  return d;
}

function buildGalaxyGallery(nebulaTex) {
  const g = new THREE.Group();
  const wallCol = 0x1a2146, floorCol = 0x242b55;
  /* floor */
  const floor = box(g, 32.6, 0.3, 24.6, floorCol, 0, -0.15, 0, { roughness: 0.26, metalness: 0.3 });
  floor.castShadow = false;
  /* center aisle runner + gold edge lines */
  const runner = plane(g, 4.6, 19.4, 0x2f3868, 0, 0.012, 0, { roughness: 0.4, metalness: 0.2 }); runner.rotation.x = -Math.PI / 2; runner.castShadow = false;
  [-2.36, 2.36].forEach((x) => {
    const ln = plane(g, 0.08, 19.4, P.gold, x, 0.016, 0, { metalness: 0.6, roughness: 0.3 }); ln.rotation.x = -Math.PI / 2; ln.castShadow = false;
  });
  /* floor star emblem near the entrance */
  const em1 = mesh(g, new THREE.RingGeometry(1.55, 1.72, 48), M(P.gold, { metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide }), 0, 0.02, 8.6); em1.rotation.x = -Math.PI / 2; em1.castShadow = false;
  const em2 = mesh(g, new THREE.RingGeometry(0.55, 0.65, 40), M(P.gold, { metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide }), 0, 0.02, 8.6); em2.rotation.x = -Math.PI / 2; em2.castShadow = false;
  /* walls: 8.4 m high, open at the south (+z) entrance */
  box(g, 0.6, 8.4, 24.6, wallCol, -16.0, 4.2, 0, { roughness: 0.45, metalness: 0.15 });
  box(g, 0.6, 8.4, 24.6, wallCol, 16.0, 4.2, 0, { roughness: 0.45, metalness: 0.15 });
  box(g, 32.6, 8.4, 0.6, wallCol, 0, 4.2, -12.0, { roughness: 0.45, metalness: 0.15 });
  box(g, 13.4, 8.4, 0.6, wallCol, -9.3, 4.2, 12.0, { roughness: 0.45, metalness: 0.15 });
  box(g, 13.4, 8.4, 0.6, wallCol, 9.3, 4.2, 12.0, { roughness: 0.45, metalness: 0.15 });
  box(g, 5.2, 3.0, 0.6, wallCol, 0, 6.9, 12.0, { roughness: 0.45, metalness: 0.15 });
  /* gold cornice + baseboard */
  [[-15.68, 8.05, 0, 0.08, 0.32, 24.4], [15.68, 8.05, 0, 0.08, 0.32, 24.4],
   [-15.68, 0.45, 0, 0.08, 0.32, 24.4], [15.68, 0.45, 0, 0.08, 0.32, 24.4],
   [0, 8.05, -11.68, 32.4, 0.32, 0.08], [0, 0.45, -11.68, 32.4, 0.32, 0.08]].forEach(([x, y, z, w, h, dd]) => box(g, w, h, dd, P.gold, x, y, z, { metalness: 0.7, roughness: 0.3 }));
  /* pilasters along the side walls */
  [-9.2, -4.6, 0, 4.6, 9.2].forEach((z) => {
    [-15.55, 15.55].forEach((x) => box(g, 0.3, 7.4, 0.55, 0x2a3263, x, 4.15, z, { roughness: 0.5, metalness: 0.2 }));
  });
  /* back-wall space mural + big title */
  const mural = mesh(g, new THREE.PlaneGeometry(17.6, 5.4), new THREE.MeshBasicMaterial({ map: nebulaTex, transparent: true, opacity: 0.92 }), 0, 3.9, -11.67);
  mural.castShadow = false;
  box(g, 18.0, 0.14, 0.16, P.gold, 0, 6.66, -11.62, { metalness: 0.7 });
  box(g, 18.0, 0.14, 0.16, P.gold, 0, 1.14, -11.62, { metalness: 0.7 });
  sign(g, 'GALAXY GALLERY', 'Museum Luar Angkasa · 10 Diorama', 12.4, 2.3, 0, 7.55, -11.62, 0);
  /* hanging ring lights */
  [[-6.5, 3.4], [6.5, 3.4], [0, -3.8]].forEach(([x, z]) => {
    const ring = mesh(g, new THREE.TorusGeometry(1.35, 0.07, 8, 36), M(P.gold, { metalness: 0.75, roughness: 0.3, emissive: 0x6a4f1a, emissiveIntensity: 0.6 }), x, 6.6, z);
    ring.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      sph(g, 0.13, 0xffe9b8, x + Math.cos(a) * 1.35, 6.52, z + Math.sin(a) * 1.35, 8, { emissive: 0xffd98a, emissiveIntensity: 1.8 });
    }
  });
  /* diorama exhibits */
  g.userData.spinners = [];
  GALAXY_EXHIBITS.forEach((e, i) => {
    const [x, z] = e.pos;
    const side = e.side === 'left' ? 1 : -1; /* plaque faces the center aisle */
    const ped = new THREE.Group(); ped.position.set(x, 0, z); g.add(ped);
    cyl(ped, 0.86, 0.98, 0.96, 0x262e58, 0, 0.48, 0, 26, { roughness: 0.32, metalness: 0.38 });
    cyl(ped, 0.95, 0.95, 0.09, P.gold, 0, 1.0, 0, 26, { metalness: 0.8, roughness: 0.24 });
    cyl(ped, 1.04, 1.1, 0.12, 0x2f3766, 0, 0.06, 0, 26, { roughness: 0.4, metalness: 0.25 });
    const diorama = buildGalaxyDiorama(e.id);
    diorama.position.set(x, 2.25 + (e.id === 'astronaut' ? -0.1 : 0), z);
    g.add(diorama);
    g.userData.spinners.push({ obj: diorama, speed: 0.22 + (i % 4) * 0.08 });
    const plaque = exhibitPlaque(e.name, e.type, e.short);
    plaque.position.set(x + side * 0.99, 0.52, z); plaque.rotation.y = side * Math.PI / 2; plaque.castShadow = false;
    g.add(plaque);
    const lbl = makeLabel(e.name, e.type);
    lbl.position.set(x, 3.55, z); lbl.scale.set(2.5, 0.74, 1);
    g.add(lbl);
  });
  /* ---------- photobooth: pojok kanan depan, di samping lorong galeri ---------- */
  const pb = new THREE.Group(); g.add(pb);
  /* starry backdrop + gold frame */
  const pbBack = mesh(pb, new THREE.PlaneGeometry(3.9, 3.0), new THREE.MeshBasicMaterial({ map: nebulaTex, transparent: true, opacity: 0.96 }), 15.1, 1.85, 8.0);
  pbBack.rotation.y = -Math.PI / 2; pbBack.castShadow = false;
  box(pb, 0.22, 3.2, 4.2, 0x2a3263, 15.3, 1.85, 8.0, { roughness: 0.4, metalness: 0.25 });
  box(pb, 0.16, 0.16, 4.4, P.gold, 14.85, 3.42, 8.0, { metalness: 0.8, roughness: 0.25 });
  box(pb, 0.16, 0.16, 4.4, P.gold, 14.85, 0.28, 8.0, { metalness: 0.8, roughness: 0.25 });
  box(pb, 0.16, 3.3, 0.16, P.gold, 14.85, 1.85, 5.9, { metalness: 0.8, roughness: 0.25 });
  box(pb, 0.16, 3.3, 0.16, P.gold, 14.85, 1.85, 10.1, { metalness: 0.8, roughness: 0.25 });
  /* giant photo frame prop */
  box(pb, 0.14, 0.14, 3.2, P.gold, 14.4, 3.25, 8.0, { metalness: 0.85, roughness: 0.22 });
  box(pb, 0.14, 0.14, 3.2, P.gold, 14.4, 0.45, 8.0, { metalness: 0.85, roughness: 0.22 });
  box(pb, 0.14, 2.95, 0.14, P.gold, 14.4, 1.85, 6.45, { metalness: 0.85, roughness: 0.22 });
  box(pb, 0.14, 2.95, 0.14, P.gold, 14.4, 1.85, 9.55, { metalness: 0.85, roughness: 0.22 });
  /* red-carpet runway */
  const runway = box(pb, 4.9, 0.02, 3.0, 0x6d2745, 12.4, 0.015, 8.0, { roughness: 0.9 }); runway.castShadow = false;
  [-1.45, 1.45].forEach((dz) => box(pb, 4.9, 0.03, 0.08, P.gold, 12.4, 0.03, 8.0 + dz, { metalness: 0.7 }));
  /* neon sign */
  sign(pb, 'PHOTOBOOTH', 'Abadikan momenmu di Astravia', 4.6, 1.25, 14.7, 4.6, 8.0, -Math.PI / 2);
  /* studio lamp stands */
  [[6.2], [9.8]].forEach(([z]) => {
    const st = new THREE.Group(); st.position.set(10.0, 0, z); pb.add(st);
    cyl(st, 0.05, 0.07, 2.4, 0x39426a, 0, 1.2, 0, 8, { metalness: 0.6 });
    cyl(st, 0.32, 0.38, 0.1, 0x262e58, 0, 0.05, 0, 12);
    const lamp = box(st, 0.75, 0.55, 0.5, 0x39426a, 0.35, 2.55, 0, { roughness: 0.4 });
    lamp.rotation.z = -0.35;
    const face = plane(st, 0.66, 0.46, G(0xfff2d6, 1.6), 0.62, 2.46, 0); face.rotation.y = -Math.PI / 2; face.rotation.z = 0.35;
    halo(st, 0xfff2d6, 2.6, 0.64, 2.5, 0, 0.35);
  });
  /* decorative camera on a tripod beside the set */
  const camRig = new THREE.Group(); camRig.position.set(11.2, 0, 5.6); camRig.rotation.y = -0.8; pb.add(camRig);
  cyl(camRig, 0.045, 0.06, 1.5, P.gold, 0, 0.75, 0, 8, { metalness: 0.7 });
  [0, 2.09, 4.19].forEach((a) => {
    const leg = cyl(camRig, 0.03, 0.04, 1.15, 0x39426a, Math.cos(a) * 0.3, 0.36, Math.sin(a) * 0.3, 6, { metalness: 0.5 });
    leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = -Math.sin(a) * 0.5;
  });
  box(camRig, 0.62, 0.42, 0.36, 0x141c38, 0, 1.7, 0, { roughness: 0.3, metalness: 0.4 });
  const lens = cyl(camRig, 0.13, 0.16, 0.22, 0x39426a, 0.38, 1.7, 0, 14, { metalness: 0.7 }); lens.rotation.z = Math.PI / 2;
  sph(camRig, 0.07, 0xffe9b8, 0.5, 1.9, 0.16, 8, { emissive: 0xffd98a, emissiveIntensity: 1.6 });
  box(camRig, 0.36, 0.1, 0.3, P.gold, 0, 1.95, 0, { metalness: 0.7 });
  /* lights for the hall */
  const gl1 = new THREE.PointLight(0xffe6c0, 34, 36); gl1.position.set(0, 6.2, 1.5); g.add(gl1);
  const gl2 = new THREE.PointLight(0xb9a8ff, 20, 24); gl2.position.set(-8.5, 5.0, -5); g.add(gl2);
  const gl3 = new THREE.PointLight(0xffb8d9, 20, 24); gl3.position.set(10.5, 4.6, 6.0); g.add(gl3);
  return g;
}

export function createWorld(scene) {
  const nebulaTex = makeNebulaTexture();
  const root = new THREE.Group();
  scene.add(root);

  /* sky */
  const sky = new THREE.Group(); root.add(sky);
  const bg = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), new THREE.MeshBasicMaterial({ map: nebulaTex, side: THREE.BackSide, depthWrite: false }));
  sky.add(bg);
  const stars = starField(2200, 300); sky.add(stars);
  const milky = new THREE.Mesh(new THREE.PlaneGeometry(620, 200), new THREE.MeshBasicMaterial({ map: nebulaTex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  milky.position.set(-80, 120, -180); milky.rotation.set(0.2, 0.4, -0.5); sky.add(milky);
  /* distant planets */
  const planets = [];
  const pc = [[-110, 70, -160, 12, 0xb7a6e0, 0xd9c4a3], [120, 90, -140, 8, 0xe0b6c9, null], [60, 55, -190, 5, 0x9dc8e8, null]];
  pc.forEach(([x, y, z, r, c, rc]) => {
    const p = makePlanet(r, c, rc); p.group.position.set(x, y, z); sky.add(p.group); planets.push(p);
  });
  /* meteors */
  const meteors = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.9 }));
    line.userData.t = Math.random() * 8; sky.add(line); meteors.push(line);
  }

  const locations = {
    city: buildCity(nebulaTex),
    library: buildLibrary(nebulaTex),
    cafe: buildCafe(),
    mall: buildMall(),
    outdoor: buildOutdoor(nebulaTex),
    moon: buildMoon(),
    story_hist: buildStoryHist(),
    story_atom: buildStoryAtom(),
    story_nusa: buildStoryNusa(),
    observatory: buildObservatory(nebulaTex),
    mosque: buildMosqueInterior(nebulaTex),
    station: buildStation(),
    aurora: buildAurora(),
    academy: buildAcademy(nebulaTex),
    galaxy: buildGalaxyGallery(nebulaTex)
  };
  Object.values(locations).forEach((grp) => { try { mergeStatic(grp); } catch (e) { console.warn('merge skipped', e); } });
  Object.entries(locations).forEach(([key, grp]) => { grp.visible = false; root.add(grp); grp.userData.key = key; });
  locations.city.visible = true;

  const tmp = new THREE.Vector3();
  function update(dt, t) {
    sky.rotation.y += dt * 0.004;
    stars.rotation.y += dt * 0.006;
    milky.rotation.z += dt * 0.002;
    planets.forEach((p, i) => {
      p.planet.rotation.y += dt * (0.05 + i * 0.02);
      p.group.position.y += Math.sin(t * 0.2 + i) * dt * 0.3;
    });
    meteors.forEach((m, i) => {
      m.userData.t -= dt * (0.22 + i * 0.06);
      if (m.userData.t < -1) m.userData.t = 1;
      const p = m.userData.t;
      const start = tmp.set(-160 + i * 60, 90 + i * 20, -220).clone();
      const end = start.clone().add(new THREE.Vector3(90, -45, 30));
      const a = start.clone().lerp(end, 1 - p);
      const b = start.clone().lerp(end, 1 - p + 0.06);
      m.geometry.setFromPoints([a, b]);
      m.material.opacity = p > 0.95 ? 0 : Math.min(1, p * 4) * 0.9;
    });

    /* city floating crystals */
    const cityCrystals = locations.city.userData.crystals || [];
    cityCrystals.forEach((c, i) => { c.rotation.y += dt * 0.5; c.position.y = 6 + Math.sin(t * 0.6 + c.userData.float) * 0.5; });
    (locations.city.userData.markers || []).forEach((mk) => { if (mk.userData.spin) mk.userData.spin.rotation.z += dt * 0.4; });

    /* YouTube screen: gentle bob, play button pulse */
    const yt = locations.city.userData.youtubeScreen;
    if (yt) {
      yt.position.y = 12.5 + Math.sin(t * 0.55) * 0.45;
      const s = 1 + Math.sin(t * 2.2) * 0.07;
      (yt.userData.play || []).forEach((p) => p.scale.set(s, s, 1));
      if (yt.userData.glow) yt.userData.glow.material.opacity = 0.19 + Math.sin(t * 1.1) * 0.05;
    }

    /* library */
    const lib = locations.library.userData;
    if (lib.chandelier) {
      lib.chandelier.crystals.forEach((c, i) => { c.rotation.y += dt * (0.4 + i * 0.02); c.position.y = -0.25 - (i % 3) * 0.18 + Math.sin(t * 1.2 + i) * 0.05; });
    }
    (lib.viewPlanets || []).forEach((p, i) => { p.planet.rotation.y += dt * (0.06 + i * 0.03); });
    (lib.books || []).forEach((b, i) => {
      b.position.y = 1.9 + Math.sin(t * 1.1 + i * 1.8) * 0.12;
      b.rotation.y = -0.15 * Math.sign(b.position.x) + Math.sin(t * 0.6 + i) * 0.15;
      if (b.userData.gems) b.userData.gems.rotation.y += dt * 1.2;
    });
    /* outdoor holo */
    if (locations.outdoor.userData.holo) {
      const h = locations.outdoor.userData.holo;
      h.rotation.y += dt * 0.4; h.rotation.x += dt * 0.2;
      h.position.y = 1.9 + Math.sin(t * 1.4) * 0.08;
    }
    /* observatory: slow dome stars + telescope sway */
    const obs = locations.observatory;
    if (obs) {
      if (obs.userData.domeStars) obs.userData.domeStars.rotation.y += dt * 0.02;
            if (obs.userData.tube) obs.userData.tube.rotation.x = 0.72 + Math.sin(t * 0.4) * 0.03;
    }
    /* mosque: chandelier crystals twinkle */
    const mq = locations.mosque;
    if (mq && mq.userData.chandelier) {
      mq.userData.chandelier.crystals.forEach((c, i) => {
        c.rotation.y += dt * 0.6;
        const s = 1 + Math.sin(t * 2 + i * 0.7) * 0.18;
        c.scale.set(s, s, s);
      });
    }
    /* galaxy gallery: slow diorama spin */
    const gal = locations.galaxy?.userData;
    if (gal?.spinners) gal.spinners.forEach((s) => { s.obj.rotation.y += dt * s.speed; });
    /* moon */
    if (locations.moon.userData.earth) locations.moon.userData.earth.rotation.y += dt * 0.02;
    (locations.moon.userData.meteors || []).forEach((m, i) => {
      m.rotation.y += dt * 0.3;
      if (m.userData.glow) m.userData.glow.rotation.y -= dt;
    });
    /* atom */
    const atom = locations.story_atom.userData;
    (atom.orbits || []).forEach((o, i) => { o.orbit.rotation.y += dt * o.speed; o.orbit.rotation.z += dt * o.speed * 0.4; });
    (atom.glyphs || []).forEach((gl, i) => { gl.rotation.z += dt * 0.3; gl.position.y = 1.4 + Math.sin(t * 0.9 + i) * 0.6; });
    /* aurora ribbons sway */
    const aur = locations.aurora;
    if (aur && aur.userData.ribbons) aur.userData.ribbons.forEach((r, i) => { r.rotation.z = Math.sin(t * 0.18 + i * 1.7) * 0.08; r.material.opacity = 0.28 + Math.sin(t * 0.3 + i) * 0.1; });
    /* penanda arah misi: tampil hanya di langkah berikutnya, naik-turun pelan */
    if (aur && aur.userData.missionMarkers) {
      const nextId = aur.userData.missionNext;
      Object.entries(aur.userData.missionMarkers).forEach(([id, mk]) => {
        mk.visible = id === nextId;
        if (mk.visible) {
          mk.position.y = mk.userData.baseY + Math.sin(t * 1.6 + mk.userData.phase) * 0.35;
          mk.rotation.y += dt * 0.8;
        }
      });
    }
    /* city markers pulse via emissive shared materials - fine */
  }

  return { root, locations, sky, update, nebulaTex };
}
