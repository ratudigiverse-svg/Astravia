/* Light multiplayer layer.
   Local mode works out of the box with bot NPCs.
   Online mode uses Supabase Realtime when a URL + anon key are provided. */

const NET_KEY = 'astravia.net';
const ROOM = 'astravia-world';

export const net = {
  client: null,
  channel: null,
  connected: false,
  mode: 'local',
  name: 'Explorer',
  error: '',
  handlers: { move: null, emote: null, join: null, leave: null },

  config() {
    try {
      const saved = JSON.parse(localStorage.getItem(NET_KEY) || '{}');
      if (saved.url && saved.key) return saved;
    } catch { /* ignore */ }
    if (typeof window !== 'undefined' && window.ASTRAVIA_SUPABASE) return window.ASTRAVIA_SUPABASE;
    return null;
  },
  saveConfig(url, key) {
    try { localStorage.setItem(NET_KEY, JSON.stringify({ url, key })); } catch { /* ignore */ }
  },

  on(event, fn) { this.handlers[event] = fn; },

  async connect(name) {
    this.name = name || 'Explorer';
    const cfg = this.config();
    if (!cfg) { this.mode = 'local'; this.connected = false; return { ok: false, reason: 'nokey' }; }
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      const createClient = mod.createClient;
      if (typeof createClient !== 'function') throw new Error('supabase unavailable');
      this.client = createClient(cfg.url, cfg.key);
      this.channel = this.client.channel(ROOM, { config: { broadcast: { self: false } } });
      this.channel
        .on('broadcast', { event: 'pos' }, (msg) => {
          const p = msg?.payload;
          if (!p || p.id === this.clientId()) return;
          this.handlers.move && this.handlers.move(p);
        })
        .on('broadcast', { event: 'emote' }, (msg) => {
          const p = msg?.payload;
          if (!p) return;
          this.handlers.emote && this.handlers.emote(p);
        })
        .on('broadcast', { event: 'join' }, (msg) => {
          if (msg?.payload) this.handlers.join && this.handlers.join(msg.payload);
        })
        .on('broadcast', { event: 'leave' }, (msg) => {
          if (msg?.payload) this.handlers.leave && this.handlers.leave(msg.payload);
        })
        .subscribe((status) => {
          this.connected = status === 'SUBSCRIBED';
        });
      this.mode = 'online';
      this.connected = true;
      this.broadcast('join', { name: this.name, id: this.clientId() });
      return { ok: true };
    } catch (e) {
      this.error = e?.message || 'unknown';
      this.mode = 'local'; this.connected = false;
      return { ok: false, reason: 'failed', error: this.error };
    }
  },
  disconnect() {
    try { this.channel?.unsubscribe(); } catch { /* ignore */ }
    this.channel = null; this.client = null; this.connected = false; this.mode = 'local';
  },
  clientId() {
    let id = sessionStorage.getItem('astravia.cid');
    if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('astravia.cid', id); }
    return id;
  },
  sendPos(pos) {
    if (!this.connected) return;
    this.broadcast('pos', { id: this.clientId(), name: this.name, x: pos.x, y: pos.y, z: pos.z, t: Date.now() });
  },
  sendEmote(emote) {
    if (!this.connected) return;
    this.broadcast('emote', { id: this.clientId(), name: this.name, emote });
  },
  broadcast(event, payload) {
    try { this.channel?.send({ type: 'broadcast', event, payload }); } catch { /* ignore */ }
  }
};
