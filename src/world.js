// The surroundings: chunks of merged shapes, house fronts with windows, signs, sky. One World per race.
import * as T from 'three';
import { Kit, MAT, canvasTex, clamp, lerp, rng, PI, TAU } from './lib.js';

const win = (g, x, y, w, h, on, dark = '#33465c', lit = '#ffd98a') => { g.fillStyle = on ? lit : dark; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, w * .35, h); };
// each picture shows 4 x 4 windows = 12.8 m x 12.8 m
const FRONT = {
  ada: (g, on) => { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) { g.fillStyle = '#3f7f8f'; g.fillRect(0, y * 64 + 14, 256, 38); for (let x = 0; x < 8; x++) win(g, x * 32 + 2, y * 64 + 16, 28, 34, on(x, y), '#2f6577'); g.fillStyle = '#d8d2c4'; g.fillRect(0, y * 64 + 52, 256, 5); g.fillStyle = '#e07a3f'; g.fillRect(0, y * 64 + 57, 256, 3); } },
  flat: (g, on) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { win(g, x * 64 + 16, y * 64 + 14, 32, 34, on(x, y)); g.fillStyle = '#00000022'; g.fillRect(x * 64 + 10, y * 64 + 50, 44, 5); if ((x + y) % 3 === 0) { g.fillStyle = '#e9e9ee'; g.fillRect(x * 64 + 51, y * 64 + 32, 11, 9); } } },
  brick: (g, on) => { g.fillStyle = '#a4513a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#8b412e'; for (let y = 0; y < 256; y += 8) for (let x = (y / 8) % 2 * 8; x < 256; x += 16) g.fillRect(x, y, 15, 1); for (let x = 0; x < 2; x++) { const a = x * 128 + 34; g.fillStyle = '#f0dfc2'; g.beginPath(); g.arc(a + 30, 66, 36, PI, TAU); g.lineTo(a + 66, 236); g.lineTo(a - 6, 236); g.fill(); g.fillStyle = on(x, 0) ? '#ffd98a' : '#3c5563'; g.beginPath(); g.arc(a + 30, 66, 29, PI, TAU); g.lineTo(a + 59, 230); g.lineTo(a + 1, 230); g.fill(); g.fillStyle = '#26343d'; for (let i = 1; i < 4; i++) g.fillRect(a + i * 15, 38, 2, 192); for (let i = 0; i < 6; i++) g.fillRect(a, 66 + i * 28, 60, 2); } },
  mesh: (g, on) => { g.fillStyle = '#cfd6d6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { g.fillStyle = on(x / 32, y / 32) ? '#ffe6ae' : ['#aebbbd', '#c0cacb', '#9fb0b4'][(x * 3 + y) / 32 % 3]; g.fillRect(x + 2, y + 2, 28, 28); } },
  stone: (g, on) => { g.fillStyle = '#d9c39b'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c0a67a'; for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 * 16; x < 256; x += 32) g.strokeRect(x, y, 32, 16); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const a = x * 64 + 16, b = y * 128 + 30; g.fillStyle = '#f1e2c0'; g.fillRect(a - 5, b, 42, 82); g.fillStyle = on(x, y) ? '#ffd98a' : '#31536a'; g.beginPath(); g.moveTo(a, b + 78); g.lineTo(a, b + 26); g.lineTo(a + 16, b + 6); g.lineTo(a + 32, b + 26); g.lineTo(a + 32, b + 78); g.fill(); g.fillStyle = '#1aa3a0'; g.fillRect(a, b + 44, 32, 4); } },
  timber: (g, on) => { g.fillStyle = '#fbf3df'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#6a3d24'; g.lineWidth = 9; for (let y = 0; y <= 4; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(256, y * 64); g.stroke(); } for (let x = 0; x <= 4; x++) { g.beginPath(); g.moveTo(x * 64, 0); g.lineTo(x * 64, 256); g.stroke(); } for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) { win(g, x * 64 + 17, y * 64 + 14, 30, 34, on(x, y)); g.fillStyle = '#d8453a'; g.fillRect(x * 64 + 14, y * 64 + 48, 36, 7); } else { g.beginPath(); g.moveTo(x * 64, y * 64); g.lineTo(x * 64 + 64, y * 64 + 64); if (y % 2) { g.moveTo(x * 64 + 64, y * 64); g.lineTo(x * 64, y * 64 + 64); } g.stroke(); } },
};
const fronts = {}; function front(style, night) { return fronts[style + night] ||= (() => { const r = rng(style.length * 77 + 5), t = Array.from({ length: 64 }, () => r() < (night ? .5 : .08)), on = (x, y) => t[(x + y * 8) % 64], map = canvasTex(256, 256, g => FRONT[style](g, on), true); let em = null; if (night) em = canvasTex(256, 256, g => { FRONT[style](g, on); const im = g.getImageData(0, 0, 256, 256), a = im.data; for (let i = 0; i < a.length; i += 4) if (!(a[i] > 235 && a[i + 1] > 195 && a[i + 1] < 232 && a[i + 2] < 185)) a[i] = a[i + 1] = a[i + 2] = 0; g.putImageData(im, 0, 0); }, true); return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .75, emissiveMap: em, emissive: em ? '#ffffff' : '#000000', emissiveIntensity: .9 }); })(); }

export const FONT = '"Bahnschrift","Arial Narrow",Arial,sans-serif';
export class World {
  constructor(track, scene, def) { this.track = track; this.scene = scene; this.def = def; this.kits = new Map(); this.fronts = new Map(); this.moves = []; this.r = rng(def.seed || 7); this.night = def.night ? 1 : 0; }
  key(x, z) { return Math.floor(x / 140) + ',' + Math.floor(z / 140); }
  kit(x, z, mat = 'matte') { const k = this.key(x, z) + mat; let q = this.kits.get(k); if (!q) this.kits.set(k, q = Object.assign(new Kit(), { mat })); q.at(); return q; }
  // a kit standing at a place, turned; y defaults to the ground
  at(x, z, ry = 0, y, s = 1, mat) { return this.kit(x, z, mat).at(x, y ?? this.track.ground(x, z), z, ry, s); }
  block(style, w, h, d, x, y, z, ry = 0, tint = '#fff') {       // four walls with windows
    const id = this.key(x, z) + style; let q = this.fronts.get(id); if (!q) this.fronts.set(id, q = { style, p: [], n: [], c: [], u: [] }); const co = Math.cos(ry), si = Math.sin(ry), c = new T.Color(tint);
    for (const [ax, az, bx, bz, nx, nz, len] of [[-w / 2, d / 2, w / 2, d / 2, 0, 1, w], [w / 2, d / 2, w / 2, -d / 2, 1, 0, d], [w / 2, -d / 2, -w / 2, -d / 2, 0, -1, w], [-w / 2, -d / 2, -w / 2, d / 2, -1, 0, d]]) {
      const U = Math.max(.25, Math.round(len / 3.2) / 4), V = Math.max(.25, Math.round(h / 3.2) / 4), P = (a, b, t) => [x + a * co + b * si, y + t, z - a * si + b * co], A = P(ax, az, 0), B = P(bx, bz, 0), D = P(bx, bz, h), E = P(ax, az, h);
      for (const [v, uv] of [[A, [0, 0]], [B, [U, 0]], [D, [U, V]], [A, [0, 0]], [D, [U, V]], [E, [0, V]]]) { q.p.push(...v); q.n.push(nx * co + nz * si, 0, -nx * si + nz * co); q.c.push(c.r, c.g, c.b); q.u.push(...uv); } }
  }
  house(style, w, h, d, x, z, ry, { tint, roof = 'flat', roofC = '#8a8f98', y } = {}) {
    y ??= this.track.ground(x, z) - .5; this.block(style, w, h, d, x, y, z, ry, tint); const k = this.at(x, z, ry, y);
    if (roof === 'flat') { k.box(w + .5, .8, d + .5, roofC, 0, h + .3, 0); k.box(w * .3, 2.2, d * .3, roofC, w * .15, h + 1.6, 0); } else { k.roof(w + 1.4, roof, d + 1.2, roofC, 0, h, 0); k.box(1, 2.4, 1, '#8c4a38', w * .22, h + roof * .75, d * .2); } return k;
  }
  sign(text, w, h, x, y, z, ry, o = {}) {
    const lines = [].concat(text), W = 768, H = Math.max(64, Math.round(W * h / w)), tex = canvasTex(W, H, g => {
      g.fillStyle = o.bg || '#1b4fa0'; g.fillRect(0, 0, W, H); if (o.frame) { g.strokeStyle = o.frame; g.lineWidth = 12; g.strokeRect(14, 14, W - 28, H - 28); } g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = H / (lines.length + .25);
      lines.forEach((t, i) => { let s = lh * .82; g.font = `${o.weight || 700} ${s}px ${o.font || FONT}`; const m = g.measureText(t).width; if (m > W * .88) { s *= W * .88 / m; g.font = `${o.weight || 700} ${s}px ${o.font || FONT}`; } g.fillText(t, W / 2, H / 2 + (i - (lines.length - 1) / 2) * lh + s * .04); }); });
    const mat = new T.MeshBasicMaterial({ map: tex }); mat.userData.own = true; if (!o.bright) mat.color.set('#dedede'); const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; this.scene.add(m);
    if (!o.bare) { const b = this.at(x, z, ry, y); b.box(w + .5, h + .5, .3, o.back || '#23262e', 0, 0, -.2); if (o.legs) for (const q of [-1, 1]) b.box(.35, o.legs, .35, '#5b616d', q * w * .38, -h / 2 - o.legs / 2, -.25); } return m;
  }
  // a gantry over the road that faces whoever comes
  gate(s, text, o = {}) { const t = this.track, p = t.place(s), i = t.ix(Math.round(s / t.ds)), e = t.w[i] + t.sh[i] + 1, ry = p.h + PI, y = p.y, k = this.at(p.x, p.z, ry, y); for (const q of [-1, 1]) k.box(.8, 10, .8, o.post || '#e8e2d2', q * e, 4, 0); k.box(e * 2 + 1, .8, .8, o.post || '#e8e2d2', 0, 9, 0); this.sign(text, o.w || Math.min(e * 1.6, 18), o.h || 3, p.x, y + (o.y || 7.6), p.z, ry, o); if (o.balloon) for (let j = -4; j <= 4; j++) k.ball(.9, o.balloon[(j + 4) % o.balloon.length], j * e / 4.5, 10.2 + Math.cos(j) * .3, 0); }
  along(s0, s1, step, d, f, r = 3) { for (let s = s0, i = 0; s < s1; s += step, i++) { const D = typeof d === 'function' ? d(i) : d, t = this.track, k = t.ix(Math.round(s / t.ds)), e = Math.sign(D) * (t.w[k] + t.sh[k]) + D, p = t.place(s, e); if (r < 0 || t.clear(p.x, p.z, r)) f(p.x, p.z, p.h + (D > 0 ? -PI / 2 : PI / 2), i, p); } }       // the angle faces the road
  scatter(n, spread, r, f) { const t = this.track; for (let i = 0; i < n; i++) { const s = this.r() * t.L, q = (this.r() < .5 ? -1 : 1) * (10 + this.r() ** 1.6 * spread), p = t.place(s, q); if (t.clear(p.x, p.z, r)) f(p.x, p.z, i, s); } }
  tree(x, z, s = 1, c = '#4f8f3f', kind = 0) { const k = this.at(x, z, x, undefined, s); k.cyl(.28, 3, '#6b4a30', 0, 1.2, 0, 0, 0, 0, 6); if (kind === 1) { k.cone(2.2, 3.6, c, 0, 3.4, 0, 7); k.cone(1.7, 3, c, 0, 5.2, 0, 7); k.cone(1.1, 2.4, c, 0, 6.9, 0, 7); } else if (kind === 2) { k.cone(1.1, 9, c, 0, 5.6, 0, 7); } else { k.rock(2, c, 0, 4, 0, .95, 0); k.rock(1.4, new T.Color(c).multiplyScalar(1.18), 1, 5, .5, .9, 1); k.rock(1.3, new T.Color(c).multiplyScalar(.86), -1.1, 3.6, .6, .9, 2); } }
  lamp(x, z, ry, y) { this.at(x, z, ry, y).cyl(.13, 7, '#3b414d', 0, 3.5, 0, 0, 0, 0, 6).box(.2, .2, 2.6, '#3b414d', 0, 7, 1.2); this.at(x, z, ry, y, 1, 'glow').box(.6, .14, 1, this.night ? '#ffe2a0' : '#f5f1e6', 0, 6.86, 2.1); }
  water(y, x0, z0, x1, z1, c = '#2f8fa3') { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), new T.MeshStandardMaterial({ color: c, roughness: .12, metalness: .25, transparent: true, opacity: .93, map: ripple() })); m.material.map.repeat.set((x1 - x0) / 40, (z1 - z0) / 40); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); this.scene.add(m); this.moves.push(t => { m.material.map.offset.set(t * .012, Math.sin(t * .2) * .05); }); }
  mosque(x, z, ry, s = 1, y) { const w = '#e9e1cf', l = '#6f8592', k = this.at(x, z, ry, y, s); k.box(26, 12, 26, w, 0, 5, 0); k.dome(11, l, 0, 13, 0, .8); k.cyl(11, 2.4, w, 0, 12, 0, 0, 0, 0, 18); for (const a of [-1, 1]) for (const b of [-1, 1]) { k.dome(4.4, l, a * 9, 11, b * 9, .8); k.cyl(1.3, 34, w, a * 16, 15, b * 16, 0, 0, 0, 10); k.cyl(2, .8, w, a * 16, 23, b * 16, 0, 0, 0, 10); k.cone(1.5, 6, l, a * 16, 35, b * 16, 10); } k.cyl(.12, 3, '#e8b53a', 0, 23, 0); for (let i = -2; i <= 2; i++) k.box(2, 5, .3, '#4d6a75', i * 4.4, 4, 13.05); }
  crowd(x, z, ry, n, y) { const k = this.at(x, z, ry, y); for (let i = 0; i < n; i++) { const a = (i - n / 2) * .9, c = ['#e5533d', '#f2b632', '#1fa39a', '#5a73c9', '#f3ead7', '#b84a86'][Math.floor(this.r() * 6)]; const q = this.r() * .3; k.cyl(.3, 1, c, a, .7 + q, 0, 0, 0, 0, 7); k.ball(.27, ['#e0a57c', '#c98a5f', '#f0c19a'][i % 3], a, 1.45 + q, 0, 1, 1, 1, 7); k.box(.12, .7, .12, c, a + .32, 1.6 + q, 0, 0, 0, -.3); } }
  finish() {
    for (const q of this.kits.values()) if (q.p.length) this.scene.add(q.mesh(q.mat, q.mat !== 'glow')); for (const q of this.fronts.values()) { const g = new T.BufferGeometry(); for (const [n, a, k] of [['position', q.p, 3], ['normal', q.n, 3], ['color', q.c, 3], ['uv', q.u, 2]]) g.setAttribute(n, new T.Float32BufferAttribute(a, k)); const m = new T.Mesh(g, front(q.style, this.night)); m.castShadow = m.receiveShadow = true; this.scene.add(m); } this.kits.clear(); this.fronts.clear();
  }
}
let rip; const ripple = () => { rip ||= canvasTex(256, 256, g => { g.fillStyle = '#dfeff0'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${.25 + Math.random() * .5})`; g.lineWidth = 2; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 30, y); g.stroke(); } }, true); return rip; };

/* sky, fog and light can change on the way; every view sets its own before it is drawn */
export class Sky {
  constructor(scene, keys) {
    this.keys = keys.map(k => ({ ...k, ...Object.fromEntries(['top', 'low', 'sun', 'amb', 'gnd'].map(n => [n, new T.Color(k[n])])) })); this.scene = scene; this.fog = scene.fog = new T.Fog('#fff', 50, 600);
    this.u = { top: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Color() }, dir: { value: new T.Vector3(...(keys[0].dir || [.5, .5, -.6])).normalize() }, t: { value: 0 } };
    this.dome = new T.Mesh(new T.SphereGeometry(1500, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 top,low,sun,dir;uniform float t;
      float h(vec2 a){return fract(sin(dot(a,vec2(12.9,78.2)))*43758.5);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 q=normalize(p);float y=max(q.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.75));float s=dot(q,normalize(dir));c+=sun*(smoothstep(.9965,.9975,s)*.9+pow(max(s,0.),24.)*.25);
      vec2 a=q.xz/(y+.12)*1.6+t*.006;float k=n(a)*.6+n(a*2.3)*.3+n(a*5.)*.12;c=mix(c,mix(low,vec3(1.),.65),smoothstep(.56,.66,k)*smoothstep(.02,.2,y)*.8);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome);
    this.hemi = new T.HemisphereLight('#fff', '#888', 1.5); this.light = new T.DirectionalLight('#fff', 3); this.light.castShadow = true; const c = this.light.shadow; c.mapSize.set(2048, 2048); Object.assign(c.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 320 }); c.bias = -.0004; c.normalBias = .05; scene.add(this.hemi, this.light, this.light.target);
  }
  view(cam, focus, s, t) {
    const K = this.keys; let i = 0; while (i < K.length - 2 && s > K[i + 1].s) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], k = a === b ? 0 : clamp((s - a.s) / (b.s - a.s)), u = this.u, mix = (o, n) => o.lerpColors(a[n], b[n], k);
    mix(u.top.value, 'top'); mix(u.low.value, 'low'); mix(u.sun.value, 'sun'); mix(this.light.color, 'sun'); mix(this.hemi.color, 'amb'); mix(this.hemi.groundColor, 'gnd'); this.fog.color.copy(u.low.value); this.fog.near = lerp(a.near, b.near, k); this.fog.far = lerp(a.far, b.far, k); this.light.intensity = lerp(a.power ?? 3, b.power ?? 3, k); this.hemi.intensity = lerp(a.fill ?? 1.6, b.fill ?? 1.6, k); u.t.value = t;
    this.dome.position.copy(cam.position); this.light.target.position.copy(focus); this.light.position.copy(focus).addScaledVector(u.dir.value, 160);
  }
}
