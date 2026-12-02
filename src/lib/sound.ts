// Tiny synthesized UI sound kit — no audio files needed.

let ctx: AudioContext | null = null;
let enabled = true;
const listeners = new Set<(on: boolean) => void>();

const ac = () => {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
};

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.12, slideTo?: number, delay = 0) {
  const c = ac();
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function click(vol = 0.25, hp = 2000) {
  const c = ac();
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 0.03);
  const f = c.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = hp;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.03);
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export type Sfx = "tick" | "click" | "key" | "boop" | "lock" | "open" | "close" | "toggle";

export const sound = {
  get enabled() {
    return enabled;
  },
  setEnabled(on: boolean) {
    enabled = on;
    listeners.forEach((l) => l(on));
  },
  subscribe(fn: (on: boolean) => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  play(name: Sfx) {
    if (!enabled) return;
    try {
      switch (name) {
        case "tick": return click(0.12, 4000);
        case "click": return click(0.3, 1500);
        case "key": click(0.35, 800); return tone(140, 0.06, "triangle", 0.15);
        case "boop": return tone(520 + Math.random() * 200, 0.22, "sine", 0.18, 260);
        case "lock": tone(660, 0.12, "square", 0.05); return tone(990, 0.25, "square", 0.05, undefined, 0.1);
        case "open": return tone(440, 0.08, "triangle", 0.1, 660);
        case "close": return tone(660, 0.08, "triangle", 0.1, 440);
        case "toggle": click(0.3, 1200); return tone(220, 0.05, "square", 0.04);
      }
    } catch {
      /* audio unavailable */
    }
  },
  /** Continuous radio static whose loudness you control (0..1). */
  createStatic() {
    const c = ac();
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 2);
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = 0;
    src.connect(bp).connect(g).connect(c.destination);
    src.start();
    return {
      setLevel(v: number) {
        g.gain.setTargetAtTime(enabled ? v * 0.08 : 0, c.currentTime, 0.05);
      },
      stop() {
        g.gain.setTargetAtTime(0, c.currentTime, 0.1);
        setTimeout(() => src.stop(), 600);
      },
    };
  },
};
