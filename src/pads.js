// Game controllers: Xbox, PlayStation and everything else the browser knows with the usual layout.
import { clamp } from './lib.js';
export class Pads {
  constructor() { this.rumble = true; }
  list() { return [...navigator.getGamepads?.() || []].filter(p => p?.connected && p.buttons.length >= 8 && p.axes.length >= 2); }
  kind(p) { return /054c|playstation|dualsense|dualshock|wireless controller/i.test(p.id) ? 'ps' : 'xbox'; }
  nice(p) { return p.id.replace(/\s*\(.*$/, '').slice(0, 34) || 'kumanda'; }
  // small pushes steer gently, the rest of the way gets stronger
  stick(p) { const x = p.axes[0] || 0, y = p.axes[1] || 0, d = .13, a = Math.abs(x); if (a < d) return 0; const u = clamp((a - d) / (.92 - d)); return Math.sign(x) * u ** 1.35 * (Math.abs(y) > .96 && a < .25 ? 0 : 1); }
  read(p) { const v = k => p.buttons[k]?.value || 0, steer = clamp(this.stick(p) + v(15) - v(14), -1, 1), o = { steer, gas: v(0) > .5 || v(7) > .15, brake: v(1) > .5 || v(6) > .15, drift: v(5) > .5 || v(4) > .5, item: v(2) > .5, back: v(3) > .5 || v(11) > .5, pit: v(13) > .5, cam: v(12) > .5 }; o.any = steer !== 0 || o.gas || o.drift || o.item || o.brake; return o; }
  pedal(p) { const v = k => { const x = p.buttons[k]?.value || 0; return x > .08 ? Math.min(1, x * 1.05) : 0; }; return [v(7), v(6)]; }
  buzz(p, strong, weak, ms) { if (!p || !this.rumble) return; try { p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) })?.catch?.(() => {}); } catch { /* this one cannot shake */ } }
}
