// Все звуки синтезирует браузер: ни одного файла. Чем длиннее серия, тем выше звенит монета.
let ctx = null;
let out = null;
let musicBus = null;
let noise = null;
export const sound = { on: true, music: true };

export function wake() {
  if (!ctx) {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    const squeeze = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    musicBus = ctx.createGain();
    out.connect(squeeze); musicBus.connect(squeeze); squeeze.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    volume();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function volume() {
  if (!ctx) return;
  out.gain.value = sound.on ? 0.5 : 0;
  musicBus.gain.value = sound.music ? 0.16 : 0;
}
export const sleep = () => ctx?.state === 'running' && ctx.suspend();

function tone(freq, { at = 0, len = 0.12, type = 'triangle', gain = 0.3, slide = 0, bus = out } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + len);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  osc.connect(env).connect(bus);
  osc.start(t0); osc.stop(t0 + len + 0.02);
}
function hiss({ at = 0, len = 0.09, gain = 0.25, freq = 1800, q = 0.8, type = 'bandpass', bus = out } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = noise;
  filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  src.connect(filter).connect(env).connect(bus);
  src.start(t0, Math.random() * 0.3); src.stop(t0 + len + 0.02);
}

const SCALE = [0, 2, 4, 7, 9];
const note = (step, base = 392) => base * 2 ** ((SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

export const play = {
  squad: (by) => ({ sword: () => hiss({ gain: 0.09, freq: 2600, len: 0.05 }), archer: () => hiss({ gain: 0.05, freq: 4200, len: 0.035 }), mage: () => tone(300, { type: 'sine', slide: 0.5, gain: 0.13, len: 0.16 }), golem: () => { tone(90, { type: 'sine', slide: 0.5, gain: 0.34, len: 0.2 }); hiss({ gain: 0.12, freq: 400, len: 0.1 }); } })[by]?.(),
  early() { hiss({ gain: 0.22, freq: 1300 }); tone(170, { type: 'square', slide: 0.6, gain: 0.1, len: 0.09 }); },
  last(streak, perfect) {
    const step = Math.min(14, Math.floor(streak / 2));
    hiss({ gain: 0.3, freq: 900, len: 0.07 });
    tone(130, { type: 'sine', slide: 0.45, gain: 0.5, len: 0.14 });
    tone(note(step), { at: 0.015, gain: 0.26, len: 0.16 });
    tone(note(step + 2), { at: 0.075, gain: 0.24, len: 0.24 });
    if (perfect) { tone(note(step + 5), { at: 0.13, gain: 0.22, len: 0.3 }); tone(note(step + 7), { at: 0.18, gain: 0.16, len: 0.42, type: 'sine' }); }
  },
  deny() { tone(196, { type: 'sawtooth', slide: 0.55, gain: 0.12, len: 0.26 }); tone(147, { at: 0.07, type: 'triangle', slide: 0.6, gain: 0.2, len: 0.3 }); },
  blocked() { tone(820, { type: 'square', slide: 0.92, gain: 0.08, len: 0.12 }); tone(1230, { type: 'square', slide: 0.94, gain: 0.05, len: 0.16 }); },
  explode() { hiss({ type: 'lowpass', gain: 0.7, freq: 700, len: 0.42 }); tone(70, { type: 'sine', slide: 0.4, gain: 0.6, len: 0.4 }); },
  buy() { tone(note(5), { gain: 0.16, len: 0.08 }); tone(note(7), { at: 0.05, gain: 0.16, len: 0.14 }); },
  build() { [3, 5, 7, 10].forEach((s, i) => tone(note(s), { at: i * 0.07, gain: 0.2, len: 0.3 })); },
  level() { [2, 4, 7].forEach((s, i) => tone(note(s), { at: i * 0.06, type: 'sine', gain: 0.2, len: 0.35 })); },
  boss() { tone(98, { type: 'sawtooth', gain: 0.2, len: 0.7 }); tone(104, { at: 0.02, type: 'sawtooth', gain: 0.14, len: 0.7 }); hiss({ type: 'lowpass', gain: 0.4, freq: 300, len: 0.5 }); },
  fail() { [0, -2, -4].forEach((s, i) => tone(note(s, 262), { at: i * 0.16, gain: 0.2, len: 0.35 })); },
  win() { [0, 2, 4, 5, 7, 9, 10].forEach((s, i) => tone(note(s), { at: i * 0.09, gain: 0.22, len: 0.5 })); },
  horn() { tone(233, { type: 'sawtooth', gain: 0.14, len: 0.7 }); tone(349, { type: 'sawtooth', gain: 0.1, len: 0.7 }); },
  zone() { tone(note(9), { type: 'sine', gain: 0.05, len: 0.06 }); },
};

// Музыка: короткий рисунок из баса, аккорда и щелчков, свой лад на каждую главу.
const SONGS = [
  { root: 196, bpm: 96, chords: [0, 5, 3, 4], minor: false },
  { root: 165, bpm: 84, chords: [0, 3, 5, 4], minor: true },
  { root: 175, bpm: 104, chords: [0, 5, 6, 4], minor: true },
  { root: 147, bpm: 116, chords: [0, 0, 5, 6], minor: true },
];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
let beat = 0;
let nextAt = 0;
/** Вызывается каждый кадр и подкладывает ноты на четверть секунды вперёд. */
export function music(chapter, boss) {
  if (!ctx || ctx.state !== 'running' || !sound.music) return;
  const song = SONGS[chapter] ?? SONGS[3];
  const step = 60 / (song.bpm * (boss ? 1.18 : 1)) / 2;
  if (nextAt < ctx.currentTime - 1) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.25) {
    const at = nextAt - ctx.currentTime;
    const scale = song.minor ? MINOR : MAJOR;
    const degree = song.chords[Math.floor(beat / 8) % 4];
    const hz = (d) => song.root * 2 ** ((scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);
    if (beat % 4 === 0) tone(hz(degree) / 2, { at, type: 'triangle', gain: 0.8, len: step * 3, bus: musicBus });
    if (beat % 8 === 0) [0, 2, 4].forEach((d) => tone(hz(degree + d), { at, type: 'sine', gain: 0.3, len: step * 7.5, bus: musicBus }));
    if ([2, 3, 6, 7].includes(beat % 8)) tone(hz(degree + [0, 4, 2, 7][(beat + Math.floor(beat / 16)) % 4] + 7), { at, type: 'triangle', gain: 0.22, len: step * 1.4, bus: musicBus });
    if (beat % 2 === 1) hiss({ at, gain: 0.12, freq: 7000, len: 0.03, bus: musicBus });
    if (boss && beat % 2 === 0) tone(62, { at, type: 'sine', slide: 0.6, gain: 0.9, len: 0.12, bus: musicBus });
    nextAt += step;
    beat += 1;
  }
}
