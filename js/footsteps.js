/* Suara langkah kaki, lari, lompat, dan mendarat.
   Semua suara dibuat dari kode (Web Audio), jadi tidak perlu file mp3. */

let ctx = null;
let master = null;
let noise = null;
let lastGrounded = true;
let lastVelY = 0;
let stepDist = 0;
let stepSide = 1;

const INDOOR = new Set(['library', 'cafe', 'mall', 'station', 'observatory', 'mosque', 'galaxy', 'academy']);

/* tiap permukaan punya warna suara sendiri supaya terdengar wajar */
function surfaceFor(loc) {
  if (loc === 'moon') return { band: 360, q: 0.7, thump: 78, decay: 0.16, gain: 0.42, grit: 0.35 };
  if (INDOOR.has(loc)) return { band: 1050, q: 1.1, thump: 125, decay: 0.075, gain: 0.5, grit: 0.15 };
  if (loc === 'outdoor') return { band: 520, q: 0.8, thump: 86, decay: 0.13, gain: 0.46, grit: 0.7 };
  return { band: 620, q: 0.9, thump: 92, decay: 0.11, gain: 0.48, grit: 0.55 };
}

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    if (ctx.createDynamicsCompressor) {
      /* kompresor kecil supaya suara langkah tidak pecah saat lari */
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      master.connect(comp);
      comp.connect(ctx.destination);
    } else {
      master.connect(ctx.destination);
    }
    const len = Math.floor(ctx.sampleRate * 0.6);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return true;
  } catch {
    ctx = null;
    return false;
  }
}

function wake() {
  if (!ensure()) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
  window.addEventListener(ev, wake, { capture: true, passive: true });
});

function route(node, pan) {
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    node.connect(p);
    p.connect(master);
  } else {
    node.connect(master);
  }
}

function noiseBurst(t0, dur, type, freq, q, peak, pan) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.9 + Math.random() * 0.2;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  src.connect(f);
  f.connect(g);
  route(g, pan);
  src.start(t0, Math.random() * 0.25, dur + 0.05);
}

function thump(t0, freq, dur, peak) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, t0);
  o.frequency.exponentialRampToValueAtTime(freq * 0.55, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.009);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  route(g, 0);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

function canPlay() {
  if (!ctx) return false;
  if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); return false; }
  return ctx.state === 'running';
}

function playStep(loc, running, speed, pan) {
  if (!canPlay()) return;
  const s = surfaceFor(loc);
  const t0 = ctx.currentTime + 0.001;
  const vol = Math.min(1.05, 0.55 + speed / 16) * (running ? 1.05 : 1);
  const r = 0.92 + Math.random() * 0.16;
  /* tumit menapak: desis noise yang disaring */
  noiseBurst(t0, s.decay * (running ? 0.85 : 1), 'bandpass', s.band * r * (running ? 1.12 : 1), s.q,
    s.gain * vol * (0.8 + Math.random() * 0.2), pan);
  /* berat badan: dentum rendah */
  thump(t0, s.thump * r, 0.09, s.gain * vol * 0.55);
  /* ujung kaki menggeser pasir/lantai */
  noiseBurst(t0 + 0.035, s.decay * 1.1, 'highpass', 900, 0.6, s.gain * vol * s.grit * 0.22, pan * 0.6);
  /* lari: ada gesekan tambahan saat menolak tanah */
  if (running) noiseBurst(t0 + 0.09, 0.09, 'bandpass', s.band * 1.6 * r, 1.0, s.gain * vol * 0.18, -pan * 0.5);
}

function playJump(loc) {
  if (!canPlay()) return;
  const s = surfaceFor(loc);
  const t0 = ctx.currentTime + 0.001;
  /* tolakan kaki */
  noiseBurst(t0, 0.07, 'bandpass', s.band * 1.05, s.q, s.gain * 0.7, 0);
  thump(t0, s.thump * 1.05, 0.07, s.gain * 0.35);
  /* desiran angin naik saat badan meloncat */
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(380, t0 + 0.03);
  f.frequency.exponentialRampToValueAtTime(1500, t0 + 0.28);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0 + 0.02);
  g.gain.linearRampToValueAtTime(0.07, t0 + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.34);
  src.connect(f);
  f.connect(g);
  route(g, 0);
  src.start(t0 + 0.02, Math.random() * 0.25, 0.4);
}

function playLand(loc, impact) {
  if (!canPlay()) return;
  const s = surfaceFor(loc);
  const t0 = ctx.currentTime + 0.001;
  /* makin cepat jatuhnya, makin keras bunyinya */
  const k = Math.max(0.35, Math.min(1, impact / 9));
  noiseBurst(t0, s.decay * 1.5, 'bandpass', s.band * 0.82, s.q * 0.9, s.gain * 1.15 * k, -0.05);
  thump(t0, s.thump * 0.82, 0.16, s.gain * 1.0 * k);
  noiseBurst(t0 + 0.012, s.decay * 1.1, 'highpass', 1000, 0.6, s.gain * 0.2 * k * s.grit, 0.08);
  /* jatuh dari tinggi: kaki satunya ikut mendarat */
  if (k > 0.7) noiseBurst(t0 + 0.05, 0.1, 'bandpass', s.band * 1.02, s.q, s.gain * 0.45 * k, 0.1);
}

export function updateFootsteps(dt, player) {
  if (!player) return;
  const loc = player.locName || 'city';
  const grounded = !!player.grounded;

  if (lastGrounded && !grounded) {
    if (player.vel.y > 0.5) playJump(loc);
    stepDist = 0;
  } else if (!lastGrounded && grounded) {
    playLand(loc, Math.max(Math.abs(lastVelY), 2.5));
    stepDist = 0;
  }

  if (grounded && player.speed > 0.6) {
    const running = !!player.running || player.speed > 4.4 || player.animName === 'run';
    const stride = running ? 2.05 : 1.45;
    stepDist += player.speed * dt;
    if (stepDist >= stride) {
      stepDist -= stride;
      stepSide = -stepSide;
      playStep(loc, running, player.speed, stepSide * 0.16);
    }
  } else if (grounded) {
    stepDist = Math.max(0, stepDist - dt * 0.8);
  }

  lastGrounded = grounded;
  lastVelY = player.vel.y;
}
