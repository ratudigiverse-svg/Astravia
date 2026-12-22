/* ASTRAVIA — kotak Pesan & Pengumuman.
   Pengumuman update muncul sebagai lencana + banner sampai dibuka.
   Tab Obrolan menampilkan pesan dari teman di dunia yang sama dan bisa dipakai mengirim pesan. */
import { ui } from './ui.js?v=110';
import { net } from './multiplayer.js?v=111';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = () => window.__ASTRAVIA || {};

/* Tulis pengumuman baru di paling atas daftar ini. Setiap pengumuman dengan id
   baru akan muncul sebagai pemberitahuan (lencana + banner) sampai pemain membukanya. */
const ANNOUNCEMENTS = [
  {
    id: '2026-12-22-pesawat',
    date: '22 Desember 2026',
    title: 'Tombol kotak pesan pindah ke pojok kanan atas',
    lines: [
      'Kotak Pesan & Pengumuman sekarang punya tombol sendiri berbentuk pesawat kertas di pojok kanan atas layar. Tombol ini selalu terlihat saat bermain.',
      'Kalau ada pengumuman baru atau pesan dari teman, lencana angka di tombol pesawat kertas akan menyala.'
    ]
  },
  {
    id: '2026-12-22-pesan',
    date: '22 Desember 2026',
    title: 'Kotak Pesan & Pengumuman sudah aktif',
    lines: [
      'Semua pemberitahuan update sekarang muncul di sini. Kalau ada pengumuman baru, lencana di tombol pesawat kertas dan banner di menu utama akan menyala.',
      'Tab Obrolan bisa dipakai untuk membaca dan mengirim pesan ke teman yang online di dunia yang sama.'
    ]
  },
  {
    id: '2026-12-22-peta',
    date: '22 Desember 2026',
    title: 'Peta baru, ikon tab, dan perbaikan teleskop',
    lines: [
      'Gambar Peta & Teleport sekarang memuat semua 15 lokasi.',
      'Ikon tab (favicon) baru sudah muncul di browser.',
      'Tombol Tutup di halaman teleskop tidak lagi menimpa panel status.'
    ]
  }
];

const SEEN_KEY = 'astravia.inbox.seen.v1';
let seenAnn = [];
try { const raw = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); if (Array.isArray(raw)) seenAnn = raw; } catch { /* ignore */ }

const inbox = { messages: [], unreadChat: 0, tab: null, refs: null };

function displayName() {
  try {
    const m = /#homeName/ && $('#homeName');
    if (m && m.textContent) return m.textContent;
  } catch { /* ignore */ }
  return net.name || 'Explorer';
}

function unreadAnnouncements() { return ANNOUNCEMENTS.filter((a) => !seenAnn.includes(a.id)); }

function saveSeen() {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seenAnn)); } catch { /* ignore */ }
}

function badgeCount() { return unreadAnnouncements().length + inbox.unreadChat; }

function updateBadge() {
  const b = $('#inboxBadge');
  if (!b) return;
  const n = badgeCount();
  b.textContent = n > 9 ? '9+' : String(n);
  b.hidden = n === 0;
}

function updateHomeNotice() {
  const nEl = $('#homeNotice');
  if (!nEl) return;
  const list = unreadAnnouncements();
  if (list.length) {
    nEl.classList.remove('hidden');
    nEl.innerHTML = `📢 <b>Pemberitahuan baru:</b> ${esc(list[0].title)}${list.length > 1 ? ` (+${list.length - 1} lainnya)` : ''} · ketuk untuk baca`;
  } else {
    nEl.classList.add('hidden');
  }
}

function updateAll() {
  updateBadge();
  updateHomeNotice();
  /* sembunyikan tombol pesawat kertas saat panel/modal lain terbuka */
  const fab = $('#inboxFab');
  if (fab) {
    const layerOpen = ['#modal', '#dialog'].some((s) => { const el = $(s); return el && !el.classList.contains('hidden'); });
    fab.style.display = layerOpen ? 'none' : '';
  }
}

function fmtTime(t) {
  try { return new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
}

function inboxAdd(p, mine) {
  if (!p) return;
  inbox.messages.push({ name: p.name || (mine ? displayName() : 'Pemain'), role: p.role, text: String(p.text || ''), t: p.t || Date.now(), mine: !!mine });
  if (inbox.messages.length > 80) inbox.messages.shift();
  const modalOpen = $('#modal') && !$('#modal').classList.contains('hidden');
  const onChatTab = modalOpen && inbox.tab === 'chat';
  if (onChatTab) {
    renderInboxChat();
  } else if (!mine) {
    inbox.unreadChat += 1;
    updateBadge();
  }
}

function renderInboxChat() {
  if (!inbox.refs) return;
  const { chatList, chatStatus } = inbox.refs;
  if (!chatList) return;
  if (!inbox.messages.length) {
    chatList.innerHTML = '<p class="text-xs text-[#9aa0b8] text-center py-4">Belum ada pesan. Tulis pesan pertamamu untuk teman di dunia ini.</p>';
  } else {
    chatList.innerHTML = inbox.messages.map((m) => `<div class="card-item mb-2 ${m.mine ? 'text-[#f3dfa6]' : ''}">
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs font-semibold">${esc(m.name)}${m.mine ? ' <span class="text-[10px] text-[#9aa0b8]">(kamu)</span>' : ''}</p>
          <p class="text-[10px] text-[#9aa0b8]">${esc(fmtTime(m.t))}</p>
        </div>
        <p class="text-sm mt-1 break-words">${esc(m.text)}</p>
      </div>`).join('');
  }
  if (chatStatus) {
    chatStatus.textContent = net.connected
      ? '✦ Terhubung ke satu dunia. Pesanmu dibaca semua pemain yang online di sini.'
      : 'Mode lokal: teman belum terhubung. Pesan tetap tersimpan di kotak ini.';
  }
  if (chatList) chatList.scrollTop = chatList.scrollHeight;
}

function inboxSend() {
  const inp = $('#inboxChatInput');
  if (!inp) return;
  const t = inp.value.trim();
  if (!t) return;
  inp.value = '';
  let p = null;
  try {
    if (typeof A().chat === 'function') p = A().chat(t);
    else if (typeof net.sendChat === 'function') p = net.sendChat(t);
  } catch { /* ignore */ }
  if (p) inboxAdd(p, true);
  renderInboxChat();
}

function openInbox(tab) {
  const unreadAnn = unreadAnnouncements().length;
  const box = document.createElement('div');
  box.className = 'space-y-3';
  const tabs = document.createElement('div');
  tabs.className = 'flex gap-2';
  const body = document.createElement('div');
  box.appendChild(tabs);
  box.appendChild(body);
  const chatList = document.createElement('div');
  chatList.className = 'max-h-[38vh] overflow-y-auto panel-scroll pr-1';
  const chatStatus = document.createElement('p');
  chatStatus.className = 'text-[11px] text-[#cbb98a]';
  inbox.refs = { chatList, chatStatus };

  const showTab = (which) => {
    inbox.tab = which;
    [...tabs.children].forEach((b) => { b.className = 'chip flex-1 ' + (b.dataset.tab === which ? 'active' : ''); });
    body.innerHTML = '';
    inbox.refs.chatList = null;
    if (which === 'ann') {
      ANNOUNCEMENTS.forEach((a) => { if (!seenAnn.includes(a.id)) seenAnn.push(a.id); });
      saveSeen();
      const annTab = [...tabs.children].find((b) => b.dataset.tab === 'ann');
      if (annTab) annTab.textContent = '📢 Pengumuman';
      updateAll();
      const wrap = document.createElement('div');
      wrap.className = 'space-y-2 max-h-[50vh] overflow-y-auto panel-scroll pr-1';
      wrap.innerHTML = ANNOUNCEMENTS.map((a) => `<div class="card-item">
          <p class="text-[10px] text-[#9aa0b8]">${esc(a.date || '')}</p>
          <p class="gold text-sm mt-0.5">${esc(a.title)}</p>
          <ul class="mt-1 space-y-1 text-xs text-[#eae4d4] leading-relaxed">${(a.lines || []).map((l) => `<li>• ${esc(l)}</li>`).join('')}</ul>
        </div>`).join('') || '<p class="text-xs text-[#9aa0b8]">Belum ada pengumuman.</p>';
      body.appendChild(wrap);
    } else {
      inbox.unreadChat = 0;
      const chatTab = [...tabs.children].find((b) => b.dataset.tab === 'chat');
      if (chatTab) chatTab.textContent = '💬 Obrolan';
      updateBadge();
      const wrap = document.createElement('div');
      wrap.className = 'space-y-2';
      wrap.appendChild(chatList);
      wrap.appendChild(chatStatus);
      const row = document.createElement('div');
      row.className = 'flex gap-2 mt-2';
      row.innerHTML = `<input id="inboxChatInput" type="text" maxlength="140" autocomplete="off" placeholder="Tulis pesan untuk teman…" class="glass rounded-xl px-3 py-2 text-sm flex-1 outline-none focus:ring-1 ring-[#e8c46a]" />
        <button id="inboxChatSend" type="button" class="btn-gold shrink-0">Kirim</button>`;
      wrap.appendChild(row);
      body.appendChild(wrap);
      inbox.refs.chatList = chatList;
      $('#inboxChatSend')?.addEventListener('click', inboxSend);
      $('#inboxChatInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inboxSend(); } });
      renderInboxChat();
    }
  };

  const mkTab = (id, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tab = id;
    b.className = 'chip flex-1';
    b.textContent = label;
    b.addEventListener('click', () => showTab(id));
    tabs.appendChild(b);
  };
  mkTab('ann', `📢 Pengumuman${unreadAnn ? ' (' + unreadAnn + ')' : ''}`);
  mkTab('chat', `💬 Obrolan${inbox.unreadChat ? ' (' + inbox.unreadChat + ')' : ''}`);

  const initial = tab || (unreadAnn ? 'ann' : (inbox.unreadChat ? 'chat' : 'ann'));
  showTab(initial);
  ui.modal({ title: 'PESAN & PENGUMUMAN', content: box, wide: true });
}

function openFromHome() {
  const home = $('#home');
  if (home) home.classList.add('hidden');
  try { ui.showHUD(true); } catch { /* ignore */ }
  setTimeout(() => openInbox(), 120);
}

/* pasang tombol pesawat kertas di pojok kanan atas + banner pemberitahuan di menu utama */
function ensureUI() {
  /* tombol lama di dalam bar menu / menu utama tidak dipakai lagi */
  document.querySelectorAll('#hudBtns [data-panel="inbox"], #home [data-home="inbox"]').forEach((el) => el.remove());

  if (!$('#inboxFabStyle')) {
    const st = document.createElement('style');
    st.id = 'inboxFabStyle';
    st.textContent = `
      #inboxFab{position:fixed;top:14px;right:14px;z-index:75;width:50px;height:50px;border-radius:16px;display:grid;place-items:center;padding:0;cursor:pointer;pointer-events:auto;background:linear-gradient(150deg,rgba(42,52,86,.92),rgba(12,17,33,.95));border:1px solid rgba(232,196,106,.55);backdrop-filter:blur(12px);box-shadow:0 10px 28px rgba(3,6,16,.5),inset 0 1px 0 rgba(255,255,255,.08);transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
      #inboxFab svg{width:26px;height:26px;display:block;color:#e8c46a;filter:drop-shadow(0 2px 6px rgba(232,196,106,.45));transition:transform .25s ease}
      #inboxFab:hover{border-color:#e8c46a;transform:translateY(-1px);box-shadow:0 12px 32px rgba(3,6,16,.55),0 0 20px rgba(232,196,106,.3)}
      #inboxFab:hover svg{transform:translate(2px,-2px) rotate(-6deg)}
      #inboxFab:active{transform:scale(.94)}
      #inboxBadge{position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#e8c46a;color:#1a1408;font-size:11px;font-weight:700;font-style:normal;display:inline-flex;align-items:center;justify-content:center;border:2px solid #0c1121;box-shadow:0 0 12px rgba(232,196,106,.8)}
      #inboxBadge[hidden]{display:none!important}
      @media (max-width:767px){#inboxFab{top:10px;right:10px;width:44px;height:44px;border-radius:14px}#inboxFab svg{width:23px;height:23px}}
    `;
    document.head.appendChild(st);
  }

  let fab = $('#inboxFab');
  if (!fab) {
    fab = document.createElement('button');
    fab.id = 'inboxFab';
    fab.type = 'button';
    fab.title = 'Pesan & Pengumuman';
    fab.setAttribute('aria-label', 'Pesan & Pengumuman');
    fab.innerHTML = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21.6 2.4L2.7 10.1c-.9.4-.8 1.7.1 2l6.5 2.1 2.1 6.5c.3.9 1.6 1 2 .1l8.2-18.4c.3-.8-.4-1.4-1.2-1z" fill="currentColor"/><path d="M9.3 14.2L19.4 4.5" stroke="#0c1121" stroke-width="1.5" stroke-linecap="round"/></svg><i id="inboxBadge" hidden></i>`;
    document.body.appendChild(fab);
  }
  if (!fab.dataset.inboxBound) {
    fab.dataset.inboxBound = '1';
    let lastAt = 0;
    fab.addEventListener('click', (e) => {
      const now = performance.now();
      if (now - lastAt < 300) return;
      lastAt = now;
      e.preventDefault();
      openInbox();
    });
  }

  const home = $('#home');
  if (home) {
    const stack = home.querySelector('.mt-6.w-full.max-w-sm') || home.querySelector('[data-home="play"]')?.parentElement;
    if (stack) {
      let notice = $('#homeNotice');
      if (!notice) {
        notice = document.createElement('button');
        notice.type = 'button';
        notice.id = 'homeNotice';
        notice.className = 'hidden w-full rounded-xl border border-[#e8c46a]/55 bg-[#e8c46a]/10 px-4 py-2.5 text-left text-xs text-[#f3dfa6] hover:bg-[#e8c46a]/20';
        stack.appendChild(notice);
      }
      if (!notice.dataset.inboxBound) {
        notice.dataset.inboxBound = '1';
        notice.addEventListener('click', (e) => { e.preventDefault(); openFromHome(); });
      }
    }
  }
}

/* rekam obrolan masuk/keluar ke kotak pesan */
try {
  const prev = net.handlers.chat;
  if (prev && !prev.__inbox) {
    const wrapped = (p) => { try { inboxAdd(p, false); } catch { /* ignore */ } prev(p); };
    wrapped.__inbox = true;
    net.handlers.chat = wrapped;
  }
  const origOn = net.on.bind(net);
  net.on = (ev, fn) => {
    if (ev === 'chat') {
      const wrapped = (p) => { try { inboxAdd(p, false); } catch { /* ignore */ } fn(p); };
      wrapped.__inbox = true;
      return origOn('chat', wrapped);
    }
    return origOn(ev, fn);
  };
} catch { /* ignore */ }

ensureUI();
updateAll();

/* jaga lencana & banner tetap segar saat menu utama dibuka/ditutup */
let homeWasVisible = false;
setInterval(() => {
  ensureUI();
  updateAll();
  const home = $('#home');
  const visible = home && !home.classList.contains('hidden');
  if (visible && !homeWasVisible && unreadAnnouncements().length) {
    try { ui.toast('📢 Ada pengumuman baru di kotak Pesan.'); } catch { /* ignore */ }
  }
  homeWasVisible = !!visible;
}, 400);

window.__ASTRAVIA_INBOX = { open: openInbox, announcements: ANNOUNCEMENTS, inbox, net };
