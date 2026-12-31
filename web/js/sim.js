/* The rules of Harrowfen. Runs headless: inside the page when playing alone, inside Node on a dedicated server.
   Clients only send wishes (cmd) and draw what snap() returns. */
import * as D from './data.js';
import { buildZone, trapState } from './world.js';
const H = Math.hypot, R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], r2 = v => Math.round(v * 100) / 100;
const { CLASS, ABIL, FOE, PET, KEYS } = D;

/* ---------- items ---------- */
export const lookOf = il => il >= 11 ? 2 : il >= 5 ? 1 : 0;
export const needLv = it => clamp(it.il - 1, 1, D.MAX_LEVEL);
export function power(it) { const t = lookOf(it.il), g = (.9 + Math.min(it.q, 4) * .05) * (1 + .04 * (it.up || 0)); return it.slot === 'weapon' ? { dmg: Math.round(D.WEAPON[it.cls][t][1] * (1 + .125 * (it.il - 1)) * g * 10) / 10 } : it.slot === 'armour' ? { arm: Math.round(D.ARMOUR[it.cls][t][1] * (1 + .13 * (it.il - 1)) * g) } : { arm: Math.round(D.MISC[it.slot][t][1] * (1 + .13 * (it.il - 1)) * g) }; }
export function make(slot, cls, il, q) {
  il = Math.max(1, Math.round(il)); const t = lookOf(il), own = slot === 'weapon' || slot === 'armour', it = { k: 'gear', slot, cls: own ? cls : '', il, q, n: (slot === 'weapon' ? D.WEAPON[cls] : slot === 'armour' ? D.ARMOUR[cls] : D.MISC[slot])[t][0], st: {}, fx: {}, up: 0 };
  let pts = Math.round((1 + il * .42) * [0, .4, .9, 1.4, 1.9, 2.1][q] + (slot === 'neck' || slot === 'ring' ? 1 + il * .3 : 0)); const main = own ? CLASS[cls].main : 0;
  while (pts-- > 0) { const a = main && R() < .5 ? main : pick(['mi', 'wi', 'vi', 'sp', 'lu']); it.st[a] = (it.st[a] || 0) + 1; }
  for (let n = q === 3 ? 1 : q === 4 ? 2 : 0; n-- > 0;) { const a = pick(D.AFFIX); it.fx[a[0]] = Math.max(it.fx[a[0]] || 0, Math.round(rnd(a[2], a[3]))); }
  it.v = Math.round((2 + il * 1.1) * (.4 + q * .45)); return it;
}
export function makeUnique(u, il) { const cls = u.cls || KEYS[0], it = make(u.slot, cls, Math.max(il, 5), 4); it.q = 5; it.n = u.n; it.u = u.id; it.fx = { ...u.fx }; it.cls = u.cls; it.v *= 3; return it; }
export function mark(it, boss) { const l = D.TRAITS[boss]; if (!l) return it; it.tr = pick(l); it.v = Math.round(it.v * 1.6); return it; }
const junk = k => ({ k: 'junk', i: k, n: D.JUNK[k][0], v: D.JUNK[k][1], q: 0 });
export const itemName = it => (it.k === 'junk' || it.q === 1 || it.q === 5 ? it.n : D.GRADE[it.q][0] + ' ' + it.n) + (it.tr ? ' ' + D.TRAIT[it.tr][0] : '') + (it.up ? ' +' + it.up : '');

/* condition: 100 new, 0 broken. Broken gear stays on and does nothing */
export const cond = it => it.d ?? 100;
export const mendCost = it => it?.k === 'gear' && cond(it) < 100 ? Math.max(1, Math.round((100 - cond(it)) / 100 * (4 + it.il * 4.5) * (1 + it.q * .6))) : 0;
/* well-made things turn aside a little of the red ground */
export const temper = it => it.q >= 4 ? 3 : it.q === 3 ? 2 : 0;
export const gearLv = c => Math.round(D.SLOTS.reduce((a, [s]) => a + (c.eq[s] && cond(c.eq[s]) > 0 ? c.eq[s].il : 0), 0) / D.SLOTS.length * 10) / 10;
/* ---------- heroes on paper ---------- */
export const xpNeed = lv => 60 + lv * 55 + lv * lv * 28;
export function newChar(cls, lv = 1) { const c = { cls, name: CLASS[cls].name, lv, xp: 0, at: { mi: 0, wi: 0, vi: 0, sp: 0, lu: 0 }, pts: 3 * (lv - 1), tp: lv - 1, tal: {}, eq: {}, v: 6 }; for (const s of ['weapon', 'armour']) { const it = make(s, cls, Math.max(1, lv - 1), 1); if (lv === 1) it.st = {}; c.eq[s] = it; } return c; }
const whole = eq => { const o = {}; for (const s in eq) if (eq[s] && cond(eq[s]) > 0) o[s] = eq[s]; return o; };
export function mods(c, eq = c.eq) {
  eq = whole(eq);
  const m = {}, add = (o, k = 1) => { for (const a in o) if (a !== 'sig') m[a] = (m[a] || 0) + o[a] * k; else (m.sig = m.sig || []).push(o.sig); };
  for (const b of CLASS[c.cls].tree) for (const t of b.t) if (c.tal[t[0]]) add(t[5], c.tal[t[0]]); for (const s in eq) if (eq[s]) { add(eq[s].fx || {}); if (eq[s].tr) m['t:' + eq[s].tr] = 1; } return m;
}
export function sheet(c, eq = c.eq) {
  eq = whole(eq);
  const K = CLASS[c.cls], m = mods(c, eq), r = { m }, g = c.lv - 1;
  for (const a in D.ATTR) { r[a] = (K.base[a] ?? 5) + (c.at[a] || 0) + (a === K.main || a === 'vi' ? g : 0); for (const s in eq) if (eq[s]) r[a] += eq[s].st[a] || 0; }
  r.wd = eq.weapon ? power(eq.weapon).dmg : 2; r.arm = 0; for (const s in eq) if (eq[s] && s !== 'weapon') r.arm += power(eq[s]).arm || 0; r.arm = Math.round(r.arm * (1 + (m.arm || 0) / 100));
  r.hp = Math.round((46 + c.lv * 8 + r.vi * 7) * (1 + (m.hp || 0) / 100)); r.dmg = r.wd * (1 + r[K.main] * .045) * (1 + (m.dmg || 0) / 100); r.crit = Math.min(60, 3 + r.lu * .8 + (m.crit || 0)); r.critd = 1.8 + (m.critd || 0) / 100;
  r.red = Math.min(75, 100 - (100 - r.arm * 2 / (r.arm * 2 + 34 + c.lv * 11) * 100) * (1 - (m.red || 0) / 100)); r.rate = K.rate / (1 + (m.haste || 0) / 100); r.dps = r.dmg / r.rate * (1 + r.crit / 100 * (r.critd - 1)); r.cdr = m.cdr || 0; r.brace = Math.min(65, (m.brace || 0) + D.SLOTS.reduce((a, [k]) => a + (eq[k] ? temper(eq[k]) : 0), 0)); r.mana = Math.round((80 + r.sp * 5) * (1 + (m.mana || 0) / 100)); r.mreg = (2.4 + r.sp * .12) * (1 + (m.mreg || 0) / 100); r.mhit = 3 + (m.mhit || 0); r.cost = Math.max(.6, 1 - (m.cost || 0) / 100); r.heal = 1 + (m.heal || 0) / 100; return r;
}
export const abilitiesOf = c => { const l = CLASS[c.cls].ab.map((id, i) => ({ id, need: D.UNLOCK[i] })); const s = (mods(c).sig || [])[0]; return l.concat({ id: s || null, need: 0 }); };
const pathIn = (c, b) => CLASS[c.cls].tree[b].t.reduce((a, t) => a + (c.tal[t[0]] || 0), 0);
export const talentState = (c, b, t) => { const has = c.tal[t[0]] || 0, sig = t[5].sig && (mods(c).sig || []).length && !has; return { has, open: pathIn(c, b) >= t[4] && has < t[3] && c.tp > 0 && !sig, spent: pathIn(c, b), sig }; };
export const costOf = (id, s) => Math.round(ABIL[id].m * s.cost);
const foeHp = L => 32 * (1 + .42 * (L - 1) + .035 * (L - 1) ** 2), foeDmg = L => 7.4 * (1 + .3 * (L - 1));
const HPN = [.5, .5, .8, 1.12, 1.44], DMN = [.8, .8, .92, 1.08, 1.22];
/* one spell on a crowd: four foes feel all of it, every further one thins it out for everybody */
const crowd = n => n <= 4 ? 1 : (4 + (n - 4) * .25) / n;
const sane = c => { if (c.v === 6) return c; const fix = f => { if (!f) return; if (f.leech) { f.mhit = 1; delete f.leech; } if (f.regen) { f.mreg = 15; delete f.regen; } }; c.at.sp ??= 0; c.tal = {}; c.tp = c.lv - 1; for (const s in c.eq) if (c.eq[s]) fix(c.eq[s].u ? null : c.eq[s].fx); c.v = 6; return c; };
const freshUnique = it => { const u = it?.u && D.UNIQUE.find(x => x.id === it.u); if (u) it.fx = { ...u.fx }; return it; };
export const bagCap = p => 12 + 8 * (p.bags - 1);
export const newPlayer = (name, classes) => ({ name, classes, chars: Object.fromEntries(classes.map(c => [c, newChar(c)])), bag: [], bags: 1, stash: [], silver: 0, mats: { iron: 0, cloth: 0, bone: 0, ash: 0, resin: 0 }, pot: { tonic: 2, might: 0, stone: 0 } });

export class Sim {
  constructor(maps, { save, diff = 'normal', multi = false, companions = false } = {}) {
    this.maps = maps; this.multi = multi; this.companions = companions; this.nid = 1; this.t = 0; this.players = new Map(); this.zones = new Map();
    this.w = Object.assign({ v: 7, diff, q: 0, kills: 0, lit: [0, 0, 0], lamps: [0, 0, 0], reach: [0, 0, 0], slain: {}, seed: R() * 1e9 | 0, pages: 0, opened: {}, deepest: 0 }, save || {}); this.stocks = {}; const W = this.w;
    /* the story grew a chapter in 0.7: old worlds are placed where their road continues */
    if (W.v < 7) { W.v = 7; const q = W.q; W.q = q >= 12 ? 13 : q === 11 ? 12 : q; if (W.slain.prior) W.lamps = [1, 1, 1]; W.reach = q >= 12 ? [5, 10, 11] : q >= 9 ? [3, 0, 0] : [0, 0, 0]; W.deepest = q >= 12 ? Math.max(15, W.deepest) : Math.min(W.deepest, 5); for (const k in W.opened) if (k.startsWith('crypt')) delete W.opened[k]; } this.D_ = D.DIFF[W.diff] || D.DIFF.normal;
  }
  /* ---------- players ---------- */
  join(pid, data) {
    const p = Object.assign({ ev: [], dirty: true, buff: {}, sock: true }, data, { id: pid, who: data.who || pid }); this.players.set(pid, p); for (const k in p.chars) { sane(p.chars[k]); for (const s in p.chars[k].eq) freshUnique(p.chars[k].eq[s]); } for (const it of [...p.bag, ...p.stash]) { freshUnique(it); if (it?.fx?.leech) { it.fx.mhit = 1; delete it.fx.leech; } } p.pot.tonic = Math.min(p.pot.tonic, this.D_.tonics); if (p.portal && ((p.portal.seed !== this.w.seed && p.portal.z.startsWith('crypt')) || p.portal.z === 'parish')) p.portal = null; const z = this.zone('parish'); p.classes.forEach((c, i) => this.spawnHero(p, c, z, i)); p.active = p.heroes[0].id;
    if (this.multi) this.say(null, `${p.name} joins as the ${CLASS[p.classes[0]].role}`); if (this.companions) this.fill(); this.banner(z, z.geo.name, p); p.zoneSeen = 0; return p;
  }
  spawnHero(p, cls, z, i) {
    const c = p.chars[cls], [x, y] = z.geo.start, e = this.ent(z, cls, x + (i % 2) * .8, y + (i >> 1) * .7, { team: 1, hero: true, c, cls, p, cds: {}, shield: 0, hot: 0, down: 0, sp: 3.1, i, wind: 0, name: this.multi && p.sock ? p.name : c.name, ward: 0 });
    (p.heroes = p.heroes || []).push(e); this.refit(e); e.hp = e.mhp; e.mp = e.mmp; return e;
  }
  leave(pid) { const p = this.players.get(pid); if (!p) return null; for (const h of p.heroes) { this.unsummon(h); this.drop1(h); } this.players.delete(pid); if (this.multi) this.say(null, `${p.name} has left`); if (this.companions) this.fill(); return this.keep(p); }
  drop1(e) { const a = e.z.ents, i = a.indexOf(e); if (i >= 0) a.splice(i, 1); for (const o of a) if (o.tgt === e) o.tgt = null; }
  unsummon(h) { for (const z of this.zones.values()) for (const e of [...z.ents]) if (e.own === h) this.drop1(e); }
  /* servers may fill empty places with companions played by the rules */
  fill() {
    const real = [...this.players.values()].filter(p => p.sock), used = new Set(real.flatMap(p => p.classes)); for (const p of [...this.players.values()]) if (!p.sock && (used.has(p.classes[0]) || !real.length)) { const k = p; this.players.delete(p.id); k.heroes.forEach(h => { this.unsummon(h); this.drop1(h); }); } if (!real.length) return;
    const lv = Math.round(real.reduce((a, p) => a + p.chars[p.classes[0]].lv, 0) / real.length); for (const c of KEYS) if (!used.has(c) && ![...this.players.values()].some(p => p.classes[0] === c)) { const p = Object.assign({ ev: [], buff: {}, sock: false, id: 'ai-' + c, owner: null }, newPlayer(CLASS[c].name, [c])); p.chars[c] = newChar(c, lv); this.autoSpend(p.chars[c]); this.players.set(p.id, p); const lead = this.act(real[0]), h = this.spawnHero(p, c, lead.z, 0); h.x = lead.x; h.y = lead.y; }
    this.share(real);
  }
  /* Every companion belongs to one person. They are dealt out evenly, and only change hands when somebody enters or leaves */
  share(real) {
    const bots = [...this.players.values()].filter(p => !p.sock), n = new Map(real.map(p => [p.id, 0])), fewest = () => [...n].sort((a, b) => a[1] - b[1]);
    for (const b of bots) if (n.has(b.owner)) n.set(b.owner, n.get(b.owner) + 1); else b.owner = null;
    for (const b of bots) if (!b.owner) { b.owner = fewest()[0][0]; n.set(b.owner, n.get(b.owner) + 1); }
    for (;;) { const l = fewest(), [lo, a] = l[0], [hi, z] = l[l.length - 1]; if (z - a < 2) break; bots.filter(b => b.owner === hi).pop().owner = lo; n.set(hi, z - 1); n.set(lo, a + 1); }
    for (const b of bots) { const h = b.heroes[0]; h.name = `${CLASS[h.cls].name} (${this.players.get(b.owner).name}'s)`; this.follow(h); }
  }
  /* a companion left in another zone joins its owner */
  follow(h) { const l = this.leaderOf(h); if (l === h || l.z === h.z) return false; this.move(h, l.z, l.x, l.y); return true; }
  /* takes a hero, and whatever that hero raised, from one zone to another */
  move(o, to, x, y) {
    const from = o.z; this.drop1(o); o.z = to; Object.assign(o, { x, y, path: [], tgt: null, goal: null, dirv: null, casting: null }); if (o.down) this.revive(o, .4); to.ents.push(o);
    for (const e of [...from.ents]) if (e.pet && e.own === o) { this.drop1(e); e.z = to; e.x = x; e.y = y; e.tgt = null; e.path = []; to.ents.push(e); }
  }
  autoSpend(c) { const K = CLASS[c.cls]; while (c.pts > 0) { c.pts--; c.at[c.pts % 2 ? 'vi' : K.main]++; } for (let g = 0; c.tp > 0 && g < 60; g++) for (let b = 0; b < 3; b++) { const t = K.tree[b].t.find(t => talentState(c, b, t).open); if (t) { c.tal[t[0]] = (c.tal[t[0]] || 0) + 1; c.tp--; break; } } }
  keep(p) { const { name, classes, chars, bag, bags, stash, silver, mats, pot, portal } = p; return { name, classes, chars, bag, bags, stash, silver, mats, pot, portal: portal || null }; }
  save() { return { ...this.w }; }
  /* ---------- zones ---------- */
  zone(id) {
    let z = this.zones.get(id); if (z) return z;
    z = { id, geo: buildZone(id, this.maps, this.w.seed), ents: [], shots: [], marks: [], loots: [], pend: [], ver: ++this.nid, boss: null }; this.zones.set(id, z); if (id.startsWith('crypt')) for (const k in this.w.opened) if (k.startsWith(id + ':')) delete this.w.opened[k];
    if (id === 'parish') this.gate(z); if (id.startsWith('crypt')) this.fillCrypt(z); else if (id === 'fen') this.fillFen(z); else if (id === 'priory') this.fillPriory(z); else this.fillParish(z); return z;
  }
  gate(z) { const open = this.w.lit.every(Boolean); for (const [x, y] of z.geo.at.gate) z.geo.block[y * z.geo.W + x] = open ? 0 : 1; for (const p of z.geo.props) if (p[0].startsWith('gate')) p[0] = open ? 'gateO' : 'gate'; z.geo.index(); }
  ent(z, k, x, y, o) { const e = { id: ++this.nid, k, x, y, z, dir: 1, an: 0, at: R() * 9, hp: 1, mhp: 1, cd: 0, path: [], stun: 0, burn: 0, slow: 0, think: R(), ...o }; z.ents.push(e); return e; }
  foe(z, k, x, y, lv, o = {}) {
    const f = FOE[k], om = z.omens || [], D_ = this.D_, ch = o.champ, deep = 1 + Math.max(0, (z.geo.depth || 0) - 15) * .07, hard = 1 + (D_.ramp || 0) * lv, hp = foeHp(lv) * f.hp * D_.hp * hard * deep * (om.includes('thick') ? 1.35 : 1) * (ch ? 3 : 1), q = om.includes('swift') ? 1.25 : 1;
    return this.ent(z, k, x, y, { team: 2, f, lv, hx: x, hy: y, hp, mhp: hp, dmg: foeDmg(lv) * f.dmg * D_.dmg * hard * deep * (ch ? 1.35 : 1), rng: f.rng, rate: f.rate / q, sp: f.sp * q * D_.sp, big: f.big, name: ch ? ch : f.n, ...o });
  }
  scatter(z, k, n, x, y, r, lv, o = {}) { if (n > 1) n += this.D_.pack; for (let i = 0, t = 0; i < n && t < 300; t++) { const a = x + rnd(-r, r), b = y + rnd(-r, r); if (z.geo.solid(a, b, .35)) continue; const champ = !o.tag && R() < this.D_.champ + ((z.omens || []).includes('grim') ? .07 : 0) && lv > 2 ? pick(['Old Hob', 'The Beadle', 'Cold Margery', 'Gristle', 'The Unpaid', 'Long Wat', 'Sallow Ann', 'The Ninth']) : 0; this.foe(z, k, a, b, lv, champ ? { ...o, champ } : o); i++; } }
  npcAt(z, k, [x, y], name, act, dir = 1) { for (let i = 0; i < 40 && z.geo.solid(x, y, .3); i++) { x += rnd(-.4, .4); y += rnd(-.4, .4); } this.ent(z, k, x, y, { team: 0, name, act, npc: 1, dir }); }
  fillParish(z) {
    const A = z.geo.at, W = this.w; for (const [act, k, name, dir] of [['halden', 'folk1', 'Reeve Halden', 1], ['marta', 'folk2', 'Marta the Pedlar', 0], ['pell', 'lady', 'Pell, Rings and Pendants', 0], ['hesper', 'folk4', 'Hesper the Ragpicker', 0], ['gorm', 'folk3', 'Gorm the Smith', 2], ['aldous', 'elder', 'Aldous the Apothecary', 2], ['aske', 'folk2', 'Widow Aske', 0], ['colm', 'priest', 'Brother Colm', 1], ['berta', 'cook', 'Bertram the Innkeeper', 1], ['carter', 'farmer', 'Bram the Carter', 2], ['ysolde', 'watch', 'Captain Ysolde', 2], ['nan', 'nun', 'Old Nan', 1]]) this.npcAt(z, k, A[act], name, act, dir);
    for (const [name, k, spots, lines] of D.TOWNSFOLK) this.ent(z, k, ...spots[0], { team: 0, name, sim: 1, spots, lines, sp: /child|girl/.test(k) ? 2.6 : rnd(1.2, 1.7), think: rnd(1, 9) });
    for (const [x, y] of [[21, 38.6], [30.6, 36.8]]) this.ent(z, 'dog', x, y, { team: 0, name: 0, sim: 1, spots: [[x, y], [x + 4, y - 3], [x - 3, y - 5], [24, 36]], lines: ['Woof.'], sp: 2.4, think: rnd(1, 6) });
    for (const [x, y] of A.rats) this.scatter(z, 'rat', 5, x, y, 2, 1); A.ghouls.forEach(([x, y], i) => this.scatter(z, 'ghoul', 4, x, y, 2.6, 2 + (i > 1))); this.scatter(z, 'spit', 1, 62, 24, 2, 3); this.scatter(z, 'hound', 2, 58, 38, 2.5, 3); this.scatter(z, 'hound', 2, 66, 35, 2.5, 3);
    z.geo.uses.filter(u => u.t === 'fire').forEach(({ x, y, i }) => { if (W.lit[i]) return; const s = i === 1 ? -2 : 2; this.scatter(z, 'bones', 2 + (i > 0), x, y + s, 2.2, 3 + (i > 0), { tag: 'fire' + i }); if (i) this.scatter(z, 'cult', i, x - 1, y + s, 2.4, 4, { tag: 'fire' + i }); if (i) this.scatter(z, i > 1 ? 'ash' : 'hound', 1 + (i < 2), x + 1, y + s, 2, 4, { tag: 'fire' + i }); });
    if (!W.slain.boss) z.boss = this.foe(z, 'boss', ...A.boss, 5);
  }
  fillPriory(z) {
    const A = z.geo.at; this.npcAt(z, 'nun', A.wen, 'Sister Wen', 'wen'); A.packs.forEach(([x, y, k, n], i) => this.scatter(z, k, n, x, y, 2.2, i < 3 ? 9 : 10, i > 2 && i < 12 && !this.w.lamps[i < 6 ? 0 : i < 9 ? 1 : 2] ? { tag: 'lamp' + (i < 6 ? 0 : i < 9 ? 1 : 2) } : {})); if (this.w.lamps.every(Boolean) && !this.w.slain.prior) this.wake(z);
  }
  wake(z) { z.boss = this.foe(z, 'prior', ...z.geo.at.boss, 11); }
  fillFen(z) {
    this.npcAt(z, 'folk4', [8.6, 21], 'Lorn the Ferryman', 'lorn');
    this.scatter(z, 'drowned', 5, 19, 13, 3.4, 14); this.scatter(z, 'hound', 6, 20, 31, 3.6, 14); this.scatter(z, 'drowned', 4, 31, 22, 4, 15); this.scatter(z, 'wraith', 4, 33, 22, 4, 15); this.scatter(z, 'cult', 2, 34, 9, 2.8, 15); this.scatter(z, 'rime', 2, 34, 9, 2.8, 15); this.scatter(z, 'spit', 3, 20, 31, 3, 14); this.scatter(z, 'bloat', 2, 31, 22, 3, 15); this.scatter(z, 'charger', 1, 36, 35, 2, 15); this.scatter(z, 'wraith', 3, 35, 35, 3, 15); this.scatter(z, 'hound', 4, 36, 35, 3, 15); this.scatter(z, 'drowned', 4, 44.5, 21, 2, 15);
    if (!this.w.slain.mire) z.boss = this.foe(z, 'mire', 51, 21, 16);
  }
  fillCrypt(z) {
    const g = z.geo, d = g.depth, lv = D.floorLv(d), ch = D.chapterOf(d), k5 = (d - 1) % 5, sets = [
      [['bones', 'bones', 'cult'], ['hound', 'hound', 'hound'], ['bones', 'spit', 'ghoul'], ['ghoul', 'bloat', 'ghoul'], ...(k5 > 1 ? [['charger', 'bones', 'cult'], ['bloat', 'bones', 'ash']] : [])],
      [['wraith', 'wraith', 'rime'], ['charger', 'cult', 'bones'], ['hound', 'hound', 'spit'], ['ash', 'ash', 'bones'], ['bloat', 'cult', 'ash'], ...(k5 > 1 ? [['charger', 'rime', 'ash', 'wraith']] : [])],
      [['drowned', 'drowned', 'spit'], ['drowned', 'hound', 'hound'], ['wraith', 'rime', 'rime'], ['bloat', 'bloat', 'drowned'], ['charger', 'spit', 'drowned', 'cult']],
      [['charger', 'rime', 'cult', 'bones'], ['wraith', 'wraith', 'hound', 'rime'], ['bloat', 'bloat', 'ghoul', 'spit'], ['ash', 'ash', 'bones', 'charger'], ['drowned', 'spit', 'hound', 'hound'], ['cult', 'rime', 'ash', 'wraith']]][ch];
    z.omens = Object.keys(D.OMEN).sort(() => R() - .5).slice(0, (this.w.diff === 'grim' ? 1 : 0) + (d > 5) + (d > 20)); z.seals = 0;
    if (g.boss) { const r = g.goal; z.boss = this.foe(z, D.CHAPTERS[ch]?.guard || ['boss', 'mire', 'prior', 'warden', 'bell', 'tallow'][(d / 5 | 0) % 6], r.cx + .5, r.cy + .5, lv + (d > 15 ? 1 : 0)); }
    g.rooms.forEach((r, i) => { if (r === g.room0 || (g.boss && r === g.goal)) return; const set = pick(sets), n = clamp(Math.round(r.w * r.h / 17), 3, 6) + this.D_.pack; if (r.seal === undefined && i % 5 === 4) { r.ambush = set; return; } for (let k = 0; k < n; k++) this.scatter(z, set[k % set.length], 1, r.cx, r.cy, Math.min(r.w, r.h) / 2 - .8, lv); if (r.seal !== undefined) this.foe(z, d > 1 ? 'charger' : 'bones', r.cx + 1, r.cy + .5, lv, { champ: pick(['The Wax Warden', 'The Candle Ward', 'Keeper of Seals']) }); });
    /* walkers go from room to room, so the corridors are never quite safe */
    const l = g.rooms.filter(r => r !== g.room0 && !(g.boss && r === g.goal)); for (let i = 0; i < 2 + Math.min(3, d >> 1); i++) { const a = pick(l), b = pick(l); if (a === b) continue; const set = pick(sets).slice(0, 2); for (const k of set) this.foe(z, k, a.cx + rnd(0, 1), a.cy + rnd(0, 1), lv, { beat: [[a.cx + .5, a.cy + .5], [b.cx + .5, b.cy + .5]] }); }
  }
  /* ---------- messages ---------- */
  inZone(z) { return [...this.players.values()].filter(p => p.sock && p.heroes && this.act(p)?.z === z); }
  act(p) { return p.heroes.find(h => h.id === p.active) || p.heroes[0]; }
  ev(z, ...e) { for (const p of this.inZone(z)) if (p.ev.length < 400) p.ev.push(e); }
  say(p, s, c = 'sys', who) { for (const q of p ? [p] : this.players.values()) if (q.sock) q.ev.push(['log', s, c, who || '']); }
  banner(z, s, p) { if (p) p.ev.push(['banner', s]); else this.ev(z, 'banner', s); }
  num(e, s, c) { this.ev(e.z, 'num', r2(e.x), r2(e.y), e.big ? 130 : 66, String(s), c); }
  ring(z, x, y, r, c, d = .5) { this.ev(z, 'ring', r2(x), r2(y), r, c, d); }
  snd(z, n, x, y) { this.ev(z, 'snd', n, r2(x), r2(y)); }
  talk(z, key) { for (const [cls, s] of D.BANTER[key] || []) { const h = z.ents.find(e => e.hero && e.cls === cls && !e.down); if (h) this.ev(z, 'say', h.id, s, h.name, 'party'); } }
  /* ---------- fighting ---------- */
  refit(h) { const f = h.mhp > 1 ? h.hp / h.mhp : 1, s = sheet(h.c); h.s = s; h.m = s.m; h.mhp = s.hp; h.hp = h.down ? 0 : clamp(s.hp * f, 1, s.hp); h.mmp = s.mana; h.mp = Math.min(h.mp ?? s.mana, s.mana); const e = h.c.eq; h.look = h.cls + (e.armour ? lookOf(e.armour.il) : 0) + (e.weapon ? lookOf(e.weapon.il) : 0); h.p.dirty = true; }
  live(z, t) { return z.ents.filter(e => e.team === t && e.hp > 0 && !e.down); }
  foes(z, x, y, r) { return z.ents.filter(e => e.team === 2 && e.hp > 0 && H(e.x - x, e.y - y) < r + (e.big ? .9 : 0)); }
  heads(z) { let n = 0; for (const e of z.ents) if (e.hero) n++; return clamp(n, 1, 4); }
  hurt(e, v, src, o = {}) {
    if (e.hp <= 0 || e.down) return 0; const z = e.z; let cr = false; if (o.doom) return this.doom(e, src);
    if (src && src.team === 1 && src.s && !o.flat) { cr = R() * 100 < src.s.crit; if (cr) v *= src.s.critd; }
    if (e.team === 2) { v /= HPN[this.heads(z)] * (e.big ? [.52, .52, .8, 1, 1][this.heads(z)] : 1); const own = src && (src.hero ? src : src.own); if (own) { v *= Math.max(.25, 1 - .065 * Math.max(0, e.lv - own.c.lv)); if (own.m?.['t:cull'] && src.hero && e.hp < e.mhp / 3) v *= 1 + D.TRAIT.cull[2] / 100; } if (e.curse > 0) v *= 1.25; if (e.guard) v *= .5; }
    else { { const n = this.heads(z), l = src?.lv || 9; v *= DMN[n] * (n < 3 ? Math.min(src?.big && n < 2 ? .62 : 1, (n < 2 ? src?.big ? .36 : .56 : src?.big ? .6 : .74) + .06 * l) : 1); } if (src && src.curse > 0) v *= .75; { const c = (e.hero ? e : e.own)?.c; if (c && src?.lv > c.lv) v *= 1 + .08 * (src.lv - c.lv); } if (e.hero && e.m['t:flame'] && !o.dot && this.t > (e.flameT || 0)) { e.flameT = this.t + D.TRAIT.flame[2]; this.num(e, 'the flame takes it', '#ffb050'); return 0; } if (e.cls === 'knight' && src && !o.flat && !o.dot) v *= .75; if (e.m?.['t:ward'] && z.ents.some(f => f.team === 2 && f.hp > 0 && H(f.x - e.x, f.y - e.y) < 2.4)) v *= 1 - D.TRAIT.ward[2] / 100; if (e.s) v *= 1 - e.s.red / 100; if (e.shield > 0) v *= .4; if (e.rampart > 0) v *= .5; if (e.p?.buff.stone > this.t && e.hero) v *= .8; if (e.pet) v *= .8; if (e.ward > 0) { const a = Math.min(e.ward, v); e.ward -= a; v -= a; if (v < 1) { this.num(e, 'warded', '#d8b060'); return 0; } } }
    v *= rnd(.9, 1.1); const real = Math.max(1, v); e.hp -= real; const shown = Math.max(1, Math.round(real * (e.team === 2 ? HPN[this.heads(z)] : 1)));
    if (!o.quiet || cr) this.num(e, cr ? shown + '!' : shown, e.team === 1 ? '#e05a40' : cr ? '#f0b040' : '#e8dcc0'); if (!o.quiet) this.snd(z, e.team === 1 ? 'ouch' : 'hit', e.x, e.y);
    if (e.sleep) { e.sleep = 0; e.stun = 0; }
    if (e.team === 2) {
      const who = src && (src.pet || src.hero) ? src : null; if (!e.tgt && who && !e.f.still) { e.tgt = who; for (const a of this.foes(z, e.x, e.y, 4)) if (!a.tgt && !a.big && !a.f.still) a.tgt = who; } if (who && !e.lock && e.shun !== who && !e.f.still && (who.k === 'golem' || (who.cls === 'knight' && R() < .5) || R() < .08)) e.tgt = who;
      if (src?.hero && !src.down && !o.flat && src.m.ignite && R() * 100 < src.m.ignite) this.ignite(e, src, 4);
    } else if (src && src.team === 2) { if ((z.omens || []).includes('leech')) src.hp = Math.min(src.mhp, src.hp + real * .5); if (src.f?.drain) src.hp = Math.min(src.mhp, src.hp + real * src.f.drain); if (src.f?.slow) e.slow = Math.max(e.slow, 1.2); if (!o.flat) this.afflict(e, src); if (e.hero) { e.struck = this.t; if (e.m['t:wick'] && !o.flat && R() * 100 < D.TRAIT.wick[2]) this.ignite(src, e, 4); if (e.m['t:tide'] && !o.flat && R() * 100 < D.TRAIT.tide[2]) { this.ring(z, e.x, e.y, 2.4, '#5a8a80'); for (const f of this.foes(z, e.x, e.y, 2.4)) if (!f.big) { this.shove(f, e, 2); f.stun = Math.max(f.stun, .8); } } } if (e.m?.thorns && !o.flat) this.hurt(src, real * e.m.thorns / 100 * 3, e, { flat: 1, quiet: 1 }); }
    if (e.hp <= 0) { if (e.hero && e.m.wind && e.wind <= this.t) { e.wind = this.t + e.m.wind; e.hp = e.mhp / 3; this.ring(z, e.x, e.y, 1.4, '#e8dcc0', .8); this.num(e, 'Not yet', '#e8dcc0'); } else this.die(e, src); } return shown;
  }
  /* red ground: the same for one hero or four. Only what the victim wears, learned or raised in time counts */
  doom(e, src) {
    if (e.hp <= 0 || e.down) return 0; if (e.pet) { e.hp = 0; this.die(e, src); return 0; } let v = D.DOOM(src?.lv || 5) * this.D_.mark * rnd(.97, 1.03) * (1 - e.s.red / 100) * (1 - e.s.brace / 100); if (e.shield > 0) v *= .4; if (e.rampart > 0) v *= .5; if (e.p.buff.stone > this.t) v *= .8; if (e.ward > 0) { const a = Math.min(e.ward, v); e.ward -= a; v -= a; }
    e.hp -= v; this.num(e, Math.round(v) + '!', '#ff3a20'); this.snd(e.z, 'ouch', e.x, e.y); if (e.hp > 0) { this.num(e, 'Barely', '#e8dcc0'); return v; } if (e.m.wind && e.wind <= this.t) { e.wind = this.t + e.m.wind; e.hp = e.mhp / 3; this.num(e, 'Not yet', '#e8dcc0'); } else this.die(e, src); return v;
  }
  /* every death tears at what the hero wears */
  wear(h) { if (!h.p.sock) return; const c = h.c; let broke = [], low = 0; for (const s in c.eq) { const it = c.eq[s]; if (!it || cond(it) <= 0) continue; it.d = Math.max(0, Math.round(cond(it) - this.D_.wear * rnd(.8, 1.2))); if (!it.d) broke.push(itemName(it)); else if (it.d <= 30) low++; } if (broke.length) { this.say(h.p, `Broken on ${h.name}: ${broke.join(', ')}. A smith can mend it`, 'bad'); h.p.ev.push(['snd', 'forge']); } else if (low) this.say(h.p, `${h.name}'s gear is close to breaking`, 'bad'); this.refit(h); }
  mend(p) { const l = [...p.classes.flatMap(k => Object.values(p.chars[k].eq)), ...p.bag].filter(mendCost), cost = l.reduce((a, it) => a + mendCost(it), 0); return { l, cost }; }
  mendRow(p) { const { l, cost } = this.mend(p); if (!cost) return []; const pay = Math.min(cost, p.silver), part = pay / cost; return [[part < 1 ? 'Mend what you can pay for' : 'Mend everything', 'mend', pay, `${l.length} worn or broken ${l.length > 1 ? 'pieces' : 'piece'}${part < 1 ? `. The full work costs ${cost}` : ''}`, null, () => { for (const it of l) it.d = Math.min(100, Math.max(cond(it) + Math.ceil((100 - cond(it)) * part), 20)); for (const h of p.heroes) this.refit(h); p.ev.push(['snd', 'forge']); }]]; }
  /* burns and poison eat health; cold slows, and freezes what is already slow */
  afflict(e, src) { const f = src.f; if (!f || !e.hero) return; if (f.dot) { const [kind, k, d] = f.dot; e.dot = { kind, v: src.dmg * k, t: d, n: 1 }; } if (f.freeze) { if (e.slow > 0 && !(e.thaw > this.t)) { e.stun = Math.max(e.stun, 1.3); e.ice = 1.3; e.thaw = this.t + 6; this.num(e, 'Frozen', '#a8d8f0'); } e.slow = Math.max(e.slow, 2.6); } }
  shove(f, from, d) { const a = Math.atan2(f.y - from.y, f.x - from.x); for (let i = 0; i < 10; i++) { const x = f.x + Math.cos(a) * d / 10, y = f.y + Math.sin(a) * d / 10; if (f.z.geo.solid(x, y)) break; f.x = x; f.y = y; } f.path = []; }
  ignite(e, src, d) { e.burn = Math.max(e.burn, d * (1 + (src.m?.burn || 0) / 100)); e.burnV = src.s.dmg * .26; e.burnBy = src; }
  heal(e, v, by) { if (e.down || e.hp <= 0) return; if (e.dot?.kind === 'poison') v *= .6; v = Math.min(v * (by?.s?.heal || 1) * this.D_.heal, e.mhp - e.hp); if (v >= 1) { e.hp += v; this.num(e, '+' + Math.round(v), '#8cc070'); } }
  die(e, src) {
    const z = e.z; if (e.f?.bomb && !e.blown) { e.blown = 1; z.marks.push({ x: e.x, y: e.y, r: 1.9, t: 0, d: .75, v: e.dmg, kind: 'blast', src: e }); } e.hp = 0; e.an = 3; e.at = 0; e.path = []; e.dead = 0; e.tgt = null;
    if (e.hero) { e.down = 1; e.dt = 0; this.say(null, e.name + ' has fallen', 'bad'); this.snd(z, 'fall', e.x, e.y); this.wear(e); if (!z.ents.some(h => h.hero && !h.down)) z.wipe = 2.4; else for (const p of this.players.values()) if (!this.multi && p.active === e.id) { const o = p.heroes.find(h => !h.down); if (o) p.active = o.id; } return; }
    if (e.pet) { this.ring(z, e.x, e.y, .7, '#58c890'); return; } if (e.f.still) return;
    const h = src && (src.hero ? src : src.own); if (h?.m?.raise && R() * 100 < h.m.raise && !e.big) this.summon(h, 'thrall', e.x, e.y, 14, true);
    if ((z.omens || []).includes('spite')) z.marks.push({ x: e.x, y: e.y, r: 1.5, t: 0, d: 1.1, v: e.dmg * 1.6, kind: 'blast' });
    const L = e.lv, W = this.w, n = Math.max(1, this.heads(z));
    for (const p of this.players.values()) { if (!p.sock) { for (const o of p.heroes) if (o.z === z) this.foeXp(o, e); continue; } if (!p.heroes.some(o => o.z === z)) continue; const s = Math.round((1 + L * .22) * (e.big ? 14 : e.champ ? 4 : 1) * rnd(.7, 1.3)); p.silver += s; p.dirty = true; if (this.act(p).z === z) p.ev.push(['num', r2(e.x), r2(e.y), 60, '+' + s + ' silver', '#d0d0c8']); for (const o of p.heroes) if (o.z === z) this.foeXp(o, e); this.spoils(p, e, z); } void n;
    const Q = D.QUEST[W.q]; if (Q[3] === e.k) { W.kills++; if (W.kills >= Q[2]) { W.kills = 0; W.q++; this.say(null, D.QUEST[W.q][1]); this.ev(z, 'snd', 'quest'); } }
    if (e.big) this.bossDown(z, e);
  }
  bossDown(z, e) {
    z.boss = null; z.marks = []; for (const o of this.live(z, 2)) if (o.tag === 'add' || o.f.still) this.die(o); this.banner(z, e.f.n + ' is buried'); this.snd(z, 'win'); const W = this.w; if (z.geo.depth > 15) { this.page(z); return; }
    const first = !W.slain[e.k]; W.slain[e.k] = 1; if (first) this.page(z); this.talk(z, { boss: 'sexton_end', prior: 'prior_end', mire: 'mire_end' }[e.k]); if (e.k === 'boss' && W.q <= 6) W.q = 7; if (e.k === 'prior' && W.q === 8) W.q = 9; if (e.k === 'tallow' && W.q === 10) { W.q = 11; this.say(null, "The abbot's key. The west road will open for you"); } if (e.k === 'mire' && W.q === 11) W.q = 12; this.dirtyAll();
  }
  dirtyAll() { for (const p of this.players.values()) p.dirty = true; }
  page(z) { if (this.w.pages < D.PAGES.length) { this.w.pages++; this.say(null, `A page of the ledger: ${D.PAGES[this.w.pages - 1][0]} (J)`); this.snd(z, 'page'); this.dirtyAll(); } }
  /* three levels under the hero teach a third, five teach nothing */
  foeXp(h, e) { const d = h.c.lv - e.lv; if (d >= 5) return; this.gainXp(h, (9 + 4 * e.lv) * e.f.xp * (e.champ ? 3 : 1) * (d >= 3 ? .33 : d === 2 ? .7 : 1)); }
  gainXp(h, x) { const c = h.c; if (c.lv >= D.MAX_LEVEL) return; c.xp += Math.round(x); let up = false; while (c.lv < D.MAX_LEVEL && c.xp >= xpNeed(c.lv)) { c.xp -= xpNeed(c.lv); c.lv++; c.pts += 3; c.tp++; up = true; const u = D.UNLOCK.indexOf(c.lv); if (u >= 0) this.say(h.p, `${h.name} learns ${ABIL[CLASS[c.cls].ab[u]].n}`); } if (up) { if (!h.p.sock) this.autoSpend(c); this.refit(h); if (!h.down) { h.mp = h.mmp; if (!h.z.fight) h.hp = h.mhp; } this.ring(h.z, h.x, h.y, 1.4, '#d8b45a', .9); this.snd(h.z, 'level', h.x, h.y); this.say(this.multi ? null : h.p, `${h.name} reaches level ${c.lv}`); } h.p.dirty = true; }
  spoils(p, e, z) {
    /* the open country gives silver, scraps and, from its captains, a weapon, a pendant or a ring. Everything that covers the body waits on the floors */
    const deep = !!z.geo.depth, SL = deep ? D.FLOOR_SLOTS : D.STORY_SLOTS, bonus = this.D_.loot + ((z.omens || []).includes('grim') ? .1 : 0) + (e.champ ? .3 : 0) + (z.geo.depth > 15 ? .06 : 0), rq = b => { const r = R() + b; return r > 1.12 ? 4 : r > .93 ? 3 : r > .68 ? 2 : r > .25 ? 1 : 0; }, out = [], any = (b = 0, min = 0) => out.push(make(pick(SL), pick(R() < .8 ? p.classes : KEYS), e.lv + pick([-1, 0, 0, 1]), Math.max(min, rq(b))));
    const uni = from => { const l = D.UNIQUE.filter(u => (u.from === from || u.from === 'any') && (!u.cls || p.classes.includes(u.cls)) && (deep || D.STORY_SLOTS.includes(u.slot))); if (l.length) out.push(makeUnique(pick(l), e.lv)); };
    if (e.big) { const own = q => mark(make(pick(SL), pick(p.classes), e.lv + 1, q || (R() < .3 ? 4 : 3)), e.k); out.push(own()); if (deep) out.push(own(), make(pick(['armour', 'hands', 'feet']), pick(p.classes), e.lv, 3)); if (R() < (this.w.diff === 'grim' ? .55 : .34)) uni(e.f.from); this.mat(p, 'ash', 2); this.mat(p, 'resin', 1 + (R() * 2 | 0)); }
    else { const k = e.k; if (deep ? R() < .2 + (e.champ ? .8 : 0) : e.champ && R() < .5) any(bonus); if (deep && e.champ && R() < .5) any(bonus); if (deep && R() < (e.champ ? .07 : .004)) uni('crypt'); if (R() < .25) { if (k === 'rat') out.push(junk('tail')); else if (k === 'ghoul' || k === 'hound') out.push(junk('teeth')); else if (k === 'bones') out.push(junk('bonepile')); }
      if (R() < .3) this.mat(p, { rat: 'cloth', ghoul: 'cloth', bones: pick(['bone', 'iron']), cult: pick(['cloth', 'ash']), ash: 'ash', wraith: 'cloth', hound: 'bone', drowned: pick(['resin', 'iron']) }[k] || 'iron', 1 + (e.champ ? 3 : 0)); if (R() < .035 && p.pot.tonic < this.D_.tonics) { p.pot.tonic++; this.say(p, 'Found a tonic'); p.ev.push(['got', 'Red Tonic', -1]); } }
    if (out.length) this.dropLoot(z, e.x, e.y, out, p);
  }
  mat(p, k, n) { p.mats[k] += n; p.dirty = true; this.say(p, `${n} ${D.MATS[k][0]}`, 'dim'); p.ev.push(['got', `${n} ${D.MATS[k][0]}`, -1]); }
  dropLoot(z, x, y, items, p) { let a = x + rnd(-.3, .3), b = y + rnd(-.3, .3); if (z.geo.solid(a, b, .1)) { a = x; b = y; } z.loots.push({ id: ++this.nid, x: a, y: b, items, p: p.who, t: this.t }); if (items.some(i => i.q === 5)) this.ev(z, 'snd', 'unique'); }
  stow(p, it) { if (p.bag.length >= bagCap(p)) return false; p.bag.push(it); p.dirty = true; return true; }
  give(p, it) { if (this.stow(p, it)) { this.say(p, 'Received: ' + itemName(it)); p.ev.push(['got', itemName(it), it.q]); } else { const h = this.act(p); this.dropLoot(h.z, h.x, h.y, [it], p); this.say(p, `Your bags are full. ${itemName(it)} lies at your feet`, 'bad'); } }
  take(p, l, z) { while (l.items.length) { const it = l.items[0]; if (!this.stow(p, it)) { this.say(p, 'Your bags are full', 'bad'); return; } l.items.shift(); this.say(p, 'Looted: ' + itemName(it), 'q' + it.q); p.ev.push(['got', itemName(it), it.q]); } z.loots = z.loots.filter(o => o !== l); p.ev.push(['snd', 'loot']); }
  /* ---------- abilities ---------- */
  face(e, x, y) { e.dir = (Math.round(Math.atan2(y - e.y, x - e.x) / (Math.PI / 4)) + 8) % 8; }
  shoot(a, b, v, c, o = {}) { a.z.shots.push({ id: ++this.nid, x: a.x, y: a.y, z: a.k === 'imp' ? 26 : 44, b, v, c, src: a, ...o }); }
  /* a straight shot: it goes where the target was heading, not where it is */
  aim(a, b, v, c, turn = 0, sp = 6.4) { const d = H(b.x - a.x, b.y - a.y), k = Math.min(.55, d / sp * .5) * R(), g = Math.atan2(b.y + (b.vy || 0) * k - a.y, b.x + (b.vx || 0) * k - a.x) + turn; a.z.shots.push({ id: ++this.nid, x: a.x, y: a.y, z: 34, v, c, src: a, big: 1, vx: Math.cos(g) * sp, vy: Math.sin(g) * sp, life: 1.9 }); }
  summon(h, k, x, y, life, silent) {
    const P = PET[k], z = h.z, s = h.s, m = h.m; if (z.geo.solid(x, y, .2)) { x = h.x; y = h.y; } const mine = z.ents.filter(e => e.own === h && e.k === k && e.hp > 0), cap = k === 'thrall' ? (life ? 9 : 2 + (m.bones || 0)) : k === 'imp' ? 2 : 1; if (mine.length >= cap) { const o = mine.sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; this.drop1(o); }
    const hp = h.mhp * P.hp * (1 + (m.peth || 0) / 100), e = this.ent(z, k, x, y, { team: 1, pet: true, own: h, P, hp, mhp: hp, dmg: s.dmg * P.dmg * (1 + (m[P.kind] || 0) / 100), rng: P.rng, rate: P.rate, sp: P.sp, life: life || 0, name: P.n }); this.ring(z, x, y, .9, '#58c890'); if (!silent) this.snd(z, 'raise', x, y); return e;
  }
  curse(h, e, mul = 1) { const d = 8 * (1 + (h.m.curse || 0) / 100); e.curse = Math.max(e.curse || 0, d); e.rotV = h.s.dmg * .24 * mul; e.rotBy = h; if (!e.tgt && !e.f.still) e.tgt = h; }
  power(h, id) { return 1 + (h.m['pw:' + id] || 0) / 100; }
  cast(h, i, tid) {
    const A = abilitiesOf(h.c)[i]; if (!A || !A.id || h.down || h.stun > 0 || h.gcd > 0) return false; const id = A.id, B = ABIL[id], z = h.z; if (h.c.lv < A.need) { if (h.p.active === h.id) h.p.ev.push(['num', r2(h.x), r2(h.y), 66, 'Learned at level ' + A.need, '#b0a080']); return false; } if ((h.cds[id] || 0) > 0) return false;
    const cost = costOf(id, h.s); if (h.mp < cost) { if (h.p.active === h.id && h.byHand) h.p.ev.push(['num', r2(h.x), r2(h.y), 66, 'Not enough mana', '#7a9ad0']); return false; } if (h.casting && h.casting.id !== '!done') return false;
    const RANGE = 7.5, ally = tid ? z.ents.find(e => e.id === tid && e.hero && !e.down) : null;
    let t = tid ? z.ents.find(e => e.id === tid && e.team === 2 && e.hp > 0) : null; if (!t) t = h.tgt?.hp > 0 && h.tgt.team === 2 ? h.tgt : null; if (!t || H(t.x - h.x, t.y - h.y) > 9 || !z.geo.sees(h.x, h.y, t.x, t.y)) t = this.foes(z, h.x, h.y, 8).filter(e => z.geo.sees(h.x, h.y, e.x, e.y)).sort((a, b) => H(a.x - h.x, a.y - h.y) - H(b.x - h.x, b.y - h.y))[0];
    const s = h.s, p = s.dmg * this.power(h, id), near = r => this.foes(z, h.x, h.y, r), snd = n => this.snd(z, n, h.x, h.y); if (B.aim && !t) { if (h.p.active === h.id) h.p.ev.push(['num', r2(h.x), r2(h.y), 66, 'No target', '#b0a080']); return false; } if (B.aim) this.face(h, t.x, t.y);
    const mates = () => z.ents.filter(e => e.hero && !e.down && (e === h || (H(e.x - h.x, e.y - h.y) < RANGE && z.geo.sees(h.x, h.y, e.x, e.y)))); let ok = true;
    const all = (l, v, f) => { const k = crowd(l.length); let n = 0; for (const e of l) { n += this.hurt(e, v * k, h); if (f) f(e, k); } return n; }, no = t => { if (h.p.active === h.id && h.byHand) h.p.ev.push(['num', r2(h.x), r2(h.y), 66, t, '#b0a080']); ok = false; };
    switch (id) {
      case 'd1': this.ring(z, h.x, h.y, 2.6, '#b0a080'); this.ev(z, 'shake', 6); snd('slam'); all(near(2.6), p * 1.5, e => { e.stun = Math.max(e.stun, e.big ? .2 : 1.4); }); break;
      case 'd2': h.shield = 6; snd('guard'); break;
      case 'd3': this.ring(z, h.x, h.y, 6, '#8a8680', .6); snd('chain'); for (const e of near(6)) { if (e.f.still) continue; e.tgt = e.lock = h; e.shun = null; e.chase = 0; h.act = this.t; if (e.big) continue; for (let n = 0; n < 40 && H(e.x - h.x, e.y - h.y) > 1.1; n++) { const x = e.x + (h.x - e.x) * .08, y = e.y + (h.y - e.y) * .08; if (z.geo.solid(x, y)) break; e.x = x; e.y = y; } e.slow = 2; } break;
      case 'd4': if (!t || H(t.x - h.x, t.y - h.y) > 2.4 + (t.big ? .9 : 0)) { ok = false; break; } this.face(h, t.x, t.y); this.hurt(t, p * 3, h); h.mp = Math.min(h.mmp, h.mp + 12); this.ring(z, t.x, t.y, 1, '#e0c070'); snd('slam'); break;
      case 'sd1': for (const e of mates()) { e.rampart = 6; this.ring(z, e.x, e.y, 1, '#a0a4a8', .7); } snd('guard'); break;
      case 'sd2': h.pyre = 8; this.ring(z, h.x, h.y, 1.4, '#e06a20', .7); snd('fire'); break;
      case 'sd3': z.marks.push({ x: h.x, y: h.y, r: 3.2, t: 0, d: 8, kind: 'holy', by: h, v: p * .9, tick: 0 }); snd('bless'); break;
      case 'l1': this.ring(z, t.x, t.y, 2.3, '#e06a20'); this.ev(z, 'burst', r2(t.x), r2(t.y), '#ff9a30', 22); snd('fire'); all(this.foes(z, t.x, t.y, 2.3), p * 1.6); break;
      case 'l2': this.shoot(h, t, p * 2.7, '#9a50e0', { fire: 4, big: 1 }); snd('bolt'); break;
      case 'l3': this.ring(z, h.x, h.y, 3.6, '#8fb0c0'); snd('ice'); all(near(3.6), p * .7, (e, k) => { if (e.big) e.slow = 2; else { e.stun = .6 + 2 * k; e.ice = e.stun; } }); break;
      case 'l4': { let a = h, cur = t; const hit = new Set(), pts = [[r2(h.x), r2(h.y)]]; for (let n = 0; n < 4 && cur; n++) { hit.add(cur); pts.push([r2(cur.x), r2(cur.y)]); this.hurt(cur, p * (1.7 - n * .3), h); a = cur; cur = this.foes(z, a.x, a.y, 4).find(e => !hit.has(e)); } this.ev(z, 'arc', pts); snd('storm'); break; }
      case 'sl1': z.marks.push({ x: t.x, y: t.y, r: 3, t: 0, d: 6, kind: 'ember', by: h, v: p * .85, tick: 0 }); snd('fire'); break;
      case 'sl2': this.ring(z, h.x, h.y, 5.5, '#c0e0f0', .9); snd('ice'); all(near(5.5), p * 1.3, (e, k) => { if (e.big) { e.slow = 4; e.stun = Math.max(e.stun, .5); } else { e.stun = 1.4 + 2.4 * k; e.ice = e.stun; } }); break;
      case 'sl3': h.tempest = 7; h.tt = 0; snd('storm'); break;
      case 'b1': { /* a friend under the pointer is healed, an enemy burns; with neither, it burns the current target or mends the worst wound */
        const ail = ally && ally.hp < ally.mhp * .99, foe = !ail && t && H(t.x - h.x, t.y - h.y) < RANGE && (tid === t.id || h.tgt === t || ally) ? t : null; if (foe) { this.face(h, foe.x, foe.y); this.shoot(h, foe, p * 2.3, '#e04838', { big: 1 }); snd('bolt'); break; }
        if (ally && (H(ally.x - h.x, ally.y - h.y) > RANGE || !z.geo.sees(h.x, h.y, ally.x, ally.y))) { no('Too far'); break; } const w = ally || mates().sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (!w || w.hp >= w.mhp * .99) { no('Nobody needs it'); break; } this.heal(w, w.mhp * .3 * this.power(h, id), h); this.ring(z, w.x, w.y, .9, '#c83030'); snd('heal'); break; }
      case 'b2': for (const w of mates()) { w.hot = 6; w.hotV = w.mhp * .05 * this.power(h, id); w.hotBy = h; w.dot = null; } this.ring(z, h.x, h.y, 4, '#d8b060', .8); snd('heal'); break;
      case 'b3': this.hurt(t, p * 1.6, h); if (t.big) t.slow = 2; else if (t.hp > 0) { t.stun = 4.5; t.sleep = 1; } snd('hush'); break;
      case 'b4': { const f = z.ents.filter(e => e.hero && e.down && H(e.x - h.x, e.y - h.y) < RANGE).sort((a, b) => H(a.x - h.x, a.y - h.y) - H(b.x - h.x, b.y - h.y))[0]; if (!f) { no('Nobody has fallen nearby'); break; } if (!h.ready) { h.casting = { id, i, t: 0, d: B.cast, n: B.n }; h.path = []; h.goal = null; h.tgt = null; this.face(h, f.x, f.y); snd('bless'); return true; } this.revive(f, .4, h); this.ring(z, f.x, f.y, 1.6, '#e8dcc0', .9); snd('bless'); break; }
      case 'sb1': for (const w of mates()) { this.heal(w, w.mhp * .4, h); this.ring(z, w.x, w.y, 1, '#c83030', .8); } snd('heal'); break;
      case 'sb2': for (const w of mates()) w.ward = w.mhp * .22 * s.heal; this.ring(z, h.x, h.y, 5, '#d8b060', .9); snd('bless'); break;
      case 'sb3': { this.ring(z, t.x, t.y, 3, '#e8d090', .8); const sum = all(this.foes(z, t.x, t.y, 3), p * 2.4); const l = mates(); for (const w of l) this.heal(w, Math.min(sum * .4 / l.length, w.mhp * .3), null); snd('bless'); break; }
      case 'n1': { const a = R() * 6.3; this.summon(h, 'thrall', h.x + Math.cos(a), h.y + Math.sin(a), 0); break; }
      case 'n2': this.ring(z, t.x, t.y, 2.4, '#4a8a50', .7); snd('curse'); { const l = this.foes(z, t.x, t.y, 2.4).sort((a, b) => H(a.x - t.x, a.y - t.y) - H(b.x - t.x, b.y - t.y)).slice(0, 5); for (const e of l) this.curse(h, e, this.power(h, id) * crowd(l.length)); } break;
      case 'n3': for (let n = 0; n < 2; n++) this.summon(h, 'imp', h.x + rnd(-1, 1), h.y + rnd(-1, 1), 22, n); break;
      case 'n4': this.summon(h, 'golem', h.x + .8, h.y + .8, 26); this.ev(z, 'shake', 5); break;
      case 'sn1': for (let n = 0; n < 4; n++) { const a = n * 1.57 + .4; this.summon(h, 'thrall', h.x + Math.cos(a) * 1.4, h.y + Math.sin(a) * 1.4, 14, n); } break;
      case 'sn2': { const l = z.ents.filter(e => e.own === h && e.hp > 0 && (e.k === 'imp' || (e.k === 'thrall' && e.life))); if (!l.length) l.push(...z.ents.filter(e => e.own === h && e.k === 'thrall' && e.hp > 0)); if (!l.length) { ok = false; break; } for (const e of l) { this.ring(z, e.x, e.y, 2.4, '#c03010'); this.ev(z, 'burst', r2(e.x), r2(e.y), '#e05a20', 18); all(this.foes(z, e.x, e.y, 2.4), p * 1.7); this.drop1(e); } snd('fire'); break; }
      case 'sn3': this.ring(z, h.x, h.y, 6, '#4a8a50', 1); snd('bell'); { const l = near(6), k = crowd(l.length); for (const e of l) { this.curse(h, e, 1.8 * k * this.power(h, id)); e.slow = 6; } } break;
    }
    if (!ok) return false; h.gcd = .6; h.act = this.t; h.mp -= h.m['t:flow'] && R() * 100 < D.TRAIT.flow[2] ? 0 : cost; if (!(h.m.echo && R() * 100 < h.m.echo)) h.cds[id] = B.cd * Math.max(.35, 1 - (h.s.cdr + (h.m['cd:' + id] || 0)) / 100); h.an = 2; h.at = 0; h.cd = Math.max(h.cd, .4); return true;
  }
  revive(h, f, by) { h.down = 0; h.hp = h.mhp * f; h.an = 0; h.at = 0; h.stun = 0; this.ring(h.z, h.x, h.y, 1, '#c8a850'); this.say(null, h.name + (by ? ' is raised by ' + by.name : ' is back on their feet')); }
  tonic(h, k = 'tonic') {
    const p = h.p; if (h.down || !(p.pot[k] > 0)) return; if (k === 'tonic') { if (h.hp >= h.mhp) return; if (h.sip > 0) { if (p.active === h.id) p.ev.push(['num', r2(h.x), r2(h.y), 66, `Not yet: ${Math.ceil(h.sip)}s`, '#b0a080']); return; } h.sip = this.D_.sip; h.gulp = 3; } else { if (p.buff[k] > this.t + 170) return; p.buff[k] = this.t + 180; this.say(p, D.POTIONS[k].n + ': ' + D.POTIONS[k].d); } p.pot[k]--; p.dirty = true; this.snd(h.z, 'drink', h.x, h.y);
  }
  /* ---------- movement ---------- */
  pace(e) { return e.sp * (e.slow > 0 ? .5 : 1) * (e.hunt > 0 ? 1.55 : 1); }
  slide(e, dx, dy) { const g = e.z.geo, { x, y } = e; this.face(e, x + dx, y + dy); if (!g.solid(x + dx, y + dy, .18)) { e.x += dx; e.y += dy; } else if (!g.solid(x + dx, y, .18)) e.x += dx; else if (!g.solid(x, y + dy, .18)) e.y += dy; else { e.path = []; return false; } return true; }
  walk(e, dt) { if (!e.path.length) return false; const [tx, ty] = e.path[0], d = H(tx - e.x, ty - e.y), s = this.pace(e) * dt; if (d <= s + .03) { e.path.shift(); if (!e.z.geo.solid(tx, ty, .18)) { e.x = tx; e.y = ty; } return e.path.length > 0; } const ox = e.x, oy = e.y, ok = this.slide(e, (tx - e.x) / d * s, (ty - e.y) / d * s);
    if (H(e.x - ox, e.y - oy) > s * .4 && ok) { e.jam = 0; return true; } e.jam = (e.jam || 0) + dt; if (e.jam > .25) this.nudge(e, s); if (e.jam > .9) { e.jam = 0; e.path = []; return false; } if (!ok) e.path = [[tx, ty]]; return true; }
  /* pinched in a corner: ease toward the middle of the nearest open cell */
  nudge(e, s) { const g = e.z.geo; let b = null, bd = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = (e.x | 0) + i, v = (e.y | 0) + j; if (u < 0 || v < 0 || u >= g.W || v >= g.H || g.nav[v * g.W + u]) continue; const d = H(u + .5 - e.x, v + .5 - e.y); if (d < bd) { bd = d; b = [u + .5, v + .5]; } } if (b && bd > .02) { const k = Math.min(1, s / bd); e.x += (b[0] - e.x) * k; e.y += (b[1] - e.y) * k; } }
  go(e, x, y) { e.path = e.z.geo.path(e.x, e.y, x, y); }
  anim(e, mv) { if (e.an === 2 || e.an === 4) { if (e.at * (e.an === 4 ? 4 : 12) < 6) return; } const n = mv ? 1 : 0; if (e.an !== n) { e.an = n; e.at = 0; } }
  engage(e, t, dt, rng, rate, shot) { const d = H(t.x - e.x, t.y - e.y), r = rng + (t.big ? .9 : 0), g = e.z.geo; if (d <= r && (!shot || d < 1.5 || g.sees(e.x, e.y, t.x, t.y))) { e.path = []; if (e.cd <= 0) { e.an = 2; e.at = 0; e.cd = rate; this.face(e, t.x, t.y); e.hit = { t, at: .24 }; } else if (e.an !== 2) this.face(e, t.x, t.y); return false; } e.rep = (e.rep || 0) - dt; if (e.rep <= 0 || !e.path.length) { e.rep = .45 + R() * .2; this.go(e, t.x, t.y); } if (e.hero && e.path.length && e.z.marks.length) { /* nobody chases a foe into marked ground */ const [x, y] = e.path[0], d = H(x - e.x, y - e.y) || 1, u = e.x + (x - e.x) / d * .45, v = e.y + (y - e.y) / d * .45, bad = (a, b, k) => e.z.marks.some(m => (m.kind === 'avoid' || m.kind === 'blast') && H(m.x - a, m.y - b) < m.r + k); if (bad(u, v, .3) && !bad(e.x, e.y, 0)) return false; } return this.walk(e, dt); }
  strike(e, t) {
    if (t.z !== e.z || t.hp <= 0) return; let v = e.hero ? e.s.dmg : e.dmg; const shot = e.hero ? CLASS[e.cls].shot : e.pet ? e.P.shot : e.f.shot; if (e.hero && e.p.buff.might > this.t) v *= 1.25; if (e.pyre > 0) { v *= 1.6; if (t.team === 2) this.ignite(t, e, 3); }
    if (e.hero) { e.act = this.t; e.mp = Math.min(e.mmp, e.mp + e.s.mhit); if (t.team === 2) { if (e.m['t:tremor'] && R() * 100 < D.TRAIT.tremor[2]) { this.ring(e.z, t.x, t.y, 2, '#b0a080'); const l = this.foes(e.z, t.x, t.y, 2), k = crowd(l.length); for (const o of l) this.hurt(o, v * 1.1 * k, e, { flat: 1 }); } if (e.m['t:rot']) { t.burn = Math.max(t.burn, 3); t.burnV = Math.max(t.burnV || 0, v * D.TRAIT.rot[2] / 300); t.burnBy = e; } } }
    if (shot) { if (e.f?.aim) this.aim(e, t, v, shot); else this.shoot(e, t, v, shot); } else if (H(t.x - e.x, t.y - e.y) < (e.rng || CLASS[e.cls]?.rng || 1.2) + (t.big || e.big ? 1.4 : .9)) { this.hurt(t, v, e); if (e.k === 'golem') for (const o of this.foes(e.z, e.x, e.y, 2)) if (o !== t) this.hurt(o, v * .45, e, { quiet: 1 }); }
  }
  /* ---------- minds ---------- */
  danger(h) { /* where the rites want this hero: [x,y] to walk to, or null */
    for (const q of h.z.geo.traps || []) { const d = H(q.x - h.x, q.y - h.y); if (d < q.r + .3 && trapState(q, this.t + .25)) { const a = d > .05 ? Math.atan2(h.y - q.y, h.x - q.x) : h.i; for (const o of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = q.x + Math.cos(a + o) * (q.r + .6), y = q.y + Math.sin(a + o) * (q.r + .6); if (!h.z.geo.solid(x, y)) return [x, y]; } } }
    for (const s of h.z.shots) if (s.vx !== undefined && s.src.team === 2) { const dx = h.x - s.x, dy = h.y - s.y, v = H(s.vx, s.vy), along = (dx * s.vx + dy * s.vy) / v, off = (dx * s.vy - dy * s.vx) / v; if (along > 0 && along < 2.6 && Math.abs(off) < .55 && (s.id + h.id) % 3) { const k = off >= 0 ? 1 : -1, x = h.x + s.vy / v * k, y = h.y - s.vx / v * k; if (!h.z.geo.solid(x, y)) return [x, y]; } }
    const flee = this.flee(h); if (flee) return flee;
    for (const m of h.z.marks) { const d = H(m.x - h.x, m.y - h.y);
      if (m.kind === 'share' && d > m.r * .55) return [m.x + (h.i % 2 ? .4 : -.4), m.y + (h.i > 1 ? .4 : -.4)]; if (m.kind === 'nova' && d > m.r * .75) return [m.x, m.y]; if (m.kind === 'spread') { const o = h.z.ents.filter(e => e.hero && e !== h && !e.down && H(e.x - h.x, e.y - h.y) < m.r + .5)[0]; if (o && (m.on === h || m.on === o)) { const a = Math.atan2(h.y - o.y, h.x - o.x) + h.i * .5; for (const k of [0, .8, -.8, 1.6, -1.6, 3]) { const x = h.x + Math.cos(a + k) * 1.6, y = h.y + Math.sin(a + k) * 1.6; if (!h.z.geo.solid(x, y)) return [x, y]; } } } } return null; }
  /* the nearest open spot outside every red and amber mark that can be walked to in a straight line */
  flee(h) {
    const z = h.z, g = z.geo, bad = z.marks.filter(m => (m.kind === 'avoid' || m.kind === 'blast') && !m.by), hot = (x, y, k) => bad.some(m => H(m.x - x, m.y - y) < m.r + k); if (!bad.length || !hot(h.x, h.y, .35)) { h.out = null; return null; }
    if (h.out && !hot(...h.out, .4) && g.clear(h.x, h.y, ...h.out)) return h.out; const a0 = h.id * 1.3; let part = null, pd = -1; for (let q = .7; q < 6.5; q += .55) for (let k = 0; k < 16; k++) { const a = a0 + k * .3927, x = h.x + Math.cos(a) * q, y = h.y + Math.sin(a) * q; if (g.solid(x, y, .24) || !g.clear(h.x, h.y, x, y)) continue; if (!hot(x, y, .5)) return h.out = [x, y]; const m = Math.min(...bad.map(m => H(m.x - x, m.y - y) - m.r)); if (m > pd || !part) { pd = m; part = [x, y]; } } return h.out = part;
  }
  leaderOf(h) { if (h.p.sock) return this.act(h.p); const o = this.players.get(h.p.owner); return o ? this.act(o) : h; }
  hero(h, dt) {
    if (!h.p.sock && this.follow(h)) return; const z = h.z; for (const k in h.cds) if ((h.cds[k] -= dt) <= 0) delete h.cds[k]; for (const k of ['shield', 'rampart', 'pyre', 'gcd', 'sip']) if (h[k] > 0) h[k] -= dt; const ox = h.x, oy = h.y; const ctl = h.p.sock && h.p.active === h.id, fight = z.fight;
    if (h.hot > 0 && !h.down) { h.hot -= dt; h.ht = (h.ht || 0) - dt; if (h.ht <= 0) { h.ht = 1; this.heal(h, h.hotV, h.hotBy); } }
    if (h.down) { h.dt += dt; const own = h.p.sock ? null : this.leaderOf(h), m = own && own !== h && !own.down ? own : z.ents.find(e => e.hero && !e.down); if (m && !fight && h.dt > 3) { if (H(m.x - h.x, m.y - h.y) > 6) { h.x = m.x; h.y = m.y; } this.revive(h, .4); } return; }
    if (h.tempest > 0) { h.tempest -= dt; h.tt -= dt; if (h.tt <= 0) { h.tt = .5; const l = this.foes(z, h.x, h.y, 5.5); if (l.length) { const t = pick(l); this.ev(z, 'arc', [[r2(t.x), r2(t.y) - 4], [r2(t.x), r2(t.y)]]); this.hurt(t, h.s.dmg * .75, h); } } }
    /* health only comes back in peace. In a fight there are tonics, a cleric, or good feet */
    if (fight) h.calm = 4; else if (h.calm > 0) h.calm -= dt; else h.hp = Math.min(h.mhp, h.hp + h.mhp * .07 * dt); h.mp = Math.min(h.mmp, h.mp + (h.calm > 0 ? h.s.mreg : h.mmp * .09) * dt);
    if (h.gulp > 0) { h.gulp -= dt; h.gt = (h.gt || 0) - dt; if (h.gt <= 0) { h.gt = 1; this.heal(h, h.mhp * .15); } } if (h.dot) { const q = h.dot; q.t -= dt; q.n -= dt; if (q.n <= 0) { q.n = 1; this.hurt(h, q.v, null, { flat: 1, dot: 1, quiet: 1 }); this.num(h, q.kind === 'burn' ? 'burning' : 'poisoned', q.kind === 'burn' ? '#e07030' : '#90b040'); if (h.down || h.hp <= 0) return; } if (q.t <= 0) h.dot = null; }
    if (h.stun > 0) { h.casting = null; return this.anim(h, false); }
    if (h.casting) { const q = h.casting; if ((ctl && (h.dirv && this.t - h.dirt < .3 || h.path.length || h.goal || h.tgt)) || (!ctl && this.danger(h))) { h.casting = null; this.num(h, 'Interrupted', '#b0a080'); } else { q.t += dt; this.anim(h, false); if (q.t >= q.d) { h.casting = null; if (q.id === 'portal') this.openPortal(h); else { h.ready = 1; h.gcd = 0; this.cast(h, q.i, 0); h.ready = 0; } } return; } } if (h.tgt && (h.tgt.hp <= 0 || h.tgt.z !== z)) h.tgt = null; const K = CLASS[h.cls], hit = t => this.engage(h, t, dt, K.rng, h.s.rate, K.shot); let mv = false;
    if (ctl) {
      if (h.dirv && this.t - h.dirt < .6) { h.tgt = h.goal = null; h.path = []; const m = H(...h.dirv) || 1, s = this.pace(h) * dt; mv = this.slide(h, h.dirv[0] / m * s, h.dirv[1] / m * s); }
      else if (h.tgt) mv = hit(h.tgt);
      else { mv = this.walk(h, dt); if (h.goal) { const g = h.goal; if (H(g.x - h.x, g.y - h.y) < (h.path.length ? 1.75 : 2.7)) { h.goal = null; h.path = []; mv = false; this.face(h, g.x, g.y); this.use(h, g); } else if (!h.path.length) h.goal = null; } if (!mv && !h.path.length && !h.goal) { const a = this.live(z, 2).filter(e => e.tgt && H(e.x - h.x, e.y - h.y) < K.rng + 1).sort((a, b) => H(a.x - h.x, a.y - h.y) - H(b.x - h.x, b.y - h.y))[0]; if (a) h.tgt = a; } }
    } else {
      const l = this.leaderOf(h), way = this.danger(h);
      if (way) { const d = H(way[0] - h.x, way[1] - h.y) || 1; if (d > .15) { const s = Math.min(d, this.pace(h) * dt); mv = this.slide(h, (way[0] - h.x) / d * s, (way[1] - h.y) / d * s); } }
      else {
        if (l.z === z) { const far = H(l.x - h.x, l.y - h.y); if (far > 10) { h.tgt = null; if (far > 17) { h.x = l.x; h.y = l.y; h.path = []; } } else if (!h.tgt || R() < dt * .7) { const c = this.live(z, 2).filter(e => (e.tgt || e.f.still) && H(e.x - l.x, e.y - l.y) < 9), s = c.find(e => e.f.still); h.tgt = s || l.tgt || c.sort((a, b) => H(a.x - h.x, a.y - h.y) - H(b.x - h.x, b.y - h.y))[0] || null; } }
        h.think -= dt; if (h.think <= 0) { h.think = .45; this.brain(h, z, l); }
        if (h.tgt) mv = hit(h.tgt); else if (l !== h) { const a = h.i * 1.9 + 1 + (h.p.sock ? 0 : h.id), gx = l.x + Math.cos(a) * 1.2, gy = l.y + Math.sin(a) * 1.2; if (H(gx - h.x, gy - h.y) > (h.path.length ? .3 : 1.1)) { h.rep = (h.rep || 0) - dt; if (h.rep <= 0) { h.rep = .35; const s = z.geo.solid(gx, gy); this.go(h, s ? l.x : gx, s ? l.y : gy); } } mv = this.walk(h, dt); }
      }
    }
    if (h.act !== h.act0) { h.act0 = h.act; h.ax = h.x; h.ay = h.y; } h.vx = (h.x - ox) / dt; h.vy = (h.y - oy) / dt; h.cd -= dt; this.anim(h, mv);
  }
  brain(h, z) {
    const m = z.ents.filter(e => e.hero), near7 = e => H(e.x - h.x, e.y - h.y) < 7.4, low = m.filter(e => !e.down && e.hp < e.mhp * .6), hurt = m.filter(e => !e.down && near7(e) && e.hp < e.mhp * .75).length, t = h.tgt, near = t && H(t.x - h.x, t.y - h.y) < 7, n = this.foes(z, h.x, h.y, 2.5).length, A = abilitiesOf(h.c), C = (id, on) => { const i = A.findIndex(a => a.id === id); return i >= 0 && this.cast(h, i, on || 0); }, sig = A[4].id, pack = near ? this.foes(z, t.x, t.y, 3).length : 0;
    if (h.hp < h.mhp * .35 && h.p.sock && h.p.pot.tonic > 1 && z.fight && !(h.sip > 0)) this.tonic(h);
    if (h.cls === 'monk') { const w = low.sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (m.some(e => e.down && near7(e)) && C('b4')) return; if (w) { if (near7(w)) { if (low.length > 1 && (sig === 'sb1' || sig === 'sb2') && C(sig)) return; if (C('b1', w.id)) return; } else if (!h.path.length) this.go(h, w.x, w.y); } if (hurt > 1 && C('b2')) return; if (near && h.mp > h.mmp * .5) { if (sig === 'sb3' && C('sb3')) return; if (C('b3')) return; C('b1', t.id); } }
    else if (h.cls === 'necro') { const mine = z.ents.filter(e => e.own === h && e.hp > 0); if (mine.filter(e => e.k === 'thrall' && !e.life).length < 2 + (h.m.bones || 0) && C('n1')) return; if (near) { if ((t.big || pack > 2) && C('n4')) return; if (!(t.curse > 0) && (t.big || pack > 1) && C('n2')) return; if (sig === 'sn2' ? mine.some(e => e.k === 'imp' && e.life < 5) : sig) if (C(sig)) return; C('n3'); } }
    else if (near) { if (h.cls === 'knight') { if (this.live(z, 2).some(e => e.tgt && e.tgt !== h && !e.big && H(e.x - h.x, e.y - h.y) < 6) && C('d3')) return; if (h.hp < h.mhp * .6 && C('d2')) return; if (n > 1 && C('d1')) return; if (C('d4')) return; if (sig === 'sd1' ? low.length > 1 : sig) C(sig); } else { if (n > 1 && C('l3')) return; if (sig && (t.big || pack > 1) && C(sig)) return; if (pack > 1 && (C('l1') || C('l4'))) return; if (C('l2')) return; C('l4'); } }
  }
  petMind(e, dt) {
    const h = e.own, z = e.z; if (e.life && (e.life -= dt) <= 0) { this.ring(z, e.x, e.y, .7, '#58c890'); this.drop1(e); return; } if (h.z !== z || H(h.x - e.x, h.y - e.y) > 16) { e.x = h.x; e.y = h.y; if (h.z !== z) { this.drop1(e); e.z = h.z; h.z.ents.push(e); } e.path = []; e.tgt = null; return; }
    if (e.stun > 0) return this.anim(e, false); if (e.tgt && (e.tgt.hp <= 0 || e.tgt.z !== e.z)) e.tgt = null; e.think -= dt; if (e.think <= 0) { e.think = .5; e.tgt = h.tgt?.hp > 0 ? h.tgt : this.live(z, 2).filter(f => f.tgt && H(f.x - h.x, f.y - h.y) < 8).sort((a, b) => H(a.x - e.x, a.y - e.y) - H(b.x - e.x, b.y - e.y))[0] || null; if (e.P.taunt && z.fight) for (const f of this.foes(z, e.x, e.y, 4)) if (!f.f.still && R() < .5) f.tgt = e; }
    let mv; if (e.tgt) mv = this.engage(e, e.tgt, dt, e.rng, e.rate, e.P.shot); else { const a = e.id * 2.4, x = h.x + Math.cos(a) * 1.7, y = h.y + Math.sin(a) * 1.7; if (H(x - e.x, y - e.y) > (e.path.length ? .3 : 1.2)) { e.rep = (e.rep || 0) - dt; if (e.rep <= 0) { e.rep = .5; const s = z.geo.solid(x, y); this.go(e, s ? h.x : x, s ? h.y : y); } } mv = this.walk(e, dt); } e.cd -= dt; this.anim(e, mv);
  }
  foeMind(e, dt) {
    const z = e.z; if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 1; this.hurt(e, e.burnV || 5, e.burnBy, { flat: 1, quiet: 1 }); if (e.hp <= 0) return; } } if (e.curse > 0) { e.curse -= dt; e.ct = (e.ct || 0) - dt; if (e.ct <= 0) { e.ct = 1; this.hurt(e, e.rotV, e.rotBy, { flat: 1, quiet: 1 }); if (e.hp <= 0) return; } }
    if (e.f.still) { e.lifeT = (e.lifeT || 13) - dt; if (e.lifeT <= 0) { if (z.boss) { z.boss.hp = Math.min(z.boss.mhp, z.boss.hp + z.boss.mhp * .09); this.num(z.boss, 'She drinks the flame', '#ffb050'); } this.drop1(e); } return; }
    if (e.stun > 0) return this.anim(e, false); e.cd -= dt; if (e.tgt && (e.tgt.down || e.tgt.hp <= 0 || e.tgt.z !== z)) e.tgt = null;
    if (e.lock) { const k = e.lock; if (k.down || k.hp <= 0 || k.z !== z) e.lock = null; else { e.tgt = k; /* a paladin who runs is forgotten until he hauls again */ if (this.t - (k.act || 0) > 2.2 && H(k.vx || 0, k.vy || 0) > 1.5 && H(k.x - (k.ax ?? k.x), k.y - (k.ay ?? k.y)) > 3) { e.lock = null; if (z.ents.some(h => h.hero && !h.down && h !== k)) { e.shun = k; e.tgt = null; this.num(e, '?', '#b0a080'); } } } }
    if (!e.tgt && !e.back) { let b = null, bd = e.big ? 5.5 : e.k === 'hound' ? 6 : e.f.shot ? 5.5 : 4.3; for (const h of z.ents) if (h.team === 1 && !h.down && h.hp > 0 && h !== e.shun) { const d = H(h.x - e.x, h.y - e.y) - (e.shun ? 9 : 0); if (d < bd) { bd = d; b = h; } } if (b && z.geo.sees(e.x, e.y, b.x, b.y)) { e.tgt = b; if (e.big && !e.on) { e.on = true; e.rites = D.RITES[e.k].map(r => [...r, r[2] * .55]); this.banner(z, e.f.n); this.snd(z, 'boss'); this.talk(z, { boss: 'sexton' }[e.k]); } } }
    let mv = false; if (e.tgt && H(e.x - e.hx, e.y - e.hy) > (e.big ? 14 : e.beat ? 30 : 16)) { e.tgt = e.lock = null; e.back = 1; this.go(e, e.hx, e.hy); }
    if (e.hunt > 0) e.hunt -= dt; if (e.charging) return this.charge(e, dt);
    if (e.tgt && !e.f.shot && !e.f.still) { /* kiting works for a moment, then the dead lose patience and run */ const d = H(e.tgt.x - e.x, e.tgt.y - e.y); if (d > e.rng + .8) { e.chase = (e.chase || 0) + dt; if (e.chase > (e.big ? 2.2 : 2.8) && !(e.hunt > 0) && e.sp < 4.2) { e.hunt = e.big ? 2.5 : 2; e.chase = 0; } } else e.chase = 0;
      if (e.f.bomb && d < 1.5 && !e.blown && e.stun <= 0) { e.blown = 1; z.marks.push({ x: e.x, y: e.y, r: 1.9, t: 0, d: .85, v: e.dmg, kind: 'blast', src: e, pop: e }); e.stun = 2; return this.anim(e, false); }
      if (e.f.charge && d > 2.4 && d < 7.5 && (e.chT || 0) < this.t && z.geo.clear(e.x, e.y, e.tgt.x, e.tgt.y)) { e.chT = this.t + 6.5; const a = Math.atan2(e.tgt.y - e.y, e.tgt.x - e.x), l = Math.min(d + 1.6, 8); e.charging = { a, l, t: 0, hit: new Set() }; this.face(e, e.tgt.x, e.tgt.y); e.path = []; for (let q = 1; q < l; q += 1.1) z.marks.push({ x: e.x + Math.cos(a) * q, y: e.y + Math.sin(a) * q, r: .62, t: 0, d: .8, v: 0, kind: 'blast', soft: 1 }); return; } }
    if (e.big && e.on && e.tgt) this.rites(z, e, dt);
    if (e.tgt) { if (e.an !== 4 || e.at * 4 >= 6) mv = this.engage(e, e.tgt, dt, e.rng, e.rate, e.f.shot); }
    else if (e.back || (e.on && !e.tgt)) { if (!e.path.length && H(e.x - e.hx, e.y - e.hy) > .6) this.go(e, e.hx, e.hy); mv = this.walk(e, dt); e.hp = Math.min(e.mhp, e.hp + e.mhp * .3 * dt); if (!mv) { e.back = 0; if (e.big) { e.on = false; e.hp = e.mhp; e.rage = e.far = 0; e.leap = null; z.marks = []; for (const o of [...z.ents]) if (o.tag === 'add' || o.f?.still) this.drop1(o); } } }
    else if (e.beat && !e.path.length && (e.rest0 = (e.rest0 || 0) - dt) <= 0) { e.rest0 = rnd(2, 5); e.leg = (e.leg || 0) + 1; const [x, y] = e.beat[e.leg % 2]; this.go(e, x + rnd(-1, 1), y + rnd(-1, 1)); e.hx = x; e.hy = y; }
    else if (e.beat && e.path.length) { const s = e.sp; e.sp *= .5; mv = this.walk(e, dt); e.sp = s; }
    else { e.think -= dt; if (e.think <= 0) { e.think = rnd(2, 7); const x = e.hx + rnd(-1.5, 1.5), y = e.hy + rnd(-1.5, 1.5); if (!z.geo.solid(x, y, .35) && z.geo.clear(e.x, e.y, x, y)) e.path = [[x, y]]; } const s = e.sp; e.sp *= .45; mv = this.walk(e, dt); e.sp = s; } this.anim(e, mv);
  }
  charge(e, dt) { const c = e.charging, z = e.z; c.t += dt; if (c.t < .8) return this.anim(e, false); const s = 11 * dt, x = e.x + Math.cos(c.a) * s, y = e.y + Math.sin(c.a) * s; c.l -= s; if (c.l <= 0 || z.geo.solid(x, y, .2)) { e.charging = null; e.cd = .6; e.path = []; return; } e.x = x; e.y = y; if (e.an !== 1) { e.an = 1; e.at = 0; } for (const h of z.ents) if (h.team === 1 && h.hp > 0 && !h.down && !c.hit.has(h) && H(h.x - x, h.y - y) < .85) { c.hit.add(h); this.hurt(h, e.dmg * 1.5, e); h.stun = Math.max(h.stun, .7); this.shove(h, e, 1); } }
  rites(z, e, dt) {
    /* the great dead do not let anyone fight them from across the room, and they grow angrier */
    { const d = H(e.tgt.x - e.x, e.tgt.y - e.y); e.rage = (e.rage || 0) + dt; e.dmg0 = e.dmg0 || e.dmg; e.dmg = e.dmg0 * (1 + Math.min(1, Math.max(0, e.rage - this.D_.rage) / 150)); e.far = d > 4.2 ? (e.far || 0) + dt : Math.max(0, (e.far || 0) - dt * 2); if (e.leap) { if (this.t >= e.leap.t) { e.x = e.leap.x; e.y = e.leap.y; e.path = []; e.leap = null; e.cd = .5; } return; }
      if (e.far > 2.4 && !(e.rest > 0)) { const far = z.ents.filter(h => h.hero && !h.down && H(h.x - e.hx, h.y - e.hy) < 11).sort((a, b) => H(b.x - e.x, b.y - e.y) - H(a.x - e.x, a.y - e.y))[0]; if (far) { e.far = 0; e.rest = 1.6; e.an = 4; e.at = .4; const x = far.x, y = far.y; z.marks.push({ x, y, r: 2.1, t: 0, d: 1.05, v: 0, kind: 'avoid', src: e, twin: 1 }); e.leap = { x, y, t: this.t + 1.05 }; this.ev(z, 'rite', D.RITE_TEXT.leap); this.snd(z, 'rite'); return; } } }
    const f = e.hp / e.mhp, grim = this.w.diff === 'grim', fast = grim ? (f < .35 ? 1.7 : 1.3) : 1, soon = this.D_.haste; e.rest = (e.rest || 0) - dt; for (const r of e.rites) { r[3] -= dt * fast; if (f > r[0] || r[3] > 0 || e.rest > 0) continue; r[3] = r[2]; e.rest = 3.4; e.an = 4; e.at = 0; e.cd = 2; e.path = []; this.ev(z, 'rite', D.RITE_TEXT[r[1]]); this.snd(z, 'rite'); const hs = z.ents.filter(h => h.hero && !h.down), n = hs.length, base = e.dmg, M = (x, y, rr, d, v, kind, on, o) => z.marks.push({ x, y, r: rr, t: 0, d: kind === 'avoid' || kind === 'nova' ? d / soon : d, v, kind, on, src: e, ...o }); if (!n) return;
      switch (r[1]) {
        case 'slam': M(e.x, e.y, 3.1, 1.75, base * 2.6, 'avoid'); break;
        case 'marks': for (const h of hs) M(h.x, h.y, 1.45, 1.6, base * 1.9, 'avoid'); if (f < .4) for (const h of hs) { const a = R() * 6.3; M(h.x + Math.cos(a) * 2.6, h.y + Math.sin(a) * 2.6, 1.45, 2.1, base * 1.9, 'avoid'); } break;
        case 'volley': for (let i = -3; i <= 3; i++) this.aim(e, e.tgt, base * .9, e.f.shot || '#c8d070', i * .3, 5.4); if (f < .4) z.later = [...(z.later || []), { t: this.t + .8, f: () => { if (e.hp > 0 && e.tgt) for (let i = -3; i < 3; i++) this.aim(e, e.tgt, base * .9, e.f.shot || '#c8d070', i * .3 + .15, 5.4); } }]; break;
        case 'cross': { const a = Math.atan2(e.tgt.y - e.y, e.tgt.x - e.x); M(e.x, e.y, 1.3, 1.7, 0, 'avoid'); for (let k = 0; k < 4; k++) for (let q = 2; q < 8.5; q += 1.45) { const x = e.x + Math.cos(a + k * 1.571) * q, y = e.y + Math.sin(a + k * 1.571) * q; if (z.geo.solid(x, y, .1)) break; M(x, y, .95, 1.7, 0, 'avoid', null, { hush: 1 }); } break; }
        case 'rain': for (const h of hs) M(h.x, h.y, 1.3, 1.5, 0, 'avoid'); for (let i = 0; i < 9; i++) { const a = R() * 6.28, q = rnd(1.5, 7), x = e.x + Math.cos(a) * q, y = e.y + Math.sin(a) * q; if (!z.geo.solid(x, y, .1)) M(x, y, 1.3, 1.7 + i * .16, 0, 'avoid', null, { hush: i % 3 }); } break;
        case 'share': { const h = pick(hs); M(h.x, h.y, 2, 3.4, base * 1.5 * n, 'share'); break; }
        case 'spread': for (const h of hs.sort(() => R() - .5).slice(0, Math.max(1, n - 1))) M(h.x, h.y, 2.1, 3.6, base * 1.7, 'spread', h); break;
        case 'nova': M(e.x, e.y, 2.6, 2.8, base * 2.4, 'nova'); break;
        case 'candles': for (let i = 0; i < 3; i++) { for (let k = 0; k < 20; k++) { const a = i * 2.09 + R(), x = e.hx + Math.cos(a) * rnd(3, 4.6), y = e.hy + Math.sin(a) * rnd(3, 4.6); if (!z.geo.solid(x, y, .4)) { this.foe(z, 'candle', x, y, e.lv, { tag: 'add' }); break; } } } break;
        case 'raise': for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(), x = e.x + Math.cos(a) * 2.8, y = e.y + Math.sin(a) * 2.8; if (z.geo.solid(x, y)) continue; const o = this.foe(z, e.k === 'mire' || e.k === 'bell' ? 'drowned' : i ? 'ghoul' : 'bones', x, y, e.lv - 1, { tag: 'add' }); o.hp = o.mhp *= .5; o.tgt = pick(hs); this.ring(z, x, y, 1, '#c8a850'); } break;
      } break; }
  }
  marks(z, dt) {
    z.marks = z.marks.filter(m => {
      m.t += dt; if (m.on) { if (m.on.down || m.on.z !== z) return false; m.x = m.on.x; m.y = m.on.y; } const hs = z.ents.filter(e => e.team === 1 && e.hp > 0 && !e.down);
      if (m.by) { m.tick -= dt; if (m.tick <= 0) { m.tick = 1; { const l = this.foes(z, m.x, m.y, m.r), k = crowd(l.length); for (const e of l) this.hurt(e, m.v * k, m.by, { quiet: 1 }); } if (m.kind === 'holy') for (const h of hs) if (h.hero && H(h.x - m.x, h.y - m.y) < m.r) this.heal(h, h.mhp * .06, m.by); if (m.kind === 'ember') this.ev(z, 'burst', r2(m.x + rnd(-2, 2)), r2(m.y + rnd(-2, 2)), '#ff9a30', 10); } return m.t < m.d; }
      if (m.t < m.d) return true; if (m.soft) return false; if (m.pop) { if (m.pop.hp > 0) this.die(m.pop); } const inn = h => H(h.x - m.x, h.y - m.y) < m.r, red = m.src?.big && (m.kind === 'avoid' || m.kind === 'nova'), hit = (h, v) => { this.hurt(h, v, m.src || null, { flat: 1, doom: red }); if (h.hero && m.kind !== 'share') h.stun = Math.max(h.stun, .5); }; this.ring(z, m.x, m.y, m.kind === 'nova' ? 9 : m.r, m.kind === 'share' ? '#d8d0b0' : red ? '#ff4a28' : '#d8b45a'); if (!m.hush) { this.ev(z, 'shake', m.kind === 'spread' ? 3 : 7); this.snd(z, 'slam', m.x, m.y); } if (red && this.w.diff === 'grim' && !m.twin && m.kind === 'avoid' && m.src.hp > 0) (z.after = z.after || []).push({ ...m, t: 0, d: 1, twin: 1, on: null });
      if (m.kind === 'avoid' || m.kind === 'blast') for (const h of hs) { if (inn(h)) hit(h, m.v); } else if (m.kind === 'nova') { for (const h of hs) if (!inn(h) && H(h.x - m.x, h.y - m.y) < 13) hit(h, m.v); }
      else if (m.kind === 'share') { const l = hs.filter(h => h.hero && inn(h)); if (l.length) for (const h of l) hit(h, m.v / l.length); else for (const h of hs) if (h.hero) hit(h, m.v * .6); } else if (m.kind === 'spread') { for (const h of hs) if (h.hero && inn(h)) hit(h, h === m.on ? m.v * .45 : m.v); } return false;
    }); if (z.after) { z.marks.push(...z.after); z.after = null; }
  }
  /* ---------- traps, ambushes and portals ---------- */
  hazards(z, dt) {
    for (const h of z.ents) { if (!h.hero || h.down) continue; for (const q of z.geo.traps || []) { if (Math.abs(q.x - h.x) > 2 || Math.abs(q.y - h.y) > 2 || H(q.x - h.x, q.y - h.y) > q.r || trapState(q, this.t) !== 2 || (h.trapT || 0) > this.t) continue; h.trapT = this.t + .9; const lv = D.floorLv(z.geo.depth), d = foeDmg(lv) * this.D_.dmg; if (q.k === 'spikes') { this.hurt(h, d * 1.7, null, { flat: 1 }); h.slow = Math.max(h.slow, 1.5); } else if (q.k === 'jet') { this.hurt(h, d * 1.2, null, { flat: 1 }); h.dot = { kind: 'burn', v: d * .3, t: 4, n: 1 }; } else h.dot = { kind: 'poison', v: d * .3, t: 6, n: 1 }; }
      if (z.geo.rooms && !z.quiet) for (const r of z.geo.rooms) if (r.ambush && h.x > r.x + 1.2 && h.x < r.x + r.w - 1.2 && h.y > r.y + 1.2 && h.y < r.y + r.h - 1.2) { this.rush(z, r, r.ambush, h, 6); r.ambush = null; } }
    if (z.later) z.later = z.later.filter(q => { if (this.t < q.t) return true; q.f(); return false; });
  }
  rush(z, r, set, h, n) { const lv = D.floorLv(z.geo.depth); this.ev(z, 'rite', 'They were waiting under the floor!'); this.snd(z, 'raise'); for (let i = 0; i < n; i++) { const a = i / n * 6.28, x = clamp(h.x + Math.cos(a) * 3.2, r.x + .6, r.x + r.w - .6), y = clamp(h.y + Math.sin(a) * 3.2, r.y + .6, r.y + r.h - .6); if (z.geo.solid(x, y)) continue; const e = this.foe(z, set[i % set.length], x, y, lv); e.stun = .9; e.tgt = h; this.ring(z, x, y, .9, '#c8a850'); } }
  openPortal(h) { const p = h.p; p.portal = { z: h.z.id, seed: this.w.seed, x: r2(h.x), y: r2(h.y), t: this.t }; this.ring(h.z, h.x, h.y, 1.3, '#8a70c8', .8); this.snd(h.z, 'raise'); p.dirty = true; this.say(this.multi ? null : p, `${h.name} opens a way to Harrowfen`); }
  gates2(z) { const o = []; for (const p of this.players.values()) if (p.portal) { if (p.portal.z === z.id) o.push([p.id, p.portal.x, p.portal.y, this.multi ? `${p.name}: to Harrowfen` : 'To Harrowfen']); else if (z.id === 'parish') { const i = [...this.players.keys()].indexOf(p.id); o.push([p.id, z.geo.at.portal[0] + (i % 4) * 1.4, z.geo.at.portal[1], (this.multi ? p.name + ': b' : 'B') + 'ack to ' + (this.zones.get(p.portal.z)?.geo.name || 'the crypt')]); } } return o; }
  /* ---------- things in the world ---------- */
  use(h, g) {
    const p = h.p, z = h.z, W = this.w; if (g.portal) { const o = this.players.get(g.portal), q = o?.portal; if (!q) return; const back = z.id === 'parish'; if (back && q.z.startsWith('crypt') && q.seed !== W.seed) { o.portal = null; return; } this.travel(p, h, { id: 'portal', to: back ? q.z : 'parish', at: back ? [q.x, q.y] : [z.geo.at?.portal?.[0] ?? this.zone('parish').geo.at.portal[0], this.zone('parish').geo.at.portal[1] + 1.2] }); if (back && (!this.multi || ![...this.players.values()].some(x => x.sock && x !== p && this.act(x).z.id === 'parish'))) o.portal = null; o.dirty = true; return; } if (g.loot) { const l = z.loots.find(o => o.id === g.loot && o.p === p.who); if (l) this.take(p, l, z); return; } if (g.npc) { const n = z.ents.find(e => e.id === g.npc); if (n) { this.face(n, h.x, h.y); this.npc(p, n); } return; }
    const u = z.geo.uses.find(u => u.id === g.use); if (!u) return; const key = z.id + ':' + (z.geo.depth ? z.ver + ':' : '') + u.id + (this.multi ? ':' + p.who : '');
    if (u.t === 'fire') { if (W.lit[u.i]) return; if (W.q < 5) return this.say(p, 'Reeve Halden will know how to light this', 'bad'); if (this.live(z, 2).some(e => e.tag === u.id && H(e.x - u.x, e.y - u.y) < 7)) return this.say(p, 'Slay the guards around the watchfire first', 'bad'); W.lit[u.i] = 1; this.ring(z, u.x, u.y, 3, '#e06a20', 1); this.snd(z, 'fire'); this.say(null, 'A watchfire burns again'); for (const q of this.players.values()) for (const o of q.heroes) if (o.z === z) this.gainXp(o, 45); if (W.lit.every(Boolean)) { W.q = Math.max(W.q, 6); this.gate(z); this.banner(z, 'The iron gate stands open'); } this.dirtyAll(); }
    else if (u.t === 'lamp') { if (W.lamps[u.i]) return; if (W.q !== 8) return this.say(p, 'It burns cold. Leave it, for now', 'bad'); if (this.live(z, 2).some(e => e.tag === u.id && H(e.x - u.x, e.y - u.y) < 8)) return this.say(p, 'Something still guards the lamp', 'bad'); W.lamps[u.i] = 1; this.ring(z, u.x, u.y, 3, '#6a78a8', 1); this.snd(z, 'hush'); const n = W.lamps.filter(Boolean).length; this.say(null, `A lamp goes out: ${n} of 3`); for (const q of this.players.values()) for (const o of q.heroes) if (o.z === z) this.gainXp(o, 160); if (n === 3) { this.wake(z); this.banner(z, 'The hall goes dark. She is awake'); this.snd(z, 'boss'); } this.dirtyAll(); }
    else if (u.t === 'board') p.ev.push(['board']);
    else if (u.t === 'seal') { if (W.opened[z.id + ':' + z.ver + ':' + u.id]) return; const near = this.foes(z, u.x, u.y, 6).filter(e => e.champ); if (near.length) return this.say(p, `${near[0].name} still guards the seal`, 'bad'); W.opened[z.id + ':' + z.ver + ':' + u.id] = 1; z.seals++; this.ring(z, u.x, u.y, 2, '#c83030', .9); this.snd(z, 'forge', u.x, u.y); const r = z.geo.rooms.find(r => r.seal === u.i); if (r) this.rush(z, r, ['hound', 'ghoul', z.geo.depth > 1 ? 'wraith' : 'bones'], h, 3 + Math.min(3, z.geo.depth)); this.say(null, z.seals >= z.geo.seals ? 'The last seal breaks. The way down is open' : `A seal breaks: ${z.seals} of ${z.geo.seals}`); this.dirtyAll(); }
    else if (u.t === 'chest') { if (W.opened[key]) return this.say(p, 'Already empty'); W.opened[key] = 1; const dp = !!z.geo.depth, SL = dp ? D.FLOOR_SLOTS : D.STORY_SLOTS, lv = dp ? D.floorLv(z.geo.depth) : 15, items = [make(pick(SL), pick(p.classes), lv, R() < .35 + this.D_.loot ? 3 : 2)]; if (dp && R() < .4) items.push(make(pick(['hands', 'feet', 'armour']), pick(p.classes), lv, R() < .2 ? 4 : 2)); if (dp && R() < .06 + this.D_.loot / 2) { const l = D.UNIQUE.filter(o => (o.from === 'crypt' || o.from === 'any') && (!o.cls || p.classes.includes(o.cls))); items.push(makeUnique(pick(l), lv)); } const s = 10 + lv * 2; p.silver += s; this.say(p, s + ' silver'); p.ev.push(['got', s + ' silver', -1]); this.mat(p, pick(['iron', 'cloth', 'bone', 'ash']), 2); this.dropLoot(z, h.x, h.y, items, p); this.snd(z, 'chest', u.x, u.y); if (R() < .4) this.page(z); this.dirtyAll(); }
    else if (u.t === 'stash') { p.ev.push(['stash']); p.at = { x: h.x, y: h.y, z, k: 'stash' }; }
    else if (u.t === 'exit' && u.id === 'crypt') this.descend(p, h, u);
    else if (u.t === 'exit') this.travel(p, h, u);
  }
  /* a crypt door: any floor already reached can be the first one tonight */
  descend(p, h, u) {
    const W = this.w, d = +u.to.slice(5), ch = D.chapterOf(d), C = D.CHAPTERS[ch], top = W.reach[ch]; if (W.q < C.opens) return this.say(p, ['The crypt door is sealed with lead', 'The door is barred from below. Someone in Harrowfen may read the ledger', 'The stair is under water'][ch], 'bad'); const l = []; for (let f = d; f <= Math.min(top, C.floors[1]); f++) l.push(f); if (ch === 2) for (let f = 16; f <= W.deepest; f += 5) l.push(f);
    const go = f => [`Floor ${f}, level ${D.floorLv(f)}`, () => this.travel(p, this.act(p), { ...u, to: 'crypt' + f })]; if (l.length < 2) return this.travel(p, h, u); p.at = { x: h.x, y: h.y, z: h.z, k: 'door' }; p.dlg = [...l.slice(-7).map(go), ['Not now']]; p.ev.push(['dialog', C.crypt, 'How far down do you begin? The floors change every time, and what lies on them is as strong as the floor is deep.', p.dlg.map(x => x[0])]);
  }
  travel(p, h, u) {
    const W = this.w, z = h.z; if (u.to === 'priory' && W.q < 8) return this.say(p, 'The north road is watched. The reeve will tell you when', 'bad'); if (u.to === 'fen' && W.q < 11) return this.say(p, W.q < 10 ? 'The west road is under water. Not yet' : "The causeway gate needs the abbot's key, from the bottom of the Candle Vaults", 'bad'); if (u.id === 'down' && z.seals < z.geo.seals && !z.geo.boss) return this.say(p, `Wax seals hold the stairs: ${z.seals} of ${z.geo.seals} broken`, 'bad'); if (u.boss && z.boss) return this.say(p, 'Something still stands between you and the stairs', 'bad');
    if (z.fight && z.boss?.on && u.id !== 'up0') return this.say(p, 'Not while it is watching', 'bad'); const inCrypt = [...this.players.values()].some(q => q.heroes.some(o => o.z.id.startsWith('crypt'))); if (u.to.startsWith('crypt') && !z.geo.depth && !inCrypt && u.id !== 'portal') { for (const q of this.players.values()) if (q.portal?.z.startsWith('crypt')) { q.portal = null; q.dirty = true; } for (const k of [...this.zones.keys()]) if (k.startsWith('crypt')) this.zones.delete(k); W.seed = R() * 1e9 | 0; for (const k in W.opened) if (k.startsWith('crypt')) delete W.opened[k]; }
    const to = this.zone(u.to), g = to.geo, at = u.at || (u.id === 'up' && g.back ? g.back : g.from[z.id] || (z.geo.depth && !g.depth && g.at?.crypt ? [g.at.crypt[0], g.at.crypt[1] + 1] : g.start)); const go = p.heroes.filter(o => o.z === z); for (const q of this.players.values()) if (!q.sock && q.owner === p.id) go.push(...q.heroes); go.forEach((o, i) => { let x = at[0] + (i % 2) * .7, y = at[1] + (i >> 1) * .6; if (g.solid(x, y)) [x, y] = at; this.move(o, to, x, y); });
    this.banner(to, g.name + (g.depth ? ', floor ' + g.depth : ''), p); if (g.depth) { W.deepest = Math.max(W.deepest, g.depth); if (g.depth <= 15) { const c = D.chapterOf(g.depth); W.reach[c] = Math.max(W.reach[c], g.depth); } if (to.omens?.length) this.say(p, 'Omen: ' + to.omens.map(o => D.OMEN[o][0] + '. ' + D.OMEN[o][1]).join('. '), 'bad'); } if (!to.met) { to.met = 1; this.talk(to, { crypt1: 'crypt', fen: 'fen', priory: 'priory' }[u.to]); } p.dirty = true; p.shop = null;
  }
  npc(p, n) {
    const W = this.w, who = n.name, dlg = (t, o) => { p.dlg = o; p.ev.push(['dialog', who, t, o.map(x => x[0])]); }, reward = (xp, s, items) => { p.silver += s; for (const h of p.heroes) this.gainXp(h, xp); items.forEach(i => this.give(p, i)); for (const q of this.players.values()) if (q !== p) { if (q.sock) { q.silver += s; const c = q.classes[0], w = items.find(i => i.cls === c) || (items.length ? make(items[0].slot, c, items[0].il, items[0].q) : null); if (w) this.give(q, w); } for (const h of q.heroes) this.gainXp(h, xp); } this.say(null, `Reward: ${s} silver, ${xp} experience`); this.snd(n.z, 'quest'); }, step = q => { if (W.q !== q) return false; W.q++; W.kills = 0; this.dirtyAll(); return true; }, l = Math.max(...p.heroes.map(h => h.c.lv));
    p.at = { x: n.x, y: n.y, z: n.z, k: n.act };
    switch (n.act) {
      case 'halden':
        if (W.q === 0) return dlg('You came to fight the dead in that? Rags and sticks? Prove you can hold them by the right end. Rats have grown fat on our graves. Kill eight at the edge of the village and we will talk about real work.', [['Rats it is', () => step(0)], ['Not yet']]);
        if (W.q === 1) return dlg('East side of the village, by the mud road. South of the last house too. Mind your ankles.', [['We go']]);
        if (W.q === 2) return dlg('Eight tails. Good. This charm was my mother’s, and it kept her above ground for a while. Armour I cannot give you: every good coat in this parish was buried with its owner, and it is down there still. First the ghouls on the heath. Put ten back in the dirt.', [['Take the charm', () => step(2) && reward(70, 30, p.classes.map(() => make('neck', KEYS[0], 3, 1)))]]);
        if (W.q === 3) return dlg('East, along the mud road. You will smell them before you see them.', [['We go']]);
        if (W.q === 4) return dlg('You are starting to look like trouble. Arm yourselves properly. Our fathers kept watchfires on the heath: north, south and far east. Robed folk put them out. Light them and the old gate will answer.', [['Take the weapons', () => step(4) && reward(120, 25, p.classes.map(c => make('weapon', c, 3, 1)))]]);
        if (W.q === 5) return dlg('Kill whatever guards the fire, then light it. If your steel is notched, Gorm mends it.', [['Three fires, understood']]);
        if (W.q === 6) return dlg('So it was our own sexton. Forty years he dug for us. Now he digs the other way. When the ground turns red, leave it. Nobody has ever been hit by that spade twice.', [['We will bury him']]);
        if (W.q === 7) return dlg('Then it is over. Why do you look like that? What do you mean, he was crying? What ledger? Give it here. No. No, keep it. He wrote about the priory on the north road, and about a door in our own burial yard. Take the key to that door: five floors, and everyone we ever buried in good armour. Go down as often as you need. The prioress will not be impressed by rags.', [['Take the key', () => step(7) && reward(160, 100, p.classes.map(() => make('ring', KEYS[0], 5, 2)))]]);
        if (W.q === 8) return dlg('North road, three lamps, one prioress. If the hill throws you back, go down into the Tithe Crypt and come out better dressed. Bram the Carter knows both ways.', [['We are going']]);
        if (W.q === 11) return dlg('So you have the abbot’s key. Take the west road, or let Bram drive you. The abbey is in the middle of the water.', [['We are going']]);
        if (W.q === 10) return dlg('The west road? Under water, and the causeway gate wants a key the abbot took with him. The ledger says it lies on the tenth floor, under the priory.', [['Then we go down']]);
        return dlg(W.q >= 13 ? 'The well water tastes clean. I do not trust it. Keep the fires lit.' : 'Speak with Widow Aske. She reads the old hand better than I do, and she sleeps even less.', [['Quiet nights']]);
      case 'aske':
        if (W.q === 9) return dlg('Read this line with me. The sexton dug them up so that nothing could be collected. He was not robbing graves. He was hiding people. And you, forgive me, have killed the only man who was behind on a debt for our sake. The ledger names the one who keeps the count: an abbot who walked into the fen, and took the causeway key down with him. Under the priory there are vaults, five floors of them. The key lies on the last.', [['We will find it', () => step(9) && reward(900, 140, p.classes.map(() => make('neck', KEYS[0], 11, 3)))]]);
        if (W.q === 12) return dlg('So Father Mire is gone, and the water is lower. But I hear counting under my floor at night. It lost its clerk. It did not lose its appetite. The halls under the abbey have drained, and below them there is a stair that I do not think ends.', [['Then we go down', () => step(12) && reward(2200, 260, p.classes.map(() => make('ring', KEYS[0], 16, 3)))]]);
        return dlg(W.q < 7 ? 'I buried my husband in the autumn. In the winter he knocked. The sexton had sold me a very shallow grave.' : W.q >= 13 ? `You have been down to floor ${W.deepest}. It knows your names by now. I would change them.` : 'He knocked again last night. Politely. I have started to leave the lamp on for him.', [['Rest, if you can']]);
      case 'marta': return this.openShop(p, who, 'Do not ask what makes the tonic red.', [this.tonicFor(p, l, 1), ...(p.bags < 5 ? [['Satchel', 'bag', 20 + p.bags * 25, '8 more bag slots', null, () => p.bags++]] : [])]);
      case 'pell': return this.openShop(p, who, 'Found, inherited, or both. Nobody has come back to complain. Well. One.', this.stock('pell', l, ['neck', 'ring', 'neck', 'ring', 'ring'], p));
      case 'gorm': return this.openShop(p, who, 'I mend, improve and melt down. Weapons I sell. Armour? They bury it faster than I can forge it: look on the floors.', [...this.mendRow(p), ...this.stock('gorm', l, ['weapon', 'weapon'], p)]);
      case 'lorn': return this.openShop(p, who, 'I ferry in one direction. The hammer is for my boat, but it works on hats.', [...this.mendRow(p), this.tonicFor(p, l, 1.4), ...this.stock('lorn', Math.max(l, 14), ['weapon', 'ring', 'neck'], p)]);
      case 'wen': return this.openShop(p, who, 'They left me the anvil and the wine. Mind the red floor in there: it took nineteen sisters.', [...this.mendRow(p), this.tonicFor(p, l, 1.3), ...this.stock('wen', Math.max(l, 9), ['weapon', 'neck'], p)]);
      case 'colm': return dlg('Sit. If you have learned the wrong lessons, we can unlearn them. The chapel asks for a donation. Attributes and talents both, and the points come back to you.', [...p.classes.filter(k => p.chars[k].lv > 1).map(k => [`${p.chars[k].name} starts over: ${p.chars[k].lv * 5} silver`, () => this.cmd(p.id, { t: 'respec', c: k })]), ['Another time']]);
      case 'berta': return dlg(pick(['Your chest is by the door. Whatever you put in it stays in it. That is more than I can say for the churchyard.', 'You smell of the lower floors. Soup is on the table, I will not ask where the spoon came from.', 'A man slept here who had cleared the Tithe Crypt in a shirt. He is upstairs. Well, he was. He is outside now, walking.']), [['Thank you, Bertram']]);
      case 'nan': return dlg(pick(['Red floor, dead man. I have said it for sixty years. Amber floor only hurts.', 'My son was a knight. Good shield, good coat, stood on the red floor once and lived. Only once, mind, and only because he had trained for it.', 'When a pale circle falls, crowd into it. When you glow green, stay away from your friends. When it goes red, run.', 'Every time you die the leather tears a little. Three, four, five times, and you are fighting in a rag. Go and see Gorm.']), [['We will remember']]);
      case 'ysolde': { const o = this.ready(p); return dlg(o, [['Understood, captain']]); }
      case 'carter': { const A = this.zone('parish').geo.at, to = (n, u) => [n, () => this.travel(p, this.act(p), u)], o = []; if (W.q >= 6) o.push(to('The burial yard and the Tithe Crypt', { id: 'cart', to: 'parish', at: [A.crypt[0] - 1.6, A.crypt[1] + 4.6] })); if (W.q >= 8) o.push(to('The Candle Priory, level 9 to 11', { id: 'cart', to: 'priory' })); if (W.q >= 11) o.push(to('The Sunken Fen, level 14 to 16', { id: 'cart', to: 'fen' })); return dlg(o.length ? 'The mule knows the way. She does not wait, so come back on your own feet, or by that purple trick of yours.' : 'Nobody rides past the bridge while the sexton is up. Bury him first, then we talk.', [...o, ['Not now']]); }
      case 'hesper': return this.openShop(p, who, 'Scrap, cloth, dust and ash. I buy what falls off the dead, and sell it back.', Object.entries(D.MATS).map(([k, [m, c]]) => [m, 'm_' + k, c, `You have ${p.mats[k]}`, null, () => p.mats[k]++]));
      case 'aldous': return this.openShop(p, who, 'Bring me ingredients and I will bring you regret, bottled.', ['might', 'stone'].map(k => { const o = D.POTIONS[k]; return [o.n, 'elixir', o.silver, o.d + '. Needs ' + Object.entries(o.cost).map(([m, c]) => `${c} ${D.MATS[m][0]}`).join(', '), null, () => p.pot[k]++, o.cost]; }).concat([[...this.tonicFor(p, l, .5), { cloth: 2 }]]));
    }
  }
  /* what stands next on the road, and whether these heroes are dressed for it */
  ready(p) {
    const W = this.w, n = D.CHAPTERS.length, C = W.q < 8 ? D.CHAPTERS[0] : W.q < 11 ? D.CHAPTERS[1] : D.CHAPTERS[2], down = W.q === 10 || W.q >= 13, lv = Math.min(...p.heroes.map(h => h.c.lv)), g = Math.min(...p.heroes.map(h => gearLv(h.c))), L = down ? C.flv : C.lv, G = W.q < 8 ? 1 : down ? C.fgear - 5 : C.gear - 1, where = down ? C.crypt : C.region, broke = p.heroes.some(h => Object.values(h.c.eq).some(it => it && cond(it) <= 0)); void n; if (W.q >= 13 && lv >= D.MAX_LEVEL) return `You have outgrown my advice. Deepest floor so far: ${W.deepest}. The next one is always worse.`;
    const back = W.q >= 8 ? D.CHAPTERS[W.q >= 11 ? 1 : 0].crypt : 'the heath'; return `Next is ${where}. I would send people of level ${Math.max(1, L - 1)} with gear around ${G}. You are level ${lv}, and the worst dressed of you wears gear ${g}. ` + (broke ? 'Something you wear is broken. See Gorm before anything else.' : lv >= L - 1 && g >= G ? 'You are ready. Go.' : `You are not ready. ${W.q >= 8 && !down ? `Go down into ${back} and do a few floors.` : W.q >= 8 ? 'Take the first floors slowly, and repeat them.' : 'Stay on the heath a while.'}`);
  }
  tonicFor(p, l, k) { return ['Red Tonic', 'tonic', Math.round((10 + l * 3) * k), `You carry ${p.pot.tonic} of ${this.D_.tonics}`, null, () => p.pot.tonic++]; }
  /* traders keep you dressed, no more: plain work, a little behind your level */
  stock(w, l, slots, p) { l = Math.max(1, l - 1); const key = w + ':' + p.id + ':' + l, o = this.stocks[key] = this.stocks[key] || slots.flatMap(s => s === 'weapon' || s === 'armour' ? p.classes.map(c => make(s, c, l, R() < .25 ? 0 : 1)) : [make(s, KEYS[0], l, R() < .25 ? 0 : 1)]).slice(0, 14); return o.map(it => [itemName(it), null, Math.round(it.v * 9 + 8), '', it, () => { this.stocks[key] = o.filter(x => x !== it); p.bag.push(it); }]); }
  openShop(p, n, t, l) { p.shop = l; p.ev.push(['shop', n, t, l.map(([a, i, c, d, it, , m]) => [a, i, c, d, it, m || null]), p.at.k]); }
  nearAt(p, k) { const h = this.act(p); return p.at && h.z === p.at.z && H(h.x - p.at.x, h.y - p.at.y) < 5 && (!k || p.at.k === k); }
  /* ---------- wishes from players: everything is checked here ---------- */
  cmd(pid, m) {
    const p = this.players.get(pid); if (!p || !m || typeof m !== 'object') return; const h = this.act(p), z = h.z, I = v => Number.isInteger(v), C = k => typeof k === 'string' && p.classes.includes(k) ? p.chars[k] : null, HE = k => p.heroes.find(o => o.cls === k), fin = Number.isFinite, item = i => I(i) && i >= 0 && i < p.bag.length ? p.bag[i] : null, done = () => { p.dirty = true; };
    switch (m.t) {
      case 'move': h.casting = null; if (!h.down && fin(m.x) && fin(m.y)) { h.tgt = h.goal = null; h.dirv = null; this.go(h, clamp(m.x, .5, z.geo.W - .5), clamp(m.y, .5, z.geo.H - .5)); } break;
      case 'dir': if (fin(m.x) && fin(m.y)) { h.dirv = m.x || m.y ? [clamp(m.x, -1, 1), clamp(m.y, -1, 1)] : null; h.dirt = this.t; } break;
      case 'hit': { const e = z.ents.find(e => e.id === m.id && e.team === 2 && e.hp > 0); if (e && !h.down) { h.tgt = e; h.goal = null; h.dirv = null; } break; }
      case 'use': { if (h.down) break; let g = null; if (typeof m.portal === 'string') { const q = this.gates2(z).find(q => q[0] === m.portal); if (q) g = { portal: q[0], x: q[1], y: q[2] }; } else if (m.loot) { const l = z.loots.find(o => o.id === m.loot && o.p === p.who); if (l) g = { loot: l.id, x: l.x, y: l.y }; } else if (m.npc) { const e = z.ents.find(e => e.id === m.npc && e.npc); if (e) g = { npc: e.id, x: e.x, y: e.y }; } else { const u = z.geo.uses.find(u => u.id === m.use); if (u) g = { use: u.id, x: u.x, y: u.y }; } if (g) { h.tgt = null; h.dirv = null; h.goal = g; if (H(g.x - h.x, g.y - h.y) >= 1.7) this.go(h, g.x, g.y); } break; }
      case 'cast': if (I(m.i)) { h.byHand = 1; this.cast(h, m.i, m.id); h.byHand = 0; } break;
      case 'drink': if (D.POTIONS[m.k]) this.tonic(h, m.k); break;
      case 'lead': { const o = p.heroes.find(o => o.id === m.id); if (o && !o.down) { p.active = o.id; o.path = []; o.goal = null; h.dirv = null; done(); } break; }
      case 'opt': { const o = p.dlg?.[m.i]; p.dlg = null; if (o?.[1] && this.nearAt(p)) o[1](); break; }
      case 'equip': { const it = item(m.i); if (!it || it.k !== 'gear') break; const c = C(it.cls || m.c), o = c && HE(c.cls); if (!o) { this.say(p, 'Nobody here can use that', 'bad'); break; } if (c.lv < needLv(it)) { this.say(p, `Requires level ${needLv(it)}: ${itemName(it)}`, 'bad'); break; } const old = c.eq[it.slot]; p.bag.splice(m.i, 1); c.eq[it.slot] = it; if (old) p.bag.splice(m.i, 0, old); this.refit(o); p.ev.push(['snd', 'equip']); break; }
      case 'off': { const c = C(m.c), it = c && Object.hasOwn(c.eq, m.s) && c.eq[m.s]; if (!it) break; if (!this.stow(p, it)) { this.say(p, 'Your bags are full', 'bad'); break; } c.eq[m.s] = null; this.refit(HE(m.c)); break; }
      case 'swap': if (item(m.i) && item(m.j)) { [p.bag[m.i], p.bag[m.j]] = [p.bag[m.j], p.bag[m.i]]; done(); } break;
      case 'toss': { const it = item(m.i); if (it) { p.bag.splice(m.i, 1); this.dropLoot(z, h.x, h.y, [it], p); done(); } break; }
      case 'sell': { const it = item(m.i); if (it && p.shop && this.nearAt(p)) { p.bag.splice(m.i, 1); p.silver += it.v; this.say(p, `Sold ${itemName(it)} for ${it.v} silver`); p.ev.push(['snd', 'coin']); done(); } break; }
      case 'junk': if (p.shop && this.nearAt(p)) { let s = 0; p.bag = p.bag.filter(it => { if (it.q > (m.q === 1 ? 1 : 0)) return true; s += it.v; return false; }); if (s) { p.silver += s; this.say(p, `Sold the lot for ${s} silver`); p.ev.push(['snd', 'coin']); } done(); } break;
      case 'buy': { const o = I(m.i) && p.shop?.[m.i]; if (!o || !this.nearAt(p) || p.silver < o[2]) break; if (o[6] && Object.entries(o[6]).some(([k, n]) => p.mats[k] < n)) { this.say(p, 'You lack the materials', 'bad'); break; } if (o[1] === 'tonic' && p.pot.tonic >= this.D_.tonics) { this.say(p, 'You cannot carry more tonics', 'bad'); break; } if (o[4] && p.bag.length >= bagCap(p)) { this.say(p, 'Your bags are full', 'bad'); break; } p.silver -= o[2]; if (o[6]) for (const k in o[6]) p.mats[k] -= o[6][k]; o[5](); this.say(p, 'Bought: ' + o[0]); p.ev.push(['snd', 'coin']); done(); const n = z.ents.find(e => e.npc && e.act === p.at.k); if (n) this.npc(p, n); break; }
      case 'sellmat': if (D.MATS[m.k] && p.mats[m.k] > 0 && this.nearAt(p, 'hesper')) { p.mats[m.k]--; p.silver += Math.max(1, D.MATS[m.k][1] / 3 | 0); done(); const n = z.ents.find(e => e.act === 'hesper'); if (n) this.npc(p, n); } break;
      case 'forge': { if (!this.nearAt(p, 'gorm')) break; const c = m.c && C(m.c), it = c ? Object.hasOwn(c.eq, m.s) && c.eq[m.s] : item(m.i); if (!it || it.k !== 'gear') break; const u = upCost(it); if (!u) { this.say(p, 'It cannot be improved further', 'bad'); break; } if (p.silver < u.silver || Object.entries(u.mats).some(([k, n]) => p.mats[k] < n)) { this.say(p, 'You lack the silver or the materials', 'bad'); break; } p.silver -= u.silver; for (const k in u.mats) p.mats[k] -= u.mats[k]; it.up = (it.up || 0) + 1; it.v = Math.round(it.v * 1.15); this.say(p, 'Gorm hands back ' + itemName(it)); if (c) this.refit(HE(m.c)); p.ev.push(['snd', 'forge']); done(); break; }
      case 'melt': { const it = item(m.i); if (!it || it.k !== 'gear' || !this.nearAt(p, 'gorm')) break; p.bag.splice(m.i, 1); for (const [k, n] of Object.entries(meltOf(it))) this.mat(p, k, n); p.ev.push(['snd', 'forge']); done(); break; }
      case 'stash': { if (!this.nearAt(p, 'stash')) break; if (m.out) { if (!I(m.i) || !p.stash[m.i]) break; if (!this.stow(p, p.stash[m.i])) { this.say(p, 'Your bags are full', 'bad'); break; } p.stash.splice(m.i, 1); } else { const it = item(m.i); if (!it) break; if (p.stash.length >= 40) { this.say(p, 'The stash is full', 'bad'); break; } p.bag.splice(m.i, 1); p.stash.push(it); } done(); break; }
      case 'attr': { const c = C(m.c); if (c && c.pts > 0 && Object.hasOwn(D.ATTR, m.a)) { c.pts--; c.at[m.a]++; this.refit(HE(m.c)); } break; }
      case 'tal': { const c = C(m.c), b = CLASS[m.c]?.tree[m.b], t = b?.t[m.i]; if (c && t && talentState(c, m.b, t).open) { c.tal[t[0]] = (c.tal[t[0]] || 0) + 1; c.tp--; this.refit(HE(m.c)); if (t[5].sig) this.say(p, `${c.name} learns ${ABIL[t[5].sig].n}`); p.ev.push(['snd', 'page']); } break; }
      case 'respec': { const c = C(m.c), cost = c && c.lv * 5; if (!c || z.fight || p.silver < cost) { if (c && p.silver < cost) this.say(p, `Starting over costs ${cost} silver`, 'bad'); break; } p.silver -= cost; c.tal = {}; c.tp = c.lv - 1; c.at = { mi: 0, wi: 0, vi: 0, sp: 0, lu: 0 }; c.pts = 3 * (c.lv - 1); this.refit(HE(m.c)); break; }
      case 'chat': { const s = String(m.s || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 160); if (s) { this.say(null, s, 'chat', p.name); this.ev(z, 'say', h.id, s, '', ''); } break; }
      case 'home': if (h.down || h.casting) break; if (z.id === 'parish') { this.say(p, p.portal ? 'Your portal stands by the inn road, south-east of the well' : 'You are already home'); break; } if (z.boss?.on) { this.say(p, 'Not while it is watching', 'bad'); break; } h.tgt = h.goal = null; h.path = []; h.dirv = null; h.casting = { id: 'portal', t: 0, d: 3, n: 'Opening a portal' }; this.snd(z, 'bless', h.x, h.y); break;
    }
  }
  /* ---------- time ---------- */
  tick(dt) {
    this.t += dt; for (const z of [...this.zones.values()]) {
      const crowd = z.ents.some(e => e.hero); if (!crowd) { z.idle = (z.idle || 0) + dt; continue; } z.idle = 0; z.fight = z.ents.some(e => e.team === 2 && e.hp > 0 && e.tgt);
      for (const e of [...z.ents]) {
        e.at += dt; for (const k of ['stun', 'slow', 'ice']) if (e[k] > 0) e[k] -= dt; if (e.hit && e.an === 2 && e.at >= e.hit.at) { const h = e.hit; e.hit = null; if (e.hp > 0) this.strike(e, h.t); }
        if (e.team === 2 && e.hp <= 0) { e.dead += dt; continue; } if (e.pet && e.hp <= 0) { e.dead += dt; if (e.dead > 1.5) this.drop1(e); continue; }
        if (e.hero) this.hero(e, dt); else if (e.pet) this.petMind(e, dt); else if (e.team === 2) this.foeMind(e, dt); else if (e.sim) { e.think -= dt; if (e.think <= 0) { e.think = rnd(5, 14); if (R() < .35) this.ev(z, 'say', e.id, pick(e.lines || D.CHATTER), '', ''); else { const [a, b] = pick(e.spots), x = a + rnd(-.6, .6), y = b + rnd(-.6, .6); if (!z.geo.solid(x, y, .3)) this.go(e, x, y); } } this.anim(e, this.walk(e, dt)); }
      }
      this.hazards(z, dt); const a = z.ents.filter(e => e.team && e.hp > 0 && !e.down); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j], dx = q.x - p.x, dy = q.y - p.y, m = p.big || q.big ? 1.05 : p.team !== q.team ? .5 : p.team === 2 ? .74 : .3; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = H(dx, dy) || .01; if (d < m) { const k = Math.min((m - d) * .5 * Math.min(1, dt * 10), .5 * dt), ux = dx / d * k, uy = dy / d * k; if (!q.big && !q.f?.still && !z.geo.solid(q.x + ux, q.y + uy)) { q.x += ux; q.y += uy; } if (!p.big && !p.f?.still && !z.geo.solid(p.x - ux, p.y - uy)) { p.x -= ux; p.y -= uy; } } }
      z.shots = z.shots.filter(s => { if (s.vx !== undefined) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0 || !z.geo.sees(s.x, s.y, s.x + .01, s.y + .01) || z.geo.g[s.y | 0]?.[s.x | 0] === '0' || z.geo.g[s.y | 0]?.[s.x | 0] === undefined) return false; const h = z.ents.find(e => e.team === 1 && e.hp > 0 && !e.down && H(e.x - s.x, e.y - s.y) < .5); if (h) { this.hurt(h, s.v, s.src); this.ev(z, 'burst', r2(s.x), r2(s.y), s.c, 8); return false; } return true; } const dx = s.b.x - s.x, dy = s.b.y - s.y, d = H(dx, dy), v = 9 * dt; if (s.b.hp <= 0 || s.b.down || s.b.z !== z) return false; if (d < v + .15) { this.hurt(s.b, s.v, s.src); if (s.fire && s.b.hp > 0) this.ignite(s.b, s.src, s.fire); this.ev(z, 'burst', r2(s.x), r2(s.y), s.c, 6); return false; } s.x += dx / d * v; s.y += dy / d * v; s.z += (30 - s.z) * dt * 3; return true; });
      this.marks(z, dt); z.loots = z.loots.filter(l => this.t - l.t < 600 || l.items.some(i => i.q >= 3));
      const hs = z.ents.filter(e => e.hero); z.ents = z.ents.filter(e => { if (e.team !== 2 || e.hp > 0 || e.dead < 6) return true; if (!e.big && !e.tag && !z.geo.depth && !e.f.still && !e.champ) z.pend.push([e.k, e.hx, e.hy, e.lv, this.t + 45]); return false; });
      z.pend = z.pend.filter(r => { if (this.t < r[4] || hs.some(h => H(h.x - r[1], h.y - r[2]) < 9)) return true; this.scatter(z, r[0], 1, r[1], r[2], .5, r[3]); return false; });
      /* the last one standing may have left or gone home while others lay fallen */
      if (hs.length) { if (z.ents.some(h => h.hero && !h.down)) z.wipe = 0; else if (!(z.wipe > 0)) z.wipe = 2.4; }
      if (z.wipe > 0 && (z.wipe -= dt) <= 0) { z.marks = []; for (const e of z.ents) if (e.team === 2) { e.tgt = null; e.back = 1; } const town = this.zone('parish'); for (const h of hs) { this.drop1(h); this.unsummon(h); h.z = town; [h.x, h.y] = town.geo.start; h.x += (h.i % 2) * .7; h.path = []; h.tgt = h.goal = null; h.down = 0; h.hp = h.mhp; h.an = 0; h.stun = 0; town.ents.push(h); h.p.portal = null; h.dot = null; h.casting = null; h.mp = h.mmp; h.p.dirty = true; } if (this.w.diff === 'grim') for (const p of new Set(hs.map(h => h.p))) if (p.sock && p.silver > 9) { const s = Math.round(p.silver * .1); p.silver -= s; this.say(p, `The dead kept ${s} silver`, 'bad'); } for (const p of new Set(hs.map(h => h.p))) if (p.sock) this.say(p, 'You wake in Harrowfen, muddy and alive. Your gear is not', 'bad'); this.banner(town, 'You wake in Harrowfen'); }
    }
  }
  /* ---------- what a player sees ---------- */
  snap(pid) {
    const p = this.players.get(pid), h = this.act(p), z = h.z, near = o => Math.abs(o.x - h.x) < 26 && Math.abs(o.y - h.y) < 26, W = this.w;
    const o = { t: 's', n: r2(this.t), z: z.id, zv: z.ver, seed: z.geo.seed || 0, me: p.active, f: z.fight ? 1 : 0, q: W.q, e: z.ents.filter(near).map(e => [e.id, e.look || e.k, r2(e.x), r2(e.y), e.dir, e.an, r2(e.at), Math.ceil(e.hp), Math.round(e.mhp), (e.shield > 0 || e.rampart > 0 ? 1 : 0) | (e.burn > 0 ? 2 : 0) | (e.ice > 0 ? 4 : 0) | (e.champ ? 8 : 0) | (e.curse > 0 ? 16 : 0) | (e.down ? 32 : 0) | (e.ward > 0 ? 64 : 0) | (e.stun > 0 ? 128 : 0) | (e.pyre > 0 ? 256 : 0) | (e.tempest > 0 ? 512 : 0) | (e.dot ? e.dot.kind === 'burn' ? 1024 : 2048 : 0) | (e.hunt > 0 ? 4096 : 0) | (e.lock ? 8192 : 0) | (e.hero && e.slow > 0 ? 16384 : 0), e.team, e.lv || 0, e.hero || e.npc || e.sim || e.team === 2 ? e.name : 0, e.npc ? e.act : e.big ? 1 : 0, r2(e.dead || 0)]),
      s: z.shots.filter(near).map(s => [s.id, r2(s.x), r2(s.y), Math.round(s.z), s.c, s.big ? 1 : 0]), m: z.marks.map(m => [r2(m.x), r2(m.y), m.r, r2(m.t / m.d), m.kind]), l: z.loots.filter(l => l.p === p.who).map(l => { const b = l.items.reduce((a, b) => b.q > a.q ? b : a); return [l.id, r2(l.x), r2(l.y), itemName(b) + (l.items.length > 1 ? ' +' + (l.items.length - 1) : ''), b.q]; }),
      p: [...this.players.values()].flatMap(q => q.heroes.map(o => [o.id, o.cls, o.name, Math.ceil(o.hp), Math.round(o.mhp), o.c.lv, o.down ? 1 : 0, q.id === pid ? 1 : 0, o.z.id, o.c.eq.armour ? lookOf(o.c.eq.armour.il) : 0, r2(o.x), r2(o.y), Math.floor(o.mp), Math.round(o.mmp), o.casting ? [o.casting.n, r2(o.casting.t / o.casting.d)] : 0, o.sip > 0 ? Math.ceil(o.sip) : 0, Object.values(o.c.eq).reduce((a, it) => it ? Math.min(a, cond(it)) : a, 100)])), po: this.gates2(z).map(([i, x, y, l]) => [i, r2(x), r2(y), l]), c: Object.fromEntries(p.heroes.map(o => [o.id, Object.fromEntries(Object.entries(o.cds).map(([k, v]) => [k, r2(v)]))])), tg: h.tgt?.id || 0, b: z.boss?.on ? [z.boss.name, z.boss.hp / z.boss.mhp, z.boss.lv] : 0, ev: p.ev };
    p.ev = []; if (p.dirty) { p.dirty = false; o.you = { chars: p.chars, classes: p.classes, bag: p.bag, bags: p.bags, stash: p.stash, silver: p.silver, mats: p.mats, pot: p.pot, buff: Object.fromEntries(Object.entries(p.buff).map(([k, v]) => [k, Math.max(0, Math.round(v - this.t))])) }; o.w = { q: W.q, kills: W.kills, lit: W.lit, lamps: W.lamps, reach: W.reach, pages: W.pages, diff: W.diff, deepest: W.deepest, slain: W.slain, opened: Object.keys(W.opened).filter(k => k.startsWith(z.id + ':') && (!this.multi || k.endsWith(':' + p.who) || k.includes(':seal'))) }; } return o;
  }
}
export function upCost(it) { const u = it.up || 0; if (u >= 5 || it.k !== 'gear') return null; const m = it.slot === 'armour' ? 'cloth' : it.slot === 'neck' || it.slot === 'ring' ? 'bone' : 'iron', mats = { [m]: 2 + u * 2 }; if (u >= 2) mats.ash = u - 1; if (u >= 4) mats.resin = 2; return { silver: (10 + it.il * 6) * (u + 1), mats }; }
export function meltOf(it) { const m = it.slot === 'armour' ? 'cloth' : it.slot === 'neck' || it.slot === 'ring' ? 'bone' : 'iron', o = { [m]: 1 + (it.q > 1 ? 1 : 0) + (it.il > 7 ? 1 : 0) }; if (it.q >= 3) o.ash = it.q - 2; if (it.q === 5) o.resin = 2; return o; }
/* saves from version 0.1 keep story, level and gear */
export function migrate(o) {
  const lv = clamp(o.lv || 1, 1, D.MAX_LEVEL), p = newPlayer('', [...KEYS]), il = t => [Math.max(1, Math.min(2, lv)), 4, Math.max(6, lv)][t] || 1, conv = it => { if (it.k !== 'gear') return it.i in D.JUNK ? junk(it.i) : null; const n = make(it.slot, it.cls || KEYS[0], il(it.t), clamp(it.q, 0, 4)); n.cls = it.cls; return n; };
  for (const k of KEYS) { const c = newChar(k, lv); if (o.at?.[k]) { const a = o.at[k]; for (const x in D.ATTR) c.at[x] = a[x] | 0; c.pts = a.pts | 0; } if (o.eq?.[k]) for (const s in o.eq[k]) if (o.eq[k][s]) c.eq[s] = conv(o.eq[k][s]); p.chars[k] = c; }
  p.bag = (o.bag || []).map(conv).filter(Boolean); p.bags = clamp(o.bags || 1, 1, 5); p.silver = o.pearls | 0; p.pot.tonic = o.tonics | 0; return { world: { q: clamp(o.q | 0, 0, 8), kills: o.kills | 0, lit: o.lit || [0, 0, 0], slain: o.won ? { boss: 1 } : {}, pages: o.won ? 1 : 0 }, player: p };
}
