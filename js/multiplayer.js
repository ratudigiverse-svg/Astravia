/* ASTRAVIA satu dunia: semua pemain dari satu link masuk ke ruang yang sama.
   Supabase Realtime: presence (siapa ada di kota), posisi, emote, obrolan,
   dan keadaan video bersama. Tanpa kunci, game tetap jalan sendiri (lokal + bot). */
const NET_KEY = 'astravia.net';
const ROOM = 'astravia-world';
let _cid = null;

export const net = {
  client: null, channel: null, connected: false, mode: 'local',
  name: 'Explorer', role: 'explorer', error: '', peers: new Map(), lastPos: new Map(),
  handlers: { move: null, emote: null, join: null, leave: null, chat: null, video: null, presence: null },
  config() {
    /* the room is embedded in the page, so every device from the same link
       lands in the same room; a stale manual key can never split it */
    if (typeof window !== 'undefined' && window.ASTRAVIA_SUPABASE?.url && window.ASTRAVIA_SUPABASE?.key) return window.ASTRAVIA_SUPABASE;
    try { const s = JSON.parse(localStorage.getItem(NET_KEY) || '{}'); if (s.url && s.key) return s; } catch { /* ignore */ }
    return null;
  },
  saveConfig(url, key) { try { localStorage.setItem(NET_KEY, JSON.stringify({ url, key })); } catch { /* ignore */ } },
  on(event, fn) { this.handlers[event] = fn; },
  clientId() {
    if (_cid) return _cid;
    try { _cid = sessionStorage.getItem('astravia.cid'); } catch { /* ignore */ }
    if (!_cid) { _cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try { sessionStorage.setItem('astravia.cid', _cid); } catch { /* ignore */ } }
    return _cid;
  },
  async connect(name, role) {
    this.name = name || 'Explorer'; this.role = role || 'explorer';
    const cfg = this.config();
    if (!cfg) { this.mode = 'local'; this.connected = false; return { ok: false, reason: 'nokey' }; }
    if (this.channel && this._subscribed) { this.name = name; this.role = role; try { this.channel.track(this._meta ? this._meta() : { id: this.clientId(), name, role }); } catch { /* ignore */ } return { ok: true }; }
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      const createClient = mod.createClient;
      if (typeof createClient !== 'function') throw new Error('supabase unavailable');
      this.client = createClient(cfg.url, cfg.key);
      this.peers.clear();
      this.channel = this.client.channel(ROOM, { config: { broadcast: { self: false }, presence: { key: this.clientId() } } });
      const ch = this.channel;
      const wire = (ev, fn) => ch.on('broadcast', { event: ev }, (m) => { const p = m?.payload; if (!p) return; fn(p); });
      wire('pos', (p) => {
        if (p.id === this.clientId()) return;
        this.lastPos.set(p.id, p);
        this.handlers.move && this.handlers.move(p);
      });
      wire('emote', (p) => { if (p.id !== this.clientId()) this.handlers.emote && this.handlers.emote(p); });
      wire('join', (p) => { this.handlers.join && this.handlers.join(p); });
      wire('leave', (p) => { this.handlers.leave && this.handlers.leave(p); });
      wire('chat', (p) => { if (p.id !== this.clientId()) this.handlers.chat && this.handlers.chat(p); });
      wire('video', (p) => { if (p.from !== this.clientId()) this.handlers.video && this.handlers.video(p); });
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState() || {};
        const next = new Map();
        Object.values(st).flat().forEach((m) => { if (m?.id && m.id !== this.clientId()) next.set(m.id, m); });
        this.peers = next;
        this.handlers.presence && this.handlers.presence([...next.values()]);
      });
      ch.on('presence', { event: 'join' }, ({ newPresences }) => {
        (newPresences || []).forEach((m) => { if (m?.id && m.id !== this.clientId()) this.peers.set(m.id, m); });
        this.handlers.presence && this.handlers.presence([...this.peers.values()]);
      });
      ch.on('presence', { event: 'leave' }, ({ leftPresences }) => {
        (leftPresences || []).forEach((m) => { if (m?.id) this.peers.delete(m.id); });
        this.handlers.presence && this.handlers.presence([...this.peers.values()]);
      });
      const myMeta = () => ({ id: this.clientId(), name: this.name, role: this.role, loc: 'city', x: null, z: null, t: Date.now() });
      this._meta = myMeta;
      ch.subscribe(async (status) => {
        this._subscribed = status === 'SUBSCRIBED';
        this.connected = this._subscribed;
        this.mode = this.connected ? 'online' : 'connecting';
        if (this.connected) {
          try { await ch.track(myMeta()); } catch { /* ignore */ }
          this.broadcast('join', { name: this.name, id: this.clientId(), role: this.role });
          this.handlers.presence && this.handlers.presence([...this.peers.values()]);
        }
      });
      this.mode = 'connecting'; this.connected = false;
      return { ok: true, connecting: true };
    } catch (e) {
      this.error = e?.message || 'unknown'; this.mode = 'local'; this.connected = false;
      return { ok: false, reason: 'failed', error: this.error };
    }
  },
  disconnect() {
    try { this.broadcast('leave', { name: this.name, id: this.clientId() }); } catch { /* ignore */ }
    try { this.channel?.unsubscribe(); } catch { /* ignore */ }
    this.channel = null; this.client = null; this.connected = false; this.mode = 'local'; this.peers.clear();
  },
  sendPos(pos, loc) {
    if (!this.connected) return;
    this.broadcast('pos', { id: this.clientId(), name: this.name, role: this.role, loc: loc || 'city', x: Math.round(pos.x * 100) / 100, y: pos.y, z: Math.round(pos.z * 100) / 100, t: Date.now() });
    if (this._meta && this.channel) {
      const m = this._meta(); m.loc = loc || 'city'; m.x = pos.x; m.z = pos.z; m.t = Date.now();
      this.channel.track(m).catch(() => {});
    }
  },
  sendEmote(emote) { if (this.connected) this.broadcast('emote', { id: this.clientId(), name: this.name, emote }); },
  sendChat(text) {
    const t = String(text || '').trim().slice(0, 140);
    if (!t) return null;
    const p = { id: this.clientId(), name: this.name, role: this.role, text: t, t: Date.now() };
    if (this.connected) this.broadcast('chat', p);
    return p;
  },
  sendVideo(state) { if (this.connected) this.broadcast('video', { ...state, from: this.clientId(), t: Date.now() }); },
  broadcast(event, payload) { try { this.channel?.send({ type: 'broadcast', event, payload }); } catch { /* ignore */ } }
};
