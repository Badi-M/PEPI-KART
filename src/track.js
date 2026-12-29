// A track is a line of samples every 2 m. Everything on it is found by (s, d): metres along the road, metres to the right of its middle.
import * as T from 'three';
import { Kit, MAT, canvasTex, clamp, lerp, smooth, noise, PI } from './lib.js';

const ROADS = {
  dirt: ['#9a7650', '#7d5d3c', -1], asphalt: ['#4b4d57', '#f2ead6', 1], autobahn: ['#55585f', '#ffffff', 2], cobble: ['#8b8078', '#6e645d', 0], stone: ['#c9b48f', '#a98f66', 0], brick: ['#8d4a38', '#6f3829', 0], turk: ['#474349', '#ffd34d', 1], gp: ['#3f424b', '#f4f1ea', 3], pit: ['#565a65', '#ffffff', 3],
};
const roadMat = {}; function road(kind) {
  return roadMat[kind] ||= (() => { const [bg, line, lanes] = ROADS[kind]; return new T.MeshStandardMaterial({ roughness: .9, map: canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${i % 2 ? '255,250,240' : '20,15,30'},.045)`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, .8 + Math.random() * 1.6, 0, 7); g.fill(); } if (lanes) for (const x of [.27, .73]) { const q = g.createLinearGradient((x - .13) * w, 0, (x + .13) * w, 0); q.addColorStop(0, 'rgba(15,10,25,0)'); q.addColorStop(.5, 'rgba(15,10,25,.17)'); q.addColorStop(1, 'rgba(15,10,25,0)'); g.fillStyle = q; g.fillRect((x - .13) * w, 0, .26 * w, h); } if (lanes < 0) { for (const x of [.3, .7]) { g.fillStyle = 'rgba(70,45,25,.35)'; g.fillRect(x * w - 40, 0, 80, h); } for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? '#b08c62' : '#7d5d3c'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 7, 2 + Math.random() * 4, 0, 0, 7); g.fill(); } return; }
    if (!lanes) { const bh = 32, bw = kind === 'stone' ? 86 : 43; g.strokeStyle = line; g.lineWidth = 3; for (let y = 0; y < h; y += bh) for (let x = -bw; x < w; x += bw) { const o = (y / bh) % 2 * bw / 2; g.fillStyle = `rgba(${(x * 7 + y * 13) % 3 ? '255,240,210' : '40,20,10'},${.03 + ((x * 31 + y * 17) % 7 + 7) % 7 * .015})`; g.fillRect(x + o, y, bw, bh); g.strokeRect(x + o, y, bw, bh); } }
    else { g.fillStyle = line; g.fillRect(14, 0, 9, h); g.fillRect(w - 23, 0, 9, h); if (lanes === 3) return; if (lanes === 1) g.fillRect(w / 2 - 5, 0, 10, h * .5); else { g.fillRect(w / 3 - 4, 0, 8, h * .4); g.fillRect(w * 2 / 3 - 4, 0, 8, h * .4); } }
  }, true) }); })();
}

let turf; const TURF = () => turf ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(70,90,60,.1)'); q.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = q; for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) { g.save(); g.translate(a, b); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } } for (let i = 0; i < 5200; i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(50,80,40,.16)'; g.lineWidth = 1.4; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 4 - 2, y - 4 - Math.random() * 6); g.stroke(); } }, true) });
export class Track {
  constructor(def) {
    this.def = def; const pts = def.pts, closed = this.closed = !def.route, curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[2], p[1])), closed, 'centripetal'); curve.arcLengthDivisions = pts.length * 80;
    const L0 = curve.getLength(), n = this.n = Math.round(L0 / 2); this.ds = L0 / n; this.L = L0; const F = () => new Float32Array(n + 1);
    Object.assign(this, { px: F(), py: F(), pz: F(), tx: F(), tz: F(), nx: F(), nz: F(), w: F(), sh: F(), cv: F(), bank: F(), slope: F(), zone: [] }); const p = new T.Vector3();
    for (let i = 0; i <= n; i++) { const t = curve.getUtoTmapping(i / n), q = t * (closed ? pts.length : pts.length - 1), a = Math.floor(q) % pts.length, b = closed ? (a + 1) % pts.length : Math.min(a + 1, pts.length - 1), f = q - Math.floor(q), k = f * f * (3 - 2 * f); curve.getPoint(t, p); this.px[i] = p.x; this.py[i] = p.y; this.pz[i] = p.z; this.w[i] = lerp(pts[a][3], pts[b][3], k); this.sh[i] = 3; }
    // where the control points ended up, so that a track can speak of "from point 3 to point 5"
    this.ps = pts.map((_, i) => { const want = i / (closed ? pts.length : pts.length - 1); let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; curve.getUtoTmapping(m) < want ? lo = m : hi = m; } return lo * this.L; });
    this.ramps = []; this.gaps = []; this.pads = []; this.boxes = []; this.coins = [];
    for (let i = 0; i < n; i++) this.zone[i] = def.zones[0]; def.setup(this);
    this.blur(this.py, 5); this.blur(this.w, 6); this.blur(this.sh, 4);
    for (let i = 0; i <= n; i++) { const a = this.ix(i - 1), b = this.ix(i + 1), x = this.px[b] - this.px[a], z = this.pz[b] - this.pz[a], l = Math.hypot(x, z) || 1; this.tx[i] = x / l; this.tz[i] = z / l; this.nx[i] = -z / l; this.nz[i] = x / l; this.slope[i] = (this.py[b] - this.py[a]) / l; }
    for (let i = 0; i <= n; i++) { const a = this.ix(i - 2), b = this.ix(i + 2); this.cv[i] = (this.tx[a] * this.nx[b] + this.tz[a] * this.nz[b]) * -1 / (4 * this.ds); } this.blur(this.cv, 4);
    for (let i = 0; i <= n; i++) this.bank[i] = clamp(this.cv[i] * 5, -.13, .13); this.blur(this.bank, 6);
    this.start = def.route ? this.ps[1] : 0; this.finish = def.route ? this.ps[pts.length - 2] : this.L;
    this.hash = new Map(); this.cuts = []; this.main = this; if (def.cut) return; this.mark(this);
    for (const c of def.cuts?.(this) || []) {     // side roads: they leave through the edge, live their own life and come back
      const E = s => this.get(this.w, s) + this.get(this.sh, s), P = (s, d) => { const q = this.place(s, d); return [q.x, q.z, q.y, c.w]; }, s0 = this.wrap(c.s0), s1 = this.wrap(c.s1), a = c.a, b = c.b ?? c.a;
      const t = new Track({ cut: true, route: true, kerb: c.kerb || def.kerb, ramp: c.ramp || def.ramp, zones: [{ road: c.road || 'dirt', side: c.side || '#8d7a55', side2: c.side2 || c.side || '#84714d', wall: c.wall || [.9, '#7a5534', '#8a6340'] }], pts: [P(s0 - 6, a * (E(s0) - 7)), P(s0 + 16, a * (E(s0 + 16) + 1.5)), ...c.mid.map(m => [m[0], m[1], m[2], m[3] || c.w]), P(s1 - 16, b * (E(s1 - 16) + 1.5)), P(s1 + 6, b * (E(s1) - 7))], setup: t => { t.sh.fill(.9); c.setup?.(t); } });
      Object.assign(t, { main: this, s0, s1, rough: !!c.rough, info: c, span: this.closed ? this.wrap(s1 - s0) : s1 - s0 });
      for (let i = 0; i <= t.n; i++) { const f = this.find(t.px[i], t.pz[i], this.wrap(s0 + t.span * i / t.n), 60), k = smooth(E(f.s) + 9, E(f.s), Math.abs(f.d)); t.py[i] = lerp(t.py[i], this.height(f.s, clamp(f.d, -E(f.s), E(f.s))), k) - .07 * (Math.abs(f.d) < E(f.s) ? 1 : 0); t.bank[i] *= 1 - k; if (k) t.bank[i] += 0; }
      t.blur(t.py, 2); this.cuts.push(t); this.mark(t); if (c.pit) { this.pit = t; for (let s = t.L * .22; s < t.L * .82; s += 4) { const q = t.place(s, 11), k = (q.x >> 5) + ',' + (q.z >> 5), o = { x: q.x, z: q.z, y: q.y, w: 5.5 }; this.hash.get(k)?.push(o) || this.hash.set(k, [o]); } }
    }
  }
  mark(t) { for (let i = 0; i < t.n; i++) { const k = (t.px[i] >> 5) + ',' + (t.pz[i] >> 5), o = { x: t.px[i], z: t.pz[i], y: t.py[i], w: t.w[i] + t.sh[i], b: !!t.zone[i].bridge, i, t }; this.hash.get(k)?.push(o) || this.hash.set(k, [o]); } }
  edge(s) { return this.get(this.w, s) + this.get(this.sh, s) - .85; }
  // is this spot on the road of t? (walls stay open there)
  covers(x, z, more = 0) { const f = this.find(x, z); return Math.abs(f.d) < this.get(this.w, f.s) + this.get(this.sh, f.s) + more && f.s > .5 && f.s < this.L - .5; }
  /* keeps o.pt (the road it is on), o.ps, o.pd (where on it) and o.s, o.d (where along the main road). Only the main track is asked. */
  trace(o) {
    const on = o.pt || this, m = this.find(o.x, o.z, o.s, on === this ? 8 : 70), E = this.edge(m.s), inside = Math.abs(m.d) <= E;
    if (on === this) { if (!inside) for (const c of this.cuts) { const u = this.wrap(m.s - c.s0 + 40); if (u > c.span + 80) continue; const f = c.find(o.x, o.z); if (Math.abs(f.d) <= c.edge(f.s) && f.s > 1 && f.s < c.L - 1) { o.pt = c; o.ps = f.s; o.pd = f.d; o.s = this.wrap(c.s0 + c.span * f.s / c.L); o.d = m.d; return; } } o.pt = this; o.s = o.ps = m.s; o.d = o.pd = m.d; return; }
    const f = on.find(o.x, o.z, o.ps, 10); if (inside && Math.abs(o.y - this.height(m.s, m.d)) < 5 || f.s >= on.L - .6 || f.s <= .4) { o.pt = this; o.s = o.ps = m.s; o.d = o.pd = m.d; return; } o.ps = f.s; o.pd = f.d; o.s = this.wrap(on.s0 + on.span * f.s / on.L); o.d = m.d;
  }
  ix(i) { return this.closed ? (i % this.n + this.n) % this.n : clamp(i, 0, this.n); }
  blur(a, times) { for (let k = 0; k < times; k++) { const b = a.slice(); for (let i = 0; i <= this.n; i++) a[i] = (b[this.ix(i - 1)] + b[this.ix(i)] * 2 + b[this.ix(i + 1)]) / 4; } }
  range(s0, s1, f) { for (let i = Math.floor(s0 / this.ds); i <= s1 / this.ds; i++) f(this.ix(i), (i * this.ds - s0) / (s1 - s0)); }
  wrap(s) { return this.closed ? (s % this.L + this.L) % this.L : clamp(s, 0, this.L - .01); }
  get(a, s) { const q = this.wrap(s) / this.ds, i = Math.floor(q); return lerp(a[i], a[i + 1 > this.n ? this.ix(i + 1) : i + 1], q - i); }
  heading(s) { return Math.atan2(this.get(this.tx, s), this.get(this.tz, s)); }
  find(x, z, hint, span = 14) {      // hint: s of a moment ago; without one the whole road is searched
    let c = hint === undefined ? 0 : Math.floor(hint / this.ds), best = 1e9, bi = 0; if (hint === undefined) { c = this.n >> 1; span = c; }
    for (let k = -span; k <= span; k++) { const i = this.ix(c + k), a = x - this.px[i], b = z - this.pz[i], q = a * a + b * b; if (q < best) { best = q; bi = i; } }
    const s = this.wrap(bi * this.ds + (x - this.px[bi]) * this.tx[bi] + (z - this.pz[bi]) * this.tz[bi]), q = s / this.ds, i = Math.floor(q), f = q - i, j = Math.min(i + 1, this.n);
    return { s, d: (x - lerp(this.px[i], this.px[j], f)) * lerp(this.nx[i], this.nx[j], f) + (z - lerp(this.pz[i], this.pz[j], f)) * lerp(this.nz[i], this.nz[j], f) };
  }
  gap(s) { return this.gaps.some(g => s > g.s0 && s < g.s1); }
  ramp(s, d) { for (const r of this.ramps) { const u = s - r.s; if (u >= 0 && u <= r.len && Math.abs(d - r.d) < r.w) return u / r.len * r.h; } return 0; }
  height(s, d) { return this.get(this.py, s) - d * this.get(this.bank, s) + this.ramp(s, d); }
  place(s, d = 0) { const y = this.height(s, clamp(d, -20, 20)); return { x: this.get(this.px, s) + this.get(this.nx, s) * d, z: this.get(this.pz, s) + this.get(this.nz, s) * d, y, h: this.heading(s) }; }
  near(x, z, r) { let best = 1e9, bi = null; const R = Math.ceil(r / 32), a = x >> 5, b = z >> 5; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const k of this.hash.get((a + i) + ',' + (b + j)) || []) { const q = Math.max(0, Math.hypot(k.x - x, k.z - z) - k.w); if (q < best) { best = q; bi = k; } } return { o: bi, dist: best }; }
  clear(x, z, r) { const q = this.near(x, z, r + 26); return !q.o || q.dist > r; }

  ribbon(i0, i1, prof, mat, uvLen, crisp, skip) {     // prof(i) => [[d, dy, colour?], ...] always of the same length
    const p = [], c = [], uv = [], ix = [], col = new T.Color(); let k = 0;
    for (let i = i0; i <= i1; i++) { const a = this.ix(i), row = prof(a, i); k = row.length; row.forEach(([d, dy, cl], j) => { p.push(this.px[a] + this.nx[a] * d, this.py[a] - clamp(d, -20, 20) * this.bank[a] + dy, this.pz[a] + this.nz[a] * d); col.set(cl || '#fff'); c.push(col.r, col.g, col.b); uv.push(j / (k - 1), i * this.ds / (uvLen || 10)); }); }
    if (crisp) { const P = [], Q = [], U = []; for (let r = 0; r < i1 - i0; r++) if (!skip?.(i0 + r)) for (let j = 0; j < k - 1; j++) { const a = r * k + j, b = a + 1, d = a + k, e = d + 1; for (const v of [a, b, d, b, e, d]) { P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); Q.push(c[a * 3], c[a * 3 + 1], c[a * 3 + 2]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Q, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; return m; }
    for (let r = 0; r < i1 - i0; r++) for (let j = 0; j < k - 1; j++) { const a = r * k + j, b = a + 1, d = a + k, e = d + 1; ix.push(a, b, d, b, e, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  runs(f) {     // stretches with the same zone, at most 60 samples long, without the gaps
    const n = this.n; let a = 0; for (let i = 1; i <= n; i++) if (i === n || this.zone[i] !== this.zone[a] || i - a >= 60 || this.gap(i * this.ds) !== this.gap(a * this.ds)) { if (!this.gap(a * this.ds)) f(a, i, this.zone[a]); a = i; }
  }
  build(scene) {
    this.pave(scene); for (const c of this.cuts) c.pave(scene); this.earth(scene);
  }
  pave(scene) {
    const def = this.def, others = def.cut ? [this.main] : this.cuts, open = q => i => { const a = this.ix(i), e = this.w[a] + this.sh[a] + .2, x = this.px[a] + this.nx[a] * q * e, z = this.pz[a] + this.nz[a] * q * e; return others.some(o => o.covers(x, z, .4)) || (a + 1 <= this.n && others.some(o => { const b = this.ix(i + 1); return o.covers(this.px[b] + this.nx[b] * q * e, this.pz[b] + this.nz[b] * q * e, .4); })); };
    this.runs((a, b, z) => {
      const add = m => (scene.add(m), m);
      add(this.ribbon(a, b, i => { const w = this.w[i]; return [[-w, .02], [-w / 2, .02], [0, .02], [w / 2, .02], [w, .02]]; }, road(def.gp ? 'gp' : z.road), 12));
      const g1 = z.side, g2 = z.side2 || z.side;
      for (const q of [-1, 1]) {
        add(this.ribbon(a, b, (i, r) => { const w = this.w[i], e = w + this.sh[i], cl = r % 4 < 2 ? g1 : g2, o = [[q * w, 0, cl], [q * e, .02, cl]]; return q < 0 ? o.reverse() : o; }, MAT.matte));
        const deep = z.bridge ? 1.4 : 7; add(this.ribbon(a, b, i => { const e = this.w[i] + this.sh[i]; return [[q * e, .02, z.skirt || g1], [q * (e + (z.bridge ? 0 : 3)), -deep, z.skirt || g1]]; }, MAT.two));
        const [h, c1, c2, base = 0] = z.wall; const m = add(this.ribbon(a, b, (i, r) => { const e = this.w[i] + this.sh[i], cl = r % 4 < 2 ? c1 : c2; const v = h > 2 ? .04 : .16; return [[q * (e - .04), base, cl], [q * e, h - v, cl], [q * (e + v * .45), h - v * .25, cl], [q * (e + .2), h, cl], [q * (e + .4 - v * .45), h - v * .25, cl], [q * (e + .4), h - v, cl], [q * (e + .44), base, cl]]; }, MAT.two, 10, true, this.main.pit === this && q > 0 ? (o => i => i * this.ds > this.L * .5 - 41.5 && i * this.ds < this.L * .5 + 41.5 || o(i))(open(q)) : open(q))); m.castShadow = true;
        // kerbs where the road bends
        let from = -1; for (let i = a; i <= b; i++) { const on = i < b && Math.abs(this.cv[this.ix(i)]) > .008; if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from > 2) add(this.ribbon(from, i, (j, r) => { const w = this.w[j], cl = r % 2 ? def.kerb[0] : def.kerb[1], o = def.gp ? [[q * (w - .7), .05, cl], [q * (w + 1.1), .1, cl]] : [[q * (w - .5), .05, cl], [q * (w + .5), .13, cl]]; return q < 0 ? o.reverse() : o; }, MAT.matte, 10, true)); from = -1; } }
      }
      if (z.bridge) add(this.ribbon(a, b, i => { const e = this.w[i] + this.sh[i]; return [[-e, -1.4, z.skirt], [e, -1.4, z.skirt]]; }, MAT.two));
      if (z.tunnel) { const arc = (R, H, c) => i => { const e = this.w[i] + this.sh[i] + R, o = []; for (let k = 0; k <= 10; k++) { const t = k / 10 * PI; o.push([-Math.cos(t) * e, Math.sin(t) * H, k % 2 ? c[0] : c[1]]); } return o; }; add(this.ribbon(a, b, arc(.5, 9, z.tunnel), MAT.two)); if (z.hill) { const rock = (i, k) => { const t = k / 10 * PI, j = 1 + (noise(i * .22 + 3, k * 1.7) - .5) * .42, e = (this.w[i] + this.sh[i] + 24) * j; return [-Math.cos(t) * e, Math.sin(t) * 31 * j - 2, Math.sin(t) * j > .86 ? '#f4f7fa' : k % 3 ? '#7f8a80' : '#70796f']; }; const m = add(this.ribbon(a, b, i => Array.from({ length: 11 }, (_, k) => rock(i, k)), MAT.two, 10, true)); m.castShadow = true;
        for (const i of [a, b]) if (this.zone[this.ix(i + (i === a ? -1 : 1))] !== z) { const q = this.ix(i), K = new Kit(), P = (d, y) => [this.px[q] + this.nx[q] * d, this.py[q] + y, this.pz[q] + this.nz[q] * d], e = this.w[q] + this.sh[q] + .5; for (let k = 0; k < 10; k++) { const t = k / 10 * PI, u = (k + 1) / 10 * PI, A = rock(q, k), B = rock(q, k + 1); K.quad(P(-Math.cos(t) * e, Math.sin(t) * 9), P(-Math.cos(u) * e, Math.sin(u) * 9), P(-Math.cos(u) * (e + 1.6), Math.sin(u) * 10.8), P(-Math.cos(t) * (e + 1.6), Math.sin(t) * 10.8), '#f2c230'); K.quad(P(-Math.cos(t) * (e + 1.6), Math.sin(t) * 10.8), P(-Math.cos(u) * (e + 1.6), Math.sin(u) * 10.8), P(B[0], B[1]), P(A[0], A[1]), k % 2 ? '#8b9088' : '#7f8a80'); } add(K.mesh('two')); } } }
    });
    // ramps
    const k = new Kit(); for (const r of this.ramps) { const n = 6; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const u = i / n, v = (i + 1) / n, d0 = r.d - r.w + j * r.w / 2, d1 = d0 + r.w / 2, P = (q, d) => { const s = r.s + q * r.len, e = this.place(s - (q === 1 ? .01 : 0), d), y = this.get(this.py, s) - d * this.get(this.bank, s) + q * r.h; return [e.x, y + .05, e.z]; }; k.quad(P(u, d0), P(u, d1), P(v, d1), P(v, d0), (i + j) % 2 ? def.ramp[0] : def.ramp[1]); } const e = q => { const a = this.place(r.s + r.len - .01, q); return a; }, a = e(r.d - r.w), b = e(r.d + r.w); k.quad([a.x, a.y - r.h - .5, a.z], [b.x, b.y - r.h - .5, b.z], [b.x, b.y, b.z], [a.x, a.y, a.z], '#2b2f3a'); for (const q of [-1, 1]) { const f = this.place(r.s, r.d + q * r.w), t = q < 0 ? a : b; k.quad([f.x, f.y, f.z], [t.x, t.y - r.h, t.z], [t.x, t.y, t.z], [f.x, f.y, f.z], '#2b2f3a'); } }
    if (k.p.length) scene.add(k.mesh('two'));
    // boost strips: arrows that run
    this.padTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#0d8f86'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe45c'; for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(8, y + 90); g.lineTo(64, y + 30); g.lineTo(120, y + 90); g.lineTo(120, y + 55); g.lineTo(64, y - 5); g.lineTo(8, y + 55); g.fill(); } }, true); const pm = new T.MeshBasicMaterial({ map: this.padTex, side: T.DoubleSide }); pm.userData.own = true;
    for (const q of this.pads) { const g = new T.BufferGeometry(), p = [], uv = [], ix = []; for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) { const o = this.place(q.s + i / 4 * 7, q.d + e * q.w); p.push(o.x, o.y + .09, o.z); uv.push((e + 1) / 2, i / 4 * 1.5); } for (let i = 0; i < 4; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); scene.add(new T.Mesh(g, pm)); }
    if (def.cut) return;
    // line
    const lt = canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#15171c' : '#fffaf0'; g.fillRect(x * 16, y * 16, 16, 16); } }), lm = new T.MeshBasicMaterial({ map: lt }); lm.userData.own = true;
    for (const s of this.closed ? [2] : [this.start, this.finish]) { const i = Math.round(s / this.ds); scene.add(this.ribbon(i, i + 2, a => [[-this.w[a], .06], [this.w[a], .06]], lm, 4)); }
  }
  earth(scene) {
    const def = this.def;
    // ground
    const x0 = Math.min(...this.px) - 260, x1 = Math.max(...this.px) + 260, z0 = Math.min(...this.pz) - 260, z1 = Math.max(...this.pz) + 260, cell = def.route ? 11 : 9, nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), H = new Float32Array((nx + 1) * (nz + 1)), col = [], pos = [], c = new T.Color(), ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cell, z = z0 + j * cell, q = this.near(x, z, 80), base = def.land(x, z, this); let h = base; if (q.o && !q.o.b) h = lerp(q.o.y - 1.5, base, smooth(cell, 60, q.dist)); H[j * (nx + 1) + i] = h; pos.push(x, h, z); c.set(def.soil(x, z, h, this)); const v = .93 + noise(x / 14, z / 14) * .14; col.push(c.r * v, c.g * v, c.b * v); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; ix.push(a, d, b, b, d, e); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 1).map(v => v / 13), 2)); const land = new T.Mesh(g, TURF()); land.receiveShadow = true; scene.add(land);
    this.ground = (x, z) => { const a = clamp((x - x0) / cell, 0, nx - .01), b = clamp((z - z0) / cell, 0, nz - .01), i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, o = j * (nx + 1) + i; return lerp(lerp(H[o], H[o + 1], f), lerp(H[o + nx + 1], H[o + nx + 2], f), h); };
  }
}
