// audio.js — every sound synthesized with WebAudio: no audio files, no
// network. Clicks have weight, locks clunk, the keypad beeps, and the
// storm mutters thunder now and then. The context is created lazily on
// the first user gesture, as browsers require.

let audioContext = null;
let masterGain = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  }
  const ContextClass = window.AudioContext || window.webkitAudioContext;
  if (!ContextClass) return null;
  audioContext = new ContextClass();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.16;
  masterGain.connect(audioContext.destination);
  return audioContext;
}

function tone({ frequency, endFrequency = null, duration = 0.15, type = 'sine', volume = 0.5, delay = 0 }) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
  }
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

function noiseBurst({ duration = 0.2, volume = 0.4, filterFrequency = 1200, delay = 0, type = 'lowpass' }) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    samples[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFrequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(start);
}

const SOUND_RECIPES = {
  click() {
    tone({ frequency: 620, endFrequency: 320, duration: 0.07, type: 'triangle', volume: 0.35 });
    noiseBurst({ duration: 0.04, volume: 0.12, filterFrequency: 3000, type: 'highpass' });
  },
  soft() {
    tone({ frequency: 300, endFrequency: 210, duration: 0.1, type: 'sine', volume: 0.22 });
  },
  pickup() {
    tone({ frequency: 880, duration: 0.12, type: 'triangle', volume: 0.3 });
    tone({ frequency: 1318, duration: 0.18, type: 'triangle', volume: 0.28, delay: 0.07 });
  },
  rattle() {
    for (let i = 0; i < 3; i += 1) {
      noiseBurst({ duration: 0.06, volume: 0.3, filterFrequency: 2600, type: 'bandpass', delay: i * 0.09 });
    }
    tone({ frequency: 180, endFrequency: 120, duration: 0.2, type: 'square', volume: 0.08 });
  },
  unlock() {
    tone({ frequency: 520, duration: 0.08, type: 'square', volume: 0.12 });
    noiseBurst({ duration: 0.1, volume: 0.35, filterFrequency: 900, delay: 0.08 });
    tone({ frequency: 392, duration: 0.22, type: 'triangle', volume: 0.35, delay: 0.16 });
    tone({ frequency: 784, duration: 0.3, type: 'triangle', volume: 0.3, delay: 0.24 });
  },
  paper() {
    noiseBurst({ duration: 0.28, volume: 0.22, filterFrequency: 3800, type: 'highpass' });
  },
  tick() {
    noiseBurst({ duration: 0.035, volume: 0.3, filterFrequency: 4200, type: 'highpass' });
    tone({ frequency: 1100, duration: 0.04, type: 'square', volume: 0.06 });
  },
  compartment() {
    tone({ frequency: 240, endFrequency: 140, duration: 0.25, type: 'triangle', volume: 0.4 });
    noiseBurst({ duration: 0.18, volume: 0.25, filterFrequency: 700, delay: 0.05 });
    tone({ frequency: 1046, duration: 0.35, type: 'sine', volume: 0.3, delay: 0.22 });
    tone({ frequency: 1568, duration: 0.45, type: 'sine', volume: 0.22, delay: 0.32 });
  },
  clunk() {
    tone({ frequency: 130, endFrequency: 70, duration: 0.22, type: 'sine', volume: 0.65 });
    noiseBurst({ duration: 0.09, volume: 0.3, filterFrequency: 600 });
  },
  power() {
    tone({ frequency: 90, endFrequency: 180, duration: 0.6, type: 'sawtooth', volume: 0.1 });
    tone({ frequency: 523, duration: 0.4, type: 'sine', volume: 0.25, delay: 0.15 });
    tone({ frequency: 784, duration: 0.55, type: 'sine', volume: 0.25, delay: 0.3 });
    noiseBurst({ duration: 0.5, volume: 0.06, filterFrequency: 5000, type: 'highpass', delay: 0.1 });
  },
  hum() {
    tone({ frequency: 120, duration: 0.5, type: 'sawtooth', volume: 0.07 });
    tone({ frequency: 240, duration: 0.5, type: 'sine', volume: 0.08 });
  },
  ratchet() {
    for (let i = 0; i < 6; i += 1) {
      noiseBurst({
        duration: 0.045,
        volume: 0.28,
        filterFrequency: 1800 + i * 160,
        type: 'bandpass',
        delay: i * 0.075,
      });
    }
    tone({ frequency: 196, endFrequency: 147, duration: 0.5, type: 'triangle', volume: 0.18 });
  },
  chime() {
    [659, 880, 1108, 1318].forEach((frequency, i) => {
      tone({ frequency, duration: 0.7, type: 'sine', volume: 0.26, delay: i * 0.13 });
    });
  },
  beep() {
    tone({ frequency: 987, duration: 0.09, type: 'square', volume: 0.1 });
  },
  buzz() {
    tone({ frequency: 155, duration: 0.32, type: 'sawtooth', volume: 0.22 });
    tone({ frequency: 147, duration: 0.32, type: 'sawtooth', volume: 0.18, delay: 0.02 });
  },
  door() {
    noiseBurst({ duration: 1.1, volume: 0.4, filterFrequency: 320 });
    tone({ frequency: 82, endFrequency: 55, duration: 1.1, type: 'sine', volume: 0.6 });
    [523, 659, 784, 1046].forEach((frequency, i) => {
      tone({ frequency, duration: 1.2, type: 'triangle', volume: 0.24, delay: 0.55 + i * 0.16 });
    });
  },
  thunder() {
    noiseBurst({ duration: 2.4, volume: 0.5, filterFrequency: 140 });
    noiseBurst({ duration: 1.4, volume: 0.3, filterFrequency: 90, delay: 0.35 });
    tone({ frequency: 55, endFrequency: 38, duration: 2.2, type: 'sine', volume: 0.4 });
  },
};

export function playSound(name) {
  const recipe = SOUND_RECIPES[name] ?? SOUND_RECIPES.click;
  try {
    recipe();
  } catch {
    // Sound is seasoning; a blocked audio context must never stop the game.
  }
}
