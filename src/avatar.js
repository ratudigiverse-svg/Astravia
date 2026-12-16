/* ASTRAVIA modular avatar engine.
   Builds low-poly Human / Hybrid Astral characters from modular parts,
   with procedural animation. If a GLB is supplied it is loaded with
   GLTFLoader + AnimationMixer; otherwise the procedural model is used. */
import { THREE, GLTFLoader, glowTexture, starTexture, disposeObject } from './core.js';
import { defaultCharacter } from './state.js';

const OUTFITS = {
  casual: { main: '#F3E7D6', accent: '#7FBFB4', pants: '#2B3355', shoes: '#E8DCC6' },
  futuristic: { main: '#EEF1F8', accent: '#6D4E9E', pants: '#16203F', shoes: '#D9B26E' },
  astronaut: { main: '#F7F4EC', accent: '#A9C3DA', pants: '#2A3350', shoes: '#C9D6E6' },
  fantasy: { main: '#C6B2E6', accent: '#D9B26E', pants: '#3A2C55', shoes: '#EDE2C8' },
  explorer: { main: '#E2D0B6', accent: '#7C8F6B', pants: '#4A4232', shoes: '#6B5539' },
  elegant: { main: '#FBF3E4', accent: '#D9B26E', pants: '#1B2340', shoes: '#D9B26E' },
  nebula: { main: '#4B3A78', accent: '#E4A6C4', pants: '#141C33', shoes: '#D9B26E' },
  aurora: { main: '#DCEEF7', accent: '#63C7C0', pants: '#1A2A44', shoes: '#C6B2E6' },
  royal: { main: '#F6E9CE', accent: '#D9B26E', pants: '#231B3A', shoes: '#D9B26E' }
};

const BODY = {
  slim: [0.9, 1.03, 0.8],
  average: [1.0, 1.0, 0.88],
  curvy: [1.1, 0.99, 1.0],
  athletic: [1.08, 1.02, 0.9]
};

export const SPECIES_PRESET = {
  lunara: { ear: 'pointed', tail: 'single', wings: 'cosmic', horns: 'none', fins: 'none', fur: '#C9A6C4', furAccent: '#E4A6C4', pattern: 'galaxy', ornament: 'star' },
  nebulyn: { ear: 'long', tail: 'glow', wings: 'none', horns: 'antler', fins: 'none', fur: '#E5D9C3', furAccent: '#C6B2E6', pattern: 'stars', ornament: 'crystal' },
  stellaris: { ear: 'pointed', tail: 'long', wings: 'small', horns: 'dragon', fins: 'none', fur: '#6C86B4', furAccent: '#A9C3DA', pattern: 'scale', ornament: 'crystal' },
  aquaris: { ear: 'fin', tail: 'glow', wings: 'none', horns: 'none', fins: 'dorsal', fur: '#8FB7C9', furAccent: '#E4A6C4', pattern: 'scale', ornament: 'star' }
};

const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.06, ...extra });
const EM = (color, i = 0.6) => new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: i, roughness: 0.35, metalness: 0.2 });
const mesh = (geo, mat) => new THREE.Mesh(geo, mat);

function deepMerge(a, b) {
  const out = Array.isArray(a) ? [...a] : { ...a };
  if (!b || typeof b !== 'object') return out;
  for (const k of Object.keys(b)) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') out[k] = deepMerge(a[k], b[k]);
    else if (b[k] !== undefined) out[k] = b[k];
  }
  return out;
}

export function createAvatar(config = {}, opts = {}) {
  const root = new THREE.Group();
  root.name = 'astravia-avatar';
  const inner = new THREE.Group();
  root.add(inner);
  root.scale.setScalar(0.94);
  const st = {
    config: deepMerge(defaultCharacter(), config),
    anim: 'idle', t: 0, timer: 0, joints: {}, extra: {},
    mixer: null, blinkT: 2, eyeScaleY: 1
  };
  st.config.type = config.type === 'hybrid' ? 'hybrid' : 'human';

  function clear() {
    st.joints = {};
    st.extra = {};
    while (inner.children.length) {
      const c = inner.children[0];
      disposeObject(c);
    }
  }

  /* ---------------- HUMAN ---------------- */
  function buildHuman() {
    const h = st.config.human;
    const J = st.joints;
    const bs = BODY[h.body] || BODY.average;
    const gW = h.gender === 'male' ? 1.05 : 0.97;
    const o = OUTFITS[h.outfit] || OUTFITS.casual;
    const skin = M(h.skin, { roughness: 0.8, metalness: 0 });
    const cloth = M(h.clothes || o.main, { roughness: 0.58, metalness: 0.08 });
    const accent = EM(o.accent, 0.22);
    const pants = M(o.pants, { roughness: 0.72 });
    const shoe = M(o.shoes, { roughness: 0.45, metalness: 0.25 });
    const hairMat = M(h.hairColor, { roughness: 0.55, metalness: 0.08 });

    const hips = new THREE.Group();
    hips.position.y = 0.82;
    inner.add(hips);
    J.hips = hips;
    const pelvis = mesh(new THREE.SphereGeometry(0.19, 16, 12), pants);
    pelvis.scale.set(bs[0] * 1.02, 0.7, bs[2]);
    hips.add(pelvis);
    hips.add(belt(new THREE.TorusGeometry(0.2 * bs[0], 0.022, 6, 20), accent, 0.03, Math.PI / 2, 0.02));

    // torso
    const torso = new THREE.Group();
    torso.position.y = 0.82;
    inner.add(torso);
    J.torso = torso;
    const chest = mesh(new THREE.CapsuleGeometry(0.21, 0.3, 6, 14), cloth);
    chest.scale.set(bs[0] * gW, 1, bs[2] * 1.04);
    chest.position.y = 0.36;
    torso.add(chest);
    if (h.gender === 'female') {
      const waist = mesh(new THREE.CylinderGeometry(0.155 * bs[0], 0.19 * bs[0], 0.14, 16), cloth);
      waist.position.y = 0.07; torso.add(waist);
    }
    const neck = mesh(new THREE.CylinderGeometry(0.072, 0.08, 0.15, 12), skin);
    neck.position.y = 0.68; torso.add(neck);

    // head
    const head = new THREE.Group();
    head.position.y = 0.72;
    torso.add(head);
    J.head = head;
    const faceScale = { round: [1, 0.99, 1], oval: [0.93, 1.05, 0.95], heart: [1.02, 0.99, 0.97], angular: [0.95, 1.02, 0.92] }[h.face] || [1, 1, 1];
    const headMesh = mesh(new THREE.SphereGeometry(0.257, 26, 20), skin);
    headMesh.scale.set(faceScale[0] * (h.gender === 'male' ? 1.02 : 1), faceScale[1] * (h.gender === 'male' ? 1.02 : 1), faceScale[2]);
    headMesh.position.y = 0.29;
    head.add(headMesh);
    // ears
    [-1, 1].forEach((s) => {
      const ear = mesh(new THREE.SphereGeometry(0.055, 10, 8), skin);
      ear.scale.set(0.55, 1, 0.8);
      ear.position.set(s * 0.245 * faceScale[0], 0.28, 0.01);
      head.add(ear);
    });

    buildFace(head, h, faceScale);
    buildHair(head, h, hairMat, faceScale);
    buildAccessories(head, torso, hips, h, accent);

    // arms
    [-1, 1].forEach((s) => {
      const arm = new THREE.Group();
      arm.position.set(s * (0.245 * bs[0] * gW + 0.02), 1.44, 0);
      inner.add(arm);
      const upper = mesh(new THREE.CapsuleGeometry(0.057, 0.4, 4, 10), cloth);
      upper.position.y = -0.23; arm.add(upper);
      const cuff = mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 14), accent);
      cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.42; arm.add(cuff);
      const hand = mesh(new THREE.SphereGeometry(0.064, 12, 10), skin);
      hand.position.y = -0.49; arm.add(hand);
      if (s < 0) J.armL = arm; else J.armR = arm;
    });

    // legs
    [-1, 1].forEach((s) => {
      const leg = new THREE.Group();
      leg.position.set(s * 0.1 * bs[0], 0.82, 0);
      inner.add(leg);
      const thigh = mesh(new THREE.CapsuleGeometry(0.075, 0.48, 4, 10), pants);
      thigh.position.y = -0.32; leg.add(thigh);
      const shoeMesh = mesh(new THREE.SphereGeometry(0.105, 14, 10), shoe);
      shoeMesh.scale.set(0.95, 0.62, 1.6);
      shoeMesh.position.set(0, -0.72, 0.045); leg.add(shoeMesh);
      const sole = mesh(new THREE.BoxGeometry(0.18, 0.035, 0.3), M('#EFE6D4', { roughness: 0.6 }));
      sole.position.set(0, -0.79, 0.045); leg.add(sole);
      if (h.outfit === 'astronaut' || h.shoes === 'hover') {
        const glow = mesh(new THREE.BoxGeometry(0.17, 0.035, 0.28), EM(o.accent, 0.8));
        glow.position.set(0, -0.8, 0.035); leg.add(glow);
      }
      if (s < 0) J.legL = leg; else J.legR = leg;
    });

    // outfit silhouette details
    if (h.outfit === 'elegant' || h.outfit === 'fantasy' || h.outfit === 'royal' || h.outfit === 'nebula') {
      const skirt = mesh(new THREE.ConeGeometry(0.3, 0.55, 18, 1, true), h.outfit === 'royal' ? M(o.pants) : cloth);
      skirt.position.y = 0.66;
      skirt.material.side = THREE.DoubleSide;
      torso.add(skirt);
      const trim = mesh(new THREE.TorusGeometry(0.255, 0.014, 6, 22), accent);
      trim.rotation.x = Math.PI / 2; trim.position.y = 0.41; torso.add(trim);
    }
    if (h.outfit === 'astronaut') {
      const pack = mesh(new THREE.BoxGeometry(0.34, 0.38, 0.16), M('#E9EEF5', { roughness: 0.5 }));
      pack.position.set(0, 0.4, -0.2); torso.add(pack);
      const panel = mesh(new THREE.BoxGeometry(0.2, 0.14, 0.02), EM(o.accent, 0.5));
      panel.position.set(0, 0.42, 0.2); torso.add(panel);
    }
    if (h.outfit === 'explorer') {
      const vest = mesh(new THREE.BoxGeometry(0.33, 0.3, 0.2), M(o.accent, { roughness: 0.75 }));
      vest.position.set(0, 0.42, 0.02); torso.add(vest);
      const beltB = mesh(new THREE.BoxGeometry(0.12, 0.07, 0.05), M('#C7A15E', { metalness: 0.5, roughness: 0.35 }));
      beltB.position.set(0, 0.1, 0.2); torso.add(beltB);
    }
    if (h.outfit === 'futuristic' || h.outfit === 'aurora') {
      [-1, 1].forEach((s) => {
        const pad = mesh(new THREE.SphereGeometry(0.085, 12, 10), EM(o.accent, 0.35));
        pad.scale.set(1.1, 0.55, 1);
        pad.position.set(s * 0.22 * bs[0] * gW, 0.6, 0);
        torso.add(pad);
      });
      const emblem = mesh(new THREE.OctahedronGeometry(0.045), EM('#D9B26E', 0.9));
      emblem.position.set(0, 0.47, 0.2); torso.add(emblem);
    }
    if (h.outfit === 'casual') {
      const scarf = mesh(new THREE.TorusGeometry(0.115, 0.035, 8, 16), M(o.accent));
      scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.66; torso.add(scarf);
    }
    if (h.outfit === 'nebula') {
      [-1, 1].forEach((s) => {
        const trail = mesh(new THREE.PlaneGeometry(0.22, 0.5), new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#E4A6C4', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
        trail.position.set(s * 0.18, 0.35, -0.19); trail.rotation.y = s * 0.4; torso.add(trail);
      });
    }
  }

  function buildFace(head, h, faceScale) {
    const eyeMat = EM(h.eyeColor, 0.28);
    const white = M('#FBF8F2', { roughness: 0.25 });
    const shapes = {
      almond: [1, 0.82, 0.12], round: [1.05, 1.05, 0], sharp: [1.02, 0.7, 0.28], soft: [1, 0.95, 0.04]
    };
    const sh = shapes[h.eyes] || shapes.almond;
    const eyes = [];
    [-1, 1].forEach((s) => {
      const eg = new THREE.Group();
      eg.position.set(s * 0.09, 0.3, 0.207);
      const ball = mesh(new THREE.SphereGeometry(0.05, 16, 12), white);
      ball.scale.set(sh[0], sh[1], 0.62);
      eg.add(ball);
      const iris = mesh(new THREE.SphereGeometry(0.032, 14, 12), eyeMat);
      iris.scale.set(1, sh[1] > 0.9 ? 1 : 0.92, 0.5);
      iris.position.z = 0.022; eg.add(iris);
      const pupil = mesh(new THREE.SphereGeometry(0.016, 10, 8), M('#1A1424'));
      pupil.scale.set(1, 1, 0.45); pupil.position.z = 0.033; eg.add(pupil);
      const shine = mesh(new THREE.SphereGeometry(0.011, 8, 6), M('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 1 }));
      shine.position.set(0.013, 0.017, 0.038); eg.add(shine);
      eg.rotation.z = s * sh[2];
      head.add(eg);
      eyes.push(eg);
    });
    st.extra.eyes = eyes;

    const browMat = M(h.hairColor, { roughness: 0.7 });
    [-1, 1].forEach((s) => {
      const brow = mesh(new THREE.BoxGeometry(0.08, 0.015, 0.02), browMat);
      brow.position.set(s * 0.09, 0.362, 0.219);
      brow.rotation.z = (h.expression === 'calm' ? -0.06 : h.expression === 'neutral' ? 0 : 0.08) * s;
      head.add(brow);
    });

    const mouth = new THREE.Group();
    mouth.position.set(0, 0.205, 0.228);
    head.add(mouth);
    const smile = mesh(new THREE.TorusGeometry(0.045, 0.010, 6, 14, Math.PI), M('#B4616D', { roughness: 0.5 }));
    smile.rotation.z = Math.PI;
    mouth.add(smile);
    const lips = mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16, Math.PI * 1.9), M('#D08C93', { roughness: 0.45 }));
    lips.rotation.z = Math.PI * 0.55; lips.scale.set(1, 0.7, 1); lips.visible = false;
    mouth.add(lips);
    st.extra.mouth = mouth;
    st.extra.smile = smile;
    st.extra.lips = lips;
    if (h.expression === 'happy') { smile.scale.set(1.15, 1.6, 1); }
    if (h.expression === 'neutral') { smile.scale.set(1, 0.25, 1); }
    if (h.expression === 'calm') { smile.scale.set(1.1, 0.6, 1); }
    if (h.expression === 'wink') { smile.scale.set(1.1, 1.1, 1); }
    // nose
    const nose = mesh(new THREE.SphereGeometry(0.018, 8, 6), M(h.skin, { roughness: 0.85 }));
    nose.position.set(0, 0.262, 0.253); head.add(nose);
    // cheeks
    if (h.expression === 'smile' || h.expression === 'happy') {
      [-1, 1].forEach((s) => {
        const cheek = mesh(new THREE.SphereGeometry(0.03, 10, 8), M('#E9A6A0', { transparent: true, opacity: 0.6 }));
        cheek.scale.set(1, 0.6, 0.4);
        cheek.position.set(s * 0.145, 0.235, 0.21);
        head.add(cheek);
      });
    }
  }

  function buildHair(head, h, hairMat, faceScale) {
    const bangs = () => {
      const b = mesh(new THREE.SphereGeometry(0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      b.scale.set(1.32, 0.62, 0.66);
      b.position.set(0, 0.405, 0.125);
      b.rotation.x = -0.22;
      head.add(b);
      return b;
    };
    const cap = mesh(new THREE.SphereGeometry(0.268, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.47), hairMat);
    cap.scale.set(faceScale[0], faceScale[1], faceScale[2]);
    cap.position.y = 0.335;
    head.add(cap);
    const style = h.hair;
    if (style === 'short' || style === 'buzz') {
      if (style === 'buzz') { cap.scale.multiply(new THREE.Vector3(0.97, 0.9, 0.97)); }
      else bangs();
    }
    if (style === 'bob') {
      [-1, 1].forEach((s) => {
        const side = mesh(new THREE.SphereGeometry(0.115, 14, 12), hairMat);
        side.scale.set(0.7, 1.35, 0.9);
        side.position.set(s * 0.2, 0.19, 0.02);
        head.add(side);
      });
      bangs();
    }
    if (style === 'long') {
      const back = mesh(new THREE.SphereGeometry(0.2, 16, 14), hairMat);
      back.scale.set(1.02, 1.45, 0.52);
      back.position.set(0, -0.06, -0.1);
      head.add(back);
      [-1, 1].forEach((s) => {
        const side = mesh(new THREE.CapsuleGeometry(0.055, 0.3, 4, 10), hairMat);
        side.position.set(s * 0.215, 0.02, -0.02);
        head.add(side);
      });
      bangs();
    }
    if (style === 'twin') {
      [-1, 1].forEach((s) => {
        const tail = mesh(new THREE.CapsuleGeometry(0.05, 0.34, 4, 10), hairMat);
        tail.position.set(s * 0.26, 0.16, -0.04);
        tail.rotation.z = s * 0.35;
        head.add(tail);
        const knot = mesh(new THREE.SphereGeometry(0.052, 10, 8), M('#D9B26E', { metalness: 0.5, roughness: 0.35 }));
        knot.position.set(s * 0.235, 0.33, -0.02);
        head.add(knot);
      });
      bangs();
    }
    if (style === 'curly') {
      let seed = 3;
      for (let i = 0; i < 12; i++) {
        seed = (seed * 9301 + 49297) % 233280;
        const a = (seed / 233280) * Math.PI * 2;
        const r = 0.2 + (i % 3) * 0.03;
        const puff = mesh(new THREE.SphereGeometry(0.075, 10, 8), hairMat);
        puff.position.set(Math.cos(a) * r, 0.3 + Math.sin(a * 2) * 0.09, Math.sin(a) * r * 0.8);
        head.add(puff);
      }
      const fringe = mesh(new THREE.SphereGeometry(0.12, 12, 10), hairMat);
      fringe.scale.set(1.2, 0.6, 0.7); fringe.position.set(0, 0.4, 0.18);
      head.add(fringe);
    }
    if (style === 'ponytail') {
      const tie = mesh(new THREE.SphereGeometry(0.06, 10, 8), hairMat);
      tie.position.set(0, 0.4, -0.16); head.add(tie);
      const tail = mesh(new THREE.CapsuleGeometry(0.07, 0.42, 4, 10), hairMat);
      tail.position.set(0, 0.16, -0.28);
      tail.rotation.x = -0.25;
      head.add(tail);
      bangs();
    }
  }

  function belt(geo, mat, y, rx, z) {
    const m = mesh(geo, mat);
    m.rotation.x = rx;
    m.position.y = y;
    m.position.z = z || 0;
    return m;
  }

  function buildAccessories(head, torso, hips, h, accent) {
    const list = h.accessories || [];
    const gold = M('#D9B26E', { metalness: 0.75, roughness: 0.28 });
    const dark = M('#232A44', { metalness: 0.4, roughness: 0.4 });
    list.forEach((a) => {
      if (a === 'glasses' || a === 'auroraVisor') {
        const visor = a === 'auroraVisor';
        const mat = visor ? new THREE.MeshStandardMaterial({ color: '#A9C3DA', transparent: true, opacity: 0.65, emissive: new THREE.Color('#8FD8E8'), emissiveIntensity: 0.5, side: THREE.DoubleSide }) : dark;
        [-1, 1].forEach((s) => {
          const ring = mesh(visor ? new THREE.CircleGeometry(0.052, 16) : new THREE.TorusGeometry(0.05, 0.011, 6, 16), mat);
          ring.position.set(s * 0.088, 0.305, 0.245);
          head.add(ring);
        });
        const bridge = mesh(new THREE.BoxGeometry(0.075, 0.012, 0.012), visor ? gold : dark);
        bridge.position.set(0, 0.305, 0.25); head.add(bridge);
        [-1, 1].forEach((s) => {
          const arm = mesh(new THREE.BoxGeometry(0.012, 0.012, 0.16), visor ? gold : dark);
          arm.position.set(s * 0.135, 0.31, 0.165); head.add(arm);
        });
      }
      if (a === 'headphone') {
        const band = mesh(new THREE.TorusGeometry(0.235, 0.022, 8, 24, Math.PI), M('#2A3150', { metalness: 0.4, roughness: 0.4 }));
        band.rotation.z = 0; band.position.y = 0.3; head.add(band);
        [-1, 1].forEach((s) => {
          const cup = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 14), M('#3A4268', { metalness: 0.5, roughness: 0.3 }));
          cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.255, 0.28, 0.01); head.add(cup);
          const led = mesh(new THREE.TorusGeometry(0.04, 0.007, 6, 14), accent);
          led.position.set(s * 0.28, 0.28, 0.01); led.rotation.y = Math.PI / 2; head.add(led);
        });
      }
      if (a === 'bag') {
        const bag = mesh(new THREE.BoxGeometry(0.18, 0.19, 0.09), M('#B98F6A', { roughness: 0.6 }));
        bag.position.set(0.25, 0.02, -0.02); torso.add(bag);
        const flap = mesh(new THREE.BoxGeometry(0.185, 0.06, 0.095), M('#8C6A4A'));
        flap.position.set(0.25, 0.1, -0.02); torso.add(flap);
        const strap = mesh(new THREE.TorusGeometry(0.21, 0.012, 6, 20, Math.PI), gold);
        strap.rotation.set(0, Math.PI / 2, -0.5); strap.position.set(0.17, 0.36, 0); torso.add(strap);
      }
      if (a === 'hat' || a === 'cometHat') {
        const beret = mesh(new THREE.SphereGeometry(0.27, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), M(a === 'cometHat' ? '#6D4E9E' : '#E2D0B6', { roughness: 0.65 }));
        beret.scale.set(1, 0.5, 1);
        beret.position.y = 0.51; head.add(beret);
        const brim = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.018, 22), M('#C6B2E6', { roughness: 0.7 }));
        brim.position.y = 0.5; head.add(brim);
        if (a === 'cometHat') {
          const pin = mesh(new THREE.OctahedronGeometry(0.03), EM('#D9B26E', 1));
          pin.position.set(0.14, 0.55, 0.17); head.add(pin);
          const tail = mesh(new THREE.PlaneGeometry(0.16, 0.03), EM('#E4A6C4', 0.8));
          tail.position.set(0.06, 0.55, 0.19); tail.rotation.z = 0.3; head.add(tail);
        }
      }
      if (a === 'jewel' || a === 'starlitPendant') {
        const chain = mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 22), gold);
        chain.rotation.x = Math.PI / 2; chain.scale.set(1, 1, 1.5);
        chain.position.set(0, 0.56, 0.03); torso.add(chain);
        const gem = mesh(new THREE.OctahedronGeometry(0.032), EM(a === 'starlitPendant' ? '#F0DDA8' : '#E4A6C4', 1.1));
        gem.position.set(0, 0.45, 0.19); torso.add(gem);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFE6A8', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.scale.setScalar(0.17); glow.position.copy(gem.position); torso.add(glow);
      }
    });
  }

  /* ---------------- HYBRID ASTRAL ---------------- */
  function buildHybrid() {
    const h = st.config.hybrid;
    const J = st.joints;
    const preset = SPECIES_PRESET[h.species] || SPECIES_PRESET.lunara;
    const fur = M(h.fur, { roughness: 0.66, metalness: 0.12, emissive: new THREE.Color(preset.furAccent || h.fur), emissiveIntensity: 0.06 });
    const furLight = M(lighten(h.fur, 0.28), { roughness: 0.7 });
    const accent = EM(h.furAccent, 0.35);
    const hornMat = new THREE.MeshStandardMaterial({ color: '#E7DCF5', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9, emissive: new THREE.Color('#C6B2E6'), emissiveIntensity: 0.35 });
    const gold = M('#D9B26E', { metalness: 0.8, roughness: 0.25 });
    const dark = M('#242A46', { roughness: 0.7 });
    const bs = BODY.average;

    const hips = new THREE.Group();
    hips.position.y = 0.82; inner.add(hips); J.hips = hips;
    const pelvis = mesh(new THREE.SphereGeometry(0.185, 16, 12), fur);
    pelvis.scale.set(1.02, 0.78, 0.9); hips.add(pelvis);

    const torso = new THREE.Group();
    torso.position.y = 0.82; inner.add(torso); J.torso = torso;
    const chest = mesh(new THREE.CapsuleGeometry(0.215, 0.28, 6, 14), fur);
    chest.scale.set(1, 1, 0.92); chest.position.y = 0.35; torso.add(chest);
    const chestLight = mesh(new THREE.SphereGeometry(0.12, 16, 12), furLight);
    chestLight.scale.set(1.35, 1.1, 0.55); chestLight.position.set(0, 0.32, 0.16); torso.add(chestLight);
    const neck = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.15, 12), fur);
    neck.position.y = 0.66; torso.add(neck);

    // crystal ornament at chest
    const gem = mesh(new THREE.OctahedronGeometry(0.045), EM('#E4A6C4', 0.9));
    gem.position.set(0, 0.44, 0.2); torso.add(gem);

    const head = new THREE.Group();
    head.position.y = 0.7; torso.add(head); J.head = head;
    const skull = mesh(new THREE.SphereGeometry(0.25, 22, 18), fur);
    skull.scale.set(1.02, 1, 1.05);
    skull.position.y = 0.29; head.add(skull);
    // muzzle
    const muzzle = mesh(new THREE.SphereGeometry(0.095, 16, 12), furLight);
    muzzle.scale.set(1.05, 0.7, 0.9);
    muzzle.position.set(0, 0.205, 0.235); head.add(muzzle);
    const nose = mesh(new THREE.SphereGeometry(0.03, 10, 8), M('#4B3A4E', { roughness: 0.35 }));
    nose.scale.set(1.1, 0.85, 0.9);
    nose.position.set(0, 0.235, 0.315); head.add(nose);
    const mouth = mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI), M('#8A5A62'));
    mouth.rotation.z = Math.PI; mouth.position.set(0, 0.19, 0.305); head.add(mouth);

    // eyes (larger, expressive)
    const eyeMat = EM(h.eyeColor, 0.35);
    const whites = M('#FBF8F2', { roughness: 0.3 });
    st.extra.eyes = [];
    [-1, 1].forEach((s) => {
      const eg = new THREE.Group();
      eg.position.set(s * 0.095, 0.33, 0.215);
      const ball = mesh(new THREE.SphereGeometry(0.055, 14, 12), whites);
      ball.scale.set(1, 1.1, 0.75); eg.add(ball);
      const iris = mesh(new THREE.SphereGeometry(0.036, 12, 10), eyeMat);
      iris.scale.set(1, 1.06, 0.55); iris.position.z = 0.028; eg.add(iris);
      const pupil = mesh(new THREE.SphereGeometry(0.016, 10, 8), M('#151022'));
      pupil.scale.set(1, 1.25, 0.5); pupil.position.z = 0.04; eg.add(pupil);
      const shine = mesh(new THREE.SphereGeometry(0.01, 8, 6), M('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 1 }));
      shine.position.set(0.014, 0.018, 0.045); eg.add(shine);
      head.add(eg);
      st.extra.eyes.push(eg);
    });
    if (h.expression === 'happy' || h.expression === 'smile') {
      [-1, 1].forEach((s) => {
        const blush = mesh(new THREE.SphereGeometry(0.033, 10, 8), M('#E9A6A0', { transparent: true, opacity: 0.35 }));
        blush.scale.set(1, 0.6, 0.4); blush.position.set(s * 0.155, 0.265, 0.18); head.add(blush);
      });
    }

    // eyebrows / expression extra
    const browMat = M(lighten(h.fur, -0.25), { roughness: 0.7 });
    [-1, 1].forEach((s) => {
      const brow = mesh(new THREE.BoxGeometry(0.07, 0.012, 0.018), browMat);
      brow.position.set(s * 0.098, 0.4, 0.2);
      brow.rotation.z = (h.expression === 'calm' ? -0.05 : 0.06) * s;
      head.add(brow);
    });

    // ears
    const earKind = h.ear || preset.ear;
    [-1, 1].forEach((s) => {
      const earG = new THREE.Group();
      earG.position.set(s * 0.16, 0.47, -0.01);
      let geo, innerGeo, rot = s * 0.28;
      if (earKind === 'long') {
        geo = new THREE.CapsuleGeometry(0.055, 0.3, 4, 10);
        innerGeo = new THREE.CapsuleGeometry(0.033, 0.24, 4, 8);
        earG.position.set(s * 0.11, 0.5, -0.02);
        rot = s * 0.12;
      } else if (earKind === 'round') {
        geo = new THREE.SphereGeometry(0.095, 14, 12);
        innerGeo = new THREE.SphereGeometry(0.06, 12, 10);
      } else if (earKind === 'fin') {
        geo = new THREE.ConeGeometry(0.12, 0.3, 6);
        innerGeo = new THREE.ConeGeometry(0.08, 0.22, 6);
        rot = s * 0.65;
      } else {
        geo = new THREE.ConeGeometry(0.085, 0.3, 8);
        innerGeo = new THREE.ConeGeometry(0.055, 0.21, 8);
      }
      const outer = mesh(geo, fur);
      outer.scale.set(1, 1, 0.55);
      earG.add(outer);
      const innerEar = mesh(innerGeo, M(h.furAccent, { roughness: 0.5, emissive: new THREE.Color(h.furAccent), emissiveIntensity: 0.2 }));
      innerEar.scale.set(0.85, 0.85, 0.4);
      innerEar.position.y = -0.005;
      innerEar.position.z = 0.035;
      earG.add(innerEar);
      earG.rotation.z = rot;
      head.add(earG);
      if (s < 0) J.earL = earG; else J.earR = earG;
    });

    // horns
    if (h.horns && h.horns !== 'none') {
      [-1, 1].forEach((s) => {
        if (h.horns === 'crystal') {
          const horn = mesh(new THREE.ConeGeometry(0.045, 0.24, 5), hornMat);
          horn.position.set(s * 0.13, 0.52, 0.05);
          horn.rotation.set(0.2, 0, s * 0.28);
          head.add(horn);
          const c2 = mesh(new THREE.OctahedronGeometry(0.03), EM('#C6B2E6', 0.9));
          c2.position.set(s * 0.2, 0.58, 0.06); head.add(c2);
        } else if (h.horns === 'dragon') {
          const horn = mesh(new THREE.ConeGeometry(0.05, 0.3, 6), M('#E9DFD0', { roughness: 0.4 }));
          horn.position.set(s * 0.15, 0.5, -0.04);
          horn.rotation.set(-0.35, 0, s * 0.55);
          head.add(horn);
          const horn2 = mesh(new THREE.ConeGeometry(0.035, 0.16, 6), M('#D9CBB6', { roughness: 0.4 }));
          horn2.position.set(s * 0.21, 0.58, 0.0);
          horn2.rotation.set(-0.1, 0, s * 0.9);
          head.add(horn2);
        } else {
          const antler = new THREE.Group();
          antler.position.set(s * 0.12, 0.52, -0.02);
          const a1 = mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.26, 6), M('#DCD0EA', { roughness: 0.4 }));
          a1.position.y = 0.1; a1.rotation.z = s * 0.25; antler.add(a1);
          const a2 = mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.16, 6), M('#DCD0EA', { roughness: 0.4 }));
          a2.position.set(s * 0.06, 0.18, 0); a2.rotation.z = s * 1.1; antler.add(a2);
          const a3 = mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.12, 6), M('#DCD0EA', { roughness: 0.4 }));
          a3.position.set(s * 0.02, 0.26, 0); a3.rotation.z = s * 0.1; antler.add(a3);
          head.add(antler);
        }
      });
    }

    // cheek fins
    if (h.fins === 'cheek') {
      [-1, 1].forEach((s) => {
        const fin = mesh(new THREE.ConeGeometry(0.09, 0.22, 4), new THREE.MeshBasicMaterial({ color: h.furAccent, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
        fin.position.set(s * 0.26, 0.26, 0.02);
        fin.rotation.set(0.2, 0, s * 1.5);
        head.add(fin);
      });
    }

    // arms
    [-1, 1].forEach((s) => {
      const arm = new THREE.Group();
      arm.position.set(s * 0.265, 1.44, 0);
      inner.add(arm);
      const upper = mesh(new THREE.CapsuleGeometry(0.058, 0.4, 4, 10), fur);
      upper.position.y = -0.23; arm.add(upper);
      const paw = mesh(new THREE.SphereGeometry(0.068, 12, 10), furLight);
      paw.position.y = -0.5; arm.add(paw);
      if (s < 0) J.armL = arm; else J.armR = arm;
    });

    // legs (digitigrade hint)
    [-1, 1].forEach((s) => {
      const leg = new THREE.Group();
      leg.position.set(s * 0.1, 0.82, 0);
      inner.add(leg);
      const thigh = mesh(new THREE.CapsuleGeometry(0.078, 0.46, 4, 10), fur);
      thigh.position.y = -0.3; leg.add(thigh);
      const paw = mesh(new THREE.SphereGeometry(0.075, 12, 10), furLight);
      paw.scale.set(1, 0.55, 1.35); paw.position.set(0, -0.62, 0.04); leg.add(paw);
      if (s < 0) J.legL = leg; else J.legR = leg;
    });

    // tails
    const tailKind = h.tail || preset.tail;
    const tailMat = h.fur;
    const makeTail = (sideOffset, scale, kind) => {
      const tg = new THREE.Group();
      tg.position.set(sideOffset, 0.02, -0.15);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.1, -0.2),
        new THREE.Vector3(0.05, 0.25, -0.34), new THREE.Vector3(0.03, 0.45, -0.4)
      ]);
      const tube = mesh(new THREE.TubeGeometry(curve, 14, 0.055 * scale, 8, false), fur);
      tg.add(tube);
      const tipGeo = new THREE.SphereGeometry(0.1 * scale, 12, 10);
      const tipMat = kind === 'glow' ? EM(h.furAccent, 1.1) : M(lighten(tailMat, 0.3), { roughness: 0.6 });
      const tip = mesh(tipGeo, tipMat);
      tip.position.set(0.03, 0.47 * scale, -0.41);
      tg.add(tip);
      if (kind === 'glow') {
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: h.furAccent, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
        halo.scale.setScalar(0.6); halo.position.copy(tip.position); tg.add(halo);
      }
      if (h.fins === 'tail') {
        const fin = mesh(new THREE.ConeGeometry(0.1, 0.22, 4), new THREE.MeshStandardMaterial({ color: h.furAccent, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
        fin.position.set(0, 0.4 * scale, -0.34); fin.rotation.x = -0.6; tg.add(fin);
      }
      torso.add(tg);
      return tg;
    };
    if (tailKind === 'twin') {
      J.tail = makeTail(-0.11, 0.9, 'normal');
      J.tail2 = makeTail(0.11, 0.9, 'normal');
    } else if (tailKind !== 'none') {
      J.tail = makeTail(0, tailKind === 'long' ? 1.4 : 1.05, tailKind === 'glow' ? 'glow' : 'normal');
    }

    // wings
    const wingKind = h.wings || preset.wings;
    if (wingKind && wingKind !== 'none') {
      const wscale = wingKind === 'large' ? 1.22 : wingKind === 'small' ? 0.68 : 0.92;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.35, 0.2, 0.62, 0.05);
      shape.quadraticCurveTo(0.42, -0.18, 0.52, -0.38);
      shape.quadraticCurveTo(0.24, -0.26, 0.05, -0.34);
      shape.quadraticCurveTo(-0.02, -0.16, 0, 0);
      const wingGeo = new THREE.ShapeGeometry(shape);
      [-1, 1].forEach((s) => {
        const wing = new THREE.Group();
        wing.position.set(0, 0.5, -0.16);
        const sail = mesh(wingGeo, new THREE.MeshStandardMaterial({
          color: h.furAccent, transparent: true, opacity: 0.62, side: THREE.DoubleSide,
          emissive: new THREE.Color(h.furAccent), emissiveIntensity: 0.35, roughness: 0.4
        }));
        sail.scale.set(s * wscale, wscale, 1);
        sail.rotation.y = s * 0.5;
        wing.add(sail);
        const edge = mesh(new THREE.TorusGeometry(0.22 * wscale, 0.008, 5, 16, Math.PI * 0.8), EM('#E9D7B6', 0.5));
        edge.position.set(s * 0.28 * wscale, -0.05 * wscale, 0);
        edge.rotation.z = s > 0 ? -0.6 : Math.PI + 0.6;
        wing.add(edge);
        torso.add(wing);
        if (s < 0) J.wingL = wing; else J.wingR = wing;
      });
    }

    // dorsal fins
    if (h.fins === 'dorsal') {
      for (let i = 0; i < 4; i++) {
        const fin = mesh(new THREE.ConeGeometry(0.06 - i * 0.008, 0.18 - i * 0.02, 4), new THREE.MeshStandardMaterial({ color: h.furAccent, transparent: true, opacity: 0.7, side: THREE.DoubleSide, emissive: new THREE.Color(h.furAccent), emissiveIntensity: 0.25 }));
        fin.position.set(0, 0.55 - i * 0.14, -0.2);
        fin.rotation.x = -0.7;
        torso.add(fin);
      }
    }

    // cosmic body patterns
    if (h.pattern && h.pattern !== 'none') {
      const count = h.pattern === 'stars' ? 26 : 42;
      const pos = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const c1 = new THREE.Color(h.furAccent), c2 = new THREE.Color('#F4EFE6');
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const y = 0.2 + Math.random() * 1.3;
        const r = 0.2 + Math.random() * 0.06;
        pos[i * 3] = Math.cos(a) * r * 1.1;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = Math.sin(a) * r * 0.95;
        const c = Math.random() > 0.5 ? c1 : c2;
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({
        size: h.pattern === 'stars' ? 0.045 : 0.03, vertexColors: true, transparent: true,
        opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, map: starTexture()
      }));
      inner.add(pts);
      st.extra.pattern = pts;
    }

    if (h.pattern === 'nebula' || h.pattern === 'galaxy') {
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: h.furAccent, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false }));
      aura.scale.setScalar(1.5); aura.position.set(0, 1.05, -0.15);
      inner.add(aura);
      st.extra.aura = aura;
    }

    // ornament floating above head
    if (h.ornament && h.ornament !== 'none') {
      const orn = new THREE.Group();
      orn.position.set(0, 0.95, 0);
      if (h.ornament === 'crystal') {
        const c = mesh(new THREE.OctahedronGeometry(0.055), hornMat);
        orn.add(c);
      } else if (h.ornament === 'halo') {
        const hl = mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 28), EM('#E9D7B6', 0.9));
        hl.rotation.x = Math.PI / 2.35; orn.add(hl);
      } else {
        const star = makeStarMesh(0.075, h.furAccent);
        orn.add(star);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFE9B8', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.scale.setScalar(0.34); orn.add(glow);
      }
      J.ornament = orn;
      // ornament follows head
      head.add(orn);
      orn.position.set(0, 0.72, 0);
    }

    // accessories are shared by both character categories
    const acc = (st.config.human && st.config.human.accessories) || [];
    buildAccessories(head, torso, hips, { accessories: acc }, accent);
  }

  function makeStarMesh(radius, color) {
    const shape = new THREE.Shape();
    const spikes = 5, outer = radius, inner = radius * 0.45;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false });
    geo.center();
    return mesh(geo, EM(color, 1.2));
  }

  function lighten(hex, amt) {
    const c = new THREE.Color(hex);
    const t = amt >= 0 ? new THREE.Color('#FFFFFF') : new THREE.Color('#000000');
    c.lerp(t, Math.abs(amt));
    return '#' + c.getHexString();
  }

  /* ---------------- BUILD / API ---------------- */
  function build() {
    clear();
    if (st.config.type === 'hybrid') buildHybrid(); else buildHuman();
    // soft contact shadow
    const shadow = mesh(new THREE.CircleGeometry(0.34, 24),
      new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#05070F', transparent: true, opacity: 0.42, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    inner.add(shadow);
    st.extra.shadow = shadow;
  }

  build();

  function update(dt) {
    st.t += dt;
    const J = st.joints;
    if (!J.torso) return;
    const a = st.anim;
    const baseSpeed = a === 'run' ? 10 : a === 'walk' ? 7 : 2;
    const ph = st.t * baseSpeed;
    // reset pose
    inner.position.y = 0;
    inner.position.x = 0;
    inner.rotation.z = 0;
    J.torso.rotation.x = 0; J.torso.rotation.z = 0;
    J.head.rotation.x = 0; J.head.rotation.y = 0; J.head.rotation.z = 0;
    if (J.armL) J.armL.rotation.set(0.06, 0, 0.1);
    if (J.armR) J.armR.rotation.set(0.06, 0, -0.1);
    if (J.legL) J.legL.rotation.set(0, 0, 0.02);
    if (J.legR) J.legR.rotation.set(0, 0, -0.02);

    if (a === 'walk' || a === 'run') {
      const am = a === 'run' ? 1 : 0.66;
      const sw = Math.sin(ph);
      J.legL.rotation.x = sw * 0.75 * am;
      J.legR.rotation.x = -sw * 0.75 * am;
      J.armL.rotation.set(-sw * 0.62 * am, 0, 0.1);
      J.armR.rotation.set(sw * 0.62 * am, 0, -0.1);
      inner.position.y = Math.abs(Math.sin(ph)) * 0.04 * am;
      J.torso.rotation.x = a === 'run' ? 0.16 : 0.05;
      J.torso.rotation.z = Math.sin(ph) * 0.03;
      J.head.rotation.x = a === 'run' ? -0.1 : -0.02;
      if (J.tail) { J.tail.rotation.y = Math.sin(ph * 0.5) * 0.25; J.tail.rotation.x = 0.25; }
      if (J.tail2) J.tail2.rotation.y = -Math.sin(ph * 0.5) * 0.25;
    } else if (a === 'jump') {
      J.legL.rotation.x = -0.5; J.legR.rotation.x = 0.35;
      J.armL.rotation.set(-0.4, 0, 1.25);
      J.armR.rotation.set(-0.4, 0, -1.25);
      J.torso.rotation.x = -0.06;
      inner.position.y = 0.06;
    } else if (a === 'sit') {
      inner.position.y = -0.4;
      J.legL.rotation.x = -1.35;
      J.legR.rotation.x = -1.3;
      J.armL.rotation.set(-0.5, 0, 0.5);
      J.armR.rotation.set(-0.5, 0, -0.5);
      J.torso.rotation.x = 0.05;
      if (J.tail) J.tail.rotation.x = 0.7;
    } else if (a === 'wave') {
      J.armR.rotation.set(-0.25, 0, -2.25 + Math.sin(st.t * 8) * 0.22);
      J.head.rotation.z = Math.sin(st.t * 2) * 0.06;
      J.torso.rotation.z = Math.sin(st.t * 2) * 0.02;
    } else if (a === 'interact') {
      J.armR.rotation.set(-1.35 + Math.sin(st.t * 5) * 0.12, -0.2, -0.2);
      J.torso.rotation.x = 0.12;
      J.head.rotation.x = 0.12;
      inner.position.y = Math.abs(Math.sin(st.t * 2)) * 0.012;
    } else if (a === 'dance') {
      const beat = st.t * 6;
      inner.position.y = Math.abs(Math.sin(beat)) * 0.08;
      inner.rotation.z = Math.sin(beat * 0.5) * 0.07;
      J.armL.rotation.set(-0.2 + Math.sin(beat) * 0.6, 0, 1.9 + Math.sin(beat) * 0.25);
      J.armR.rotation.set(-0.2 - Math.sin(beat) * 0.6, 0, -1.9 - Math.sin(beat) * 0.25);
      J.head.rotation.z = Math.sin(beat * 0.5) * 0.16;
      J.legL.rotation.x = Math.sin(beat) * 0.3;
      J.legR.rotation.x = -Math.sin(beat) * 0.3;
      J.torso.rotation.y = Math.sin(beat * 0.5) * 0.15;
      if (J.tail) J.tail.rotation.y = Math.sin(beat) * 0.6;
    } else {
      // idle
      const br = Math.sin(st.t * 1.6);
      inner.position.y = br * 0.012 + 0.004;
      J.torso.rotation.x = br * 0.02;
      J.head.rotation.y = Math.sin(st.t * 0.5) * 0.12;
      J.armL.rotation.set(0.06, 0, 0.1 + br * 0.03);
      J.armR.rotation.set(0.06, 0, -0.1 - br * 0.03);
      if (J.tail) {
        J.tail.rotation.y = Math.sin(st.t * 1.9) * 0.3;
        J.tail.rotation.x = 0.16 + Math.sin(st.t * 1.4) * 0.07;
      }
      if (J.tail2) { J.tail2.rotation.y = -Math.sin(st.t * 1.9) * 0.3; J.tail2.rotation.x = 0.16; }
      if (J.earL) { J.earL.rotation.x = Math.sin(st.t * 0.9) * 0.05; J.earL.rotation.z = -0.28; }
      if (J.earR) { J.earR.rotation.x = Math.sin(st.t * 1.1) * 0.05; J.earR.rotation.z = 0.28; }
    }

    // shared extras
    if (J.wingL) {
      const flap = Math.sin(st.t * (a === 'run' ? 6 : 2.4)) * 0.22 + 0.16;
      J.wingL.rotation.y = flap; J.wingL.rotation.z = flap * 0.4;
      J.wingR.rotation.y = -flap; J.wingR.rotation.z = -flap * 0.4;
    }
    if (J.ornament) {
      J.ornament.rotation.y = st.t * 0.9;
      J.ornament.position.y = 0.72 + Math.sin(st.t * 1.5) * 0.03;
    }
    if (st.extra.aura) {
      st.extra.aura.material.opacity = 0.2 + Math.sin(st.t * 1.7) * 0.07;
    }
    // blink
    st.blinkT -= dt;
    if (st.blinkT <= 0) { st.blinkT = 2.4 + Math.random() * 3.2; st.eyeScaleY = 0.08; }
    st.eyeScaleY += (1 - st.eyeScaleY) * Math.min(1, dt * 12);
    if (st.extra.eyes) st.extra.eyes.forEach((e) => { e.scale.y = st.eyeScaleY; });

    // one-shot timers
    if (st.timer > 0) {
      st.timer -= dt;
      if (st.timer <= 0) { st.anim = 'idle'; }
    }
  }

  if (opts.glbUrl) {
    const loader = new GLTFLoader();
    loader.load(opts.glbUrl, (gltf) => {
      const model = gltf.scene;
      model.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const s = 1.9 / Math.max(0.001, size.y);
      model.scale.setScalar(s);
      model.position.y = -box.min.y * s;
      inner.add(model);
      if (gltf.animations && gltf.animations.length) {
        st.mixer = new THREE.AnimationMixer(model);
        st.clips = gltf.animations;
        st.actions = {};
        gltf.animations.forEach((clip) => { st.actions[clip.name.toLowerCase()] = st.mixer.clipAction(clip); });
        playClip('idle');
      }
    }, undefined, () => { /* fallback stays: procedural avatar */ });
  }

  function playClip(name) {
    if (!st.actions) return;
    const key = Object.keys(st.actions).find((k) => k.includes(name));
    if (!key) return;
    Object.values(st.actions).forEach((ac) => ac.fadeOut(0.2));
    st.actions[key].reset().fadeIn(0.2).play();
  }

  const api = {
    root,
    get anim() { return st.anim; },
    get config() { return st.config; },
    height: 1.95,
    setAnim(name, dur = 0) {
      st.anim = name;
      st.timer = dur;
      playClip(name);
    },
    setConfig(c) {
      st.config = deepMerge(defaultCharacter(), c);
      st.config.type = c.type === 'hybrid' ? 'hybrid' : 'human';
      build();
    },
    update(dt) {
      update(Math.min(dt, 0.05));
      if (st.mixer) st.mixer.update(Math.min(dt, 0.05));
    },
    dispose() { clear(); disposeObject(root); }
  };
  return api;
}
