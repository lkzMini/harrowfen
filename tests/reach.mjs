/* Nothing may be out of reach: every exit, chest, person and foe, and every room on the floors. */
import fs from 'node:fs'; import assert from 'node:assert';
import { Sim } from '../web/js/sim.js'; import { buildZone } from '../web/js/world.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../web/' + f, import.meta.url))), maps = { parish: read('map.json'), fen: read('fen.json'), priory: read('priory.json') };
const S = .25;
/* everywhere a hero can walk from a start, on a grid much finer than the map */
function walkable(z, [sx, sy]) {
  const W = Math.ceil(z.W / S), H = Math.ceil(z.H / S), seen = new Uint8Array(W * H), q = [[sx / S | 0, sy / S | 0]]; seen[q[0][1] * W + q[0][0]] = 1;
  while (q.length) { const [a, b] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = a + i, v = b + j; if (u < 0 || v < 0 || u >= W || v >= H || seen[v * W + u] || z.solid((u + .5) * S, (v + .5) * S, .18)) continue; seen[v * W + u] = 1; q.push([u, v]); } }
  return (x, y, d) => { const r = Math.ceil(d / S); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const u = (x / S | 0) + i, v = (y / S | 0) + j; if (u >= 0 && v >= 0 && u < W && v < H && seen[v * W + u] && Math.hypot((u + .5) * S - x, (v + .5) * S - y) <= d) return true; } return false; };
}
const check = (z, where) => {
  const g = z.geo, ok = walkable(g, g.start);
  for (const u of g.uses) assert(ok(u.x, u.y, 1.7), `${where}: ${u.id} cannot be reached`);
  for (const e of z.ents) if (e.team === 2 || e.npc) assert(ok(e.x, e.y, 1.3), `${where}: ${e.name || e.k} at ${e.x.toFixed(1)},${e.y.toFixed(1)} cannot be reached`);
  for (const r of g.rooms || []) assert(ok(r.cx + .5, r.cy + .5, 2), `${where}: a room is closed off`);
};
let n = 0;
for (let i = 0; i < 20; i++) for (const id of ['parish', 'priory', 'fen']) { const sim = new Sim(maps, { diff: i % 2 ? 'grim' : 'normal', save: { lit: [1, 1, 1] } }); check(sim.zone(id), id); n++; }
/* floors: many worlds, and the seeds that once shut a room */
for (const seed of [...Array(40).keys(), 158, 257, 304, 373, 384, 399, 452, 488, 530]) for (let d = 1; d <= 20; d++) { check(new Sim(maps, { save: { seed, q: 13 } }).zone('crypt' + d), `seed ${seed} floor ${d}`); n++; }
for (const id of ['parish', 'priory', 'fen']) assert(buildZone(id, maps).uses.length);
console.log(`reach: ${n} zones, nothing out of reach`);
