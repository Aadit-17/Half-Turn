export interface MatchAudio {
  /** Must be called from a user gesture (click) to unlock the AudioContext; safe to call repeatedly. */
  start(): void;
  /** Crowd bed level 0..1 (0.3 normal, 0.7 attack building, 1 big chance). Smoothly ramps. */
  crowd(intensity: number): void;
  /** Ball strike; power 0..1 (short pass ~0.3, long ball ~0.6, shot ~1). */
  kick(power: number): void;
  /** Ball being controlled / trapped. */
  touch(): void;
  /** Referee whistle: 'short' (start of moment), 'long' (end). */
  whistle(kind: 'short' | 'long'): void;
  /** Crowd reaction: 'goal' big roar, 'chance' rising "ooh", 'groan' disappointed. */
  react(kind: 'goal' | 'chance' | 'groan'): void;
  /** Teammate shout bed, very short and low: 'manon' urgent, 'time' calm. Use a filtered noise/formant burst, not speech synthesis. */
  shout(kind: 'manon' | 'time'): void;
  /** Footstep tick while the player runs; called by the engine at stride rate. */
  step(): void;
  setMuted(muted: boolean): void;
  readonly muted: boolean;
}

const MUTE_KEY = 'firsttouch.muted';
const MASTER_LEVEL = 0.6;
// The bed sits well under the one-shots so kicks and whistles always read.
const BED_MAX = 0.22;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const rand = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

function readMuted(): boolean {
  try {
    return globalThis.localStorage?.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeMuted(m: boolean): void {
  try {
    globalThis.localStorage?.setItem(MUTE_KEY, m ? '1' : '0');
  } catch {
    /* storage blocked: mute still works for this session */
  }
}

function makeContext(): AudioContext | null {
  try {
    const w = globalThis as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}

function pinkBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  // Paul Kellet's pink filter: a murmur, not the hiss white noise gives.
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return buf;
}

function brownBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
  return buf;
}

function whiteBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  fx: GainNode;
  bedGain: GainNode;
  bedLow: BiquadFilterNode;
  pink: AudioBuffer;
  white: AudioBuffer;
}

export function createAudio(): MatchAudio {
  let eng: Engine | null = null;
  let failed = false;
  let muted = readMuted();
  let intensity = 0.3;

  // Tear a one-shot graph down when its last source ends so nodes never pile up.
  const release = (src: AudioScheduledSourceNode, nodes: AudioNode[]): void => {
    src.onended = () => {
      for (const n of nodes) {
        try {
          n.disconnect();
        } catch {
          /* already disconnected */
        }
      }
    };
  };

  const noiseSrc = (e: Engine, buf: AudioBuffer, loop = false): AudioBufferSourceNode => {
    const s = e.ctx.createBufferSource();
    s.buffer = buf;
    s.loop = loop;
    return s;
  };

  const build = (ctx: AudioContext): Engine => {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_LEVEL;
    master.connect(comp);

    const fx = ctx.createGain();
    fx.gain.value = 1;
    fx.connect(master);

    const pink = pinkBuffer(ctx, 4);
    const brown = brownBuffer(ctx, 4);
    const white = whiteBuffer(ctx, 1);

    // Crowd bed: brown rumble + pink chatter band, each with its own swell gain.
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0;
    const bedLow = ctx.createBiquadFilter();
    bedLow.type = 'lowpass';
    bedLow.frequency.value = 1400;
    bedLow.Q.value = 0.5;
    bedGain.connect(bedLow);
    bedLow.connect(master);

    const layers: { buf: AudioBuffer; type: BiquadFilterType; f: number; q: number; g: number }[] = [
      { buf: brown, type: 'lowpass', f: 380, q: 0.7, g: 0.9 },
      { buf: pink, type: 'bandpass', f: 650, q: 0.6, g: 0.55 },
      { buf: pink, type: 'bandpass', f: 1300, q: 0.9, g: 0.25 },
    ];
    const swells: GainNode[] = [];
    for (const l of layers) {
      const s = ctx.createBufferSource();
      s.buffer = l.buf;
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = l.type;
      f.frequency.value = l.f;
      f.Q.value = l.q;
      const g = ctx.createGain();
      g.gain.value = l.g;
      s.connect(f).connect(g).connect(bedGain);
      // Offset starts so the looped buffers don't phase-align into an audible cycle.
      s.start(0, Math.random() * (l.buf.duration - 0.1));
      swells.push(g);
    }

    // Slow random swells per layer so the bed breathes instead of sitting static.
    const swell = (): void => {
      if (ctx.state === 'closed') return;
      const now = ctx.currentTime;
      swells.forEach((g, i) => {
        const base = layers[i]!.g;
        g.gain.setTargetAtTime(base * rand(0.6, 1.35), now, rand(0.8, 2.2));
      });
      setTimeout(swell, rand(1500, 4000));
    };
    swell();

    return { ctx, master, fx, bedGain, bedLow, pink, white };
  };

  // Returns the engine only when it can actually play; every method gates on this.
  const live = (): Engine | null => (eng && !muted ? eng : null);

  const applyCrowd = (e: Engine): void => {
    const t = e.ctx.currentTime;
    e.bedGain.gain.setTargetAtTime(BED_MAX * (0.35 + 0.65 * intensity), t, 0.6);
    e.bedLow.frequency.setTargetAtTime(900 + 1600 * intensity, t, 0.6);
  };

  const env = (g: GainNode, t: number, peak: number, attack: number, decay: number): void => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  };

  const api: MatchAudio = {
    start() {
      if (failed) return;
      if (!eng) {
        const ctx = makeContext();
        if (!ctx) {
          failed = true;
          return;
        }
        try {
          eng = build(ctx);
          applyCrowd(eng);
        } catch {
          failed = true;
          eng = null;
          void ctx.close().catch(() => undefined);
          return;
        }
      }
      if (eng.ctx.state === 'suspended') void eng.ctx.resume().catch(() => undefined);
    },

    crowd(level) {
      intensity = clamp01(level);
      if (eng) applyCrowd(eng);
    },

    kick(power) {
      const e = live();
      if (!e) return;
      const p = clamp01(power);
      const { ctx } = e;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120 + 30 * p, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.09 + 0.05 * p);
      const og = ctx.createGain();
      env(og, t, 0.35 + 0.55 * p, 0.003, 0.12 + 0.08 * p);
      osc.connect(og).connect(e.fx);
      osc.start(t);
      osc.stop(t + 0.25);
      release(osc, [osc, og]);

      // Click transient: the leather-on-boot snap; brighter with power.
      const n = noiseSrc(e, e.white);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500 + 3500 * p;
      const ng = ctx.createGain();
      env(ng, t, 0.12 + 0.4 * p, 0.001, 0.025);
      n.connect(hp).connect(ng).connect(e.fx);
      n.start(t, Math.random() * 0.9);
      n.stop(t + 0.04);
      release(n, [n, hp, ng]);
    },

    touch() {
      const e = live();
      if (!e) return;
      const { ctx } = e;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(rand(160, 190), t);
      osc.frequency.exponentialRampToValueAtTime(85, t + 0.07);
      const og = ctx.createGain();
      env(og, t, 0.22, 0.004, 0.08);
      osc.connect(og).connect(e.fx);
      osc.start(t);
      osc.stop(t + 0.12);
      release(osc, [osc, og]);

      const n = noiseSrc(e, e.white);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      env(ng, t, 0.08, 0.002, 0.04);
      n.connect(bp).connect(ng).connect(e.fx);
      n.start(t, Math.random() * 0.9);
      n.stop(t + 0.06);
      release(n, [n, bp, ng]);
    },

    whistle(kind) {
      const e = live();
      if (!e) return;
      const { ctx } = e;
      const t = ctx.currentTime;
      const dur = kind === 'long' ? 0.9 : 0.25;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3000;
      bp.Q.value = 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.28, t + 0.015);
      g.gain.setValueAtTime(0.28, t + dur - 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      bp.connect(g).connect(e.fx);

      // The pea rattling in the chamber: a fast LFO on pitch gives the trill.
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = rand(24, 30);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 110;
      lfo.connect(lfoDepth);

      const a = ctx.createOscillator();
      a.type = 'square';
      a.frequency.value = 2950;
      const b = ctx.createOscillator();
      b.type = 'triangle';
      b.frequency.value = 3080;
      const mix = ctx.createGain();
      mix.gain.value = 0.5;
      lfoDepth.connect(a.frequency);
      lfoDepth.connect(b.frequency);
      a.connect(mix);
      b.connect(mix);
      mix.connect(bp);

      const end = t + dur + 0.02;
      for (const o of [lfo, a, b]) {
        o.start(t);
        o.stop(end);
      }
      release(a, [lfo, lfoDepth, a, b, mix, bp, g]);
    },

    react(kind) {
      const e = live();
      if (!e) return;
      const { ctx } = e;
      const t = ctx.currentTime;

      const n = noiseSrc(e, e.pink, true);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      const g = ctx.createGain();
      n.connect(bp).connect(lp).connect(g).connect(e.master);

      let dur: number;
      if (kind === 'goal') {
        dur = 4.2;
        bp.frequency.setValueAtTime(500, t);
        bp.frequency.linearRampToValueAtTime(1100, t + 0.6);
        bp.frequency.setTargetAtTime(700, t + 2.5, 0.8);
        bp.Q.value = 0.4;
        lp.frequency.value = 4000;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.9, t + 0.35);
        g.gain.setTargetAtTime(0.7, t + 0.4, 1.0);
        g.gain.setTargetAtTime(0.0001, t + 3.0, 0.35);
      } else if (kind === 'chance') {
        dur = 1.6;
        // Rising "ooh": a narrower vowel-like band sweeping up.
        bp.frequency.setValueAtTime(320, t);
        bp.frequency.exponentialRampToValueAtTime(780, t + 1.1);
        bp.Q.value = 2.2;
        lp.frequency.value = 2000;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.65, t + 1.0);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      } else {
        dur = 1.9;
        bp.frequency.setValueAtTime(650, t);
        bp.frequency.exponentialRampToValueAtTime(220, t + 1.6);
        bp.Q.value = 1.6;
        lp.frequency.setValueAtTime(1600, t);
        lp.frequency.exponentialRampToValueAtTime(500, t + 1.6);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.55, t + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      }
      n.start(t, Math.random() * 3);
      n.stop(t + dur);
      release(n, [n, bp, lp, g]);
    },

    shout(kind) {
      const e = live();
      if (!e) return;
      const { ctx } = e;
      const t = ctx.currentTime;
      const urgent = kind === 'manon';

      // Buzz source (glottal-ish saw) plus breath noise, shaped by two vowel formants.
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      const f0 = urgent ? rand(190, 230) : rand(130, 155);
      saw.frequency.setValueAtTime(f0, t);
      saw.frequency.exponentialRampToValueAtTime(f0 * (urgent ? 1.15 : 0.8), t + 0.3);
      const sawG = ctx.createGain();
      sawG.gain.value = 0.5;
      const n = noiseSrc(e, e.white);
      const nG = ctx.createGain();
      nG.gain.value = 0.35;
      const src = ctx.createGain();
      saw.connect(sawG).connect(src);
      n.connect(nG).connect(src);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.Q.value = 6;
      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.Q.value = 8;
      // 'man on' moves /a/ -> /o/; 'time' is /ai/.
      f1.frequency.setValueAtTime(urgent ? 750 : 700, t);
      f1.frequency.linearRampToValueAtTime(urgent ? 500 : 350, t + 0.3);
      f2.frequency.setValueAtTime(urgent ? 1200 : 1100, t);
      f2.frequency.linearRampToValueAtTime(urgent ? 850 : 2000, t + 0.3);
      // Distant voice across a pitch: dull it so it sits behind the crowd.
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      src.connect(f1).connect(lp);
      src.connect(f2).connect(lp);
      lp.connect(g).connect(e.fx);

      const peak = urgent ? 0.16 : 0.1;
      g.gain.setValueAtTime(0.0001, t);
      if (urgent) {
        // Two clipped syllables.
        g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.01, t + 0.13);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.17);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      } else {
        g.gain.exponentialRampToValueAtTime(peak, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      }
      const end = t + 0.38;
      saw.start(t);
      saw.stop(end);
      n.start(t, Math.random() * 0.5);
      n.stop(end);
      release(saw, [saw, sawG, n, nG, src, f1, f2, lp, g]);
    },

    step() {
      const e = live();
      if (!e) return;
      const { ctx } = e;
      const t = ctx.currentTime;
      const n = noiseSrc(e, e.white);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      // Jitter so a run of strides never sounds like a metronome.
      bp.frequency.value = rand(500, 900);
      bp.Q.value = 1.5;
      const g = ctx.createGain();
      env(g, t, rand(0.05, 0.08), 0.003, 0.045);
      n.connect(bp).connect(g).connect(e.fx);
      n.start(t, Math.random() * 0.9);
      n.stop(t + 0.06);
      release(n, [n, bp, g]);
    },

    setMuted(m) {
      muted = m;
      writeMuted(m);
      if (eng) {
        eng.master.gain.setTargetAtTime(m ? 0 : MASTER_LEVEL, eng.ctx.currentTime, 0.05);
      }
    },

    get muted() {
      return muted;
    },
  };

  return api;
}
