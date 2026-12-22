import {
  SPECIES, HAIR_STYLES, FACE_SHAPES, BODY_TYPES, EYE_SHAPES, EXPRESSIONS, BROW_STYLES, LIPSTICKS,
  EAR_STYLES, TAIL_TYPES, defaultConfig, randomConfig, speciesPreset, SHOES, SOCKS
} from './character.js?v=120';
import { COSMIC_COLORS, SKIN_TONES, HAIR_COLORS, EYE_COLORS } from './theme.js?v=111';
import { OUTFITS } from './store.js?v=110';
import { ui } from './ui.js?v=110';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export class CharacterStudio {
  constructor({ onChange = () => {}, onCreate = () => {} } = {}) {
    this.onChange = onChange;
    this.onCreate = onCreate;
    this.cfg = defaultConfig('human');
    this.mode = 'create';
    this.owned = new Set();
    this.el = {
      root: document.getElementById('cc'),
      panel: document.getElementById('ccPanel'),
      name: document.getElementById('ccNameInput'),
      nameCard: document.getElementById('ccName'),
      typeCard: document.getElementById('ccType'),
      create: document.getElementById('ccCreate'),
      random: document.getElementById('ccRandom'),
      reset: document.getElementById('ccReset')
    };
    this.panelWrap = this.el.panel ? this.el.panel.closest('.cc-panel-wrap') : null;
    this.syncFade = () => {
      if (!this.panelWrap || !this.el.panel) return;
      const p = this.el.panel;
      this.panelWrap.classList.toggle('at-end', p.scrollTop + p.clientHeight >= p.scrollHeight - 6);
    };
    this.el.panel?.addEventListener('scroll', this.syncFade, { passive: true });
    this.bind();
  }

  bind() {
    const { name, create, random, reset } = this.el;
    name?.addEventListener('input', () => {
      this.cfg.name = name.value.slice(0, 16) || 'Explorer';
      if (this.el.nameCard) this.el.nameCard.textContent = this.cfg.name;
      this.onChange(this.cfg);
    });
    create?.addEventListener('click', () => {
      if (this.el.name) this.cfg.name = this.el.name.value.trim().slice(0, 16) || 'Explorer';
      if (!this.cfg.name) this.cfg.name = 'Explorer';
      this.onCreate(this.cfg, this.mode);
    });
    random?.addEventListener('click', () => {
      this.cfg = { ...randomConfig(this.cfg), name: this.cfg.name };
      this.render(); this.onChange(this.cfg);
    });
    reset?.addEventListener('click', () => {
      const name = this.cfg.name;
      this.cfg = { ...defaultConfig(this.cfg.type, this.cfg.species), name };
      this.render(); this.onChange(this.cfg);
    });
  }

  open(config, mode = 'create', owned = []) {
    this.mode = mode;
    this.owned = new Set(owned);
    this.cfg = JSON.parse(JSON.stringify(config || defaultConfig('human')));
    if (!this.cfg.name) this.cfg.name = 'Explorer';
    if (this.el.name) this.el.name.value = this.cfg.name;
    if (this.el.create) this.el.create.textContent = mode === 'studio' ? 'SIMPAN PERUBAHAN' : 'CREATE MY CHARACTER';
    this.render();
    this.el.root?.classList.remove('hidden');
    this.onChange(this.cfg);
  }
  close() { this.el.root?.classList.add('hidden'); }
  isOpen() { return this.el.root && !this.el.root.classList.contains('hidden'); }

  setMode(mode) { this.mode = mode; }

  isLocked(kind, id) {
    if (this.mode !== 'studio') return false;
    if (kind === 'outfit') return id !== 'casual' && !this.owned.has(id);
    if (kind === 'acc') return id && !['glasses', 'hat'].includes(id) && !this.owned.has(id);
    if (kind === 'hybrid') return id && !this.owned.has(id);
    return false;
  }

  chip(label, active, onClick, locked = false) {
    const b = document.createElement('button');
    b.className = 'chip' + (active ? ' active' : '') + (locked ? ' locked' : '');
    b.textContent = label + (locked ? ' 🔒' : '');
    b.addEventListener('click', () => {
      if (locked) { ui.toast('Item ini belum dimiliki. Beli di Mini Mall.'); return; }
      onClick();
    });
    return b;
  }
  row(label, nodes) {
    const sec = document.createElement('div');
    sec.className = 'sec-label';
    sec.textContent = label;
    const grid = document.createElement('div');
    grid.className = 'grid-opt';
    nodes.forEach((n) => grid.appendChild(n));
    const wrap = document.createElement('div');
    wrap.appendChild(sec); wrap.appendChild(grid);
    return wrap;
  }
  swatches(colors, current, onPick) {
    return Object.entries(colors).map(([name, value]) => {
      const b = document.createElement('button');
      b.className = 'swatch' + (current === name ? ' active' : '');
      b.style.background = `linear-gradient(140deg, ${hex(value)}, ${hex(value)}dd 70%, rgba(255,255,255,.35))`;
      b.title = name;
      b.addEventListener('click', () => onPick(name));
      return b;
    });
  }

  render() {
    if (!this.el.panel) return;
    const scroll = this.el.panel.scrollTop;
    const p = this.el.panel;
    p.innerHTML = '';
    const c = this.cfg;
    if (this.el.nameCard) this.el.nameCard.textContent = c.name || 'Explorer';
    if (this.el.typeCard) this.el.typeCard.textContent = c.type === 'spirit' ? 'Roh Bulan Astral' : c.type === 'hybrid' ? 'Hybrid Astral · ' + (SPECIES[c.species]?.name || '') : 'Human';

    /* category */
    p.appendChild(this.row('Kategori Karakter', [
      this.chip('Human', c.type === 'human', () => { this.cfg = { ...c, type: 'human', species: 'human' }; this.refresh(); }),
      this.chip('Hybrid Astral', c.type === 'hybrid', () => {
        const sp = c.species && SPECIES[c.species] ? c.species : 'lunara';
        this.cfg = { ...defaultConfig('hybrid', sp), name: c.name };
        this.refresh();
      }),
      this.chip('Roh Bulan', c.type === 'spirit', () => {
        this.cfg = { ...defaultConfig('spirit'), name: c.name, accentColor: c.accentColor || 'Champagne Gold' };
        this.refresh();
      })
    ]));

    if (c.type === 'human') this.renderHuman(p, c);
    else if (c.type === 'spirit') this.renderSpirit(p, c);
    else this.renderHybrid(p, c);

    if (c.type === 'spirit') { p.scrollTop = scroll; requestAnimationFrame(this.syncFade); return; }

    p.appendChild(this.divider());
    /* outfit common */
    p.appendChild(this.row('Outfit',
      OUTFITS.map((o) => this.chip(o.name.replace(' Outfit', ''), c.outfit === o.id,
        () => { c.outfit = o.id; this.refresh(); }, this.isLocked('outfit', o.id)))
    ));
    p.appendChild(this.row('Warna Outfit', this.swatches(COSMIC_COLORS, c.outfitColor, (n) => { c.outfitColor = n; this.refresh(); })));
    p.appendChild(this.row('Warna Aksen', this.swatches(COSMIC_COLORS, c.accentColor, (n) => { c.accentColor = n; this.refresh(); })));

    if (c.type === 'human') {
      p.appendChild(this.row('Aksesori', [
        this.chip('Tanpa', !c.accessory, () => { c.accessory = ''; this.refresh(); }),
        this.chip('Kacamata', c.accessory === 'glasses', () => { c.accessory = 'glasses'; this.refresh(); }),
        this.chip('Headphone', c.accessory === 'headphones', () => { c.accessory = 'headphones'; this.refresh(); }, this.isLocked('acc', 'headphones')),
        this.chip('Tas', c.accessory === 'bag', () => { c.accessory = 'bag'; this.refresh(); }, this.isLocked('acc', 'bag')),
        this.chip('Topi', c.accessory === 'hat', () => { c.accessory = 'hat'; this.refresh(); }),
        this.chip('Kalung', c.accessory === 'jewelry', () => { c.accessory = 'jewelry'; this.refresh(); }, this.isLocked('acc', 'jewelry'))
      ]));
    } else if (c.type === 'hybrid') {
      p.appendChild(this.row('Ornamen & Sayap', [
        this.chip('Sayap Kosmik', c.wings, () => { c.wings = !c.wings; this.refresh(); }, this.isLocked('hybrid', 'wings')),
        this.chip('Tanduk Kristal', c.horns > 0, () => { c.horns = c.horns > 0 ? 0 : 2; this.refresh(); }, this.isLocked('hybrid', 'horns_crystal')),
        this.chip('Pola Galaksi', c.pattern, () => { c.pattern = !c.pattern; this.refresh(); }),
        this.chip('Ornamen Bintang', c.ornament, () => { c.ornament = !c.ornament; this.refresh(); })
      ]));
      p.appendChild(this.row('Aksesori Tambahan', [
        this.chip('Tanpa', !c.accessory, () => { c.accessory = ''; this.refresh(); }),
        this.chip('Kacamata', c.accessory === 'glasses', () => { c.accessory = 'glasses'; this.refresh(); }),
        this.chip('Headphone', c.accessory === 'headphones', () => { c.accessory = 'headphones'; this.refresh(); }, this.isLocked('acc', 'headphones')),
        this.chip('Kalung', c.accessory === 'jewelry', () => { c.accessory = 'jewelry'; this.refresh(); }, this.isLocked('acc', 'jewelry'))
      ]));
    }

    p.scrollTop = scroll;
    requestAnimationFrame(this.syncFade);
  }

  divider() { const d = document.createElement('div'); d.className = 'line'; return d; }

  renderHuman(p, c) {
    p.appendChild(this.row('Gender', [
      this.chip('Perempuan', c.gender === 'perempuan', () => { c.gender = 'perempuan'; this.refresh(); }),
      this.chip('Laki-laki', c.gender === 'laki-laki', () => { c.gender = 'laki-laki'; this.refresh(); })
    ]));
    p.appendChild(this.row('Bentuk Tubuh', BODY_TYPES.map((b) => this.chip(b.name, c.body === b.id, () => { c.body = b.id; this.refresh(); }))));
    p.appendChild(this.row('Bentuk Wajah', FACE_SHAPES.map((f) => this.chip(f.name, c.faceShape === f.id, () => { c.faceShape = f.id; this.refresh(); }))));
    p.appendChild(this.row('Warna Kulit', this.swatches(SKIN_TONES, c.skin, (n) => { c.skin = n; this.refresh(); })));
    p.appendChild(this.row('Gaya Rambut', HAIR_STYLES.map((h) => this.chip(h.name, c.hairStyle === h.id, () => { c.hairStyle = h.id; this.refresh(); }))));
    p.appendChild(this.row('Warna Rambut', this.swatches(HAIR_COLORS, c.hairColor, (n) => { c.hairColor = n; this.refresh(); })));
    p.appendChild(this.row('Bentuk Mata', EYE_SHAPES.map((e) => this.chip(e.name, c.eyeShape === e.id, () => { c.eyeShape = e.id; this.refresh(); }))));
    p.appendChild(this.row('Warna Mata', this.swatches(EYE_COLORS, c.eyeColor, (n) => { c.eyeColor = n; this.refresh(); })));
    p.appendChild(this.row('Lipstik', [
      this.chip('Tanpa', !c.lipstick, () => { c.lipstick = false; this.refresh(); }),
      ...LIPSTICKS.map((L) => this.chip(L, c.lipstick && c.lipstickColor === L, () => { c.lipstick = true; c.lipstickColor = L; this.refresh(); }))
    ]));
    p.appendChild(this.row('Ekspresi', EXPRESSIONS.map((e) => this.chip(e.name, c.expression === e.id, () => { c.expression = e.id; this.refresh(); }))));
    p.appendChild(this.row('Bintik Wajah', [
      this.chip('Tanpa', !c.freckles, () => { c.freckles = false; this.refresh(); }),
      this.chip('Bintik', !!c.freckles, () => { c.freckles = true; this.refresh(); })
    ]));
    p.appendChild(this.row('Tanda Wajah', [
      this.chip('Tanpa', (c.faceMark || 'none') === 'none', () => { c.faceMark = 'none'; this.refresh(); }),
      this.chip('Bintang', c.faceMark === 'star', () => { c.faceMark = 'star'; this.refresh(); }),
      this.chip('Bulan', c.faceMark === 'moon', () => { c.faceMark = 'moon'; this.refresh(); })
    ]));
    p.appendChild(this.row('Bentuk Alis', BROW_STYLES.map((b) => this.chip(b.name, (c.browStyle || 'natural') === b.id, () => { c.browStyle = b.id; this.refresh(); }))));
    p.appendChild(this.row('Sepatu', SHOES.map((s) => this.chip(s.name, (c.shoes || 'sneaker') === s.id, () => { c.shoes = s.id; this.refresh(); }))));
    p.appendChild(this.row('Kaus Kaki', SOCKS.map((s) => this.chip(s.name, (c.socks || 'none') === s.id, () => { c.socks = s.id; this.refresh(); }))));
  }

  renderHybrid(p, c) {
    const spWrap = document.createElement('div');
    const label = document.createElement('div'); label.className = 'sec-label'; label.textContent = 'Spesies Hybrid Astral';
    spWrap.appendChild(label);
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 gap-2 mt-2';
    Object.entries(SPECIES).forEach(([key, s]) => {
      const card = document.createElement('button');
      card.className = 'card-item text-left' + (c.species === key ? ' ring-1 ring-[#e8c46a]' : '');
      card.innerHTML = `<p class=\"text-sm gold\">${s.name}</p><p class=\"text-[10px] text-[#9aa0b8]\">${s.mix}</p><p class=\"text-[10px] mt-1 leading-snug text-[#cbb98a]\">${s.desc}</p>`;
      card.addEventListener('click', () => { this.cfg = speciesPreset(c, key); this.refresh(); });
      grid.appendChild(card);
    });
    spWrap.appendChild(grid);
    p.appendChild(spWrap);

    p.appendChild(this.row('Bentuk Telinga', EAR_STYLES.map((e) => this.chip(e.name, c.earStyle === e.id, () => { c.earStyle = e.id; this.refresh(); }))));
    p.appendChild(this.row('Jenis Ekor', TAIL_TYPES.map((t) => this.chip(t.name, c.tailType === t.id, () => { c.tailType = t.id; this.refresh(); }))));
    p.appendChild(this.row('Jumlah Ekor', [1, 2].map((n) => this.chip(String(n), c.tailCount === n, () => { c.tailCount = n; this.refresh(); }))));
    p.appendChild(this.row('Tanduk', [0, 2, 4].map((n) => this.chip(n === 0 ? 'Tanpa' : String(n), c.horns === n, () => { c.horns = n; this.refresh(); }))));
    p.appendChild(this.row('Warna Bulu / Sisik', this.swatches(COSMIC_COLORS, c.furColor, (n) => { c.furColor = n; this.refresh(); })));
    p.appendChild(this.row('Warna Perut', this.swatches(COSMIC_COLORS, c.bellyColor, (n) => { c.bellyColor = n; this.refresh(); })));
    p.appendChild(this.row('Bentuk Mata', EYE_SHAPES.map((e) => this.chip(e.name, c.eyeShape === e.id, () => { c.eyeShape = e.id; this.refresh(); }))));
    p.appendChild(this.row('Warna Mata', this.swatches(EYE_COLORS, c.eyeColor, (n) => { c.eyeColor = n; this.refresh(); })));
    p.appendChild(this.row('Ekspresi', EXPRESSIONS.map((e) => this.chip(e.name, c.expression === e.id, () => { c.expression = e.id; this.refresh(); }))));
    p.appendChild(this.row('Bintik Wajah', [
      this.chip('Tanpa', !c.freckles, () => { c.freckles = false; this.refresh(); }),
      this.chip('Bintik', !!c.freckles, () => { c.freckles = true; this.refresh(); })
    ]));
    p.appendChild(this.row('Tanda Wajah', [
      this.chip('Tanpa', (c.faceMark || 'none') === 'none', () => { c.faceMark = 'none'; this.refresh(); }),
      this.chip('Bintang', c.faceMark === 'star', () => { c.faceMark = 'star'; this.refresh(); }),
      this.chip('Bulan', c.faceMark === 'moon', () => { c.faceMark = 'moon'; this.refresh(); })
    ]));
    p.appendChild(this.row('Bentuk Alis', BROW_STYLES.map((b) => this.chip(b.name, (c.browStyle || 'natural') === b.id, () => { c.browStyle = b.id; this.refresh(); }))));
  }

  renderSpirit(p, c) {
    p.appendChild(this.row('Warna Tubuh', this.swatches(COSMIC_COLORS, c.furColor, (n) => { c.furColor = n; this.refresh(); })));
    p.appendChild(this.row('Warna Kelopak', this.swatches(COSMIC_COLORS, c.bellyColor, (n) => { c.bellyColor = n; this.refresh(); })));
    p.appendChild(this.row('Warna Bulan', this.swatches(COSMIC_COLORS, c.accentColor, (n) => { c.accentColor = n; this.refresh(); })));
    p.appendChild(this.row('Ekspresi', [
      this.chip('Tenang', (c.expression || 'calm') === 'calm', () => { c.expression = 'calm'; this.refresh(); }),
      this.chip('Senyum', c.expression === 'smile', () => { c.expression = 'smile'; this.refresh(); }),
      this.chip('Ceria', c.expression === 'happy', () => { c.expression = 'happy'; this.refresh(); })
    ]));
    p.appendChild(this.row('Tanda Kepala', [
      this.chip('Bulan', (c.faceMark || 'moon') === 'moon', () => { c.faceMark = 'moon'; this.refresh(); }),
      this.chip('Bintang', c.faceMark === 'star', () => { c.faceMark = 'star'; this.refresh(); }),
      this.chip('Tanpa', c.faceMark === 'none', () => { c.faceMark = 'none'; this.refresh(); })
    ]));
    p.appendChild(this.row('Cahaya', [
      this.chip('Aura', c.glow !== false, () => { c.glow = c.glow === false; this.refresh(); }),
      this.chip('Kilau Bintang', c.pattern !== false, () => { c.pattern = c.pattern === false; this.refresh(); })
    ]));
  }

  refresh() {
    this.render();
    this.onChange(this.cfg);
  }
}
