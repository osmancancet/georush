// Professional, cohesive arcade SFX — bell/pluck timbre, all in C-major pentatonic
// so every sound belongs to the same musical family. Outputs 16-bit mono WAV.
const fs = require('fs');
const SR = 44100;
const outDir = process.argv[2];

// notes (Hz)
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760.0, C7: 2093.0, G4: 392.0, E4: 329.63, C4: 261.63 };

// a soft bell/pluck: harmonic partials + exponential decay + tiny attack
function bell(freq, dur, vol = 0.5, partials = [[1, 1], [2, 0.34], [3, 0.11], [4, 0.045]]) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), tau = dur * 0.30;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let s = 0;
    for (const [m, a] of partials) s += Math.sin(2 * Math.PI * freq * m * t) * a;
    const atk = Math.min(1, t / 0.004);
    out[i] = s * vol * atk * Math.exp(-t / tau);
  }
  return out;
}
// smooth pitch-bend (for jump/whoosh) — sine, exp decay
function bend(f0, f1, dur, vol = 0.4) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), tau = dur * 0.4;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = f0 + (f1 - f0) * (i / n);
    ph += f / SR;
    out[i] = Math.sin(2 * Math.PI * ph) * vol * Math.min(1, t / 0.004) * Math.exp(-t / tau);
  }
  return out;
}
// layer notes at time offsets so they ring together like a real instrument
function seq(notes) {
  const total = Math.ceil(Math.max(...notes.map((x) => x.at + x.dur)) * SR) + 1;
  const out = new Float32Array(total);
  for (const nt of notes) {
    const wav = nt.bend ? bend(nt.f, nt.bend, nt.dur, nt.vol) : bell(nt.f, nt.dur, nt.vol, nt.partials);
    const off = Math.floor(nt.at * SR);
    for (let i = 0; i < wav.length; i++) out[off + i] = (out[off + i] || 0) + wav[i];
  }
  return out;
}
function normalize(s, peak = 0.72) {
  let mx = 0;
  for (let i = 0; i < s.length; i++) mx = Math.max(mx, Math.abs(s[i]));
  if (mx > 0) for (let i = 0; i < s.length; i++) s[i] = (s[i] / mx) * peak;
  return s;
}
function writeWav(name, samples) {
  normalize(samples);
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE((Math.max(-1, Math.min(1, samples[i])) * 32767) | 0, 44 + i * 2);
  fs.writeFileSync(`${outDir}/${name}.wav`, buf);
  console.log(name, (buf.length / 1024).toFixed(1) + 'KB');
}

const soft = [[1, 1], [2, 0.22], [3, 0.06]]; // mellow (fewer highs)

// --- the cohesive set (C major pentatonic bells) ---
writeWav('coin', seq([{ f: N.G5, at: 0, dur: 0.16, vol: 0.5 }, { f: N.C6, at: 0.05, dur: 0.2, vol: 0.5 }]));           // bright di-ding
writeWav('jump', seq([{ f: N.C5, bend: N.G5, at: 0, dur: 0.12, vol: 0.42 }]));                                          // soft rise
writeWav('dash', seq([{ f: N.G5, bend: N.C4, at: 0, dur: 0.15, vol: 0.5 }, { f: 150, at: 0.09, dur: 0.16, vol: 0.34, partials: [[1, 1], [2, 0.2]] }])); // slam: fall + thud
writeWav('combo', seq([{ f: N.E5, at: 0, dur: 0.13, vol: 0.42 }, { f: N.A5, at: 0.045, dur: 0.13, vol: 0.44 }, { f: N.C6, at: 0.09, dur: 0.2, vol: 0.46 }]));
writeWav('powerup', seq([{ f: N.C5, at: 0, dur: 0.12 }, { f: N.E5, at: 0.05, dur: 0.12 }, { f: N.G5, at: 0.10, dur: 0.12 }, { f: N.C6, at: 0.15, dur: 0.28, vol: 0.5 }]));
writeWav('levelup', seq([{ f: N.C5, at: 0, dur: 0.14 }, { f: N.E5, at: 0.07, dur: 0.14 }, { f: N.G5, at: 0.14, dur: 0.16 }, { f: N.C6, at: 0.21, dur: 0.5, vol: 0.52 }, { f: N.C7, at: 0.21, dur: 0.5, vol: 0.14 }]));
writeWav('death', seq([{ f: N.G5, at: 0, dur: 0.16, vol: 0.4, partials: soft }, { f: N.E5, at: 0.10, dur: 0.18, vol: 0.4, partials: soft }, { f: N.C5, at: 0.20, dur: 0.4, vol: 0.42, partials: soft }, { f: 130, at: 0, dur: 0.3, vol: 0.3, partials: [[1, 1]] }]));
writeWav('shield', seq([{ f: N.C6, at: 0, dur: 0.16, vol: 0.4, partials: soft }, { f: N.G5, at: 0.03, dur: 0.22, vol: 0.4, partials: soft }]));
writeWav('button', seq([{ f: N.A5, at: 0, dur: 0.06, vol: 0.34, partials: soft }]));
