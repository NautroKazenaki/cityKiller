import { useSyncExternalStore } from 'react';

/**
 * Звук «Дела на столе».
 *
 * Пока своих записей нет, каждый эффект синтезируется Web Audio: машинка, штамп, шелест
 * бумаги, телефон, сирена, щелчок жетона, дождь. Как только в `src/assets/audio/` появится
 * файл с именем эффекта (`typewriter.mp3`, `stamp.ogg`, `rain.mp3`…), он подхватится сам
 * и заменит синтез — код трогать не нужно.
 */

export type SoundName =
  | 'key' // одна клавиша пишущей машинки
  | 'bell' // звонок каретки в конце строки
  | 'stamp' // удар резинового штампа
  | 'paper' // шелест бумаги
  | 'tick' // щелчок жетона
  | 'phone' // телефонный звонок: утро после убийства
  | 'siren' // далёкая сирена: машина едет на место преступления
  | 'car'; // машина переезжает в соседний район

export type AmbienceName = 'night' | 'day' | null;

const STORAGE_KEY = 'ck-sound';

interface SoundSettings {
  muted: boolean;
  volume: number; // 0..1
}

function loadSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SoundSettings>;
      return {
        muted: parsed.muted ?? false,
        volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.7
      };
    }
  } catch {
    /* повреждённая запись — значения по умолчанию */
  }
  return { muted: false, volume: 0.7 };
}

let settings = loadSettings();
const listeners = new Set<() => void>();

function emit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* приватный режим */
  }
  applyMasterGain();
  listeners.forEach(l => l());
}

export function setMuted(muted: boolean) {
  settings = { ...settings, muted };
  emit();
}

export function toggleMuted() {
  setMuted(!settings.muted);
}

export function setVolume(volume: number) {
  settings = { ...settings, volume: Math.min(1, Math.max(0, volume)), muted: false };
  emit();
}

export function useSoundSettings(): SoundSettings {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => settings
  );
}

// ==== файлы, если они есть ====
const FILES = import.meta.glob('../assets/audio/*.{mp3,ogg,wav,m4a}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>;

function fileFor(name: string): string | undefined {
  const entry = Object.entries(FILES).find(([path]) => {
    const base = path.split('/').pop()!.replace(/\.[^.]+$/, '');
    return base === name;
  });
  return entry?.[1];
}

/** Эффект → имя файла, которым его можно заменить */
const FILE_ALIAS: Record<SoundName, string> = {
  key: 'typewriter',
  bell: 'bell',
  stamp: 'stamp',
  paper: 'paper',
  tick: 'tick',
  phone: 'phone',
  siren: 'siren',
  car: 'car'
};

// ==== Web Audio ====
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
const decoded = new Map<string, AudioBuffer | 'loading' | 'failed'>();

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.connect(ctx.destination);
    applyMasterGain();
  }
  return ctx;
}

function applyMasterGain() {
  if (!ctx || !master) return;
  const target = settings.muted ? 0 : settings.volume;
  master.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
}

/** Браузер не даёт играть звук до первого жеста — будим контекст по первому клику/клавише */
let unlockInstalled = false;
export function installAudioUnlock() {
  if (unlockInstalled || typeof window === 'undefined') return;
  unlockInstalled = true;
  const unlock = () => {
    const c = audio();
    if (c && c.state === 'suspended') void c.resume();
    if (pendingAmbience !== undefined) {
      const next = pendingAmbience;
      pendingAmbience = undefined;
      setAmbience(next);
    }
  };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
}

function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    const len = c.sampleRate * 2;
    noiseBuffer = c.createBuffer(1, len, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function envelope(c: AudioContext, peak: number, attack: number, decay: number, at = c.currentTime) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(master!);
  return g;
}

function noiseBurst(
  c: AudioContext,
  opts: { type: BiquadFilterType; freq: number; q?: number; peak: number; attack: number; decay: number; at?: number }
) {
  const at = opts.at ?? c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = opts.type;
  f.frequency.value = opts.freq;
  f.Q.value = opts.q ?? 1;
  const g = envelope(c, opts.peak, opts.attack, opts.decay, at);
  src.connect(f).connect(g);
  src.start(at, Math.random() * 1.5);
  src.stop(at + opts.attack + opts.decay + 0.05);
}

function tone(
  c: AudioContext,
  opts: { type: OscillatorType; freq: number; to?: number; peak: number; attack: number; decay: number; at?: number }
) {
  const at = opts.at ?? c.currentTime;
  const osc = c.createOscillator();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freq, at);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, at + opts.attack + opts.decay);
  const g = envelope(c, opts.peak, opts.attack, opts.decay, at);
  osc.connect(g);
  osc.start(at);
  osc.stop(at + opts.attack + opts.decay + 0.05);
}

const SYNTH: Record<SoundName, (c: AudioContext) => void> = {
  key: c => {
    // удар рычага: короткий щелчок + призвук корпуса
    noiseBurst(c, { type: 'bandpass', freq: 2600 + Math.random() * 1400, q: 2.5, peak: 0.35, attack: 0.001, decay: 0.035 });
    tone(c, { type: 'triangle', freq: 180 + Math.random() * 60, peak: 0.12, attack: 0.001, decay: 0.05 });
  },
  bell: c => {
    tone(c, { type: 'sine', freq: 2093, peak: 0.12, attack: 0.002, decay: 0.9 });
    tone(c, { type: 'sine', freq: 4186, peak: 0.04, attack: 0.002, decay: 0.5 });
  },
  stamp: c => {
    tone(c, { type: 'sine', freq: 120, to: 45, peak: 0.7, attack: 0.002, decay: 0.22 });
    noiseBurst(c, { type: 'lowpass', freq: 900, peak: 0.45, attack: 0.001, decay: 0.09 });
  },
  paper: c => {
    noiseBurst(c, { type: 'highpass', freq: 2500, peak: 0.09, attack: 0.04, decay: 0.16 });
    noiseBurst(c, { type: 'bandpass', freq: 5200, q: 0.8, peak: 0.05, attack: 0.02, decay: 0.12, at: c.currentTime + 0.05 });
  },
  tick: c => {
    noiseBurst(c, { type: 'bandpass', freq: 1800, q: 4, peak: 0.18, attack: 0.001, decay: 0.025 });
  },
  phone: c => {
    // старый звонок: две трели по 0,4 с — молоточек между двумя чашками
    const t0 = c.currentTime;
    for (let burst = 0; burst < 2; burst++) {
      for (let i = 0; i < 16; i++) {
        const at = t0 + burst * 0.62 + i * 0.025;
        tone(c, { type: 'triangle', freq: i % 2 ? 1180 : 960, peak: 0.07, attack: 0.002, decay: 0.03, at });
      }
    }
  },
  siren: c => {
    // далеко и приглушённо: синус гуляет вверх-вниз через фильтр
    const at = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(560, at);
    for (let i = 0; i < 4; i++) {
      osc.frequency.linearRampToValueAtTime(820, at + i * 0.55 + 0.27);
      osc.frequency.linearRampToValueAtTime(560, at + i * 0.55 + 0.55);
    }
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.045, at + 0.5);
    g.gain.linearRampToValueAtTime(0, at + 2.2);
    osc.connect(f).connect(g).connect(master!);
    osc.start(at);
    osc.stop(at + 2.3);
  },
  car: c => {
    tone(c, { type: 'sawtooth', freq: 55, to: 80, peak: 0.08, attack: 0.08, decay: 0.45 });
    noiseBurst(c, { type: 'lowpass', freq: 400, peak: 0.08, attack: 0.1, decay: 0.4 });
  }
};

async function decode(c: AudioContext, url: string): Promise<AudioBuffer | null> {
  const known = decoded.get(url);
  if (known && known !== 'loading' && known !== 'failed') return known;
  if (known === 'failed' || known === 'loading') return null;
  decoded.set(url, 'loading');
  try {
    const res = await fetch(url);
    const buf = await c.decodeAudioData(await res.arrayBuffer());
    decoded.set(url, buf);
    return buf;
  } catch {
    decoded.set(url, 'failed');
    return null;
  }
}

function reducedMotionOrMuted(): boolean {
  return settings.muted || settings.volume === 0;
}

export function play(name: SoundName) {
  if (reducedMotionOrMuted()) return;
  const c = audio();
  if (!c || c.state !== 'running') return;
  const url = fileFor(FILE_ALIAS[name]);
  if (url) {
    const buf = decoded.get(url);
    if (buf && buf !== 'loading' && buf !== 'failed') {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(master!);
      src.start();
      return;
    }
    void decode(c, url);
    if (buf !== 'failed') return; // первый раз файл грузится — синтез не играем, чтобы не было двух звуков
  }
  SYNTH[name](c);
}

// ==== фоновая атмосфера ====
let ambienceName: AmbienceName = null;
let ambienceStop: (() => void) | null = null;
let pendingAmbience: AmbienceName | undefined;

/** Синтетический дождь: розовый шум через фильтры + редкие капли */
function synthRain(c: AudioContext, level: number): () => void {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 180;
  const g = c.createGain();
  g.gain.value = 0;
  g.gain.setTargetAtTime(level, c.currentTime, 1.2);
  src.connect(lp).connect(hp).connect(g).connect(master!);
  src.start();
  const drops = window.setInterval(() => {
    if (Math.random() < 0.55) {
      noiseBurst(c, {
        type: 'bandpass',
        freq: 2200 + Math.random() * 3000,
        q: 6,
        peak: level * (0.6 + Math.random()),
        attack: 0.001,
        decay: 0.03
      });
    }
  }, 140);
  return () => {
    window.clearInterval(drops);
    g.gain.setTargetAtTime(0, c.currentTime, 0.6);
    src.stop(c.currentTime + 3);
  };
}

/** Дневной гул города: низкий шум без капель */
function synthCity(c: AudioContext, level: number): () => void {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 320;
  const g = c.createGain();
  g.gain.value = 0;
  g.gain.setTargetAtTime(level, c.currentTime, 1.5);
  src.connect(lp).connect(g).connect(master!);
  src.start();
  return () => {
    g.gain.setTargetAtTime(0, c.currentTime, 0.8);
    src.stop(c.currentTime + 4);
  };
}

function fileLoop(c: AudioContext, url: string, level: number): () => void {
  const el = new Audio(url);
  el.loop = true;
  const node = c.createMediaElementSource(el);
  const g = c.createGain();
  g.gain.value = 0;
  g.gain.setTargetAtTime(level, c.currentTime, 1.2);
  node.connect(g).connect(master!);
  void el.play().catch(() => {});
  return () => {
    g.gain.setTargetAtTime(0, c.currentTime, 0.6);
    window.setTimeout(() => el.pause(), 2500);
  };
}

/**
 * Ночь — дождь (или `night.mp3`), день — гул города (или `day.mp3`, например джазовый луп).
 * Повторный вызов с тем же именем ничего не делает.
 */
export function setAmbience(name: AmbienceName) {
  if (name === ambienceName && ambienceStop) return;
  const c = audio();
  if (!c || c.state !== 'running') {
    // контекст ещё спит: включим после первого жеста
    pendingAmbience = name;
    return;
  }
  ambienceStop?.();
  ambienceStop = null;
  ambienceName = name;
  if (!name) return;
  const url = fileFor(name);
  if (url) ambienceStop = fileLoop(c, url, 0.5);
  else ambienceStop = name === 'night' ? synthRain(c, 0.05) : synthCity(c, 0.035);
}

/** Пишущая машинка: щелчок на каждый видимый символ, без пробелов */
export function playKeyFor(char: string) {
  if (char.trim()) play('key');
}
