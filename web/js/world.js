/* Zone geometry: hand-made regions from map files, crypt floors from a seed.
   Browser and server build the same floor from the same seed, so only the seed travels. */
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const H = Math.hypot;

/* a trap is quiet, then shows itself (warn), then strikes */
export const trapState = (q, t) => { const p = (t + q.ph) % q.per, on = q.k === 'vent' ? 1.6 : .55, warn = .8; return p > q.per - on ? 2 : p > q.per - on - warn ? 1 : 0; };

export class Geo {
  constructor(id, W, HH, g, props, uses) {
    Object.assign(this, { id, W, H: HH, g, props, uses });
    this.block = new Uint8Array(W * HH);
    for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) this.block[y * W + x] = g[y][x] === '0' || g[y][x] === '6' ? 1 : 0;
    this.index();
  }
  index() {
    const { W, H: HH } = this; this.cols = (W >> 2) + 2; this.buckets = [];
    for (const p of this.props) if (p[3]) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((p[2] >> 2) + j) * this.cols + (p[1] >> 2) + i; (this.buckets[k] = this.buckets[k] || []).push(p); }
    this.nav = new Uint8Array(W * HH);
    for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) this.nav[y * W + x] = this.solid(x + .5, y + .5, .24) ? 1 : 0;
  }
  cell(x, y) { return x < 0 || y < 0 || x >= this.W || y >= this.H ? 1 : this.block[(y | 0) * this.W + (x | 0)]; }
  solid(x, y, r = .22) {
    if (this.cell(x - r, y - r) || this.cell(x + r, y - r) || this.cell(x - r, y + r) || this.cell(x + r, y + r)) return true;
    for (const p of this.buckets[(y >> 2) * this.cols + (x >> 2)] || []) if (H(x - p[1], y - p[2]) < p[3] + r * .6) return true;
    return false;
  }
  clear(a, b, x, y) { const d = H(x - a, y - b), n = Math.ceil(d / .2); for (let i = 1; i <= n; i++) if (this.solid(a + (x - a) * i / n, b + (y - b) * i / n)) return false; return true; }
  /* sight ignores furniture: only walls and forest stop a bolt */
  sees(a, b, x, y) { const d = H(x - a, y - b), n = Math.ceil(d / .3); for (let i = 1; i < n; i++) { const u = a + (x - a) * i / n | 0, v = b + (y - b) * i / n | 0; if (this.g[v]?.[u] === undefined || this.g[v][u] === '0') return false; } return true; }
  path(a, b, x, y) {
    if (this.clear(a, b, x, y)) return [[x, y]];
    const { W, H: HH, nav } = this, N = W * HH;
    const close = (px, py) => { const c = (py | 0) * W + (px | 0); if (px >= 0 && py >= 0 && px < W && py < HH && !nav[c]) return c; let bd = 1e9, bc = -1; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const u = (px | 0) + i, v = (py | 0) + j; if (u < 0 || v < 0 || u >= W || v >= HH || nav[v * W + u]) continue; const d = H(u + .5 - px, v + .5 - py); if (d < bd) { bd = d; bc = v * W + u; } } return bc; };
    const s = close(a, b), e = close(x, y); if (s < 0 || e < 0) return [];
    const G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [], ex = e % W, ey = e / W | 0;
    const push = (n, f) => { let i = heap.length; heap.push([f, n]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t[1]; };
    G[s] = 0; push(s, 0); let best = s, bh = 1e9, ok = false;
    while (heap.length) {
      const c = pop(); if (done[c]) continue; done[c] = 1; const cx = c % W, cy = c / W | 0, h = H(cx - ex, cy - ey); if (h < bh) { bh = h; best = c; } if (c === e) { ok = true; break; }
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const u = cx + i, v = cy + j; if (u < 0 || v < 0 || u >= W || v >= HH) continue; const n = v * W + u; if (nav[n] || done[n] || (i && j && (nav[cy * W + u] || nav[v * W + cx]))) continue; const q = G[c] + (i && j ? 1.414 : 1); if (q < G[n]) { let shut = false; for (const k of [.25, .5, .75]) if (this.solid(cx + .5 + i * k, cy + .5 + j * k, .19)) { shut = true; break; } if (shut) continue; G[n] = q; from[n] = c; push(n, q + H(u - ex, v - ey)); } }
    }
    const p = []; for (let c = ok ? e : best; c >= 0 && c !== s; c = from[c]) p.push([c % W + .5, (c / W | 0) + .5]); p.reverse(); if (ok && !this.solid(x, y)) p.push([x, y]);
    const o = []; let px = a, py = b; for (let i = 0; i < p.length; i++) { if (i < p.length - 1 && this.clear(px, py, ...p[i + 1])) continue; o.push(p[i]); [px, py] = p[i]; } return o;
  }
}

/* uses: things a hero can walk to and use. t: exit, fire, chest, stash, npc handled by the rules */
export function buildZone(id, maps, seed = 1) {
  if (id === 'parish') {
    const m = maps.parish, props = m.props.map(p => [...p]); let b = 0; const uses = [];
    for (const p of props) if (p[0] === 'beacon') { p[4] = b; uses.push({ id: 'fire' + b, t: 'fire', i: b++, x: p[1], y: p[2] }); }
    props.push(['mausoleum', 52.2, 12.1, 1.15], ['signpost', 3.6, 24.4, .25], ['bench', 9.6, 19.1, .5], ['chest', 17.2, 23.9, .4]);
    uses.push({ id: 'crypt', t: 'exit', to: 'crypt1', x: 52.2, y: 13.9, label: 'The crypt' }, { id: 'west', t: 'exit', to: 'fen', x: 1.6, y: 22.5, label: 'West road: the Sunken Fen' }, { id: 'stash', t: 'stash', x: 17.2, y: 23.9, label: 'Stash' });
    const z = new Geo(id, m.W, m.H, m.g, props, uses); z.name = 'Harrowfen'; z.start = [10.6, 24.6]; z.from = { crypt1: [52.2, 14.6], fen: [3, 22.5] }; z.light = 1; return z;
  }
  if (id === 'fen') {
    const m = maps.fen, props = m.props.map(p => [...p]), uses = [{ id: 'east', t: 'exit', to: 'parish', x: 3.4, y: 22.6, label: 'Back to Harrowfen' }]; let c = 0;
    for (const p of props) if (p[0] === 'chest') { p[4] = 'chest' + c; uses.push({ id: 'chest' + c++, t: 'chest', x: p[1], y: p[2], label: 'Chest' }); }
    const z = new Geo(id, m.W, m.H, m.g, props, uses); z.name = 'The Sunken Fen'; z.start = [5.6, 22.6]; z.from = { parish: [5.6, 22.6] }; z.light = .9; return z;
  }
  const depth = +id.slice(5), R = rng(seed * 7919 + depth * 104729), W = 60, HH = 60, g = Array.from({ length: HH }, () => Array(W).fill('0')), rooms = [];
  const boss = depth === 3 || (depth > 3 && depth % 5 === 0), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  for (let t = 0; t < 900 && rooms.length < (boss ? 9 : 14); t++) { const last = boss && !rooms.length, w = last ? 15 : ri(6, 11), h = last ? 15 : ri(6, 11), x = ri(2, W - w - 3), y = ri(2, HH - h - 3); if (rooms.some(r => x < r.x + r.w + 2 && r.x < x + w + 2 && y < r.y + r.h + 2 && r.y < y + h + 2)) continue; rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) }); }
  const dig = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < HH - 1) g[y][x] = '5'; };
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) dig(x, y);
  /* boss hall first, then join every room to its nearest joined neighbour, plus one loop */
  const joined = [rooms[0]], rest = rooms.slice(1), order = [rooms[0]];
  const link = (a, b) => { const turn = R() < .5; for (let k = 0; k < 2; k++) { const y1 = turn ? a.cy : b.cy, x1 = turn ? b.cx : a.cx; for (let x = Math.min(a.cx, b.cx); x <= Math.max(a.cx, b.cx) + 1; x++) dig(x, y1 + k); for (let y = Math.min(a.cy, b.cy); y <= Math.max(a.cy, b.cy) + 1; y++) dig(x1 + k, y); } };
  while (rest.length) { let bi = 0, bj = 0, bd = 1e9; rest.forEach((r, i) => joined.forEach((q, j) => { if (boss && q === rooms[0] && joined.length > 1) return; const d = H(r.cx - q.cx, r.cy - q.cy); if (d < bd) { bd = d; bi = i; bj = j; } })); link(joined[bj], rest[bi]); order.push(rest[bi]); joined.push(rest.splice(bi, 1)[0]); }
  if (!boss && rooms.length > 4) link(rooms[1], rooms[rooms.length - 1]); if (rooms.length > 8) link(rooms[2], rooms[rooms.length - 3]);
  const goal = rooms[0]; let start = rooms[1], sd = 0; for (const r of rooms.slice(1)) { const d = H(r.cx - goal.cx, r.cy - goal.cy); if (d > sd) { sd = d; start = r; } }
  const rows = g.map(r => r.join('')), at = (x, y) => rows[y]?.[x] || '0', props = [], uses = [];
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { if (at(x, y) !== '0') continue; let near = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (at(x + i, y + j) !== '0') near = true; if (!near) continue; const front = at(x, y + 1) !== '0' || at(x + 1, y) !== '0' || at(x + 1, y + 1) !== '0', behind = at(x, y - 1) !== '0' || at(x - 1, y) !== '0' || at(x - 1, y - 1) !== '0'; props.push([behind ? 'wallow' : front && at(x, y + 1) !== '0' && R() < .1 ? 'wallb' : 'wall', x + .5, y + .5, 0]); }
  const put = (k, x, y, r) => props.push([k, x, y, r]), chests = [];
  rooms.forEach((r, i) => {
    const x0 = r.x + 1, x1 = r.x + r.w - 1, y0 = r.y + 1, y1 = r.y + r.h - 1;
    put('torch', r.x + .5, r.y + .5, .18); if (R() < .6 || r === goal) put('torch', r.x + r.w - .5, r.y + .5, .18);
    if (r === goal && boss) { for (const [a, b] of [[2.5, 2.5], [r.w - 2.5, 2.5], [2.5, r.h - 2.5], [r.w - 2.5, r.h - 2.5]]) put('pillar', r.x + a, r.y + b, .5); put('brazier', r.x + r.w - 1.2, r.y + r.h / 2, .35); put('brazier', r.x + r.w / 2, r.y + r.h - 1.2, .35); return; }
    if (r === start) return;
    if (r.w > 6 && r.h > 6 && R() < .5) for (const [a, b] of [[x0 + .8, y0 + .8], [x1 - .8, y0 + .8], [x0 + .8, y1 - .8], [x1 - .8, y1 - .8]]) put('pillar', a, b, .5);
    else if (R() < .75) for (let k = 0, n = ri(1, 3); k < n; k++) put('coffin', r.x + 1.4 + k * 1.9, r.y + 1.2, .5);
    if (R() < .5) put('candles', r.x + 1.1 + R() * (r.w - 2.2), r.y + r.h - 1.1, 0); if (R() < .4) put('barrel', r.x + r.w - .7, r.y + r.h - .8, .32);
    if (chests.length < 3 && i > 1 && R() < .55) { const c = 'chest' + chests.length; chests.push(c); props.push(['chest', r.cx + .5, r.cy + .5, .4, c]); uses.push({ id: c, t: 'chest', x: r.cx + .5, y: r.cy + .5, label: 'Chest' }); }
  });
  /* wax seals hold the way down: they sit in the rooms farthest from the stairs up */
  const far = rooms.filter(r => r !== start && r !== goal).sort((a, b) => H(b.cx - start.cx, b.cy - start.cy) - H(a.cx - start.cx, a.cy - start.cy)), seals = [];
  for (const r of [far[0], far[far.length >> 1], far[2]]) if (r && !seals.includes(r) && seals.length < (boss ? 2 : 3)) { const i = seals.length; seals.push(r); r.seal = i; props.push(['sealstone', r.x + r.w - 1.6, r.y + 1.6, .4, 'seal' + i]); uses.push({ id: 'seal' + i, t: 'seal', i, x: r.x + r.w - 1.6, y: r.y + 1.6, label: 'Wax seal' }); }
  /* traps tick on the world's clock, so everyone sees the same ones: k, x, y, radius, period, phase */
  const traps = [], safe = (x, y) => H(x - start.cx, y - start.cy) > 5 && !uses.some(u => H(u.x - x, u.y - y) < 1.4) && !props.some(p => p[3] && H(p[1] - x, p[2] - y) < p[3] + .5), inRoom = (x, y) => rooms.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  for (let t = 0, n = 0; t < 900 && n < 7 + Math.min(9, depth * 2); t++) { const x = ri(1, W - 2), y = ri(1, HH - 2); if (at(x, y) === '0' || inRoom(x, y) || traps.some(q => H(q.x - x - .5, q.y - y - .5) < 3) || !safe(x + .5, y + .5)) continue; traps.push({ k: 'spikes', x: x + .5, y: y + .5, r: .75, per: 3.2, ph: R() * 3.2 }); n++; }
  for (const r of rooms) { if (r === start || (boss && r === goal) || R() < .45) continue; const k = depth > 1 && R() < .5 ? 'vent' : 'jet'; for (let i = 0, n = ri(2, 4); i < n; i++) { const x = r.x + 1.3 + R() * (r.w - 2.6), y = r.y + 1.3 + R() * (r.h - 2.6); if (safe(x, y) && !traps.some(q => H(q.x - x, q.y - y) < 2)) traps.push({ k, x, y, r: k === 'jet' ? .95 : 1.35, per: k === 'jet' ? 4.2 : 6, ph: i * 1.1 }); } }
  /* stairs keep their distance from corridors by standing in the room's middle */
  props.push(['stairs', start.cx + .5, start.cy + .5, .5]); uses.push({ id: 'up', t: 'exit', to: depth === 1 ? 'parish' : 'crypt' + (depth - 1), x: start.cx + .5, y: start.cy + .5, label: depth === 1 ? 'Up to the burial yard' : 'Up' });
  uses.push({ id: 'down', t: 'exit', to: 'crypt' + (depth + 1), x: goal.cx + .5, y: goal.cy + .5, label: 'Down to floor ' + (depth + 1), boss }); props.push(['stairs', goal.cx + .5, goal.cy + .5, boss ? 0 : .5, boss ? 'down' : undefined]);
  /* furniture may never seal a room: if anything is out of reach, clear the furniture */
  const first = new Geo(id, W, HH, rows, props, uses), sx = start.cx + .5, sy = start.cy + 1.7, shut = uses.some(u => { const e = first.path(sx, sy, u.x, u.y).at(-1) || [sx, sy]; return H(e[0] - u.x, e[1] - u.y) > 1.7; });
  const kept = shut ? props.filter(p => !['pillar', 'coffin', 'barrel'].includes(p[0])) : props;
  const z = shut ? new Geo(id, W, HH, rows, kept, uses) : first; z.name = depth <= 3 ? ['', 'The Upper Crypt', 'The Ossuary', "The Prioress's Hall"][depth] : 'The Deep Tithe'; z.depth = depth; z.seed = seed; z.boss = boss; z.rooms = rooms; z.seals = seals.length; z.traps = traps; z.goal = goal; z.room0 = start; z.start = [start.cx + .5, start.cy + 1.7]; z.from = {}; z.back = [goal.cx + .5, goal.cy + 1.9]; z.light = .62; return z;
}
