// Playing over the internet. One browser opens a room; the others join it with a five letter code. PeerJS' public broker introduces them, then the browsers talk to each other.
// Everybody drives their own car and says where it is 15 times a second. Whoever opened the room also drives the bots, passes everything on and decides start and finish.
import { Peer } from 'peerjs'; import { WHO } from './kart.js'; import { CARS, carOf } from './cars.js';
export const VER = 2, MAX = 8, SITE = 'https://badi-m.github.io/PEPI-KART/'; const PRE = 'p1-2026-oda-', ABC = 'ABCDEFGHJKLMNPRSTUVYZ';
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), int = (x, lo, hi, d = lo) => Number.isInteger(x) && x >= lo && x <= hi ? x : d;
const newCode = () => [...crypto.getRandomValues(new Uint32Array(5))].map(n => ABC[n % ABC.length]).join('');
// a clock that keeps going while the tab is hidden, so a race does not stop when somebody looks elsewhere
export function beat(f) { let w, t; try { w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); w.onmessage = f; w.onerror = () => { t ||= setInterval(f, 33); }; } catch { t = setInterval(f, 33); } return () => { w?.terminate(); clearInterval(t); }; }

/* on: lobby(), msg(from, m), gone(id), fail(text). Person: { id, who, car }; id 0 opened the room. */
export class Room {
  constructor(on, me, code) {
    this.on = on; this.me = me; this.host = !code; this.code = code || newCode(); this.id = this.host ? 0 : -1; this.people = this.host ? [{ id: 0, ...me }] : []; this.links = new Map(); this.next = 1; this.off = 0; this.rtt = 1e9; this.set = {}; this.open = true; this.up = false; this.tries = 0; this.pinged = 0;
    this.quit = () => this.close(); addEventListener('pagehide', this.quit); this.host ? this.serve() : this.call();
  }
  now() { return performance.now() + this.off; }
  peerOf(id) { const p = this.peer = new Peer(id, { debug: 0 }); p.on('disconnected', () => { if (this.open && this.up) setTimeout(() => { if (this.open && p.disconnected && !p.destroyed) p.reconnect(); }, 1500); }); return p; }
  serve() {
    const p = this.peerOf(PRE + this.code); p.on('open', () => { this.up = true; this.on.lobby(); }); p.on('connection', c => this.guest(c));
    p.on('error', e => { if (e.type === 'unavailable-id' && !this.up && this.tries++ < 4) { p.destroy(); this.code = newCode(); this.serve(); } else if (!this.up) this.fail('Oda kurulamadı, internetini kontrol et'); });
  }
  guest(c) {
    const L = { c, id: 0, heard: performance.now() }; c.on('data', m => {
      if (!this.open || !m || typeof m !== 'object') return; L.heard = performance.now(); if (m.t === 'ping') return this.put(c, { t: 'pong', a: m.a, h: performance.now() });
      if (!L.id) { if (m.t !== 'hi') return; const no = m.v !== VER ? 'Sürümler farklı, iki taraf da sayfayı yenilesin' : this.people.length >= MAX ? 'Oda dolu' : ''; if (no) { this.put(c, { t: 'no', why: no }); setTimeout(() => c.close(), 500); return; } L.id = this.next++; this.links.set(L.id, L); const w = int(m.who, 0, WHO.length - 1), who = this.free(w); this.people.push({ id: L.id, who, car: who === w ? int(m.car, 0, CARS.length - 1) : carOf(who) }); this.tell(); return; }
      if (m.t === 'me') { const q = this.people.find(x => x.id === L.id); q.who = this.free(int(m.who, 0, WHO.length - 1, q.who), q); q.car = int(m.car, 0, CARS.length - 1, q.car); this.tell(); } else if (m.t === 'bye') this.drop(L); else this.on.msg(L.id, m);
    }); c.on('close', () => this.drop(L)); c.on('error', () => this.drop(L));
  }
  drop(L) { if (!L.id || !this.links.delete(L.id)) return; const p = this.people.find(x => x.id === L.id); this.people = this.people.filter(x => x !== p); try { L.c.close(); } catch { /* gone already */ } this.on.gone(L.id, p); this.tell(); }
  free(w, self) { while (this.people.some(p => p !== self && p.who === w)) w = (w + 1) % WHO.length; return w; }
  call() {
    const p = this.peerOf(undefined); let c; this.late = setTimeout(() => this.fail('Bağlanılamadı. Oda kapanmış olabilir ya da internet izin vermiyor'), 20000);
    p.on('open', () => { if (c) return; c = this.link = p.connect(PRE + this.code, { serialization: 'json', reliable: true }); c.on('open', () => this.put(c, { t: 'hi', v: VER, ...this.me })); c.on('close', () => this.fail('Oda kapandı')); c.on('data', m => {
      if (!this.open || !m || typeof m !== 'object') return; this.heard = performance.now(); if (m.t === 'no') return this.fail(String(m.why).slice(0, 80)); if (m.t === 'bye') return this.fail('Odayı kuran çıktı');
      if (m.t === 'pong') { const now = performance.now(), r = now - m.a; if (!(r >= 0) || !Number.isFinite(m.h)) return; if (r < this.rtt) { this.rtt = r; this.off = m.h + r / 2 - now; } this.rtt += 1; return; }
      if (m.t === 'lobby') { if (!Array.isArray(m.people)) return; clearTimeout(this.late); this.up = true; this.id = int(m.you, 1, 1e6, -1); this.people = m.people.slice(0, MAX).map(q => ({ id: int(q?.id, 0, 1e6), who: int(q?.who, 0, WHO.length - 1), car: int(q?.car, 0, CARS.length - 1) })); const me = this.people.find(q => q.id === this.id); if (me) this.me = { who: me.who, car: me.car }; if (m.set && typeof m.set === 'object') this.set = m.set; this.on.lobby(); return; }
      this.on.msg(0, m);
    }); }); p.on('error', e => { if (e.type === 'peer-unavailable') this.fail('Böyle bir oda yok: ' + this.code); else if (!this.up) this.fail('Bağlanılamadı, internetini kontrol et'); });
  }
  put(c, m) { try { if (c?.open) c.send(m); } catch { /* it is closing */ } }
  // guests can only reach the host; the host reaches everybody
  send(m, but) { if (this.host) { for (const L of this.links.values()) if (L.id !== but && !(m.t === 's' && L.c.dataChannel?.bufferedAmount > 60000)) this.put(L.c, m); } else if (!(m.t === 's' && this.link?.dataChannel?.bufferedAmount > 60000)) this.put(this.link, m); }
  tell() { if (!this.open) return; if (this.host) { const people = this.people.map(({ id, who, car }) => ({ id, who, car })); for (const L of this.links.values()) this.put(L.c, { t: 'lobby', you: L.id, people, set: this.set }); } this.on.lobby(); }
  mine(who, car) { if (this.host) { const p = this.people[0]; p.who = this.free(who, p); p.car = car; this.me = { who: p.who, car }; this.tell(); } else { this.me = { who, car }; this.send({ t: 'me', who, car }); } }
  tick() { const t = performance.now(); if (!this.up) return; if (this.host) { for (const L of [...this.links.values()]) if (t - L.heard > 15000) this.drop(L); } else { if (t - this.pinged > (this.rtt > 1e8 ? 200 : 1000)) { this.pinged = t; this.send({ t: 'ping', a: t }); } if (t - this.heard > 15000) this.fail('Bağlantı koptu'); } }
  fail(why) { if (!this.open) return; this.close(); this.on.fail(why); }
  close() { if (!this.open) return; this.send({ t: 'bye' }); this.open = false; clearTimeout(this.late); removeEventListener('pagehide', this.quit); const p = this.peer; setTimeout(() => p?.destroy(), 300); }
}

/* what one car says about itself */
const F = ['x', 'y', 'z', 'h', 'm', 'v', 'prog', 'vy', 'steer', 'air', 'drift', 'spin', 'inv', 'boost', 'rocket', 'dance', 'shield', 'fish', 'trick', 'trickAxis', 'hopT', 'charge', 'pep', 'done', 'lock', 'sl', 'yaw', 'shock', 'lost', 'nose', 'tail', 'stop', 'call', 'tyre'], SMOOTH = 7, N = F.length;
export const pack = (r, at) => [r.slot, Math.round(at), r.race.track.cuts.indexOf(r.pt), r.input.gas ? 1 : 0, ...F.map(k => Math.round((+r[k] || 0) * 1000) / 1000), ...(r.wear || []).map(w => Math.round(w * 100) / 100)];
export const goodRow = (a, n) => Array.isArray(a) && a.length >= 4 + N && a.length <= 8 + N && a.every(Number.isFinite) && int(a[0], 0, n - 1, -1) >= 0 && Math.abs(a[4]) < 1e5 && Math.abs(a[6]) < 1e5;
export function unpack(r, a, now) {
  const o = r.far, at = a[1]; if (o && at <= o.at) return; const v = a.slice(4, 4 + N), T = { at, x: v[0], y: v[1], z: v[2], h: v[3], m: v[4], v: v[5], prog: v[6], vy: v[7], steer: v[8], w: 0, age: 0, road: r.race.track.cuts[a[2]] || r.race.track, fresh: !o };
  if (o && at - o.at < 400) T.w = Math.max(-3, Math.min(3, (T.h - o.h0) / ((at - o.at) / 1000))); T.h0 = T.h; const was = r.stop || 0; for (let i = SMOOTH + 2; i < N; i++) { const k = F[i]; if (k !== 'tyre' && k !== 'call') r[k] = v[i]; }
  r.input.gas = a[3]; r.far = T; if (r.gp) { r.call = int(v[32], -1, 2); for (let i = 0; i < 4; i++) r.wear[i] = Math.max(0, Math.min(1, a[4 + N + i] || 0)); if (r.stop > was) r.stopAll = r.stop; r.look(int(v[33], 0, 2)); }
  run(T, Math.max(0, Math.min(.25, (now - at) / 1000)));
}
const run = (T, dt) => { T.age += dt; if (T.age > .7) { T.v *= .97; T.w = 0; } T.h += T.w * dt; T.m += T.w * dt; T.x += Math.sin(T.m) * T.v * dt; T.z += Math.cos(T.m) * T.v * dt; T.prog += T.v * dt; };
const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
/* somebody else's car on this screen: it goes on the way it was going and is pulled softly to where it should be */
export function follow(r, dt) {
  const T = r.far; r.items.length = 0; if (!T) return; run(T, dt); for (const k of ['inv', 'shield', 'fish', 'shock', 'dance', 'spin', 'boost', 'trick', 'hopT', 'lost', 'rocket', 'stop']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt);
  const M = r.race.track, far = Math.hypot(T.x - r.x, T.z - r.z), jump = T.fresh || far > 16 || r.lost > 0; T.fresh = false; const k = jump ? 1 : 1 - Math.exp(-9 * dt), q = jump ? 1 : 1 - Math.exp(-14 * dt); if (!jump) { r.x += Math.sin(T.m) * T.v * dt; r.z += Math.cos(T.m) * T.v * dt; } r.x += (T.x - r.x) * k; r.z += (T.z - r.z) * k; r.h += near(r.h, T.h) * q; r.m += near(r.m, T.m) * q; r.v = T.v; r.steer += (T.steer - r.steer) * q; r.prog = T.prog; r.use = .6; r.kx = r.kz = 0;
  const c = T.road; if (c === M) { const f = r.pt === M && !jump ? M.find(r.x, r.z, r.s, 14) : M.find(r.x, r.z); r.pt = M; r.s = r.ps = f.s; r.d = r.pd = f.d; } else { const f = c.find(r.x, r.z); r.pt = c; r.ps = f.s; r.pd = f.d; r.s = M.wrap(c.s0 + c.span * f.s / c.L); r.d = f.d; }
  if (r.air > .02 || r.pt.gap(r.ps)) { T.vy -= 25 * dt; T.y += T.vy * dt; r.vy = T.vy; r.y += (T.y - r.y) * q; } else { const g = r.pt.height(r.ps, r.pd); T.y = g; r.vy = 0; r.y += (g - r.y) * (jump ? 1 : 1 - Math.exp(-22 * dt)); } r.gy = r.y;
}
