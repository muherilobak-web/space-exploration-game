// world.js — dunia dan aturan Suar Terakhir, tanpa gambar dan tanpa peramban.
// Semua aturan permainan hidup di sini: gerak kapal, bahan bakar, pemindaian,
// tabrakan, asteroid, semburan bintang, sektor, dan skor akhir.
import { TUNING, PLANETS, SECTOR_NAMES } from './tuning.js';
import { mulberry32, range } from './rng.js';

export function createState(seed = 1) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({ x: range(rng, 0, TUNING.width), y: range(rng, 0, TUNING.height), r: range(rng, 0.6, 2.1), tw: range(rng, 0, Math.PI * 2), sp: range(rng, 0.4, 1.4) });
  }
  const nebulas = [
    { x: 180, y: 130, r: 190, color: 'rgba(90, 70, 180, 0.10)' },
    { x: 1120, y: 560, r: 220, color: 'rgba(120, 60, 160, 0.10)' },
    { x: 640, y: 620, r: 160, color: 'rgba(40, 90, 160, 0.08)' },
  ];
  const planets = PLANETS.map((p) => ({ ...p, scanned: false, scanProgress: 0, flash: 0 }));
  const asteroids = makeAsteroids(seed, 1);
  const flares = makeFlares(seed, 1);
  return {
    seed, time: 0, status: 'title', // title | playing | paused | over
    reason: null, // 'win' | 'fuel' | 'hull'
    sector: 1, fuel: TUNING.fuelStart, hull: TUNING.hullStart,
    score: 0, finalScore: 0, fuelBonus: 0, hullBonus: 0,
    ship: { x: 180, y: 360, vx: 0, vy: 0, angle: 0, thrusting: false, invuln: 0 },
    planets, asteroids, flares, stars, nebulas,
    log: [], targetId: null, message: '', messageUntil: 0,
    trail: [], scanTarget: null, newLogAt: 0,
  };
}

export function makeAsteroids(seed, sector) {
  const rng = mulberry32(seed * 1000 + sector * 77);
  const count = sector === 1 ? 6 : sector === 2 ? 12 : 18;
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: range(rng, 90, TUNING.width - 90), y: range(rng, 90, TUNING.height - 90),
      r: range(rng, 7, 15), vx: range(rng, -9, 9), vy: range(rng, -7, 7), rot: range(rng, 0, 6.28),
    });
  }
  return list;
}

export function makeFlares(seed, sector) {
  if (sector === 1) return [];
  const rng = mulberry32(seed * 555 + sector * 31);
  const defs = sector === 2
    ? [{ x: 820, y: 330, r: 70 }]
    : [{ x: 560, y: 380, r: 75 }, { x: 900, y: 560, r: 70 }];
  return defs.map((d, i) => ({ ...d, offset: range(rng, 0, 4) + i * 2.1 }));
}

export function flarePhase(flare, time) {
  const t = ((time + flare.offset) % TUNING.flareCycle + TUNING.flareCycle) % TUNING.flareCycle;
  if (t < TUNING.flareWarn) return 'warn';
  if (t < TUNING.flareWarn + TUNING.flareActive) return 'active';
  return 'calm';
}

export function sectorPlanets(state) {
  return state.planets.filter((p) => p.sector === state.sector);
}

export function nearestPlanet(state) {
  let best = null; let bestD = Infinity;
  for (const p of state.planets) {
    if (p.scanned || p.sector !== state.sector) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? { planet: best, distance: Math.max(0, Math.round(bestD)) } : null;
}

export function addLog(state, name, text) {
  state.log.push({ name, text, at: state.time });
  state.newLogAt = state.time;
}

function finish(state, reason) {
  state.status = 'over';
  state.reason = reason;
  const found = state.planets.filter((p) => p.scanned).reduce((s, p) => s + p.value, 0);
  if (reason === 'win') {
    state.fuelBonus = Math.round(Math.max(0, state.fuel)) * TUNING.scoreFuelBonus;
    state.hullBonus = state.hull * TUNING.scoreHullBonus;
    state.finalScore = found + state.fuelBonus + state.hullBonus;
  } else {
    state.fuelBonus = 0; state.hullBonus = 0;
    state.finalScore = found;
  }
  state.score = state.finalScore;
}

function damage(state, amount) {
  if (state.ship.invuln > 0) return;
  state.hull -= amount;
  state.ship.invuln = TUNING.collisionCooldown;
  state.message = state.hull > 0 ? 'Tabrakan! Lambung berkurang.' : 'Lambung habis!';
  state.messageUntil = state.time + 2;
  if (state.hull <= 0) { state.hull = 0; finish(state, 'hull'); }
}

export function startMission(state) {
  const fresh = createState(state.seed);
  Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
  state.status = 'playing';
}

export function update(state, input, dt) {
  if (state.status !== 'playing') return;
  state.time += dt;
  const ship = state.ship;
  if (ship.invuln > 0) ship.invuln -= dt;

  // Dorongan: panah atau WASD, dengan kelembaman.
  let ax = 0; let ay = 0;
  if (input.left) ax -= TUNING.thrust;
  if (input.right) ax += TUNING.thrust;
  if (input.up) ay -= TUNING.thrust;
  if (input.down) ay += TUNING.thrust;
  const thrusting = ax !== 0 || ay !== 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * TUNING.thrust * dt;
    ship.vy += (ay / len) * TUNING.thrust * dt;
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  // Rem darurat (spasi) menghabiskan bahan bakar ekstra.
  if (input.brake) {
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > 1) {
      const f = Math.min(1, (TUNING.brake * dt) / sp);
      ship.vx -= ship.vx * f; ship.vy -= ship.vy * f;
    }
  }
  // Pelambatan alami yang sangat pelan, lalu batas kecepatan.
  const damp = Math.exp(-TUNING.drag * dt);
  ship.vx *= damp; ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > TUNING.maxSpeed) { ship.vx *= TUNING.maxSpeed / speed; ship.vy *= TUNING.maxSpeed / speed; }
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  // Dinding peta: pantulkan pelan.
  const m = TUNING.mapMargin;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > TUNING.width - m) { ship.x = TUNING.width - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > TUNING.height - m) { ship.y = TUNING.height - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Jejak cahaya pendek.
  state.trail.push({ x: ship.x, y: ship.y });
  if (state.trail.length > TUNING.trailLength) state.trail.shift();

  // Bahan bakar: sedikit terus-menerus, lebih saat mesin menyala.
  let drain = TUNING.fuelIdle;
  if (thrusting) drain += TUNING.fuelThrust;
  if (input.brake) drain += TUNING.fuelBrake;
  state.fuel -= drain * dt;
  if (state.fuel <= 0) { state.fuel = 0; finish(state, 'fuel'); return; }

  // Asteroid bergerak pelan dan memantul di tepi.
  for (const a of state.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += dt * 0.2;
    if (a.x < 40 || a.x > TUNING.width - 40) a.vx *= -1;
    if (a.y < 40 || a.y > TUNING.height - 40) a.vy *= -1;
  }

  // Pemindaian: dekat + lambat + planet sektor ini belum dipindai.
  const sp2 = Math.hypot(ship.vx, ship.vy);
  state.scanTarget = null;
  for (const p of state.planets) {
    if (p.sector !== state.sector || p.scanned) { p.scanProgress = 0; continue; }
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - p.r;
    if (d < TUNING.scanRange && sp2 < TUNING.scanMaxSpeed) {
      state.scanTarget = p;
      p.scanProgress += dt / TUNING.scanSeconds;
      if (p.scanProgress >= 1) {
        p.scanned = true; p.scanProgress = 0; p.flash = 1;
        state.score += p.value;
        state.fuel = Math.min(100, state.fuel + TUNING.fuelPerDiscovery);
        addLog(state, p.name, p.note);
        state.message = `Penemuan: ${p.name} tercatat! +${p.value} poin, +${TUNING.fuelPerDiscovery} bahan bakar.`;
        state.messageUntil = state.time + 3;
        // Sektor selesai? Buka sektor berikutnya.
        if (sectorPlanets(state).every((q) => q.scanned)) {
          if (state.sector < 3) {
            state.sector += 1;
            state.fuel = Math.min(100, state.fuel + TUNING.fuelSectorBonus);
            state.asteroids = makeAsteroids(state.seed, state.sector);
            state.flares = makeFlares(state.seed, state.sector);
            addLog(state, 'Sistem', `Sektor ${state.sector} — ${SECTOR_NAMES[state.sector]} — terbuka.`);
          } else {
            finish(state, 'win');
            return;
          }
        }
      }
    } else {
      p.scanProgress = Math.max(0, p.scanProgress - dt * 0.5);
    }
    if (p.flash > 0) p.flash -= dt;
  }

  // Tabrakan dengan planet.
  for (const p of state.planets) {
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d < p.r + TUNING.shipRadius) {
      const nx = (ship.x - p.x) / (d || 1); const ny = (ship.y - p.y) / (d || 1);
      ship.x = p.x + nx * (p.r + TUNING.shipRadius + 1);
      ship.y = p.y + ny * (p.r + TUNING.shipRadius + 1);
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) { ship.vx -= 2 * dot * nx; ship.vy -= 2 * dot * ny; ship.vx *= 0.6; ship.vy *= 0.6; }
      damage(state, 1);
      if (state.status !== 'playing') return;
    }
  }
  // Tabrakan dengan asteroid.
  for (const a of state.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + TUNING.shipRadius) {
      const nx = (ship.x - a.x) / (d || 1); const ny = (ship.y - a.y) / (d || 1);
      ship.x = a.x + nx * (a.r + TUNING.shipRadius + 1);
      ship.y = a.y + ny * (a.r + TUNING.shipRadius + 1);
      ship.vx = nx * 90; ship.vy = ny * 90;
      damage(state, 1);
      if (state.status !== 'playing') return;
    }
  }
  // Semburan bintang yang sedang menyala melukai kapal di dalamnya.
  for (const f of state.flares) {
    if (flarePhase(f, state.time) === 'active') {
      const d = Math.hypot(f.x - ship.x, f.y - ship.y);
      if (d < f.r) {
        damage(state, 1);
        if (state.status !== 'playing') return;
      }
    }
  }
}
