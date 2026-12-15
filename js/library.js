import * as THREE from 'three';
import { ui } from './ui.js?v=63';
import { STORIES } from './activities.js?v=63';

/* ============================================================
   ASTRAVIA library reading flow:
   pick a book on the shelf -> avatar walks to the reading
   table and sits -> flipbook reader opens and auto-flips
   ============================================================ */

const BOOK_STYLE = {
  story_hist: { color: '#a97e50', dark: '#7a5a36', accent: '#e8c46a' },
  story_atom: { color: '#8f7bd6', dark: '#5f4da8', accent: '#d9c8ff' },
  story_nusa: { color: '#6fae94', dark: '#47755f', accent: '#ffe9b8' }
};
const SEATS = [
  { x: -6, z: 4.4 },
  { x: 6, z: 4.4 }
];
const AUTO_MS = 4200;
const FLIP_MS = 980;

const $ = (s) => document.querySelector(s);
const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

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
    finish: $('#readerFinish'), autoBtn: $('#readerAutoBtn')
  };
  let currentLoc = null;
  let pages = [];
  let pageIndex = 0; /* left page of the spread */
  let flipping = false;
  let introTimer = null;
  let introDone = false;
  let auto = true;
  let autoTimer = null;
  let welcomed = false;
  let prop = null;

  const maxLeft = () => {
    const n = pages.length;
    return n % 2 === 0 ? n - 2 : n - 1;
  };
  const isOpen = () => !!(els.root && !els.root.classList.contains('hidden'));

  /* ---------- book prop held by the avatar ---------- */
  function attachProp(loc) {
    removeProp();
    const p = ctx.getPlayer?.();
    if (!p?.group) return;
    const st = BOOK_STYLE[loc] || BOOK_STYLE.story_hist;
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

  /* ---------- page faces ---------- */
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
      const st = BOOK_STYLE[currentLoc] || {};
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

  function renderSpread() {
    setFace(els.left, pages[pageIndex]);
    setFace(els.right, pages[pageIndex + 1]);
    /* leaf rests over the right page, ready for the next flip */
    els.leaf.classList.remove('prev-mode', 'flipping');
    els.leaf.style.transition = 'none';
    els.leaf.style.transform = 'rotateY(0deg)';
    setFace(els.leafFront, pages[pageIndex + 1]);
    setFace(els.leafBack, pages[pageIndex + 2]);
    const a = Math.min(pageIndex + 1, pages.length);
    const b = Math.min(pageIndex + 2, pages.length);
    if (els.info) els.info.textContent = `Halaman ${a}–${b} dari ${pages.length}`;
    updateFinish();
    restartProgress();
  }

  function updateFinish() {
    const done = pageIndex >= maxLeft();
    els.finish?.classList.toggle('hidden', !done);
    els.finish?.classList.toggle('flex', done);
    if (done) {
      ui.toast('Selesai membaca ✦ Buku ini siap dibuka dunianya.');
      ctx.addAchievement?.('read_' + currentLoc, 'Membaca: ' + (STORIES[currentLoc]?.title || 'buku'));
      stopAuto();
    }
  }

  /* ---------- auto flip ---------- */
  function restartProgress() {
    if (!els.prog) return;
    els.prog.style.transition = 'none';
    els.prog.style.width = '0%';
    if (auto && isOpen() && pageIndex < maxLeft()) {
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
    if (!auto || !isOpen() || flipping || pageIndex >= maxLeft()) return;
    const delay = !introDone ? Math.max(0, AUTO_MS - 1250) : AUTO_MS;
    autoTimer = setTimeout(() => { flipNext(); }, delay);
  }
  function restartAuto() {
    restartProgress();
    armAuto();
  }
  function setAuto(v) {
    auto = v;
    els.autoBtn?.classList.toggle('active', auto);
    els.autoBtn.textContent = auto ? '⏸ Jeda Otomatis' : '▶ Otomatis';
    if (auto) restartAuto(); else stopAuto();
  }

  /* ---------- cover opening: a leaf turns over from the closed cover --- */
  function pageScale() {
    const w = els.leaf?.getBoundingClientRect?.().width || 0;
    return w > 0 ? Math.max(0.55, Math.min(1, w / 340)) : 1;
  }
  function playBookIntro() {
    const leaf = els.leaf;
    if (!leaf) return;
    introDone = false;
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    stopAuto();
    leaf.classList.remove('prev-mode');
    setFace(els.leafFront, pages[1]);
    setFace(els.leafBack, pages[2]);
    leaf.style.transition = 'none';
    leaf.classList.add('cover-start');
    leaf.style.transform = `rotateY(0deg) scale(${pageScale()})`;
    void leaf.offsetWidth;
    leaf.classList.remove('cover-start');
    leaf.classList.add('intro-flip');
    const bk = $('#book');
    if (bk) { bk.classList.remove('cover-open'); void bk.offsetWidth; bk.classList.add('cover-open'); }
    leaf.style.transform = 'rotateY(-180deg) scale(1)';
    introTimer = setTimeout(() => {
      introTimer = null;
      introDone = true;
      leaf.classList.remove('intro-flip', 'cover-start');
      leaf.style.transform = 'rotateY(0deg) scale(1)';
      const bk2 = $('#book');
      if (bk2) bk2.classList.remove('cover-open');
      flipping = false;
      renderSpread();
      armAuto();
    }, 1250);
  }

  /* ---------- flipping ---------- */
  function flipNext() {
    if (flipping || pageIndex >= maxLeft()) return false;
    if (!introDone) {
      if (introTimer) { clearTimeout(introTimer); introTimer = null; }
      introDone = true;
      els.leaf.classList.remove('intro-flip', 'cover-start');
      els.leaf.style.transition = 'none';
      els.leaf.style.transform = 'rotateY(0deg) scale(1)';
      flipping = false;
      renderSpread();
    }
    flipping = true;
    stopAuto();
    const leaf = els.leaf;
    leaf.classList.remove('prev-mode');
    setFace(els.leafFront, pages[pageIndex + 1]);
    setFace(els.leafBack, pages[pageIndex + 2]);
    leaf.style.transition = 'none';
    leaf.style.transform = 'rotateY(0deg)';
    void leaf.offsetWidth;
    leaf.classList.add('flipping');
    leaf.style.transform = 'rotateY(-180deg)';
    setTimeout(() => {
      pageIndex += 2;
      flipping = false;
      renderSpread();
      armAuto();
    }, FLIP_MS);
    return true;
  }

  function flipPrev() {
    if (flipping || pageIndex <= 0) return false;
    if (!introDone) {
      if (introTimer) { clearTimeout(introTimer); introTimer = null; }
      introDone = true;
      els.leaf.classList.remove('intro-flip', 'cover-start');
      els.leaf.style.transition = 'none';
      els.leaf.style.transform = 'rotateY(0deg) scale(1)';
      flipping = false;
      renderSpread();
    }
    flipping = true;
    stopAuto();
    const leaf = els.leaf;
    const oldLeft = pageIndex;
    pageIndex -= 2;
    if (pageIndex < 0) pageIndex = 0;
    renderSpread();
    /* leaf now covers the left page showing the old left page (back face) */
    leaf.classList.add('prev-mode');
    setFace(els.leafBack, pages[oldLeft]);
    setFace(els.leafFront, pages[pageIndex + 1]);
    leaf.style.transition = 'none';
    leaf.style.transform = 'rotateY(180deg)';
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

  /* ---------- open / close ---------- */
  function openReader(loc) {
    const story = STORIES[loc];
    if (!story || !els.root) return;
    currentLoc = loc;
    pages = linearPages(loc);
    pageIndex = 0;
    flipping = false;
    if (els.title) els.title.textContent = story.title;
    if (els.sub) els.sub.textContent = story.book || 'ASTRAVIA Library';
    if (els.icon) els.icon.textContent = story.icon;
    setAuto(true);
    els.root.classList.remove('hidden');
    els.root.classList.add('flex');
    $('#readerCard')?.classList.remove('fade-in');
    void $('#readerCard')?.offsetWidth;
    $('#readerCard')?.classList.add('fade-in');
    renderSpread();
    flipping = true;
    playBookIntro();
  }

  function closeReader() {
    if (!isOpen()) return;
    if (introTimer) { clearTimeout(introTimer); introTimer = null; }
    introDone = true;
    els.leaf?.classList.remove('intro-flip', 'cover-start');
    const bk3 = $('#book'); if (bk3) bk3.classList.remove('cover-open');
    els.leaf && (els.leaf.style.transform = 'rotateY(0deg) scale(1)');
    stopAuto();
    flipping = false;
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
    const seat = SEATS.reduce((best, s) => {
      const d = Math.hypot(p.pos.x - s.x, p.pos.z - s.z);
      return !best || d < best.d ? { ...s, d } : best;
    }, null) || SEATS[0];
    ui.toast('Avatar menuju meja baca…');
    p.cancelWalk?.();
    p.walkTo(seat.x, seat.z, () => {
      p.faceTarget = Math.PI; /* face the reading table */
  p.locked = true;
  p.play('sit', 3600);
      attachProp(loc);
      openReader(loc);
    });
  }

  /* ---------- shelf picker ---------- */
  function openPicker() {
    const box = document.createElement('div');
    box.className = 'space-y-5';
    const intro = document.createElement('p');
    intro.className = 'text-sm text-[#cbb98a] leading-relaxed';
    intro.textContent = 'Jelajahi rak buku perpustakaan. Pilih buku favoritmu — avatarmu akan berjalan ke meja baca, duduk, lalu membaca dengan flipbook otomatis.';
    box.appendChild(intro);

    Object.entries(STORIES).forEach(([loc, story]) => {
      const st = BOOK_STYLE[loc] || BOOK_STYLE.story_hist;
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

      /* a few decorative neighbouring spines */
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
      texts.append(t, d);
      const readBtn = document.createElement('button');
      readBtn.className = 'btn-gold shrink-0';
      readBtn.textContent = '📖 Baca';
      readBtn.addEventListener('click', () => startReading(loc));
      meta.append(texts, readBtn);
      shelf.appendChild(meta);
      box.appendChild(shelf);
    });

    const foot = document.createElement('p');
    foot.className = 'text-[11px] text-[#9aa0b8]';
    foot.textContent = 'Setelah membaca sampai halaman terakhir, kamu bisa masuk langsung ke dunia ceritanya.';
    box.appendChild(foot);
    ui.modal({ title: 'RAK BUKU PERPUSTAKAAN', content: box, wide: true });
  }

  function showWelcomeHint() {
    if (welcomed) return;
    welcomed = true;
    setTimeout(() => ui.toast('📚 Dekati rak buku, tekan E / Aksi, lalu pilih buku favoritmu.', 3200), 700);
  }

  /* ---------- controls ---------- */
  $('#readerPrev')?.addEventListener('click', () => flipPrev());
  $('#readerNext')?.addEventListener('click', () => flipNext());
  $('#readerAutoBtn')?.addEventListener('click', () => setAuto(!auto));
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
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.code === 'ArrowRight' || e.code === 'Space') { e.preventDefault(); flipNext(); }
    if (e.code === 'ArrowLeft') { e.preventDefault(); flipPrev(); }
  });
  /* tap on the book: right half = next page, left half = previous */
  els.root?.addEventListener('pointerup', (e) => {
    if (e.target?.closest?.('#readerCard .reader-arrow, #readerCard button')) return;
    const bookEl = $('#book');
    if (!bookEl || !isOpen()) return;
    const r = bookEl.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    if (e.clientX >= r.left + r.width / 2) flipNext(); else flipPrev();
  });

  /* swipe on the book */
  let touchX = null;
  els.root?.addEventListener('touchstart', (e) => { touchX = e.changedTouches?.[0]?.clientX ?? null; }, { passive: true });
  els.root?.addEventListener('touchend', (e) => {
    if (touchX == null) return;
    const dx = (e.changedTouches?.[0]?.clientX ?? touchX) - touchX;
    touchX = null;
    if (Math.abs(dx) < 42) return;
    if (dx < 0) flipNext(); else flipPrev();
  }, { passive: true });

  return {
    openPicker, openReader, closeReader, startReading, isOpen, showWelcomeHint,
    flipNext, flipPrev,
    get currentLoc() { return currentLoc; },
    get pageIndex() { return pageIndex; },
    get pageCount() { return pages.length; }
  };
}
