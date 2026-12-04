// render.js — menggambar semua yang ada di layar ke kanvas 2D.
// Tidak mengubah aturan game; hanya membaca state dan melukisnya.
import { TUNING, SECTOR_NAMES, COLORS } from './tuning.js';
import { flarePhase, nearestPlanet } from './world.js';

export const PAUSE_BUTTON = { x: 1150, y: 52, w: 104, h: 34 };
export const RESTART_BUTTON = { x: 540, y: 600, w: 200, h: 52 };
export const START_BUTTON = { x: 490, y: 520, w: 300, h: 56 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlanet(ctx, p, time, sector) {
  ctx.save();
  ctx.translate(p.x, p.y);
  // Cincin, bila ada, digambar dulu sebagian di belakang.
  if (p.ring) {
    ctx.strokeStyle = p.ring; ctx.globalAlpha = 0.75; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.5, -0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const g = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, p.r * 0.1, 0, 0, p.r);
  g.addColorStop(0, p.band); g.addColorStop(0.55, p.color); g.addColorStop(1, '#1a1440');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
  // Pita warna.
  ctx.strokeStyle = p.band; ctx.globalAlpha = 0.55; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -p.r * 0.25, p.r * 0.82, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, p.r * 0.3, p.r * 0.8, Math.PI + 0.3, Math.PI * 2 - 0.3); ctx.stroke();
  ctx.globalAlpha = 1;
  if (p.ring) {
    ctx.strokeStyle = p.ring; ctx.globalAlpha = 0.9; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.5, -0.4, 0, Math.PI); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Planet yang sudah dipindai bertanda centang; yang bisa dipindai berdenyut.
  if (p.scanned) {
    ctx.strokeStyle = '#7ef0c1'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-3, 8); ctx.lineTo(12, -8); ctx.stroke();
  } else if (p.sector === sector) {
    const pulse = 0.5 + 0.3 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(255, 209, 102, ${pulse})`; ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(0, 0, p.r + 10, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Kilau saat baru dipindai.
  if (p.flash > 0) {
    ctx.strokeStyle = `rgba(126, 240, 193, ${p.flash})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, p.r + 14, 0, Math.PI * 2); ctx.stroke();
  }
  // Nama dunia di bawah planet.
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(p.name, 0, p.r + 14);
  ctx.restore();
}

function drawShip(ctx, state) {
  const ship = state.ship;
  // Jejak cahaya pendek.
  ctx.save();
  state.trail.forEach((t, i) => {
    ctx.globalAlpha = (i / state.trail.length) * 0.35;
    ctx.fillStyle = COLORS.trail;
    ctx.beginPath(); ctx.arc(t.x, t.y, 3.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.invuln > 0 && Math.floor(state.time * 8) % 2 === 0) ctx.globalAlpha = 0.45;
  // Api pendorong saat mesin menyala.
  if (ship.thrusting) {
    ctx.fillStyle = COLORS.flame;
    ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-24 - Math.sin(state.time * 9) * 3, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-6, 0); ctx.lineTo(-11, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b3a6e';
  ctx.beginPath(); ctx.arc(3, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Panel atas.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 16, 12, 420, 64, 10); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('BAHAN BAKAR', 30, 32);
  const fuelW = 300;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 30, 40, fuelW, 16, 8); ctx.fill();
  ctx.fillStyle = state.fuel < 25 ? COLORS.fuelLow : COLORS.fuel;
  roundRect(ctx, 30, 40, fuelW * Math.max(0, state.fuel) / 100, 16, 8); ctx.fill();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${Math.ceil(state.fuel)}`, 340, 56);

  // Skor di tengah atas.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 540, 12, 200, 64, 10); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.muted; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SKOR', 640, 32);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(`${state.score}`, 640, 62);

  // Lambung + sektor + tombol jeda di kanan atas.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 1000, 12, 264, 64, 10); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.muted; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('LAMBUNG', 1014, 32);
  for (let i = 0; i < TUNING.hullStart; i++) {
    ctx.fillStyle = i < state.hull ? '#ff8fa3' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.moveTo(1024 + i * 26, 40); ctx.lineTo(1016 + i * 26, 56); ctx.lineTo(1032 + i * 26, 56); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`Sektor ${state.sector} — ${SECTOR_NAMES[state.sector]}`, 1100, 48);
  ctx.fillStyle = 'rgba(150,180,255,0.18)';
  roundRect(ctx, PAUSE_BUTTON.x, PAUSE_BUTTON.y, PAUSE_BUTTON.w, PAUSE_BUTTON.h, 8); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.status === 'paused' ? 'Lanjut (P)' : 'Jeda (P)', PAUSE_BUTTON.x + 52, PAUSE_BUTTON.y + 22);
}

function drawLog(ctx, state) {
  const x = 1000; const y = 92; const w = 264;
  const h = 34 + state.log.length * 44;
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, x, y, w, Math.min(h, 400), 10); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`LOG PENEMUAN  ${state.log.length}/7`, x + 14, y + 24);
  ctx.font = '13px system-ui, sans-serif';
  state.log.slice(-7).forEach((entry, i) => {
    const ey = y + 46 + i * 44;
    const isNew = state.time - entry.at < 2.5;
    ctx.fillStyle = isNew ? COLORS.logNew : COLORS.accent;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(entry.name, x + 14, ey);
    ctx.fillStyle = isNew ? COLORS.text : COLORS.muted;
    ctx.font = '12px system-ui, sans-serif';
    wrapText(ctx, entry.text, x + 14, ey + 15, w - 28, 14);
  });
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lh; }
    else line = test;
  }
  ctx.fillText(line, x, yy);
}

function drawBottom(ctx, state) {
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 16, 664, 968, 44, 10); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  const near = nearestPlanet(state);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  if (state.status === 'over') {
    ctx.fillText(state.reason === 'win' ? 'Misi selesai — semua dunia tercatat!' : state.reason === 'fuel' ? 'Bahan bakar habis — misi berakhir.' : 'Lambung habis — misi berakhir.', 30, 692);
  } else if (near) {
    ctx.fillText(`Tujuan terdekat: ${near.planet.name} — ${near.distance} unit  •  Nilai ${near.planet.value}`, 30, 692);
  } else {
    ctx.fillText('Semua dunia tercatat. Hebat!', 30, 692);
  }
  if (state.message && state.time < state.messageUntil) {
    ctx.fillStyle = COLORS.accent; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.message, 640, 640);
  }
}

function drawOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
  ctx.fillRect(0, 0, TUNING.width, TUNING.height);
  ctx.textAlign = 'center';
  if (state.status === 'title') {
    ctx.fillStyle = COLORS.accent; ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('SUAR TERAKHIR', 640, 190);
    ctx.fillStyle = COLORS.text; ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Petakan tujuh dunia Virela sebelum bintang padam.', 640, 245);
    ctx.fillStyle = COLORS.muted; ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Dorong dengan panah / WASD — kapal melayang, jadi rem lebih awal.', 640, 300);
    ctx.fillText('Dekati planet dan terbang pelan sampai pemindaian selesai.', 640, 330);
    ctx.fillText('Spasi: rem darurat  •  Klik planet: tandai tujuan  •  P: jeda  •  R: mulai ulang', 640, 360);
    ctx.fillStyle = COLORS.accent;
    roundRect(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 12); ctx.fill();
    ctx.fillStyle = '#1a1440'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Mulai Misi  (Enter)', 640, START_BUTTON.y + 36);
  } else if (state.status === 'paused') {
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('JEDA', 640, 330);
    ctx.fillStyle = COLORS.muted; ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Tekan P atau tombol Lanjut untuk bermain lagi.', 640, 380);
  } else if (state.status === 'over') {
    ctx.fillStyle = COLORS.accent; ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(state.reason === 'win' ? 'MISI SELESAI — PETA LENGKAP' : 'MISI BERAKHIR', 640, 130);
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText(`${state.finalScore}`, 640, 220);
    ctx.fillStyle = COLORS.muted; ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('SKOR AKHIR', 640, 255);
    ctx.textAlign = 'left';
    ctx.font = '17px system-ui, sans-serif';
    const found = state.planets.filter((p) => p.scanned);
    found.forEach((p, i) => {
      ctx.fillStyle = COLORS.text;
      ctx.fillText(`${i + 1}. ${p.name} — ${p.value} poin`, 470, 300 + i * 30);
    });
    for (let i = found.length; i < 7; i++) {
      ctx.fillStyle = 'rgba(159,176,216,0.6)';
      ctx.fillText(`${i + 1}. — belum tercatat —`, 470, 300 + i * 30);
    }
    if (state.reason === 'win') {
      ctx.fillStyle = COLORS.accent; ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`Bonus bahan bakar sisa: +${state.fuelBonus}   •   Bonus lambung sisa: +${state.hullBonus}`, 470, 520);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    roundRect(ctx, RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.w, RESTART_BUTTON.h, 12); ctx.fill();
    ctx.fillStyle = '#1a1440'; ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Mulai Lagi  (R)', 640, RESTART_BUTTON.y + 34);
  }
}

export function render(ctx, state) {
  const { width, height } = TUNING;
  // Langit.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, COLORS.sky); sky.addColorStop(1, COLORS.skyEdge);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  // Nebula.
  for (const n of state.nebulas) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // Bintang berkelip.
  for (const s of state.stars) {
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(state.time * s.sp + s.tw));
    ctx.fillStyle = COLORS.star;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Bintang Virela di tengah kiri.
  const starG = ctx.createRadialGradient(150, 360, 0, 150, 360, 90);
  starG.addColorStop(0, 'rgba(255, 240, 200, 0.95)'); starG.addColorStop(0.25, 'rgba(255, 200, 110, 0.5)'); starG.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = starG; ctx.beginPath(); ctx.arc(150, 360, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(150, 360, 16, 0, Math.PI * 2); ctx.fill();

  // Zona semburan.
  for (const f of state.flares) {
    const phase = flarePhase(f, state.time);
    if (phase === 'calm') continue;
    const blink = phase === 'warn' ? (Math.floor(state.time * 4) % 2 === 0 ? 0.5 : 1) : 1;
    ctx.globalAlpha = blink;
    ctx.fillStyle = phase === 'warn' ? COLORS.flareWarn : COLORS.flareActive;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = phase === 'warn' ? '#ffb450' : '#ff7840';
    ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(phase === 'warn' ? 'SEMBURAN!' : 'AWAS!', f.x, f.y - f.r - 8);
  }
  // Asteroid.
  for (const a of state.asteroids) {
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot);
    ctx.fillStyle = COLORS.asteroid;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.r * (0.75 + ((i * 37) % 10) / 40);
      const px = Math.cos(ang) * rr; const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Garis tujuan putus-putus.
  if (state.targetId) {
    const t = state.planets.find((p) => p.id === state.targetId);
    if (t && !t.scanned) {
      ctx.strokeStyle = COLORS.target; ctx.setLineDash([6, 8]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(state.ship.x, state.ship.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Planet sektor ini penuh; sektor lain redup.
  for (const p of state.planets) {
    if (p.sector !== state.sector) { ctx.save(); ctx.globalAlpha = 0.35; drawPlanet(ctx, p, state.time, state.sector); ctx.restore(); }
  }
  for (const p of state.planets) if (p.sector === state.sector) drawPlanet(ctx, p, state.time, state.sector);
  // Cincin pemindai yang mengecil.
  if (state.scanTarget) {
    const p = state.scanTarget;
    const prog = p.scanProgress;
    ctx.strokeStyle = COLORS.scan; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 22 - prog * 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = COLORS.scan; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Memindai… ${Math.round(prog * 100)}%`, p.x, p.y - p.r - 30);
  }
  drawShip(ctx, state);
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawBottom(ctx, state);
  if (state.status !== 'playing') drawOverlay(ctx, state);
}
