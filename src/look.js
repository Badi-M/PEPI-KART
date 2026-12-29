// Soft shapes, soft particles, tyre marks and the glow over the finished picture.
import * as T from 'three'; import { toCreasedNormals, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'; import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Kit, MAT, noise, PI, TAU } from './lib.js';

const flat = g => g.index ? g.toNonIndexed() : g, cache = {};
// a box with really round edges, sized in metres so that the roundness stays even
Kit.prototype.soft = function (w, h, d, r, c, x = 0, y = 0, z = 0, rx, ry, rz) { const k = [w, h, d, r].join(); return this.add(cache[k] ||= flat(new RoundedBoxGeometry(w, h, d, 3, r)), c, x, y, z, 1, 1, 1, rx, ry, rz); };
// a side view [z, y] pushed out to a width, with rounded rims
Kit.prototype.side = function (pts, w, bevel, c, x = 0, y = 0, z = 0) { const k = 's' + JSON.stringify(pts) + w + bevel; const g = cache[k] ||= (() => { const s = new T.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 5 }); g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-PI / 2); return toCreasedNormals(g, .9); })(); return this.add(g, c, x, y, z, 1, 1, 1); };
Kit.prototype.lathe = function (pts, seg, c, x = 0, y = 0, z = 0, rx, ry, rz, s = 1) { const k = 'l' + JSON.stringify(pts) + seg; return this.add(cache[k] ||= toCreasedNormals(flat(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg)), .7), c, x, y, z, s, s, s, rx, ry, rz); };
Kit.prototype.pill = function (r, l, c, x = 0, y = 0, z = 0, rx, ry, rz) { const k = 'p' + r + l; return this.add(cache[k] ||= flat(new T.CapsuleGeometry(r, l, 5, 12)), c, x, y, z, 1, 1, 1, rx, ry, rz); };
export const LACK = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, metalness: 0, clearcoat: .55, clearcoatRoughness: .16, envMapIntensity: .75 });

/* plants and people: one shape, many places */
const leaf = (r, seed, sy = 1) => { const g = flat(new T.IcosahedronGeometry(1, 3)), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = noise(v.x * 2.4 + seed, v.y * 2.4 + v.z * 1.9 + 9) * .3 + noise(v.x * 5 + seed, v.z * 5 + v.y * 4) * .14; v.multiplyScalar(r * (.82 + n)); p.setXYZ(i, v.x, v.y * sy, v.z); } const m = g.clone(); m.deleteAttribute('normal'); m.deleteAttribute('uv'); return toCreasedNormals(m, 3); };
const shade = (k, g, lo, hi, x, y, z) => { g.computeBoundingBox(); const b = g.boundingBox, a = new T.Color(lo), c = new T.Color(hi), q = new T.Color(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { k.p.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); k.n.push(n.getX(i), n.getY(i), n.getZ(i)); q.lerpColors(a, c, (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); k.c.push(q.r, q.g, q.b); } };
const PLANT = [
  () => { const k = new Kit(); k.lathe([[.42, 0], [.26, .5], [.2, 2], [.24, 3]], 9, '#7a5637'); k.cyl(.1, 1.5, '#7a5637', .5, 2.7, 0, 0, 0, -.8, 6); shade(k, leaf(2.1, 1, .9), '#8f9a8a', '#ffffff', 0, 4.4, 0); shade(k, leaf(1.35, 5, .9), '#9aa596', '#ffffff', 1.35, 3.8, .5); shade(k, leaf(1.25, 8, .9), '#8f9a8a', '#ffffff', -1.3, 3.7, -.3); return k; },
  () => { const k = new Kit(); k.cyl(.24, 1.6, '#6b4a30', 0, .7, 0, 0, 0, 0, 8); for (const [y, r, h] of [[1, 2.2, 2.6], [2.6, 1.75, 2.4], [4.1, 1.3, 2.1], [5.4, .8, 1.9]]) { const g = toCreasedNormals(flat(new T.LatheGeometry([[0, h], [r * .3, h * .55], [r * .72, h * .16], [r, 0], [r * .82, -.1], [0, .25]].map(p => new T.Vector2(...p)).reverse(), 13)), 1); shade(k, g, '#93a096', '#ffffff', 0, y, 0); } return k; },
  () => { const k = new Kit(); k.cyl(.2, 1, '#6b4a30', 0, .4, 0, 0, 0, 0, 8); shade(k, toCreasedNormals(flat(new T.LatheGeometry([[.2, 0], [.85, .9], [1.02, 2.6], [.82, 5], [.45, 7.3], [0, 8.8]].map(p => new T.Vector2(...p)), 14)), 2), '#8d9a90', '#ffffff', 0, .8, 0); return k; },
];
const FAN = [0, 1].map(i => () => { const k = new Kit(); k.pill(.27, .55, '#ffffff', 0, .72, 0); const s = ['#e8b08a', '#c98a62'][i]; k.ball(.25, s, 0, 1.45, 0, 1, 1.08, 1, 14); k.ball(.27, ['#3a2a22', '#23191a'][i], 0, 1.52, -.05, 1, .95, 1, 12); for (const q of [-1, 1]) { k.pill(.075, .5, '#ffffff', q * .36, i ? 1.35 : 1.45, .02, 0, 0, q * (i ? -.35 : -.6)); k.ball(.095, s, q * (i ? .47 : .56), i ? 1.72 : 1.76, .02, 1, 1, 1, 8); } return k; });
const kinds = { t0: PLANT[0], t1: PLANT[1], t2: PLANT[2], f0: FAN[0], f1: FAN[1] }, geos = {};
export class Herd {      // collects places, then makes one instanced mesh per kind and stretch of land
  constructor() { this.m = new Map(); }
  put(kind, x, y, z, ry, s, c) { const k = kind + '|' + Math.floor(x / 260) + ',' + Math.floor(z / 260); (this.m.get(k) || this.m.set(k, []).get(k)).push([x, y, z, ry, s, c]); }
  finish(scene, moves) { const M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0), C = new T.Color(); for (const [key, L] of this.m) { const kind = key.slice(0, 2), g = geos[kind] ||= kinds[kind]().geo(), m = new T.InstancedMesh(g, MAT.matte, L.length); L.forEach(([x, y, z, ry, s, c], i) => { M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(U, ry), new T.Vector3(s, s, s)); m.setMatrixAt(i, M); m.setColorAt(i, C.set(c)); }); m.castShadow = true; m.receiveShadow = kind[0] === 't'; m.userData.keep = true; m.computeBoundingSphere(); scene.add(m); if (kind[0] === 'f') { const o = +kind[1] * 1.7; moves.push(t => { m.position.y = Math.abs(Math.sin(t * 5.2 + o)) * .32; }); } } this.m.clear(); }
}

/* round, soft puffs and bright sparks */
const PV = `attribute vec4 a;attribute vec3 tint;varying vec3 c;varying vec2 k;uniform float h;void main(){c=tint;k=a.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(a.x*h*projectionMatrix[1][1]/max(.3,-p.z),0.,h*.22);}`, PF = `varying vec3 c;varying vec2 k;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float soft=pow(1.-r,1.5),spark=smoothstep(1.,.5,r);vec3 o=k.y>.5?c*(1.1+1.6*smoothstep(.55,0.,r)):c*(.82+.25*(-p.y*.5+.5));gl_FragColor=vec4(o,k.x*(k.y>.5?spark:soft));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class Puffs {
  constructor(scene, n = 900) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P = new Float32Array(n * 3), 3)); g.setAttribute('a', new T.BufferAttribute(this.A = new Float32Array(n * 4), 4)); g.setAttribute('tint', new T.BufferAttribute(this.T = new Float32Array(n * 3), 3)); this.u = { h: { value: 720 } }; const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.u, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.c = new T.Color(); }
  one(x, y, z, vx, vy, vz, s, l, c, g = 14, grow = 0, glow = 1) { const i = this.i = (this.i + 1) % this.n; this.p[i] = { x, y, z, vx, vy, vz, s, l, t: l, g, grow, glow }; this.c.set(c).toArray(this.T, i * 3); this.g.attributes.tint.needsUpdate = true; }
  step(dt) { const { P, A } = this; for (let i = 0; i < this.n; i++) { const p = this.p[i]; if (p.l <= 0) { A[i * 4] = 0; continue; } p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = Math.max(0, p.l / p.t); P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; A[i * 4] = p.grow ? p.s * (1 + (1 - u) * p.grow) : p.s * (.35 + .65 * u); A[i * 4 + 1] = p.grow ? u * .5 : Math.min(1, u * 3); A[i * 4 + 2] = p.grow ? 0 : p.glow; } this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true; }
}
export class Skids {      // dark rubber left on the road
  constructor(scene, n = 1400) { this.n = n; this.i = 0; this.P = new Float32Array(n * 12); this.A = new Float32Array(n * 4); const g = this.g = new T.BufferGeometry(), ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('f', new T.BufferAttribute(this.A, 1)); g.setIndex(ix); const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: 'attribute float f;varying float k;void main(){k=f;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0006*gl_Position.w;}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(.04,.035,.05,k);}', transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); }
  line(o, x, y, z, rx, rz, w = .15) { const q = [x - rx * w, y, z - rz * w, x + rx * w, y, z + rz * w]; if (o.q) { const d = Math.hypot(x - o.x, z - o.z); if (d < .35) return; if (d < 3) { const i = this.i = (this.i + 1) % this.n; this.P.set([...o.q, ...q], i * 12); this.A.fill(.42, i * 4, i * 4 + 4); this.g.attributes.position.needsUpdate = this.g.attributes.f.needsUpdate = true; } } o.q = q; o.x = x; o.z = z; }
}

/* the finished picture: every view goes into one large image, bright things glow, then it goes to the screen */
export class Post {
  constructor(R) { this.R = R; this.t = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.b = new UnrealBloomPass(new T.Vector2(4, 4), .2, .45, 1.55); this.o = new OutputPass(); this.o.renderToScreen = true; this.on = true; }
  size() { const s = this.R.getDrawingBufferSize(new T.Vector2()); if (s.x !== this.t.width || s.y !== this.t.height) { this.t.setSize(s.x, s.y); this.b.setSize(s.x, s.y); this.o.setSize(s.x, s.y); } }
  draw(views) {      // [{ scene, cam, x, y, w, h, before }] in window pixels, y from below
    const R = this.R, r = R.getPixelRatio(); if (!this.on) { R.setRenderTarget(null); R.setScissorTest(true); for (const v of views) { v.before?.(); R.setViewport(v.x, v.y, v.w, v.h); R.setScissor(v.x, v.y, v.w, v.h); R.render(v.scene, v.cam); } R.setScissorTest(false); return; }
    this.size(); const t = this.t; for (const v of views) { v.before?.(); t.scissorTest = true; const q = [v.x, v.y, v.w, v.h].map(n => Math.round(n * r)); t.viewport.set(...q); t.scissor.set(...q); R.setRenderTarget(t); R.render(v.scene, v.cam); }
    t.scissorTest = false; t.viewport.set(0, 0, t.width, t.height); const auto = R.autoClear; R.autoClear = false; this.b.render(R, null, t, 0, false); this.o.render(R, null, t, 0, false); R.autoClear = auto; R.setRenderTarget(null);
  }
}
