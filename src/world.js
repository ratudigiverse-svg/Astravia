/* ASTRAVIA world builders: city, library interior, Moon, story worlds. */
import { THREE, glowTexture, starTexture, nebulaTexture, marbleTexture, labelSprite } from './core.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.08, ...extra });
const glowMat = (color, i = 0.7) => new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: i, roughness: 0.3, metalness: 0.15 });
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const cyl = (rt, rb, h, mat, seg = 20) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);

function addLights(scene, warm = true) {
  scene.add(new THREE.HemisphereLight('#A9B8E8', '#241B38', 0.85));
  const dir = new THREE.DirectionalLight(warm ? '#FFE7C2' : '#DCE7FF', 1.3);
  dir.position.set(24, 38, 22);
  scene.add(dir);
  const back = new THREE.DirectionalLight('#8F7BD6', 0.45);
  back.position.set(-26, 18, -30);
  scene.add(back);
}

export function addSky(scene, { radius = 280, count = 1500, nebula = true } = {}) {
  const g = new THREE.Group();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [new THREE.Color('#FFFFFF'), new THREE.Color('#DCD2FF'), new THREE.Color('#FFE9C0'), new THREE.Color('#A9C3DA')];
  for (let i = 0; i < count; i++) {
    const r = radius * (0.72 + Math.random() * 0.28);
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.9 + 6;
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({
    size: 1.5, map: starTexture(), vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, sizeAttenuation: true, fog: false, blending: THREE.AdditiveBlending
  })));
  if (nebula) {
    const cols = ['#6D4E9E', '#E4A6C4', '#3E5C9E'];
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: nebulaTexture(cols, i + 1), transparent: true, opacity: 0.42,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      }));
      const a = (i / 4) * Math.PI * 2 + 0.6;
      sp.position.set(Math.cos(a) * radius * 0.6, 60 + i * 22, Math.sin(a) * radius * 0.6);
      sp.scale.setScalar(150 + i * 26);
      g.add(sp);
    }
  }
  scene.add(g);
  return g;
}

export function makePlanet({ color = '#C9A87C', radius = 2, x = 0, y = 5, z = -30, rings = false, ringColor = '#D9C7A0', segments = 28 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, emissive: new THREE.Color(color), emissiveIntensity: 0.12 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, segments), mat);
  g.add(ball);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.scale.setScalar(radius * 4.2);
  g.add(glow);
  if (rings) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.75, radius * 0.075, 6, 60),
      new THREE.MeshStandardMaterial({ color: ringColor, roughness: 0.5, metalness: 0.3, transparent: true, opacity: 0.85 }));
    ring.rotation.x = Math.PI / 2.35;
    g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 2.1, radius * 0.035, 6, 60),
      new THREE.MeshStandardMaterial({ color: '#F4E9D0', roughness: 0.5, transparent: true, opacity: 0.6 }));
    ring2.rotation.x = Math.PI / 2.35;
    g.add(ring2);
  }
  g.userData.spin = ball;
  return g;
}

function pad(x, z, color = '#D9B26E', r = 1.15) {
  const g = new THREE.Group();
  g.position.set(x, 0.03, z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.7, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.1, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  disc.rotation.x = -Math.PI / 2;
  g.add(disc);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(r * 3);
  glow.position.y = 0.15;
  g.add(glow);
  return g;
}

function sign(text, y = 6, scale = 2.4, color = '#F3E3C0') {
  const s = labelSprite(text, { color, bg: 'rgba(10,15,30,.55)', border: 'rgba(217,178,110,.6)', fontSize: 44 });
  s.scale.multiplyScalar(scale);
  s.position.y = y;
  return s;
}

function tree(x, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = cyl(0.16 * s, 0.24 * s, 2.2 * s, std('#5B4A3E', { roughness: 0.9 }), 8);
  trunk.position.y = 1.1 * s;
  g.add(trunk);
  const foliageMat = std('#3E6B63', { roughness: 0.85, emissive: new THREE.Color('#2C5C58'), emissiveIntensity: 0.25 });
  [[0, 2.6, 0, 1.15], [0.6, 3.2, 0.3, 0.85], [-0.55, 3.1, -0.35, 0.8], [0.1, 3.8, -0.1, 0.65]].forEach(([x2, y2, z2, r2]) => {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(r2 * s, 10, 8), foliageMat);
    blob.position.set(x2 * s, y2 * s, z2 * s);
    g.add(blob);
  });
  return g;
}

/* =====================================================================
   CITY
   ===================================================================== */
export function createCity() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0B1124');
  scene.fog = new THREE.FogExp2('#0B1124', 0.0075);
  addLights(scene);
  const sky = addSky(scene, { radius: 320, count: 1700 });
  const camPlanet = makePlanet({ color: '#8C7BC4', radius: 8, x: -90, y: 78, z: -150, rings: true });
  scene.add(camPlanet);

  // plazas & ground
  const ground = new THREE.Mesh(new THREE.CircleGeometry(130, 72), std('#19223D', { roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const marble = marbleTexture('#E9E2D4', '#BCB2A0');
  marble.repeat.set(6, 6);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(27, 27, 0.3, 72), std('#26304F', { roughness: 0.3, metalness: 0.5 }));
  plaza.position.y = 0.15;
  scene.add(plaza);
  [8.5, 12.5, 19, 24.5].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.22, 80), glowMat('#D9B26E', r > 15 ? 0.8 : 0.45));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.32;
    scene.add(ring);
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const strip = box(0.08, 0.03, 16, glowMat('#D9B26E', 0.16));
    strip.position.set(Math.cos(a) * 16.6, 0.33, Math.sin(a) * 16.6);
    strip.rotation.y = Math.PI / 2 - a;
    scene.add(strip);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const px = Math.cos(a) * 12.2, pz = Math.sin(a) * 12.2;
    const pot = cyl(0.5, 0.62, 0.85, std('#3A4668', { roughness: 0.45, metalness: 0.35 }), 12);
    pot.position.set(px, 0.45, pz); scene.add(pot);
    const bloomMat = new THREE.MeshStandardMaterial({
      color: i % 2 ? '#9FD3C7' : '#C6B2E6', emissive: new THREE.Color(i % 2 ? '#63B9A6' : '#8F7BD6'),
      emissiveIntensity: 0.8, roughness: 0.4
    });
    const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), bloomMat);
    bloom.position.set(px, 1.15, pz); scene.add(bloom);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: i % 2 ? '#9FD3C7' : '#C6B2E6', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(2.2); glow.position.set(px, 1.2, pz); scene.add(glow);
  }

  // paths
  const pathMat = std('#283252', { roughness: 0.7, metalness: 0.15 });
  [[0, -33, 8, 22], [0, 34, 8, 14], [-32, 12, 26, 7], [32, 12, 26, 7]].forEach(([x, z, w, d]) => {
    const p = box(w, 0.18, d, pathMat);
    p.position.set(x, 0.25, z);
    scene.add(p);
  });

  // central cosmic fountain
  const fountain = new THREE.Group();
  fountain.position.set(0, 0, 0);
  const basin = cyl(5.4, 5.8, 0.9, std('#DFD6C6', { roughness: 0.5, metalness: 0.2 }), 40);
  basin.position.y = 0.45; fountain.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(5.1, 40), new THREE.MeshStandardMaterial({ color: '#5E7CA8', roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.8 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.9; fountain.add(water);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), glowMat('#C6B2E6', 0.9));
  orb.position.y = 2.6; fountain.add(orb);
  const orbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#C6B2E6', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  orbGlow.scale.setScalar(8); orbGlow.position.y = 2.6; fountain.add(orbGlow);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1 + i * 0.4, 0.035, 6, 48), glowMat(i === 1 ? '#D9B26E' : '#A9C3DA', 0.9));
    ring.position.y = 2.6; ring.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0);
    fountain.add(ring);
    fountain.userData['ring' + i] = ring;
  }
  scene.add(fountain);

  // ---------------- LIBRARY LANDMARK ----------------
  const lib = new THREE.Group();
  lib.position.set(0, 0, -40);
  const stone = std('#EDE6D8', { roughness: 0.55, metalness: 0.1 });
  const gold = std('#D9B26E', { roughness: 0.3, metalness: 0.75, emissive: new THREE.Color('#8A6A2A'), emissiveIntensity: 0.25 });
  const base = box(30, 15, 20, stone); base.position.y = 7.5; lib.add(base);
  const plinth = box(32, 1.2, 22, std('#D7CBB6', { roughness: 0.6 })); plinth.position.y = 0.6; lib.add(plinth);
  const cornice = box(31, 0.45, 20.6, gold); cornice.position.y = 14.2; lib.add(cornice);
  const band = box(30.6, 0.2, 20.3, glowMat('#D9B26E', 0.5)); band.position.y = 10.6; lib.add(band);
  for (let i = -2; i <= 2; i++) {
    for (let j = 0; j < 2; j++) {
      const win = box(2.6, 1.8, 0.2, glowMat('#FFE6B8', 0.55));
      win.position.set(i * 5.2, 8.6 + j * 2.6, 10.06);
      lib.add(win);
    }
  }
  [-14.8, 14.8].forEach((sx) => {
    const up = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD9A0', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    up.scale.set(6, 14, 1); up.position.set(sx, 7, 11.5); lib.add(up);
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), std('#E7DFCE', { roughness: 0.4, metalness: 0.25 }));
  dome.position.y = 15; lib.add(dome);
  const domeGlow = new THREE.Mesh(new THREE.SphereGeometry(9.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#D9B26E', transparent: true, opacity: 0.08, side: THREE.BackSide }));
  domeGlow.position.y = 15; lib.add(domeGlow);
  const spire = cyl(0.12, 0.5, 3.6, gold, 8); spire.position.y = 24.5; lib.add(spire);
  const star = labelSprite('✦', { fontSize: 90, bg: 'rgba(0,0,0,0)', border: 'rgba(0,0,0,0)', color: '#FFE9B8' });
  star.scale.multiplyScalar(2.6); star.position.y = 27.4; lib.add(star);
  // front columns + entrance
  for (let i = -4; i <= 4; i++) {
    if (Math.abs(i) < 2) continue;
    const col = cyl(0.62, 0.72, 11, std('#F5EFE4', { roughness: 0.45, metalness: 0.15 }), 14);
    col.position.set(i * 3.1, 6.4, 10.2);
    lib.add(col);
    const cap = box(1.9, 0.5, 1.9, gold); cap.position.set(i * 3.1, 12.1, 10.2); lib.add(cap);
    const foot = box(1.9, 0.4, 1.9, gold); foot.position.set(i * 3.1, 0.95, 10.2); lib.add(foot);
  }
  const doorway = box(6, 8.5, 1, new THREE.MeshStandardMaterial({ color: '#3A3A68', roughness: 0.2, metalness: 0.6, emissive: new THREE.Color('#6D4E9E'), emissiveIntensity: 0.55 }));
  doorway.position.set(0, 5.6, 10.15); lib.add(doorway);
  const doorLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#C6B2E6', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  doorLight.scale.setScalar(10); doorLight.position.set(0, 5.6, 11); lib.add(doorLight);
  // window strips
  for (let i = -3; i <= 3; i++) {
    if (Math.abs(i) < 2) continue;
    const w = box(1.6, 6, 0.3, glowMat('#FFE6B8', 0.55));
    w.position.set(i * 3.1, 5, 10.1); lib.add(w);
  }
  for (let i = 0; i < 4; i++) {
    const step = box(9 - i * 0.6, 0.35, 1.4, std('#E2D8C6', { roughness: 0.6 }));
    step.position.set(0, 0.2 + i * 0.32, 13 + i * 1.2);
    lib.add(step);
  }
  const libSign = sign('ELEGANT GALAXY LIBRARY', 13.6, 1.7);
  libSign.position.z = 11;
  lib.add(libSign);
  scene.add(lib);

  // ---------------- CAFE ----------------
  const cafe = new THREE.Group();
  cafe.position.set(-38, 0, 16);
  const cafeBody = box(16, 6.4, 12, std('#F3E7D6', { roughness: 0.65 }));
  cafeBody.position.y = 3.2; cafe.add(cafeBody);
  const cafeGlass = box(12, 3.4, 0.2, new THREE.MeshStandardMaterial({ color: '#BFD6E8', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.55, emissive: new THREE.Color('#FFD9A0'), emissiveIntensity: 0.35 }));
  cafeGlass.position.set(0, 2.8, 6.1); cafe.add(cafeGlass);
  const awning = box(15, 0.24, 3.2, std('#D9A9AE', { roughness: 0.75 }));
  awning.position.set(0, 5.3, 7.2); awning.rotation.x = -0.12; cafe.add(awning);
  for (let i = 0; i < 8; i++) {
    const stripe = box(0.7, 0.26, 3.3, std('#F7EFE2'));
    stripe.position.set(-6.6 + i * 1.9, 5.33, 7.2); stripe.rotation.x = -0.12; cafe.add(stripe);
  }
  const cafeSign = sign('COZY CAFÉ', 7.3, 1.25, '#FFE8C6');
  cafeSign.position.z = 6.4; cafe.add(cafeSign);
  const counter = box(7, 1.1, 1.4, std('#8C6A4A', { roughness: 0.5 })); counter.position.set(0, 0.55, 7.6); cafe.add(counter);
  const counterTop = box(7.2, 0.14, 1.55, std('#EFE4D0', { roughness: 0.3, metalness: 0.2 })); counterTop.position.set(0, 1.16, 7.6); cafe.add(counterTop);
  const warm = new THREE.PointLight('#FFCE92', 22, 18, 2);
  warm.position.set(-38, 4, 22); scene.add(warm);
  const lampCafe = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD7A0', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
  lampCafe.scale.setScalar(4); lampCafe.position.set(-38, 4.4, 23); scene.add(lampCafe);
  // cafe terrace
  [[-31, 20], [-28, 16]].forEach(([x, z], i) => {
    const t = cyl(1.1, 1.1, 0.12, std('#EFE4D0', { roughness: 0.4 }), 18);
    t.position.set(x, 0.95, z); cafe.add(t.clone ? t : t);
    const leg = cyl(0.12, 0.12, 0.95, std('#6C5B4A'), 8); leg.position.set(x, 0.48, z); cafe.add(leg);
    for (let k = 0; k < 2; k++) {
      const chair = box(0.8, 0.1, 0.8, std('#D7C6AE'));
      chair.position.set(x + (k ? 1.5 : -1.5), 0.55, z); cafe.add(chair);
      const back = box(0.8, 0.9, 0.1, std('#D7C6AE'));
      back.position.set(x + (k ? 1.5 : -1.5), 1, z); cafe.add(back);
    }
  });
  scene.add(cafe);

  // ---------------- MALL ----------------
  const mall = new THREE.Group();
  mall.position.set(38, 0, 15);
  const mallBody = box(20, 10, 14, std('#E7EEF6', { roughness: 0.25, metalness: 0.25, transparent: true, opacity: 0.94 }));
  mallBody.position.y = 5; mall.add(mallBody);
  const mallFrame = std('#C6B2E6', { metalness: 0.5, roughness: 0.35 });
  for (let i = -2; i <= 2; i++) {
    const fin = box(0.35, 10.4, 14.2, mallFrame);
    fin.position.set(i * 4.4, 5, 0); mall.add(fin);
  }
  const mallBand = box(20.4, 0.4, 14.4, glowMat('#E4A6C4', 0.8));
  mallBand.position.y = 9.9; mall.add(mallBand);
  const mallBand2 = box(20.4, 0.3, 14.4, glowMat('#D9B26E', 0.7));
  mallBand2.position.y = 0.4; mall.add(mallBand2);
  const mallSign = sign('MINI MALL · FASHION', 8.6, 1.5, '#FFE8F2');
  mallSign.position.set(0, 8.6, 7.2); mall.add(mallSign);
  const entry = box(6, 6, 0.4, new THREE.MeshStandardMaterial({ color: '#4B3A78', emissive: new THREE.Color('#C6B2E6'), emissiveIntensity: 0.4, roughness: 0.2 }));
  entry.position.set(0, 3, 7.1); mall.add(entry);
  const shopGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#E4A6C4', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  shopGlow.scale.setScalar(12); shopGlow.position.set(0, 3, 8); mall.add(shopGlow);
  scene.add(mall);

  // ---------------- OUTDOOR LEARNING GAZEBO ----------------
  const gaz = new THREE.Group();
  gaz.position.set(0, 0, 42);
  const deck = cyl(7.4, 7.6, 0.5, std('#EFE7D8', { roughness: 0.55 }), 32);
  deck.position.y = 0.25; gaz.add(deck);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#BFD6E8', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide });
  const gazDome = new THREE.Mesh(new THREE.SphereGeometry(7, 26, 16, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
  gazDome.position.y = 0.5; gaz.add(gazDome);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = cyl(0.16, 0.2, 4.6, std('#D9B26E', { metalness: 0.6, roughness: 0.35 }), 10);
    col.position.set(Math.cos(a) * 6.6, 2.8, Math.sin(a) * 6.6);
    gaz.add(col);
  }
  const ringG = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.1, 8, 32), glowMat('#D9B26E', 0.9));
  ringG.rotation.x = Math.PI / 2; ringG.position.y = 5.05; gaz.add(ringG);
  const screen = box(4.6, 2.6, 0.16, new THREE.MeshStandardMaterial({ color: '#20304F', emissive: new THREE.Color('#7FB4D8'), emissiveIntensity: 0.75, roughness: 0.2 }));
  screen.position.set(0, 3.2, -5.4); gaz.add(screen);
  const scr = labelSprite('ASTRAVIA · LEARN', { color: '#F0FBFF', bg: 'rgba(20,40,70,.6)', fontSize: 44 });
  scr.scale.multiplyScalar(2.2); scr.position.set(0, 3.2, -5.2); gaz.add(scr);
  // discussion sofas
  [[-3, 0], [3, 0]].forEach(([x, z]) => {
    const sofa = box(3.4, 0.6, 1.3, std('#C6B2E6', { roughness: 0.8 }));
    sofa.position.set(x, 0.75, z + 3.4); gaz.add(sofa);
    const back = box(3.4, 1.1, 0.3, std('#C6B2E6', { roughness: 0.8 }));
    back.position.set(x, 1.3, z + 4.05); gaz.add(back);
  });
  scene.add(gaz);

  // street lamps
  const lampPositions = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.32;
    const x = Math.cos(a) * 30, z = Math.sin(a) * 30;
    if (Math.abs(x) < 8 && z > 16) continue; // keep the spawn view clean
    lampPositions.push([x, z]);
    const pole = cyl(0.09, 0.13, 5.2, std('#6E6183', { metalness: 0.5, roughness: 0.4 }), 8);
    pole.position.set(x, 2.6, z); scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), glowMat('#FFE2AE', 1.2));
    bulb.position.set(x, 5.3, z); scene.add(bulb);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFE0A8', transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(2.6); gl.position.set(x, 5.3, z); scene.add(gl);
  }

  // gardens
  [[-18, 26], [18, 26], [-24, -6], [24, -8], [-12, -18], [14, -16], [-46, -8], [46, -6], [8, 54], [-8, 54]].forEach(([x, z], i) => {
    scene.add(tree(x, z, 0.9 + (i % 3) * 0.14));
  });
  [[-16, 22], [16, 22], [-23, 0], [23, 0]].forEach(([x, z]) => {
    const bench = box(2.6, 0.18, 0.7, std('#B99C7C', { roughness: 0.7 }));
    bench.position.set(x, 0.75, z); scene.add(bench);
    const back = box(2.6, 0.6, 0.14, std('#B99C7C', { roughness: 0.7 }));
    back.position.set(x, 1.1, z + 0.3); scene.add(back);
    [-1, 1].forEach((s) => {
      const l = box(0.16, 0.75, 0.16, std('#6B5847')); l.position.set(x + s, 0.4, z); scene.add(l);
    });
  });

  // floating crystals
  const crystals = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshStandardMaterial({
      color: i % 2 ? '#C6B2E6' : '#A9C3DA', emissive: new THREE.Color(i % 2 ? '#6D4E9E' : '#5D87B8'),
      emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.35, transparent: true, opacity: 0.9
    }));
    c.position.set(Math.cos(a) * 44, 13 + (i % 3) * 3, Math.sin(a) * 44);
    c.rotation.set(0.4, a, 0.2);
    c.userData.base = c.position.y;
    c.userData.phase = i;
    scene.add(c);
    crystals.push(c);
  }

  // particle dust
  const dustGeo = new THREE.BufferGeometry();
  const dustCount = 420;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 110;
    dustPos[i * 3 + 1] = Math.random() * 22 + 0.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    map: glowTexture(), size: 0.35, color: '#E8D7FF', transparent: true, opacity: 0.45,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  scene.add(dust);

  scene.add(pad(0, -28.4, '#C6B2E6', 2.2));
  scene.add(pad(-32, 22.5, '#FFD9A0', 1.5));
  scene.add(pad(32, 22.6, '#E4A6C4', 1.5));
  scene.add(pad(0, 33.4, '#A9C3DA', 1.6));

  const interactables = [
    { id: 'library-door', label: 'Masuk Elegant Galaxy Library', pos: V3(0, 0, -28.4), radius: 3.2, use: () => {} },
    { id: 'cafe-counter', label: 'Cozy Café — pesan & bekerja', pos: V3(-32, 0, 22.5), radius: 3.2, use: () => {} },
    { id: 'mall-entry', label: 'Mini Mall & Fashion Store', pos: V3(32, 0, 22.6), radius: 3.4, use: () => {} },
    { id: 'gazebo', label: 'Outdoor Learning Space', pos: V3(0, 0, 33.4), radius: 3, use: () => {} },
    { id: 'fountain', label: 'Air Mancur Kosmik ASTRAVIA', pos: V3(0, 0, 6.4), radius: 2.6, use: () => {} }
  ];

  return {
    id: 'city',
    scene, spawn: { x: 0, z: 20 },
    spawns: { city: { x: 0, z: 20 }, library: { x: 0, z: -26 }, cafe: { x: -30, z: 24.5 }, mall: { x: 30, z: 24.5 }, gazebo: { x: 0, z: 33.4 } },
    bounds: { type: 'circle', r: 62 },
    blockers: [
      { x: -38, z: 16, hw: 8.4, hd: 5.9 },
      { x: 38, z: 15, hw: 10.4, hd: 7.2 },
      { x: 0, z: -40, hw: 16, hd: 11.5 },
      { x: 0, z: 42, hw: 6.2, hd: 6.2 }
    ],
    npcPaths: [
      [{ x: -14, z: 20 }, { x: -22, z: 6 }, { x: -8, z: -14 }, { x: 12, z: -12 }, { x: 18, z: 8 }],
      [{ x: 20, z: 24 }, { x: 8, z: 12 }, { x: -6, z: 20 }, { x: 0, z: 32 }],
      [{ x: -2, z: -20 }, { x: 6, z: -22 }, { x: 10, z: -10 }]
    ],
    guides: [
      { x: -14, z: 20 }, { x: 20, z: 24 }, { x: -2, z: -20 }
    ],
    interactables,
    clickables: [],
    update(dt, t) {
      orb.rotation.y += dt * 0.5; orb.rotation.x += dt * 0.2;
      fountain.userData.ring0.rotation.z += dt * 0.4;
      fountain.userData.ring1.rotation.y += dt * 0.55;
      fountain.userData.ring2.rotation.x += dt * 0.3;
      orbGlow.material.opacity = 0.55 + Math.sin(t * 1.7) * 0.15;
      crystals.forEach((c) => {
        c.position.y = c.userData.base + Math.sin(t * 0.8 + c.userData.phase) * 1.2;
        c.rotation.y += dt * 0.25;
      });
      sky.rotation.y += dt * 0.005;
      dust.rotation.y += dt * 0.01;
      camPlanet.rotation.y += dt * 0.02;
    }
  };
}

/* =====================================================================
   LIBRARY INTERIOR
   ===================================================================== */
export function createLibrary() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0E1226');
  scene.fog = new THREE.FogExp2('#0E1226', 0.009);
  addLights(scene);

  const marble = marbleTexture('#EFE9DC', '#BFB4A0');
  marble.repeat.set(9, 7);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), std('#F2ECDF', { map: marble, roughness: 0.22, metalness: 0.3 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const gold = std('#D9B26E', { metalness: 0.75, roughness: 0.28, emissive: new THREE.Color('#7A5A22'), emissiveIntensity: 0.2 });
  const cream = std('#F1E8D8', { roughness: 0.55 });
  const wood = std('#7A5C42', { roughness: 0.6 });

  // ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), std('#161C33', { roughness: 0.9 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 13;
  scene.add(ceiling);
  for (let i = -3; i <= 3; i++) {
    const beam = box(0.3, 0.5, 30, std('#2A3050'));
    beam.position.set(i * 6, 12.7, 0); scene.add(beam);
    const strip = box(0.14, 0.08, 24, glowMat('#F2D9A8', 0.8));
    strip.position.set(i * 6, 12.5, 0); scene.add(strip);
  }

  // walls with a huge cosmic window at the back
  const wallMat = std('#E9E0CE', { roughness: 0.7 });
  const backZ = -14.8;
  const wallL = box(8, 13, 1, wallMat); wallL.position.set(-17.5, 6.5, backZ); scene.add(wallL);
  const wallR = box(8, 13, 1, wallMat); wallR.position.set(17.5, 6.5, backZ); scene.add(wallR);
  const wallTop = box(26, 2.3, 1, wallMat); wallTop.position.set(0, 11.9, backZ); scene.add(wallTop);
  const sill = box(26, 0.55, 1.2, std('#DED2BC')); sill.position.set(0, 0.28, backZ); scene.add(sill);
  const sideL = box(1, 13, 30, wallMat); sideL.position.set(-22, 6.5, 0); scene.add(sideL);
  const sideR = box(1, 13, 30, wallMat); sideR.position.set(22, 6.5, 0); scene.add(sideR);
  const frontL = box(10, 13, 1, wallMat); frontL.position.set(-17, 6.5, 15); scene.add(frontL);
  const frontR = box(10, 13, 1, wallMat); frontR.position.set(17, 6.5, 15); scene.add(frontR);
  const frontTop = box(24, 5, 1, wallMat); frontTop.position.set(0, 10.5, 15); scene.add(frontTop);
  const doorway = box(6, 8, 1, new THREE.MeshStandardMaterial({ color: '#2A3158', emissive: new THREE.Color('#8F7BD6'), emissiveIntensity: 0.35, roughness: 0.3 }));
  doorway.position.set(0, 4, 15); scene.add(doorway);
  const doorSign = sign('KELUAR · KOTA', 8.8, 0.9, '#E8DDFF');
  doorSign.position.set(0, 8.8, 14.4); scene.add(doorSign);

  // window frame + glass
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(26, 11), new THREE.MeshStandardMaterial({ color: '#9FB8D6', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide }));
  glass.position.set(0, 6, backZ + 0.02);
  glass.material.opacity = 0.055;
  glass.raycast = () => {};
  scene.add(glass);
  for (let i = -5; i <= 5; i++) {
    const mullion = box(0.22, 11, 0.3, gold);
    mullion.position.set(i * 2.6, 6, backZ + 0.15); scene.add(mullion);
  }
  [3.4, 7.2, 10.4].forEach((y) => {
    const hbar = box(26, 0.18, 0.3, gold);
    hbar.position.set(0, y, backZ + 0.15); scene.add(hbar);
  });

  // cosmic view
  const cosmos = new THREE.Group();
  cosmos.position.set(0, 0, -22);
  scene.add(cosmos);
  const sky = addSky(cosmos, { radius: 150, count: 1100 });
  // spiral galaxy
  const galaxyCount = 2600;
  const gp = new Float32Array(galaxyCount * 3);
  const gc = new Float32Array(galaxyCount * 3);
  const cCore = new THREE.Color('#FFE9C0'), cArm = new THREE.Color('#A88BD8'), cArm2 = new THREE.Color('#E4A6C4');
  for (let i = 0; i < galaxyCount; i++) {
    const arm = i % 3;
    const t = Math.pow(Math.random(), 0.65) * 4.4;
    const angle = t * 2.4 + arm * (Math.PI * 2 / 3) + (Math.random() - 0.5) * 0.55;
    const spread = 0.35 + t * 0.24;
    gp[i * 3] = Math.cos(angle) * t * 2.5 + (Math.random() - 0.5) * spread * 2.0;
    gp[i * 3 + 1] = 7.4 + (Math.random() - 0.5) * spread * 1.4 - t * 0.22;
    gp[i * 3 + 2] = Math.sin(angle) * t * 2.5 + (Math.random() - 0.5) * spread * 2.0;
    const c = t < 1 ? cCore : (Math.random() > 0.55 ? cArm : cArm2);
    gc[i * 3] = c.r; gc[i * 3 + 1] = c.g; gc[i * 3 + 2] = c.b;
  }
  const galaxyGeo = new THREE.BufferGeometry();
  galaxyGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  galaxyGeo.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const galaxy = new THREE.Points(galaxyGeo, new THREE.PointsMaterial({
    size: 0.38, map: starTexture(), vertexColors: true, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false
  }));
  cosmos.add(galaxy);
  // nebula clouds
  [[-15, 10, -26, 46, '#6D4E9E'], [13, 13, -34, 50, '#E4A6C4'], [-6, 7, -40, 38, '#3E5C9E']].forEach(([x, y, z, s, c]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: nebulaTexture([c, '#C6B2E6', '#F4EFE6'], Math.floor(x + 20)),
      transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    sp.position.set(x, y, z); sp.scale.setScalar(s); cosmos.add(sp);
  });
  // planets
  const p1 = makePlanet({ color: '#C9A87C', radius: 3.4, x: -13, y: 9, z: -32, rings: true });
  const p2 = makePlanet({ color: '#8C6FA8', radius: 1.9, x: 12, y: 5.2, z: -27 });
  const p3 = makePlanet({ color: '#7FA9C9', radius: 5.2, x: 9, y: 14.5, z: -48 });
  const moon = makePlanet({ color: '#D8D4CA', radius: 1.2, x: -6, y: 3.6, z: -24 });
  [p1, p2, p3, moon].forEach((p) => cosmos.add(p));
  // shooting star
  const meteor = new THREE.Group();
  const mHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glowMat('#FFF2CE', 1.4));
  meteor.add(mHead);
  const trailMat = new THREE.MeshBasicMaterial({ color: '#FFE9C0', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.18), trailMat);
  trail.position.x = 2.3; meteor.add(trail);
  meteor.position.set(-20, 17, -30);
  cosmos.add(meteor);
  let meteorT = 6;
  // wish stars group
  const wishGroup = new THREE.Group();
  cosmos.add(wishGroup);

  // two floors: gallery balcony with railing
  const balconyMat = std('#EFE6D4', { roughness: 0.55, metalness: 0.12 });
  const balcR = box(6, 0.5, 28, balconyMat); balcR.position.set(18.8, 6.2, 0); scene.add(balcR);
  const balcL = box(6, 0.5, 28, balconyMat); balcL.position.set(-18.8, 6.2, 0); scene.add(balcL);
  for (const side of [-1, 1]) {
    const rail = box(6, 1.3, 0.16, new THREE.MeshStandardMaterial({ color: '#E4D4B4', transparent: true, opacity: 0.55, roughness: 0.3, metalness: 0.4 }));
    rail.position.set(side * 16.4, 7, -13.9); scene.add(rail);
    const railGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.25, 6);
    for (let i = 0; i < 28; i++) {
      const post = new THREE.Mesh(railGeo, gold);
      post.position.set(side * 16.4, 6.9, -13.5 + i); scene.add(post);
    }
    const handrail = cyl(0.07, 0.07, 28, gold, 8);
    handrail.rotation.x = Math.PI / 2;
    handrail.position.set(side * 16.4, 7.5, 0); scene.add(handrail);
    // bookshelves on balcony
    for (let i = 0; i < 3; i++) {
      const shelf = makeBookshelf(5.6, 4.2, 0.9, side);
      shelf.position.set(side * 20.6, 8.6, -8 + i * 8);
      shelf.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(shelf);
    }
  }

  // curved staircase to the balcony
  const stairMat = std('#EFE6D4', { roughness: 0.4, metalness: 0.15 });
  const stairGold = glowMat('#D9B26E', 0.45);
  const stepCount = 18;
  const C = { x: 8, z: 4 };
  for (let i = 0; i < stepCount; i++) {
    const a = (-20 + (i / stepCount) * 92) * (Math.PI / 180);
    const r = 8;
    const x = C.x + Math.cos(a) * r;
    const z = C.z + Math.sin(a) * r;
    const step = box(2.6, 0.34, 0.86, stairMat);
    step.position.set(x, 0.17 + i * 0.335, z);
    step.rotation.y = -(a + Math.PI / 2);
    scene.add(step);
    if (i % 3 === 0) {
      const lip = box(2.66, 0.07, 0.9, stairGold);
      lip.position.set(x, 0.36 + i * 0.335, z);
      lip.rotation.y = step.rotation.y;
      scene.add(lip);
    }
  }
  // stair curve railing
  for (let i = 0; i < stepCount; i += 2) {
    const a = (-20 + (i / stepCount) * 92) * (Math.PI / 180);
    const x = C.x + Math.cos(a) * 8, z = C.z + Math.sin(a) * 8;
    const nx = Math.cos(a + 0.4) * 8, nz = Math.sin(a + 0.4) * 8;
    const post = cyl(0.05, 0.05, 1.1, gold, 6);
    post.position.set(C.x + nx, 0.75 + i * 0.335, C.z + nz);
    scene.add(post);
    if (i + 2 < stepCount) {
      const a2 = (-20 + ((i + 2) / stepCount) * 92) * (Math.PI / 180);
      const nx2 = Math.cos(a2 + 0.4) * 8, nz2 = Math.sin(a2 + 0.4) * 8;
      const len = Math.hypot(nx2 - nx, nz2 - nz);
      const bar = cyl(0.055, 0.055, len, gold, 6);
      bar.position.set(C.x + (nx + nx2) / 2, 1.3 + i * 0.335 + 0.335, C.z + (nz + nz2) / 2);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -Math.atan2(nz2 - nz, nx2 - nx);
      bar.rotateX(Math.PI / 2);
      scene.add(bar);
    }
  }

  // tall bookshelves on ground floor
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const shelf = makeBookshelf(6, 7.4, 1.1, side);
      shelf.position.set(side * 20.7, 3.7, -11 + i * 7.2);
      shelf.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(shelf);
    }
  }
  for (let i = 0; i < 2; i++) {
    const shelf = makeBookshelf(5.4, 7.4, 1.1, -1);
    shelf.position.set(-10 + i * 20, 3.7, backZ + 1.4);
    scene.add(shelf);
  }

  // chandeliers
  makeChandelier(scene, -9, 9.2, 3);
  makeChandelier(scene, 9, 9.2, -3);
  const chLight = new THREE.PointLight('#FFDFB0', 30, 26, 2);
  chLight.position.set(0, 9, 2); scene.add(chLight);

  // reading area
  const tableMat = std('#8A6A4C', { roughness: 0.55 });
  [[-8, 7], [8, 9]].forEach(([x, z]) => {
    const top = cyl(1.15, 1.15, 0.14, std('#EFE3CC', { roughness: 0.3, metalness: 0.2 }), 22);
    top.position.set(x, 1.5, z); scene.add(top);
    const leg = cyl(0.14, 0.2, 1.5, of(gold, tableMat), 10);
    leg.position.set(x, 0.75, z); scene.add(leg);
    for (let k = 0; k < 2; k++) {
      const chair = box(0.85, 0.12, 0.85, std('#C6B2E6', { roughness: 0.75 }));
      chair.position.set(x + (k ? 1.7 : -1.7), 0.75, z); scene.add(chair);
      const back = box(0.85, 1, 0.12, std('#C6B2E6', { roughness: 0.75 }));
      back.position.set(x + (k ? 1.7 : -1.7), 1.2, z + 0.4); scene.add(back);
      const cl = cyl(0.07, 0.07, 0.7, gold, 6);
      [-1, 1].forEach((s2, idx) => {
        const clone = cl.clone();
        clone.position.set(x + (k ? 1.7 : -1.7) + (idx ? 0.3 : -0.3), 0.38, z + 0.3);
        scene.add(clone);
      });
    }
    // books on table
    const bk = box(0.5, 0.07, 0.35, std('#D9B26E'));
    bk.position.set(x + 0.3, 1.61, z + 0.2); bk.rotation.y = 0.4; scene.add(bk);
    const bk2 = box(0.44, 0.06, 0.3, std('#6D4E9E'));
    bk2.position.set(x + 0.24, 1.69, z + 0.16); bk2.rotation.y = 0.2; scene.add(bk2);
  });

  // sofas by the window
  const sofa = (x, z, rot) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rot;
    const base = box(4.4, 0.55, 1.6, std('#E9DFCE', { roughness: 0.9 }));
    base.position.y = 0.6; g.add(base);
    const back = box(4.4, 1.1, 0.35, std('#E9DFCE', { roughness: 0.9 }));
    back.position.set(0, 1.25, -0.62); g.add(back);
    [-1, 1].forEach((s) => {
      const arm = box(0.35, 0.75, 1.6, std('#DED2BE'));
      arm.position.set(s * 2.1, 0.9, 0); g.add(arm);
    });
    for (let i = 0; i < 3; i++) {
      const cush = box(1.2, 0.2, 1.3, std(i % 2 ? '#C6B2E6' : '#E4A6C4', { roughness: 0.95 }));
      cush.position.set(-1.3 + i * 1.3, 0.95, 0.05); g.add(cush);
    }
    scene.add(g);
    return g;
  };
  sofa(-13, -9, Math.PI);
  sofa(12, -9, Math.PI);
  sofa(-17, 3, Math.PI / 2);

  /* ---------- ZONE A: StarWish ---------- */
  const wishG = new THREE.Group();
  wishG.position.set(-14, 0, 6);
  wishG.rotation.y = 0.7;
  const wishDesk = box(2.6, 0.12, 1.3, std('#8A6A4C', { roughness: 0.5 }));
  wishDesk.position.y = 0.95; wishG.add(wishDesk);
  [-1, 1].forEach((s) => {
    const l = box(0.12, 0.95, 1.1, gold);
    l.position.set(s * 1.1, 0.47, 0); wishG.add(l);
  });
  const holo = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.15), new THREE.MeshBasicMaterial({
    color: '#C6B2E6', transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  }));
  holo.position.set(0, 1.62, 0.1);
  holo.rotation.x = -0.55;
  wishG.add(holo);
  const holoStar = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color: '#FFEAB8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  holoStar.scale.setScalar(0.7); holoStar.position.set(0, 1.8, -0.2); wishG.add(holoStar);
  const wishLabel = labelSprite('STARWISH CORNER', { color: '#F7E7BF', fontSize: 40, bg: 'rgba(20,26,48,.7)' });
  wishLabel.scale.multiplyScalar(0.78); wishLabel.position.set(0, 2.55, 0); wishG.add(wishLabel);
  scene.add(wishG);
  scene.add(pad(-14.6, 9.2, '#D9B26E', 1.6));

  /* ---------- ZONE B: AstroWalk ---------- */
  const astroG = new THREE.Group();
  astroG.position.set(13, 0, 8);
  const tripod = cyl(0.1, 0.16, 1.6, std('#463F58', { metalness: 0.5, roughness: 0.4 }), 8);
  tripod.position.y = 0.8; astroG.add(tripod);
  const tube = cyl(0.22, 0.3, 2.1, std('#E8DCC4', { roughness: 0.35, metalness: 0.45 }), 16);
  tube.rotation.z = -0.85; tube.rotation.x = 0.2;
  tube.position.set(-0.1, 2, 0);
  astroG.add(tube);
  const lens = cyl(0.32, 0.32, 0.1, glowMat('#A9C3DA', 0.9), 16);
  lens.rotation.z = -0.85; lens.rotation.x = 0.2;
  lens.position.set(0.72, 2.46, 0.2); astroG.add(lens);
  const scopeLabel = labelSprite('ASTROWALK', { color: '#DFF1FF', fontSize: 40, bg: 'rgba(20,26,48,.7)' });
  scopeLabel.scale.multiplyScalar(0.75); scopeLabel.position.set(0, 2.95, 0); astroG.add(scopeLabel);
  scene.add(astroG);
  scene.add(pad(13, 10.2, '#A9C3DA', 1.7));
  scene.add(pad(7, 6, '#C6B2E6', 2.1));

  /* ---------- ZONE C: Story Portal ---------- */
  const portalG = new THREE.Group();
  portalG.position.set(0, 0, -8.5);
  const bookDefs = [
    { id: 'peradaban', color: '#D9B26E', title: 'Sejarah Peradaban Dunia' },
    { id: 'atom', color: '#A9C3DA', title: 'Fabel Sains: Petualangan Atom' },
    { id: 'nusantara', color: '#E4A6C4', title: 'Misteri Nusantara' }
  ];
  const bookMeshes = [];
  bookDefs.forEach((b, i) => {
    const x = (i - 1) * 4.6;
    const ped = cyl(0.9, 1.15, 1.2, std('#E7DECD', { roughness: 0.4, metalness: 0.2 }), 18);
    ped.position.set(x, 0.6, 0); portalG.add(ped);
    const pedGlow = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 28), glowMat(b.color, 0.9));
    pedGlow.rotation.x = Math.PI / 2; pedGlow.position.set(x, 1.22, 0); portalG.add(pedGlow);
    const bookG = new THREE.Group();
    bookG.position.set(x, 2.42, 0);
    const pages = box(1.54, 2.12, 0.2, std('#FBF6E9', { roughness: 0.95 }));
    pages.rotation.x = -0.1;
    bookG.add(pages);
    const coverFront = box(1.62, 2.2, 0.07, std(b.color, { roughness: 0.5, metalness: 0.25 }));
    coverFront.rotation.x = -0.1; coverFront.position.z = 0.13;
    bookG.add(coverFront);
    const coverBack = coverFront.clone();
    coverBack.position.z = -0.13; bookG.add(coverBack);
    const spine = box(0.16, 2.2, 0.34, glowMat(b.color, 0.35));
    spine.position.set(-0.8, 0, 0); spine.rotation.x = -0.1; bookG.add(spine);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), glowMat('#F4E4C2', 0.9));
    emblem.position.set(0.1, 0.35, 0.2); emblem.scale.z = 0.4;
    bookG.add(emblem);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.022, 5, 44), glowMat(b.color, 0.65));
    orbit.rotation.x = Math.PI / 2.2; bookG.add(orbit);
    const title = labelSprite(b.title, { color: '#FBF3E2', fontSize: 30, bg: 'rgba(20,26,48,.8)' });
    title.scale.multiplyScalar(0.62);
    title.position.set(0, 1.55, 0); bookG.add(title);
    bookG.userData.bookId = b.id;
    coverFront.userData.bookId = b.id;
    coverBack.userData.bookId = b.id;
    pages.userData.bookId = b.id;
    portalG.add(bookG);
    bookMeshes.push(bookG);
  });
  scene.add(portalG);
  scene.add(pad(0, -6.6, '#D9B26E', 2.4));
  const portalSign = labelSprite('INTERACTIVE STORY PORTAL', { color: '#F0E2C8', fontSize: 40, bg: 'rgba(20,26,48,.7)' });
  portalSign.scale.multiplyScalar(0.95); portalSign.position.set(0, 4.3, -8.5); scene.add(portalSign);

  /* ---------- ZONE D: Digital Learning Corner ---------- */
  const learnG = new THREE.Group();
  learnG.position.set(-16.5, 0, -8);
  learnG.rotation.y = Math.PI / 2;
  const screen = box(4.4, 2.5, 0.16, new THREE.MeshStandardMaterial({ color: '#1B2A46', emissive: new THREE.Color('#7FB4D8'), emissiveIntensity: 0.7, roughness: 0.25 }));
  screen.position.set(0, 3, -1); learnG.add(screen);
  const scrLabel = labelSprite('DIGITAL LEARNING', { color: '#E8F7FF', fontSize: 34, bg: 'rgba(15,30,50,.7)' });
  scrLabel.scale.multiplyScalar(0.66); scrLabel.position.set(0, 3.1, -0.9); learnG.add(scrLabel);
  const deskL = box(2.6, 0.12, 1, std('#8A6A4C')); deskL.position.set(0, 1, 0.6); learnG.add(deskL);
  scene.add(learnG);
  scene.add(pad(-15.4, -5.2, '#C6B2E6', 1.6));
  sofa(-13.2, -10.4, 0);

  // exit pad
  scene.add(pad(0, 12.6, '#E4C9FF', 1.6));

  const interactables = [
    { id: 'starwish', label: 'StarWish Corner — tulis harapan', pos: V3(-14.4, 0, 9), radius: 2.6, use: () => {} },
    { id: 'telescope', label: 'Teleskop AstroWalk', pos: V3(13, 0, 10.2), radius: 2.7, use: () => {} },
    { id: 'moonpad', label: 'Moonwalk Simulator', pos: V3(7, 0, 6), radius: 2.6, use: () => {} },
    { id: 'portal', label: 'Interactive Story Portal', pos: V3(0, 0, -6.2), radius: 2.8, use: () => {} },
    { id: 'learning', label: 'Digital Learning Corner', pos: V3(-15.4, 0, -5.2), radius: 2.6, use: () => {} },
    { id: 'exit', label: 'Kembali ke Kota', pos: V3(0, 0, 12.6), radius: 2.4, use: () => {} },
    { id: 'books', label: 'Baca buku cerita', pos: V3(0, 0, -11), radius: 3.2, use: () => {} }
  ];

  const wishStars = new Map();

  function makeWishStar(wish) {
    const g = new THREE.Group();
    const seed = wish.id % 1000;
    g.position.set(-10 + ((seed * 37) % 20), 4.2 + ((seed * 13) % 5), -18 - ((seed * 7) % 10));
    const color = wish.done ? '#FFD77A' : '#E8DDFF';
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar(wish.done ? 1.15 : 0.8);
    sp.userData.wishId = wish.id;
    g.add(sp);
    if (wish.done) {
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFE6A0', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
        p.scale.setScalar(0.12);
        p.position.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.3);
        p.userData.particle = true;
        g.add(p);
      }
    }
    g.userData.wish = wish;
    g.userData.star = sp;
    wishGroup.add(g);
    wishStars.set(wish.id, g);
    return g;
  }

  function setWishes(wishes) {
    [...wishStars.values()].forEach((g) => wishGroup.remove(g));
    wishStars.clear();
    wishes.forEach(makeWishStar);
  }

  function refreshWish(wish) {
    const old = wishStars.get(wish.id);
    if (old) wishGroup.remove(old);
    makeWishStar(wish);
  }

  return {
    id: 'library',
    scene, spawn: { x: 0, z: 6.5 },
    camDistance: 6.9,
    camClamp: { minX: -20.2, maxX: 20.2, minZ: -13.6, maxZ: 13.6, maxY: 12.4 },
    spawns: {
      library: { x: 0, z: 6.5 }, starwish: { x: -11.5, z: 3.6 }, astrowalk: { x: 10.4, z: 4.2 },
      portal: { x: 0, z: -2.2 }, learning: { x: -12.5, z: -1.6 }
    },
    bounds: { type: 'rect', minX: -20.5, maxX: 20.5, minZ: -13.5, maxZ: 13.8 },
    blockers: [],
    npcPaths: [
      [{ x: -8, z: 8 }, { x: 4, z: 4 }, { x: 10, z: -8 }, { x: -6, z: -10 }],
      [{ x: -16, z: 0 }, { x: -10, z: 11 }, { x: -2, z: 8 }]
    ],
    interactables,
    clickables: bookMeshes,
    wishStars, setWishes, refreshWish,
    update(dt, t) {
      galaxy.rotation.y += dt * 0.035;
      galaxy.rotation.z += dt * 0.004;
      p1.userData.spin.rotation.y += dt * 0.08;
      p2.userData.spin.rotation.y += dt * 0.12;
      p3.userData.spin.rotation.y += dt * 0.05;
      moon.userData.spin.rotation.y += dt * 0.06;
      p1.rotation.y += dt * 0.03;
      sky.rotation.y += dt * 0.004;
      wishGroup.children.forEach((g, i) => {
        g.position.y += Math.sin(t * 0.8 + i) * dt * 0.12;
      });
      bookMeshes.forEach((b, i) => {
        b.position.y = 2.42 + Math.sin(t * 1.2 + i) * 0.08;
        b.rotation.y = Math.sin(t * 0.4 + i) * 0.18;
        const ring = b.children[b.children.length - 2];
        if (ring) ring.rotation.z += dt * 0.3;
      });
      holoStar.material.opacity = 0.6 + Math.sin(t * 2) * 0.25;
      meteorT -= dt;
      if (meteorT < 0) {
        meteorT = 7 + Math.random() * 9;
        meteor.userData.t = 0;
        meteor.position.set(-22 + Math.random() * 6, 10 + Math.random() * 4, -26 - Math.random() * 8);
        meteor.rotation.z = -0.4 - Math.random() * 0.3;
      }
      if (meteor.userData.t !== undefined && meteor.userData.t < 1.6) {
        meteor.userData.t += dt;
        meteor.position.x += dt * 14;
        meteor.position.y -= dt * 5.5;
        meteor.visible = true;
        trail.material.opacity = 0.6 * (1 - meteor.userData.t / 1.6);
      } else {
        meteor.visible = false;
      }
      chLight.intensity = 26 + Math.sin(t * 1.3) * 4;
    }
  };
}

function of(a, b) { return a; }

function makeBookshelf(w, h, d, side) {
  const g = new THREE.Group();
  const frameMat = std('#6B4F38', { roughness: 0.65 });
  const backMat = std('#4A3628', { roughness: 0.8 });
  const back = box(w, h, 0.12, backMat); back.position.z = -d / 2; g.add(back);
  [-1, 1].forEach((s) => {
    const sideP = box(0.14, h, d, frameMat); sideP.position.set(s * w / 2, 0, 0); g.add(sideP);
  });
  const top = box(w + 0.2, 0.16, d, frameMat); top.position.y = h / 2; g.add(top);
  const bottom = box(w + 0.1, 0.3, d, frameMat); bottom.position.y = -h / 2 + 0.15; g.add(bottom);
  const rows = 5;
  const bookGeo = new THREE.BoxGeometry(0.13, 0.34, 0.24);
  const colors = ['#6D4E9E', '#D9B26E', '#C6B2E6', '#F4EFE6', '#A9C3DA', '#E4A6C4', '#8FA179', '#B98F6A', '#3E4A72'];
  for (let r = 0; r < rows; r++) {
    const y = -h / 2 + 0.55 + r * ((h - 1) / rows);
    const shelfP = box(w - 0.1, 0.08, d - 0.05, frameMat);
    shelfP.position.y = y - 0.24; g.add(shelfP);
    const count = Math.floor((w - 0.5) / 0.17);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
    const inst = new THREE.InstancedMesh(bookGeo, mat, count);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const bx = -w / 2 + 0.32 + i * 0.17;
      const bh = 0.8 + Math.random() * 0.35;
      m.compose(
        new THREE.Vector3(bx, y + (bh * 0.34) / 2 - 0.14, (Math.random() - 0.5) * 0.04),
        new THREE.Quaternion(),
        new THREE.Vector3(1, bh, 1)
      );
      inst.setMatrixAt(i, m);
      col.set(colors[Math.floor(Math.random() * colors.length)]);
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    g.add(inst);
  }
  return g;
}

function makeChandelier(scene, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const gold = std('#D9B26E', { metalness: 0.8, roughness: 0.25 });
  const chain = cyl(0.035, 0.035, 3, gold, 6); chain.position.y = 2.2; g.add(chain);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 40), gold);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.04, 8, 32), gold);
  ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.4; g.add(ring2);
  const gemMat = new THREE.MeshStandardMaterial({ color: '#F4E9D0', emissive: new THREE.Color('#FFE7B8'), emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.2 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), gemMat);
    gem.position.set(Math.cos(a) * 1.25, -0.18, Math.sin(a) * 1.25);
    gem.scale.y = 1.9; g.add(gem);
    if (i % 2 === 0) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), gemMat);
      p.position.set(Math.cos(a) * 1.25, -0.55, Math.sin(a) * 1.25);
      p.rotation.x = Math.PI; g.add(p);
    }
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), gemMat);
  core.position.y = -0.35; g.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFE2A8', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(4.5); glow.position.y = -0.2; g.add(glow);
  scene.add(g);
  return g;
}

/* =====================================================================
   MOON (AstroWalk simulator)
   ===================================================================== */
export function createMoon() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#04060F');
  addLights(scene, false);
  const sky = addSky(scene, { radius: 260, count: 1900 });
  const earth = makePlanet({ color: '#5D8FC0', radius: 9, x: -70, y: 62, z: -120, segments: 32 });
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(9.2, 24, 18), new THREE.MeshStandardMaterial({ color: '#6FA98F', transparent: true, opacity: 0.35, roughness: 0.8 })));
  scene.add(earth);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFF6DC', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sun.scale.setScalar(60); sun.position.set(120, 85, -150); scene.add(sun);
  const dirLight = new THREE.DirectionalLight('#FFFFFF', 1.6); dirLight.position.set(1, 2, 0.4); scene.add(dirLight);

  // cratered terrain
  const seg = 90;
  const geo = new THREE.PlaneGeometry(150, 150, seg, seg);
  const pos = geo.attributes.position;
  const craters = [];
  let s = 12345;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26; i++) craters.push({ x: (rnd() - 0.5) * 110, z: (rnd() - 0.5) * 110, r: 3 + rnd() * 9, d: 0.6 + rnd() * 1.7 });
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    let h = Math.sin(x * 0.13) * Math.cos(y * 0.11) * 0.7 + Math.sin(x * 0.05 + y * 0.07) * 0.9;
    for (const c of craters) {
      const d = Math.hypot(x - c.x, y - c.z);
      if (d < c.r) {
        const f = 1 - d / c.r;
        h -= c.d * f * f;
        if (d > c.r * 0.78) h += c.d * 0.25 * (1 - Math.abs(d - c.r * 0.88) / (c.r * 0.12));
      }
    }
    pos.setZ(i, h);
  }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#C9C6D2', roughness: 1, metalness: 0.02, flatShading: true }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // rocks
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2, r = 8 + rnd() * 44;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + rnd() * 1.3, 0), new THREE.MeshStandardMaterial({ color: '#B9B6C4', roughness: 1, flatShading: true }));
    rock.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
    rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    scene.add(rock);
  }

  // habitat dome
  const domeMat = new THREE.MeshStandardMaterial({ color: '#BFD6E8', transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.4 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 26, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.set(-18, 0, -14); scene.add(dome);
  const domeBase = cyl(7.1, 7.4, 0.6, std('#D8D4E2', { roughness: 0.8 }), 32);
  domeBase.position.set(-18, 0.3, -14); scene.add(domeBase);
  const domeLight = new THREE.PointLight('#C6D8FF', 16, 18, 2);
  domeLight.position.set(-18, 3, -14); scene.add(domeLight);
  const habSign = labelSprite('ASTRAVIA HABITAT', { color: '#DFF1FF', fontSize: 34, bg: 'rgba(20,30,50,.65)' });
  habSign.scale.multiplyScalar(0.7); habSign.position.set(-18, 4.4, -14); scene.add(habSign);

  // lander
  const lander = new THREE.Group();
  lander.position.set(15, 0, -16);
  const lBody = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 2.4, 8), std('#E7E2D6', { metalness: 0.6, roughness: 0.35 }));
  lBody.position.y = 2.2; lander.add(lBody);
  const lTop = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#D9B26E', { metalness: 0.7, roughness: 0.3 }));
  lTop.position.y = 3.4; lander.add(lTop);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const leg = cyl(0.07, 0.09, 2.4, std('#8A8496', { metalness: 0.6, roughness: 0.5 }), 6);
    leg.position.set(Math.cos(a) * 1.4, 1, Math.sin(a) * 1.4);
    leg.rotation.z = Math.cos(a) * 0.4; leg.rotation.x = Math.sin(a) * 0.4;
    lander.add(leg);
  }
  scene.add(lander);

  // flag & meteorites
  const flagG = new THREE.Group();
  flagG.position.set(0, 0, -9);
  const pole = cyl(0.05, 0.06, 3.4, std('#D8D4DE', { metalness: 0.8, roughness: 0.3 }), 8);
  pole.position.y = 1.7; flagG.add(pole);
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6D4E9E'; ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#D9B26E'; ctx.fillRect(0, 0, 256, 8); ctx.fillRect(0, 152, 256, 8);
  ctx.fillStyle = '#FBF3E2'; ctx.font = '600 40px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('ASTRAVIA', 128, 84);
  ctx.font = '300 15px Inter, sans-serif'; ctx.fillStyle = '#DCCBF4';
  ctx.fillText('A UNIVERSE OF ENDLESS WONDERS', 128, 120);
  const ftex = new THREE.CanvasTexture(c); ftex.colorSpace = THREE.SRGBColorSpace;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.38), new THREE.MeshStandardMaterial({ map: ftex, side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(1.12, 2.6, 0); flagG.add(flag);
  flagG.visible = false;
  scene.add(flagG);
  const flagPad = pad(0, -9, '#D9B26E', 1.8); scene.add(flagPad);

  const meteorDefs = [
    { x: 9, z: -3, c: '#C6B2E6' }, { x: -10, z: 4, c: '#D9B26E' }, { x: 4, z: 14, c: '#A9C3DA' },
    { x: -6, z: -16, c: '#E4A6C4' }, { x: 18, z: 8, c: '#C6E0D8' }, { x: -20, z: 12, c: '#E8D9FF' }
  ];
  const meteorGroup = new THREE.Group();
  scene.add(meteorGroup);
  const meteorMeshes = new Map();
  meteorDefs.forEach((m, i) => {
    const g = new THREE.Group();
    g.position.set(m.x, 0.65, m.z);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({
      color: '#5A5368', roughness: 0.5, metalness: 0.5, emissive: new THREE.Color(m.c), emissiveIntensity: 0.35
    }));
    rock.rotation.set(i, i * 2, 0);
    g.add(rock);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: m.c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(2.4); g.add(glow);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.02, 6, 28), new THREE.MeshBasicMaterial({ color: m.c, transparent: true, opacity: 0.7 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.5; g.add(ring);
    g.userData.meteorId = i;
    rock.userData.meteorId = i;
    meteorGroup.add(g);
    meteorMeshes.set(i, g);
  });

  scene.add(pad(0, 11, '#C6B2E6', 1.8));

  return {
    id: 'moon',
    scene, spawn: { x: 0, z: 6 },
    spawns: { moon: { x: 0, z: 6 } },
    bounds: { type: 'circle', r: 52 },
    blockers: [],
    gravity: 0.38, jumpScale: 1.9,
    npcPaths: [],
    interactables: [
      { id: 'flag', label: 'Tancapkan Bendera ASTRAVIA', pos: V3(0, 0, -9), radius: 2.6, use: () => {} },
      { id: 'return', label: 'Kembali ke Perpustakaan', pos: V3(0, 0, 11), radius: 2.4, use: () => {} }
    ],
    clickables: [...meteorMeshes.values()],
    meteorMeshes, flagGroup: flagG,
    refresh(save) {
      flagG.visible = !!save.astro.flag;
      flagPad.visible = !save.astro.flag;
      meteorMeshes.forEach((g, i) => {
        g.visible = !save.astro.meteors.includes(i);
      });
    },
    collectMeteor(i) {
      const g = meteorMeshes.get(i);
      if (g) g.visible = false;
    },
    plantFlag() { flagG.visible = true; flagPad.visible = false; },
    update(dt, t) {
      earth.rotation.y += dt * 0.02;
      meteorMeshes.forEach((g, i) => {
        g.rotation.y += dt * 0.5;
        g.position.y = 0.65 + Math.sin(t * 1.4 + i) * 0.09;
      });
      flag.rotation.y = Math.sin(t * 1.6) * 0.12;
      sky.rotation.y += dt * 0.004;
    }
  };
}

/* =====================================================================
   STORY WORLDS
   ===================================================================== */
export function createStory(story) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(story.env.sky);
  scene.fog = new THREE.FogExp2(story.env.sky, 0.014);
  addLights(scene);
  addSky(scene, { radius: 180, count: 900 });

  const groundMat = new THREE.MeshStandardMaterial({ color: story.env.ground, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(34, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(8.4, 40), new THREE.MeshBasicMaterial({ color: story.accent, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending }));
  glowDisc.rotation.x = -Math.PI / 2; glowDisc.position.y = 0.02; scene.add(glowDisc);

  // environment props
  const props = story.env.props;
  if (props === 'ancient') {
    for (let i = 0; i < 4; i++) {
      const col = cyl(0.55, 0.65, 6 + i * 0.4, std('#B8A98C', { roughness: 0.9 }), 10);
      col.position.set(-14 + i * 9, 3, -12 - (i % 2) * 5);
      if (i === 2) { col.rotation.z = 0.18; col.position.y = 2.8; }
      scene.add(col);
    }
    for (let i = 0; i < 3; i++) {
      const step = box(16 - i * 3.4, 0.8, 10 - i * 2, std('#A8997C', { roughness: 0.95 }));
      step.position.set(0, 0.4 + i * 0.8, -16 + i * 1.4);
      scene.add(step);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4, 0.5, 8, 18, Math.PI), std('#C0B096', { roughness: 0.9 }));
    arch.position.set(11, 0.4, -6); scene.add(arch);
    for (let i = 0; i < 3; i++) {
      const stall = box(2.6, 0.9, 2, std('#8A7354', { roughness: 0.8 }));
      stall.position.set(-13 + i * 5, 0.45, 6); scene.add(stall);
      const roof = box(2.9, 0.14, 2.3, std(i % 2 ? '#C6B2E6' : '#D9B26E', { roughness: 0.8 }));
      roof.position.set(-13 + i * 5, 2.4, 6); scene.add(roof);
      [-1, 1].forEach((s) => {
        const p = cyl(0.06, 0.06, 1.6, std('#6B5844'), 6);
        p.position.set(-13 + i * 5 + s * 1.2, 1.6, 6); scene.add(p);
      });
    }
  } else if (props === 'atomic') {
    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 16), new THREE.MeshStandardMaterial({ color: '#F0C77C', emissive: new THREE.Color('#D9A94E'), emissiveIntensity: 0.7, roughness: 0.4 }));
    nucleus.position.set(0, 8, -8); scene.add(nucleus);
    for (let i = 0; i < 3; i++) {
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(5.4 + i * 0.5, 0.06, 6, 60), new THREE.MeshStandardMaterial({ color: i === 1 ? '#A9C3DA' : '#C6B2E6', emissive: new THREE.Color(i === 1 ? '#7FB4D8' : '#8F7BD6'), emissiveIntensity: 0.9, transparent: true, opacity: 0.8 }));
      orbit.position.set(0, 8, -8);
      orbit.rotation.set(Math.PI / 2 + i * 0.6, i * 0.9, 0);
      scene.add(orbit);
      const electron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), glowMat('#DFF1FF', 1.2));
      electron.position.set(0, 8, -8); scene.add(electron);
      electron.userData.orbit = { r: 5.4 + i * 0.5, speed: 0.6 + i * 0.25, phase: i * 2 };
      scene.userData.electrons = scene.userData.electrons || [];
      scene.userData.electrons.push(electron);
    }
    for (let i = 0; i < 12; i++) {
      const mol = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + Math.random() * 0.4, 0), glowMat(i % 2 ? '#A9C3DA' : '#C6B2E6', 0.8));
      const a = (i / 12) * Math.PI * 2;
      mol.position.set(Math.cos(a) * 13, 1 + Math.random() * 4, Math.sin(a) * 13);
      scene.add(mol);
    }
    for (let i = 0; i < 3; i++) {
      const stream = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.6), new THREE.MeshBasicMaterial({ color: '#9FD3C7', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      stream.position.set(0, 1.5 + i * 2, -16);
      stream.rotation.x = -0.4;
      scene.add(stream);
    }
  } else if (props === 'nusantara') {
    // joglo house
    const house = new THREE.Group();
    house.position.set(-12, 0, -10);
    const base = box(10, 0.6, 8, std('#8A7354', { roughness: 0.9 })); base.position.y = 0.3; house.add(base);
    const body = box(9, 3.4, 7, std('#C9B08A', { roughness: 0.85 })); body.position.y = 2.3; house.add(body);
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(7.6, 3, 4), std('#6B4F38', { roughness: 0.85 }));
    roof1.rotation.y = Math.PI / 4; roof1.position.y = 5.4; roof1.scale.z = 0.8; house.add(roof1);
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 4), std('#7A5C42', { roughness: 0.85 }));
    roof2.rotation.y = Math.PI / 4; roof2.position.y = 7; roof2.scale.z = 0.8; house.add(roof2);
    scene.add(house);
    // volcano
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(11, 12, 18), std('#5C5A52', { roughness: 1 }));
    volcano.position.set(16, 5.8, -20); scene.add(volcano);
    const lava = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1, 12), glowMat('#E88A5A', 1.1));
    lava.position.set(16, 11.6, -20); scene.add(lava);
    // palms / bamboo
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r = 15 + Math.random() * 4;
      const trunk = cyl(0.12, 0.2, 6 + Math.random() * 2, std('#7C6A46', { roughness: 0.9 }), 6);
      trunk.position.set(Math.cos(a) * r, 3.5, Math.sin(a) * r);
      trunk.rotation.z = (Math.random() - 0.5) * 0.15;
      scene.add(trunk);
      for (let k = 0; k < 5; k++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.2, 4), std('#4E7A5A', { roughness: 0.9 }));
        leaf.position.set(Math.cos(a) * r + (Math.random() - 0.5) * 1.4, 6.4 + Math.random(), Math.sin(a) * r + (Math.random() - 0.5) * 1.4);
        leaf.rotation.set(Math.random(), Math.random(), 1.2);
        scene.add(leaf);
      }
    }
    // pinisi sail
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 5, 6, 12), std('#7A5A3A', { roughness: 0.8 }));
    hull.rotation.z = Math.PI / 2; hull.position.set(13, 0.9, 8); scene.add(hull);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshStandardMaterial({ color: '#F0E4CE', side: THREE.DoubleSide, roughness: 0.9 }));
    sail.position.set(13, 4.5, 8); scene.add(sail);
  }

  // marker positions for hotspots
  const nodeMarkers = new THREE.Group();
  scene.add(nodeMarkers);
  const slots = [
    { x: -5, z: 2 }, { x: 5, z: 2.5 }, { x: 0, z: 6 }, { x: -7, z: -3 }, { x: 7, z: -2 }, { x: 0, z: -6 }
  ];

  function setNode(node) {
    while (nodeMarkers.children.length) {
      const ch = nodeMarkers.children[0];
      nodeMarkers.remove(ch);
    }
    (node.hotspots || []).forEach((h, i) => {
      const slot = slots[i % slots.length];
      const g = new THREE.Group();
      g.position.set(slot.x, 0, slot.z);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({ color: story.accent, emissive: new THREE.Color(story.accent), emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.3 }));
      orb.position.y = 1.4;
      orb.userData.hotspot = h;
      g.add(orb);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: story.accent, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.scale.setScalar(2.2); glow.position.y = 1.4; g.add(glow);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 6, 28), new THREE.MeshBasicMaterial({ color: story.accent, transparent: true, opacity: 0.8 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring);
      const lbl = labelSprite(h.label, { color: '#FFF6E6', fontSize: 32, bg: 'rgba(20,26,48,.75)' });
      lbl.scale.multiplyScalar(0.5); lbl.position.y = 2.3; g.add(lbl);
      g.userData.hotspot = h;
      nodeMarkers.add(g);
    });
  }

  scene.add(pad(0, 12, story.accent, 1.7));

  return {
    id: 'story-' + story.id,
    scene, spawn: { x: 0, z: 9 },
    spawns: { story: { x: 0, z: 9 } },
    bounds: { type: 'circle', r: 22 },
    blockers: [],
    npcPaths: [],
    interactables: [
      { id: 'exit-story', label: 'Kembali ke Perpustakaan', pos: V3(0, 0, 12), radius: 2.4, use: () => {} }
    ],
    clickables: [],
    setNode,
    update(dt, t) {
      (scene.userData.electrons || []).forEach((e) => {
        const o = e.userData.orbit;
        const a = t * o.speed + o.phase;
        e.position.set(Math.cos(a) * o.r, 8 + Math.sin(a) * o.r * 0.35, -8 + Math.sin(a) * o.r);
      });
      nodeMarkers.children.forEach((g, i) => {
        g.rotation.y += dt * 0.6;
        const orb = g.children[0];
        if (orb) orb.position.y = 1.4 + Math.sin(t * 1.6 + i) * 0.12;
      });
    }
  };
}
