/* Voice chat ASTRAVIA: suara bicara antar pemain lewat WebRTC.
   Sinyal panggilan (hello / offer / answer / candidate / bye) dikirim lewat
   net.sendVoice() di multiplayer.js (MQTT). Dibuat sebagai modul supaya
   bisa dipakai game dan diuji terpisah. */
export function createVoice({ net, chatStatus = () => {}, toast = () => {} }) {
  let voiceOn = false, voiceStream = null, voiceActx = null;
  const voicePeers = new Map(); // peerId -> { pc, audio, analyser, pending, remoteReady, polite }
  const voiceEarlyCand = new Map(); // kandidat ICE yang datang sebelum tawaran
  let voiceLastError = '';
  const VOICE_ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
  const micBtn = () => document.querySelector('#micBtn');

  function voiceAnalyserCtx() {
    try {
      if (!voiceActx) voiceActx = new (window.AudioContext || window.webkitAudioContext)();
      if (voiceActx.state === 'suspended') voiceActx.resume().catch(() => {});
      return voiceActx;
    } catch { return null; }
  }
  function voiceClosePeer(peer, tell) {
    const e = voicePeers.get(peer);
    if (!e) return;
    voicePeers.delete(peer);
    if (tell) { try { net.sendVoice(peer, null, 'bye'); } catch { /* ignore */ } }
    try { e.pc.close(); } catch { /* ignore */ }
    try { e.audio?.remove?.(); } catch { /* ignore */ }
  }
  function voiceMakeEntry(peer) {
    const myId = net.clientId();
    const pc = new RTCPeerConnection({ iceServers: VOICE_ICE });
    const entry = { pc, audio: null, analyser: null, pending: (voiceEarlyCand.get(peer) || []).slice(), remoteReady: false, polite: myId > peer };
    voiceEarlyCand.delete(peer);
    voicePeers.set(peer, entry);
    pc.onicecandidate = (ev) => {
      if (ev.candidate) { try { net.sendVoice(peer, { type: 'candidate', candidate: ev.candidate }, 'signal'); } catch { /* ignore */ } }
    };
    pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track]);
      const a = document.createElement('audio');
      a.autoplay = true; a.playsInline = true; a.srcObject = stream; a.style.display = 'none'; a.dataset.voicePeer = peer;
      document.body.appendChild(a);
      entry.audio = a;
      const actx = voiceAnalyserCtx();
      if (actx) {
        try {
          const src = actx.createMediaStreamSource(stream);
          const an = actx.createAnalyser(); an.fftSize = 512;
          src.connect(an);
          // jalur senyap ke output supaya AudioContext tetap berjalan (Firefox menidurkan context tanpa output)
          const mute = actx.createGain(); mute.gain.value = 0;
          an.connect(mute); mute.connect(actx.destination);
          entry.analyser = an;
        } catch { /* ignore */ }
      }
      a.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') { voiceLastError = 'sambungan suara gagal: ' + peer; voiceClosePeer(peer, false); }
    };
    try {
      if (voiceStream) voiceStream.getTracks().forEach((t) => pc.addTrack(t, voiceStream));
      else pc.addTransceiver('audio', { direction: 'recvonly' });
    } catch { /* ignore */ }
    return entry;
  }
  async function voiceFlushCandidates(entry) {
    entry.remoteReady = true;
    while (entry.pending.length) await entry.pc.addIceCandidate(entry.pending.shift()).catch(() => {});
  }
  async function voiceOffer(peer) {
    try {
      if (!voiceOn) return;
      if (voicePeers.has(peer)) voiceClosePeer(peer, false);
      const e = voiceMakeEntry(peer);
      const offer = await e.pc.createOffer();
      await e.pc.setLocalDescription(offer);
      net.sendVoice(peer, { type: 'offer', sdp: offer.sdp }, 'signal');
    } catch (err) { voiceLastError = String((err && err.message) || err); }
  }
  async function voiceStart() {
    const btn = micBtn();
    if (voiceOn) { voiceStop(); return; }
    if (!net.connected) { toast('Suara bicara butuh ruang online. Tunggu sebentar, lalu coba lagi.'); return; }
    voiceAnalyserCtx();
    try {
      voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast('Mikrofon tidak diizinkan. Izinkan mic di browser, lalu coba lagi.');
      return;
    }
    voiceOn = true;
    if (btn) { btn.classList.add('on'); btn.textContent = '🔴'; }
    chatStatus('🎤 Suara bicara menyala. Pemain lain di ruang yang sama bisa mendengarmu.');
    net.sendVoice(null, null, 'hello');
  }
  function voiceStop() {
    voiceOn = false;
    [...voicePeers.keys()].forEach((peer) => voiceClosePeer(peer, true));
    voiceEarlyCand.clear();
    try { voiceStream?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    voiceStream = null;
    const btn = micBtn();
    if (btn) { btn.classList.remove('on'); btn.textContent = '🎤'; }
    try { chatStatus('🎤 Suara bicara mati. Pakai tombol 🎤 di baris chat untuk menyalakan lagi.'); } catch { /* ignore */ }
  }
  function bindMicBtn() {
    const btn = micBtn();
    if (!btn || btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); voiceStart(); });
  }
  async function voiceHandle(p) {
    if (!p || !voiceOn) return;
    const myId = net.clientId();
    if (p.to && p.to !== myId) return; // sinyal untuk pasangan lain di ruang publik
    const peer = p.from || p.id;
    if (!peer || peer === myId) return;
    try {
      if (p.kind === 'bye') { voiceClosePeer(peer, false); return; }
      if (p.kind === 'hello') {
        if (!p.to) { try { net.sendVoice(peer, null, 'hello'); } catch { /* ignore */ } }
        if (myId < peer) await voiceOffer(peer); // id kecil yang memulai panggilan, jadi tidak ada dua tawaran sekaligus
        return;
      }
      if (p.kind !== 'signal') return;
      const d = p.data || {};
      let e = voicePeers.get(peer);
      if (d.type === 'offer') {
        if (e && e.pc.signalingState === 'have-local-offer' && !e.polite) return;
        if (!e || e.pc.signalingState === 'closed') e = voiceMakeEntry(peer);
        if (e.pc.signalingState === 'have-local-offer') {
          try { await e.pc.setLocalDescription({ type: 'rollback' }); } catch { /* ignore */ }
          e.pending = []; e.remoteReady = false;
        }
        await e.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        await voiceFlushCandidates(e);
        const ans = await e.pc.createAnswer();
        await e.pc.setLocalDescription(ans);
        net.sendVoice(peer, { type: 'answer', sdp: ans.sdp }, 'signal');
      } else if (d.type === 'answer') {
        if (!e || e.pc.signalingState !== 'have-local-offer') return;
        await e.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
        await voiceFlushCandidates(e);
      } else if (d.type === 'candidate' && d.candidate) {
        if (!e) {
          const list = voiceEarlyCand.get(peer) || [];
          list.push(d.candidate);
          voiceEarlyCand.set(peer, list);
          return;
        }
        if (e.remoteReady) await e.pc.addIceCandidate(d.candidate).catch(() => {});
        else e.pending.push(d.candidate);
      }
    } catch (err) { voiceLastError = String((err && err.message) || err); }
  }
  function voiceDebugState() {
    const peers = [];
    for (const [id, e] of voicePeers) {
      let level = -1;
      try {
        if (e.analyser) {
          const buf = new Uint8Array(e.analyser.fftSize);
          e.analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
          level = Math.sqrt(sum / buf.length);
        }
      } catch { /* ignore */ }
      let track = null;
      try { const tr = e.audio?.srcObject?.getAudioTracks?.()[0]; if (tr) track = { muted: tr.muted, enabled: tr.enabled, state: tr.readyState }; } catch { /* ignore */ }
      peers.push({ id, conn: e.pc.connectionState, ice: e.pc.iceConnectionState, sig: e.pc.signalingState, audio: !!e.audio, paused: e.audio ? e.audio.paused : null, level, track });
    }
    return { on: voiceOn, error: voiceLastError, ctxState: voiceActx ? voiceActx.state : 'none', peers };
  }
  async function voiceDebugStats() {
    const out = { inbound: { bytes: 0, packets: 0, audioLevel: 0, samples: 0, lost: 0, jitter: 0 }, outbound: { bytes: 0, packets: 0 }, peers: [] };
    for (const [id, e] of voicePeers) {
      try {
        const stats = await e.pc.getStats();
        stats.forEach((r) => {
          if (r.type === 'inbound-rtp' && r.kind === 'audio') {
            out.inbound.bytes += r.bytesReceived || 0;
            out.inbound.packets += r.packetsReceived || 0;
            out.inbound.audioLevel = Math.max(out.inbound.audioLevel, r.audioLevel || 0);
            out.inbound.samples += r.totalSamplesReceived || 0;
            out.inbound.lost += r.packetsLost || 0;
            out.inbound.jitter = Math.max(out.inbound.jitter, r.jitter || 0);
          }
          if (r.type === 'outbound-rtp' && r.kind === 'audio') {
            out.outbound.bytes += r.bytesSent || 0;
            out.outbound.packets += r.packetsSent || 0;
          }
        });
        out.peers.push({ id, conn: e.pc.connectionState, ice: e.pc.iceConnectionState });
      } catch { /* ignore */ }
    }
    return out;
  }

  bindMicBtn();
  return {
    start: voiceStart,
    stop: voiceStop,
    toggle: () => (voiceOn ? voiceStop() : voiceStart()),
    handle: voiceHandle,
    bind: bindMicBtn,
    state: voiceDebugState,
    stats: voiceDebugStats,
    get on() { return voiceOn; },
  };
}
