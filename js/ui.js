/* ASTRAVIA UI: HUD, dialogs, modals, toasts, touch controls */
import { OUTFITS, CATALOG } from './store.js?v=105';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

export const ui = {
  els: {},
  init() {
    this.els = {
      loading: $('#loading'), loadFill: $('#loadFill'), loadText: $('#loadText'),
      fade: $('#fade'), hud: $('#hud'), coins: $('#hudCoins'), loc: $('#hudLoc'),
      prompt: $('#prompt'), promptText: $('#promptText'), tpBar: $('#tpBar'),
      dialog: $('#dialog'), dlgWho: $('#dlgWho'), dlgSub: $('#dlgSub'), dlgBody: $('#dlgBody'),
      dlgActions: $('#dlgActions'), dlgIcon: $('#dlgIcon'), dlgClose: $('#dlgClose'),
      modal: $('#modal'), modalCard: $('#modalCard'), modalTitle: $('#modalTitle'), modalBody: $('#modalBody'), modalClose: $('#modalClose'),
      mini: $('#mini'), miniBody: $('#miniBody'), miniTitle: $('#miniTitle'), miniTime: $('#miniTime'),
      miniQuit: $('#miniQuit'), miniSub: $('#miniSub'),
      toastWrap: $('#toastWrap'), stickZone: $('#stickZone'), stickKnob: $('#stickKnob'),
      staminaHud: $('.stamina-hud'),
      staminaFill: $('#staminaFill')
    };
    /* touch controls need no permission check: phones, tablets and
       touch laptops all show them by width or coarse pointer */
    this.coarse = window.matchMedia('(pointer: coarse)').matches
      || (('ontouchstart' in window) && navigator.maxTouchPoints > 0)
      || window.innerWidth < 1024;
    /* phones always count as touch: never trust a single early probe */
    document.body.classList.toggle('touch-ui', this.coarse);
    /* keep the rule if the device reports touch late or the window resizes */
    const retouch = () => {
      const c = window.matchMedia('(pointer: coarse)').matches
        || (('ontouchstart' in window) && navigator.maxTouchPoints > 0)
        || window.innerWidth < 1024;
      document.body.classList.toggle('touch-ui', c);
      if (c) this.coarse = true;
      /* keep the goal text honest on touch screens */
      const key = this.els.prompt?.querySelector('.key');
      if (key) key.textContent = this.coarse ? '✦' : 'E';
    };
    window.addEventListener('resize', retouch);
    window.addEventListener('pointerdown', retouch, { passive: true });
    window.matchMedia('(pointer: coarse)').addEventListener?.('change', retouch);
    this.els.dlgClose?.addEventListener('click', () => this.closeDialog());
    this.els.modalClose?.addEventListener('click', () => this.closeModal());
    this.els.modal?.addEventListener('click', (e) => { if (e.target === this.els.modal) this.closeModal(); });
    this.els.dialog?.addEventListener('click', (e) => { if (e.target === this.els.dialog) this.closeDialog(); });
    return this;
  },

  setLoading(p, text) {
    if (this.els.loadFill) this.els.loadFill.style.width = Math.round(p * 100) + '%';
    if (text && this.els.loadText) this.els.loadText.textContent = text;
  },
  hideLoading() {
    if (!this.els.loading) return;
    this.els.loading.style.transition = 'opacity .8s ease';
    this.els.loading.style.opacity = '0';
    this.els.loading.style.pointerEvents = 'none';
    setTimeout(() => this.els.loading && (this.els.loading.style.display = 'none'), 820);
  },
  fade(on) {
    if (!this.els.fade) return;
    this.els.fade.style.opacity = on ? '1' : '0';
  },
  showHUD(v) { this.els.hud?.classList.toggle('hidden', !v); },
  setCoins(n) { if (this.els.coins) this.els.coins.textContent = String(n); },
  setStamina(ratio, exhausted = false, running = false) {
    const fill = this.els.staminaFill;
    const hud = this.els.staminaHud;
    if (!fill || !hud) return;
    const pct = Math.max(0, Math.min(1, ratio)) * 100;
    fill.style.width = pct.toFixed(1) + '%';
    fill.classList.toggle('low', pct < 30 && !exhausted);
    fill.classList.toggle('spent', !!exhausted);
    /* Show the energy bar only while you run. Hide it when your energy is gone. */
    hud.classList.toggle('show', !!running && !exhausted && pct > 0);
  },
  setLocation(name) { if (this.els.loc) this.els.loc.lastElementChild.textContent = name; },
  prompt(text, show) {
    if (!this.els.prompt) return;
    if (text) this.els.promptText.textContent = text;
    const key = this.els.prompt.querySelector('.key');
    if (key) key.textContent = this.coarse ? '✦' : 'E';
    this.els.prompt.classList.toggle('hidden', !show);
  },
  toast(msg, ms = 2400) {
    if (!this.els.toastWrap) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    this.els.toastWrap.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
  },

  dialog({ who = 'ASTRAVIA', sub = '', icon = '✦', body = '', actions = [] }) {
    const { dialog, dlgWho, dlgSub, dlgBody, dlgActions, dlgIcon } = this.els;
    if (!dialog) return;
    dlgWho.textContent = who;
    dlgSub.textContent = sub;
    dlgIcon.textContent = icon;
    dlgBody.innerHTML = '';
    if (typeof body === 'string') dlgBody.innerHTML = body;
    else dlgBody.appendChild(body);
    dlgActions.innerHTML = '';
    actions.forEach((a) => {
      const b = document.createElement('button');
      b.className = a.primary ? 'btn-gold' : 'btn-soft';
      b.textContent = a.label;
      b.addEventListener('click', () => { a.onClick && a.onClick(); });
      dlgActions.appendChild(b);
    });
    dialog.classList.remove('hidden');
    dialog.classList.add('flex');
    dialog.querySelector('.glass-strong')?.classList.add('fade-in');
  },
  closeDialog() {
    this.els.dialog?.classList.add('hidden');
    this.els.dialog?.classList.remove('flex');
  },

  modal({ title = 'ASTRAVIA', content = '', wide = false }) {
    const { modal, modalTitle, modalBody, modalCard } = this.els;
    if (!modal) return null;
    modalTitle.textContent = title;
    modalBody.innerHTML = '';
    if (typeof content === 'string') modalBody.innerHTML = content;
    else modalBody.appendChild(content);
    modalCard.style.maxWidth = wide ? '1000px' : '720px';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modalCard.classList.remove('fade-in');
    void modalCard.offsetWidth;
    modalCard.classList.add('fade-in');
    return modalBody;
  },
  closeModal() {
    this.els.modal?.classList.add('hidden');
    this.els.modal?.classList.remove('flex');
    if (this.onModalClose) this.onModalClose();
  },
  isModalOpen() { return this.els.modal && !this.els.modal.classList.contains('hidden'); },
  isDialogOpen() { return this.els.dialog && !this.els.dialog.classList.contains('hidden'); },

  buildTeleport(items, onSelect) {
    const bar = this.els.tpBar;
    if (!bar) return;
    bar.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.className = 'tp-btn';
      b.innerHTML = `<span class="tp-ico">${it.icon}</span><span class="tp-name">${it.name}</span>`;
      b.addEventListener('click', () => onSelect(it.id));
      bar.appendChild(b);
    });
  },

  /* touch joystick returns mutable input.
     Pointer Events are the standard every phone browser sends;
     touch events are kept as a fallback for older browsers. */
  initJoystick(input) {
    const zone = this.els.stickZone;
    const knob = this.els.stickKnob;
    if (!zone || !knob) return;
    let active = false, id = null, cx = 0, cy = 0, r = 52;
    const point = (e) => {
      if (e.changedTouches?.length) return e.changedTouches[0];
      return e;
    };
    const start = (e) => {
      /* ignore repeat starts from pointer+touch firing together */
      if (active) return;
      if (e.isTrusted === false) return;
      const t = point(e);
      if (!t) return;
      active = true;
      this.joyActive = true;
      id = t.pointerId ?? t.identifier ?? 'mouse';
      try { zone.setPointerCapture?.(t.pointerId); } catch { /* mouse */ }
      const box = zone.getBoundingClientRect();
      cx = box.left + box.width / 2; cy = box.top + box.height / 2; r = box.width * 0.4;
      move(e);
    };
    const move = (e) => {
      if (!active) return;
      let t = point(e);
      if (!t) return;
      if (e.changedTouches?.length > 1) {
        t = [...e.changedTouches].find((x) => (x.identifier ?? 'mouse') === id) || t;
      }
      let dx = t.clientX - cx, dy = t.clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > r) { dx = (dx / len) * r; dy = (dy / len) * r; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      input.x = dx / r; input.z = -dy / r;
      /* never cancel a jump queued by another finger */
      e.preventDefault();
    };
    const end = (e) => {
      active = false; id = null;
      this.joyActive = false;
      input.x = 0; input.z = 0;
      knob.style.transform = 'translate(0,0)';
    };
    zone.addEventListener('pointerdown', start, { passive: false });
    zone.addEventListener('pointermove', move, { passive: false });
    zone.addEventListener('pointerup', end, { passive: false });
    zone.addEventListener('pointercancel', end, { passive: false });
    zone.addEventListener('touchstart', start, { passive: false });
    zone.addEventListener('touchmove', move, { passive: false });
    zone.addEventListener('touchend', end);
    zone.addEventListener('touchcancel', end);
    zone.addEventListener('mousedown', start);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
  },

  /* floating emote in DOM (used for quick feedback) */
  floatEmote(text, x = 50, y = 40) {
    const layer = $('#emoteLayer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'floating-emote';
    el.textContent = text;
    el.style.left = x + '%'; el.style.top = y + '%';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  },

  renderCatalog(kindFilter, opts = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2';
    const owned = opts.owned || (() => false);
    const items = CATALOG.filter((i) => !kindFilter || i.kind === kindFilter);
    items.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'card-item flex items-center gap-3';
      const isOwned = owned(item.id);
      div.innerHTML = `<div class="text-2xl gold">${item.icon}</div>
        <div class="flex-1"><p class="text-sm">${item.name}</p><p class="text-[10px] text-[#9aa0b8]">${item.kind}</p></div>
        <div class="text-right"><p class="text-xs gold">${isOwned ? 'Dimiliki' : item.price + ' koin'}</p></div>`;
      const btn = document.createElement('button');
      btn.className = 'btn-soft text-[11px] px-3 py-1.5';
      btn.textContent = isOwned ? 'Pakai' : 'Beli';
      btn.addEventListener('click', () => opts.onAction && opts.onAction(item, isOwned, div));
      div.appendChild(btn);
      wrap.appendChild(div);
    });
    return wrap;
  }
};

export { $, $$ };
