// main.js — pengikat utama: putaran permainan dengan langkah waktu tetap.
// Membaca query ?shot= &seed=, mengikat masukan, bunyi, dan gambar.
import { TUNING } from './tuning.js';
import { createState, update, startMission, nearestPlanet } from './world.js';
import { createInput } from './input.js';
import { render, PAUSE_BUTTON, RESTART_BUTTON, START_BUTTON } from './render.js';
import { applyScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = TUNING.width;
canvas.height = TUNING.height;

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const state = createState(seed);
const input = createInput(canvas);
input.pauseOnBlur(state);

// Bunyi dari kode (osilator WebAudio), tanpa aset luar.
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtx = null; } }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function beep(freq, dur, type = 'sine', gain = 0.08) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(); o.stop(audioCtx.currentTime + dur);
}
let lastLogCount = 0;
let lastHull = TUNING.hullStart;
let thrustHum = null;
function soundTick() {
  if (state.log.length > lastLogCount) { beep(880, 0.35, 'sine', 0.1); beep(1320, 0.25, 'sine', 0.06); lastLogCount = state.log.length; }
  if (state.hull < lastHull) { beep(90, 0.3, 'sawtooth', 0.14); lastHull = state.hull; }
  if (state.scanTarget && !thrustHum) beep(660, 0.15, 'sine', 0.05);
}

function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

function handleClicks() {
  while (input.clicks.length) {
    const p = input.clicks.shift();
    ensureAudio();
    if (state.status === 'title' && inRect(p, START_BUTTON)) { startMission(state); lastLogCount = 0; lastHull = TUNING.hullStart; return; }
    if (state.status === 'over' && inRect(p, RESTART_BUTTON)) { startMission(state); lastLogCount = 0; lastHull = TUNING.hullStart; return; }
    if ((state.status === 'playing' || state.status === 'paused') && inRect(p, PAUSE_BUTTON)) {
      state.status = state.status === 'playing' ? 'paused' : 'playing';
      return;
    }
    if (state.status === 'playing') {
      // Klik planet menandainya sebagai tujuan.
      let best = null; let bestD = 60;
      for (const pl of state.planets) {
        const d = Math.hypot(pl.x - p.x, pl.y - p.y);
        if (d < pl.r + 20 && d < bestD + pl.r) { best = pl; bestD = d; }
      }
      if (best) { state.targetId = best.id; beep(520, 0.1, 'sine', 0.05); }
    }
  }
}

function handleKeys() {
  const k = input.pressedKey;
  input.pressedKey = null;
  if (!k) return;
  ensureAudio();
  if (k === 'Enter' && state.status === 'title') { startMission(state); lastLogCount = 0; lastHull = TUNING.hullStart; }
  else if (k === 'KeyP' && (state.status === 'playing' || state.status === 'paused')) {
    state.status = state.status === 'playing' ? 'paused' : 'playing';
  } else if (k === 'KeyR' && state.status === 'over') { startMission(state); lastLogCount = 0; lastHull = TUNING.hullStart; }
}

// Adegan screenshot: lompat langsung ke keadaan panggung, tanpa keacakan.
if (shot) {
  applyScene(state, shot, seed);
  // Bekukan waktu adegan agar render identik: jangan jalankan update.
  state.frozen = true;
} else {
  state.frozen = false;
}

// Putaran permainan: langkah waktu tetap 1/60 detik.
const STEP = 1 / 60;
let acc = 0; let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleKeys();
  handleClicks();
  if (!state.frozen && state.status === 'playing') {
    acc += dt;
    while (acc >= STEP) { update(state, input, STEP); acc -= STEP; if (state.status !== 'playing') break; }
    soundTick();
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Untuk pengujian otomatis: state permainan yang sedang berjalan.
window.__game = { state, input, TUNING, nearestPlanet };
