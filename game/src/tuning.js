// tuning.js — semua angka dan warna penalaan Suar Terakhir.
// Satu-satunya tempat angka gameplay dan palet hidup; ubah di sini, bukan di logika.
export const TUNING = {
  width: 1280,
  height: 720,
  mapMargin: 24,
  thrust: 170,          // percepatan px/detik^2 per arah
  drag: 0.22,           // pelambatan alami per detik (eksponensial)
  maxSpeed: 280,
  brake: 320,           // pengereman darurat px/detik^2
  fuelStart: 100,
  fuelIdle: 0.35,       // per detik, selagi kapal hidup
  fuelThrust: 4.5,      // per detik saat mesin menyala
  fuelBrake: 2.5,       // per detik saat rem darurat
  fuelPerDiscovery: 12,
  fuelSectorBonus: 8,
  hullStart: 3,
  scanRange: 58,        // jarak ekstra dari tepi planet agar pemindaian jalan
  scanMaxSpeed: 70,     // kapal harus lebih lambat dari ini untuk memindai
  scanSeconds: 3.5,
  collisionCooldown: 1.5,
  shipRadius: 12,
  scoreFuelBonus: 2,    // per unit bahan bakar sisa di akhir
  scoreHullBonus: 150,  // per lambung sisa di akhir
  flareCycle: 7,        // detik: 3 peringatan + 2 menyala + 2 tenang
  flareWarn: 3,
  flareActive: 2,
  trailLength: 26,      // titik jejak cahaya di belakang kapal
};

// Definisi tujuh dunia Virela, per sektor. Nilai naik seiring jarak dari bintang.
export const PLANETS = [
  { id: 'aruna',  name: 'Aruna',  sector: 1, x: 330, y: 300, r: 42, value: 100, color: '#e07b39', band: '#f2a65e', ring: null,    note: 'Pasir jingga Aruna menyimpan jejak angin purba.' },
  { id: 'nila',   name: 'Nila',   sector: 1, x: 560, y: 470, r: 36, value: 120, color: '#a8d8ea', band: '#e8f4fa', ring: null,    note: 'Es Nila berkilau seperti kaca yang tak pernah pecah.' },
  { id: 'svara',  name: 'Svara',  sector: 1, x: 760, y: 240, r: 46, value: 150, color: '#9b6dd6', band: '#c9a3ef', ring: '#d9b8ff', note: 'Cincin Svara bernyanyi pelan di bawah cahaya Virela.' },
  { id: 'kala',   name: 'Kala',   sector: 2, x: 300, y: 520, r: 40, value: 200, color: '#4fae7d', band: '#8fd6ae', ring: null,    note: 'Hutan Kala bernapas pelan di bawah kabut hijau.' },
  { id: 'mega',   name: 'Mega',   sector: 2, x: 640, y: 180, r: 34, value: 220, color: '#cfd6dd', band: '#ffffff', ring: null,    note: 'Awan Mega menutupi lautan yang tak pernah terlihat.' },
  { id: 'puspa',  name: 'Puspa',  sector: 2, x: 950, y: 430, r: 44, value: 260, color: '#e0789a', band: '#f7b8cc', ring: '#f7b8cc', note: 'Karang Puspa mekar sekali dalam seribu tahun.' },
  { id: 'wisesa', name: 'Wisesa', sector: 3, x: 900, y: 140, r: 52, value: 500, color: '#f2c14e', band: '#ffe08a', ring: '#ffe08a', note: 'Wisesa, dunia terakhir, menunggu di ujung cahaya.' },
];

export const SECTOR_NAMES = { 1: 'Sabuk Dalam', 2: 'Sabuk Tengah', 3: 'Sabuk Luar' };

export const COLORS = {
  sky: '#070a1e',
  skyEdge: '#0d1233',
  star: '#ffffff',
  hudPanel: 'rgba(8, 12, 34, 0.72)',
  hudBorder: 'rgba(150, 180, 255, 0.35)',
  text: '#eaf0ff',
  muted: '#9fb0d8',
  accent: '#ffd166',
  fuel: '#5ee6a8',
  fuelLow: '#ff6b6b',
  logNew: '#ffd166',
  ship: '#f4f6ff',
  flame: '#ffb347',
  trail: 'rgba(120, 180, 255, 0.55)',
  scan: '#7ef0c1',
  target: 'rgba(255, 209, 102, 0.8)',
  asteroid: '#8a8fa3',
  flareWarn: 'rgba(255, 180, 80, 0.35)',
  flareActive: 'rgba(255, 120, 60, 0.5)',
};
