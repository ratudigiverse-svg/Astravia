// celestialData.js - daftar benda langit terpisah agar mudah diubah/ditambah
// Koordinat dalam ruang dunia (world space). Posisi x,y. z dipakai untuk parallax ringan.
export const celestialObjects = [
  {
    id: "moon",
    name: "Bulan",
    type: "Satelit Alam",
    distance: "384.400 km dari Bumi",
    desc: "Satelit alami Bumi yang memantulkan cahaya Matahari dan memengaruhi pasang surut laut. Permukaannya penuh kawah akibat tumbukan meteorit selama miliaran tahun.",
    x: 180,
    y: -90,
    size: 46,
    color: "#d9d9d9",
    glow: "#ffffff",
    kind: "moon"
  },
  {
    id: "mars",
    name: "Mars",
    type: "Planet (Merah)",
    distance: "225 juta km dari Bumi",
    desc: "Planet merah yang dingin dan berdebu, dengan gunung berapi raksasa Olympus Mons. Permukaannya kaya zat besi oksida yang memberi warna kemerahan.",
    x: -320,
    y: 160,
    size: 40,
    color: "#c94a2b",
    glow: "#ff8a5c",
    kind: "planet"
  },
  {
    id: "saturn",
    name: "Saturnus",
    type: "Planet Gas Raksasa",
    distance: "1,4 miliar km dari Bumi",
    desc: "Planet gas raksasa yang terkenal dengan sistem cincin es dan batu yang sangat luas. Cincinnya terdiri dari jutaan partikel kecil yang mengorbit planet.",
    x: 520,
    y: -210,
    size: 58,
    color: "#e3c98a",
    glow: "#f3e2b0",
    kind: "saturn"
  },
  {
    id: "jupiter",
    name: "Jupiter",
    type: "Planet Gas Raksasa",
    distance: "628 juta km dari Bumi",
    desc: "Planet terbesar di Tata Surya dengan Badai Merah Raksasa yang telah berputar selama berabad-abad. Medan magnetnya sangat kuat dan memiliki banyak satelit.",
    x: -640,
    y: -360,
    size: 74,
    color: "#d8a878",
    glow: "#f0c99a",
    kind: "jupiter"
  },
  {
    id: "blackhole",
    name: "Lubang Hitam",
    type: "Fenomena Relativistik",
    distance: "26.000 tahun cahaya (Sagittarius A*)",
    desc: "Wilayah ruang-waktu dengan gravitasi begitu kuat sehingga tidak ada cahaya yang dapat lolos. Dikelilingi cakram akresi yang memancarkan radiasi intens.",
    x: 820,
    y: 420,
    size: 52,
    color: "#0a0a12",
    glow: "#ff7a2a",
    kind: "blackhole"
  },
  {
    id: "andromeda",
    name: "Galaksi Andromeda",
    type: "Galaksi Spiral",
    distance: "2,5 juta tahun cahaya dari Bumi",
    desc: "Galaksi spiral terdekat yang akan bertabrakan dengan Bima Sakti miliaran tahun lagi. Berisi ratusan miliar bintang dan lubang hitam supermasif di pusatnya.",
    x: -920,
    y: 720,
    size: 110,
    color: "#b9c9ff",
    glow: "#dde5ff",
    kind: "galaxy"
  }
];

// Pengaturan umum teleskop
export const telescopeConfig = {
  minZoom: 1,
  maxZoom: 100,
  lockZoom: 18,        // zoom minimum agar auto-lock aktif
  lockRadius: 90,     // jarak piksel dari pusat layar agar dianggap target
  starCount: 1400,
  worldRange: 2200
};
