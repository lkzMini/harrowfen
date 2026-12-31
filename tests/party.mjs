/* Several people in one world: whose companion is whose, and what leaving, dying and coming back must not break. */
import fs from 'node:fs'; import assert from 'node:assert';
import { Sim, newPlayer, make } from '../web/js/sim.js'; import * as D from '../web/js/data.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../web/' + f, import.meta.url))), maps = { parish: read('map.json'), fen: read('fen.json'), priory: read('priory.json') };
const world = (o = {}) => new Sim(maps, { multi: true, companions: true, ...o }), join = (s, id, name, cls, who) => s.join(id, { ...newPlayer(name, [cls]), name, who });
const run = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.tick(.05); }, hero = (s, id) => s.act(s.players.get(id));
const bots = s => [...s.players.values()].filter(p => !p.sock), owned = s => Object.fromEntries([...s.players.values()].filter(p => p.sock).map(p => [p.id, bots(s).filter(b => b.owner === p.id).length]));
const together = s => { for (const b of bots(s)) assert.equal(b.heroes[0].z.id, hero(s, b.owner).z.id, `${b.heroes[0].name} is where its owner is`); };
const calm = s => { for (const z of s.zones.values()) z.ents = z.ents.filter(e => e.team !== 2); };
let n = 0; const test = (name, f) => { f(); n++; };

test('two people and two companions: one each, and it stays that way', () => {
  const s = world(); join(s, 'a', 'Ana', 'knight'); assert.deepEqual(owned(s), { a: 3 }); join(s, 'b', 'Beto', 'witch'); assert.deepEqual(owned(s), { a: 1, b: 1 });
  const before = bots(s).map(b => b.id + '>' + b.owner).join(); for (const b of bots(s)) assert.equal(b.heroes[0].name, `${D.CLASS[b.classes[0]].name} (${s.players.get(b.owner).name}'s)`);
  calm(s); for (let i = 0; i < 6; i++) { s.cmd('a', { t: 'move', x: 14 + i, y: 26 }); s.cmd('b', { t: 'move', x: 34 - i, y: 40 }); run(s, 4); assert.equal(bots(s).map(b => b.id + '>' + b.owner).join(), before, 'nobody changes owner'); }
  for (const b of bots(s)) { const h = b.heroes[0], o = hero(s, b.owner); assert(Math.hypot(h.x - o.x, h.y - o.y) < 4, `${h.name} walks with its owner`); }
  const names = s.snap('a').p.map(p => p[2]); assert(names.some(x => x.endsWith("(Beto's)")), 'the others see whose it is');
});
test('owners change only when somebody enters or leaves', () => {
  const s = world(); join(s, 'a', 'Ana', 'knight'); join(s, 'b', 'Beto', 'witch'); s.leave('b'); assert.deepEqual(owned(s), { a: 3 }); join(s, 'b', 'Beto', 'witch'); assert.deepEqual(owned(s), { a: 1, b: 1 });
  join(s, 'c', 'Caro', 'monk'); assert.equal(Object.values(owned(s)).reduce((a, b) => a + b), 1); s.leave('c'); assert.deepEqual(owned(s), { a: 1, b: 1 }); s.leave('a'); assert.deepEqual(owned(s), { b: 3 }); together(s); s.leave('b'); assert.equal(s.players.size, 0);
});
test('a companion crosses into other zones with its owner, and only its owner', () => {
  const s = world({ save: { q: 13, lit: [1, 1, 1], lamps: [1, 1, 1], slain: { boss: 1, prior: 1, mire: 1 } } }); join(s, 'a', 'Ana', 'knight'); join(s, 'b', 'Beto', 'witch');
  for (const to of ['priory', 'fen', 'parish', 'crypt1', 'parish']) { calm(s); const p = s.players.get('b'); s.travel(p, hero(s, 'b'), { id: 'cart', to }); assert.equal(hero(s, 'b').z.id, to); together(s); run(s, 1); together(s); assert.equal(hero(s, 'a').z.id, 'parish'); }
  /* whatever else moves a person, the companion follows */
  const h = hero(s, 'a'); s.move(h, s.zone('priory'), 31, 40); calm(s); run(s, .2); together(s);
});
test('the last one standing leaves: the fallen are not left lying there', () => {
  const s = world({ companions: false }); join(s, 'a', 'Ana', 'knight'); join(s, 'b', 'Beto', 'witch'); calm(s); const h = hero(s, 'a'); for (const id of ['a', 'b']) { s.move(hero(s, id), s.zone('priory'), 32, 50); } calm(s);
  s.die(h); run(s, 1); assert(h.down); s.leave('b'); run(s, 4); assert(!h.down && h.z.id === 'parish', 'wakes in the village');
  s.move(h, s.zone('priory'), 32, 50); join(s, 'b', 'Beto', 'witch'); calm(s); s.die(h); run(s, .2); s.cmd('b', { t: 'use', use: 'board' }); s.travel(s.players.get('b'), hero(s, 'b'), { id: 'cart', to: 'parish' }); run(s, 4); assert(!h.down, 'and when the other one walks off');
});
test('a wipe nobody saw does not hit whoever comes next', () => {
  const s = world({ companions: false }); join(s, 'a', 'Ana', 'knight'); s.move(hero(s, 'a'), s.zone('priory'), 32, 50); calm(s); s.die(hero(s, 'a')); s.leave('a'); join(s, 'b', 'Beto', 'witch'); const h = hero(s, 'b'); s.move(h, s.zone('priory'), 32, 50); calm(s); run(s, 4); assert.equal(h.z.id, 'priory');
});
test('what lies on the ground and which chests are empty follow a person who comes back', () => {
  const s = world({ companions: false }); join(s, 'x1', 'Ana', 'knight', 'ana'); join(s, 'b', 'Beto', 'witch', 'beto'); let p = s.players.get('x1'), h = hero(s, 'x1'), z = h.z; calm(s);
  s.dropLoot(z, h.x, h.y, [make('ring', 'knight', 5, 4)], p); s.dropLoot(z, h.x, h.y, [make('ring', 'knight', 1, 0)], p); s.move(h, s.zone('fen'), 6, 22); calm(s); const c = h.z.geo.uses.find(u => u.id === 'chest0'); h.x = c.x - 1; h.y = c.y; s.use(h, { use: 'chest0' }); const silver = p.silver; assert(silver > 0);
  s.leave('x1'); run(s, 700); join(s, 'x2', 'Ana', 'knight', 'ana'); p = s.players.get('x2'); h = hero(s, 'x2'); const l = s.snap('x2').l; assert.equal(l.length, 1, 'the rare one waited, the rubbish rotted'); assert.equal(s.snap('b').l.length, 0, 'and it is still private');
  s.cmd('x2', { t: 'use', loot: l[0][0] }); run(s, 8); assert.equal(p.bag.length, 1); s.move(h, s.zone('fen'), c.x - 1, c.y); calm(s); const before = p.silver; s.use(h, { use: 'chest0' }); assert.equal(p.silver, before, 'the chest stays empty');
});
test('a floor built again has whole seals, whatever an old save remembers', () => {
  const opened = {}; for (let v = 1; v < 3000; v++) for (const i of [0, 1, 2]) opened[`crypt3:${v}:seal${i}`] = 1;
  const s = world({ companions: false, save: { q: 8, opened, seed: 7 } }); join(s, 'a', 'Ana', 'knight'); const h = hero(s, 'a'); s.move(h, s.zone('crypt3'), ...s.zone('crypt3').geo.start); calm(s); const z = h.z;
  for (const u of z.geo.uses.filter(u => u.t === 'seal')) { h.x = u.x - 1; h.y = u.y; s.use(h, { use: u.id }); calm(s); } assert.equal(z.seals, z.geo.seals, 'the stairs open');
});
test('the story does not mind the order', () => {
  const s = world({ companions: false }); join(s, 'a', 'Ana', 'knight'); const p = s.players.get('a'), h = hero(s, 'a'), rat = () => s.die(s.foe(h.z, 'rat', h.x + 1, h.y, 1), h); rat(); rat(); assert.equal(s.w.kills, 0, 'rats killed before the job do not count');
  const talk = () => { s.npc(p, h.z.ents.find(e => e.act === 'halden')); h.x = p.at.x; h.y = p.at.y; s.cmd('a', { t: 'opt', i: 0 }); }; talk(); assert.equal(s.w.q, 1); for (let i = 0; i < 8; i++) rat(); assert.equal(s.w.q, 2, 'the rats come back, so nothing is lost');
  s.use(h, { use: 'fire0' }); assert(!s.w.lit[0], 'fires wait for their step'); talk(); for (let i = 0; i < 10; i++) s.die(s.foe(h.z, 'ghoul', h.x + 1, h.y, 2), h); talk(); assert.equal(s.w.q, 5);
  for (const u of h.z.geo.uses.filter(u => u.t === 'fire').reverse()) { calm(s); s.use(h, { use: u.id }); } assert.equal(s.w.q, 6);
});
console.log(`party: ${n} checks passed`);
