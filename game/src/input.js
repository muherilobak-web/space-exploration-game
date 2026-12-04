// input.js — masukan dari papan ketik dan tetikus.
// Mengumpulkan tombol yang ditekan dan klik, tanpa tahu apa pun soal aturan game.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    left: false, right: false, up: false, down: false, brake: false,
    clicks: [], // {x, y} dalam koordinat kanvas 1280x720
    pressedKey: null, // kode tombol terakhir yang ditekan (untuk P/R/Enter)
  };

  function refresh() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.brake = keys.has('Space');
  }

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressedKey = e.code;
    keys.add(e.code);
    refresh();
  }
  function onKeyUp(e) { keys.delete(e.code); refresh(); }
  function onBlur() { keys.clear(); refresh(); }
  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    input.clicks.push({ x, y });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('click', onClick);
  // Sentuhan di layar sentuh diperlakukan seperti klik tetikus.
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (t) onClick(t);
  }, { passive: true });

  input.destroy = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('click', onClick);
  };
  // Jeda otomatis saat jendela kehilangan fokus, agar kapal tidak melayang tanpa awak.
  input.pauseOnBlur = (state) => {
    window.addEventListener('blur', () => { if (state.status === 'playing') state.status = 'paused'; });
  };
  return input;
}
