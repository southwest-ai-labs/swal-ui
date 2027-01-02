// studioSound.js — Motor procedural de sonidos táctiles NLE (Web Audio API, cero dependencias)
// Inspirado en hardware de estudio: click mecánico de consola, claqueta/shutter, chime cálido y thud apagado.

export const STUDIO_SOUND_KEY = 'swal.studio.sound.v1';
export const STUDIO_MOTION_KEY = 'swal.studio.motion.v1';

/** @typedef {'tick' | 'shutter' | 'chime' | 'dismiss' | 'error'} StudioSoundKind */

/** @type {AudioContext | null} */
let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function isStudioSoundEnabled() {
  if (typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem(STUDIO_SOUND_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return false;
  }
}

export function setStudioSoundEnabled(enabled) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STUDIO_SOUND_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function isStudioReducedMotion() {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(STUDIO_MOTION_KEY) === 'reduced';
  } catch {
    return false;
  }
}

export function applyStudioMotionPreference(reduced = isStudioReducedMotion()) {
  if (typeof document === 'undefined') return;
  if (reduced) {
    document.documentElement.dataset.studioMotion = 'reduced';
  } else {
    delete document.documentElement.dataset.studioMotion;
  }
}

export function setStudioReducedMotion(reduced) {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STUDIO_MOTION_KEY, reduced ? 'reduced' : 'full');
    } catch {
      // ignore storage errors
    }
  }
  applyStudioMotionPreference(reduced);
}

/**
 * Reproduce un sonido procedural original del tema Stitch Creative OS.
 * Falla en silencio en SSR, pruebas headless o navegadores sin Web Audio.
 *
 * @param {StudioSoundKind} kind
 * @param {{ force?: boolean; volume?: number }} [options]
 */
export function playStudioSound(kind = 'tick', options = {}) {
  const { force = false, volume = 0.08 } = options;
  if (!force && !isStudioSoundEnabled()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.max(0.001, Math.min(0.25, volume)), now);
  master.connect(ctx.destination);

  if (kind === 'tick') {
    // Click mecánico seco de consola / selector NLE (4 ms)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.016);
    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.02);
    return;
  }

  if (kind === 'shutter') {
    // Doble transitorio estilo claqueta / obturador de cámara
    const hits = [
      { offset: 0, startFreq: 1120, endFreq: 290, dur: 0.022, amp: 0.85 },
      { offset: 0.026, startFreq: 1680, endFreq: 520, dur: 0.018, amp: 0.55 },
    ];
    for (const h of hits) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(h.startFreq, now + h.offset);
      osc.frequency.exponentialRampToValueAtTime(h.endFreq, now + h.offset + h.dur);
      gain.gain.setValueAtTime(h.amp, now + h.offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + h.offset + h.dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + h.offset);
      osc.stop(now + h.offset + h.dur + 0.004);
    }
    return;
  }

  if (kind === 'chime') {
    // Acorde cálido de 2 notas (D5 → A5) para confirmación / publicación
    const notes = [
      { offset: 0, freq: 587.33, dur: 0.14, amp: 0.65 },
      { offset: 0.065, freq: 880.0, dur: 0.19, amp: 0.55 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.offset);
      gain.gain.setValueAtTime(0.001, now + n.offset);
      gain.gain.linearRampToValueAtTime(n.amp, now + n.offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.offset + n.dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + n.offset);
      osc.stop(now + n.offset + n.dur + 0.01);
    }
    return;
  }

  if (kind === 'dismiss') {
    // Pulso grave apagado al cerrar modal o cancelar
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.055);
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.065);
    return;
  }

  if (kind === 'error') {
    // Doble pulso amortiguado para alerta de validación
    const pulses = [0, 0.075];
    for (const offset of pulses) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(195, now + offset);
      osc.frequency.exponentialRampToValueAtTime(135, now + offset + 0.05);
      gain.gain.setValueAtTime(0.75, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    }
  }
}
