import * as THREE from 'three';
import { ui } from './ui.js?v=110';
import { AURORA_LEVELS as AUR_LEVELS } from './world.js?v=117';
import {
  getState, addCoins, commit, addAchievement, CATALOG, OUTFITS, ownsItem, buyItem, spendCoins
} from './store.js?v=110';

/* ============================================================
   ASTRAVIA activities: wishes, astronomy, stories, learning,
   shop, cafe, fashion shift, moonwalk
   ============================================================ */

export const CAFE_MENU = [
  { id: 'latte', name: 'Nebula Latte', price: 35, icon: '☕', desc: 'Latte lembut dengan foam ungu dan taburan bintang gula.' },
  { id: 'mocha', name: 'Star Mocha', price: 40, icon: '🍫', desc: 'Cokelat hangat, espresso, dan krim vanila.' },
  { id: 'croissant', name: 'Honey Croissant', price: 28, icon: '🥐', desc: 'Croissant mentega dengan madu bunga.' },
  { id: 'cake', name: 'Galaxy Cake', price: 45, icon: '🍰', desc: 'Kue lapis warna nebula dengan glaze cermin.' },
  { id: 'matcha', name: 'Matcha Cloud', price: 38, icon: '🍵', desc: 'Matcha creamy dengan awan susu.' },
  { id: 'tart', name: 'Moon Tart', price: 30, icon: '🥧', desc: 'Tart krim lembut bertabur remah emas.' }
];

/* Nebula Market: bahan dapur yang dijual NPC penjual */
export const MARKET_SELLERS = {
  sayur: { name: 'Bu Rani', stall: 'Sayur & Buah', icon: '🥬' },
  bumbu: { name: 'Pak Jaya', stall: 'Bumbu Dapur', icon: '🧄' },
  sembako: { name: 'Bu Sari', stall: 'Sembako', icon: '🍚' }
};
export const MARKET_GOODS = [
  /* Bu Rani - sayur & buah */
  { id: 'sayur_bayam', seller: 'sayur', name: 'Bayam Segar', icon: '🥬', price: 12 },
  { id: 'sayur_kangkung', seller: 'sayur', name: 'Kangkung', icon: '🌿', price: 10 },
  { id: 'sayur_wortel', seller: 'sayur', name: 'Wortel', icon: '🥕', price: 14 },
  { id: 'sayur_tomat', seller: 'sayur', name: 'Tomat', icon: '🍅', price: 16 },
  { id: 'sayur_kentang', seller: 'sayur', name: 'Kentang', icon: '🥔', price: 18 },
  { id: 'sayur_bawang_merah', seller: 'sayur', name: 'Bawang Merah', icon: '🧅', price: 20 },
  { id: 'sayur_bawang_putih', seller: 'sayur', name: 'Bawang Putih', icon: '🧄', price: 22 },
  { id: 'sayur_cabai', seller: 'sayur', name: 'Cabai Merah', icon: '🌶', price: 24 },
  { id: 'sayur_timun', seller: 'sayur', name: 'Timun', icon: '🥒', price: 12 },
  { id: 'sayur_jagung', seller: 'sayur', name: 'Jagung Manis', icon: '🌽', price: 15 },
  { id: 'sayur_brokoli', seller: 'sayur', name: 'Brokoli', icon: '🥦', price: 26 },
  { id: 'sayur_jamur', seller: 'sayur', name: 'Jamur Segar', icon: '🍄', price: 20 },
  /* Pak Jaya - bumbu dapur */
  { id: 'bumbu_garam', seller: 'bumbu', name: 'Garam Halus', icon: '🧂', price: 8 },
  { id: 'bumbu_merica', seller: 'bumbu', name: 'Merica Bubuk', icon: '⚫', price: 18 },
  { id: 'bumbu_ketumbar', seller: 'bumbu', name: 'Ketumbar', icon: '🌰', price: 16 },
  { id: 'bumbu_kemiri', seller: 'bumbu', name: 'Kemiri', icon: '🟤', price: 20 },
  { id: 'bumbu_jahe', seller: 'bumbu', name: 'Jahe', icon: '🫚', price: 14 },
  { id: 'bumbu_kunyit', seller: 'bumbu', name: 'Kunyit', icon: '🟡', price: 12 },
  { id: 'bumbu_lengkuas', seller: 'bumbu', name: 'Lengkuas', icon: '🌿', price: 12 },
  { id: 'bumbu_serai', seller: 'bumbu', name: 'Serai', icon: '🌾', price: 10 },
  { id: 'bumbu_daun_salam', seller: 'bumbu', name: 'Daun Salam', icon: '🍃', price: 8 },
  { id: 'bumbu_kayu_manis', seller: 'bumbu', name: 'Kayu Manis', icon: '🍂', price: 22 },
  { id: 'bumbu_cengkeh', seller: 'bumbu', name: 'Cengkeh', icon: '🌰', price: 24 },
  { id: 'bumbu_pala', seller: 'bumbu', name: 'Pala', icon: '🌰', price: 26 },
  /* Bu Sari - sembako */
  { id: 'sembako_beras', seller: 'sembako', name: 'Beras 1 kg', icon: '🍚', price: 30 },
  { id: 'sembako_minyak', seller: 'sembako', name: 'Minyak Goreng', icon: '🧴', price: 35 },
  { id: 'sembako_gula', seller: 'sembako', name: 'Gula Pasir', icon: '🍬', price: 22 },
  { id: 'sembako_tepung', seller: 'sembako', name: 'Tepung Terigu', icon: '🌾', price: 24 },
  { id: 'sembako_telur', seller: 'sembako', name: 'Telur 6 Butir', icon: '🥚', price: 28 },
  { id: 'sembako_santan', seller: 'sembako', name: 'Santan Kelapa', icon: '🥥', price: 18 },
  { id: 'sembako_kecap', seller: 'sembako', name: 'Kecap Manis', icon: '🍶', price: 20 },
  { id: 'sembako_skm', seller: 'sembako', name: 'Susu Kental Manis', icon: '🥛', price: 22 },
  { id: 'sembako_mi', seller: 'sembako', name: 'Mi Kuning', icon: '🍜', price: 12 },
  { id: 'sembako_tempe', seller: 'sembako', name: 'Tempe', icon: '🟫', price: 15 },
  { id: 'sembako_tahu', seller: 'sembako', name: 'Tahu Putih', icon: '⬜', price: 15 },
  { id: 'sembako_ikan', seller: 'sembako', name: 'Ikan Segar', icon: '🐟', price: 40 }
];

const PLANETS = [
  {
    id: 'moon', name: 'Bulan', css: 'radial-gradient(circle at 34% 30%, #f4f0e6, #d9d4c8 45%, #8f8a80 78%, #5a564f)', ring: false,
    facts: ['Jarak dari Bumi sekitar 384.400 km.', 'Gravitasi hanya 1/6 gravitasi Bumi.', 'Permukaannya dipenuhi kawah dan regolith.']
  },
  {
    id: 'jupiter', name: 'Jupiter', css: 'repeating-linear-gradient(8deg, #e6d2b4 0 8%, #c9a87c 8% 16%, #e3cba9 16% 24%, #b98f63 24% 30%)', ring: false,
    facts: ['Planet terbesar di Tata Surya.', 'Bintik Merah Besar adalah badai raksasa.', 'Memiliki lebih dari 90 satelit alami.']
  },
  {
    id: 'saturn', name: 'Saturnus', css: 'repeating-linear-gradient(6deg, #f0e3c4 0 10%, #dcc9a0 10% 20%, #f6ecd6 20% 28%)', ring: true,
    facts: ['Cincinnya terbuat dari es dan batuan.', 'Kepadatan rata-ratanya lebih ringan dari air.', 'Satelit Titan memiliki atmosfer tebal.']
  },
  {
    id: 'mars', name: 'Mars', css: 'radial-gradient(circle at 35% 30%, #e9a184, #c56a4b 55%, #8a3f2c 85%)', ring: false,
    facts: ['Dijuluki Planet Merah karena besi oksida.', 'Memiliki gunung tertinggi, Olympus Mons.', 'Kutubnya menyimpan es air.']
  },
  {
    id: 'nebula', name: 'Nebula Astravia', css: 'radial-gradient(circle at 30% 30%, #f7f1e4, #d9a7c7 30%, #8f7bd6 55%, #2b3a6b 85%)', ring: true,
    facts: ['Nebula adalah awan gas dan debu antar bintang.', 'Di dalamnya lahir bintang-bintang baru.', 'Warnanya berasal dari gas yang memancarkan cahaya.']
  }
];

const SKY_TARGETS = [
  { id:'moon', name:'Bulan', mode:'night', emoji:'🌙', dist:'384.400 km', best:'Malam hari', view:1.0,
    css:'radial-gradient(circle at 35% 32%, #f8f4e8, #ddd6c6 46%, #9a9486 76%, #5f5a52)',
    facts:['Kawah besar dan laut gelap terlihat jelas saat zoom penuh.','Cahaya Bulan cukup terang untuk difoto walau langit gelap.'],
    tip:'Coba zoom 100x. Kawah Tycho dan Mare Imbrium akan tampak besar.' },
  { id:'sun', name:'Matahari', mode:'day', emoji:'☀', dist:'149,6 juta km', best:'Siang hari', view:1.0,
    css:'radial-gradient(circle at 38% 34%, #fff6d8, #ffd75e 48%, #f5a623 78%, #d96a00)',
    facts:['Hanya boleh dilihat lewat filter matahari khusus.','Bintik matahari tampak seperti noda gelap di permukaannya.'],
    tip:'Mode Siang akan menyalakan filter. Zoom 50x cukup untuk melihat bintik matahari.' },
  { id:'venus', name:'Venus', mode:'day', emoji:'⭐', dist:'41 juta km', best:'Siang & sore hari', view:0.55,
    css:'radial-gradient(circle at 36% 32%, #fff3da, #f2d49b 55%, #c98a4b 88%)',
    facts:['Venus adalah benda paling terang di langit siang.','Fasenya berubah seperti Bulan.'],
    tip:'Lihat Venus dekat Matahari pada sore hari, zoom 40x.' },
  { id:'mars', name:'Mars', mode:'night', emoji:'🔴', dist:'78 juta km', best:'Malam hari', view:0.5,
    css:'radial-gradient(circle at 36% 32%, #f0b494, #d17a52 55%, #8a3f2c 88%)',
    facts:['Planet Merah berdebu dengan kutub es kecil.'],
    tip:'Zoom 80x untuk melihat kutub es putih di Mars.' },
  { id:'jupiter', name:'Jupiter', mode:'night', emoji:'🟠', dist:'628 juta km', best:'Malam hari', view:0.8,
    css:'repeating-linear-gradient(7deg,#eee3c8 0 9%,#cfa87e 9% 18%,#efdfc2 18% 27%,#bd9264 27% 34%)',
    facts:['Bintik Merah Besar adalah badai raksasa.','Empat bulan besarnya terlihat sejajar.'],
    tip:'Zoom 100x. Empat titik bulan Galileo muncul di sisinya.' },
  { id:'saturn', name:'Saturnus', mode:'night', emoji:'🪐', dist:'1,27 miliar km', best:'Malam hari', view:0.7,
    css:'radial-gradient(circle at 36% 32%, #f6ecd4, #e2cfa4 55%, #b39868 88%)', ring:true,
    facts:['Cincin esnya selebar ratusan ribu kilometer.'],
    tip:'Zoom 100x. Cincin Saturnus memotong planetnya.' },
  { id:'iss', name:'Stasiun Luar Angkasa ISS', mode:'night', emoji:'🛰', dist:'408 km di atas Bumi', best:'Malam hari, melintas cepat', view:0.42,
    css:'linear-gradient(135deg,#f3eee2,#9aa8c4 55%,#5f708c)', panel:true,
    facts:['Mengelilingi Bumi setiap 90 menit.'],
    tip:'ISS melintas beberapa menit. Zoom 30x lalu ikuti jalurnya.' },
  { id:'nebula', name:'Nebula Astravia', mode:'night', emoji:'🌌', dist:'1.344 tahun cahaya', best:'Malam hari', view:0.95,
    css:'radial-gradient(circle at 34% 30%, #f7f1e4, #e5a9d0 26%, #9d86dd 52%, #2b3a6b 82%)', ring:true,
    facts:['Awan gas tempat bintang baru lahir.'],
    tip:'Mode Malam dan zoom 100x untuk awan ungu dan pink.' },
  { id:'andromeda', name:'Galaksi Andromeda', mode:'night', emoji:'✨', dist:'2,5 juta tahun cahaya', best:'Malam hari', view:0.9,
    css:'radial-gradient(ellipse at center, #fff6e0 0%, #d9c4a3 22%, #7d86b8 55%, #232a52 88%)', ring:true,
    facts:['Galaksi tetangga dengan satu triliun bintang.'],
    tip:'Mode Malam + zoom 100x. Tampak seperti awan oval bercahaya.' },
  { id:'milkyway', name:'Jalur Bima Sakti', mode:'night', emoji:'🌠', dist:'Di galaksi kita', best:'Malam hari', view:1.0,
    css:'linear-gradient(115deg,#0d1428,#8f7bd6 34%,#f3e5cc 50%,#d9a7c7 66%,#0d1428)', band:true,
    facts:['Pita bintang dan debu galaksi kita.'],
    tip:'Zoom 10x dulu. Terlalu lebar untuk zoom penuh.' }
];

const METEOR_CARDS = [
  { name: 'Kondrit', fact: 'Meteor batu yang paling sering ditemukan di Bumi. Umurnya lebih tua dari Bumi.' },
  { name: 'Besi-Nikel', fact: 'Meteor logam ini berasal dari inti planet kecil yang hancur.' },
  { name: 'Karbonaseus', fact: 'Mengandung senyawa karbon dan air, petunjuk asal kehidupan.' },
  { name: 'Akhondrit', fact: 'Berasal dari kerak planet atau asteroid yang pernah mencair.' }
];

export const STORIES = {
  story_hist: {
    title: 'Sejarah Peradaban Dunia', icon: '📜', book: 'your book of civilizations',
    start: 'start',
    nodes: {
      start: {
        title: 'Gerbang Peradaban', text: 'Kamu berdiri di persimpangan zaman. Di kejauhan, sungai membelah tanah subur dan kota-kota kuno mulai berdiri. Seorang penulis duduk di dekat obelisk, mencatat cerita manusia.',
        choices: [
          { label: 'Dekati penulis', next: 'scribe' },
          { label: 'Periksa piramida', next: 'pyramid' }
        ]
      },
      scribe: {
        title: 'Tukang Tulis', text: 'Sang penulis menunjukkan lempengan tanah liat. "Tulisan lahir dari kebutuhan menghitung dan mencatat. Dari sini kita belajar tentang masa lalu." Ia menyerahkan sebuah segel kuno.',
        choices: [{ label: 'Lanjutkan perjalanan', next: 'end' }]
      },
      pyramid: {
        title: 'Piramida & Geometri', text: 'Piramida dibangun dengan perhitungan matematika yang cermat. Ratusan pekerja bekerja dengan alat sederhana, memakai prinsip bidang miring dan tuas.',
        choices: [{ label: 'Lanjutkan perjalanan', next: 'end' }]
      },
      end: {
        title: 'Penemuan Yang Mengubah Dunia', text: 'Dari roda, tulisan, hingga mesin cetak, setiap penemuan bertumpu pada penemuan sebelumnya. Peradaban tumbuh karena rasa ingin tahu dan kerja sama.',
        ending: true,
        choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }]
      }
    }
  },
  story_atom: {
    title: 'Fabel Sains: Petualangan Atom', icon: '⚛', book: 'the atom adventure',
    start: 'start',
    nodes: {
      start: {
        title: 'Turun ke Skala Atom', text: 'Kamu mengecil hingga bisa melihat inti atom. Proton dan neutron bergetar di tengah, sementara elektron menari di orbitnya.',
        choices: [
          { label: 'Sentuh inti atom', next: 'nucleus' },
          { label: 'Ikuti elektron', next: 'electron' }
        ]
      },
      nucleus: {
        title: 'Inti Atom', text: 'Inti atom menyimpan hampir seluruh massa. Proton bermuatan positif, neutron netral, dan gaya kuat nuklir mengikat mereka bersama.',
        choices: [{ label: 'Lanjutkan petualangan', next: 'end' }]
      },
      electron: {
        title: 'Awan Elektron', text: 'Elektron bergerak dalam awan probabilitas, bukan jalur yang pasti. Perpindahan elektron menghasilkan cahaya dan arus listrik.',
        choices: [{ label: 'Lanjutkan petualangan', next: 'end' }]
      },
      end: {
        title: 'Energi Yang Menyala', text: 'Atom menjelaskan materi, cahaya, dan energi. Ilmu pengetahuan tumbuh saat kita mengamati, bertanya, lalu menguji.',
        ending: true,
        choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }]
      }
    }
  },
  story_nusa: {
    title: 'Misteri Nusantara', icon: '⛰', book: 'the Nusantara mystery',
    start: 'start',
    nodes: {
      start: {
        title: 'Pulau di Antara Cincin Api', text: 'Pulau-pulau Nusantara terbentuk dari pertemuan lempeng bumi. Gunung, laut, dan hutan menjadi rumah bagi ribuan cerita.',
        choices: [
          { label: 'Dengar cerita rakyat', next: 'elder' },
          { label: 'Amati gunung berapi', next: 'volcano' }
        ]
      },
      elder: {
        title: 'Penjaga Cerita', text: '"Cerita rakyat mengajarkan keberanian dan kebijaksanaan," kata sesepuh. Kisah-kisah ini diwariskan lewat tutur, wayang, dan kesenian daerah.',
        choices: [{ label: 'Naik perahu', next: 'boat' }]
      },
      volcano: {
        title: 'Tanah Vulkanik', text: 'Lava mendingin menjadi tanah subur. Petani memanfaatkannya untuk sawah bertingkat, berdamai dengan alam yang bergerak.',
        choices: [{ label: 'Naik perahu', next: 'boat' }]
      },
      boat: {
        title: 'Perahu & Perdagangan', text: 'Sejak dahulu, laut menghubungkan pulau-pulau. Rempah dan budaya bertemu di pelabuhan, membentuk keanekaragaman Nusantara.',
        choices: [{ label: 'Selesaikan cerita', next: 'end' }]
      },
      end: {
        title: 'Satu Nusantara, Banyak Warna', text: 'Budaya Nusantara kaya karena beragam. Kita menjaganya dengan mengenal, menghargai, dan merawat warisan bersama.',
        ending: true,
        choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }]
      }
    }
  },
  tb_akidah: {
    title: 'Akidah Akhlak', icon: '📿', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar Akidah Akhlak', text: 'Akidah adalah keyakinan dalam hati terhadap Allah, rasul, dan rukun iman. Akhlak adalah perilaku lahir yang mencerminkan keyakinan tersebut. Buku ini mengajak siswa mengenal Allah, mencintai Rasulullah, dan berperilaku jujur, amanah, dan santun.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Rukun Iman', text: 'Rukun iman ada enam: iman kepada Allah, malaikat, kitab, rasul, hari akhir, dan qadar. Memahami rukun iman membantu siswa membangun pondasi spiritual yang kuat.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Akhlak Terpuji', text: 'Akhlak terpuji meliputi jujur, amanah, sabar, rendah hati, dan tolong-menolong. Siswa diajak mempraktikkan nilai-nilai ini di sekolah, keluarga, dan masyarakat.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Akhlak Tercela', text: 'Akhlak tercela seperti bohong, iri, dan sombong harus dihindari. Siswa belajar mengenali dan mengendalikan emosi negatif.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Akidah Akhlak bukan hanya pengetahuan, tetapi amalan. Teruslah berusaha menjadi pribadi yang beriman dan berakhlak mulia.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_fikih: {
    title: 'Fikih', icon: '⚖️', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar Fikih', text: 'Fikih adalah pengetahuan tentang hukum-hukum syariat yang berkaitan dengan amal perbuatan manusia. Buku ini membahas ibadah, muamalah, dan adab sehari-hari sesuai tuntunan Islam.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Thaharah (Bersuci)', text: 'Thaharah adalah bersuci dari hadas dan najis. Wudu, mandi wajib, dan tayammum dibahas beserta syarat, rukun, dan sunnahnya.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Shalat', text: 'Shalat adalah tiang agama. Buku ini menjelaskan rukun, syarat, dan sunnah shalat, serta shalat berjamaah dan shalat sunnah.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Puasa dan Zakat', text: 'Puasa Ramadan wajib bagi yang mampu. Zakat membersihkan harta dan membantu sesama. Keduanya mengajarkan disiplin dan kepedulian sosial.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Fikih membantu siswa beribadah dengan benar dan beretika dalam kehidupan sehari-hari.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_bahasa_arab: {
    title: 'Bahasa Arab', icon: '🅰️', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar Bahasa Arab', text: 'Bahasa Arab adalah bahasa Al-Qur\u2019an. Buku ini mengenalkan huruf hijaiyah, harakat, dan kosakata dasar untuk membaca dan berkomunikasi sederhana.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Huruf Hijaiyah', text: 'Ada 28 huruf hijaiyah. Setiap huruf memiliki bentuk awal, tengah, dan akhir. Latihan menulis dan membaca dilakukan bertahap.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Kosakata Dasar', text: 'Kosakata tematik meliputi keluarga, sekolah, dan lingkungan. Siswa belajar menyusun kalimat sederhana.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Muhadatsah', text: 'Muhadatsah adalah percakapan. Siswa berlatih menyapa, memperkenalkan diri, dan menanyakan kabar dalam bahasa Arab.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Belajar bahasa Arab membuka akses ke sumber ilmu Islam dan budaya Arab.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_cambridge_english: {
    title: 'Cambridge English', icon: '🇬🇧', book: 'Cambridge Curriculum', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Introduction', text: 'Cambridge English develops reading, writing, listening, and speaking skills. Students learn vocabulary, grammar, and communication for academic and everyday contexts.', choices: [{ label: 'Next', next: 'c2' }] },
      c2: { title: 'Reading', text: 'Reading strategies include skimming, scanning, and inference. Students read stories, articles, and informational texts to build comprehension.', choices: [{ label: 'Next', next: 'c3' }] },
      c3: { title: 'Writing', text: 'Writing tasks cover sentences, paragraphs, and essays. Students practise planning, drafting, and editing with clear structure.', choices: [{ label: 'Next', next: 'c4' }] },
      c4: { title: 'Speaking & Listening', text: 'Students participate in discussions, presentations, and role-plays to improve fluency and pronunciation.', choices: [{ label: 'Next', next: 'end' }] },
      end: { title: 'Conclusion', text: 'Cambridge English prepares students for international communication and further study.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_cambridge_math: {
    title: 'Cambridge Math', icon: '➕', book: 'Cambridge Curriculum', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Introduction', text: 'Cambridge Mathematics builds number sense, algebra, geometry, and statistics. Students develop problem-solving and reasoning skills.', choices: [{ label: 'Next', next: 'c2' }] },
      c2: { title: 'Numbers & Operations', text: 'Topics include fractions, decimals, percentages, and ratios. Students learn to calculate accurately and estimate.', choices: [{ label: 'Next', next: 'c3' }] },
      c3: { title: 'Algebra & Geometry', text: 'Algebra introduces variables and equations. Geometry covers shapes, angles, area, and volume.', choices: [{ label: 'Next', next: 'c4' }] },
      c4: { title: 'Statistics & Probability', text: 'Students collect, present, and interpret data, and explore basic probability.', choices: [{ label: 'Next', next: 'end' }] },
      end: { title: 'Conclusion', text: 'Cambridge Math equips students with logical thinking for real-world and academic challenges.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_cambridge_science: {
    title: 'Cambridge Science', icon: '🔬', book: 'Cambridge Curriculum', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Introduction', text: 'Cambridge Science explores biology, chemistry, and physics. Students learn through inquiry, experiments, and observation.', choices: [{ label: 'Next', next: 'c2' }] },
      c2: { title: 'Biology', text: 'Biology covers living organisms, cells, ecosystems, and human body systems.', choices: [{ label: 'Next', next: 'c3' }] },
      c3: { title: 'Chemistry', text: 'Chemistry introduces matter, atoms, elements, and simple reactions.', choices: [{ label: 'Next', next: 'c4' }] },
      c4: { title: 'Physics', text: 'Physics covers forces, energy, light, and sound with practical examples.', choices: [{ label: 'Next', next: 'end' }] },
      end: { title: 'Conclusion', text: 'Cambridge Science nurtures curiosity and scientific thinking.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_bahasa_indonesia: {
    title: 'Bahasa Indonesia', icon: '🇮🇩', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar', text: 'Bahasa Indonesia adalah bahasa persatuan. Buku ini mengembangkan kemampuan menyimak, membaca, menulis, dan berbicara.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Membaca', text: 'Siswa membaca teks fiksi dan nonfiksi, memahami isi, dan menyimpulkan gagasan utama.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Menulis', text: 'Menulis meliputi paragraf, surat, dan karangan. Siswa belajar menyusun kalimat efektif dan ejaan yang benar.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Berbicara & Menyimak', text: 'Kegiatan presentasi, diskusi, dan mendengarkan teks lisan meningkatkan komunikasi.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Bahasa Indonesia memperkuat identitas dan kemampuan literasi siswa.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_digital: {
    title: 'Digital', icon: '💻', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar Literasi Digital', text: 'Literasi digital mencakup penggunaan perangkat, internet, dan media secara aman, etis, dan produktif.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Keamanan Digital', text: 'Siswa belajar melindungi data pribadi, mengenali hoaks, dan menggunakan kata sandi yang kuat.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Etika Digital', text: 'Etika digital menekankan sopan santun di ruang digital dan menghargai hak cipta.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Produktivitas', text: 'Pemanfaatan aplikasi untuk belajar, berkolaborasi, dan membuat karya digital.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Literasi digital penting untuk belajar dan bekerja di era modern.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_ips: {
    title: 'Ilmu Pengetahuan Sosial', icon: '🌍', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar IPS', text: 'IPS mengkaji masyarakat, ruang, waktu, dan ekonomi. Siswa memahami interaksi manusia dengan lingkungan.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Geografi', text: 'Geografi membahas bentuk muka bumi, iklim, dan pemanfaatan sumber daya.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Sejarah & Ekonomi', text: 'Sejarah menelusuri peristiwa masa lalu. Ekonomi mengenalkan kebutuhan, produksi, dan distribusi.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Sosiologi', text: 'Sosiologi mempelajari struktur sosial, budaya, dan perubahan masyarakat.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'IPS membentuk warga yang kritis, peduli, dan bertanggung jawab.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_pancasila: {
    title: 'Pendidikan Pancasila', icon: '🇮🇩', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar', text: 'Pendidikan Pancasila memperkuat nilai-nilai Pancasila sebagai dasar negara dan pandangan hidup bangsa.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Sila-sila Pancasila', text: 'Lima sila: Ketuhanan, Kemanusiaan, Persatuan, Kerakyatan, dan Keadilan. Setiap sila diwujudkan dalam perilaku sehari-hari.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Bhinneka Tunggal Ika', text: 'Keberagaman adalah kekayaan. Siswa belajar toleransi dan persatuan dalam perbedaan.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Demokrasi & HAM', text: 'Demokrasi Pancasila menekankan musyawarah dan menghargai hak asasi manusia.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Pendidikan Pancasila membentuk karakter warga negara yang berakhlak dan cinta tanah air.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_pjok: {
    title: 'Pendidikan Jasmani, Olahraga dan Kesehatan', icon: '🏃', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar PJOK', text: 'PJOK mengembangkan kebugaran jasmani, keterampilan gerak, dan perilaku hidup sehat.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Kebugaran Jasmani', text: 'Latihan kekuatan, daya tahan, kelenturan, dan keseimbangan dilakukan secara teratur.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Olahraga & Permainan', text: 'Permainan bola, atletik, dan senam mengajarkan kerja sama dan sportivitas.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Kesehatan', text: 'Gizi seimbang, kebersihan, dan pencegahan penyakit penting untuk tumbuh kembang.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'PJOK membentuk gaya hidup aktif dan sehat sepanjang hayat.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  },
  tb_seni: {
    title: 'Seni', icon: '🎨', book: 'Kurikulum Merdeka', textbook: true, world: false,
    start: 'c1',
    nodes: {
      c1: { title: 'Pengantar Seni', text: 'Seni mengembangkan kreativitas, ekspresi, dan apresiasi budaya. Buku ini mencakup seni rupa, musik, tari, dan teater.', choices: [{ label: 'Lanjut', next: 'c2' }] },
      c2: { title: 'Seni Rupa', text: 'Seni rupa meliputi menggambar, melukis, dan membuat karya tiga dimensi dengan berbagai media.', choices: [{ label: 'Lanjut', next: 'c3' }] },
      c3: { title: 'Musik & Tari', text: 'Musik mengenalkan ritme, melodi, dan harmoni. Tari mengembangkan gerak dan ekspresi tubuh.', choices: [{ label: 'Lanjut', next: 'c4' }] },
      c4: { title: 'Teater', text: 'Teater melatih ekspresi, dialog, dan kerja sama dalam pertunjukan.', choices: [{ label: 'Lanjut', next: 'end' }] },
      end: { title: 'Penutup', text: 'Seni memperkaya pengalaman hidup dan identitas budaya.', ending: true, choices: [{ label: 'Kembali ke Perpustakaan', action: 'library' }] }
    }
  }
,
  /* ---------- buku bacaan baru (lantai 2 & 3): world:false = tanpa dunia cerita ---------- */
  book_stars: {
    title: 'Penjelajah Bintang Kecil', icon: '🚀', book: 'a little starborn tale', world: false, floor: 2,
    start: 'start',
    nodes: {
      start: {
        title: 'Mimpi di Atap', text: 'Di sebuah kota kecil, seorang anak bernama Lio suka berbaring di atap rumah dan menghitung bintang. Ia bertanya-tanya, sejauh apa langit itu sebenarnya.',
        choices: [{ label: 'Lanjutkan cerita', next: 'launch' }]
      },
      launch: {
        title: 'Meluncur ke Angkasa', text: 'Lio membangun roket dari kertas, kardus, dan imajinasi. Saat hitungan mundur selesai, ia melayang melewati awan dan melihat Bumi yang bulat biru dari atas.',
        choices: [{ label: 'Lanjutkan cerita', next: 'planets' }]
      },
      planets: {
        title: 'Taman Planet', text: 'Roketnya mendarat di antara planet-planet yang berputar lembut. Mars berwarna merah, Saturnus memakai cincin es, dan Jupiter bertabur badai raksasa.',
        choices: [{ label: 'Lanjutkan cerita', next: 'lesson' }]
      },
      lesson: {
        title: 'Bintang yang Menunggu', text: 'Lio sadar setiap bintang bersinar berani karena gelap di sekitarnya. Ia pulang membawa satu pelajaran: rasa ingin tahu adalah bahan bakar terbaik.',
        choices: [{ label: 'Lanjutkan cerita', next: 'end' }]
      },
      end: {
        title: 'Pulang Membawa Cahaya', text: 'Sejak malam itu, Lio sering bercerita kepada teman-temannya. Mereka belajar bahwa langit bukan batas, melainkan pintu untuk bertanya.',
        ending: true, choices: []
      }
    }
  },
  book_herbs: {
    title: 'Ensiklopedia Mini: Tumbuhan Nusantara', icon: '🌿', book: 'a pocket guide to Indonesian plants', world: false, floor: 2,
    start: 'start',
    nodes: {
      start: {
        title: 'Tumbuhan Obat dari Pekarangan', text: 'Di halaman rumah banyak tumbuhan kecil yang punya khasiat. Jahe menghangatkan tubuh, kunyit mewarnai masakan, dan daun sirih dipakai sejak lama.',
        choices: [{ label: 'Lanjutkan membaca', next: 'rempah' }]
      },
      rempah: {
        title: 'Rempah yang Mendunia', text: 'Cengkih, pala, dan kayu manis tumbuh subur di kepulauan Nusantara. Aromanya membuat kapal-kapal dari negeri jauh datang berdagang.',
        choices: [{ label: 'Lanjutkan membaca', next: 'pohon' }]
      },
      pohon: {
        title: 'Pohon Peneduh', text: 'Beringin dan trembesi berdaun lebat mampu meneduhkan jalan. Akarnya yang kuat menjaga tanah agar tidak mudah longsor saat hujan deras.',
        choices: [{ label: 'Lanjutkan membaca', next: 'rawat' }]
      },
      rawat: {
        title: 'Menanam dan Merawat', text: 'Tanaman butuh cahaya, air, dan tanah yang subur. Menyiram secukupnya dan memberi kompos membuat tanaman tumbuh sehat.',
        choices: [{ label: 'Lanjutkan membaca', next: 'end' }]
      },
      end: {
        title: 'Hijau yang Menjaga Kehidupan', text: 'Tumbuhan menghasilkan oksigen dan menjadi sumber makanan serta obat. Merawat satu pot tanaman di rumah adalah langkah kecil yang berarti.',
        ending: true, choices: []
      }
    }
  },
  book_kertas: {
    title: 'Seni Melipat Kertas', icon: '🦢', book: 'the paper folding handbook', world: false, floor: 3,
    start: 'start',
    nodes: {
      start: {
        title: 'Satu Lembar, Banyak Bentuk', text: 'Selembar kertas persegi bisa berubah menjadi burung, perahu, atau bintang. Seni melipat kertas melatih kesabaran dan ketelitian.',
        choices: [{ label: 'Lanjutkan membaca', next: 'dasar' }]
      },
      dasar: {
        title: 'Lipatan Dasar', text: 'Semua bentuk berawal dari lipatan dasar: lipat dua, lipat sudut ke tengah, lalu balik. Tekan setiap lipatan dengan rapi agar hasilnya bagus.',
        choices: [{ label: 'Lanjutkan membaca', next: 'bangau' }]
      },
      bangau: {
        title: 'Bangau Kertas', text: 'Bangau adalah bentuk klasik yang melambangkan panjang umur. Lipat bertahap, lalu tarik sayap dan lehernya dengan hati-hati.',
        choices: [{ label: 'Lanjutkan membaca', next: 'karya' }]
      },
      karya: {
        title: 'Berbagi Karya', text: 'Karya kertas bisa menjadi hadiah, hiasan meja, atau mainan. Cobalah mengajari teman satu lipatan baru.',
        choices: [{ label: 'Lanjutkan membaca', next: 'end' }]
      },
      end: {
        title: 'Kreasi dari Kesabaran', text: 'Tidak ada lipatan yang sia-sia. Setiap kesalahan mengajarkan cara baru, dan setiap karya buatan sendiri punya cerita.',
        ending: true, choices: []
      }
    }
  },
  book_senja: {
    title: 'Kumpulan Puisi: Senja & Bintang', icon: '🌙', book: 'poems for dusk and stars', world: false, floor: 3,
    start: 'start',
    nodes: {
      start: {
        title: 'Puisi 1 — Senja di Jendela', text: 'Langit jingga perlahan padam, jendela perpustakaan menyala temaram. Halaman buku seperti sayap yang tenang, membawaku pulang tanpa perlu berjalan.',
        choices: [{ label: 'Baca puisi berikutnya', next: 'rak' }]
      },
      rak: {
        title: 'Puisi 2 — Rak Tinggi', text: 'Di rak paling tinggi ada bintang menunggu, debu halus seperti sisa mimpi yang lalu. Satu per satu anak tangga kudaki, mencari cerita yang belum kukenal lagi.',
        choices: [{ label: 'Baca puisi berikutnya', next: 'meja' }]
      },
      meja: {
        title: 'Puisi 3 — Teman di Meja Baca', text: 'Lampu kuning di meja baca, secangkir hangat dan satu buku saja. Waktu berjalan lebih lambat rasanya, saat kata-kata menjadi teman setia.',
        choices: [{ label: 'Baca puisi berikutnya', next: 'malam' }]
      },
      malam: {
        title: 'Puisi 4 — Malam Berbintang', text: 'Bintang kecil berkedip tanpa suara, menjaga bumi sepanjang malam buta. Bila kau lelah mencari arah pulang, ingat langit selalu punya jalan terang.',
        choices: [{ label: 'Baca puisi terakhir', next: 'end' }]
      },
      end: {
        title: 'Puisi 5 — Sampai Jumpa', text: 'Tutup buku pelan-pelan, simpan senja dalam ingatan. Besok bila kau datang lagi, rak ini siap membuka diri.',
        ending: true, choices: []
      }
    }
  },
  book_musik: {
    title: 'Mengenal Alat Musik', icon: '🎵', book: 'a first book of musical instruments', world: false, floor: 2,
    start: 'start',
    nodes: {
      start: {
        title: 'Bunyi dari Getaran', text: 'Semua alat musik berbunyi karena bergetar. Dawai yang dipetik, kulit yang ditabuh, dan udara yang ditiup bergetar membentuk nada.',
        choices: [{ label: 'Lanjutkan membaca', next: 'petik' }]
      },
      petik: {
        title: 'Alat Petik dan Gesek', text: 'Gitar dan kecapi dipetik menggunakan senar. Biola dan rebab digesek; suaranya lembut bila digesek pelan dan tegas bila digesek cepat.',
        choices: [{ label: 'Lanjutkan membaca', next: 'pukul' }]
      },
      pukul: {
        title: 'Alat Pukul', text: 'Gendang dan gamelan dimainkan dengan cara dipukul. Angklung dari bambu berbunyi merdu saat digoyangkan bersama-sama.',
        choices: [{ label: 'Lanjutkan membaca', next: 'tiup' }]
      },
      tiup: {
        title: 'Alat Tiup', text: 'Suling mengeluarkan nada saat udara ditiup melewati lubang. Pemain mengatur nada dengan menutup dan membuka lubang memakai jari.',
        choices: [{ label: 'Lanjutkan membaca', next: 'end' }]
      },
      end: {
        title: 'Bermain Bersama', text: 'Musik paling indah lahir saat alat-alat dimainkan bersama. Setiap pemain punya peran, dan suara mereka saling melengkapi.',
        ending: true, choices: []
      }
    }
  }
};

export const QUIZ = {
  informatika: {
    name: 'Informatika', icon: '💻', desc: 'Algoritma, data, dan cara komputer berpikir.',
    questions: [
      { q: 'Apa yang dimaksud dengan algoritma?', o: ['Urutan langkah untuk menyelesaikan masalah', 'Bahasa pemrograman', 'Perangkat keras komputer', 'Berkas gambar'], a: 0, f: 'Algoritma adalah urutan langkah logis dan terbatas.' },
      { q: 'Satuan terkecil data digital adalah…', o: ['Byte', 'Bit', 'Pixel', 'Hertz'], a: 1, f: 'Bit adalah 0 atau 1, satu byte berisi 8 bit.' },
      { q: 'Apa fungsi cache pada komputer?', o: ['Menyimpan data sementara agar cepat diakses', 'Mencetak dokumen', 'Menghubungkan internet', 'Mendinginkan prosesor'], a: 0, f: 'Cache mempercepat akses data yang sering dipakai.' }
    ]
  },
  sains: {
    name: 'Sains', icon: '🔬', desc: 'Fisika, biologi, dan kimia dasar.',
    questions: [
      { q: 'Gravitasi Bumi menarik benda menuju…', o: ['Pusat Bumi', 'Kutub Utara', 'Matahari', 'Bulan'], a: 0, f: 'Gravitasi menarik massa menuju pusat massa Bumi.' },
      { q: 'Proses tumbuhan membuat makanan disebut…', o: ['Respirasi', 'Fotosintesis', 'Fermentasi', 'Difusi'], a: 1, f: 'Fotosintesis memakai cahaya, air, dan karbon dioksida.' },
      { q: 'Air mendidih pada suhu sekitar…', o: ['50 °C', '75 °C', '100 °C', '150 °C'], a: 2, f: 'Pada tekanan 1 atmosfer, air mendidih di 100 °C.' }
    ]
  },
  teknologi: {
    name: 'Teknologi', icon: '🚀', desc: 'Energi, mesin, dan inovasi.',
    questions: [
      { q: 'Panel surya mengubah apa menjadi listrik?', o: ['Cahaya matahari', 'Suara', 'Air', 'Angin'], a: 0, f: 'Sel fotovoltaik mengubah cahaya menjadi listrik.' },
      { q: 'Apa kepanjangan dari AI?', o: ['Automatic Input', 'Artificial Intelligence', 'Advanced Internet', 'Astral Interface'], a: 1, f: 'AI adalah kecerdasan buatan.' },
      { q: 'Satelit buatan biasanya mengorbit pada ketinggian…', o: ['Lebih rendah dari gunung', 'Ratusan hingga ribuan km', 'Di dalam laut', 'Di inti Bumi'], a: 1, f: 'Satelit mengorbit jauh di atas atmosfer Bumi.' }
    ]
  },
  umum: {
    name: 'Pengetahuan Umum', icon: '🌍', desc: 'Dunia, budaya, dan alam.',
    questions: [
      { q: 'Benua terluas di Bumi adalah…', o: ['Afrika', 'Asia', 'Eropa', 'Amerika Selatan'], a: 1, f: 'Asia adalah benua terluas dan terpadat.' },
      { q: 'Alat musik angklung berasal dari…', o: ['Jawa Barat', 'Bali', 'Sumatra Utara', 'Papua'], a: 0, f: 'Angklung adalah alat musik bambu dari Jawa Barat.' },
      { q: 'Lapisan atmosfer tempat cuaca terjadi adalah…', o: ['Stratosfer', 'Troposfer', 'Mesosfer', 'Termosfer'], a: 1, f: 'Hampir semua cuaca terjadi di troposfer.' }
    ]
  },
  kreatif: {
    name: 'Kreativitas & Pemecahan Masalah', icon: '💡', desc: 'Berpikir kreatif dan kerja sama.',
    questions: [
      { q: 'Langkah pertama memecahkan masalah adalah…', o: ['Menebak jawaban', 'Memahami masalahnya', 'Menghindari masalah', 'Menyalahkan orang lain'], a: 1, f: 'Pahami dulu masalah sebelum mencari solusi.' },
      { q: 'Ide kreatif paling baik lahir dari…', o: ['Menutup diri', 'Banyak mencoba dan berbagi ide', 'Menyalin tanpa berpikir', 'Menunggu tanpa bertindak'], a: 1, f: 'Eksplorasi dan kolaborasi melahirkan ide baru.' },
      { q: 'Menguji solusi setelah dicoba disebut…', o: ['Evaluasi', 'Dekorasi', 'Isolasi', 'Abstraksi'], a: 0, f: 'Evaluasi membantu memperbaiki solusi.' }
    ]
  },
  aurora: {
    name: 'Cahaya Kutub & Udara', icon: '🌈', desc: 'Aurora, udara, angin, dan cuaca di Kota Aurora.',
    questions: [
      { q: 'Cahaya aurora muncul terutama di dekat…', o: ['Khatulistiwa', 'Kutub utara dan selatan Bumi', 'Pantai tropis', 'Gurun kering'], a: 1, f: 'Aurora paling sering terlihat dekat kutub, tempat medan magnet Bumi menarik partikel masuk.' },
      { q: 'Apa yang membuat cahaya aurora menyala?', o: ['Api kecil di langit', 'Partikel dari Matahari menabrak udara', 'Lampu kota yang sangat terang', 'Pelangi di malam hari'], a: 1, f: 'Partikel cepat dari Matahari menabrak udara. Tabrakan itu membuat udara menyala hijau, biru, dan ungu.' },
      { q: 'Di Astravia kita belajar bintang. Di Aurora kita belajar…', o: ['Udara di atas bumi dan cuacanya', 'Planet jauh saja', 'Laut dalam saja', 'Gunung berapi saja'], a: 0, f: 'Astravia berpusat pada astronomi. Aurora berpusat pada atmosfer: udara, angin, dan cuaca.' },
      { q: 'Apa tugas Balon Cuaca di Kota Aurora?', o: ['Membawa penumpang', 'Membaca suhu dan angin di langit', 'Menyalakan lampu jalan', 'Mengangkut salju'], a: 1, f: 'Balon cuaca naik ke langit untuk membaca suhu, kelembapan, dan angin.' },
      { q: 'Warna aurora yang paling umum adalah…', o: ['Hijau', 'Merah tua', 'Jingga', 'Cokelat'], a: 0, f: 'Hijau adalah warna aurora yang paling sering terlihat.' }
    ]
  }
};

const INGREDIENTS = [
  { id: 'espresso', name: 'Espresso', icon: '☕' },
  { id: 'milk', name: 'Susu', icon: '🥛' },
  { id: 'foam', name: 'Foam', icon: '☁' },
  { id: 'matcha', name: 'Matcha', icon: '🍵' },
  { id: 'choco', name: 'Cokelat', icon: '🍫' },
  { id: 'honey', name: 'Madu', icon: '🍯' },
  { id: 'vanilla', name: 'Vanila', icon: '🌼' },
  { id: 'berry', name: 'Beri', icon: '🍓' }
];
const RECIPES = [
  { name: 'Nebula Latte', icon: '☕', steps: ['espresso', 'milk', 'foam'] },
  { name: 'Star Mocha', icon: '🍫', steps: ['espresso', 'choco', 'milk'] },
  { name: 'Matcha Cloud', icon: '🍵', steps: ['matcha', 'milk', 'foam'] },
  { name: 'Honey Berry Tea', icon: '🍯', steps: ['berry', 'honey', 'vanilla'] }
];

const FASHION_ITEMS = [
  { icon: '👕', name: 'Kaos Nebula', color: 'Lavender', cat: 'Atasan' },
  { icon: '👗', name: 'Gaun Champagne', color: 'Champagne Gold', cat: 'Bawahan' },
  { icon: '🧥', name: 'Jaket Midnight', color: 'Midnight Blue', cat: 'Atasan' },
  { icon: '👖', name: 'Celana Pearl', color: 'Pearl White', cat: 'Bawahan' },
  { icon: '🧣', name: 'Syal Nebula', color: 'Nebula Pink', cat: 'Aksesori' },
  { icon: '🥾', name: 'Boot Cosmic', color: 'Cosmic Purple', cat: 'Sepatu' },
  { icon: '👒', name: 'Topi Silver', color: 'Silver Blue', cat: 'Aksesori' },
  { icon: '👟', name: 'Sneaker Lavender', color: 'Lavender', cat: 'Sepatu' }
];

/* ---------------- helpers ---------------- */
const el = (tag, cls = '', html = '') => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html) n.innerHTML = html;
  return n;
};
const btn = (label, cls = 'btn-soft', onClick = () => {}) => {
  const b = el('button', cls, label);
  b.addEventListener('click', onClick);
  return b;
};
function makeStar(geometryColor = 0xfff0c0) {
  const star = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({
    color: geometryColor, emissive: geometryColor, emissiveIntensity: 1.8, roughness: 0.3
  }));
  star.add(core);
  const spriteMat = new THREE.SpriteMaterial({
    map: (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,246,214,1)'); g.addColorStop(0.35, 'rgba(232,196,106,.65)'); g.addColorStop(1, 'rgba(232,196,106,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })(),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const halo = new THREE.Sprite(spriteMat);
  halo.scale.set(1.8, 1.8, 1); star.add(halo);
  star.userData.core = core;
  return star;
}
const dateStr = (ts) => new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

/* ============================================================ */
export function createActivities(ctx) {
  const libraryGroup = ctx.world.locations.library;
  const wishStars = [];
  const flights = [];

  /* ---------- wish stars ---------- */
  function starPosition(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 100000;
    const x = -10 + (h % 20);
    const y = 3.4 + ((h >> 3) % 5);
    return new THREE.Vector3(x, y, -11.2);
  }
  function addWishStar(wish, animate = false) {
    const g = makeStar(wish.done ? 0xffd76a : 0xfff0c0);
    const pos = starPosition(wish.id);
    g.position.copy(pos);
    g.userData.wishId = wish.id;
    g.userData.baseY = pos.y;
    g.userData.phase = Math.random() * 6;
    if (animate) g.scale.setScalar(0.01);
    libraryGroup.add(g);
    wishStars.push(g);
    if (wish.done) markStarGold(g);
    return g;
  }
  function markStarGold(star) {
    const core = star.userData.core;
    if (core) {
      core.material.color.set(0xffcf5a);
      core.material.emissive.set(0xffcf5a);
      core.material.emissiveIntensity = 2.4;
    }
    if (!star.userData.particles) {
      const count = 22;
      const geo = new THREE.BufferGeometry();
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        arr[i * 3] = Math.cos(a) * 0.55;
        arr[i * 3 + 1] = Math.sin(a) * 0.55;
        arr[i * 3 + 2] = Math.sin(a * 2) * 0.2;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffe6a0, size: 0.09, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      star.add(pts);
      star.userData.particles = pts;
    }
  }
  function rebuildWishStars() {
    wishStars.forEach((s) => { s.parent && s.parent.remove(s); });
    wishStars.length = 0;
    (getState().wishes || []).forEach((w) => addWishStar(w));
  }
  function clearStar(id) {
    const idx = wishStars.findIndex((s) => s.userData.wishId === id);
    if (idx >= 0) { libraryGroup.remove(wishStars[idx]); wishStars.splice(idx, 1); }
  }
  rebuildWishStars();

  /* ---------- wish panel ---------- */
  function openStarWish() {
    const box = el('div', 'space-y-4');
    const draw = () => {
      box.innerHTML = '';
      const state = getState();
      const done = (state.wishes || []).filter((w) => w.done).length;
      const head = el('div', 'flex flex-wrap items-center gap-3 justify-between');
      head.appendChild(el('p', 'text-sm text-[#cbb98a]', `Harapanmu bersinar di jendela galaksi. ${done}/${(state.wishes || []).length} tercapai.`));
      box.appendChild(head);

      const write = el('div', 'glass rounded-xl p-3 space-y-2');
      write.appendChild(el('p', 'text-xs tracking-[0.2em] uppercase text-[#cbb98a]', 'Tulis harapan, impian, atau target belajar'));
      const ta = el('textarea', 'w-full rounded-lg bg-black/30 border border-[#e8c46a]/25 p-3 text-sm outline-none focus:ring-1 ring-[#e8c46a] resize-none');
      ta.rows = 3; ta.maxLength = 180; ta.placeholder = 'Contoh: Aku ingin membaca 10 buku tahun ini…';
      write.appendChild(ta);
      const send = btn('✦ Terbangkan', 'btn-gold', () => {
        const text = ta.value.trim();
        if (text.length < 3) { ui.toast('Tulis harapanmu dulu (min. 3 huruf).'); return; }
        flyWish(text);
        ui.closeModal();
      });
      write.appendChild(send);
      box.appendChild(write);

      const list = el('div', 'space-y-2');
      if (!(state.wishes || []).length) list.appendChild(el('p', 'text-xs text-[#9aa0b8]', 'Belum ada harapan. Bintang pertama menunggumu.'));
      (state.wishes || []).slice().reverse().forEach((w) => {
        const row = el('div', 'card-item flex items-center gap-3');
        row.appendChild(el('div', 'text-lg', w.done ? '★' : '✦'));
        const txt = el('div', 'flex-1 min-w-0');
        txt.appendChild(el('p', 'text-sm truncate', w.text));
        txt.appendChild(el('p', 'text-[10px] text-[#9aa0b8]', `${dateStr(w.at)} · ${w.done ? 'Tercapai' : 'Berjalan'}`));
        row.appendChild(txt);
        row.appendChild(btn('Baca', 'chip', () => readWish(w.id)));
        list.appendChild(row);
      });
      box.appendChild(list);
    };
    draw();
    ui.modal({ title: 'STARWISH CORNER', content: box });
  }

  function flyWish(text) {
    const state = getState();
    const wish = { id: 'w' + Date.now().toString(36) + Math.floor(Math.random() * 99), text, done: false, at: Date.now() };
    state.wishes.push(wish);
    state.totals.wishesMade = (state.totals.wishesMade || 0) + 1;
    commit();
    addAchievement('wish_first', 'Bintang pertama: menulis harapan di StarWish');
    ui.toast('Harapanmu terbang menjadi bintang ✦');
    /* origami plane animation */
    const paper = new THREE.Group();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0.35, 0.5, 0, -0.2, 0, 0.16, -0.2,
      0, 0, 0.35, -0.5, 0, -0.2, 0, 0.16, -0.2
    ], 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xfdf8ea, emissive: 0xfff0c0, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.8 }));
    paper.add(mesh);
    const start = new THREE.Vector3(-7, 1.5, -3.6);
    const end = starPosition(wish.id);
    paper.position.copy(start);
    paper.scale.setScalar(0.7);
    libraryGroup.add(paper);
    flights.push({ obj: paper, t: 0, dur: 2.6, start, end, wish });
    ctx.addAchievement?.('wish_first');
  }

  function readWish(id) {
    const state = getState();
    const wish = state.wishes.find((w) => w.id === id);
    if (!wish) return;
    ui.dialog({
      who: wish.done ? 'Bintang Tercapai' : 'Bintang Harapan',
      sub: dateStr(wish.at), icon: wish.done ? '★' : '✦',
      body: `<p class="text-lg leading-relaxed">“${wish.text.replace(/</g, '&lt;')}”</p>
        <p class="mt-3 text-xs text-[#cbb98a]">${wish.done ? 'Harapan ini sudah kamu tandai tercapai. Bintangnya bersinar emas.' : 'Bintang ini menunggu kamu wujudkan.'}</p>`,
      actions: [
        wish.done ? { label: 'Tutup', primary: true } : {
          label: 'Tandai Tercapai', primary: true, onClick: () => {
            wish.done = true;
            commit();
            const star = wishStars.find((s) => s.userData.wishId === id);
            if (star) { markStarGold(star); addCoins(20); ui.toast('Bintangmu berubah emas · +20 koin'); }
            addAchievement('wish_achieved', 'Mewujudkan harapan pertama');
            ui.closeDialog();
          }
        },
        { label: 'Tutup', onClick: () => ui.closeDialog() }
      ]
    });
  }

  /* ---------- astrowalk ---------- */
  function openAstroWalk() {
    const box = el('div', 'space-y-4');
    const tabs = el('div', 'flex gap-2 flex-wrap');
    const body = el('div', 'space-y-3');
    box.appendChild(tabs); box.appendChild(body);
    let active = 'telescope';
    const draw = () => {
      tabs.innerHTML = ''; body.innerHTML = '';
      [['telescope', '🔭 Teleskop'], ['moon', '🌙 Moonwalk'], ['meteor', '☄ Koleksi Meteor']].forEach(([id, label]) => {
        tabs.appendChild(btn(label, 'chip' + (active === id ? ' active' : ''), () => { active = id; draw(); }));
      });
      if (active === 'telescope') drawTelescope(body);
      if (active === 'moon') drawMoon(body);
      if (active === 'meteor') drawMeteor(body);
    };
    draw();
    ui.modal({ title: 'ASTROWALK', content: box, wide: true });
  }

  function drawTelescope(body) {
    let current = PLANETS[0], zoom = 1;
    const row = el('div', 'flex flex-wrap gap-2');
    PLANETS.forEach((p) => row.appendChild(btn(p.name, 'chip' + (p.id === current.id ? ' active' : ''), () => { current = p; redraw(); })));
    /* telescope viewport */
    const viewport = el('div', 'relative mx-auto rounded-full overflow-hidden border-2 border-[#e8c46a]/60');
    viewport.style.width = 'min(320px, 72vw)'; viewport.style.height = 'min(320px, 72vw)';
    viewport.style.background = 'radial-gradient(circle at 50% 50%, #0b1020 60%, #05070f 100%)';
    const planet = el('div', 'absolute');
    planet.style.inset = '18%'; planet.style.borderRadius = '50%'; planet.style.background = current.css;
    planet.style.boxShadow = 'inset -18px -14px 40px rgba(0,0,0,.6), 0 0 46px rgba(201,176,232,.35)';
    planet.style.transition = 'transform .3s ease';
    if (current.ring) {
      const ring = el('div', 'absolute');
      ring.style.cssText = 'inset:-6% -18%; border-radius:50%; border:9px solid rgba(232,196,106,.55); transform:rotate(-22deg) scaleY(.32);';
      planet.appendChild(ring);
    }
    viewport.appendChild(planet);
    const stars = el('div', 'absolute inset-0 pointer-events-none');
    stars.innerHTML = Array.from({ length: 26 }, () => `<span style="position:absolute;left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:2px;height:2px;background:#fff;opacity:${Math.random() * 0.8 + 0.2};border-radius:50%"></span>`).join('');
    viewport.appendChild(stars);
    const zoomWrap = el('div', 'flex items-center gap-3');
    const label = el('span', 'text-xs text-[#cbb98a]', 'Zoom');
    const range = document.createElement('input');
    range.type = 'range'; range.min = '1'; range.max = '2.4'; range.step = '0.05'; range.value = '1';
    range.className = 'flex-1 accent-[#e8c46a]';
    range.addEventListener('input', () => { zoom = parseFloat(range.value); planet.style.transform = `scale(${zoom})`; });
    zoomWrap.appendChild(label); zoomWrap.appendChild(range);
    const facts = el('div', 'space-y-2');
    facts.appendChild(el('p', 'text-sm gold', current.name));
    current.facts.forEach((f) => facts.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', '✦ ' + f)));
    const redraw = () => {
      body.innerHTML = '';
      body.appendChild(row); body.appendChild(viewport); body.appendChild(zoomWrap); body.appendChild(facts);
      body.appendChild(el('div', 'line'));
      body.appendChild(el('p', 'text-xs text-[#9aa0b8]', 'Gunakan penggeser untuk memperbesar planet dan bulan.'));
    };
    redraw();
  }

  function drawMoon(body) {
    body.appendChild(el('p', 'text-sm leading-relaxed', 'Moonwalk Station adalah simulasi permukaan bulan dengan gravitasi rendah. Lompatanmu akan melayang lebih lama.'));
    const list = el('div', 'space-y-2');
    [['Gravitasi rendah', 'Lompatan terasa ringan dan melayang.'],
    ['Tanam bendera', 'Tandai kehadiranmu di permukaan bulan.'],
    ['Batu meteor', 'Kumpulkan 4 batuan untuk membuka kartu pengetahuan.']].forEach(([t, d]) => {
      const c = el('div', 'card-item');
      c.appendChild(el('p', 'text-sm gold', t));
      c.appendChild(el('p', 'text-xs text-[#9aa0b8]', d));
      list.appendChild(c);
    });
    body.appendChild(list);
    body.appendChild(btn('🌙 Berangkat ke Moonwalk', 'btn-gold', () => { ui.closeModal(); ctx.goto('moon'); }));
  }

  function drawMeteor(body) {
    const state = getState();
    const found = state.meteorFound || [];
    body.appendChild(el('p', 'text-sm', `Koleksi meteor: ${found.length}/4`));
    METEOR_CARDS.forEach((c, i) => {
      const unlocked = found.includes(i);
      const card = el('div', 'card-item');
      card.appendChild(el('p', 'text-sm gold', unlocked ? c.name : '???'));
      card.appendChild(el('p', 'text-xs text-[#9aa0b8]', unlocked ? c.fact : 'Temukan batu meteor di Moonwalk untuk membuka kartu ini.'));
      body.appendChild(card);
    });
    if (found.length >= 4) {
      body.appendChild(btn('✦ Klaim hadiah koleksi (+100 koin)', 'btn-gold', () => {
        if (state.meteorReward) { ui.toast('Hadiah sudah diklaim.'); return; }
        state.meteorReward = true; addCoins(100); commit();
        ui.toast('Koleksi lengkap! +100 koin'); addAchievement('meteor_4', 'Mengumpulkan 4 batu meteor');
        ui.closeModal();
      }));
    }
    body.appendChild(btn('Berangkat ke Moonwalk', 'btn-soft', () => { ui.closeModal(); ctx.goto('moon'); }));
  }

  /* ---------- story portal ---------- */
  function openStories() {
    const box = el('div', 'grid grid-cols-1 md:grid-cols-3 gap-3');
    Object.entries(STORIES).forEach(([loc, s]) => {
      /* textbook entries live in the library reader, not in the story portal */
      if (s.textbook) return;
      const startNode = s.nodes?.[s.start] || s.nodes?.start;
      if (!startNode) return;
      const card = el('div', 'card-item flex flex-col gap-2');
      card.appendChild(el('div', 'text-3xl', s.icon));
      card.appendChild(el('p', 'title-font text-sm', s.title));
      card.appendChild(el('p', 'text-[11px] text-[#9aa0b8] leading-relaxed', String(startNode.text || '').slice(0, 92) + '…'));
      card.appendChild(btn('Masuk Cerita', 'btn-gold text-[11px] py-2 px-4', () => {
        ui.closeModal();
        ctx.goto(loc);
        setTimeout(() => showStoryNode(loc, s.start), 620);
      }));
      box.appendChild(card);
    });
    box.appendChild(el('p', 'text-[11px] text-[#9aa0b8] md:col-span-3', 'Klik karakter dan objek di dalam dunia cerita untuk mendengar narasi. Pilihanmu membentuk alur petualangan.'));
    ui.modal({ title: 'INTERACTIVE STORY PORTAL', content: box, wide: true });
  }

  function showStoryNode(loc, nodeId) {
    const story = STORIES[loc];
    if (!story) return;
    const node = story.nodes[nodeId];
    if (!node) return;
    const state = getState();
    const key = loc + ':' + nodeId;
    const seen = state.storySeen || (state.storySeen = []);
    if (!seen.includes(key)) {
      seen.push(key);
      if (nodeId !== 'start') addCoins(15);
      commit();
    }
    if (node.ending) addAchievement('story_' + loc, 'Menyelesaikan cerita: ' + story.title);
    const body = el('div');
    body.appendChild(el('p', 'text-sm leading-relaxed', node.text));
    const actions = node.choices.map((ch, i) => ({
      label: ch.label, primary: i === 0,
      onClick: () => {
        if (ch.action === 'library') { ui.closeDialog(); ctx.goto('library'); return; }
        ui.closeDialog();
        setTimeout(() => showStoryNode(loc, ch.next), 220);
      }
    }));
    actions.push({ label: 'Kembali ke Perpustakaan', onClick: () => { ui.closeDialog(); ctx.goto('library'); } });
    ui.dialog({ who: node.title, sub: story.title, icon: story.icon, body, actions });
  }

  /* ---------- learning ---------- */
  function openLearning() {
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-xs text-[#cbb98a]', 'Pilih modul singkat, lalu jawab 3 pertanyaan untuk mendapat koin.'));
    const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
    Object.entries(QUIZ).forEach(([id, topic]) => {
      const state = getState();
      const best = (state.quizScores || {})[id] || 0;
      const done = (state.quizDone || []).includes(id);
      const card = el('div', 'card-item flex flex-col gap-1');
      card.appendChild(el('p', 'text-sm gold', topic.icon + ' ' + topic.name));
      card.appendChild(el('p', 'text-[11px] text-[#9aa0b8] leading-relaxed', topic.desc));
      card.appendChild(el('p', 'text-[10px] text-[#cbb98a]', done ? `Selesai · skor terbaik ${best}/3` : 'Belum dimainkan'));
      card.appendChild(btn('Mulai Modul', 'btn-soft text-[11px] mt-1', () => startQuiz(id)));
      grid.appendChild(card);
    });
    box.appendChild(grid);
    ui.modal({ title: 'DIGITAL LEARNING CORNER', content: box, wide: true });
  }

  function startQuiz(id) {
    const topic = QUIZ[id];
    let idx = 0, correct = 0;
    const box = el('div', 'space-y-3');
    const draw = () => {
      box.innerHTML = '';
      const q = topic.questions[idx];
      const bar = el('div', 'flex items-center justify-between');
      bar.appendChild(el('p', 'text-xs text-[#cbb98a]', `${topic.name} · Soal ${idx + 1}/${topic.questions.length}`));
      bar.appendChild(el('p', 'text-xs gold', `Benar: ${correct}`));
      box.appendChild(bar);
      const prog = el('div', 'h-1 rounded bg-white/10 overflow-hidden');
      const fill = el('div', 'h-full bg-gradient-to-r from-[#8f7bd6] to-[#e8c46a]');
      fill.style.width = ((idx) / topic.questions.length * 100) + '%';
      prog.appendChild(fill); box.appendChild(prog);
      box.appendChild(el('p', 'text-base md:text-lg leading-relaxed', q.q));
      const opts = el('div', 'grid gap-2');
      let answered = false;
      q.o.forEach((o, i) => {
        const b = el('button', 'text-left text-sm rounded-xl border border-[#e8c46a]/20 bg-white/5 px-4 py-3 hover:bg-[#e8c46a]/10 transition');
        b.textContent = o;
        b.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          if (i === q.a) { b.style.borderColor = '#7fb9ae'; b.style.background = 'rgba(127,185,174,.18)'; correct++; }
          else {
            b.style.borderColor = '#d98b8b'; b.style.background = 'rgba(217,139,139,.16)';
            opts.children[q.a].style.borderColor = '#7fb9ae';
          }
          opts.querySelectorAll('button').forEach((x) => x.disabled = true);
          box.appendChild(el('p', 'text-xs text-[#cbb98a] leading-relaxed', '✦ ' + q.f));
          const next = btn(idx === topic.questions.length - 1 ? 'Lihat Hasil' : 'Soal Berikutnya', 'btn-gold', () => {
            idx++;
            if (idx >= topic.questions.length) finish(); else draw();
          });
          box.appendChild(next);
        });
        opts.appendChild(b);
      });
      box.appendChild(opts);
    };
    const finish = () => {
      const state = getState();
      state.quizScores = state.quizScores || {};
      state.quizScores[id] = Math.max(state.quizScores[id] || 0, correct);
      if (correct === topic.questions.length && !(state.quizDone || []).includes(id)) {
        state.quizDone = state.quizDone || [];
        state.quizDone.push(id);
        addAchievement('quiz_' + id, 'Menyelesaikan modul ' + topic.name);
      }
      const reward = correct * 20 + (correct === topic.questions.length ? 40 : 0);
      addCoins(reward); commit();
      box.innerHTML = '';
      box.appendChild(el('p', 'text-sm text-[#cbb98a]', 'Modul selesai'));
      box.appendChild(el('p', 'title-font text-2xl gold', `${correct} / ${topic.questions.length} benar`));
      box.appendChild(el('p', 'text-sm', `Kamu mendapat ${reward} koin.`));
      box.appendChild(btn(id === 'aurora' ? 'Kembali ke Kubah Polaris' : 'Kembali ke Modul', 'btn-gold', () => { if (id === 'aurora') openAuroraPolar(); else openLearning(); }));
    };
    draw();
    ui.modal({ title: 'KUIS: ' + topic.name.toUpperCase(), content: box, wide: false });
  }

  /* ---------- shop ---------- */
  function openShop() {
    const body = el('div', 'space-y-3');
    const tabs = el('div', 'flex gap-2 flex-wrap');
    const list = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
    const draw = (tab = 'outfit') => {
      tabs.innerHTML = ''; list.innerHTML = '';
      const tabsDef = [['outfit', 'Outfit'], ['accessory', 'Aksesori'], ['hybrid', 'Hybrid'], ['decoration', 'Dekorasi']];
      tabsDef.forEach(([id, label]) => tabs.appendChild(btn(label, 'chip' + (tab === id ? ' active' : ''), () => draw(id))));
      const state = getState();
      let items = [];
      if (tab === 'outfit') items = OUTFITS.filter((o) => o.price > 0).map((o) => ({ ...o, kind: 'outfit' }));
      else items = CATALOG.filter((c) => c.kind === tab);
      if (!items.length) list.appendChild(el('p', 'text-xs text-[#9aa0b8]', 'Belum ada item.'));
      items.forEach((item) => {
        const owned = ownsItem(item.id);
        const card = el('div', 'card-item flex items-center gap-3');
        card.appendChild(el('div', 'text-2xl gold', item.icon || '✦'));
        const info = el('div', 'flex-1');
        info.appendChild(el('p', 'text-sm', item.name));
        info.appendChild(el('p', 'text-[10px] text-[#9aa0b8]', item.kind + ' · ' + (owned ? 'dimiliki' : item.price + ' koin')));
        card.appendChild(info);
        card.appendChild(btn(owned ? 'Pakai' : 'Beli', owned ? 'btn-soft' : 'btn-gold', () => {
          if (!owned) {
            const res = buyItem(item);
            if (!res.ok) { ui.toast('Koin tidak cukup. Coba bekerja shift di café atau mall.'); return; }
            addAchievement('shopper', 'Berbelanja di Mini Mall');
            ui.toast('Berhasil membeli ' + item.name);
            if (item.kind === 'decoration') { draw(tab); return; }
          }
          equip(item);
          draw(tab);
        }));
        list.appendChild(card);
      });
      list.appendChild(el('p', 'text-[11px] text-[#9aa0b8] sm:col-span-2', `Koinmu saat ini: ${state.coins}. Item dekorasi tersimpan di inventaris.`));
    };
    body.appendChild(tabs); body.appendChild(list);
    draw();
    ui.modal({ title: 'MINI MALL & FASHION STORE', content: body, wide: true });
  }

  function equip(item) {
    const state = getState();
    if (!state.character) state.character = ctx.getCharacterConfig();
    const c = state.character;
    if (item.kind === 'outfit') c.outfit = item.id;
    else if (item.kind === 'accessory') c.accessory = item.id;
    else if (item.kind === 'hybrid') {
      if (item.id === 'wings') c.wings = true;
      if (item.id === 'horns_crystal') c.horns = Math.max(2, c.horns || 0);
    }
    state.character = c;
    commit();
    ctx.setCharacter(c);
    ui.toast(item.kind === 'decoration' ? 'Dekorasi masuk inventaris.' : 'Penampilan diperbarui.');
  }

  /* ---------- cafe menu ---------- */
  function openCafeMenu() {
    const box = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
    const state = getState();
    CAFE_MENU.forEach((m) => {
      const card = el('div', 'card-item flex items-center gap-3');
      card.appendChild(el('div', 'text-2xl', m.icon));
      const info = el('div', 'flex-1');
      info.appendChild(el('p', 'text-sm', m.name));
      info.appendChild(el('p', 'text-[10px] text-[#9aa0b8]', m.desc));
      card.appendChild(info);
      card.appendChild(btn(m.price + ' 🪙', 'btn-soft', () => {
        if (!spendCoinsLocal(m.price)) { ui.toast('Koin tidak cukup. Bekerja shift dulu, yuk.'); return; }
        state.cafeItems.push({ id: m.id, name: m.name, at: Date.now() });
        commit();
        ui.toast(`${m.name} dibeli · masuk inventaris`);
        addAchievement('cafe_buy', 'Menikmati hidangan Cozy Café');
      }));
      box.appendChild(card);
    });
    box.appendChild(el('p', 'text-[11px] text-[#9aa0b8] sm:col-span-2', 'Makanan tersimpan di inventaris sebagai kenangan rasa.'));
    ui.modal({ title: 'MENU COZY CAFÉ', content: box, wide: true });
  }
  function spendCoinsLocal(n) {
    const s = getState();
    if (s.coins < n) return false;
    s.coins -= n; commit(); return true;
  }

  /* ---------- NPC dialogs ---------- */
  const NPC_TEXT = {
    guide: {
      who: 'Pemandu Astravia', sub: 'Kota Astravia', icon: '✦',
      body: 'Selamat datang di ASTRAVIA, kota tempat pengetahuan dan imajinasi bertemu. Jelajahi perpustakaan galaksi, kafe yang hangat, mall futuristik, dan taman belajar terbuka. Gunakan WASD atau joystick untuk bergerak.',
      actions: [
        { label: 'Ke Perpustakaan', primary: true, onClick: () => { ui.closeDialog(); ctx.goto('library'); } },
        { label: 'Lihat Peta Kota', onClick: () => { ui.closeDialog(); ctx.showMap(); } }
      ]
    },
    librarian: {
      who: 'Kurator Perpustakaan', sub: 'Elegant Galaxy Library', icon: '✧',
      body: 'Empat zona menantimu: StarWish Corner, AstroWalk, Story Portal, dan Digital Learning Corner. Setiap sudut menyimpan cerita dan hadiah.',
      actions: [
        { label: 'Buka Story Portal', primary: true, onClick: () => { ui.closeDialog(); openStories(); } },
        { label: 'Buka Digital Learning', onClick: () => { ui.closeDialog(); openLearning(); } }
      ]
    },
    astronomer: {
      who: 'Astronom Observatorium', sub: 'Observatorium Astra', icon: '🔭',
      body: 'Selamat datang di Observatorium Astra. Teleskop besar kami terhubung ke kamera HP canggih. Kamu bisa memotret Bulan, planet, Matahari, stasiun luar angkasa, galaksi, dan nebula. Gunakan zoom sampai 100x di siang dan malam hari.',
      actions: [
        { label: '📱 Teleskop Kamera HP', primary: true, onClick: () => { ui.closeDialog(); openPhoneScope(); } },
        { label: 'Lihat Alat Astronomi', onClick: () => { ui.closeDialog(); openObsTools(); } }
      ]
    },
    barista: {
      who: 'Barista Cozy Café', sub: 'Cozy Café', icon: '☕',
      body: 'Hai! Wangi kopi memang paling cocok dengan cerita hangat. Mau mencoba bekerja shift? Ikuti resep, campur bahannya, lalu sajikan sebelum waktu habis. Upah 50–100 koin.',
      actions: [
        { label: 'Bekerja Shift (30 Detik)', primary: true, onClick: () => { ui.closeDialog(); startCafeShift(); } },
        { label: 'Lihat Menu', onClick: () => { ui.closeDialog(); openCafeMenu(); } }
      ]
    },
    shopkeeper: {
      who: 'Penjaga Toko', sub: 'Mini Mall & Fashion Store', icon: '✧',
      body: 'Selamat datang! Kami punya outfit, aksesori, dan dekorasi. Character Studio di belakang juga bisa mengubah penampilanmu kapan saja.',
      actions: [
        { label: 'Buka Toko', primary: true, onClick: () => { ui.closeDialog(); openShop(); } },
        { label: 'Bekerja Shift (30 Detik)', onClick: () => { ui.closeDialog(); startFashionShift(); } },
        { label: 'Character Studio', onClick: () => { ui.closeDialog(); ctx.openStudio(); } }
      ]
    },
    mosque: {
      who: 'Masjid Al-Astra', sub: 'Kota Astravia', icon: '🕌',
      body: 'Masjid Al-Astra berdiri di sisi timur kota. Kubahnya berwarna hijau laut, dan empat menara menandai waktu salat. Tempat wudu ada di halaman luar, di sisi selatan masjid, supaya sajadah di dalam tetap kering. Di dalam ruang salat ada tiga rak penuh Al-Qur\u2019an, dan setiap mushaf bisa dibaca. Masuklah dengan tenang, lepas alas kaki, dan jaga ketenangan.',
      actions: [
                { label: 'Masuk ke Dalam Masjid', primary: true, onClick: () => { ui.closeDialog(); ctx.goto('mosque'); } },
        { label: 'Selesai Berdoa', onClick: () => { ui.closeDialog(); ui.toast('Semoga harimu tenang. 🕌'); } },
                { label: 'Lihat Peta Kota', onClick: () => { ui.closeDialog(); ctx.showMap(); } }
      ]
    },
    keeper: {
      who: 'Penjaga Masjid Al-Astra', sub: 'Masjid Al-Astra', icon: '✧',
      body: 'Selamat datang di Masjid Al-Astra. Di ruang salat ada mihrab dan mimbar. Tempat wudu ada di halaman luar, di sisi selatan masjid, jadi sajadah tidak basah. Di dinding timur, barat, dan selatan ada rak-rak penuh Al-Qur\u2019an; setiap mushaf bisa kamu baca.',
      actions: [
        { label: 'Duduk di Ruang Salat', primary: true, onClick: () => { ui.closeDialog(); openMosquePray(); } },
        { label: 'Lihat Rak Al-Qur\u2019an', onClick: () => { ui.closeDialog(); openMosqueBooks('east'); } },
        { label: 'Lihat Tempat Wudu (di luar)', onClick: () => { ui.closeDialog(); openMosqueWudu(); } }
      ]
    },
    market_sayur: {
      who: 'Bu Rani', sub: 'Penjual Sayur & Buah · Nebula Market', icon: '🥬',
      body: 'Selamat datang di kios saya! Sayur dan buah di sini dipetik segar setiap pagi dari kebun Astravia. Mau masak apa hari ini? Pilih bahan dapurnya, lalu tekan Beli.',
      actions: [
        { label: '🛒 Beli Sayur & Buah', primary: true, onClick: () => { ui.closeDialog(); openMarket('sayur'); } },
        { label: 'Lihat Semua Bahan Dapur', onClick: () => { ui.closeDialog(); openMarket('all'); } }
      ]
    },
    market_bumbu: {
      who: 'Pak Jaya', sub: 'Penjual Bumbu Dapur · Nebula Market', icon: '🧄',
      body: 'Bumbu dapur lengkap di kios saya: garam, merica, ketumbar, jahe, kunyit, serai, kayu manis, dan masih banyak lagi. Semua ditimbang segar. Silakan pilih.',
      actions: [
        { label: '🧄 Beli Bumbu Dapur', primary: true, onClick: () => { ui.closeDialog(); openMarket('bumbu'); } },
        { label: 'Lihat Semua Bahan Dapur', onClick: () => { ui.closeDialog(); openMarket('all'); } }
      ]
    },
    market_sembako: {
      who: 'Bu Sari', sub: 'Penjual Sembako · Nebula Market', icon: '🍚',
      body: 'Sembako untuk dapurmu ada di sini: beras, minyak goreng, gula, tepung, telur, santan, kecap, tempe, tahu, dan ikan segar. Pilih yang kamu butuhkan, ya.',
      actions: [
        { label: '🍚 Beli Sembako', primary: true, onClick: () => { ui.closeDialog(); openMarket('sembako'); } },
        { label: 'Lihat Semua Bahan Dapur', onClick: () => { ui.closeDialog(); openMarket('all'); } }
      ]
    },
    station_clerk: {
      who: 'Petugas Stasiun', sub: 'Stasiun Kereta Astravia', icon: '🚆',
      body: 'Selamat datang di Stasiun Kereta Astravia. Kereta Astravia Express berangkat dari Peron 1 menuju Kota Aurora. Beli tiket seharga 30 koin di loket, lalu naiklah di peron. Dari Kota Aurora kamu bisa naik kereta kembali ke sini. Kota lain sedang disiapkan dan akan segera hadir.',
      actions: [
        { label: '🎫 Beli Tiket ke Kota Aurora', primary: true, onClick: () => { ui.closeDialog(); openTrainPanel(); } },
        { label: '🚆 Lihat Kereta di Peron', onClick: () => { ui.closeDialog(); ui.toast('Kereta Astravia Express menunggu di Peron 1.'); } },
        { label: 'Kembali ke Kota', onClick: () => { ui.closeDialog(); ctx.goto('city'); } }
      ]
    },
    discussion: {
      who: 'Kelompok Belajar', sub: 'Outdoor Learning Space', icon: '✧',
      body: '"Hari ini kami mendiskusikan cara membuat kota lebih ramah lingkungan. Menurutmu, apa ide paling sederhana yang bisa dimulai hari ini?"',
      actions: [
        { label: 'Berbagi ide: taman atap', primary: true, onClick: () => { ui.closeDialog(); addCoins(10); ui.toast('Ide bagus! +10 koin'); } },
        { label: 'Berbagi ide: transportasi bersama', onClick: () => { ui.closeDialog(); addCoins(10); ui.toast('Ide bagus! +10 koin'); } }
      ]
    }
  };
  /* ---------- observatory: phone telescope camera ---------- */
  function skyCssStars(n, bright) {
    let out = '';
    for (let i = 0; i < n; i++) {
      const sz = 1 + Math.random() * 2;
      out += `<span style="position:absolute;left:${Math.random()*100}%;top:${Math.random()*100}%;width:${sz}px;height:${sz}px;background:#fff;border-radius:50%;opacity:${(0.25+Math.random()*0.75)*(bright||1)}"></span>`;
    }
    return out;
  }
  function drawSkyView(parent, target, zoom, mode) {
    parent.innerHTML = skyCssStars(90, mode === 'day' ? 0.16 : 1);
    const obj = el('div', 'absolute');
    const sc = zoom >= 60 ? 2.2 : zoom >= 25 ? 1.45 : 1.0;
    obj.style.transition = 'transform .25s ease';
    obj.style.left = '50%'; obj.style.top = '50%';
    if (target.band) {
      obj.style.width = '150%'; obj.style.height = '46%';
      obj.style.transform = `translate(-50%,-50%) rotate(-24deg) scale(${zoom>=25?1.5:1})`;
      obj.style.borderRadius = '50%'; obj.style.background = target.css; obj.style.opacity = '0.95';
    } else if (target.panel) {
      obj.style.width = '62%'; obj.style.height = '30%';
      obj.style.transform = `translate(-50%,-50%) scale(${sc})`;
      obj.style.background = 'linear-gradient(90deg,#8fb6dd 0 22%,#f3eee2 22% 50%,#8fb6dd 78% 100%)';
      obj.style.borderRadius = '10px'; obj.style.boxShadow = '0 0 34px rgba(255,255,255,.55)';
    } else {
      const sz = Math.max(18, target.view * 48);
      obj.style.width = sz + '%'; obj.style.height = sz + '%';
      obj.style.transform = `translate(-50%,-50%) scale(${sc})`;
      obj.style.borderRadius = '50%'; obj.style.background = target.css;
      obj.style.boxShadow = 'inset -14px -12px 34px rgba(0,0,0,.55), 0 0 40px rgba(201,176,232,.4)';
    }
    parent.appendChild(obj);
    if (target.ring && !target.band) {
      const ring = el('div', 'absolute');
      ring.style.cssText = 'position:absolute;inset:-7% -30%;top:32%;height:36%;border-radius:50%;border:4px solid rgba(232,196,106,.7);transform:rotate(-20deg);pointer-events:none;';
      obj.appendChild(ring);
    }
  }
  function openPhoneScope() {
    const state = getState();
    state.obsPhotos = state.obsPhotos || [];
    let mode = 'night', target = SKY_TARGETS[0], zoom = 10;
    const box = el('div', 'space-y-3');
    const head = el('div', 'flex flex-wrap items-center gap-2');
    head.appendChild(el('span', 'text-2xl', '📱'));
    head.appendChild(el('div', '', '<p class="text-sm gold">Kamera HP + Teleskop Astra (AR Langit)</p><p class="text-[11px] text-[#9aa0b8]">Buka kamera perangkat, arahkan ke langit, zoom sampai keluar angkasa. Nama & penjelasan singkat tiap benda langit tampil otomatis.</p>'));
    const modeRow = el('div', 'flex gap-2');
    const dayBtn = btn('☀ Siang', 'chip', () => setMode('day'));
    const nightBtn = btn('🌙 Malam', 'chip active', () => setMode('night'));
    modeRow.appendChild(dayBtn); modeRow.appendChild(nightBtn);
    const targetsRow = el('div', 'flex gap-2 flex-wrap');
    const screen = el('div', 'relative mx-auto rounded-2xl overflow-hidden border-2 border-[#e8c46a]/60');
    screen.style.cssText = 'width:min(430px,86vw);aspect-ratio:4/3;transition:background .4s ease;';
    /* real camera feed */
    const video = document.createElement('video');
    video.autoplay = true; video.playsInline = true; video.muted = true;
    video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;';
    screen.appendChild(video);
    const camBadge = el('div', 'absolute bottom-2 left-2 text-[11px] px-2 py-1 rounded bg-black/55 text-white pointer-events-none');
    camBadge.style.zIndex = '10';
    camBadge.textContent = '📷 Mencoba kamera…';
    screen.appendChild(camBadge);
    const overlay = el('div', 'absolute inset-0 pointer-events-none');
    overlay.style.zIndex = '5';
    screen.appendChild(overlay);
    const hud = el('div', 'absolute top-2 left-2 text-[11px] px-2 py-1 rounded bg-black/45 text-white pointer-events-none');
    const rec = el('div', 'absolute top-2 right-2 text-[11px] px-2 py-1 rounded bg-black/45 text-white pointer-events-none');
    const reticle = el('div', 'absolute inset-0 pointer-events-none flex items-center justify-center opacity-70');
    reticle.innerHTML = '<div style="width:34%;height:34%;border:1.5px solid rgba(255,255,255,.85);border-radius:50%"></div>';
    hud.style.zIndex = '10'; rec.style.zIndex = '10'; reticle.style.zIndex = '6';
    screen.appendChild(hud); screen.appendChild(rec); screen.appendChild(reticle);
    const zoomRow = el('div', 'flex items-center gap-3');
    zoomRow.appendChild(el('span', 'text-xs text-[#cbb98a]', 'Zoom'));
    const range = document.createElement('input');
    range.type = 'range'; range.min = '1'; range.max = '100'; range.step = '1'; range.value = '10';
    range.className = 'flex-1 accent-[#e8c46a]';
    const zoomVal = el('span', 'text-xs gold w-12 text-center', '10x');
    zoomRow.appendChild(range); zoomRow.appendChild(zoomVal);
    const presets = el('div', 'flex gap-2 flex-wrap');
    [1,10,30,60,100].forEach((z) => presets.appendChild(btn(z+'x','chip',()=>{ zoom=z; range.value=String(z); applyZoom(); })));
    const info = el('div', 'space-y-1');
    const shots = el('div', 'space-y-2');
    const actions = el('div', 'flex gap-2 flex-wrap');

    let camStream = null;
    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        camBadge.textContent = '📷 Kamera tidak tersedia — mode simulasi';
        video.style.display = 'none';
        return;
      }
      try {
        camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        video.srcObject = camStream;
        try { await video.play(); } catch (e) { /* ignore */ }
        camBadge.textContent = '📷 Kamera aktif · arahkan ke langit';
        applyModeBg();
        drawAll();
      } catch (e) {
        camBadge.textContent = '📷 Kamera ditolak/tidak ada — mode simulasi';
        video.style.display = 'none';
      }
    }
    ui.onModalClose = () => {
      if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
      try { video.srcObject = null; } catch (e) { /* ignore */ }
      ui.onModalClose = null;
    };

    function applyModeBg() {
      if (camStream) { screen.style.background = 'transparent'; return; }
      screen.style.background = mode === 'day'
        ? 'linear-gradient(180deg,#7fb2e8 0%,#bcdcf5 55%,#eaf6ff 100%)'
        : 'radial-gradient(circle at 50% 45%, #232a52 0%, #11172f 55%, #05070f 100%)';
    }
    function setMode(m) { mode=m; dayBtn.classList.toggle('active',m==='day'); nightBtn.classList.toggle('active',m==='night'); applyModeBg(); drawAll(); }
    function applyZoom() { zoomVal.textContent = zoom+'x'; drawAll(); }
    function drawOverlay() {
      overlay.innerHTML = '';
      const deepIds = ['nebula','andromeda','milkyway'];
      const brightIds = ['moon','sun','venus','mars','jupiter','saturn','iss'];
      const scale = 1 + Math.min(zoom, 100) / 55;
      overlay.style.transform = 'scale(' + scale + ')';
      overlay.style.transformOrigin = 'center center';
      SKY_TARGETS.forEach((t, i) => {
        let visible = true;
        const isDeep = deepIds.includes(t.id);
        if (zoom < 18 && isDeep) visible = false;
        if (zoom < 6 && !brightIds.includes(t.id)) visible = false;
        if (!visible) return;
        const angle = (i / SKY_TARGETS.length) * Math.PI * 2 - Math.PI / 2;
        const radius = 34;
        const x = 50 + Math.cos(angle) * radius;
        const y = 50 + Math.sin(angle) * radius;
        const lab = el('div', 'absolute text-[10px] px-2 py-1 rounded bg-black/60 text-white border border-white/20');
        lab.style.left = x + '%';
        lab.style.top = y + '%';
        lab.style.transform = 'translate(-50%,-50%)';
        lab.style.whiteSpace = 'nowrap';
        lab.style.maxWidth = '150px';
        lab.innerHTML = '<span class="gold">' + t.emoji + ' ' + t.name + '</span><br><span class="text-[9px] text-[#cbb98a]">' + String(t.facts[0] || '').slice(0, 52) + '</span>';
        if (t.id === target.id) { lab.style.borderColor = '#e8c46a'; lab.style.background = 'rgba(232,196,106,0.28)'; }
        overlay.appendChild(lab);
      });
    }
    function drawAll() {
      applyModeBg();
      const right = mode === target.mode;
      const keep = [video, camBadge, overlay, hud, rec, reticle];
      /* only draw simulated sky when camera is not active */
      if (!camStream) {
        drawSkyView(screen, target, zoom, mode);
      }
      keep.forEach((k) => screen.appendChild(k));
      drawOverlay();
      hud.textContent = (mode === 'day' ? 'Mode Siang' : 'Mode Malam') + ' · ' + target.name;
      rec.textContent = '● ' + zoom + 'x · ' + (camStream ? 'Kamera' : 'HP');
      rec.style.color = right ? '#ffd9a0' : '#9aa0b8';
      info.innerHTML = '';
      info.appendChild(el('p', 'text-sm gold', target.emoji + ' ' + target.name));
      info.appendChild(el('p', 'text-[11px] text-[#9aa0b8]', 'Jarak: ' + target.dist + ' · Waktu terbaik: ' + target.best));
      target.facts.forEach((f) => info.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', '✦ ' + f)));
      info.appendChild(el('p', 'text-xs text-[#cbb98a]', '💡 ' + target.tip));
      if (!right) info.appendChild(el('p', 'text-xs', '⚠ ' + target.name + ' paling jelas pada mode ' + (target.mode === 'day' ? 'Siang ☀' : 'Malam 🌙') + '. Foto tetap bisa diambil, bonus lebih kecil.'));
      targetsRow.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tid === target.id));
    }
    SKY_TARGETS.forEach((t) => {
      const b = btn(t.emoji + ' ' + t.name, 'chip', () => { target = t; drawAll(); });
      b.dataset.tid = t.id; targetsRow.appendChild(b);
    });
    range.addEventListener('input', () => { zoom = parseInt(range.value, 10); applyZoom(); });
    function drawShots() {
      shots.innerHTML = '';
      shots.appendChild(el('p', 'text-sm gold', '📸 Foto Langit Kamu (' + state.obsPhotos.length + ')'));
      if (!state.obsPhotos.length) shots.appendChild(el('p', 'text-xs text-[#9aa0b8]', 'Belum ada foto. Pilih benda langit, atur zoom, lalu tekan Foto.'));
      const grid = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2');
      state.obsPhotos.slice().reverse().forEach((ph, ri) => {
        const idx = state.obsPhotos.length - 1 - ri;
        const card = el('div', 'card-item p-2 space-y-1');
        const th = el('div', 'relative rounded-lg overflow-hidden');
        th.style.cssText = 'aspect-ratio:4/3;';
        if (ph.css) th.style.background = ph.css;
        drawSkyView(th, SKY_TARGETS.find((x) => x.id === ph.target) || SKY_TARGETS[0], ph.zoom || 10, ph.mode || 'night');
        card.appendChild(th);
        card.appendChild(el('p', 'text-[11px] gold', ph.name + ' · ' + ph.zoom + 'x'));
        card.appendChild(el('p', 'text-[11px] text-[#9aa0b8]', (ph.mode === 'day' ? '☀ Siang' : '🌙 Malam') + ' · ' + ph.when));
        card.appendChild(btn('Hapus', 'chip text-[10px] py-1 px-2', () => { state.obsPhotos.splice(idx, 1); commit(); drawShots(); }));
        grid.appendChild(card);
      });
      shots.appendChild(grid);
    }
    actions.appendChild(btn('📸 Foto Langit', 'btn-gold', () => {
      const right = mode === target.mode;
      const d = new Date();
      state.obsPhotos.push({
        target: target.id, name: target.name, zoom, mode,
        when: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        css: mode === 'day' ? 'linear-gradient(180deg,#7fb2e8,#eaf6ff)' : 'radial-gradient(circle at 50% 45%,#232a52,#05070f)'
      });
      const gain = right ? (zoom >= 60 ? 30 : zoom >= 25 ? 20 : 12) : 3;
      addCoins(gain); commit();
      addAchievement('sky_photo', 'Mengambil foto langit pertama');
      ui.toast('Foto ' + target.name + ' tersimpan! +' + gain + ' koin');
      drawShots();
    }));
    actions.appendChild(btn('🔄 Target Berikutnya', 'btn-soft', () => {
      const i = SKY_TARGETS.indexOf(target);
      target = SKY_TARGETS[(i + 1) % SKY_TARGETS.length]; drawAll();
    }));
    box.appendChild(head); box.appendChild(modeRow); box.appendChild(targetsRow);
    box.appendChild(screen); box.appendChild(zoomRow); box.appendChild(presets);
    box.appendChild(info); box.appendChild(actions); box.appendChild(shots);
    applyModeBg(); drawAll(); drawShots();
    ui.modal({ title: 'TELESKOP KAMERA HP', content: box, wide: true });
    startCamera();
  }

  function openObsTools() {
    const box = el('div','space-y-3');
    const items = [
      ['🔭','Teleskop Refractor','Tabung panjang untuk Bulan dan planet dekat.'],
      ['🪐','Teleskop Reflektor','Cermin besar untuk nebula dan galaksi.'],
      ['📡','Antena Radio','Menangkap sinyal radio dari luar angkasa.'],
      ['🧭','Kompas Bintang','Menunjukkan arah utara langit.'],
      ['🌡️','Termometer Langit','Mengukur dinginnya ruang angkasa.'],
      ['🔬','Mikroskop Kristal','Melihat kristal meteor dari dekat.'],
      ['💻','Komputer Langit','Menghitung posisi benda langit.'],
      ['🧪','Kit Spektroskopi','Memecah cahaya bintang jadi warna.']
    ];
    const grid = el('div','grid grid-cols-2 md:grid-cols-4 gap-3');
    items.forEach(([ic,n,d])=>{
      const c = el('div','card-item text-center space-y-1');
      c.appendChild(el('div','text-3xl',ic)); c.appendChild(el('p','text-sm gold',n));
      c.appendChild(el('p','text-[11px] text-[#9aa0b8] leading-relaxed',d)); grid.appendChild(c);
    });
    box.appendChild(el('p','text-sm leading-relaxed','Delapan alat astronomi utama ada di meja ini. Sentuh teleskop besar untuk memotret langit dengan kamera HP.'));
    box.appendChild(grid);
    box.appendChild(btn('📱 Buka Teleskop Kamera HP','btn-gold',()=>openPhoneScope()));
    ui.modal({ title: 'MEJA ALAT ASTRONOMI', content: box, wide: true });
  }
  function openObsSolar() {
    const box = el('div','space-y-3');
    box.appendChild(el('p','text-sm leading-relaxed','Model Tata Surya berputar perlahan di ruangan. Matahari di tengah, planet mengelilinginya.'));
    const grid = el('div','grid grid-cols-2 md:grid-cols-3 gap-3');
    [['☀','Matahari','Bintang pusat tata surya.'],['🌍','Bumi','Rumah kita.'],['🌙','Bulan','Satelit Bumi.'],['🔴','Mars','Planet merah berdebu.'],['🟠','Jupiter','Planet terbesar.'],['🪐','Saturnus','Planet bercincin.']].forEach(([ic,n,d])=>{
      const c = el('div','card-item text-center space-y-1');
      c.appendChild(el('div','text-3xl',ic)); c.appendChild(el('p','text-sm gold',n));
      c.appendChild(el('p','text-[11px] text-[#9aa0b8] leading-relaxed',d)); grid.appendChild(c);
    });
    box.appendChild(grid);
    ui.modal({ title: 'MODEL TATA SURYA', content: box, wide: true });
  }
  function openObsSky() {
    const box = el('div','space-y-3');
    [['☀ Siang','Matahari, Venus, dan Bulan siang terlihat jelas.'],['🌙 Malam','Bulan, planet, Bima Sakti, dan galaksi paling terang.'],['🛰 ISS','Stasiun luar angkasa melintas tiap 90 menit.'],['☄ Meteor','Hujan meteor paling deras sekitar Agustus.']].forEach(([t,d])=>{
      const c = el('div','card-item'); c.appendChild(el('p','text-sm gold',t));
      c.appendChild(el('p','text-[11px] text-[#9aa0b8] leading-relaxed',d)); box.appendChild(c);
    });
    box.appendChild(el('p','text-xs text-[#9aa0b8]','Buka kamera HP di teleskop untuk mulai memotret. Ganti Siang/Malam kapan saja.'));
    box.appendChild(btn('📱 Buka Kamera HP','btn-gold',()=>openPhoneScope()));
    ui.modal({ title: 'PETA LANGIT & CUACA ANTARIKSA', content: box, wide: true });
  }
  function openObsDome() {
    const box = el('div','space-y-3');
    box.appendChild(el('p','text-sm leading-relaxed','Kubah proyeksi menampilkan langit penuh bintang di atas ruangan. Bintang berputar perlahan seperti langit asli.'));
    box.appendChild(el('p','text-xs text-[#9aa0b8]','Ganti Siang/Malam di panel kubah, lalu potret langitnya.'));
    box.appendChild(btn('📱 Foto Langit Sekarang','btn-gold',()=>openPhoneScope()));
    ui.modal({ title: 'KUBAH PROYEKSI LANGIT', content: box, wide: true });
  }
  function openObsCharts() {
    const box = el('div','space-y-3');
    box.appendChild(el('p','text-sm leading-relaxed','Bagan bintang menunjukkan rasi Orion, Cassiopeia, dan Scorpius. Garis menghubungkan bintang terang.'));
    [['✦ Orion','Pemburu langit malam.'],['✦ Cassiopeia','Huruf W di langit utara.'],['✦ Scorpius','Kalajengking raksasa.']].forEach(([t,d])=>{
      const c = el('div','card-item'); c.appendChild(el('p','text-sm gold',t));
      c.appendChild(el('p','text-[11px] text-[#9aa0b8] leading-relaxed',d)); box.appendChild(c);
    });
    ui.modal({ title: 'MEJA BAGAN BINTANG', content: box, wide: true });
  }
  function openObsRadio() {
    const box = el('div','space-y-3');
    box.appendChild(el('p','text-sm leading-relaxed','Antena radio menangkap sinyal yang tidak bisa dilihat mata: denyut pulsar dan bisikan galaksi jauh.'));
    box.appendChild(el('p','text-xs text-[#9aa0b8]','Panel sinyal di ruangan menunjukkan gelombang radio dari langit.'));
    ui.modal({ title: 'ANTENA RADIO & METEOR', content: box, wide: true });
  }
  /* ---------- perpustakaan tiga tingkat: panel baru di lantai atas ---------- */
  function openStarBridge() {
    const state = getState();
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Jembatan Bintang membentang di lantai 2, tepat di depan jendela kosmik. Dari sini langit terlihat paling dekat. Teleskop kecil di pagar belakang siap dipakai melihat bintang.'));
    const items = [
      ['🌌', 'Bima Sakti', 'Galaksi kita berisi ratusan miliar bintang. Pita cahaya samar di langit malam adalah wajah Bima Sakti dilihat dari dalam.'],
      ['✦', 'Rasi Bintang', 'Orion, Cassiopeia, dan Scorpius adalah pola bintang yang dipakai pelaut sejak dahulu untuk mencari arah.'],
      ['☄', 'Bintang Jatuh', 'Cahaya cepat di langit malam berasal dari meteor kecil yang terbakar di atmosfer Bumi.'],
      ['🪐', 'Planet Terdekat', 'Venus, Mars, Jupiter, dan Saturnus bisa dilihat tanpa alat bantu saat langit cerah dan jauh dari lampu kota.']
    ];
    const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3');
    items.forEach(([ic, n, d]) => {
      const c = el('div', 'card-item space-y-1');
      c.appendChild(el('p', 'text-sm gold', ic + ' ' + n));
      c.appendChild(el('p', 'text-[11px] text-[#9aa0b8] leading-relaxed', d));
      grid.appendChild(c);
    });
    box.appendChild(grid);
    if (!state.starBridgeRead) {
      state.starBridgeRead = true; addCoins(20); commit();
      box.appendChild(el('p', 'text-xs text-[#cbb98a]', '✦ Catatan pertama di Jembatan Bintang: +20 koin.'));
    } else {
      box.appendChild(el('p', 'text-xs text-[#cbb98a]', 'Kamu sudah pernah mencatat langit dari jembatan ini.'));
    }
    ui.modal({ title: '✨ JEMBATAN BINTANG', content: box, wide: true });
  }
  function openRareCase() {
    const state = getState();
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Lemari kaca di Galeri Atas menyimpan buku-buku langka koleksi perpustakaan. Buku-buku ini tidak dipinjamkan, tetapi boleh dibaca di tempat.'));
    [['📜', 'Catatan Langit Kuno', 'Bagan bintang tertua di perpustakaan, digambar tangan di atas kulit perkamen.'],
     ['🗺', 'Peta Bintang Pelaut', 'Peta rasi bintang yang dipakai pelaut untuk berlayar di malam hari.'],
     ['📕', 'Ensiklopedia Pertama', 'Salinan ensiklopedia cetakan awal dengan halaman bertepi emas.'],
     ['✍', 'Buku Harian Pendiri', 'Catatan pendiri kota Astravia saat memilih tempat untuk perpustakaan ini.']].forEach(([ic, n, d]) => {
      const c = el('div', 'card-item space-y-1');
      c.appendChild(el('p', 'text-sm gold', ic + ' ' + n));
      c.appendChild(el('p', 'text-[11px] text-[#9aa0b8] leading-relaxed', d));
      box.appendChild(c);
    });
    if (!state.rareCaseRead) {
      state.rareCaseRead = true; addCoins(20); commit();
      box.appendChild(el('p', 'text-xs text-[#cbb98a]', '✦ Buku langka pertama yang kamu lihat: +20 koin.'));
    } else {
      box.appendChild(el('p', 'text-xs text-[#cbb98a]', 'Kamu sudah melihat koleksi ini.'));
    }
    ui.modal({ title: '💎 LEMARI BUKU LANGKA', content: box, wide: true });
  }
  function openReadingNook() {
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Pojok Baca Atas adalah tempat paling tenang di perpustakaan. Dua kursi empuk, meja lampu, dan rak kecil berisi pilihan buku untuk dibaca santai di Galeri Atas.'));
    box.appendChild(el('p', 'text-sm gold', '✦ Tips membaca nyaman'));
    [['📖', 'Pilih buku yang membuatmu penasaran di halaman pertama.'],
     ['🤫', 'Bacalah pelan-pelan; tidak perlu cepat sampai habis.'],
     ['💡', 'Duduklah dekat lampu agar mata tidak lelah.'],
     ['✨', 'Tulis satu kalimat kesanmu setelah selesai membaca.']].forEach(([ic, t]) => {
      const c = el('div', 'card-item');
      c.appendChild(el('p', 'text-xs text-[#e8dcc0] leading-relaxed', ic + ' ' + t));
      box.appendChild(c);
    });
    box.appendChild(el('p', 'text-xs text-[#9aa0b8]', 'Rak buku ada di kedua sisi galeri. Tekan Aksi di dekat rak untuk memilih buku.'));
    ui.modal({ title: '🛋 POJOK BACA ATAS', content: box, wide: true });
  }
  function openObsDayNight() {
    const state = getState();
    const box = el('div','space-y-3');
    box.appendChild(el('p','text-sm leading-relaxed','Atur suasana observatorium. Malam membuat kubah menyala ungu. Siang membuat ruangan cerah keemasan.'));
    box.appendChild(el('p','text-sm gold','Suasana saat ini: '+((state.obsNight===false)?'☀ Siang':'🌙 Malam')));
    const row = el('div','flex gap-2 flex-wrap');
    row.appendChild(btn('☀ Mode Siang','btn-soft',()=>{ state.obsNight=false; commit(); ui.toast('Mode Siang aktif'); openObsDayNight(); }));
    row.appendChild(btn('🌙 Mode Malam','btn-gold',()=>{ state.obsNight=true; commit(); ui.toast('Mode Malam aktif'); openObsDayNight(); }));
    box.appendChild(row);
    box.appendChild(btn('📱 Buka Kamera HP','btn-gold',()=>openPhoneScope()));
    ui.modal({ title: 'SIANG / MALAM OBSERVATORIUM', content: box, wide: true });
  }

  /* ---------- Misi Jelajah Kota Aurora ---------- */
  const AURORA_MISSION_STEPS = [
    { id: 'plaza', label: 'Baca Papan Info di Grand Central Plaza', icon: '✦' },
    { id: 'skycafe', label: 'Mampir ke Kafe Langit di tepi Grand Canal', icon: '☕' },
    { id: 'snowplay', label: 'Main di Taman Salju Aurora (Central Botanical Garden)', icon: '⛄' },
    { id: 'museum', label: 'Kunjungi Aurora National Museum', icon: '🏛' },
    { id: 'academy', label: 'Masuk Aurora Grand Academy di pusat kota', icon: '🎓' }
  ];
  function auroraMission() {
    const st = getState();
    st.auroraMission = st.auroraMission || {};
    return st.auroraMission;
  }
  function auroraMissionDone() { return !!auroraMission().done; }
  function syncMissionMarker() {
    try {
      const g = ctx.world?.locations?.aurora;
      if (!g?.userData) return;
      const m = auroraMission();
      if (m.done) { g.userData.missionNext = null; return; }
      const next = AURORA_MISSION_STEPS.find((x) => !m[x.id]);
      g.userData.missionNext = next ? next.id : null;
    } catch { /* abaikan */ }
  }
  function auroraMissionStep(id) {
    const m = auroraMission();
    if (m.done || m[id]) return;
    m[id] = true; commit(); syncMissionMarker();
    const doneCount = AURORA_MISSION_STEPS.filter((x) => m[x.id]).length;
    const step = AURORA_MISSION_STEPS.find((x) => x.id === id);
    const next = AURORA_MISSION_STEPS.find((x) => !m[x.id]);
    if (next) {
      ui.toast('Misi jelajah Aurora ' + doneCount + '/5: ' + (step ? step.label : '') + ' ✓ Berikutnya: ' + next.label);
    } else {
      m.done = true; commit();
      addCoins(100);
      addAchievement('aurora_explorer', 'Menyelesaikan Misi Jelajah Kota Aurora');
      ui.toast('Misi Jelajah Kota Aurora selesai · +100 koin ✦');
    }
  }
  function openAuroraMission() {
    const m = auroraMission(); syncMissionMarker();
    addAchievement('aurora_mission_start', 'Memulai Misi Jelajah Kota Aurora');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', m.done
      ? 'Misi Jelajah Kota Aurora sudah selesai. Kamu sudah menjelajahi ibu kota 150 × 150 — dari plaza, kanal, taman, museum, hingga akademi di pusatnya.'
      : 'Jelajahi ibu kota Aurora selangkah demi selangkah. Penanda cahaya hijau melayang di tempat langkah berikutnya — ikuti tiang cahayanya dari jauh. Setiap langkah yang selesai akan tercatat di bawah.'));
    const list = el('div', 'space-y-2');
    AURORA_MISSION_STEPS.forEach((step, i) => {
      const done = m.done || m[step.id];
      const row = el('div', 'card-item flex items-center gap-3');
      row.appendChild(el('div', 'text-lg', done ? '✅' : (i + 1) + ''));
      const info = el('div', 'flex-1');
      info.appendChild(el('p', 'text-sm ' + (done ? 'gold' : ''), step.icon + ' ' + step.label));
      info.appendChild(el('p', 'text-[10px] text-[#9aa0b8]', done ? 'Selesai' : 'Belum'));
      row.appendChild(info);
      list.appendChild(row);
    });
    box.appendChild(list);
    const row = el('div', 'flex gap-2 flex-wrap');
    if (!m.done) {
      row.appendChild(btn('🧭 Ke Plaza Aurora', 'btn-gold', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(0, 42); else ui.toast('Misi dimulai dari Grand Central Plaza Aurora.'); }));
      row.appendChild(btn('🌈 Ke Kubah Polaris', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(52, -1.6); else ui.toast('Kubah Polaris ada di Central Botanical Garden, Aurora.'); }));
    }
    row.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: 'MISI JELAJAH KOTA AURORA', content: box, wide: false });
  }

  /* ---------- lift Kota Aurora: L1 (0) <-> L2 (5.2) <-> L3 (10.4) ---------- */
  let liftTrip = null; /* { phase, t, fromY, toY, fromZ, toZ } */
  const LIFT_Z = { low: 1.6, mid: -6.6 };
  function liftCabinNow() {
    const g = ctx.world?.locations?.aurora;
    return g?.userData?.liftCabin || null;
  }
  function startLift(toY, fromLabel) {
    const player = ctx.getPlayer();
    if (!player || liftTrip || ctx.loc !== 'aurora') return;
    liftTrip = { phase: 'move', t: 0, fromY: player.pos.y, toY, dur: 3.2 };
    player.locked = true;
    player.cancelWalk?.();
    const cabin = liftCabinNow();
    if (cabin) cabin.position.y = player.pos.y;
    ui.closeModal();
    ui.toast(toY > player.pos.y ? 'Lift naik… menuju ' + fromLabel : 'Lift turun… menuju ' + fromLabel);
  }
  function updateLift(dt) {
    const cabin = liftCabinNow();
    const player = ctx.getPlayer();
    if (!liftTrip) {
      /* kabin parkir di lantai pemain */
      if (cabin && player && ctx.loc === 'aurora') cabin.position.y = player.pos.y;
      return;
    }
    const tr = liftTrip;
    tr.t += dt;
    const k = Math.min(1, tr.t / tr.dur);
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const y = tr.fromY + (tr.toY - tr.fromY) * ease;
    if (cabin) cabin.position.y = y;
    if (player) {
      player.pos.y = y;
      player.group.position.copy(player.pos);
      player.grounded = true;
      player.vel.set(0, 0, 0);
      player.character.update(dt, { anim: 'idle', speed: 0 });
    }
    if (k >= 1) {
      liftTrip = null;
      if (player) {
        player.locked = false;
        player.pos.y = tr.toY;
        player.group.position.copy(player.pos);
      }
      ui.toast('Tiba di ' + (tr.toY > 8 ? 'Lantai 3 · Plaza Akademi' : tr.toY > 2 ? 'Lantai 2 · Teras Langit' : 'Lantai 1 · Plaza') + ' ✦');
      addAchievement('lift_ride', 'Naik lift Kota Aurora');
      if (tr.toY > 2 && tr.toY <= 8) auroraMissionStep('lift2');
      if (tr.toY > 8) auroraMissionStep('lift3');
    }
  }
  function openLiftPanel(kind) {
    const box = el('div', 'space-y-3');
    if (kind === 'down') {
      box.appendChild(el('p', 'text-sm leading-relaxed', 'Lift akan membawamu turun ke <b>Plaza Lantai 1</b> di depan air mancur.'));
      const row = el('div', 'flex gap-2 flex-wrap');
      row.appendChild(btn('⬇ Turun ke Lantai 1', 'btn-gold', () => startLift(AUR_LEVELS.two * 0, 'Plaza')));
      row.appendChild(btn('Batal', 'btn-soft', () => ui.closeModal()));
      box.appendChild(row);
      ui.modal({ title: 'LIFT KOTA AURORA', content: box, wide: false });
      return;
    }
    const toTop = kind === 'upTop';
    box.appendChild(el('p', 'text-sm leading-relaxed', toTop
      ? 'Lift akan membawamu naik ke <b>Lantai 3 · Plaza Akademi</b>, tepat di tengah jalan menuju Akademi Aurora yang megah di belakang sana.'
      : 'Lift akan membawamu naik ke <b>Lantai 2 · Teras Langit</b>, taman gantung selatan Kota Aurora.'));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', 'Di depan lift lantai 1 ada air mancur tiang cahaya. Akademi Aurora menunggu di lantai 3.'));
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn(toTop ? '⬆ Naik ke Lantai 3' : '⬆ Naik ke Lantai 2', 'btn-gold', () => startLift(toTop ? AUR_LEVELS.three : AUR_LEVELS.two, toTop ? 'Lantai 3' : 'Lantai 2')));
    row.appendChild(btn('Batal', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: 'LIFT KOTA AURORA', content: box, wide: false });
  }
  /* Teras Langit (L2): Kafe Langit + Taman Bermain Salju */
  function openSkyCafe() {
    auroraMissionStep('skycafe');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Selamat datang di <b>Kafe Langit Aurora</b> di tepi timur Grand Canal, di seberang hotel dan restoran legendaris kota. Duduk di meja bundar di depan kafe sambil menikmati air mancur dan perahu gondola yang lewat.'));
    const card = el('div', 'card-item');
    card.appendChild(el('p', 'gold text-sm mb-1', 'Menu hangat hari ini'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', 'Cokelat panas, teh rempah hangat, dan Galaxy Cake. Makanan tersimpan di inventaris setelah dibeli.'));
    box.appendChild(card);
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('☕ Lihat Menu Kafe', 'btn-gold', () => openCafeMenu()));
    row.appendChild(btn('⛄ Main di Taman Salju', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(34.5, 18.7); else ui.toast('Taman Salju ada di Central Botanical Garden, Aurora.'); }));
    box.appendChild(row);
    ui.modal({ title: 'KAFE LANGIT AURORA', content: box, wide: false });
  }
  function openSnowPlay() {
    auroraMissionStep('snowplay');
    const st = getState();
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Selamat datang di <b>Taman Salju Aurora</b> di sudut Central Botanical Garden. Ada manusia salju bersyal ungu, arena es biru, dan toboggan untuk bermain salju sepanjang tahun di ibu kota cahaya.'));
    const card = el('div', 'card-item');
    card.appendChild(el('p', 'gold text-sm mb-1', 'Pilih permainanmu'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', 'Lempar bola salju dengan manusia salju, main toboggan, atau masuk iglo kecil untuk berteduh dari angin.'));
    box.appendChild(card);
    const row = el('div', 'flex gap-2 flex-wrap');
    const todayKey = new Date().toDateString();
    const claimed = st.snowPlayDay === todayKey;
    row.appendChild(btn(claimed ? '⛄ Sudah bermain hari ini' : '🏂 Main Toboggan (+15 koin)', 'btn-gold', () => {
      if (st.snowPlayDay === todayKey) { ui.toast('Kamu sudah bermain hari ini. Besok lagi, ya.'); return; }
      st.snowPlayDay = todayKey; st.snowPlays = (st.snowPlays || 0) + 1; commit();
      addCoins(15);       addAchievement('snow_play', 'Bermain di Taman Salju Aurora');
      ui.toast('Kamu meluncur di toboggan · +15 koin');
      ui.closeModal();
    }));
    row.appendChild(btn('☕ Ke Kafe Langit', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(-35, 24.8); else ui.toast('Kafe Langit ada di tepi Grand Canal, Aurora.'); }));
    box.appendChild(row);
    ui.modal({ title: 'TAMAN SALJU AURORA', content: box, wide: false });
  }

  /* ---------- papan tempat ikonik Aurora (istana, museum, opera, rumah sakit, kampus) ---------- */
  const AURORA_PLACES = {
    royal: {
      title: 'ISTANA KERAJAAN AURORA', kicker: 'Royal District · utara kota',
      text: 'Istana putih-emas di ujung utara Avenida Real adalah jantung Kota Aurora. Serambi berkolom terbuka langsung ke Ruang Singgasana: takhta emas di bawah kubah biru, panji kerajaan, dan jendela tinggi yang menghadap esplanade bunga.',
      items: ['Ruang Singgasana — dapat dimasuki langsung dari serambi', 'Esplanade Kerajaan — taman upacara 45 × 20 dengan air mancur dan patung', 'Royal Council, Royal Court, Royal Treasury, Ministry, Government Offices, Diplomatic Reception, dan Royal Guard HQ di sekelilingnya'],
      tip: 'Dari depan Istana, jalan lurus ke utara melintasi esplanade menuju gerbang istana.'
    },
    museum: {
      title: 'AURORA NATIONAL MUSEUM', kicker: 'Museum & Cultural District · timur laut',
      text: 'Museum nasional Aurora adalah galeri yang bisa dimasuki. Pintu depannya selalu terbuka: di dalam ada empat pedestal pameran dengan lentera kaca, koleksi mahkota, piala, dan relik bintang, serta kubah kristal di atas atap.',
      items: ['Galeri lantai dasar — 4 pameran utama (dapat dimasuki)', 'Di sekitarnya ada 7 museum lain: Historical, Royal Art, Natural History, Archaeological Hall, Ancient Artifact Gallery, Historical Library, dan Cultural Exhibition Center'],
      tip: 'Masuk lewat pintu depan yang terbuka, lalu dekati setiap pedestal.'
    },
    opera: {
      title: 'GRAND AURORA OPERA HOUSE', kicker: 'Opera & Entertainment District · tenggara',
      text: 'Gedung opera terbesar di ibu kota: fasad neoklasik 21 × 18 dengan kubah emas-biru, dua menara sudut, dan serambi enam kolom. Di panggung utamanya tampil opera, teater (Théâtre), dan konser (Salle de Concert).',
      items: ['Grand Auditorium — opera & balet', 'Théâtre — drama dan teater klasik', 'Salle de Concert — konser orkestra Aurora', 'Di dekatnya: Aurora Cinema dan Aurora Music Academy (Conservatoire)'],
      tip: 'Poster pertunjukan malam ini terpasang di sisi serambi opera.'
    },
    hospital: {
      title: 'GRAND CENTRAL HOSPITAL', kicker: 'Hospital & Medical District · barat',
      text: 'Pusat kesehatan utama Kota Aurora di sisi barat Grand Canal. Bangunan 19 × 26 dengan kubah kaca, dua menara sudut, dan pintu darurat beratap kanopi biru di sisi selatan.',
      items: ['Instalasi Gawat Darurat (Emergences) 24 jam — sisi selatan', 'Ruang operasi, laboratorium medis, dan apotek', 'Bangsal rawat inap dengan pemandangan Grand Canal'],
      tip: 'Tekan tombol untuk memanggil perawat jaga; kamu akan dibekali pengetahuan pertolongan pertama.'
    },
    campus: {
      title: 'AURORA GRAND ACADEMY', kicker: 'Pusat kota · The Royal Institution of Knowledge',
      text: 'Akademi Agung Aurora menempati lahan 45 × 45 tepat di titik nol kota. Menara jam setinggi 34 blok berdiri di atas gerbang utama, diapit kubah-kubah biru, dan membuka ke halaman latihan serta serambi berkolom.',
      items: ['Perpustakaan multi-lantai, 10 ruang kelas, dan auditorium', 'Asrama, observatorium, rumah kaca, laboratorium, kolam renang, dan halaman latihan', 'Arsip kerajaan, ruang guru, kantor, kafetaria, dan museum akademi', 'Aula utama berkubah dengan Kubah Aurora — dapat dimasuki lewat tombol di bawah'],
      tip: 'Gunakan tombol "Masuk Aula Akademi" untuk masuk ke interior akademi.'
    }
  };
  function openAuroraPlace(kind) {
    const p = AURORA_PLACES[kind];
    if (!p) return;
    if (kind === 'museum') { auroraMissionStep('museum'); addAchievement('aurora_museum', 'Mengunjungi Aurora National Museum'); }
    if (kind === 'royal') addAchievement('aurora_royal', 'Mengunjungi Istana Kerajaan Aurora');
    if (kind === 'opera') addAchievement('aurora_opera', 'Mengunjungi Grand Aurora Opera House');
    if (kind === 'hospital') addAchievement('aurora_hospital', 'Mengunjungi Grand Central Hospital');
    if (kind === 'campus') addAchievement('aurora_campus', 'Melihat Aurora Grand Academy dari dekat');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-[10px] tracking-[0.25em] uppercase text-[#cbb98a]', p.kicker));
    box.appendChild(el('p', 'text-sm leading-relaxed', p.text));
    const list = el('div', 'space-y-2');
    p.items.forEach((it) => { const c = el('div', 'card-item'); c.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', '✦ ' + it)); list.appendChild(c); });
    box.appendChild(list);
    box.appendChild(el('p', 'text-[11px] text-[#9aa0b8] leading-relaxed', p.tip));
    const row = el('div', 'flex gap-2 flex-wrap');
    if (kind === 'campus') row.appendChild(btn('🚪 Masuk Aula Akademi', 'btn-gold', () => { auroraMissionStep('academy'); ui.closeModal(); ctx.goto('academy'); }));
    if (kind === 'museum') row.appendChild(btn('🏛 Masuk Galeri Museum', 'btn-gold', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(33.8, -57.4); }));
    if (kind === 'royal') row.appendChild(btn('👑 Ke Gerbang Istana', 'btn-gold', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(0, -44.2); }));
    row.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: p.title, content: box, wide: false });
  }

  function openAuroraAcademy() {
    auroraMissionStep('academy');
    const st = getState(); st.auroraAcademySeen = true; commit();
    addAchievement('aurora_academy', 'Mengunjungi Aurora Grand Academy di pusat kota');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Selamat datang di <b>Aurora Grand Academy — The Royal Institution of Knowledge</b>. Bangunan 45 × 45 di persis tengah ibu kota ini adalah pusat pengetahuan Kerajaan Aurora. Menara jam di atas gerbang menandai kota dari jauh.'));
    const card = el('div', 'card-item');
    card.appendChild(el('p', 'gold text-sm mb-1', 'Fasilitas akademi:'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', 'Perpustakaan multi-lantai, 10 ruang kelas, auditorium, asrama, observatorium, rumah kaca, laboratorium, kolam renang, halaman latihan, arsip, ruang guru, kantor, kafetaria, dan museum akademi. Aula utamanya dapat dimasuki: Kubah Aurora bercahaya hijau di tengah, model Balon Cuaca di sudut barat, meja belajar siswa, rak buku tinggi, dan meja guru di utara.'));
    box.appendChild(card);
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('🚪 Masuk Aula Akademi', 'btn-gold', () => { auroraMissionStep('academy'); ui.closeModal(); ctx.goto('academy'); }));
    row.appendChild(btn('🏫 Info Fasilitas', 'btn-soft', () => openAuroraPlace('campus')));
    box.appendChild(row);
    ui.modal({ title: 'AURORA GRAND ACADEMY', content: box, wide: false });
  }
  function openAuroraAcademyPolar() {
    addAchievement('academy_polar', 'Belajar cahaya kutub di ruang belajar Akademi Aurora');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Ini <b>Ruang Belajar Cahaya Kutub</b> di dalam Akademi Aurora. Kubah kecil bercahaya hijau di tengah aula adalah miniatur aurora.'));
    const card = el('div', 'card-item');
    card.appendChild(el('p', 'gold text-sm mb-1', 'Dari mana aurora berasal?'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', 'Partikel cepat dari Matahari menabrak udara di langit kutub. Tabrakan itu membuat udara menyala: hijau, biru, dan ungu. Di Astravia kamu melihat bintang jauh. Di sini kamu melihat udara kita menyala.'));
    box.appendChild(card);
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('📝 Mulai Kuis Cahaya Kutub', 'btn-gold', () => startQuiz('aurora')));
    row.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: 'RUANG BELAJAR CAHAYA KUTUB', content: box, wide: false });
  }
  function openAuroraAcademyWeather() {
    addAchievement('academy_weather', 'Belajar udara dan cuaca di Akademi Aurora');
    const r = weatherReading();
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Ini <b>Sudut Cuaca</b> di dalam Akademi Aurora. Model balon di sampingmu menunjukkan cara para penjaga cuaca membaca udara.'));
    const list = el('div', 'space-y-2');
    r.readings.forEach((x) => {
      const c = el('div', 'card-item flex flex-col gap-1');
      c.appendChild(el('p', 'text-sm gold', x.label + ': ' + x.value));
      c.appendChild(el('p', 'text-[11px] text-[#9aa0b8]', x.note));
      list.appendChild(c);
    });
    box.appendChild(list);
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('🎈 Lepaskan Balon (+25 koin)', 'btn-gold', () => {
      const st = getState(); const todayKey = new Date().toDateString();
      if (st.balloonClaimDay === todayKey) { ui.toast('Kamu sudah membaca balon hari ini. Besok lagi, ya.'); return; }
      st.balloonClaimDay = todayKey; st.balloonReads = (st.balloonReads || 0) + 1; commit();
      addCoins(25); addAchievement('balloon_read', 'Membaca suhu dan angin di Balon Cuaca Aurora');
      ui.toast('Balon terbang membaca udara · +25 koin');
      ui.closeModal();
    }));
    row.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: 'SUDUT CUACA AKADEMIA', content: box, wide: false });
  }
  function openAuroraAcademyOld_UNUSED() {
    const st = getState(); st.auroraAcademySeen = true; commit();
    addAchievement('aurora_academy', 'Mengunjungi Akademi Aurora di lantai 3');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Selamat datang di <b>Akademi Aurora</b> — bangunan terbesar di Kota Aurora, jauh lebih besar dari perpustakaan di Astravia. Di Astravia ada perpustakaan bintang. Di sini ada akademi cahaya kutub.'));
    const card = el('div', 'card-item');
    card.appendChild(el('p', 'gold text-sm mb-1', 'Apa yang dipelajari di sini?'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', 'Siswa Aurora belajar tentang udara di atas bumi: cahaya kutub, angin, awan, dan cuaca. Kubah Polaris di lantai 1 adalah tempat kuisnya. Balon Cuaca membaca suhu dan angin setiap hari.'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed mt-2', 'Menara jam di tengah akademi menyala hijau di malam hari, menandai kota bertingkat ini dari jauh.'));
    box.appendChild(card);
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('📝 Kuis Cahaya Kutub', 'btn-gold', () => startQuiz('aurora')));
    row.appendChild(btn('⬇ Turun Lift ke Plaza', 'btn-soft', () => startLift(0, 'Plaza')));
    box.appendChild(row);
    ui.modal({ title: 'AKADEMIA AURORA', content: box, wide: false });
  }

  /* ---------- train travel: Stasiun Astravia <-> Kota Aurora ---------- */
  const TRAIN_ROUTES = {
    station: { to: 'aurora', toName: 'Kota Aurora', price: 30, platform: 'Peron 1', train: 'Astravia Express beda kota' },
    aurora: { to: 'station', toName: 'Kota Astravia', price: 30, platform: 'Peron Aurora', train: 'Aurora Express pulang' }
  };
  let trainTrip = null; /* { phase, t, train, from, to, player, ... } */
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function openAuroraInfo() {
    auroraMissionStep('plaza');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Selamat datang di <b>AURORA — The Grand Capital of Eternal Light</b>. Ibu kota kerajaan seluas 150 × 150 blok ini berpusat pada <b>Aurora Grand Academy</b> di titik nol, dengan Grand Central Plaza dan air mancur bintang di selatannya. Astravia berpusat pada astronomi; Aurora berpusat pada cahaya, pengetahuan, dan seni.'));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', '<b>Royal District</b> (utara): Istana Kerajaan yang bisa dimasuki dan tujuh gedung pemerintahan. <b>Museum District</b> (timur laut): 8 museum, termasuk Aurora National Museum yang bisa dimasuki. <b>Commercial District</b> (barat daya): butik, perhiasan, toko roti, pakaian, barang antik, buku, bunga, kelontong, teh, dan arcade belanja. <b>Opera District</b> (tenggara): Grand Aurora Opera House, bioskop, dan akademi musik.'));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', '<b>Grand Canal</b> membelah barat kota dengan gondola dan jembatan; di tepinya berdiri Aurora Grand Hotel, Le Grand Restaurant, dan Kafe Langit. <b>Hospital District</b> ada di barat, <b>Central Botanical Garden</b> dengan Crystal Conservatory, danau, Taman Salju, dan Balon Cuaca ada di timur, serta <b>Residential District</b> dan <b>Gare d’Aurora</b> di tepi selatan. Tirai aurora bergelombang di langit utara.'));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', 'Naik <b>Aurora Express</b> dari Gare d’Aurora (selatan) untuk kembali ke Kota Astravia. Tiket 30 koin.'));
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('🧭 Ke Air Mancur Plaza', 'btn-gold', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(0, 42); else ui.toast('Grand Central Plaza ada di selatan akademi, Aurora.'); }));
    row.appendChild(btn('🚆 Ke Stasiun Aurora', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(0, 64.6); else ui.toast('Gare d’Aurora ada di sisi selatan kota.'); }));
    box.appendChild(row);
    ui.modal({ title: 'AURORA · THE GRAND CAPITAL OF ETERNAL LIGHT', content: box, wide: false });
  }

  /* Balon Cuaca: kegiatan membaca suhu dan angin di Kota Aurora */
  const WEATHER_PICKS = ['🌡 Suhu', '💨 Angin', '🌧 Hujan salju'];
  function weatherReading() {
    const st = getState();
    const seed = Math.floor(Date.now() / (6 * 60 * 1000));
    const rnd = (n) => { const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    const temp = Math.round(-22 + rnd(1) * 16);
    const windDir = ['utara', 'timur laut', 'timur', 'tenggara'][Math.floor(rnd(2) * 4)];
    const windSpeed = Math.round(6 + rnd(3) * 22);
    const humidity = Math.round(45 + rnd(4) * 45);
    const skyIdx = Math.floor(rnd(5) * 3);
    const sky = ['Langit cerah, aurora terlihat jelas', 'Awan tipis, aurora samar', 'Mendung, aurora tertutup'][skyIdx];
    const readings = [
      { label: 'Suhu', value: temp + ' °C', note: temp <= -18 ? 'Sangat dingin. Pakai sarung tangan dan syal.' : temp <= -10 ? 'Dingin. Jaket tebal wajib.' : 'Cukup dingin untuk kota kutub.' },
      { label: 'Angin', value: windSpeed + ' km/jam dari ' + windDir, note: windSpeed >= 22 ? 'Angin kencang. Balon bergoyang kuat.' : windSpeed >= 12 ? 'Angin sedang. Balon stabil.' : 'Angin pelan. Balon tenang.' },
      { label: 'Kelembapan udara', value: humidity + ' %', note: humidity >= 70 ? 'Udara lembap. Salju mudah turun.' : 'Udara kering khas kutub.' },
      { label: 'Langit', value: sky, note: skyIdx === 0 ? 'Malam yang baik untuk melihat tirai aurora.' : skyIdx === 1 ? 'Aurora masih bisa terlihat di sela awan.' : 'Tunggu malam cerah berikutnya.' }
    ];
    return { readings, skyIdx, temp, windSpeed };
  }
  function openAuroraBalloon() {
    const st = getState();
    const r = weatherReading();
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Balon Cuaca naik ke langit dan membaca udara di atas Kota Aurora. Ini kegiatan kedua di Aurora, selain kuis di Kubah Polaris.'));
    const list = el('div', 'space-y-2');
    r.readings.forEach((x) => {
      const c = el('div', 'card-item flex flex-col gap-1');
      c.appendChild(el('p', 'text-sm gold', x.label + ': ' + x.value));
      c.appendChild(el('p', 'text-[11px] text-[#9aa0b8]', x.note));
      list.appendChild(c);
    });
    box.appendChild(list);
    const row = el('div', 'flex gap-2 flex-wrap');
    const todayKey = new Date().toDateString();
    const claimed = st.balloonClaimDay === todayKey;
    row.appendChild(btn(claimed ? '🎈 Balon sudah dibaca hari ini' : '🎈 Lepaskan Balon (+25 koin)', 'btn-gold', () => {
      if (st.balloonClaimDay === todayKey) { ui.toast('Kamu sudah membaca balon hari ini. Besok lagi, ya.'); return; }
      st.balloonClaimDay = todayKey; st.balloonReads = (st.balloonReads || 0) + 1; commit();
      addCoins(25); addAchievement('balloon_read', 'Membaca suhu dan angin di Balon Cuaca Aurora');
      ui.toast('Balon terbang membaca udara · +25 koin');
      ui.closeModal();
    }));
    row.appendChild(btn('🌈 Ke Kubah Polaris', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(52, -1.6); else ui.toast('Kubah Polaris ada di Central Botanical Garden, Aurora.'); }));
    box.appendChild(row);
    ui.modal({ title: 'BALON CUACA AURORA', content: box, wide: false });
    const pick = WEATHER_PICKS[Math.floor(Math.random() * WEATHER_PICKS.length)];
    setTimeout(() => ui.toast('Balon mengirim bacaan: ' + r.readings[0].label + ' ' + r.readings[0].value + ' ✦'), 600);
  }

  function openAuroraPolar() {
    const st = getState(); st.auroraDomeSeen = true; commit();
    addAchievement('aurora_dome', 'Mengunjungi Kubah Polaris di Kota Aurora');
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Selamat datang di <b>Kubah Polaris — Crystal Conservatory</b>, rumah kaca kaca-biru di jantung Central Botanical Garden. Tempat ini adalah pusat belajar cahaya kutub, udara, dan tanaman langka Aurora; kubah kristalnya bersinar seperti aurora di antara bunga dan danau.'));
    const card = el('div', 'card-item');
    card.appendChild(el('p', 'gold text-sm mb-1', 'Apa itu aurora?'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed', 'Cahaya aurora lahir saat partikel cepat dari Matahari menabrak udara di langit kutub. Tabrakan itu membuat udara menyala: hijau, biru, dan ungu. Di Astravia kamu melihat bintang. Di Aurora kamu melihat udara menyala.'));
    card.appendChild(el('p', 'text-xs text-[#eae4d4] leading-relaxed mt-2', 'Balon cuaca di utara taman membantu membaca suhu dan angin. Kubah kaca ini menyalakan cahaya hijau sebagai tanda kota cahaya.'));
    box.appendChild(card);
    const row = el('div', 'flex gap-2 flex-wrap');
    const done = (st.quizDone || []).includes('aurora');
    row.appendChild(btn(done ? '🌈 Lihat Tirai Aurora' : '📝 Mulai Kuis Cahaya Kutub', 'btn-gold', () => { if (done) { ui.toast('Tirai aurora bergelombang di utara ✦'); } else { startQuiz('aurora'); } }));
    row.appendChild(btn('🎈 Ke Balon Cuaca', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(39.5, 10.4); else ui.toast('Balon Cuaca ada di Central Botanical Garden, Aurora.'); }));
    row.appendChild(btn('🚆 Ke Stasiun Aurora', 'btn-soft', () => { ui.closeModal(); if (ctx.loc === 'aurora') ctx.getPlayer()?.walkTo?.(0, 64.6); else ui.toast('Gare d’Aurora ada di sisi selatan kota.'); }));
    box.appendChild(row);
    ui.modal({ title: 'KUBAH POLARIS · CRYSTAL CONSERVATORY', content: box, wide: false });
  }

  function openTrainPanel() {
    const loc = ctx.loc || 'station';
    const route = TRAIN_ROUTES[loc];
    if (!route) { ui.toast('Kereta belum tersedia di sini.'); return; }
    const st = getState();
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', `Kereta berangkat dari <b>${route.platform}</b> menuju <b>${route.toName}</b>. Perjalanan memakan waktu sekitar 8 detik di dalam kereta.`));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', `Harga tiket: <b class="gold">${route.price} koin</b>. Koinmu saat ini: <b>${st.coins}</b>. Kota lain sedang disiapkan dan akan segera hadir.`));
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn(`🎫 Beli Tiket (${route.price} koin)`, 'btn-gold', () => {
      if (!spendCoins(route.price)) { ui.toast('Koin tidak cukup. Tiket 30 koin — bekerja shift dulu, yuk.'); return; }
      st.lastTicket = { to: route.to, price: route.price, at: Date.now() }; commit();
      ui.closeModal();
      ui.toast(`Tiket ke ${route.toName} dibeli ✦`);
      addAchievement('train_ticket', 'Membeli tiket kereta ke ' + route.toName);
      startTrainTrip(route.to);
    }));
    row.appendChild(btn('Batal', 'btn-soft', () => { ui.closeModal(); }));
    box.appendChild(row);
    ui.modal({ title: 'TIKET KERETA', content: box, wide: false });
  }

  function startTrainTrip(to) {
    const player = ctx.getPlayer();
    if (!player || trainTrip) return;
    const fromLoc = ctx.loc || 'station';
    const stationGrp = fromLoc === 'aurora' ? ctx.world.locations.aurora : ctx.world.locations.station;
    const train = stationGrp && stationGrp.userData.train;
    if (!train) { ui.toast('Kereta tidak ditemukan.'); return; }
    player.locked = true;
    player.cancelWalk?.();
    const board = fromLoc === 'aurora' ? new THREE.Vector3(0, 0, 65.3) : new THREE.Vector3(0, 0, -7.6);
    const rideZ = fromLoc === 'aurora' ? 67.6 : -9.5;
    trainTrip = { phase: 'toTrain', t: 0, train, from: fromLoc, to, board, rideZ, savedPos: player.pos.clone(), savedFacing: player.facing };
    ui.toast('Naik ke kereta di peron…');
  }

  function finishTrainTrip() {
    const tr = trainTrip; trainTrip = null;
    if (!tr) return;
    const player = ctx.getPlayer();
    if (player) { player.locked = false; }
    try { tr.train.position.x = tr.from === 'aurora' ? -2 : 0; } catch { /* ignore */ }
    ctx.goto(tr.to);
    const destName = tr.to === 'aurora' ? 'Kota Aurora' : 'Kota Astravia';
    setTimeout(() => {
      ui.toast(`Selamat datang di ${destName} ✦`);
      const st = getState();
      if (!st.visitedAurora && tr.to === 'aurora') { st.visitedAurora = true; commit(); }
      addAchievement(tr.to === 'aurora' ? 'first_train_aurora' : 'train_back_home', tr.to === 'aurora' ? 'Naik kereta pertama ke Kota Aurora' : 'Kembali ke Kota Astravia dengan kereta');
    }, 900);
  }

  function updateTrainTrip(dt) {
    if (!trainTrip) return;
    const tr = trainTrip;
    const player = ctx.getPlayer();
    if (!player) { trainTrip = null; return; }
    tr.t += dt;
    if (tr.phase === 'toTrain') {
      const target = tr.board || new THREE.Vector3(0, 0, -7.6);
      const d = target.clone().sub(player.pos); d.y = 0;
      const dist = d.length();
      if (dist > 0.15) {
        const step = Math.min(dist, dt * 2.6);
        d.normalize().multiplyScalar(step);
        player.pos.add(d);
        player.facing = Math.atan2(d.x, d.z);
        player.group.position.copy(player.pos);
        player.group.rotation.y = player.facing;
        player.character.update(dt, { anim: 'walk', speed: 2.6 });
      }
      if (dist <= 0.25 || tr.t > 20) {
        player.pos.copy(target);
        player.group.position.copy(target);
        tr.phase = 'board'; tr.t = 0;
        ui.closeDialog(); ui.closeModal();
        ui.toast('Kereta berangkat! Selamat jalan ✦');
      }
    } else if (tr.phase === 'board') {
      /* kereta meluncur ke timur (rel sepanjang x), pemain ikut di dalam */
      const train = tr.train;
      train.position.x += dt * 26;
      player.pos.x = train.position.x + 2;
      player.pos.z = tr.rideZ ?? -9.5;
      player.pos.y = 0;
      player.group.position.copy(player.pos);
      player.faceTarget = Math.PI / 2;
      player.character.update(dt, { anim: 'idle', speed: 0 });
      if (tr.t > 2.4) { tr.phase = 'ride'; tr.t = 0; }
    } else if (tr.phase === 'ride') {
      if (tr.t > 2.6) { tr.phase = 'arrive'; tr.t = 0; }
    } else if (tr.phase === 'arrive') {
      /* kereta tiba di tujuan (dibiarkan parkir di rel tujuan) */
      finishTrainTrip();
    }
  }

  function openDialog(key) {
    const d = NPC_TEXT[key];
    if (d) ui.dialog(d);
  }

  /* ---------- market: bahan dapur ---------- */
  function openMarket(seller = 'all') {
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Nebula Market menjual aneka bahan dapur segar dari tiga penjual. Pilih bahan, lalu tekan Beli. Bahan yang sudah dibeli tersimpan di tas dan tampil di panel Inventaris.'));
    const head = el('p', 'text-xs text-[#cbb98a]');
    const tabs = el('div', 'flex gap-2 flex-wrap');
    const list = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[46vh] overflow-y-auto pr-1');
    let tab = seller || 'all';
    const draw = () => {
      tabs.innerHTML = ''; list.innerHTML = '';
      const st = getState(); st.kitchenItems = st.kitchenItems || [];
      [['all', 'Semua Bahan'], ['sayur', '🥬 Sayur & Buah'], ['bumbu', '🧄 Bumbu Dapur'], ['sembako', '🍚 Sembako']].forEach(([id, label]) => {
        tabs.appendChild(btn(label, 'chip' + (tab === id ? ' active' : ''), () => { tab = id; draw(); }));
      });
      head.textContent = `Koinmu: ${st.coins} · Bahan dapur di tas: ${st.kitchenItems.length} · Harga dalam koin`;
      const items = tab === 'all' ? MARKET_GOODS : MARKET_GOODS.filter((m) => m.seller === tab);
      items.forEach((item) => {
        const info0 = MARKET_SELLERS[item.seller];
        const card = el('div', 'card-item flex items-center gap-3');
        card.appendChild(el('div', 'text-2xl gold', item.icon));
        const info = el('div', 'flex-1 min-w-0');
        info.appendChild(el('p', 'text-sm', item.name));
        info.appendChild(el('p', 'text-[10px] text-[#9aa0b8]', `${info0.stall} · ${info0.name} · ${item.price} koin`));
        card.appendChild(info);
        card.appendChild(btn('Beli', 'btn-gold text-[11px] py-2 px-4', () => {
          const s = getState(); s.kitchenItems = s.kitchenItems || [];
          if (!spendCoinsLocal(item.price)) { ui.toast('Koin tidak cukup. Coba bekerja shift di café atau mall dulu.'); return; }
          s.kitchenItems.push({ id: item.id, name: item.name, icon: item.icon, seller: item.seller, at: Date.now() });
          commit();
          addAchievement('market_buy', 'Membeli bahan dapur di Nebula Market');
          ui.toast(`${item.name} dibeli · masuk tas bahan dapur`);
          draw();
        }));
        list.appendChild(card);
      });
      box.appendChild(list);
    };
    box.appendChild(head); box.appendChild(tabs);
    draw();
    ui.modal({ title: 'NEBULA MARKET · BAHAN DAPUR', content: box, wide: true });
  }
  function openMarketSeller(seller) { openDialog('market_' + seller); }

  /* ---------- mosque interior panels ---------- */
  function openMosquePray() {
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Kamu duduk di saf barisan tengah, menghadap mihrab. Lampu gantung berkilau pelan. Ruang ini dibuat untuk salat dan tafakur yang tenang.'));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', 'Mihrab menandai arah kiblat. Mimbar di sisinya dipakai untuk khotbah Jumat. Karpet saf yang rapi membantu barisan tetap lurus dan nyaman. Tempat wudu ada di halaman luar, jadi sajadah di sini tetap kering.'));
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('Selesai - Terima kasih', 'btn-gold', () => {
      const st = getState();
      st.mosquePrayed = true; addCoins(10); commit();
      addAchievement('mosque_pray', 'Berdoa di Masjid Al-Astra');
      ui.closeModal(); ui.toast('Semoga harimu tenang. +10 koin');
    }));
    row.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: 'RUANG SALAT - MASJID AL-ASTRA', content: box, wide: false });
  }
  function openMosqueWudu() {
    const box = el('div', 'space-y-3');
    box.appendChild(el('p', 'text-sm leading-relaxed', 'Tempat wudu berada di luar ruang salat, di halaman selatan Masjid Al-Astra. Ada bak marmer dengan empat keran air mengalir, lantai keramik anti-slip, bangku kayu, dan atap kanopi. Karena wudu dilakukan di luar, sajadah di dalam masjid tetap kering.'));
    box.appendChild(el('p', 'text-xs text-[#9aa0b8] leading-relaxed', 'Setelah wudu, bilas kaki di saluran air di tepi depan, lalu masuk ke ruang salat lewat pintu utama yang menghadap plaza.'));
    const row = el('div', 'flex gap-2 flex-wrap');
    row.appendChild(btn('Selesai Wudu', 'btn-gold', () => { ui.closeModal(); ui.toast('Sudah wudu. Silakan masuk ke ruang salat. Sajadah tetap kering.'); }));
    row.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
    box.appendChild(row);
    ui.modal({ title: 'TEMPAT WUDU', content: box, wide: false });
  }
  const QURAN_SURAH = [
    { no: 1, name: 'Al-Fatihah', arti: 'Pembukaan', ayat: [
      ['بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.'],
      ['الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'Segala puji bagi Allah, Tuhan seluruh alam.'],
      ['الرَّحْمَٰنِ الرَّحِيمِ', 'Yang Maha Pengasih lagi Maha Penyayang.'],
      ['مَالِكِ يَوْمِ الدِّينِ', 'Pemilik hari pembalasan.'],
      ['إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', 'Hanya kepada-Mu kami menyembah dan hanya kepada-Mu kami memohon pertolongan.'],
      ['اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', 'Tunjukilah kami jalan yang lurus.'],
      ['صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', '(Yaitu) jalan orang-orang yang telah Engkau beri nikmat kepada mereka; bukan (jalan) mereka yang dimurkai, dan bukan (pula jalan) mereka yang sesat.']
    ]},
    { no: 108, name: 'Al-Kautsar', arti: 'Nikmat yang Banyak', ayat: [
      ['إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ', 'Sungguh, Kami telah memberimu (Muhammad) nikmat yang banyak.'],
      ['فَصَلِّ لِرَبِّكَ وَانْحَرْ', 'Maka laksanakanlah shalat karena Tuhanmu, dan berkurbanlah.'],
      ['إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ', 'Sesungguhnya orang-orang yang membencimu dialah yang terputus (dari rahmat).']
    ]},
    { no: 112, name: 'Al-Ikhlas', arti: 'Ikhlas', ayat: [
      ['قُلْ هُوَ اللَّهُ أَحَدٌ', 'Katakanlah, "Dialah Allah, Yang Maha Esa."'],
      ['اللَّهُ الصَّمَدُ', 'Allah adalah Tuhan yang bergantung kepada-Nya segala sesuatu.'],
      ['لَمْ يَلِدْ وَلَمْ يُولَدْ', 'Dia tidak beranak dan tidak pula diperanakkan.'],
      ['وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ', 'Dan tidak ada seorang pun yang setara dengan Dia.']
    ]},
    { no: 113, name: 'Al-Falaq', arti: 'Waktu Subuh', ayat: [
      ['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', 'Katakanlah, "Aku berlindung kepada Tuhan yang menguasai waktu subuh."'],
      ['مِنْ شَرِّ مَا خَلَقَ', 'Dari kejahatan makhluk yang Dia ciptakan.'],
      ['وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ', 'Dan dari kejahatan malam apabila telah gelap gulita.'],
      ['وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', 'Dan dari kejahatan perempuan-perempuan tukang sihir yang menghembus pada buhul-buhul (talinya).'],
      ['وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ', 'Dan dari kejahatan orang yang dengki apabila dia dengki.']
    ]},
    { no: 114, name: 'An-Nas', arti: 'Manusia', ayat: [
      ['قُلْ أَعُوذُ بِرَبِّ النَّاسِ', 'Katakanlah, "Aku berlindung kepada Tuhannya manusia."'],
      ['مَلِكِ النَّاسِ', 'Raja manusia.'],
      ['إِلَٰهِ النَّاسِ', 'Sembahan manusia.'],
      ['مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', 'Dari kejahatan (bisikan) setan yang biasa bersembunyi.'],
      ['الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ', 'Yang membisikkan (kejahatan) ke dalam dada manusia.'],
      ['مِنَ الْجِنَّةِ وَالنَّاسِ', 'Dari (golongan) jin dan manusia.']
    ]},
    { no: 103, name: "Al-'Asr", arti: 'Masa', ayat: [
      ['وَالْعَصْرِ', 'Demi masa.'],
      ['إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ', 'Sungguh, manusia berada dalam kerugian.'],
      ['إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ', 'Kecuali orang-orang yang beriman dan mengerjakan amal saleh serta saling menasihati untuk kebenaran dan saling menasihati untuk kesabaran.']
    ]},
    { no: 110, name: 'An-Nasr', arti: 'Pertolongan', ayat: [
      ['إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ', 'Apabila telah datang pertolongan Allah dan kemenangan.'],
      ['وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا', 'Dan engkau melihat manusia masuk ke dalam agama Allah berbondong-bondong.'],
      ['فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا', 'Maka bertasbihlah dengan memuji Tuhanmu dan mohonlah ampun kepada-Nya. Sungguh, Dia Maha Penerima tobat.']
    ]},
    { no: 109, name: 'Al-Kafirun', arti: 'Orang-Orang Kafir', ayat: [
      ['قُلْ يَا أَيُّهَا الْكَافِرُونَ', 'Katakanlah, "Wahai orang-orang kafir!"'],
      ['لَا أَعْبُدُ مَا تَعْبُدُونَ', 'Aku tidak akan menyembah apa yang kamu sembah.'],
      ['وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ', 'Dan kamu bukan penyembah apa yang aku sembah.'],
      ['وَلَا أَنَا عَابِدٌ مَا عَبَدْتُمْ', 'Dan aku bukan penyembah apa yang kamu sembah.'],
      ['وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ', 'Dan kamu bukan penyembah apa yang aku sembah.'],
      ['لَكُمْ دِينُكُمْ وَلِيَ دِينِ', 'Untukmu agamamu, dan untukku agamaku.']
    ]}
  ];
  /* global ayah number of the first ayah of each surah (AlQuran Cloud CDN) */
  const QURAN_OFFSET = { 1: 1, 103: 6177, 108: 6205, 109: 6208, 110: 6214, 112: 6222, 113: 6226, 114: 6231 };
  let quranAudio = null;
  let quranTimer = null;
  function stopQuranAudio() {
    if (quranTimer) { clearTimeout(quranTimer); quranTimer = null; }
    if (quranAudio) {
      try { quranAudio.pause(); quranAudio.removeAttribute('src'); quranAudio.load(); } catch (e) {}
      quranAudio = null;
    }
  }
  /* Tiga rak penuh Al-Qur'an. Setiap mushaf di rak punya nomor, sampul, dan surat yang bisa dibaca. */
  const QURAN_RACKS = {
    east: { name: 'Rak Timur', colors: ['Hijau Zamrud', 'Hijau Tua', 'Teal Laut', 'Biru Malam', 'Biru Royal', 'Merah Marun', 'Merah Delima', 'Emas Klasik', 'Nila Gelap', 'Hijau Daun', 'Hijau Pinus', 'Emas Tua'] },
    west: { name: 'Rak Barat', colors: ['Emas Klasik', 'Hijau Zamrud', 'Nila Gelap', 'Merah Marun', 'Teal Laut', 'Hijau Daun', 'Biru Royal', 'Emas Tua', 'Hijau Tua', 'Merah Delima', 'Biru Malam', 'Hijau Pinus'] },
    south: { name: 'Rak Selatan', colors: ['Biru Malam', 'Hijau Pinus', 'Merah Delima', 'Hijau Zamrud', 'Emas Tua', 'Teal Laut', 'Nila Gelap', 'Hijau Daun', 'Merah Marun', 'Biru Royal', 'Hijau Tua', 'Emas Klasik'] }
  };
  const QURANS_PER_RACK = 40;
  function quranRackCopies(rack) {
    const rk = QURAN_RACKS[rack] || QURAN_RACKS.east;
    const out = [];
    for (let i = 0; i < QURANS_PER_RACK; i++) {
      out.push({
        no: i + 1,
        label: 'Mushaf ' + String(i + 1).padStart(2, '0'),
        cover: rk.colors[i % rk.colors.length],
        surah: i % QURAN_SURAH.length,
        juz: 1 + (i % 30)
      });
    }
    return out;
  }
  function openMosqueBooks(rack = 'east') {
    if (!QURAN_RACKS[rack]) rack = 'east';
    const rk = QURAN_RACKS[rack];
    const copies = quranRackCopies(rack);
    const state0 = getState();
    state0.quranRead = state0.quranRead || [];
    let current = -1; /* -1 = daftar mushaf di rak, >= 0 = membaca mushaf */
    const box = el('div', 'space-y-3');
    const draw = () => {
      stopQuranAudio();
      box.innerHTML = '';
      const st = getState();
      st.quranRead = st.quranRead || [];
      if (current < 0) {
        box.appendChild(el('p', 'text-sm leading-relaxed', `${rk.name} penuh dengan Al-Qur\u2019an. Setiap mushaf di rak ini bisa dibaca. Pilih satu mushaf, lalu baca suratnya dengan tenang di tempat.`));
        box.appendChild(el('p', 'text-xs text-[#9aa0b8]', `Mushaf di ${rk.name}: ${copies.length} · Surat yang sudah dibaca: ${st.quranRead.length}/${QURAN_SURAH.length}`));
        const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[48vh] overflow-y-auto pr-1');
        copies.forEach((copy, i) => {
          const s = QURAN_SURAH[copy.surah];
          const read = st.quranRead.includes(s.no);
          const card = el('div', 'card-item flex items-center gap-3');
          const info = el('div', 'flex-1 min-w-0');
          info.appendChild(el('p', 'text-sm gold', `${copy.label} · ${copy.cover}`));
          info.appendChild(el('p', 'text-[11px] text-[#9aa0b8]', `Surat ${s.no}. ${s.name} · Juz ${copy.juz}${read ? ' · Sudah dibaca ✓' : ''}`));
          card.appendChild(info);
          card.appendChild(btn(read ? 'Baca Lagi' : 'Baca', 'btn-gold text-[11px] py-2 px-4', () => { current = i; draw(); }));
          card.appendChild(btn('Flipbook', 'btn-soft text-[11px] py-2 px-3', () => openQuranFlipbook(s)));
          grid.appendChild(card);
        });
        box.appendChild(grid);
        const rackRow = el('div', 'flex gap-2 flex-wrap justify-center');
        Object.keys(QURAN_RACKS).forEach((id) => {
          if (id !== rack) rackRow.appendChild(btn('Pindah ke ' + QURAN_RACKS[id].name, 'btn-soft text-[11px]', () => openMosqueBooks(id)));
        });
        box.appendChild(rackRow);
      } else {
        const copy = copies[current];
        const s = QURAN_SURAH[copy.surah];
        const read = st.quranRead.includes(s.no);
        box.appendChild(el('p', 'text-xs text-[#cbb98a] text-center', `${rk.name} · ${copy.label} · Sampul ${copy.cover} · Juz ${copy.juz}`));
        box.appendChild(el('p', 'title-font text-lg gold text-center', `Surat ${s.no}. ${s.name}`));
        box.appendChild(el('p', 'text-xs text-[#9aa0b8] text-center', s.arti + ' · ' + s.ayat.length + ' ayat'));
        const audioRow = el('div', 'flex items-center justify-center gap-2 flex-wrap');
        const flipBtn = btn('📖 Buka Flipbook', 'btn-soft', () => openQuranFlipbook(s));
        audioRow.appendChild(flipBtn);
        const audioStatus = el('span', 'text-xs text-[#9aa0b8]', 'Suara: Misyari Rasyid Al-Afasy');
        const playBtn = btn('▶ Putar Suara', 'btn-gold', () => {
          stopQuranAudio();
          const startNum = QURAN_OFFSET[s.no];
          if (!startNum) { audioStatus.textContent = 'Suara untuk surat ini belum ada.'; return; }
          let idx = 0;
          const nextAyah = () => {
            if (idx >= s.ayat.length) {
              audioStatus.textContent = 'Selesai. Kamu sudah mendengarkan surat ini sampai habis.';
              playBtn.textContent = '▶ Putar Lagi';
              return;
            }
            const url = 'https://cdn.islamic.network/quran/audio/64/ar.alafasy/' + (startNum + idx) + '.mp3';
            quranAudio = new Audio(url);
            quranAudio.preload = 'auto';
            audioStatus.textContent = 'Memutar suara… ayat ' + (idx + 1) + '/' + s.ayat.length;
            quranAudio.play().catch(() => { audioStatus.textContent = 'Suara tidak bisa diputar. Periksa internet kamu, lalu coba lagi.'; });
            quranAudio.addEventListener('ended', () => { idx++; quranTimer = setTimeout(nextAyah, 450); });
            quranAudio.addEventListener('error', () => { audioStatus.textContent = 'Suara tidak bisa diputar. Periksa internet kamu, lalu coba lagi.'; });
          };
          nextAyah();
        });
        const stopBtn = btn('⏹ Berhenti', 'btn-soft', () => {
          stopQuranAudio();
          audioStatus.textContent = 'Suara berhenti.';
          playBtn.textContent = '▶ Putar Suara';
        });
        audioRow.appendChild(playBtn);
        audioRow.appendChild(stopBtn);
        audioRow.appendChild(audioStatus);
        box.appendChild(audioRow);
        const pages = el('div', 'space-y-3 rounded-xl border border-[#e8c46a]/25 bg-[#f7f1e4] p-4 max-h-[46vh] overflow-y-auto');
        s.ayat.forEach(([ar, id], i) => {
          const row = el('div', 'space-y-1');
          const arP = el('p', 'text-lg leading-relaxed text-[#1b2340] text-right', ar + ' (' + (i + 1) + ')');
          arP.style.direction = 'rtl';
          row.appendChild(arP);
          row.appendChild(el('p', 'text-xs leading-relaxed text-[#5a4a6b] border-t border-[#c9a24b]/30 pt-1', id));
          pages.appendChild(row);
        });
        box.appendChild(pages);
        box.appendChild(el('p', 'text-[11px] text-[#9aa0b8] text-center', 'Teks Arab dengan terjemahan Bahasa Indonesia. Gulir ke bawah untuk ayat berikutnya.'));
        const row = el('div', 'flex gap-2 flex-wrap justify-center');
        row.appendChild(btn('← Daftar Mushaf', 'btn-soft', () => { current = -1; draw(); }));
        if (!read) {
          row.appendChild(btn('Selesai Membaca ✓', 'btn-gold', () => {
            const st2 = getState();
            st2.quranRead = st2.quranRead || [];
            if (!st2.quranRead.includes(s.no)) {
              st2.quranRead.push(s.no); addCoins(10); commit();
              addAchievement('quran_read', 'Membaca Al-Qur\u2019an di Masjid Al-Astra');
              ui.toast(`Surat ${s.name} selesai dibaca. +10 koin`);
            }
            current = -1; draw();
          }));
        }
        if (current < copies.length - 1) {
          row.appendChild(btn('Mushaf Berikutnya →', 'btn-gold', () => { current++; draw(); }));
        } else {
          row.appendChild(btn('Kembali ke Daftar Mushaf', 'btn-gold', () => { current = -1; draw(); }));
        }
        box.appendChild(row);
      }
      const foot = el('div', 'flex gap-2');
      foot.appendChild(btn('Tutup', 'btn-soft', () => ui.closeModal()));
      box.appendChild(foot);
    };
    draw();
    ui.modal({ title: 'AL-QUR\u2019AN — ' + rk.name.toUpperCase(), content: box, wide: true });
  }
  let _library = ctx.library || null;
  function setLibrary(l) { _library = l; }
  function openQuranFlipbook(s) {
    stopQuranAudio();
    const lib = _library || ctx.library || window.__ASTRAVIA?.library;
    if (!lib) { ui.toast('Flipbook belum siap. Coba lagi sebentar.'); return; }
    ui.closeModal();
    const pages = [{ kind: 'cover', icon: '☪', title: 'Al-Qur\u2019an', text: `Surat ${s.no}. ${s.name} — ${s.arti}` }];
    s.ayat.forEach(([ar, id], i) => {
      pages.push({ kind: 'quran', title: `Ayat ${i + 1}`, ar, text: id });
    });
    pages.push({ kind: 'backcover', icon: '☪', title: 'Selesai Membaca', text: `Kamu sudah membaca Surat ${s.name}.` });
    const st = getState();
    st.quranRead = st.quranRead || [];
    if (!st.quranRead.includes(s.no)) {
      st.quranRead.push(s.no); addCoins(10); commit();
      addAchievement('quran_read', 'Membaca Al-Qur\u2019an di Masjid Al-Astra');
    }
    lib.openBook({ loc: 'quran', pages, title: `Al-Qur\u2019an — ${s.name}`, sub: 'Masjid Al-Astra', icon: '☪' });
    const p = ctx.getPlayer?.() || window.__ASTRAVIA?.player;
    if (p) { p.locked = true; p.play('sit', 3600); }
  }

  /* ---------- moon ---------- */
  function plantFlag() {
    const state = getState();
    if (state.flagPlanted) {
      ui.dialog({ who: 'Bendera ASTRAVIA', sub: 'Moonwalk Station', icon: '⚑', body: 'Bendera ASTRAVIA sudah berkibar di permukaan bulan. Kamu pernah menandai kehadiranmu di sini.', actions: [{ label: 'Tutup', primary: true, onClick: () => ui.closeDialog() }] });
      return;
    }
    state.flagPlanted = true; addCoins(25); commit();
    addAchievement('flag', 'Menanam bendera ASTRAVIA di Bulan');
    ui.toast('Bendera ASTRAVIA berkibar! +25 koin');
  }
  function collectMeteor(i) {
    const state = getState();
    state.meteorFound = state.meteorFound || [];
    if (state.meteorFound.includes(i)) {
      ui.dialog({ who: METEOR_CARDS[i].name, sub: 'Kartu Pengetahuan', icon: '☄', body: METEOR_CARDS[i].fact, actions: [{ label: 'Tutup', primary: true, onClick: () => ui.closeDialog() }] });
      return;
    }
    state.meteorFound.push(i);
    addCoins(15); commit();
    const rock = ctx.world.locations.moon.userData.meteors[i];
    if (rock) { rock.visible = false; }
    ui.dialog({
      who: 'Kartu Terbuka: ' + METEOR_CARDS[i].name, sub: 'Koleksi ' + state.meteorFound.length + '/4', icon: '☄',
      body: `<p>${METEOR_CARDS[i].fact}</p><p class="mt-3 text-xs gold">+15 koin</p>`,
      actions: [{ label: 'Lanjut Menjelajah', primary: true, onClick: () => ui.closeDialog() }]
    });
    if (state.meteorFound.length === 4) addAchievement('meteor_4', 'Mengumpulkan 4 batu meteor');
  }

  /* ---------- cafe minigame ---------- */
  let miniTimer = null;
  function openMini(title, sub) {
    ui.closeModal();
    const m = ui.els.mini;
    ui.els.miniTitle.textContent = title;
    ui.els.miniSub.textContent = sub;
    ui.els.miniTime.textContent = '30';
    ui.els.miniBody.innerHTML = '';
    m.classList.remove('hidden'); m.classList.add('flex');
    return ui.els.miniBody;
  }
  function closeMini() {
    if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
    ui.els.mini.classList.add('hidden');
    ui.els.mini.classList.remove('flex');
  }
  ui.els.miniQuit?.addEventListener('click', closeMini);

  function startCafeShift() {
    const recipe = RECIPES[Math.floor(Math.random() * RECIPES.length)];
    const body = openMini('Café Shift', recipe.name);
    let step = 0, time = 30, finished = false;
    const recipeBar = el('div', 'space-y-1');
    recipeBar.appendChild(el('p', 'text-xs text-[#cbb98a] uppercase tracking-[0.2em]', 'Resep hari ini'));
    const seq = el('div', 'flex items-center gap-2 flex-wrap');
    recipe.steps.forEach((s, i) => {
      const ing = INGREDIENTS.find((x) => x.id === s);
      const chip = el('div', 'mini-step', `${ing.icon} ${ing.name}`);
      chip.dataset.i = i; seq.appendChild(chip);
    });
    recipeBar.appendChild(seq);
    body.appendChild(recipeBar);
    const feedback = el('p', 'text-sm text-[#cbb98a] mt-2', 'Pilih bahan sesuai urutan resep.');
    body.appendChild(feedback);
    const palette = el('div', 'grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3');
    INGREDIENTS.forEach((ing) => {
      const b = el('button', 'card-item text-center py-3', `<div class="text-2xl">${ing.icon}</div><div class="text-[11px] mt-1">${ing.name}</div>`);
      b.addEventListener('click', () => {
        if (finished) return;
        const required = recipe.steps[step];
        if (ing.id === required) {
          seq.children[step].classList.add('done');
          step++;
          feedback.textContent = step >= recipe.steps.length ? 'Semua bahan siap! Campur dan sajikan.' : `Bagus! Lanjut ${recipe.steps[step] ? INGREDIENTS.find(x => x.id === recipe.steps[step]).name : ''}.`;
          if (step >= recipe.steps.length) mixBtn.classList.remove('hidden');
        } else {
          time = Math.max(0, time - 3);
          feedback.textContent = 'Bahan belum tepat. Waktu berkurang 3 detik.';
        }
      });
      palette.appendChild(b);
    });
    body.appendChild(palette);
    const mixBtn = el('button', 'btn-gold mt-4 hidden', 'Campur & Sajikan');
    mixBtn.addEventListener('click', () => {
      if (finished) return;
      finished = true;
      const reward = Math.max(50, Math.min(100, 50 + Math.round((time / 30) * 50)));
      if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
      const s = getState(); s.shifts = (s.shifts || 0) + 1;
      addCoins(reward); commit();
      addAchievement('shift_first', 'Menyelesaikan shift kerja pertama');
      body.innerHTML = `<div class="text-center py-6"><div class="text-5xl mb-3">☕</div>
        <p class="title-font text-xl gold">Pesanan Sempurna!</p>
        <p class="text-sm mt-1">${recipe.name} siap disajikan.</p>
        <p class="text-sm text-[#cbb98a] mt-2">Upah: ${reward} koin</p></div>`;
      const close = btn('Kembali ke Café', 'btn-gold mt-2', closeMini);
      body.appendChild(close);
      ui.els.miniTime.textContent = '0';
    });
    body.appendChild(mixBtn);
    miniTimer = setInterval(() => {
      time -= 1;
      ui.els.miniTime.textContent = String(Math.max(0, time));
      if (time <= 0 && !finished) {
        finished = true;
        clearInterval(miniTimer); miniTimer = null;
        body.innerHTML = `<div class="text-center py-6"><div class="text-4xl mb-2">⌛</div>
          <p class="title-font text-lg">Waktu habis</p><p class="text-sm mt-1">Coba lagi, kamu pasti bisa.</p></div>`;
        body.appendChild(btn('Coba Lagi', 'btn-gold mt-3', startCafeShift));
      }
    }, 1000);
  }

  /* ---------- fashion minigame ---------- */
  function startFashionShift() {
    const body = openMini('Fashion Shift', 'Rapikan pakaian ke rak yang tepat');
    let round = 0, correct = 0, wrong = 0, time = 30, finished = false;
    const total = 10;
    const hud = el('div', 'flex items-center justify-between text-xs text-[#cbb98a]');
    hud.innerHTML = '<span>Ronde <b id="roundN">1</b>/10</span><span>Benar <b class="gold" id="okN">0</b></span>';
    body.appendChild(hud);
    const stage = el('div', 'mt-3');
    body.appendChild(stage);
    const draw = () => {
      stage.innerHTML = '';
      const item = FASHION_ITEMS[Math.floor(Math.random() * FASHION_ITEMS.length)];
      const mode = Math.random() > 0.5 ? 'color' : 'cat';
      const card = el('div', 'card-item text-center py-4');
      card.appendChild(el('div', 'text-5xl', item.icon));
      card.appendChild(el('p', 'text-sm mt-2', item.name));
      card.appendChild(el('p', 'text-xs gold', 'Warna: ' + item.color + ' · Kategori: ' + item.cat));
      stage.appendChild(card);
      const ask = el('p', 'text-sm mt-3', mode === 'color' ? 'Kain ini masuk rak warna apa?' : 'Item ini masuk rak kategori apa?');
      stage.appendChild(ask);
      const answer = mode === 'color' ? item.color : item.cat;
      const options = new Set([answer]);
      const pool = mode === 'color' ? [...new Set(FASHION_ITEMS.map((f) => f.color))] : [...new Set(FASHION_ITEMS.map((f) => f.cat))];
      while (options.size < 3) options.add(pool[Math.floor(Math.random() * pool.length)]);
      const racks = el('div', 'grid grid-cols-3 gap-2 mt-2');
      [...options].sort(() => Math.random() - 0.5).forEach((opt) => {
        const b = el('button', 'card-item text-center py-3 text-xs', opt);
        b.addEventListener('click', () => {
          if (finished) return;
          if (opt === answer) correct++; else { wrong++; time = Math.max(0, time - 2); }
          round++;
          hud.querySelector('#roundN').textContent = String(Math.min(total, round + 1));
          hud.querySelector('#okN').textContent = String(correct);
          if (round >= total) finish(); else draw();
        });
        racks.appendChild(b);
      });
      stage.appendChild(racks);
    };
    const finish = () => {
      finished = true;
      if (miniTimer) { clearInterval(miniTimer); miniTimer = null; }
      const acc = correct / total;
      const reward = Math.max(30, Math.min(100, 30 + Math.round(acc * 70)));
      const s = getState(); s.shifts = (s.shifts || 0) + 1;
      addCoins(reward); commit();
      addAchievement('shift_first', 'Menyelesaikan shift kerja pertama');
      body.innerHTML = `<div class="text-center py-6"><div class="text-5xl mb-3">👗</div>
        <p class="title-font text-xl gold">Shift Selesai!</p>
        <p class="text-sm mt-1">Ketepatan: ${Math.round(acc * 100)}%</p>
        <p class="text-sm text-[#cbb98a] mt-2">Upah: ${reward} koin</p></div>`;
      body.appendChild(btn('Kembali ke Mall', 'btn-gold mt-2', closeMini));
      ui.els.miniTime.textContent = '0';
    };
    draw();
    miniTimer = setInterval(() => {
      time -= 1;
      ui.els.miniTime.textContent = String(Math.max(0, time));
      if (time <= 0 && !finished) {
        finished = true;
        clearInterval(miniTimer); miniTimer = null;
        finish();
      }
    }, 1000);
  }

  /* ---------- update (3D star animation) ---------- */
  function update(dt, t) {
    updateTrainTrip(dt);
    updateLift(dt);
    wishStars.forEach((s, i) => {
      s.rotation.y += dt * 0.4;
      s.position.y = s.userData.baseY + Math.sin(t * 0.8 + i) * 0.12;
      const target = s.userData.wishId && getState().wishes?.find((w) => w.id === s.userData.wishId);
      const want = target?.done ? 1.25 : 1;
      const sc = THREE.MathUtils.lerp(s.scale.x, want, dt * 3);
      s.scale.setScalar(sc);
      if (s.userData.particles) s.userData.particles.rotation.z += dt * 0.8;
    });
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t += dt;
      const p = Math.min(1, f.t / f.dur);
      const ease = 1 - Math.pow(1 - p, 2.4);
      const pos = f.start.clone().lerp(f.end, ease);
      pos.y += Math.sin(p * Math.PI) * (2 + ease * 3);
      f.obj.position.copy(pos);
      f.obj.rotation.z = Math.sin(p * 9) * 0.5;
      f.obj.rotation.y += dt * 4;
      f.obj.scale.setScalar(0.7 - p * 0.7);
      if (p >= 1) {
        libraryGroup.remove(f.obj);
        addWishStar(f.wish, true);
        flights.splice(i, 1);
      }
    }
  }

  return {
    wishStars,
    addWishStar,
    openStarWish, readWish,
    openAstroWalk, openStories, showStoryNode, openLearning, openShop,
    openPhoneScope, openObsTools, openObsSolar, openObsSky, openObsDome, openObsCharts, openObsRadio, openObsDayNight,
    openCafeMenu, openDialog, plantFlag, collectMeteor, STORIES, openTrainPanel, openAuroraInfo, openAuroraPolar, openAuroraBalloon, openSkyCafe, openSnowPlay, openAuroraMission, openLiftPanel, openAuroraAcademy, openAuroraPlace, openAuroraAcademyPolar, openAuroraAcademyWeather, startTrainTrip, updateTrainTrip,
    openMosquePray, openMosqueWudu, openMosqueBooks, openMarket, openMarketSeller, setLibrary,
    openStarBridge, openRareCase, openReadingNook,
    startCafeShift, startFashionShift, closeMini,
    update, rebuildWishStars
  };
}
