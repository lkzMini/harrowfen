/* Two ways to reach the rules: a Sim living in this page, or a dedicated server. Both speak the same messages. */
import { Sim } from './sim.js';
const HZ = 30;
export class Local {
  constructor(maps, save, onMsg) { this.sim = new Sim(maps, { save: save.world, diff: save.world?.diff }); this.sim.join('me', save.player); this.on = onMsg; this.acc = 0; this.paused = false; this.delay = 1 / HZ; this.local = true; }
  send(m) { this.sim.cmd('me', m); if (this.paused) this.flush(); }
  flush() { this.on(this.sim.snap('me')); }
  frame(dt) { if (this.paused) return; this.acc = Math.min(this.acc + dt, .2); let n = 0; while (this.acc >= 1 / HZ) { this.acc -= 1 / HZ; this.sim.tick(1 / HZ); n++; } if (n) this.flush(); }
  export() { return { world: this.sim.save(), player: this.sim.keep(this.sim.players.get('me')) }; }
  close() {}
}
export class Remote {
  constructor(url, onMsg, onClose) { this.delay = .12; this.on = onMsg; const w = this.ws = new WebSocket(url); w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } this.on(m); }; w.onclose = e => onClose(e.reason || ''); }
  open() { return new Promise((ok, no) => { this.ws.addEventListener('open', ok, { once: true }); this.ws.addEventListener('close', () => no(Error('closed')), { once: true }); }); }
  send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  frame() {} close() { this.ws.onclose = null; this.ws.close(); }
}
