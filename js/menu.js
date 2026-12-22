/* Menu atas: semua tombol panel dilipat jadi satu tombol Menu.
   Buka dengan satu ketukan, pilih tombol, lalu menu menutup sendiri. */
const menuBtn = document.querySelector('#hudMenuBtn');
const menuList = document.querySelector('#hudBtns');

if (menuBtn && menuList) {
  const setMenuOpen = (open) => {
    menuList.classList.remove('flip');
    menuList.hidden = !open;
    if (open) {
      /* kalau tidak muat di kanan tombol, buka ke kiri tombol */
      const r = menuList.getBoundingClientRect();
      if (r.right > window.innerWidth - 12) menuList.classList.add('flip');
    }
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.classList.toggle('on', open);
  };

  /* satu ketukan = satu kali buka/tutup, termasuk di layar sentuh */
  let lastTap = 0;
  const toggleMenu = (e) => {
    const now = performance.now();
    if (now - lastTap < 350) return;
    lastTap = now;
    if (e && e.cancelable) e.preventDefault();
    if (e) e.stopPropagation();
    setMenuOpen(menuList.hidden);
  };
  menuBtn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    toggleMenu(e);
  });
  menuBtn.addEventListener('click', toggleMenu);

  /* setelah salah satu tombol dipilih, menu langsung menutup */
  const closeOnPick = (e) => {
    if (e.target && e.target.closest && e.target.closest('.hud-btn')) setMenuOpen(false);
  };
  menuList.addEventListener('pointerdown', closeOnPick);
  menuList.addEventListener('click', closeOnPick);

  /* ketuk di luar menu atau tekan Esc untuk menutup */
  document.addEventListener('pointerdown', (e) => {
    if (menuList.hidden) return;
    if (e.target && e.target.closest && e.target.closest('#hudMenu')) return;
    setMenuOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menuList.hidden) setMenuOpen(false);
  });
}

/* favicon: pasang link ikon bila halaman belum punya */
if (!document.querySelector('link[rel="icon"]')) {
  const icon = document.createElement('link');
  icon.rel = 'icon';
  icon.type = 'image/svg+xml';
  icon.href = 'favicon.svg';
  document.head.appendChild(icon);
}

/* muat kotak Pesan & Pengumuman */
try { import('./inbox.js?v=1').catch(() => {}); } catch { /* ignore */ }
