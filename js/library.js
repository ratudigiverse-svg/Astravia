import * as THREE from 'three';
import { ui } from './ui.js?v=109';
import { STORIES } from './activities.js?v=109';

/* ============================================================
   ASTRAVIA library flipbook reader
   ------------------------------------------------------------
   Alur: pilih buku di rak -> avatar berjalan ke meja baca,
   duduk, memegang buku 3D -> pembaca flipbook terbuka.

   Fitur pembaca (tanpa library luar, murni CSS 3D + Pointer
   Events yang tipis di tiap frame):
   - Dua halaman (spread) di layar lebar, satu halaman di layar
     sempit (lebar buku < 680px atau viewport < 680px).
   - Navigasi: tombol Sebelumnya/Berikutnya, panah pinggir,
     ketuk separuh buku, geser (swipe), tarik sudut halaman
     (drag), tombol panah keyboard, dan lompat ke nomor halaman.
   - Kontrol: zoom masuk/keluar (0.7x - 2x), layar penuh
     (Fullscreen API), daftar isi + thumbnail tiap halaman.
   - Animasi balik halaman memakai transform rotateY dengan
     cubic-bezier halus; tidak ada gambar per frame, jadi ringan.
   - Data halaman berasal dari STORIES (js/activities.js) lewat
     linearPages(). Untuk memakai PDF/gambar nanti, cukup buat
     pageEl() yang menggambar <img>/canvas alih-alih teks —
     sisanya (flip, zoom, daftar isi) tidak perlu berubah.
   ============================================================ */

const BOOK_STYLE = {
  story_hist: { color: '#a97e50', dark: '#7a5a36', accent: '#e8c46a' },
  story_atom: { color: '#8f7bd6', dark: '#5f4da8', accent: '#d9c8ff' },
  story_nusa: { color: '#6fae94', dark: '#47755f', accent: '#ffe9b8' },
  quran: { color: '#1e6b63', dark: '#0f3f3a', accent: '#e8c46a' },
  book_stars: { color: '#3a4a8f', dark: '#1c2753', accent: '#ffe9b8' },
  book_herbs: { color: '#5f9a78', dark: '#34614a', accent: '#d9f0c8' },
  book_kertas: { color: '#c97a9a', dark: '#7d3f5b', accent: '#ffe1ec' },
  book_senja: { color: '#3c3566', dark: '#1f1a3a', accent: '#e8c46a' },
  book_musik: { color: '#3f8f9a', dark: '#1f5560', accent: '#ffe6a8' },
  default: { color: '#5c4d8f', dark: '#3a2f6a', accent: '#e8c46a' }
};
const SEATS = [
  { x: -4.6, z: 4.7 },
  { x: 6, z: 4.4 }
];
const AUTO_MS = 4200;
const FLIP_MS = 980;
const INTRO_MS = 1250;
const ZOOM_STEPS = [0.7, 0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
const SINGLE_MAX_W = 680; /* book narrower than this -> one page */

const $ = (s) => document.querySelector(s);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* Ubah satu cerita (STORIES) menjadi daftar halaman linear.
   Halaman: [0]=sampul depan, [1..n-2]=isi, [n-1]=sampul belakang. */
function linearPages(loc) {
  const story = STORIES[loc];
  if (!story) return [];
  const pages = [{
    kind: 'cover', title: story.title, icon: story.icon,
    text: story.book ? `Sebuah buku dari ${story.book}.` : ''
  }];
  const seen = new Set();
  let id = story.start;
  while (id && story.nodes[id] && !seen.has(id)) {
    seen.add(id);
    const node = story.nodes[id];
    pages.push({ kind: node.ending ? 'ending' : 'story', title: node.title, text: node.text });
    if (node.ending) break;
    const next = (node.choices || []).find((c) => c.next)?.next;
    if (!next) break;
    id = next;
  }
  pages.push({
    kind: 'backcover', icon: story.icon, title: 'Selesai Membaca',
    text: 'Tutup bukunya, atau masuk langsung ke dalam dunia ceritanya.'
  });
  return pages;
}

export function createLibrary(ctx) {
  const els = {
    root: $('#reader'), title: $('#readerTitle'), sub: $('#readerSub'), icon: $('#readerIcon'),
    left: $('#pageLeft'), right: $('#pageRight'), leaf: $('#leaf'),
    leafFront: $('#leafFront'), leafBack: $('#leafBack'),
    info: $('#readerPageInfo'), hint: $('#readerHint'), prog: $('#readerProgFill'),
    finish: $('#readerFinish'), autoBtn: $('#readerAutoBtn'),
    book: $('#book'), bookZoom: $('#bookZoom'), scene: $('#bookScene'),
    prevBtns: [$('#readerPrev'), $('#readerPrevBtn')],
    nextBtns: [$('#readerNext'), $('#readerNextBtn')],
    jump: $('#readerPageJump'), zoomLabel: $('#readerZoomLabel'),
    toc: $('#readerToc'), tocBtn: $('#readerTocBtn')
  };
  let currentLoc = null;
  let pages = [];
  let pageIndex = 0; /* indeks halaman kiri spread (atau halaman tunggal) */
  let single = false;
  let flipping = false;
  let introTimer = null;
  let introDone = false;
  let auto = true;
  let autoTimer = null;
  let welcomed = false;
  let prop = null;
  let zoomIdx = 2; /* ZOOM_STEPS[2] = 1 */
  let drag = null; /* {side:'next'|'prev', id, startX, w} during corner drag */

  const step = () => (single ? 1 : 2);
  const lastIndex = () => {
    const n = pages.length;
    if (!n) return 0;
    if (single) return n - 1;
    return n % 2 === 0 ? n - 2 : n - 1; /* spread terakhir boleh satu halaman */
  };
  const isOpen = () => !!(els.root && !els.root.classList.contains('hidden'));
  const zoomVal = () => ZOOM_STEPS[zoomIdx];

  /* ---------- mode satu / dua halaman ---------- */
  function computeSingle() {
    if (window.innerWidth < SINGLE_MAX_W) return true;
    const bw = els.book?.parentElement?.clientWidth || 0;
    return bw > 0 && bw < SINGLE_MAX_W;
  }
  function applySingleMode(keepIndex) {
    const was = single;
    single = computeSingle();
    els.book?.classList.toggle('single', single);
    if (was !== single || !keepIndex) {
      pageIndex = clamp(pageIndex, 0, lastIndex());
      if (!single && pageIndex % 2 !== 0) pageIndex -= 1; /* spread mulai genap */
    }
  }

  /* ---------- buku 3D di tangan avatar ---------- */
  function attachProp(loc) {
    removeProp();
    const p = ctx.getPlayer?.();
    if (!p?.group) return;
    const st = BOOK_STYLE[loc] || BOOK_STYLE.default;
    const g = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(st.color), roughness: 0.55 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfdf6e3, roughness: 0.85 });
    [-1, 1].forEach((s) => {
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.48), coverMat);
      cover.position.set(0.17 * s, 0, 0);
      cover.rotation.z = -0.16 * s;
      g.add(cover);
      const pg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.44), pageMat);
      pg.position.set(0.17 * s, 0.028, 0);
      pg.rotation.z = -0.16 * s;
      g.add(pg);
    });
    g.position.set(0, 0.98, 0.42);
    g.rotation.x = -0.35;
    p.group.add(g);
    prop = g;
  }
  function removeProp() {
    if (prop?.parent) prop.parent.remove(prop);
    prop = null;
  }

  /* ---------- wajah halaman ---------- */
  function blankPage() {
    const d = document.createElement('div');
    d.className = 'book-page blank';
    return d;
  }
  function pageEl(page) {
    if (!page) return blankPage();
    const wrap = document.createElement('div');
    wrap.className = 'book-page ' + page.kind;
    if (page.kind === 'cover' || page.kind === 'backcover') {
      const st = BOOK_STYLE[currentLoc] || BOOK_STYLE.default;
      wrap.style.background = `linear-gradient(155deg, ${st.color || '#8f7bd6'}, ${st.dark || '#4a3f7a'})`;
      wrap.style.color = '#f7f1e4';
      const icon = document.createElement('div'); icon.className = 'page-icon'; icon.textContent = page.icon || '✦';
      const t = document.createElement('h3'); t.className = 'page-cover-title title-font'; t.textContent = page.title;
      const tx = document.createElement('p'); tx.className = 'page-cover-text'; tx.textContent = page.text;
      const brand = document.createElement('p'); brand.className = 'page-brand';
      brand.textContent = page.kind === 'cover' ? 'ASTRAVIA LIBRARY' : '✦ ASTRAVIA ✦';
      wrap.append(icon, t, tx, brand);
      return wrap;
    }
    if (page.kind === 'quran') {
      const ar = document.createElement('p');
      ar.className = 'page-quran-ar';
      ar.dir = 'rtl';
      ar.textContent = page.ar;
      const id = document.createElement('p');
      id.className = 'page-quran-id';
      id.textContent = page.text;
      wrap.append(kick, t, ar, id);
      return wrap;
    }
    const kick = document.createElement('p');
    kick.className = 'page-kicker';
    kick.textContent = page.kind === 'ending' ? 'Bab Terakhir' : 'ASTRAVIA LIBRARY';
    const t = document.createElement('h3'); t.className = 'page-title title-font'; t.textContent = page.title;
    const tx = document.createElement('p'); tx.className = 'page-text'; tx.textContent = page.text;
    wrap.append(kick, t, tx);
    return wrap;
  }
  function setFace(el, page) {
    if (!el) return;
    el.innerHTML = '';
    el.appendChild(pageEl(page));
  }

  /* ---------- render spread / halaman tunggal ---------- */
  function syncNavState() {
    const atStart = pageIndex <= 0;
    const atEnd = pageIndex >= lastIndex();
    els.prevBtns.forEach((b) => { if (b) b.disabled = atStart; });
    els.nextBtns.forEach((b) => { if (b) b.disabled = atEnd; });
    els.book?.classList.toggle('hide-corner-prev', atStart && !single);
    els.book?.classList.toggle('hide-corner-next', atEnd);
    if (els.jump) els.jump.value = String(pageIndex + 1);
    els.toc?.querySelectorAll('.reader-thumb').forEach((th, i) => {
      th.classList.toggle('active', i >= pageIndex && i < pageIndex + step());
    });
  }
  function renderSpread() {
    applySingleMode(true); /* mode ikut ukuran layar terbaru */
    if (single) {
      setFace(els.right, pages[pageIndex]);
      setFace(els.left, null);
    } else {
      setFace(els.left, pages[pageIndex]);
      setFace(els.right, pages[pageIndex + 1]);
    }
    const leaf = els.leaf;
    leaf.classList.remove('prev-mode', 'flipping', 'intro-flip', 'cover-start');
    leaf.style.transition = 'none';
    leaf.style.transform = 'rotateY(0deg)';
    if (single) {
      setFace(els.leafFront, pages[pageIndex]);
      setFace(els.leafBack, pages[pageIndex + 1]);
    } else {
      /* daun diam menutupi halaman kanan, siap dibalik */
      setFace(els.leafFront, pages[pageIndex + 1]);
      setFace(els.leafBack, pages[pageIndex + 2]);
    }
    const a = Math.min(pageIndex + 1, pages.length);
    const b = Math.min(pageIndex + step(), pages.length);
    if (els.info) els.info.textContent = single ? `Halaman ${a} dari ${pages.length}` : `Halaman ${a}–${b} dari ${pages.length}`;
    syncNavState();
    updateFinish();
    restartProgress();
  }

  function updateFinish() {
    const story = STORIES[currentLoc];
    const isWorld = !!story && story.world !== false;
    const done = pageIndex >= lastIndex() && pages.length > 0;
    els.finish?.classList.toggle('hidden', !done);
    els.finish?.classList.toggle('flex', done);
    if (done) {
      /* tombol "Masuk Dunia Cerita" hanya untuk buku cerita dunia */
      document.getElementById('readerEnter')?.classList.toggle('hidden', !isWorld);
      ui.toast(isWorld ? 'Selesai membaca ✦ Buku ini siap dibuka dunianya.' : 'Selesai membaca ✦ Buku ini bisa dibaca ulang kapan saja.');
      ctx.addAchievement?.('read_' + currentLoc, 'Membaca: ' + (story?.title || 'buku'));
      stopAuto();
    }
  }

  /* ---------- daftar isi / thumbnail ---------- */
  function buildToc() {
    const toc = els.toc;
    if (!toc) return;
    toc.innerHTML = '';
    pages.forEach((pg, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'reader-thumb';
      b.setAttribute('aria-label', `Ke halaman ${i + 1}: ${pg.title || ''}`);
      const no = document.createElement('span'); no.className = 'th-no'; no.textContent = 'HAL. ' + (i + 1);
      const t = document.createElement('span'); t.className = 'th-title'; t.textContent = pg.title || '';
      const tx = document.createElement('span'); tx.className = 'th-text'; tx.textContent = (pg.text || '').slice(0, 60);
      b.append(no, t, tx);
      b.addEventListener('click', () => goToPage(i + 1));
      toc.appendChild(b);
    });
    syncNavState();
  }
  function toggleToc(force) {
    const toc = els.toc;
    if (!toc) return;
    const open = force !== undefined ? force : toc.classList.contains('hidden');
    toc.classList.toggle('hidden', !open);
    els.tocBtn?.setAttribute('aria-expanded', String(open));
    els.tocBtn?.classList.toggle('active', open);
    if (open) {
      const act = toc.querySelector('.reader-thumb.active');
      act?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  /* ---------- lompat ke nomor halaman tertentu ---------- */
  function goToPage(n) {
    if (!pages.length || flipping) return false;
    if (!introDone) finishIntroInstant();
    let target = clamp(Math.round(Number(n) || 1) - 1, 0, pages.length - 1);
    if (single) pageIndex = clamp(target, 0, lastIndex());
    else pageIndex = clamp(target - (target % 2), 0, lastIndex());
    stopAuto();
    renderSpread();
    armAuto();
    return true;
  }

  /* ---------- zoom ---------- */
  function applyZoom() {
    const z = zoomVal();
    if (els.bookZoom) els.bookZoom.style.transform = z === 1 ? '' : `scale(${z})`;
    if (els.scene) {
      els.scene.classList.toggle('zoomed', z > 1);
      els.scene.style.overflow = z > 1 ? 'auto' : '';
    }
    if (els.bookZoom) {
      const base = els.book?.offsetHeight || 0;
      els.bookZoom.style.marginBottom = z > 1 && base ? `${Math.round(base * (z - 1))}px` : '';
    }
    if (els.zoomLabel) els.zoomLabel.textContent = Math.round(z * 100) + '%';
    requestAnimationFrame(() => applySingleMode(true));
  }
  function setZoomIdx(i) {
    zoomIdx = clamp(i, 0, ZOOM_STEPS.length - 1);
    applyZoom();
  }

  /* ---------- putar otomatis ---------- */
  function restartProgress() {
    if (!els.prog) return;
    els.prog.style.transition = 'none';
    els.prog.style.width = '0%';
    if (auto && isOpen() && pageIndex < lastIndex()) {
      void els.prog.offsetWidth;
      els.prog.style.transition = `width ${AUTO_MS}ms linear`;
      els.prog.style.width = '100%';
    }
  }
  function stopAuto() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (els.prog) { els.prog.style.transition = 'none'; els.prog.style.width = '0%'; }
  }
  function armAuto() {
    stopAuto();
    if (!auto || !isOpen() || flipping || pageIndex >= lastIndex()) return;
    const delay = !introDone ? Math.max(0, AUTO_MS - INTRO_MS) : AUTO_MS;
    autoTimer = setTimeout(() => { flipNext(); }, delay);
  }
  function restartAuto() {
    restartProgress();
    armAuto();
  }
  function setAuto(v) {
    auto = v;
    els.autoBtn?.classList.toggle('active', auto);
    if (els.autoBtn) els.autoBtn.textContent = auto ? '⏸ Jeda Otomatis' : '▶ Otomatis';
    if (auto) restartAuto(); else stopAuto();
  }

  /* ---------- animasi buka sampul ---------- */
  function pageScale() {
    const w = els.leaf?.getBoundingClientRect?.().width || 0;
    return w > 0 ? Math.max(0.55, Math.min(1, w / 340)) : 1;
  }
  function finishIntroInstant() {
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    introDone = true;
    els.leaf.classList.remove('intro-flip', 'cover-start');
    els.leaf.style.transition = 'none';
    els.leaf.style.transform = 'rotateY(0deg) scale(1)';
    els.book?.classList.remove('cover-open');
    flipping = false;
    renderSpread();
  }
  function syncModeNow() { applySingleMode(true); }

  function playBookIntro() {
    const leaf = els.leaf;
    if (!leaf) return;
    introDone = false;
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    stopAuto();
    leaf.classList.remove('prev-mode');
    if (single) {
      setFace(els.leafFront, pages[0]);
      setFace(els.leafBack, pages[1]);
    } else {
      setFace(els.leafFront, pages[1]);
      setFace(els.leafBack, pages[2]);
    }
    leaf.style.transition = 'none';
    leaf.classList.add('cover-start');
    leaf.style.transform = `rotateY(0deg) scale(${pageScale()})`;
    void leaf.offsetWidth;
    leaf.classList.remove('cover-start');
    leaf.classList.add('intro-flip');
    if (els.book) { els.book.classList.remove('cover-open'); void els.book.offsetWidth; els.book.classList.add('cover-open'); }
    leaf.style.transform = 'rotateY(-180deg) scale(1)';
    introTimer = setTimeout(() => {
      introTimer = null;
      introDone = true;
      leaf.classList.remove('intro-flip', 'cover-start');
      leaf.style.transform = 'rotateY(0deg) scale(1)';
      els.book?.classList.remove('cover-open');
      flipping = false;
      renderSpread();
      armAuto();
    }, INTRO_MS);
  }

  /* ---------- membalik halaman ---------- */
  function flipNext(fromDrag) {
    if (flipping || pageIndex >= lastIndex()) return false;
    if (!introDone) finishIntroInstant();
    flipping = true;
    stopAuto();
    const leaf = els.leaf;
    leaf.classList.remove('prev-mode');
    if (single) {
      setFace(els.leafFront, pages[pageIndex]);
      setFace(els.leafBack, pages[pageIndex + 1]);
    } else {
      setFace(els.leafFront, pages[pageIndex + 1]);
      setFace(els.leafBack, pages[pageIndex + 2]);
    }
    leaf.style.transition = fromDrag ? '' : 'none';
    leaf.style.transform = fromDrag ? leaf.style.transform : 'rotateY(0deg)';
    void leaf.offsetWidth;
    leaf.classList.add('flipping');
    leaf.style.transform = 'rotateY(-180deg)';
    setTimeout(() => {
      pageIndex = clamp(pageIndex + step(), 0, lastIndex());
      flipping = false;
      renderSpread();
      armAuto();
    }, FLIP_MS);
    return true;
  }

  function flipPrev(fromDrag) {
    if (flipping || pageIndex <= 0) return false;
    if (!introDone) finishIntroInstant();
    flipping = true;
    stopAuto();
    const leaf = els.leaf;
    const oldIndex = pageIndex;
    pageIndex = clamp(pageIndex - step(), 0, lastIndex());
    renderSpread();
    leaf.classList.add('prev-mode');
    if (single) {
      setFace(els.leafBack, pages[oldIndex]);
      setFace(els.leafFront, pages[pageIndex]);
    } else {
      setFace(els.leafBack, pages[oldIndex]);
      setFace(els.leafFront, pages[pageIndex + 1]);
    }
    leaf.style.transition = fromDrag ? '' : 'none';
    leaf.style.transform = fromDrag ? leaf.style.transform : 'rotateY(180deg)';
    void leaf.offsetWidth;
    leaf.classList.add('flipping');
    leaf.style.transform = 'rotateY(0deg)';
    setTimeout(() => {
      flipping = false;
      renderSpread();
      armAuto();
    }, FLIP_MS);
    return true;
  }

  /* ---------- tarik sudut halaman (drag) ---------- */
  function bookRect() {
    return els.book?.getBoundingClientRect?.();
  }
  function onBookPointerDown(e) {
    if (!isOpen() || flipping || !els.book) return;
    if (e.target?.closest?.('button, input, .reader-thumb')) return;
    const r = bookRect();
    if (!r) return;
    const x = e.clientX, y = e.clientY;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
    const fx = (x - r.left) / r.width;
    const fy = (y - r.top) / r.height;
    const nearBottom = fy > 0.62;
    let side = null;
    if (fx > 0.72 && nearBottom && pageIndex < lastIndex()) side = 'next';
    else if (!single && fx < 0.28 && nearBottom && pageIndex > 0) side = 'prev';
    else if (fx >= 0.5 && pageIndex < lastIndex()) side = 'next';
    else if (fx < 0.5 && pageIndex > 0) side = 'prev';
    if (!side) return;
    drag = { side, id: e.pointerId, startX: x, w: r.width, moved: false, lastX: x };
    try { els.book.setPointerCapture?.(e.pointerId); } catch { /* abaikan */ }
    e.preventDefault?.();
  }
  function onBookPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (flipping && !drag.moved) return; /* flip lain sedang berjalan */
    const dx = e.clientX - drag.startX;
    drag.lastX = e.clientX;
    if (Math.abs(dx) < 6) return;
    if (!drag.moved) {
      /* mulai membalik dari posisi saat ini, mengikuti jari */
      drag.moved = true;
      flipping = true;
      stopAuto();
      const leaf = els.leaf;
      if (drag.side === 'next') {
        leaf.classList.remove('prev-mode');
        if (single) { setFace(els.leafFront, pages[pageIndex]); setFace(els.leafBack, pages[pageIndex + 1]); }
        else { setFace(els.leafFront, pages[pageIndex + 1]); setFace(els.leafBack, pages[pageIndex + 2]); }
        leaf.style.transition = 'none';
        leaf.classList.remove('flipping');
        leaf.style.transform = 'rotateY(0deg)';
      } else {
        const oldIndex = pageIndex;
        pageIndex = clamp(pageIndex - step(), 0, lastIndex());
        renderSpread();
        leaf.classList.add('prev-mode');
        if (single) { setFace(els.leafBack, pages[oldIndex]); setFace(els.leafFront, pages[pageIndex]); }
        else { setFace(els.leafBack, pages[oldIndex]); setFace(els.leafFront, pages[pageIndex + 1]); }
        leaf.style.transition = 'none';
        leaf.classList.remove('flipping');
        leaf.style.transform = 'rotateY(180deg)';
        drag.prevNewIndex = pageIndex;
      }
      els.book?.classList.add('dragging');
      void els.leaf.offsetWidth;
    }
    const dist = clamp(dx / Math.max(120, drag.w * 0.5), -1, 1);
    const leaf = els.leaf;
    if (drag.side === 'next') {
      leaf.style.transform = `rotateY(${clamp(dist, -1, 0) * 180}deg)`;
    } else {
      leaf.style.transform = `rotateY(${180 + clamp(dist, 0, 1) * 180 - 180}deg)`;
    }
  }
  function onBookPointerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    els.book?.classList.remove('dragging');
    if (!d.moved) {
      /* ketukan biasa pada buku */
      if (d.side === 'next') flipNext(); else flipPrev();
      return;
    }
    const total = (d.lastX ?? e.clientX) - d.startX;
    const goNext = d.side === 'next' && total < -dragThreshold(d);
    const goPrev = d.side === 'prev' && total > dragThreshold(d);
    if (d.side === 'next') {
      if (goNext) {
        els.leaf.classList.add('flipping');
        els.leaf.style.transform = 'rotateY(-180deg)';
        setTimeout(() => {
          pageIndex = clamp(pageIndex + step(), 0, lastIndex());
          flipping = false;
          renderSpread();
          armAuto();
        }, FLIP_MS);
      } else {
        els.leaf.classList.add('flipping');
        els.leaf.style.transform = 'rotateY(0deg)';
        setTimeout(() => { flipping = false; renderSpread(); armAuto(); }, FLIP_MS);
      }
    } else {
      if (goPrev) {
        els.leaf.classList.add('flipping');
        els.leaf.style.transform = 'rotateY(0deg)';
        setTimeout(() => { flipping = false; renderSpread(); armAuto(); }, FLIP_MS);
      } else {
        /* kembali ke halaman sebelumnya */
        pageIndex = clamp((d.prevNewIndex ?? pageIndex) + step(), 0, lastIndex());
        els.leaf.classList.add('flipping');
        els.leaf.style.transform = 'rotateY(180deg)';
        setTimeout(() => { flipping = false; renderSpread(); armAuto(); }, FLIP_MS);
      }
    }
  }
  function dragThreshold(d) {
    return Math.max(40, (d.w || 300) * 0.16);
  }

  /* ---------- layar penuh ---------- */
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await els.root?.requestFullscreen?.();
    } catch {
      ui.toast('Layar penuh tidak tersedia di perangkat ini.');
    }
  }

  /* ---------- buka / tutup ---------- */
  function openBook({loc, pages:bookPages, title, sub, icon}) {
    if (!els.root) return;
    currentLoc = loc;
    pages = bookPages && bookPages.length ? bookPages : linearPages(loc);
    pageIndex = 0;
    flipping = false;
    drag = null;
    if (els.title) els.title.textContent = title || STORIES[loc]?.title || 'Buku';
    if (els.sub) els.sub.textContent = sub || STORIES[loc]?.book || 'ASTRAVIA Library';
    if (els.icon) els.icon.textContent = icon || STORIES[loc]?.icon || '📖';
    zoomIdx = 2;
    applySingleMode(false);
    applyZoom();
    /* ukuran buku baru benar setelah panel terlihat */
    requestAnimationFrame(() => syncModeNow());
    setTimeout(syncModeNow, 60);
    els.root.classList.remove('hidden');
    els.root.classList.add('flex');
    $('#readerCard')?.classList.remove('fade-in');
    void $('#readerCard')?.offsetWidth;
    $('#readerCard')?.classList.add('fade-in');
    buildToc();
    setAuto(true);
    renderSpread();
    flipping = true;
    playBookIntro();
  }

  function openReader(loc) { openBook({ loc }); }

  function closeReader() {
    if (!isOpen()) return;
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    introDone = true;
    drag = null;
    els.leaf?.classList.remove('intro-flip', 'cover-start');
    els.book?.classList.remove('cover-open', 'dragging');
    els.book?.classList.remove('single');
    if (els.leaf) els.leaf.style.transform = 'rotateY(0deg) scale(1)';
    stopAuto();
    flipping = false;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); }
    els.root.classList.add('hidden');
    els.root.classList.remove('flex');
    removeProp();
    const p = ctx.getPlayer?.();
    if (p) {
      p.locked = false;
      p.stop?.();
      p.faceTarget = null;
    }
  }

  function startReading(loc) {
    ui.closeModal();
    const p = ctx.getPlayer?.();
    if (!p) { openReader(loc); return; }
    const readHere = () => {
      p.locked = true;
      p.play('sit', 3600);
      attachProp(loc);
      openReader(loc);
    };
    if (p.pos.y > 1) {
      /* di lantai 2/3 tidak ada meja baca: avatarmu membaca di tempat, tanpa jalan menembus pagar */
      ui.toast('Membaca di tempat ✦');
      p.cancelWalk?.();
      p.vel?.set?.(0, 0, 0);
      readHere();
      return;
    }
    const seat = SEATS.reduce((best, s) => {
      const d = Math.hypot(p.pos.x - s.x, p.pos.z - s.z);
      return !best || d < best.d ? { ...s, d } : best;
    }, null) || SEATS[0];
    ui.toast('Avatar menuju meja baca…');
    p.cancelWalk?.();
    p.walkTo(seat.x, seat.z, () => {
      p.faceTarget = Math.PI; /* menghadap meja baca */
      p.locked = true;
      p.play('sit', 3600);
      attachProp(loc);
      openReader(loc);
    });
  }

  /* ---------- pemilih rak buku ---------- */
  function openPicker() {
    const box = document.createElement('div');
    box.className = 'space-y-5';
    const intro = document.createElement('p');
    intro.className = 'text-sm text-[#cbb98a] leading-relaxed';
    intro.textContent = 'Jelajahi rak buku tiga tingkat perpustakaan. Pilih buku favoritmu — avatarmu akan berjalan ke meja baca, duduk, lalu membaca dengan flipbook otomatis. Buku pelajaran sekolah ada di rak lantai 2.';
    box.appendChild(intro);

    /* rak dikelompokkan per lantai perpustakaan */
    const FLOORS = [
      { id: 1, name: 'Lantai 1 · Rak Cerita Dunia', note: 'Buku cerita interaktif: setelah tamat, kamu bisa masuk ke dunia ceritanya.' },
      { id: 2, name: 'Lantai 2 · Balkon Baca', note: 'Buku pengetahuan ringan untuk dibaca santai di balkon dan Jembatan Bintang.' },
      { id: 3, name: 'Lantai 3 · Galeri Atas', note: 'Buku seni, puisi, dan musik di rak paling atas perpustakaan.' }
    ];
    FLOORS.forEach((fl) => {
      const entries = Object.entries(STORIES).filter(([, st]) => !st.textbook && (st.floor || 1) === fl.id);
      if (!entries.length) return;
      const head = document.createElement('div');
      head.className = 'pt-1';
      const h = document.createElement('p'); h.className = 'title-font text-base gold'; h.textContent = fl.name;
      const n = document.createElement('p'); n.className = 'text-[11px] text-[#9aa0b8]'; n.textContent = fl.note;
      head.append(h, n);
      box.appendChild(head);
    entries.forEach(([loc, story]) => {
      const st = BOOK_STYLE[loc] || BOOK_STYLE.default;
      const shelf = document.createElement('div');
      shelf.className = 'lib-shelf';

      const spine = document.createElement('button');
      spine.className = 'lib-spine';
      spine.style.background = `linear-gradient(180deg, ${st.color}, ${st.dark})`;
      spine.style.setProperty('--spine-accent', st.accent);
      spine.setAttribute('aria-label', 'Baca ' + story.title);
      const icon = document.createElement('span'); icon.className = 'lib-spine-icon'; icon.textContent = story.icon;
      const name = document.createElement('span'); name.className = 'lib-spine-name'; name.textContent = story.title;
      spine.append(icon, name);
      spine.addEventListener('click', () => startReading(loc));

      const deco = document.createElement('div');
      deco.className = 'lib-spines-deco';
      [st.dark, st.accent, '#5c4d8f', '#d9c4a3'].forEach((c, i) => {
        const d = document.createElement('span');
        d.className = 'lib-spine-mini';
        d.style.background = c;
        d.style.height = `${64 + (i % 3) * 10}px`;
        deco.appendChild(d);
      });

      const row = document.createElement('div');
      row.className = 'lib-shelf-row';
      row.append(deco, spine);
      shelf.appendChild(row);

      const meta = document.createElement('div');
      meta.className = 'flex items-start justify-between gap-3 pt-3';
      const texts = document.createElement('div');
      const t = document.createElement('p'); t.className = 'title-font text-base'; t.textContent = story.title;
      const d = document.createElement('p');
      d.className = 'text-[11px] text-[#9aa0b8] leading-relaxed mt-1';
      d.textContent = story.nodes[story.start].text.slice(0, 110) + '…';
      const tag = document.createElement('p');
      tag.className = 'text-[10px] text-[#cbb98a] mt-1';
      tag.textContent = (story.world === false ? '📖 Buku bacaan' : '✨ Buka dunia cerita') + ' · Lantai ' + (story.floor || 1);
      texts.append(t, d, tag);
      const readBtn = document.createElement('button');
      readBtn.className = 'btn-gold shrink-0';
      readBtn.textContent = '📖 Baca';
      readBtn.addEventListener('click', () => startReading(loc));
      meta.append(texts, readBtn);
      shelf.appendChild(meta);
      box.appendChild(shelf);
    });
    });

    const foot = document.createElement('p');
    foot.className = 'text-[11px] text-[#9aa0b8]';
    foot.textContent = 'Buku "Buka dunia cerita" mengajakmu masuk ke dunianya setelah tamat. Buku bacaan bisa dibaca ulang kapan saja.';
    box.appendChild(foot);
    ui.modal({ title: 'RAK BUKU PERPUSTAKAAN', content: box, wide: true });
  }

  /* ---------- pemilih buku pelajaran (lantai 2) ---------- */
  function openTextbookPicker() {
    const box = document.createElement('div');
    box.className = 'space-y-5';
    const intro = document.createElement('p');
    intro.className = 'text-sm text-[#cbb98a] leading-relaxed';
    intro.textContent = 'Buku pelajaran untuk siswa: Kurikulum Merdeka dan Cambridge. Semua tersedia di rak lantai 2. Pilih buku untuk dibaca di meja baca.';
    box.appendChild(intro);

    Object.entries(STORIES).filter(([, s]) => s.textbook).forEach(([loc, story]) => {
      const st = BOOK_STYLE[loc] || BOOK_STYLE.default;
      const shelf = document.createElement('div');
      shelf.className = 'lib-shelf';

      const spine = document.createElement('button');
      spine.className = 'lib-spine';
      spine.style.background = `linear-gradient(180deg, ${st.color}, ${st.dark})`;
      spine.style.setProperty('--spine-accent', st.accent);
      spine.setAttribute('aria-label', 'Baca ' + story.title);
      const icon = document.createElement('span'); icon.className = 'lib-spine-icon'; icon.textContent = story.icon;
      const name = document.createElement('span'); name.className = 'lib-spine-name'; name.textContent = story.title;
      spine.append(icon, name);
      spine.addEventListener('click', () => startReading(loc));

      const deco = document.createElement('div');
      deco.className = 'lib-spines-deco';
      [st.dark, st.accent, '#5c4d8f', '#d9c4a3'].forEach((c, i) => {
        const d = document.createElement('span');
        d.className = 'lib-spine-mini';
        d.style.background = c;
        d.style.height = `${64 + (i % 3) * 10}px`;
        deco.appendChild(d);
      });

      const row = document.createElement('div');
      row.className = 'lib-shelf-row';
      row.append(deco, spine);
      shelf.appendChild(row);

      const meta = document.createElement('div');
      meta.className = 'flex items-start justify-between gap-3 pt-3';
      const texts = document.createElement('div');
      const t = document.createElement('p'); t.className = 'title-font text-base'; t.textContent = story.title;
      const sub = document.createElement('p');
      sub.className = 'text-[11px] text-[#cbb98a] leading-relaxed mt-1';
      sub.textContent = story.book + ' · ' + (story.nodes[story.start].text.slice(0, 90)) + '…';
      texts.append(t, sub);
      const btns = document.createElement('div');
      btns.className = 'flex flex-col gap-2 shrink-0';
      const readBtn = document.createElement('button');
      readBtn.className = 'btn-gold';
      readBtn.textContent = '📖 Baca';
      readBtn.addEventListener('click', () => startReading(loc));
      const pdfBtn = document.createElement('a');
      pdfBtn.className = 'btn-soft';
      pdfBtn.textContent = '🔎 Cari PDF';
      pdfBtn.target = '_blank';
      pdfBtn.rel = 'noopener';
      pdfBtn.href = 'https://www.google.com/search?q=' + encodeURIComponent(story.title + ' ' + story.book + ' pdf');
      btns.append(readBtn, pdfBtn);
      meta.append(texts, btns);
      shelf.appendChild(meta);
      box.appendChild(shelf);
    });

    const foot = document.createElement('p');
    foot.className = 'text-[11px] text-[#9aa0b8]';
    foot.textContent = 'Kurikulum Merdeka kecuali buku bertanda Cambridge (Kurikulum Cambridge).';
    box.appendChild(foot);
    ui.modal({ title: 'BUKU PELAJARAN — LANTAI 2', content: box, wide: true });
  }

  function showWelcomeHint() {
    if (welcomed) return;
    welcomed = true;
    setTimeout(() => ui.toast('📚 Dekati rak buku, tekan E / Aksi, lalu pilih buku favoritmu.', 3200), 700);
  }

  /* ---------- kontrol ---------- */
  els.prevBtns.forEach((b) => b?.addEventListener('click', () => flipPrev()));
  els.nextBtns.forEach((b) => b?.addEventListener('click', () => flipNext()));
  els.autoBtn?.addEventListener('click', () => setAuto(!auto));
  document.querySelectorAll('.reader-close').forEach((b) => b.addEventListener('click', closeReader));
  $('#readerEnter')?.addEventListener('click', () => {
    const loc = currentLoc;
    closeReader();
    if (loc) ctx.enterStory?.(loc);
  });
  $('#readerAgain')?.addEventListener('click', () => {
    pageIndex = 0;
    renderSpread();
    setAuto(true);
  });
  /* lompat ke halaman */
  const doJump = () => goToPage(els.jump?.value || 1);
  $('#readerPageGo')?.addEventListener('click', doJump);
  els.jump?.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') doJump();
  });
  /* zoom */
  $('#readerZoomIn')?.addEventListener('click', () => setZoomIdx(zoomIdx + 1));
  $('#readerZoomOut')?.addEventListener('click', () => setZoomIdx(zoomIdx - 1));
  /* daftar isi */
  els.tocBtn?.addEventListener('click', () => toggleToc());
  /* layar penuh */
  $('#readerFullBtn')?.addEventListener('click', () => { toggleFullscreen(); });
  document.addEventListener('fullscreenchange', () => {
    requestAnimationFrame(() => { applySingleMode(true); if (isOpen()) renderSpread(); });
  });
  /* keyboard */
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.target?.closest?.('input, textarea')) return;
    if (e.code === 'ArrowRight' || e.code === 'Space') { e.preventDefault(); flipNext(); }
    if (e.code === 'ArrowLeft') { e.preventDefault(); flipPrev(); }
    if (e.code === 'Escape') closeReader();
  });
  /* ketuk / tarik sudut buku (Pointer Events: mouse + sentuh) */
  els.root?.addEventListener('pointerdown', onBookPointerDown);
  els.root?.addEventListener('pointermove', onBookPointerMove);
  els.root?.addEventListener('pointerup', onBookPointerUp);
  els.root?.addEventListener('pointercancel', onBookPointerUp);
  /* geser di luar sudut (swipe) — cadangan untuk sentuhan cepat */
  let touchX = null;
  els.root?.addEventListener('touchstart', (e) => { touchX = e.changedTouches?.[0]?.clientX ?? null; }, { passive: true });
  els.root?.addEventListener('touchend', (e) => {
    if (touchX == null || drag) return;
    const dx = (e.changedTouches?.[0]?.clientX ?? touchX) - touchX;
    touchX = null;
    if (Math.abs(dx) < 42) return;
    if (dx < 0) flipNext(); else flipPrev();
  }, { passive: true });
  /* ganti mode satu/dua halaman saat ukuran layar berubah */
  let resizeT = null;
  function recheckModeAfterResize() {
    if (!isOpen()) return;
    const before = single;
    applySingleMode(true);
    if (single !== before) { if (!flipping) renderSpread(); }
  }
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      if (!isOpen()) return;
      if (flipping) { setTimeout(recheckModeAfterResize, 1400); return; }
      recheckModeAfterResize();
    }, 180);
  });

  return {
    openPicker, openTextbookPicker, openReader, openBook, closeReader, startReading, isOpen, showWelcomeHint,
    flipNext, flipPrev, goToPage, toggleToc,
    get currentLoc() { return currentLoc; },
    get pageIndex() { return pageIndex; },
    get pageCount() { return pages.length; },
    get single() { return single; },
    get zoom() { return zoomVal(); }
  };
}
