/* ASTRAVIA content: shop, cafe menu, quizzes, planets, stories, achievements. */

export const SHOP = {
  accessories: [
    { id: 'auroraVisor', name: 'Aurora Visor', price: 180, symbol: '◈', desc: 'Visor cahaya dengan gradasi aurora.' },
    { id: 'cometHat', name: 'Comet Beret', price: 160, symbol: '✦', desc: 'Beret lembut dengan pin komet.' },
    { id: 'starlitPendant', name: 'Starlit Pendant', price: 240, symbol: '✧', desc: 'Liontin bintang yang berkedip halus.' }
  ],
  outfits: [
    { id: 'nebula', name: 'Nebula Formal', price: 320, symbol: '❖', desc: 'Setelan formal dengan tenunan nebula.' },
    { id: 'aurora', name: 'Aurora Suit', price: 300, symbol: '◈', desc: 'Pakaian futuristik dengan garis cahaya.' },
    { id: 'royal', name: 'Royal Astral', price: 380, symbol: '♛', desc: 'Busana elegan beraksen emas.' }
  ],
  decor: [
    { id: 'holoLamp', name: 'Holo Lamp', price: 150, symbol: '⊙', desc: 'Lampu holografik untuk ruang belajar.' },
    { id: 'starRug', name: 'Star Rug', price: 120, symbol: '▤', desc: 'Karpet bintang yang lembut.' },
    { id: 'nebulaPoster', name: 'Nebula Poster', price: 100, symbol: '▢', desc: 'Poster nebula ungu.' },
    { id: 'crystalVase', name: 'Crystal Vase', price: 170, symbol: '◇', desc: 'Vas kristal dengan bunga cahaya.' },
    { id: 'astroShelf', name: 'Astro Shelf', price: 200, symbol: '☰', desc: 'Rak miniatur planet.' }
  ]
};

export const CAFE_MENU = [
  { id: 'cafe_latte', name: 'Nebula Latte', price: 35, symbol: '☕', desc: 'Latte lembut dengan busa bintang.', bonus: 0 },
  { id: 'cafe_matcha', name: 'Galaxy Matcha', price: 32, symbol: '🍵', desc: 'Matcha creamy dengan taburan emas.', bonus: 0 },
  { id: 'cafe_croissant', name: 'Butter Croissant', price: 28, symbol: '🥐', desc: 'Croissant hangat berlapis mentega.', bonus: 0 },
  { id: 'cafe_cake', name: 'Cosmic Cake', price: 45, symbol: '🍰', desc: 'Kue lembut dengan glaze ungu.', bonus: 0 },
  { id: 'cafe_tea', name: 'Starlight Tea', price: 25, symbol: '🫖', desc: 'Teh bunga dengan aroma menenangkan.', bonus: 0 },
  { id: 'cafe_toast', name: 'Cream Toast', price: 30, symbol: '🍞', desc: 'Roti panggang dengan krim madu.', bonus: 0 }
];

export const CAFE_RECIPES = [
  { name: 'Nebula Latte', steps: ['Espresso', 'Susu', 'Sirup Vanila', 'Busa Bintang'] },
  { name: 'Galaxy Matcha', steps: ['Matcha', 'Susu', 'Madu', 'Bubuk Emas'] },
  { name: 'Cosmic Cake', steps: ['Tepung', 'Telur', 'Cokelat', 'Glaze Ungu'] },
  { name: 'Starlight Tea', steps: ['Teh Bunga', 'Air Panas', 'Madu', 'Serbuk Bintang'] },
  { name: 'Cream Toast', steps: ['Roti', 'Mentega', 'Krim', 'Madu'] }
];

export const CAFE_INGREDIENTS = [
  'Espresso', 'Susu', 'Sirup Vanila', 'Busa Bintang', 'Matcha', 'Madu',
  'Bubuk Emas', 'Tepung', 'Telur', 'Cokelat', 'Glaze Ungu', 'Teh Bunga',
  'Air Panas', 'Serbuk Bintang', 'Roti', 'Mentega', 'Krim', 'Gula'
];

export const FASHION_RACKS = ['Atasan', 'Bawahan', 'Aksesori'];

export const FASHION_ITEMS = [
  { name: 'Nebula Blouse', rack: 'Atasan', color: '#C6B2E6' },
  { name: 'Ivory Trousers', rack: 'Bawahan', color: '#F4EFE6' },
  { name: 'Comet Pin', rack: 'Aksesori', color: '#D9B26E' },
  { name: 'Aurora Jacket', rack: 'Atasan', color: '#A9C3DA' },
  { name: 'Midnight Skirt', rack: 'Bawahan', color: '#16203F' },
  { name: 'Star Necklace', rack: 'Aksesori', color: '#E4A6C4' },
  { name: 'Cream Sweater', rack: 'Atasan', color: '#F3E7D6' },
  { name: 'Beige Slacks', rack: 'Bawahan', color: '#E2D0B6' },
  { name: 'Holo Glasses', rack: 'Aksesori', color: '#9FB8D6' },
  { name: 'Lilac Vest', rack: 'Atasan', color: '#B79FD8' },
  { name: 'Sand Culottes', rack: 'Bawahan', color: '#DCC5A5' },
  { name: 'Gold Bracelet', rack: 'Aksesori', color: '#E8CA8A' }
];

export const PLANETS = [
  { id: 'moon', name: 'Bulan', color: '#D8D6D0', facts: ['Jarak dari Bumi sekitar 384.400 km.', 'Gravitasi hanya 1/6 gravitasi Bumi.', 'Permukaannya dipenuhi kawah dan regolit.'] },
  { id: 'mars', name: 'Mars', color: '#C2603F', facts: ['Planet keempat dari Matahari.', 'Memiliki gunung tertinggi di tata surya, Olympus Mons.', 'Hari di Mars lebih panjang 37 menit dari Bumi.'] },
  { id: 'jupiter', name: 'Jupiter', color: '#C9A87C', facts: ['Planet terbesar di tata surya.', 'Bintik Merah Besar adalah badai raksasa.', 'Memiliki lebih dari 90 satelit alami.'] },
  { id: 'saturn', name: 'Saturnus', color: '#E0CDA2', facts: ['Terkenal karena cincin es dan batu.', 'Kepadatan rata-ratanya lebih ringan dari air.', 'Satelit Titan punya atmosfer tebal.'] },
  { id: 'venus', name: 'Venus', color: '#E6C99A', facts: ['Planet terpanas karena efek rumah kaca.', 'Berputar berlawanan arah dengan Bumi.', 'Satu hari di Venus lebih lama dari satu tahunnya.'] },
  { id: 'nebula', name: 'Nebula Orion', color: '#B48BD6', facts: ['Nebula adalah awan gas dan debu.', 'Tempat lahirnya bintang-bintang baru.', 'Nebula Orion berjarak sekitar 1.344 tahun cahaya.'] }
];

export const QUIZ = [
  {
    id: 'informatika', name: 'Informatika', symbol: '⌨', color: '#A9C3DA',
    modules: 'Algoritma adalah urutan langkah logis untuk menyelesaikan masalah. Data menjadi informasi setelah diolah.',
    questions: [
      { q: 'Apa yang dimaksud dengan algoritma?', o: ['Urutan langkah logis untuk menyelesaikan masalah', 'Nama perangkat keras komputer', 'Bentuk jaringan internet', 'Jenis bahasa pemrograman'], a: 0, fact: 'Algoritma menjelaskan langkah-langkah yang runtut dan logis.' },
      { q: 'Perangkat yang mengolah data menjadi informasi disebut…', o: ['Monitor', 'CPU', 'Keyboard', 'Flashdisk'], a: 1, fact: 'CPU memproses instruksi dan data.' },
      { q: 'Apa fungsi utama basis data?', o: ['Menyimpan data secara terstruktur', 'Mempercepat koneksi Wi-Fi', 'Menggambar grafik 3D', 'Mendinginkan komputer'], a: 0, fact: 'Basis data menyimpan data agar mudah dicari dan diolah.' },
      { q: 'Simbol flowchart untuk keputusan adalah…', o: ['Persegi panjang', 'Belah ketupat', 'Lingkaran', 'Jajar genjang'], a: 1, fact: 'Belah ketupat menandakan percabangan kondisi.' }
    ]
  },
  {
    id: 'sains', name: 'Sains', symbol: '⚛', color: '#C6B2E6',
    modules: 'Atom terdiri dari proton, neutron, dan elektron. Energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk.',
    questions: [
      { q: 'Partikel bermuatan positif dalam atom adalah…', o: ['Proton', 'Neutron', 'Elektron', 'Foton'], a: 0, fact: 'Proton bermuatan positif dan berada di inti atom.' },
      { q: 'Air membeku pada suhu…', o: ['0 °C', '10 °C', '50 °C', '100 °C'], a: 0, fact: 'Air membeku pada 0 °C di tekanan normal.' },
      { q: 'Hukum kekekalan energi menyatakan energi…', o: ['Dapat diciptakan', 'Hanya berubah bentuk', 'Dapat dimusnahkan', 'Selalu berkurang'], a: 1, fact: 'Energi berubah bentuk tetapi jumlahnya tetap.' },
      { q: 'Planet yang memiliki cincin paling jelas adalah…', o: ['Mars', 'Saturnus', 'Venus', 'Merkurius'], a: 1, fact: 'Cincin Saturnus terbuat dari es dan batu.' }
    ]
  },
  {
    id: 'teknologi', name: 'Teknologi', symbol: '🛰', color: '#E4A6C4',
    modules: 'Sensor mengubah besaran fisik menjadi sinyal. Komputer menyimpan data sebagai bit dan byte.',
    questions: [
      { q: '1 byte sama dengan…', o: ['2 bit', '8 bit', '16 bit', '32 bit'], a: 1, fact: 'Satu byte terdiri dari 8 bit.' },
      { q: 'Alat yang mengubah besaran fisik menjadi sinyal digital disebut…', o: ['Sensor', 'Aktuator', 'Layar', 'Baterai'], a: 0, fact: 'Sensor membaca kondisi lingkungan.' },
      { q: 'Teknologi pemantauan planet dari orbit menggunakan…', o: ['Teleskop radio di dapur', 'Satelit', 'Kompas', 'Termometer'], a: 1, fact: 'Satelit memantau Bumi dan benda langit dari orbit.' },
      { q: 'Kepanjangan AI adalah…', o: ['Automatic Input', 'Artificial Intelligence', 'Audio Interface', 'Advanced Installer'], a: 1, fact: 'AI berarti kecerdasan buatan.' }
    ]
  },
  {
    id: 'umum', name: 'Pengetahuan Umum', symbol: '🌐', color: '#D9B26E',
    modules: 'Perpustakaan menyimpan pengetahuan dalam banyak bentuk. Membaca memperluas imajinasi dan wawasan.',
    questions: [
      { q: 'Gambar Bima Sakti menunjukkan…', o: ['Sistem tata surya kita', 'Kumpulan ribuan juta bintang', 'Satu planet raksasa', 'Awan di Bumi'], a: 1, fact: 'Galaksi Bima Sakti berisi ratusan miliar bintang.' },
      { q: 'Bintang yang paling dekat dengan Bumi adalah…', o: ['Matahari', 'Sirius', 'Polaris', 'Vega'], a: 0, fact: 'Matahari adalah bintang terdekat.' },
      { q: 'Alat untuk melihat benda langit adalah…', o: ['Mikroskop', 'Stetoskop', 'Teleskop', 'Periskop'], a: 2, fact: 'Teleskop mengumpulkan dan memperbesar cahaya.' },
      { q: 'Kota yang dikenal sebagai Kota Pelajar adalah…', o: ['Yogyakarta', 'Medan', 'Denpasar', 'Balikpapan'], a: 0, fact: 'Yogyakarta dikenal sebagai kota pelajar.' }
    ]
  },
  {
    id: 'kreativitas', name: 'Kreativitas & Solusi', symbol: '✧', color: '#9FD3C7',
    modules: 'Kreativitas adalah kebiasaan menguji banyak ide. Masalah besar dipecah menjadi langkah kecil.',
    questions: [
      { q: 'Langkah pertama memecahkan masalah besar adalah…', o: ['Menyerah', 'Memecah menjadi bagian kecil', 'Menghafal jawaban', 'Menunggu bantuan'], a: 1, fact: 'Masalah kecil lebih mudah diselesaikan.' },
      { q: 'Brainstorming bertujuan untuk…', o: ['Menghasilkan banyak ide', 'Menutup diskusi', 'Menilai orang', 'Menghindari kerja sama'], a: 0, fact: 'Brainstorming melatih menghasilkan ide tanpa menghakimi.' },
      { q: 'Ciri desain yang baik adalah…', o: ['Rumit tanpa alasan', 'Mudah dipahami dan nyaman', 'Banyak warna acak', 'Sulit digunakan'], a: 1, fact: 'Desain baik mudah dipahami dan nyaman.' },
      { q: 'Kolaborasi memberi keuntungan berupa…', o: ['Sudut pandang beragam', 'Kerja lebih lambat', 'Ide yang sama', 'Kesulitan komunikasi'], a: 0, fact: 'Ide beragam memperkaya hasil kerja.' }
    ]
  }
];

export const ACHIEVEMENTS = [
  { id: 'first_wish', name: 'First Wish', desc: 'Terbangkan harapan pertama di StarWish Corner.' },
  { id: 'wish_done', name: 'Wish Fulfilled', desc: 'Tandai satu bintang harapan sebagai tercapai.' },
  { id: 'star_gazer', name: 'Star Gazer', desc: 'Menggunakan teleskop di AstroWalk.' },
  { id: 'meteor_hunter', name: 'Meteor Hunter', desc: 'Mengumpulkan tiga batu meteor di Bulan.' },
  { id: 'flag_owner', name: 'Astravia Flag', desc: 'Menancapkan bendera ASTRAVIA di permukaan Bulan.' },
  { id: 'quiz_master', name: 'Quiz Master', desc: 'Menjawab benar 10 pertanyaan kuis.' },
  { id: 'barista', name: 'Cosmic Barista', desc: 'Bekerja satu shift di Cozy Café.' },
  { id: 'stylist', name: 'Store Stylist', desc: 'Bekerja satu shift di Fashion Store.' },
  { id: 'reader', name: 'Story Reader', desc: 'Menyelesaikan satu kisah di Story Portal.' },
  { id: 'explorer', name: 'City Explorer', desc: 'Mengunjungi semua area utama ASTRAVIA.' }
];

export const STORIES = [
  {
    id: 'peradaban',
    title: 'Sejarah Peradaban Dunia',
    subtitle: 'Dari tulisan pertama hingga kota modern',
    cover: '#3A2E55',
    accent: '#D9B26E',
    env: { ground: '#3B3350', sky: '#1B1733', props: 'ancient' },
    entry: 'awal',
    nodes: {
      awal: {
        title: 'Lembah Sungai Pertama',
        text: 'Kamu berdiri di tepi sungai tempat tulisan pertama lahir. Petani menanam, pedagang berdiskusi, dan juru tulis mencatat angka di lempung.',
        hotspots: [
          { id: 'tablet', label: 'Tablet lempung', text: 'Tablet ini mencatat hasil panen dan upah pekerja. Tulisan adalah awal penyimpanan pengetahuan.' },
          { id: 'wheel', label: 'Roda kayu', text: 'Roda mempercepat perjalanan dan perdagangan. Penemuan sederhana mengubah peradaban.' },
          { id: 'market', label: 'Pasar sungai', text: 'Pasar menjadi tempat bertemunya budaya, bahasa, dan barang dari jauh.' }
        ],
        choices: [
          { text: 'Menyusuri sungai ke kota berikutnya', next: 'kota' },
          { text: 'Melihat penemuan di bengkel', next: 'bengkel' }
        ]
      },
      kota: {
        title: 'Kota Kuno dengan Batu Megah',
        text: 'Batu-batu besar disusun menjadi bangunan megah. Astronom membaca langit untuk menentukan musim tanam.',
        hotspots: [
          { id: 'stele', label: 'Prasasti', text: 'Prasasti menyimpan kisah raja, hukum, dan perayaan. Sejarah tersimpan dalam batu.' },
          { id: 'observatory', label: 'Altar bintang', text: 'Banyak peradaban membaca posisi bintang untuk kalender pertanian.' }
        ],
        choices: [
          { text: 'Bertanya tentang tokoh penemu', next: 'tokoh' },
          { text: 'Kembali ke perpustakaan', next: 'end' }
        ]
      },
      bengkel: {
        title: 'Bengkel Penemuan',
        text: 'Di sini logam dilebur dan alat baru dibuat. Setiap penemuan lahir dari rasa ingin tahu yang sabar.',
        hotspots: [
          { id: 'kiln', label: 'Tungku', text: 'Tungku menghasilkan keramik dan logam. Suhu tinggi mengubah bahan menjadi lebih kuat.' },
          { id: 'compass', label: 'Kompas kuno', text: 'Kompas membantu pelayaran jarak jauh dan pertukaran budaya.' }
        ],
        choices: [
          { text: 'Berlayar bersama pedagang', next: 'kota' },
          { text: 'Membaca ringkasan peradaban', next: 'end' }
        ]
      },
      tokoh: {
        title: 'Tokoh dan Kebudayaan',
        text: 'Ilmuwan, penulis, dan seniman dari banyak negeri saling berbagi ilmu. Kebudayaan tumbuh dari pertemuan.',
        hotspots: [
          { id: 'book', label: 'Buku catatan', text: 'Catatan ilmuwan menjadi warisan pengetahuan lintas generasi.' },
          { id: 'music', label: 'Alat musik', text: 'Musik menyatukan masyarakat dan menyimpan cerita.' }
        ],
        choices: [{ text: 'Selesai dan kembali', next: 'end' }]
      },
      end: {
        title: 'Warisan Pengetahuan',
        text: 'Peradaban tumbuh dari rasa ingin tahu, catatan, dan kerja sama. Pengetahuan bertahan karena diteruskan.',
        hotspots: [], choices: [], done: true
      }
    }
  },
  {
    id: 'atom',
    title: 'Fabel Sains: Petualangan Atom',
    subtitle: 'Petualangan edukatif tentang atom, energi, dan ilmu pengetahuan',
    cover: '#20324F',
    accent: '#A9C3DA',
    env: { ground: '#233652', sky: '#101C33', props: 'atomic' },
    entry: 'awal',
    nodes: {
      awal: {
        title: 'Lembah Atom',
        text: 'Kamu mengecil sampai bisa menyentuh atom. Elektron mengorbit dengan cahaya biru, inti atom berdenyut hangat.',
        hotspots: [
          { id: 'nucleus', label: 'Inti atom', text: 'Inti atom berisi proton dan neutron. Massa atom hampir seluruhnya ada di sini.' },
          { id: 'electron', label: 'Elektron', text: 'Elektron bermuatan negatif bergerak di sekitar inti dalam awan probabilitas.' }
        ],
        choices: [
          { text: 'Mengikuti aliran energi', next: 'energi' },
          { text: 'Bertanya kepada Lumo si foton', next: 'lumo' }
        ]
      },
      energi: {
        title: 'Sungai Energi',
        text: 'Energi mengalir dari bentuk satu ke bentuk lain. Panas menjadi gerak, gerak menjadi cahaya.',
        hotspots: [
          { id: 'turbine', label: 'Turbin', text: 'Energi gerak air memutar turbin, lalu menjadi energi listrik.' },
          { id: 'leaf', label: 'Daun cahaya', text: 'Fotosintesis mengubah cahaya menjadi energi kimia.' }
        ],
        choices: [{ text: 'Berlanjut ke reaksi kimia', next: 'reaksi' }]
      },
      lumo: {
        title: 'Lumo si Foton',
        text: 'Lumo membawa pesan: cahaya adalah paket energi. Matahari mengirim foton ke seluruh tata surya.',
        hotspots: [{ id: 'lumo', label: 'Lumo', text: 'Foton tidak punya massa diam, tetapi membawa energi dan momentum.' }],
        choices: [{ text: 'Melihat Matahari dari dekat', next: 'reaksi' }]
      },
      reaksi: {
        title: 'Pesta Ikatan Kimia',
        text: 'Atom bergabung menjadi molekul. Ikatan kimia menyusun air, udara, dan tubuh kita.',
        hotspots: [
          { id: 'water', label: 'Molekul air', text: 'Dua atom hidrogen dan satu atom oksigen membentuk H2O.' },
          { id: 'o2', label: 'Oksigen', text: 'O2 dibutuhkan banyak makhluk hidup untuk bernapas.' }
        ],
        choices: [{ text: 'Menyelesaikan petualangan', next: 'end' }]
      },
      end: {
        title: 'Ilmu Pengetahuan Bersinar',
        text: 'Dari atom kecil lahir bintang, planet, dan kehidupan. Rasa ingin tahu membuka semesta.',
        hotspots: [], choices: [], done: true
      }
    }
  },
  {
    id: 'nusantara',
    title: 'Misteri Nusantara',
    subtitle: 'Budaya, sejarah, alam, dan cerita rakyat Indonesia',
    cover: '#2F4A40',
    accent: '#E4A6C4',
    env: { ground: '#2C4438', sky: '#12251F', props: 'nusantara' },
    entry: 'awal',
    nodes: {
      awal: {
        title: 'Pelabuhan Rempah',
        text: 'Kapal layar membawa rempah, kisah, dan persahabatan. Nusantara menjadi tempat bertemu banyak budaya.',
        hotspots: [
          { id: 'ship', label: 'Kapal pinisi', text: 'Pinisi adalah kapal layar tradisional dari Sulawesi Selatan.' },
          { id: 'spice', label: 'Rempah', text: 'Cengkih dan pala menjadi rempah berharga yang menghubungkan Nusantara dengan dunia.' }
        ],
        choices: [
          { text: 'Mendaki gunung berapi', next: 'gunung' },
          { text: 'Masuk ke rumah adat', next: 'rumah' }
        ]
      },
      gunung: {
        title: 'Gunung dan Danau',
        text: 'Gunung berapi menyuburkan tanah. Danau di kawah menjadi cermin langit.',
        hotspots: [
          { id: 'volcano', label: 'Gunung', text: 'Indonesia berada di cincin api Pasifik dengan banyak gunung berapi aktif.' },
          { id: 'lake', label: 'Danau', text: 'Danau Toba adalah danau vulkanik terbesar di dunia.' }
        ],
        choices: [{ text: 'Mendengar cerita rakyat', next: 'cerita' }]
      },
      rumah: {
        title: 'Rumah Adat',
        text: 'Setiap daerah memiliki rumah adat dengan makna dan keunikan sendiri, dari Rumah Gadang hingga Honai.',
        hotspots: [
          { id: 'roof', label: 'Atap runcing', text: 'Bentuk atap sering mengikuti iklim dan kepercayaan setempat.' },
          { id: 'tenun', label: 'Kain tenun', text: 'Motif kain menyimpan cerita dan identitas daerah.' }
        ],
        choices: [{ text: 'Mendengar cerita rakyat', next: 'cerita' }]
      },
      cerita: {
        title: 'Kisah dari Masa Lalu',
        text: 'Cerita rakyat diwariskan dari mulut ke mulut. Setiap kisah membawa pesan tentang keberanian dan kebijaksanaan.',
        hotspots: [
          { id: 'wayang', label: 'Wayang', text: 'Wayang kulit adalah seni pertunjukan dengan nilai budaya tinggi.' },
          { id: 'song', label: 'Lagu daerah', text: 'Lagu daerah menyimpan bahasa dan suasana setiap wilayah.' }
        ],
        choices: [{ text: 'Menutup buku cerita', next: 'end' }]
      },
      end: {
        title: 'Nusantara yang Beragam',
        text: 'Keberagaman budaya Nusantara adalah kekayaan bersama. Belajar tentangnya menumbuhkan rasa hormat.',
        hotspots: [], choices: [], done: true
      }
    }
  }
];
