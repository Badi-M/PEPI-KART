import * as T from 'three';
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const wrapA = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
export const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g); };

const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
export const MAT = {
  matte: std({ roughness: .85 }), paint: std({ roughness: .3, metalness: .1 }), metal: std({ roughness: .35, metalness: .6 }),
  glass: std({ roughness: .08, metalness: .1, transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }),
  glow: new T.MeshBasicMaterial({ vertexColors: true }), two: std({ roughness: .9, side: T.DoubleSide }),
};

/* Kit: many simple shapes, one mesh. Colour lives in the vertices. */
const shapes = {}, shape = (n, f) => shapes[n] ||= (g => g.index ? g.toNonIndexed() : g)(f()), C = new T.Color(), M = new T.Matrix4(), L = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3(), Q = new T.Quaternion(), Eu = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.base = new T.Matrix4(); }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(P.set(x, y, z), Q.setFromEuler(Eu.set(0, ry, 0)), S.set(s, s, s)); return this; }
  add(g, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    L.compose(P.set(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)); M.multiplyMatrices(this.base, L); N3.getNormalMatrix(M); C.set(col); const a = g.attributes.position, b = g.attributes.normal;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(C.r, C.g, C.b); } return this;
  }
  box(w, h, d, c, x = 0, y = 0, z = 0, rx, ry, rz) { return this.add(shape('box', () => new T.BoxGeometry(1, 1, 1)), c, x, y, z, w, h, d, rx, ry, rz); }
  cyl(r, h, c, x = 0, y = 0, z = 0, rx, ry, rz, seg = 12) { return this.add(shape('cyl' + seg, () => new T.CylinderGeometry(1, 1, 1, seg)), c, x, y, z, r, h, r, rx, ry, rz); }
  tap(r1, r0, h, c, x = 0, y = 0, z = 0, seg = 12, rx, ry, rz) { const k = (r1 / r0).toFixed(2); return this.add(shape('tap' + seg + k, () => new T.CylinderGeometry(+k, 1, 1, seg)), c, x, y, z, r0, h, r0, rx, ry, rz); }
  cone(r, h, c, x = 0, y = 0, z = 0, seg = 8, rx, ry, rz) { return this.add(shape('cone' + seg, () => new T.ConeGeometry(1, 1, seg)), c, x, y, z, r, h, r, rx, ry, rz); }
  ball(r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 12) { return this.add(shape('ball' + seg, () => new T.SphereGeometry(1, seg, Math.ceil(seg * .7))), c, x, y, z, r * sx, r * sy, r * sz); }
  dome(r, c, x = 0, y = 0, z = 0, sy = 1) { return this.add(shape('dome', () => new T.SphereGeometry(1, 18, 8, 0, TAU, 0, PI / 2)), c, x, y, z, r, r * sy, r); }
  rock(r, c, x, y, z, sy = 1, ry = 0) { return this.add(shape('rock', () => new T.IcosahedronGeometry(1, 0)), c, x, y, z, r, r * sy, r, 0, ry); }
  ring(r, t, c, x = 0, y = 0, z = 0, rx, ry, rz, arc = TAU) { const k = (t / r).toFixed(2); return this.add(shape('ring' + k + arc.toFixed(2), () => new T.TorusGeometry(1, +k, 8, 20, arc)), c, x, y, z, r, r, r, rx, ry, rz); }
  roof(w, h, d, c, x = 0, y = 0, z = 0) { return this.add(shape('roof', () => { const s = new T.Shape([new T.Vector2(-.5, 0), new T.Vector2(.5, 0), new T.Vector2(0, 1)]), g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); g.toNonIndexed = () => g; return g; }), c, x, y, z, w, h, d); }
  quad(a, b, c, d, col) { C.set(col); const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; v.set(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]).normalize(); for (const q of [a, b, c, a, c, d]) { this.p.push(...q); this.n.push(v.x, v.y, v.z); this.c.push(C.r, C.g, C.b); } return this; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return g; }
  mesh(mat = 'matte', shadow = true) { const m = new T.Mesh(this.geo(), typeof mat === 'string' ? MAT[mat] : mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
export function dispose(root) { root.traverse(o => { if (o.isMesh && !o.userData.keep) { o.geometry.dispose(); const m = o.material; if (m.userData?.own) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } } }); }
