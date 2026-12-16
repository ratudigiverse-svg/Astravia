/* Light multiplayer. Same-browser tabs sync through BroadcastChannel.
   A WebSocket / Supabase Realtime adapter can replace `channel` later:
   see ATTACH_REMOTE below — the message format is ready for it. */

const ROOM = 'astravia-lobby';

export function initNet(profile) {
  const id = 'p' + Math.random().toString(36).slice(2, 8);
  const isNew = (state) => state === 0 || state === 1;
  const peers = new Map();
  let channel = null;
  let enabled = true;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('astravia-realtime-v1');
      channel.onmessage = (ev) => handle(ev.data);
    }
  } catch (e) { channel = null; }

  function send(msg) {
    if (!channel || !enabled) return;
    try { channel.postMessage({ ...msg, from: id }); } catch (e) { /* noop */ }
  }

  function handle(msg) {
    if (!msg || msg.from === id) return;
    if (msg.type === 'bye') { peers.delete(msg.from); notify(); return; }
    if (msg.type === 'hello') {
      const existing = peers.get(msg.from);
      peers.set(msg.from, {
        id: msg.from, name: msg.name || 'Explorer', scene: msg.scene || 'city',
        x: msg.x || 0, z: msg.z || 0, yaw: msg.yaw || 0, anim: msg.anim || 'idle',
        emote: existing ? existing.emote : null, emoteAt: existing ? existing.emoteAt : 0,
        seen: Date.now()
      });
      send({ type: 'hello-back', name: profile.name(), scene: msg.scene });
      notify();
      return;
    }
    if (msg.type === 'state') {
      const p = peers.get(msg.from) || { id: msg.from, name: msg.name || 'Explorer', emote: null, emoteAt: 0 };
      Object.assign(p, { name: msg.name || p.name, scene: msg.scene, x: msg.x, z: msg.z, yaw: msg.yaw, anim: msg.anim, seen: Date.now() });
      peers.set(msg.from, p);
      notify();
      return;
    }
    if (msg.type === 'emote') {
      const p = peers.get(msg.from);
      if (p) { p.emote = msg.emote; p.emoteAt = Date.now(); peers.set(msg.from, p); notify(); }
    }
  }

  const listeners = new Set();
  function notify() { listeners.forEach((fn) => fn()); }

  send({ type: 'hello', name: profile.name(), scene: profile.scene(), x: 0, z: 0 });
  const hello = setInterval(() => {
    send({ type: 'hello', name: profile.name(), scene: profile.scene() });
    const now = Date.now();
    let changed = false;
    peers.forEach((p, key) => { if (now - p.seen > 12000) { peers.delete(key); changed = true; } });
    if (changed) notify();
  }, 4000);

  window.addEventListener('beforeunload', () => send({ type: 'bye' }));

  return {
    id,
    room: ROOM,
    get peers() { return [...peers.values()]; },
    get peerCount() { return peers.size; },
    onPeers(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setEnabled(v) { enabled = v; if (!v) peers.clear(); notify(); },
    publish(pos, anim) {
      send({ type: 'state', name: profile.name(), scene: profile.scene(), x: pos.x, z: pos.z, yaw: pos.yaw, anim });
    },
    emote(key) {
      send({ type: 'emote', emote: key });
    },
    dispose() { clearInterval(hello); send({ type: 'bye' }); listeners.clear(); try { channel?.close(); } catch (e) { /* noop */ } }
  };
}

/* ATTACH_REMOTE — to use Supabase Realtime, replace BroadcastChannel with:
   const sb = supabase.createClient(URL, ANON_KEY);
   const ch = sb.channel('astravia-lobby', { config: { broadcast: { self: false } } });
   ch.on('broadcast', { event: 'msg' }, ({ payload }) => handle(payload)).subscribe();
   ... and send() -> ch.send({ type: 'broadcast', event: 'msg', payload: msg }).
   The message format {type, from, name, scene, x, z, yaw, anim, emote} stays the same. */
