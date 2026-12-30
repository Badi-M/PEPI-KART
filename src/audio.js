import { gearOf } from './gp.js';
// All sound is made here, on the spot: engines, noises and the tunes of the tracks. Only the menu plays a recorded song.
import { clamp, damp } from './lib.js'; import menuSong from './snd/menu.mp3';
let A, out, mus, fxg, nb; export const vol = { music: .5, fx: .8 };
export function wake() { if (A) { A.resume(); return; } A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createDynamicsCompressor(); out.connect(A.destination); mus = A.createGain(); fxg = A.createGain(); mus.connect(out); fxg.connect(out); nb = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setVol(); playSong(); }
export function setVol() { if (!A) return; mus.gain.value = vol.music * .5; fxg.gain.value = vol.fx * .6; }
const tone = (f0, f1, t, type = 'square', g = .2, at = 0, to = fxg) => { const s = A.currentTime + at, o = A.createOscillator(), a = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t); a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(g, s + .008); a.gain.exponentialRampToValueAtTime(.001, s + t); o.connect(a).connect(to); o.start(s); o.stop(s + t + .02); };
const hiss = (f0, f1, t, g = .3, at = 0, q = 1, type = 'bandpass', to = fxg) => { const s = A.currentTime + at, b = A.createBufferSource(), f = A.createBiquadFilter(), a = A.createGain(); b.buffer = nb; b.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + t); a.gain.setValueAtTime(g, s); a.gain.exponentialRampToValueAtTime(.001, s + t); b.connect(f).connect(a).connect(to); b.start(s, Math.random() * .5); b.stop(s + t + .02); };
const SFX = {
  move: () => tone(420, 520, .06, 'triangle', .18), ok: () => { tone(520, 540, .08, 'square', .1); tone(780, 800, .14, 'square', .1, .07); }, back: () => tone(420, 260, .12, 'triangle', .2),
  count: () => tone(392, 392, .22, 'square', .16), go: () => { tone(784, 784, .5, 'square', .16); tone(988, 988, .5, 'square', .1); }, boost: () => { hiss(500, 3800, .5, .4); tone(140, 520, .45, 'sawtooth', .13); }, coin: () => { tone(1180, 1200, .05, 'triangle', .2); tone(1770, 1780, .13, 'triangle', .18, .05); }, box: () => { hiss(2400, 700, .16, .35); for (let i = 0; i < 9; i++) tone(500 + (i * 173) % 500, 520 + (i * 173) % 500, .06, 'square', .05, .08 + i * .11); },
  tier0: () => tone(700, 900, .1, 'triangle', .22), tier1: () => tone(900, 1300, .12, 'triangle', .24), tier2: () => { tone(1200, 1900, .16, 'triangle', .26); }, trick: () => tone(420, 1250, .24, 'triangle', .24), land: () => hiss(300, 90, .14, .6, 0, 1, 'lowpass'), bump: () => { hiss(500, 100, .16, .7, 0, 1, 'lowpass'); tone(120, 60, .12, 'square', .15); },
  hit: () => { tone(620, 90, .5, 'sawtooth', .2); hiss(1400, 200, .35, .4); }, slap: () => { hiss(2200, 500, .1, .9); tone(260, 90, .1, 'square', .25); }, boom: () => { hiss(900, 50, .8, 1, 0, .6, 'lowpass'); tone(130, 32, .6, 'sine', .6); }, bounce: () => tone(200, 340, .1, 'sine', .3), throw: () => hiss(500, 1700, .2, .35), splash: () => hiss(1500, 350, .45, .5), zap: () => { for (let i = 0; i < 5; i++) tone(1900 - i * 200, 200, .09, 'sawtooth', .16, i * .05); }, shield: () => { tone(620, 940, .25, 'sine', .25); tone(940, 1240, .3, 'sine', .18, .08); }, siren: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 640 : 900, i % 2 ? 900 : 640, .24, 'triangle', .22, i * .24); }, rocket: () => hiss(200, 2600, 1.6, .6), party: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .12, 'square', .1, i * .08)), lap: () => [659, 784, 1046].forEach((f, i) => tone(f, f, .14, 'square', .13, i * .09)), end: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, f, .22, 'square', .13, i * .13)),
};
export const sfx = (n, g) => { if (A && SFX[n]) SFX[n](g); };

export class Engine {
  constructor() { this.o = [0, 1].map(i => { const o = A.createOscillator(); o.type = i ? 'square' : 'sawtooth'; return o; }); this.f = A.createBiquadFilter(); this.f.type = 'lowpass'; this.g = A.createGain(); this.g.gain.value = 0; this.o.forEach(o => { o.connect(this.f); o.start(); }); this.f.connect(this.g).connect(fxg); this.n = A.createBufferSource(); this.n.buffer = nb; this.n.loop = true; this.nf = A.createBiquadFilter(); this.nf.type = 'bandpass'; this.nf.frequency.value = 1100; this.nf.Q.value = 2; this.ng = A.createGain(); this.ng.gain.value = 0; this.n.connect(this.nf).connect(this.ng).connect(fxg); this.n.start(); }
  set(r, on) { if (r.gp) return this.gp(r, on); const t = A.currentTime, u = clamp(Math.abs(r.v) / 34), gear = (u * 3.2) % 1, f = 44 + u * 60 + gear * 34 + (r.boost > 0 ? 24 : 0); this.o[0].frequency.setTargetAtTime(f, t, .05); this.o[1].frequency.setTargetAtTime(f * .503, t, .05); this.f.frequency.setTargetAtTime(300 + u * 900, t, .08); this.g.gain.setTargetAtTime(on ? .05 + u * .05 : 0, t, .08); this.ng.gain.setTargetAtTime(on && r.drift && r.air < .1 ? .2 : 0, t, .04); this.nf.frequency.setTargetAtTime(900 + (r.charge || 0) * 260, t, .1); }
  gp(r, on) { const t = A.currentTime, { g, r: rev } = gearOf(r.v), idle = r.v < 1 && !r.input.gas, n = idle ? .25 : r.v < 6 && r.input.gas ? .8 : rev, f = 70 + n * 250 + g * 4; this.o[0].frequency.setTargetAtTime(f, t, g !== this.g0 ? .02 : .04); this.g0 = g; this.o[1].frequency.setTargetAtTime(f * 1.502, t, .04); this.f.frequency.setTargetAtTime(500 + n * 1900 * (r.input.gas ? 1 : .45), t, .06); this.g.gain.setTargetAtTime(on ? (r.input.gas ? .062 : .036) : 0, t, .06); this.ng.gain.setTargetAtTime(on && r.air < .1 && (Math.abs(r.sl || 0) > .08 || r.lock > .85 && r.use > .4) ? .17 : 0, t, .05); this.nf.frequency.setTargetAtTime(1250, t, .1); }
  stop() { this.set({ v: 0 }, false); setTimeout(() => { this.o.forEach(o => o.stop()); this.n.stop(); }, 400); }
}

/* Tunes: our own. A scale, a drum pattern and phrases in steps of the scale. */
const HICAZ = [0, 1, 4, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], hz = (root, sc, n) => 440 * 2 ** ((root + sc[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7) - 69) / 12), _ = null;
const TUNES = {
  adakule: { bpm: 132, root: 52, sc: MIN, len: 16, kick: [0, 4, 8, 12], clap: [4, 12], hat: 2, bass: [[2, 0], [3, 7], [6, 0], [7, 7], [10, 0], [11, 7], [14, 4], [15, 2]], chords: [0, 3, 5, 6], lead: [[7, _, 9, _, _, 8, 7, _, 4, _, _, 7, _, 6, 4, _], [3, _, 5, _, _, 7, 8, _, 10, _, 8, _, 7, _, 5, _], [9, _, _, 9, 8, _, 7, _, 9, _, 11, _, 9, _, 7, _], [8, _, 6, _, 8, _, 10, _, 11, 10, 8, _, 6, _, _, _]], voice: 'sawtooth' },
  yeditepe: { bpm: 152, root: 55, sc: MAJ, len: 18, kick: [0, 4, 8, 12, 15], clap: [2, 6, 10, 14, 17], hat: 1, bass: [[0, 0], [4, 4], [8, 0], [12, 4], [14, 5], [16, 6]], chords: [0, 3, 4, 0], lead: [[4, _, 4, 5, 7, _, 5, 4, 2, _, 4, _, 5, 4, 2, 0, 2, _], [5, _, 5, 6, 7, _, 9, 7, 5, _, 7, _, 5, 4, 3, 5, 4, _], [8, _, 6, 8, 10, _, 8, 6, 4, _, 6, _, 8, 6, 5, 4, 6, _], [7, _, 9, 7, 4, _, 5, 4, 2, _, 4, 2, 0, _, 1, 2, 0, _]], voice: 'square' },
  polka: { bpm: 126, root: 58, sc: MAJ, len: 16, kick: [0, 4, 8, 12], clap: [2, 6, 10, 14], hat: 4, bass: [[0, 0], [4, -3], [8, 0], [12, -3]], chords: [0, 4, 4, 0], lead: [[0, _, 2, _, 4, _, 7, _, 6, 5, 4, _, 2, _, _, _], [1, _, 3, _, 6, _, 8, _, 7, 6, 5, _, 4, _, _, _], [8, 6, 4, 6, 8, _, 6, _, 5, 4, 3, _, 1, _, _, _], [2, _, 4, 2, 7, _, 4, _, 6, 4, 1, _, 0, _, _, _]], voice: 'square' },
  memleket: { bpm: 138, root: 50, sc: HICAZ, len: 16, kick: [0, 6, 8, 11], clap: [4, 12, 14], hat: 1, bass: [[0, 0], [3, 0], [6, 4], [8, 0], [10, 1], [12, 4], [14, 0]], chords: [0, 0, 3, 1], lead: [[7, _, 8, 9, _, 8, 7, _, 8, 7, 6, _, 4, _, 6, _], [7, 8, 9, _, 10, _, 9, 8, 7, _, 8, _, 7, _, _, _], [10, _, 11, 10, 9, _, 10, _, 9, 8, 7, _, 9, _, 8, _], [8, 9, 8, 7, 6, _, 7, 8, 7, 6, 4, 6, 7, _, _, _]], voice: 'sawtooth' },
};
let cur = null, step = 0, next = 0, fast = 1;
// the song of the menu: decoded once, loops, fades out when a race loads
let song = null, playing = null; async function playSong() {
  if (!A || playing || cur !== 'menu') return; song ||= A.decodeAudioData(menuSong.slice().buffer).catch(() => null); const b = await song; if (!b || playing || cur !== 'menu') return;
  const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; g.gain.value = 1.8; s.connect(g).connect(mus); s.start(); playing = { s, g };
}
function stopSong() { if (!playing) return; const { s, g } = playing; playing = null; g.gain.setTargetAtTime(0, A.currentTime, .12); s.stop(A.currentTime + .7); }
document.addEventListener('visibilitychange', () => { if (A && cur === 'menu') document.hidden ? A.suspend() : A.resume(); });
export const songOn = () => !!playing && A.state === 'running';
export function music(id) { if (cur === id) return; cur = id; if (id === 'menu') playSong(); else stopSong(); step = 0; next = A ? A.currentTime + .08 : 0; } export const tempo = f => { fast = f; };
setInterval(() => {
  if (!A || !cur || !TUNES[cur] || A.state !== 'running') return; const M = TUNES[cur], d = 60 / M.bpm / 4 / fast; if (next < A.currentTime - .5) next = A.currentTime + .05;
  while (next < A.currentTime + .16) {
    const at = next - A.currentTime, i = step % M.len, bar = Math.floor(step / M.len), ch = M.chords[bar % 4], big = bar % 8 > 3, n = M.lead[bar % 4][i];
    if (M.kick.includes(i)) tone(150, 42, .16, 'sine', .55, at, mus); if (M.clap.includes(i)) hiss(1900, 1300, .1, .26, at, 1.2, 'bandpass', mus); if (i % M.hat === 0) hiss(8500, 8000, .035, i % 4 ? .07 : .12, at, 1, 'highpass', mus);
    for (const [q, k] of M.bass) if (q === i) tone(hz(M.root - 12, M.sc, ch + k), hz(M.root - 12, M.sc, ch + k), d * 1.8, 'triangle', .36, at, mus); if (i % 4 === 2) for (const k of [0, 2, 4]) tone(hz(M.root, M.sc, ch + k), hz(M.root, M.sc, ch + k), d * 1.2, 'square', .035, at, mus);
    if (n !== null && n !== undefined) { const f = hz(M.root + 12, M.sc, n); tone(f, f, d * 2.2, M.voice, .085, at, mus); if (big) tone(f * 2.004, f * 2, d * 1.6, 'triangle', .05, at, mus); }
    next += d; step++;
  }
}, 40);
