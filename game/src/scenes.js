// scenes.js — adegan tangkapan layar yang deterministik.
// Tiap adegan memanggungkan state permainan dari benih tetap, tanpa keacakan
// di luar benih, sehingga screenshot bisa diulang persis sama.
import { createState, addLog, makeAsteroids, makeFlares } from './world.js';

function logPlanet(state, id) {
  const p = state.planets.find((q) => q.id === id);
  p.scanned = true;
  state.score += p.value;
  addLog(state, p.name, p.note);
}

export function applyScene(state, name, seed = 1) {
  const fresh = createState(seed);
  Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
  state.status = 'playing';
  state.time = 42; // waktu tetap agar bintang berkelip sama setiap kali

  if (name === 'cover') {
    // Sampul: sektor 1 di tengah permainan, kapal meluncur di antara dua planet.
    logPlanet(state, 'aruna');
    logPlanet(state, 'nila');
    state.ship.x = 640; state.ship.y = 350;
    state.ship.vx = 120; state.ship.vy = -40; state.ship.angle = -0.3;
    state.ship.thrusting = true;
    state.trail = [];
    for (let i = 0; i < 20; i++) state.trail.push({ x: 640 - i * 7, y: 350 + i * 2 });
    state.fuel = 78; state.targetId = 'svara';
    state.message = 'Penemuan: Nila tercatat! +120 poin, +12 bahan bakar.';
    state.messageUntil = 999;
  } else if (name === 'scan') {
    // Pemindaian: kapal diam di samping Svara, cincin pemindai hampir menutup.
    logPlanet(state, 'aruna');
    const s = state.planets.find((q) => q.id === 'svara');
    state.ship.x = s.x - 96; state.ship.y = s.y - 55;
    state.ship.vx = 0; state.ship.vy = 0; state.ship.angle = 0.3;
    state.scanTarget = s;
    s.scanProgress = 0.88;
    state.fuel = 71;
    state.message = 'Memindai Svara…';
    state.messageUntil = 999;
  } else if (name === 'outer') {
    // Sektor luar: kapal kecil di tepi peta gelap, bahan bakar pendek, log hampir penuh.
    state.sector = 3;
    logPlanet(state, 'aruna'); logPlanet(state, 'nila'); logPlanet(state, 'svara');
    logPlanet(state, 'kala'); logPlanet(state, 'mega'); logPlanet(state, 'puspa');
    // Asteroid dan semburan sektor 3, deterministik dari benih yang sama.
    state.asteroids = makeAsteroids(seed, 3);
    state.flares = makeFlares(seed, 3);
    state.ship.x = 120; state.ship.y = 600;
    state.ship.vx = 30; state.ship.vy = -10; state.ship.angle = -0.5;
    state.ship.thrusting = true;
    state.trail = [];
    for (let i = 0; i < 16; i++) state.trail.push({ x: 120 - i * 5, y: 600 + i * 1 });
    state.fuel = 18; state.targetId = 'wisesa';
    state.message = 'Bahan bakar menipis — hemat doronganmu.';
    state.messageUntil = 999;
  } else if (name === 'end') {
    // Layar akhir: semua tujuh penemuan, skor besar, bonus terlihat.
    for (const p of state.planets) logPlanet(state, p.id);
    state.sector = 3;
    state.fuel = 34; state.hull = 2;
    state.status = 'over'; state.reason = 'win';
    const found = state.planets.reduce((s, p) => s + p.value, 0);
    state.fuelBonus = 34 * 2;
    state.hullBonus = 2 * 150;
    state.finalScore = found + state.fuelBonus + state.hullBonus;
    state.score = state.finalScore;
    state.ship.x = 640; state.ship.y = 350;
  }
  return state;
}

export const SCENE_NAMES = ['cover', 'scan', 'outer', 'end'];
