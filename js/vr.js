/* ASTRAVIA VR: WebXR mode for Meta Quest 2 (and other WebXR headsets).
   - stereo rendering through renderer.xr
   - first-person avatar: you see your own body, hands and feet; the head is
     hidden so it never blocks the view, and the limbs animate while walking
   - no room-scale boundary: bounded-floor is never requested, walking is free
     with the left stick, and physical steps inside the tracking space move
     the visible body with the headset
   - left stick: walk, right stick: snap turn
   - trigger: interact, A/X: jump, B/Y: sprint / close 2D panel, thumbstick click: sprint
   - left grip: travel to next location, right grip: recenter view
   - floating 3D HUD panel (canvas texture) readable inside the headset
   - mirrored screen keeps working; player position stays synced through the
     existing multiplayer room (net.sendPos) */
import * as THREE from 'three';

const TURN_ANGLE = Math.PI / 6;      /* 30 degrees per snap */
const DEADZONE = 0.2;
const TURN_THRESHOLD = 0.55;
const TRAVEL_ORDER = ['city', 'library', 'cafe', 'mall', 'mosque'];

export function vrDeviceLabel() {
  const ua = navigator.userAgent || '';
  if (/Quest\s*2/i.test(ua)) return 'Meta Quest 2';
  if (/Quest\s*3/i.test(ua)) return 'Meta Quest 3';
  if (/Quest\s*Pro/i.test(ua)) return 'Meta Quest Pro';
  if (/OculusBrowser|\bQuest\b/i.test(ua)) return 'Meta Quest';
  if (/Pico/i.test(ua)) return 'Pico';
  return 'Perangkat ini';
}

export function createVR(opts) {
  const {
    renderer, scene, camera, controls,
    getPlayer, getMode, getLocation, getNearestSpot, getStamina, isDirtyUI,
    onInteract, onJump, onToast, onTravel, onRestore
  } = opts;

  const rig = new THREE.Group();
  rig.name = 'xrRig';
  scene.add(rig);

  /* XR stays enabled so a tap on the VR button can open the session
     immediately, without an extra setup step inside the gesture */
  renderer.xr.enabled = true;
  try { renderer.xr.setReferenceSpaceType('local-floor'); } catch { /* older three */ }

  const api = {
    active: false,
    supported: false,
    lastError: '',
    device: vrDeviceLabel(),
    move: { x: 0, z: 0 },
    running: false
  };

  let session = null;
  let starting = false;
  const prevButtons = new WeakMap();
  let snapArmed = true;
  let lastTurnAt = 0;
  let panelTimer = 0;
  let panelKey = '';
  let pulseUntil = 0;
  const bodySprites = [];

  /* ---------- floating HUD panel ---------- */
  const pc = document.createElement('canvas');
  pc.width = 1024; pc.height = 512;
  const ctx = pc.getContext('2d');
  const panelTex = new THREE.CanvasTexture(pc);
  panelTex.colorSpace = THREE.SRGBColorSpace;
  panelTex.anisotropy = 4;
  const panelMat = new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, depthTest: false, depthWrite: false });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.48), panelMat);
  panel.position.set(0, 1.18, -1.75);
  panel.renderOrder = 999;
  panel.visible = false;
  rig.add(panel);

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrapLines(text, maxWidth, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (!cur || ctx.measureText(test).width <= maxWidth) { cur = test; continue; }
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines) {
        lines[lines.length - 1] += ' …';
        cur = '';
        break;
      }
    }
    if (cur) {
      if (lines.length < maxLines) lines.push(cur);
      else lines[lines.length - 1] += ' …';
    }
    return lines;
  }

  const isShown = (el) => !!el && !el.classList.contains('hidden') && el.style.display !== 'none';
  const cleanText = (s) => String(s || '').replace(/\s+/g, ' ').trim();

  /* read an open 2D dialog/modal so it can be shown inside the headset */
  function readOpenUI() {
    const dialog = document.getElementById('dialog');
    const modal = document.getElementById('modal');
    if (isShown(dialog)) {
      return {
        kind: 'dialog',
        title: cleanText(dialog.querySelector('#dlgWho')?.textContent) || 'Percakapan',
        body: cleanText(dialog.querySelector('#dlgBody')?.textContent),
        actions: [...dialog.querySelectorAll('#dlgActions button')].map((b) => cleanText(b.textContent)).filter(Boolean)
      };
    }
    if (isShown(modal)) {
      return {
        kind: 'panel',
        title: cleanText(modal.querySelector('#modalTitle')?.textContent) || 'Panel',
        body: cleanText(modal.querySelector('#modalBody')?.textContent),
        actions: [...modal.querySelectorAll('#modalBody .btn-gold')].map((b) => cleanText(b.textContent)).filter(Boolean).slice(0, 1)
      };
    }
    return null;
  }

  /* Trigger on an open dialog/panel picks its main action */
  function confirmVR() {
    const dialog = document.getElementById('dialog');
    const modal = document.getElementById('modal');
    if (isShown(dialog)) {
      const btn = dialog.querySelector('#dlgActions .btn-gold') || dialog.querySelector('#dlgActions button') || document.getElementById('dlgClose');
      btn?.click();
    } else if (isShown(modal)) {
      const btn = modal.querySelector('#modalBody .btn-gold') || document.getElementById('modalClose');
      btn?.click();
    }
  }

  function drawPanel(prompt, stamina, dirty, overlay) {
    if (!ctx) return;
    const W = pc.width, H = pc.height;
    ctx.clearRect(0, 0, W, H);
    roundRect(ctx, 8, 8, W - 16, H - 16, 36);
    ctx.fillStyle = 'rgba(9,14,30,0.86)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(232,196,106,0.65)';
    ctx.stroke();

    ctx.textBaseline = 'top';
    ctx.fillStyle = '#e8c46a';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText('ASTRAVIA  ·  VR', 44, 34);
    ctx.font = '500 24px system-ui, sans-serif';
    ctx.fillStyle = '#cbb98a';
    ctx.textAlign = 'right';
    ctx.fillText(api.device, W - 44, 40);
    ctx.textAlign = 'left';

    const loc = (getLocation && getLocation()) || { name: 'Kota Astravia' };
    ctx.fillStyle = '#f7f1e4';
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText(String(loc.name || 'Astravia').slice(0, 26), 44, 92);

    /* an open conversation or panel is drawn inside the VR panel, so the
       player can read and continue without leaving the headset */
    if (overlay) {
      ctx.fillStyle = '#e8c46a';
      ctx.font = '700 36px system-ui, sans-serif';
      ctx.fillText(String(overlay.title).slice(0, 40), 44, 158);
      ctx.fillStyle = '#f7f1e4';
      ctx.font = '500 27px system-ui, sans-serif';
      const lines = wrapLines(overlay.body, W - 88, 6);
      lines.forEach((ln, i) => ctx.fillText(ln, 44, 210 + i * 36));
      ctx.fillStyle = '#9fe0ff';
      ctx.font = '600 26px system-ui, sans-serif';
      const main = overlay.actions && overlay.actions[0] ? ('Trigger: ' + overlay.actions[0]) : 'Trigger: lanjut';
      ctx.fillText((main + '  ·  B/Y: tutup').slice(0, 52), 44, 456);
      panelTex.needsUpdate = true;
      return;
    }

    ctx.font = '600 30px system-ui, sans-serif';
    if (dirty) {
      ctx.fillStyle = '#9fe0ff';
      ctx.fillText('Panel 2D terbuka — tekan B/Y untuk menutup', 44, 168);
    } else if (prompt) {
      ctx.fillStyle = '#9fe0ff';
      ctx.fillText(('Trigger: ' + prompt).slice(0, 44), 44, 168);
    } else {
      ctx.fillStyle = '#9aa0b8';
      ctx.fillText('Dekati titik bercahaya, lalu tekan Trigger', 44, 168);
    }

    /* stamina bar */
    const ratio = stamina ? Math.max(0, Math.min(1, stamina.ratio)) : 1;
    const barX = 44, barY = 232, barW = 430, barH = 26;
    roundRect(ctx, barX, barY, barW, barH, 13);
    ctx.fillStyle = 'rgba(247,241,228,0.12)';
    ctx.fill();
    if (ratio > 0.01) {
      roundRect(ctx, barX, barY, Math.max(26, barW * ratio), barH, 13);
      ctx.fillStyle = stamina && stamina.exhausted ? '#e86a6a' : (ratio < 0.3 ? '#e8a46a' : '#7fe0b0');
      ctx.fill();
    }
    ctx.fillStyle = '#cbb98a';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(api.running ? 'LARI AKTIF' : 'STAMINA', barX + barW + 22, barY + 1);

    ctx.fillStyle = '#cbb98a';
    ctx.font = '500 25px system-ui, sans-serif';
    ctx.fillText('Stick kiri: jalan bebas  ·  Stick kanan: putar  ·  A/X: lompat', 44, 296);
    ctx.fillText('Trigger: aksi  ·  B/Y: lari / tutup  ·  Tombol stick: lari', 44, 336);
    ctx.fillText('Grip kiri: pindah lokasi  ·  Grip kanan: reset arah', 44, 376);

    ctx.fillStyle = 'rgba(159,224,255,0.85)';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('Sinkron real-time: posisi, avatar, chat, video & aktivitas', 44, 434);
    panelTex.needsUpdate = true;
  }

  /* ---------- controller visuals (simple rays) ---------- */
  const rays = [];
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1.15)
    ]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: i === 0 ? 0x8fd4ff : 0xe8c46a, transparent: true, opacity: 0.85
    }));
    c.add(line);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 10, 10),
      new THREE.MeshBasicMaterial({ color: i === 0 ? 0x8fd4ff : 0xe8c46a, transparent: true, opacity: 0.9 })
    );
    tip.position.set(0, 0, -1.15);
    c.add(tip);
    c.visible = false;
    /* child of the rig: the rays follow the player's virtual position */
    rig.add(c);
    c.addEventListener('connected', () => { c.visible = true; });
    c.addEventListener('disconnected', () => { c.visible = false; });
    rays.push(c);
  }

  /* ---------- first-person body (hands + feet visible) ---------- */
  function setFirstPersonBody(player, on) {
    const ch = player?.character;
    if (ch && typeof ch.setFirstPerson === 'function') ch.setFirstPerson(on);
    const g = player?.group;
    if (!g) return;
    if (on) {
      bodySprites.length = 0;
      g.traverse((o) => {
        if (o.isSprite && o.visible) { o.visible = false; bodySprites.push(o); }
      });
    } else {
      bodySprites.forEach((o) => { o.visible = true; });
      bodySprites.length = 0;
    }
  }

  async function refreshSupport() {
    if (!('xr' in navigator) || !navigator.xr?.isSessionSupported) { api.supported = false; return false; }
    try { api.supported = await navigator.xr.isSessionSupported('immersive-vr'); }
    catch { api.supported = false; }
    return api.supported;
  }
  refreshSupport();

  function haptic(src, intensity = 0.35, ms = 35) {
    try {
      const act = src?.gamepad?.hapticActuators?.[0] || src?.gamepad?.hapticActuators;
      if (act?.pulse) act.pulse(intensity, ms);
    } catch { /* not supported */ }
  }

  /* ---------- session lifecycle ---------- */
  async function start() {
    if (api.active || starting) return false;
    if (getMode && getMode() !== 'game') { onToast?.('Masuk ke dunia dulu sebelum mengaktifkan VR.'); return false; }
    const player = getPlayer && getPlayer();
    if (!player) { onToast?.('Karakter belum siap.'); return false; }
    api.lastError = '';
    const xr = navigator.xr;
    if (!xr || !xr.requestSession) {
      api.supported = false;
      api.lastError = 'WebXR tidak tersedia di browser ini.';
      onToast?.('Browser ini tidak mendukung WebXR. Buka di Meta Quest Browser.');
      return false;
    }
    starting = true;
    try {
      /* request the session first, inside the tap gesture: awaiting a support
         check or a timer before this can lose the gesture on Quest Browser.
         bounded-floor is deliberately NOT requested: no room-scale play-area
         boundary is created or enforced by the app. */
      const s = await xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'hand-tracking']
      });
      session = s;
      api.supported = true;
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType('local-floor');
      try { renderer.xr.setFoveation?.(1); } catch { /* not supported */ }
      s.addEventListener('end', onSessionEnd);

      /* put the orbit camera under the rig and line the rig up with the old view */
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const yaw = Math.atan2(-dir.x, -dir.z);
      rig.position.set(player.pos.x, player.pos.y, player.pos.z);
      rig.rotation.set(0, yaw, 0);
      rig.add(camera);
      camera.position.set(0, 0, 0);
      camera.rotation.set(0, 0, 0);
      controls.enabled = false;

      /* keep the avatar visible: in VR the player is a person, with hands
         and feet below the headset; only the avatar's head is hidden */
      player.group.visible = true;
      setFirstPersonBody(player, true);
      panel.visible = true;
      api.move.x = 0; api.move.z = 0;
      api.running = false;
      snapArmed = true;
      prevButtonsSnapshotClear();
      document.body.classList.add('vr-active');

      await renderer.xr.setSession(s);
      api.active = true;
      drawPanel('', getStamina && getStamina(), false);
      panelTex.needsUpdate = true;
      onToast?.('Mode VR aktif — tubuh, tangan, dan kaki terlihat. Jalan bebas tanpa batas roomscale.');
      return true;
    } catch (err) {
      console.warn('VR start failed', err);
      api.lastError = String((err && (err.message || err.name)) || 'Tidak diketahui');
      session = null;
      starting = false;
      onToast?.('Gagal masuk mode VR: ' + api.lastError);
      refreshSupport();
      try { if (renderer.xr.isPresenting) await renderer.xr.getSession()?.end(); } catch { /* ignore */ }
      return false;
    } finally {
      starting = false;
    }
  }

  function prevButtonsSnapshotClear() { /* WeakMap clears itself; kept for clarity */ }

  async function end() {
    try { if (session) await session.end(); } catch { /* ignore */ }
  }

  function onSessionEnd() {
    api.active = false;
    session = null;
    api.move.x = 0; api.move.z = 0;
    api.running = false;
    document.body.classList.remove('vr-active');
    panel.visible = false;
    rays.forEach((c) => { c.visible = false; c.userData.inputSource = null; });

    /* camera back to the orbit view */
    if (camera.parent === rig) {
      rig.remove(camera);
      scene.add(camera);
    }
    controls.enabled = true;
    const player = getPlayer && getPlayer();
    if (player) {
      setFirstPersonBody(player, false);
      player.group.visible = true;
      player.group.position.set(player.pos.x, player.pos.y, player.pos.z);
      player.vel.x = 0; player.vel.z = 0;
    }
    try { onRestore?.(); } catch { /* ignore */ }
    onToast?.('Mode VR selesai. Kamu kembali ke tampilan layar.');
  }

  function toggle() { return api.active ? end() : start(); }

  /* ---------- per-frame update (only while presenting) ---------- */
  const tmpDir = new THREE.Vector3();
  const panelFwd = new THREE.Vector3();

  function pollSource(src, index, now) {
    const gp = src.gamepad;
    if (!gp) return;
    const hand = src.handedness || (index === 0 ? 'left' : 'right');
    const axes = gp.axes || [];
    const ax = axes.length >= 4 ? axes[2] : (axes[0] || 0);
    const ay = axes.length >= 4 ? axes[3] : (axes[1] || 0);
    const btn = (i) => !!(gp.buttons && gp.buttons[i] && gp.buttons[i].pressed);
    const state = {
      trigger: btn(0), grip: btn(1), stick: btn(3), a: btn(4), b: btn(5)
    };
    const prev = prevButtons.get(gp) || {};
    const pressed = (name) => state[name] && !prev[name];
    prevButtons.set(gp, state);

    /* thumbstick movement */
    let mx = 0, my = 0, tx = 0;
    if (Math.abs(ax) > DEADZONE || Math.abs(ay) > DEADZONE) {
      mx = Math.abs(ax) > DEADZONE ? ax : 0;
      my = Math.abs(ay) > DEADZONE ? ay : 0;
      tx = mx;
    }
    if (hand === 'left') {
      api.move.x += mx;
      api.move.z += -my;
    } else if (hand === 'right') {
      /* snap turn with a latch so one push = one turn */
      if (Math.abs(tx) > TURN_THRESHOLD) {
        if (snapArmed && now - lastTurnAt > 260) {
          const step = Math.sign(tx) * TURN_ANGLE;
          rig.rotation.y -= step;
          lastTurnAt = now;
          snapArmed = false;
          haptic(src, 0.25, 25);
        }
      } else if (Math.abs(tx) < 0.25) {
        snapArmed = true;
      }
    }

    /* trigger: interact; on an open dialog/panel it picks the main action */
    if (pressed('trigger')) {
      haptic(src, 0.4, 40);
      if (isDirtyUI && isDirtyUI()) {
        confirmVR();
      } else {
        onInteract?.();
      }
    }
    /* A / X: jump */
    if (pressed('a')) { onJump?.(); haptic(src, 0.3, 30); }
    /* B / Y: close panel if open, else toggle sprint */
    if (pressed('b')) {
      if (isDirtyUI && isDirtyUI()) {
        const modal = document.getElementById('modal');
        const dialog = document.getElementById('dialog');
        if (dialog && !dialog.classList.contains('hidden')) document.getElementById('dlgClose')?.click();
        else if (modal && !modal.classList.contains('hidden')) document.getElementById('modalClose')?.click();
      } else {
        api.running = !api.running;
        haptic(src, 0.3, 25);
      }
    }
    /* thumbstick click: sprint toggle */
    if (pressed('stick')) {
      api.running = !api.running;
      haptic(src, 0.3, 25);
    }
    /* grip: left = next location, right = recenter view */
    if (pressed('grip')) {
      if (hand === 'left') {
        const cur = (getLocation && getLocation())?.id || 'city';
        const i = TRAVEL_ORDER.indexOf(cur);
        const next = TRAVEL_ORDER[(i + 1) % TRAVEL_ORDER.length];
        onTravel?.(next);
        haptic(src, 0.35, 30);
      } else {
        camera.getWorldDirection(tmpDir);
        const yaw = Math.atan2(-tmpDir.x, -tmpDir.z);
        rig.rotation.y -= yaw;
        haptic(src, 0.3, 25);
      }
    }
  }

  api.update = function update(dt, elapsed) {
    if (!api.active) return;
    const player = getPlayer && getPlayer();
    if (!player) return;
    const now = performance.now();

    rig.position.set(player.pos.x, player.pos.y, player.pos.z);

    /* body faces where the headset looks */
    camera.getWorldDirection(tmpDir);
    if (tmpDir.lengthSq() > 0.0001) {
      const yaw = Math.atan2(-tmpDir.x, -tmpDir.z);
      let diff = yaw - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * Math.min(1, dt * 14);
      player.group.rotation.y = player.facing;
    }

    /* Keep the visible body under the headset. A physical step inside the
       tracking space (camera local x/z) moves the avatar with the player, so
       the hands and feet stay in view. Rig locomotion is not limited to any
       room or guardian area: the stick can walk across the whole location. */
    const body = player.group;
    if (body && body.visible) {
      const ox = camera.position.x || 0, oz = camera.position.z || 0;
      const ry = rig.rotation.y;
      body.position.set(
        player.pos.x + ox * Math.cos(ry) + oz * Math.sin(ry),
        player.pos.y,
        player.pos.z - ox * Math.sin(ry) + oz * Math.cos(ry)
      );
    }

    api.move.x = 0; api.move.z = 0;
    const sources = session?.inputSources || [];
    for (let i = 0; i < sources.length; i++) {
      const src = sources[i];
      if (!src?.gamepad) continue;
      pollSource(src, i, now);
    }
    /* clamp combined stick */
    const ml = Math.hypot(api.move.x, api.move.z);
    if (ml > 1) { api.move.x /= ml; api.move.z /= ml; }

    /* keep the floating HUD in front of the headset, slightly below eye line */
    panelFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    panelFwd.y = 0;
    if (panelFwd.lengthSq() < 0.0001) panelFwd.set(0, 0, -1);
    panelFwd.normalize();
    panel.position.set(
      camera.position.x + panelFwd.x * 1.9,
      camera.position.y - 0.55,
      camera.position.z + panelFwd.z * 1.9
    );
    panel.rotation.set(0, Math.atan2(-panelFwd.x, -panelFwd.z), 0);

    /* panel refresh (4 times per second, or immediately when text changes) */
    panelTimer -= dt;
    const spot = getNearestSpot && getNearestSpot();
    const prompt = spot ? (spot.label || 'Aksi') : '';
    const dirty = !!(isDirtyUI && isDirtyUI());
    const overlay = dirty ? readOpenUI() : null;
    const key = prompt + '|' + dirty + '|' + api.running + '|' + ((getLocation && getLocation())?.name || '') + '|' + (overlay ? overlay.kind + ':' + overlay.title + ':' + overlay.body.slice(0, 80) : '');
    if (panelTimer <= 0 || key !== panelKey) {
      panelTimer = 0.25;
      panelKey = key;
      drawPanel(prompt, getStamina && getStamina(), dirty, overlay);
    }
  };

  api.start = start;
  api.end = end;
  api.toggle = toggle;
  api.refreshSupport = refreshSupport;
  api.getPanelTexture = () => panelTex;
  return api;
}
