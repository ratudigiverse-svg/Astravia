// telescope.js - fitur teleskop interaktif modular
// API: initTelescope(), toggleTelescope(true/false), window.toggleTelescope
import { celestialObjects, telescopeConfig as CFG } from "./celestialData.js";
export { celestialObjects, CFG as telescopeConfig };

let overlay = null;
let canvas = null;
let ctx = null;
let infoCard = null;
let zoomSlider = null;
let zoomValEl = null;
let coordEl = null;
let lockBadge = null;
let rafId = null;
let active = false;

// Camera state (world space)
const cam = { x: 0, y: 0, zoom: 4 };
const keys = {};
let dragging = false;
let lastPointer = null;
let stars = [];
let W = window.innerWidth, H = window.innerHeight;
let lockedTarget = null;
let lockAnim = 0; // 0..1
let vrAutoFs = false;

// Mirror / fullscreen helpers reused loosely
let mirrorCanvas = null;

function $(sel, root = document) { return root.querySelector(sel); }

function baseScale() {
  return Math.min(W, H) / 1200;
}

function worldToScreen(wx, wy) {
  const s = baseScale() * cam.zoom;
  return {
    x: (wx - cam.x) * s + W / 2,
    y: (wy - cam.y) * s + H / 2
  };
}

function screenToWorld(sx, sy) {
  const s = baseScale() * cam.zoom;
  return {
    x: (sx - W / 2) / s + cam.x,
    y: (sy - H / 2) / s + cam.y
  };
}

function genStars() {
  stars = [];
  const r = CFG.worldRange;
  for (let i = 0; i < CFG.starCount; i++) {
    stars.push({
      x: (Math.random() * 2 - 1) * r,
      y: (Math.random() * 2 - 1) * r,
      b: 0.3 + Math.random() * 0.7,
      sz: 0.5 + Math.random() * 1.6,
      sp: 0.5 + Math.random() * 2.5,
      ph: Math.random() * Math.PI * 2
    });
  }
}

function buildOverlay() {
  if (overlay) return;
  // CSS
  if (!document.getElementById("telCss")) {
    const link = document.createElement("link");
    link.id = "telCss";
    link.rel = "stylesheet";
    link.href = "css/telescope.css";
    document.head.appendChild(link);
  }
  overlay = document.createElement("div");
  overlay.id = "telOverlay";
  overlay.innerHTML = `
    <canvas id="telCanvas"></canvas>
    <div class="tel-lens-ring"></div>
    <div class="tel-lens-border"></div>
    <div class="tel-scanlines"></div>
    <button class="tel-close" id="telClose">✕ Tutup</button>
    <div class="tel-hud">
      <div class="tel-hud-top">
        <div class="tel-panel">
          <div class="label">Koordinat Pandangan</div>
          <div class="value" id="telCoord">X: 0.0  Y: 0.0</div>
          <div class="label" style="margin-top:6px">Zoom</div>
          <div class="value" id="telZoomRead">1.0x</div>
        </div>
        <div class="tel-panel tel-status">
          <div class="label">Mode</div>
          <div class="value">Teleskop Astronomi</div>
          <div class="tel-lock-badge" id="telLockBadge">TARGET TERKUNCI</div>
        </div>
      </div>
    </div>
    <div class="tel-hud-bottom">
      <div class="tel-zoom-row">
        <label>Zoom</label>
        <input type="range" id="telZoom" min="${CFG.minZoom}" max="${CFG.maxZoom}" step="0.1" value="${cam.zoom}" />
        <span class="tel-zoom-val" id="telZoomVal">${cam.zoom.toFixed(1)}x</span>
      </div>
      <div class="tel-hint">Seret mouse / sentuh untuk menggeser · WASD / panah untuk navigasi · Scroll untuk zoom</div>
    </div>
    <div class="tel-infocard" id="telInfoCard">
      <div class="ic-pin"></div>
      <div class="ic-name" id="telIcName"></div>
      <div class="ic-type" id="telIcType"></div>
      <div class="ic-dist" id="telIcDist"></div>
      <div class="ic-desc" id="telIcDesc"></div>
    </div>
  `;
  document.body.appendChild(overlay);
  canvas = overlay.querySelector("#telCanvas");
  ctx = canvas.getContext("2d");
  infoCard = overlay.querySelector("#telInfoCard");
  zoomSlider = overlay.querySelector("#telZoom");
  zoomValEl = overlay.querySelector("#telZoomVal");
  coordEl = overlay.querySelector("#telCoord");
  lockBadge = overlay.querySelector("#telLockBadge");

  // events
  overlay.querySelector("#telClose").addEventListener("click", () => toggleTelescope(false));
  zoomSlider.addEventListener("input", (e) => {
    cam.zoom = parseFloat(e.target.value);
    updateZoomUI();
  });
  canvas.addEventListener("mousedown", onPointerDown);
  canvas.addEventListener("mousemove", onPointerMove);
  window.addEventListener("mouseup", onPointerUp);
  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  genStars();
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function updateZoomUI() {
  zoomSlider.value = cam.zoom;
  zoomValEl.textContent = cam.zoom.toFixed(1) + "x";
  const zr = overlay.querySelector("#telZoomRead");
  if (zr) zr.textContent = cam.zoom.toFixed(1) + "x";
}

function onPointerDown(e) {
  dragging = true;
  lastPointer = { x: e.clientX, y: e.clientY };
  canvas.classList.add("dragging");
}
function onPointerMove(e) {
  if (!dragging || !lastPointer) return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  lastPointer = { x: e.clientX, y: e.clientY };
  const s = baseScale() * cam.zoom;
  cam.x -= dx / s;
  cam.y -= dy / s;
}
function onPointerUp() {
  dragging = false;
  canvas.classList.remove("dragging");
  lastPointer = null;
}

function onTouchStart(e) {
  if (e.touches.length === 1) {
    dragging = true;
    lastPointer = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
}
function onTouchMove(e) {
  if (!dragging || e.touches.length !== 1) return;
  e.preventDefault();
  const t = e.touches[0];
  const dx = t.clientX - lastPointer.x;
  const dy = t.clientY - lastPointer.y;
  lastPointer = { x: t.clientX, y: t.clientY };
  const s = baseScale() * cam.zoom;
  cam.x -= dx / s;
  cam.y -= dy / s;
}
function onTouchEnd() { dragging = false; lastPointer = null; }

function onWheel(e) {
  e.preventDefault();
  const delta = e.deltaY > 0 ? -1 : 1;
  cam.zoom = Math.max(CFG.minZoom, Math.min(CFG.maxZoom, cam.zoom + delta * 2));
  updateZoomUI();
}

function onKeyDown(e) {
  if (!active) return;
  keys[e.key.toLowerCase()] = true;
  if (e.key === "Escape") toggleTelescope(false);
}
function onKeyUp(e) { keys[e.key.toLowerCase()] = false; }

function updateKeys(dt) {
  const speed = 220 / Math.max(1, cam.zoom);
  if (keys["w"] || keys["arrowup"]) cam.y -= speed * dt;
  if (keys["s"] || keys["arrowdown"]) cam.y += speed * dt;
  if (keys["a"] || keys["arrowleft"]) cam.x -= speed * dt;
  if (keys["d"] || keys["arrowright"]) cam.x += speed * dt;
}

// Drawing helpers
function drawStars(t) {
  for (const st of stars) {
    const p = worldToScreen(st.x, st.y);
    if (p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) continue;
    const tw = 0.6 + 0.4 * Math.sin(t * st.sp + st.ph);
    const a = st.b * tw;
    ctx.fillStyle = `rgba(220,230,255,${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, st.sz, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawObject(o, t) {
  const p = worldToScreen(o.x, o.y);
  const r = o.size * baseScale() * cam.zoom;
  if (r < 0.5) return;
  // glow
  const grd = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 2.2);
  grd.addColorStop(0, o.glow + "55");
  grd.addColorStop(1, "transparent");
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  if (o.kind === "moon") {
    const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.6, o.color);
    g.addColorStop(1, "#6a6a6a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // craters
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < 5; i++) {
      const cx = p.x + Math.cos(i * 1.3) * r * 0.4;
      const cy = p.y + Math.sin(i * 1.3) * r * 0.35;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (o.kind === "saturn") {
    // rings
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.35);
    const rg = ctx.createRadialGradient(0, 0, r * 1.1, 0, 0, r * 2.0);
    rg.addColorStop(0, "rgba(220,200,150,0.0)");
    rg.addColorStop(0.4, "rgba(220,200,150,0.5)");
    rg.addColorStop(0.7, "rgba(180,160,110,0.35)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.0, 0, Math.PI * 2);
    ctx.fill();
    // hole
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
    // planet
    const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, "#f3e2b0");
    g.addColorStop(1, o.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.kind === "jupiter") {
    const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, "#f0d9b0");
    g.addColorStop(1, o.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // bands
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(180,120,70,0.35)";
    for (let i = -3; i <= 3; i++) {
      ctx.fillRect(p.x - r, p.y + i * r * 0.22 - r * 0.08, r * 2, r * 0.12);
    }
    // red spot
    ctx.fillStyle = "rgba(180,60,40,0.7)";
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.25, p.y + r * 0.1, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (o.kind === "blackhole") {
    // accretion disk
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.4);
    const dg = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 2.6);
    dg.addColorStop(0, "rgba(255,120,40,0.0)");
    dg.addColorStop(0.3, "rgba(255,120,40,0.85)");
    dg.addColorStop(0.6, "rgba(255,60,20,0.4)");
    dg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // dark core
    const cg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    cg.addColorStop(0, "#000000");
    cg.addColorStop(0.7, "#050508");
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // photon ring
    ctx.strokeStyle = "rgba(255,200,120,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.05, 0, Math.PI * 2);
    ctx.stroke();
  } else if (o.kind === "galaxy") {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.4);
    // disk
    const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gg.addColorStop(0, "rgba(255,240,200,0.9)");
    gg.addColorStop(0.3, "rgba(180,200,255,0.6)");
    gg.addColorStop(0.7, "rgba(120,140,220,0.25)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // spiral arms dots
    ctx.fillStyle = "rgba(220,230,255,0.7)";
    for (let i = 0; i < 120; i++) {
      const ang = i * 0.35;
      const rad = (i / 120) * r * 0.9;
      const x = Math.cos(ang) * rad + (Math.random() - 0.5) * 6;
      const y = Math.sin(ang) * rad * 0.45 + (Math.random() - 0.5) * 6;
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // generic planet
    const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, o.glow);
    g.addColorStop(1, o.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // label when zoomed enough
  if (cam.zoom >= 6) {
    ctx.fillStyle = "rgba(220,235,255,0.85)";
    ctx.font = "12px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(o.name, p.x, p.y + r + 16);
  }
}

function findTarget() {
  const cx = W / 2;
  const cy = H / 2;
  let best = null;
  let bestD = CFG.lockRadius;
  for (const o of celestialObjects) {
    const p = worldToScreen(o.x, o.y);
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d < bestD) {
      bestD = d;
      best = { o, p, d };
    }
  }
  if (best && cam.zoom >= CFG.lockZoom) return best;
  return null;
}

function drawCrosshair() {
  const cx = W / 2;
  const cy = H / 2;
  ctx.save();
  ctx.strokeStyle = "rgba(120,200,255,0.9)";
  ctx.lineWidth = 1.5;
  const gap = 8;
  const len = 18;
  // horizontal
  ctx.beginPath();
  ctx.moveTo(cx - len - gap, cy); ctx.lineTo(cx - gap, cy);
  ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + len + gap, cy);
  ctx.stroke();
  // vertical
  ctx.beginPath();
  ctx.moveTo(cx, cy - len - gap); ctx.lineTo(cx, cy - gap);
  ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + len + gap);
  ctx.stroke();
  // center dot
  ctx.fillStyle = "rgba(120,200,255,1)";
  ctx.beginPath();
  ctx.arc(cx, cy, 2, 0, Math.PI * 2);
  ctx.fill();
  // outer circle
  ctx.strokeStyle = "rgba(120,200,255,0.4)";
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLockFrame(t, target) {
  const { p, o } = target;
  const r = o.size * baseScale() * cam.zoom;
  const frameR = r + 18 + 6 * Math.sin(t * 4);
  const cx = p.x, cy = p.y;
  ctx.save();
  ctx.strokeStyle = "rgba(120,255,170,0.95)";
  ctx.lineWidth = 2;
  const bracket = 14;
  // four corner brackets
  const corners = [
    [cx - frameR, cy - frameR],
    [cx + frameR, cy - frameR],
    [cx - frameR, cy + frameR],
    [cx + frameR, cy + frameR]
  ];
  for (const [x, y] of corners) {
    const sx = x < cx ? 1 : -1;
    const sy = y < cy ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(x, y + sy * bracket);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * bracket, y);
    ctx.stroke();
  }
  // pointer line from crosshair to target
  const ccx = W / 2;
  const ccy = H / 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = "rgba(120,255,170,0.6)";
  ctx.beginPath();
  ctx.moveTo(ccx, ccy);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function updateInfoCard(target) {
  if (!target) {
    infoCard.classList.remove("show");
    lockBadge.classList.remove("on");
    lockedTarget = null;
    lockAnim = 0;
    return;
  }
  const { o, p } = target;
  // position card beside object
  const cardW = 260;
  let left = p.x + 40;
  let top = p.y - 40;
  if (left + cardW > window.innerWidth - 10) left = p.x - cardW - 40;
  if (top < 10) top = 10;
  if (top + 160 > window.innerHeight) top = window.innerHeight - 170;
  infoCard.style.left = left + "px";
  infoCard.style.top = top + "px";
  overlay.querySelector("#telIcName").textContent = o.name;
  overlay.querySelector("#telIcType").textContent = o.type;
  overlay.querySelector("#telIcDist").textContent = "Jarak: " + o.distance;
  overlay.querySelector("#telIcDesc").textContent = o.desc;
  infoCard.classList.add("show");
  lockBadge.classList.add("on");
  lockedTarget = o;
}

function render(t) {
  if (!active) return;
  const now = t / 1000;
  // update keys
  updateKeys(1 / 60);
  // clamp cam
  const r = CFG.worldRange;
  cam.x = Math.max(-r, Math.min(r, cam.x));
  cam.y = Math.max(-r, Math.min(r, cam.y));

  // clear
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, W, H);

  // nebula background
  const ng = ctx.createRadialGradient(W * 0.3, H * 0.4, 50, W * 0.3, H * 0.4, W * 0.9);
  ng.addColorStop(0, "rgba(40,60,140,0.35)");
  ng.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = ng;
  ctx.fillRect(0, 0, W, H);

  drawStars(now);
  // draw objects (farther first by y? simple: draw all)
  for (const o of celestialObjects) drawObject(o, now);

  const target = findTarget();
  if (target) {
    lockAnim = Math.min(1, lockAnim + 0.08);
    drawLockFrame(now, target);
  } else {
    lockAnim = Math.max(0, lockAnim - 0.08);
  }
  drawCrosshair();

  // update info card & ui
  updateInfoCard(target);
  if (coordEl) coordEl.textContent = `X: ${cam.x.toFixed(1)}  Y: ${cam.y.toFixed(1)}`;
  updateZoomUI();

  rafId = requestAnimationFrame(render);
}

function startLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(render);
}
function stopLoop() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
}

export function toggleTelescope(on) {
  if (on === undefined) on = !active;
  buildOverlay();
  active = !!on;
  overlay.classList.toggle("active", active);
  document.body.style.overflow = active ? "hidden" : "";
  if (active) {
    resizeCanvas();
    genStars();
    startLoop();
  } else {
    stopLoop();
    infoCard.classList.remove("show");
    lockBadge.classList.remove("on");
  }
  return active;
}

export function initTelescope() {
  buildOverlay();
  // expose
  window.toggleTelescope = toggleTelescope;
  return { toggleTelescope };
}

// auto init on load
if (typeof window !== "undefined") {
  const _init = () => { try { initTelescope(); } catch (e) { console.warn("telescope init:", e); } };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", _init);
  else _init();
}
