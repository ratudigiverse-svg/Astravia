/* ASTRAVIA satu dunia: semua pemain dari satu link masuk ke kota yang sama.
   Sambungan memakai satu jembatan pesan bersama (MQTT lewat broker publik):
   posisi, emote, obrolan, daftar pemain, dan keadaan video berada di satu
   ruang yang sama. Tanpa sambungan, game tetap jalan sendiri (lokal + bot). */
const ROOM = 'astravia-city-v1';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt'];
let _cid = null;
const enc = new TextEncoder();
const dec = new TextDecoder();

function packVar(n) { const a = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 0x80; a.push(b); } while (n > 0); return a; }
function readVar(buf, i) { let n = 0, m = 1, c; do { c = buf[i++]; n += m * (c & 0x7f); m *= 128; } while ((c & 0x80) !== 0); return n; }
function u16(x) { return [(x >> 8) & 255, x & 255]; }
function str(x) { const b = enc.encode(String(x)); return [...u16(b.length), ...b]; }
function mqttPacket(type, flags, body) { const head = [(type << 4) | flags, ...packVar(body.length)]; return new Uint8Array([...head, ...body]); }
function topicPacket(type, flags, topic, rest) {
  // CONNECT (client id) / SUBSCRIBE (filter) / PUBLISH (topic) share this shape.
  return mqttPacket(type, flags, [...str(topic), ...rest]);
}
function payloadOf(buf) {
  const b = new Uint8Array(buf);
  let i = 1, len = 0, sh = 1;
  // parse the variable-length "remaining length"
  let cur;
  do { cur = b[i++]; len += (cur & 0x7f) * sh; sh *= 128; } while ((cur & 0x80) !== 0);
  const tlen = (b[i] << 8) | b[i + 1];
  i += 2 + tlen;
  if ((b[0] & 0x06) !== 0) i += 2; // QoS packet id when QoS > 0
  return dec.decode(b.subarray(i, i + len));
}

export const net = {
  client: null, channel: null, connected: false, mode: 'local',
  name: 'Explorer', role: 'explorer', error: '', peers: new Map(), lastPos: new Map(), _pingTimer: null,
  _startPing() {
    this._stopPing();
    this._pingTimer = setInterval(() => {
      try { if (this._ws && this._ws.readyState === 1) this._ws.send(mqttPacket(12, 0, [])); } catch { /* ignore */ }
    }, 10000);
  },
  _stopPing() { if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; } },
  handlers: { move: null, emote: null, join: null, leave: null, chat: null, video: null, presence: null, voice: null },
  on(event, fn) { this.handlers[event] = fn; },
  clientId() {
    if (_cid) return _cid;
    try { _cid = sessionStorage.getItem('astravia.cid'); } catch { /* ignore */ }
    if (!_cid) { _cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try { sessionStorage.setItem('astravia.cid', _cid); } catch { /* ignore */ } }
    return _cid;
  },
  async connect(name, role) {
    this._closedByUser = false;
    this.name = name || 'Explorer'; this.role = role || 'explorer';
    if (this._ws && this.connected) {
      try { this._hello(); } catch { /* ignore */ }
      return { ok: true };
    }
    if (this._connecting) return { ok: true, connecting: true };
    this._connecting = true;
    this.mode = 'connecting'; this.connected = false; this.error = '';
    return new Promise((resolve) => {
      let settled = false;
      const done = (v) => { this._connecting = false; if (!settled) { settled = true; resolve(v); } };
      const tryBroker = (bi) => {
        if (bi >= BROKERS.length) { this.mode = 'local'; this.connected = false; done({ ok: false, reason: 'unreachable' }); return; }
        let ws;
        try { ws = new WebSocket(BROKERS[bi], 'mqtt'); } catch { tryBroker(bi + 1); return; }
        ws.binaryType = 'arraybuffer';
        this._ws = ws;
        let opened = false;
        const giveUp = setTimeout(() => { try { ws.close(); } catch { /* ignore */ } if (!settled) tryBroker(bi + 1); }, 9000);
        ws.onopen = () => {
          opened = true;
          try { ws.send(mqttPacket(1, 0, [...str('MQTT'), 4, 2, ...u16(20), ...str('ast-' + this.clientId())])); } catch { /* ignore */ }
        };
        ws.onmessage = (e) => {
          const b = new Uint8Array(e.data instanceof ArrayBuffer ? e.data : []);
          if (!b.length) return;
          const type = b[0] >> 4;
          if (type === 2) { // CONNACK
            clearTimeout(giveUp);
            this.connected = true; this.mode = 'online'; this._subscribed = true;
            this._startPing();
            try { ws.send(mqttPacket(8, 2, [...u16(1), ...str(`astravia/${ROOM}/#`), 0])); } catch { /* ignore */ }
            this._hello();
            done({ ok: true });
          } else if (type === 3) { // PUBLISH
            try { this._onPublish(payloadOf(e.data)); } catch { /* ignore broken packets */ }
          }
        };
        ws.onclose = () => {
          clearTimeout(giveUp);
          this._stopPing();
          const was = this.connected;
          this.connected = false; this._subscribed = false;
          if (settled && was) {
            this.mode = 'connecting';
            setTimeout(() => { if (!this.connected && !this._closedByUser) this.connect(this.name, this.role).catch(() => {}); }, 2500);
          } else if (!opened || !settled) {
            this.mode = 'connecting';
          }
        };
        ws.onerror = () => { /* close follows */ };
      };
      tryBroker(0);
    });
  },
  _hello() {
    this.broadcast('join', { name: this.name, id: this.clientId(), role: this.role, ev: 'join' });
    this.broadcast('presence', { id: this.clientId(), name: this.name, role: this.role, loc: this._loc || 'city', x: this._pos?.x ?? null, z: this._pos?.z ?? null, t: Date.now(), ev: 'presence' });
  },
  _onPublish(raw) {
    let p;
    try { p = JSON.parse(raw); } catch { return; }
    if (!p || p.id === this.clientId() || p.from === this.clientId()) return;
    const ev = p.ev || p.event;
    if (ev === 'pos') {
      this.lastPos.set(p.id, p);
      this.peers.set(p.id, { id: p.id, name: p.name, role: p.role, loc: p.loc });
      this.handlers.move && this.handlers.move(p);
      this.handlers.presence && this.handlers.presence([...this.peers.values()]);
    } else if (ev === 'presence' || ev === 'join') {
      this.peers.set(p.id, { id: p.id, name: p.name, role: p.role, loc: p.loc || 'city', x: typeof p.x === 'number' ? p.x : null, z: typeof p.z === 'number' ? p.z : null });
      this.handlers.presence && this.handlers.presence([...this.peers.values()]);
      if (ev === 'join' && this.handlers.join) this.handlers.join(p);
    } else if (ev === 'leave') {
      this.peers.delete(p.id); this.lastPos.delete(p.id);
      this.handlers.leave && this.handlers.leave(p);
      this.handlers.presence && this.handlers.presence([...this.peers.values()]);
    } else if (ev === 'emote') {
      this.handlers.emote && this.handlers.emote(p);
    } else if (ev === 'chat') {
      this.handlers.chat && this.handlers.chat(p);
    } else if (ev === 'video') {
      this.handlers.video && this.handlers.video(p);
    } else if (ev === 'voice') {
      this.handlers.voice && this.handlers.voice(p);
    }
  },
  disconnect() {
    this._closedByUser = true;
    this._stopPing();
    try { this.broadcast('leave', { name: this.name, id: this.clientId() }); } catch { /* ignore */ }
    try { this._ws?.close(); } catch { /* ignore */ }
    this._ws = null; this.connected = false; this.mode = 'local'; this.peers.clear(); this.lastPos.clear();
  },
  sendPos(pos, loc) {
    this._pos = { x: pos.x, z: pos.z }; this._loc = loc || 'city';
    if (!this.connected) return;
    this.broadcast('pos', { ev: 'pos', id: this.clientId(), name: this.name, role: this.role, loc: loc || 'city', x: Math.round(pos.x * 100) / 100, y: pos.y, z: Math.round(pos.z * 100) / 100, t: Date.now() });
  },
  sendEmote(emote) { if (this.connected) this.broadcast('emote', { id: this.clientId(), name: this.name, emote, ev: 'emote' }); },
  sendChat(text) {
    const t = String(text || '').trim().slice(0, 140);
    if (!t) return null;
    const p = { id: this.clientId(), name: this.name, role: this.role, text: t, t: Date.now(), ev: 'chat' };
    if (this.connected) this.broadcast('chat', p);
    return p;
  },
  sendVideo(state) { if (this.connected) this.broadcast('video', { ...state, id: state.id, from: this.clientId(), ev: 'video', t: Date.now() }); },
  sendVoice(to, data, kind) { if (this.connected) this.broadcast('voice', { id: this.clientId(), from: this.clientId(), to: to || null, kind: kind || 'signal', data, ev: 'voice', t: Date.now() }); },
  broadcast(event, payload) {
    try {
      const ws = this._ws;
      if (!ws || ws.readyState !== 1) return;
      const body = { ...(payload || {}), ev: event };
      const flags = event === 'video' ? 1 : 0; // retained: last video stays for late joiners
      ws.send(mqttPacket(3, flags, [...str(`astravia/${ROOM}/${event}`), ...enc.encode(JSON.stringify(body))]));
    } catch { /* ignore */ }
  }
};
