// The rules, with no drawing in them. The game steps this and reads G.ev to draw effects and play sounds.
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);

function buildPath(pts, bend = .5) { // corner points -> evenly spaced samples with rounded corners
  const out = [], S = .05, push = (x, y) => out.push([x, y]);
  let cur = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], full = dist(...pts[i - 1], ...p), L = dist(...cur, ...p), ux = (p[0] - cur[0]) / L, uy = (p[1] - cur[1]) / L;
    if (!q) { for (let s = 0; s < L; s += S) push(cur[0] + ux * s, cur[1] + uy * s); push(...p); break }
    const M = dist(...p, ...q), R = Math.min(bend, full * .48, M * .48), vx = (q[0] - p[0]) / M, vy = (q[1] - p[1]) / M, a = [p[0] - ux * R, p[1] - uy * R], b = [p[0] + vx * R, p[1] + vy * R];
    for (let s = 0; s < L - R; s += S) push(cur[0] + ux * s, cur[1] + uy * s);
    for (let t = 0; t < 1; t += .05 / Math.max(R, .1) * .6) push((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * p[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * p[1] + t * t * b[1]);
    cur = b;
  }
  const cum = [0]; for (let i = 1; i < out.length; i++) cum.push(cum[i - 1] + dist(...out[i], ...out[i - 1]));
  return { pts: out, cum, len: cum[cum.length - 1] };
}
function onPath(p, d) {
  if (d <= 0) return p.pts[0]; if (d >= p.len) return p.pts[p.pts.length - 1];
  let lo = 0, hi = p.cum.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; p.cum[m] <= d ? lo = m : hi = m }
  const t = (d - p.cum[lo]) / (p.cum[hi] - p.cum[lo] || 1), a = p.pts[lo], b = p.pts[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// x: extras. gen: number of a made-up map, own: code of a map somebody drew, mods: rule changes, plan: { waves, from, boss, hp, cash }, heroes, and what the battle is for (camp, daily, duo)
function newGame(mi, di, mode = 'std', perks = {}, rnd = Math.random, x = {}) {
  const map = x.own && ownMap(x.own) || (x.gen ? randomMap(x.gen) : MAPS[mi]), mods = (x.mods || []).map(k => MODS[k]), mul = k => mods.reduce((a, m) => a * (m[k] || 1), 1), any = k => mods.some(m => m[k]), D0 = DIFFS[di], diff = { ...D0, speed: D0.speed * mul('speed'), crowd: D0.crowd * mul('crowd'), boss: x.plan && x.plan.hp || D0.boss, waves: x.plan ? x.plan.waves : D0.waves }, m = MODES[mode], turn = p => m.rev ? [...p].reverse() : p;
  const lives = m.lives || Math.round((diff.lives + 25 * (perks.luck || 0)) * mul('lives'));
  const G = { mi, di, mode, map, diff, rnd, perks, x, heroes: x.heroes || ['dot'], range: mul('range'), upg: mul('upg'), nosell: any('nosell'), moult: any('darn'), quick: any('hero'), plus: any('plus') ? 1 : 0, cheapK: Object.assign({}, ...mods.map(m => m.cheap || {})), tokens: Math.round((x.plan && x.plan.cash || 650) * mul('cash')) + 100 * (perks.float || 0), lives, maxLives: lives, wave: 0, total: diff.waves, active: false, over: null, endless: false, t: 0,
    did: {}, leak: {}, clinks: {}, boons: {}, guard: 0, rich: 0, eco: 0, mail: [],
    en: [], tw: [], shots: [], puddles: [], mines: [], queue: [], later: [], ev: [], id: 1, pops: 0, stim: 0, cool: { wash: 0, spin: 0 } };
  let paths = map.paths.map(turn);
  if (m.rev) paths = paths.map(p => { const [a, b] = p.slice(-2); return b[0] < 0 ? [...p.slice(0, -1), [.2, b[1]]] : p }); // the basket moves to the old way in
  G.paths = paths.map(p => buildPath(p, map.bend)); G.plan = x.plan; G.wave0 = x.plan ? x.plan.from : 0;
  G.air = ((!m.rev && map.air) || paths.map(p => [p[0], p[p.length - 1]])).map(p => buildPath(p, 2));
  G.ends = paths.map(p => p[p.length - 1]).filter((p, i, a) => a.findIndex(q => q[0] === p[0] && q[1] === p[1]) === i); G.end = G.ends[0];
  // surprises: powder barrels and bridges to tap, and trains that come by themselves
  G.tricks = kegSpots(map).map(([x, y]) => ({ kind: 'keg', x, y, back: 0 }));
  if (map.cut) for (const p of G.paths) for (let i = 1; i < p.pts.length; i++) if ((p.pts[i - 1][0] - map.cut.at) * (p.pts[i][0] - map.cut.at) <= 0 && p.pts[i - 1][0] !== p.pts[i][0]) { const y = p.pts[i][1], old = G.tricks.find(t => t.kind === 'bridge' && Math.abs(t.y - y) < .5), at = [p, p.cum[i]]; if (old) { if (!old.at.some(a => a[0] === p && Math.abs(a[1] - at[1]) < 1)) old.at.push(at) } else G.tricks.push({ kind: 'bridge', x: map.cut.at, y, at: [at], open: 0, cool: 0 }) }
  G.train = map.train ? { t: 9, run: 0, d: 0, hit: new Set } : null; G.wards = [];
  return G;
}
const EDGE = .15, ROAD = .42, radOf = k => TOWERS[k].rad;
const deepWater = m => !!m.wet && m.theme !== 'lava'; // where a submarine can go
function canBuild(G, x, y, k = 'rifle') {
  const R = radOf(k);
  if (x < -EDGE || y < -EDGE || x > COLS - 1 + EDGE || y > ROWS - 1 + EDGE ) return false; const wet = G.map.wet ?? -9; if (TOWERS[k].sea ? !deepWater(G.map) || y > .62 : y < wet) return false;
  for (const e of G.ends) if (dist(x, y, ...e) < .65 + R) return false;
  if (G.map.train && Math.abs(x - G.map.train.at) < .42 + R) return false; if (G.map.cut && Math.abs(x - G.map.cut.at) < G.map.cut.w / 2 + R) return false;
  for (const q of G.tricks) if (dist(x, y, q.x, q.y) < (q.kind === 'keg' ? .2 : .7) + R) return false;
  for (const p of G.map.props) if (dist(x, y, p[1], p[2]) < .38 + R) return false;
  for (const t of G.tw) if (dist(x, y, t.x, t.y) < R + radOf(t.k)) return false;
  for (const p of G.paths) for (let i = 0; i < p.pts.length; i += 3) if (dist(x, y, ...p.pts[i]) < ROAD + R) return false;
  return true;
}
function nearSpot(G, x, y, k, reach = .5) { // help a finger: the closest spot that fits
  if (canBuild(G, x, y, k)) return [x, y];
  for (let r = .08; r <= reach; r += .08) for (let a = 0; a < 6.28; a += .4) { const p = x + Math.cos(a) * r, q = y + Math.sin(a) * r; if (canBuild(G, p, q, k)) return [p, q] }
  return null;
}
const parsed = new Map();
function patch(s, eff) {
  if (!eff) return; let l = parsed.get(eff);
  if (!l) parsed.set(eff, l = eff.split(' ').map(e => { const m = /^(\w+)([+*=])(.+)$/.exec(e); return m ? [m[1], m[2], m[2] === '=' ? m[3] : +m[3]] : [e, '+', 1] }));
  for (const [k, op, v] of l) if (op === '*') s[k] *= v; else if (op === '=') s[k] = v; else s[k] = (s[k] || 0) + v;
}
function harder(s, f) { for (const k of ['dmg', 'burn', 'bomb', 'blow', 'scorch']) if (s[k]) s[k] *= f; if (s.rocket) s.rdmg = (12 + (s.rdmg || 0)) * f - 12 }
function grow(s, n) { // what a giant is worth: a bit more than the three it is made of
  for (let i = 0; i < n; i++) { harder(s, 4); for (const [k, f] of [['pierce', 1.6], ['cap', 1.8], ['pay', 3.6], ['heal', 3], ['mark', 2], ['give', 1.35], ['plus', 2], ['splash', 1.12], ['chain', 1.5], ['charge', 2], ['slowT', 1.3], ['pow', s.pay ? 3 : 4]]) if (s[k]) s[k] *= f; if (s.r < 50) s.r *= 1.12; if (!s.dmg && s.cd) s.cd *= .7 }
  for (const k of ['pierce', 'cap', 'chain', 'charge']) if (s[k]) s[k] = Math.round(s[k]);
}
function refresh(G, t) { // work out a unit's numbers from its upgrades and any command post nearby
  const def = TOWERS[t.k], s = { ...def.base };
  if (def.hero) for (let l = 2; l <= t.lvl; l++) patch(s, HERO_LEVELS[t.k][l][1]), PICK_AT.forEach((at, i) => { if (at === l && t.pk && t.pk[i] != null) patch(s, HERO_PICKS[t.k][i][t.pk[i]][2]) });
  else def.up.forEach((path, i) => { for (let j = 0; j < t.up[i]; j++) patch(s, path[j].eff) });
  s.give = s.boost || 0; s.boost = 0; if (s.r < 50) s.r *= (1 + .04 * (G.perks.far || 0)) * G.range; if (G.plus && s.dmg) s.dmg += G.plus; t.off = 0;
  if (s.gun) { s.dmg = s.gun; s.cd = .5; s.pierce = 3; s.multi = 1; s.v = 13; s.air = s.metal = s.eye = 1 }
  if (t.big) grow(s, t.big); const b = G.boons; if (b.powder) harder(s, 1.15 ** b.powder); if (b.drill && s.cd) s.cd *= .91 ** b.drill; if (b.reach && s.r < 50) s.r *= 1.08 ** b.reach;
  for (const r of G.tw) if (r !== t && r.s0 && (t.k !== 'radio') && dist(r.x, r.y, t.x, t.y) <= r.s0.r) {
    const a = r.s0; s.boost = Math.max(s.boost, a.give); if (r.k !== 'radio') continue; t.off = Math.max(t.off, a.off || 0);
    s.plus = Math.max(s.plus || 0, a.plus || 0); if (a.seer) s.eye = 1; if (a.all) s.metal = s.soft = s.live = 1; if (a.far) s.farther = Math.max(s.farther || 0, a.far);
  }
  if (s.plus && s.dmg != null && t.k !== 'radio') s.dmg += s.plus; if (s.farther && s.r < 50) s.r *= 1 + s.farther;
  t.s = s;
}
function refreshAll(G) { for (const r of G.tw) { r.s0 = null; if (r.k === 'radio' || r.k === 'depot' || TOWERS[r.k].aid) { refresh(G, r); r.s0 = r.s } } for (const t of G.tw) refresh(G, t); G.cheap = Math.max(0, ...G.tw.map(t => t.s.cheap || 0)); G.reveal = G.tw.some(t => t.s.reveal && t.s.spd); G.coolK = .8 ** (G.boons.quick || 0) }
const nice = n => Math.round(n / 5) * 5;
const priceOf = (G, k) => nice(TOWERS[k].cost * G.diff.price * (G.cheapK[k] || 1) * (1 - (G.cheap || 0)) * (k === 'rifle' || k === 'nest' ? 1 - .1 * (G.perks.pegs || 0) : 1));
function pathOpen(t, i) { // Bloons-style crosspathing: one path to 5, one to 2, one shut
  const o = t.up.filter((_, j) => j !== i), n = t.up[i] + 1; if (n > 5) return false;
  if (!t.up[i] && o.every(x => x > 0)) return false; return !(n > 2 && o.some(x => x > 2));
}
function upCost(G, t, i) { const p = TOWERS[t.k].up[i]; return !p.length || !pathOpen(t, i) ? null : nice(p[t.up[i]].cost * G.upg * G.diff.price * (1 - (G.cheap || 0)) * (1 - (t.off || 0))) }
function sellBack(G) { let m = .7 + .05 * (G.perks.back || 0), e = 0; for (const t of G.tw) e = Math.max(e, t.s.sell || 0); return Math.min(m + e, .95) }
const refund = (G, t) => t.fresh && !G.active ? t.spent : Math.floor(t.spent * sellBack(G));
const allowed = (G, k) => TOWERS[k].sea && !deepWater(G.map) ? false : TOWERS[k].hero ? G.heroes.includes(k) : !MODES[G.mode].only || MODES[G.mode].only.includes(k);

// look: what a cat looks like, [coat, hat, outfit]
function build(G, k, x, y, force, look) {
  const cost = priceOf(G, k);
  if (G.over || !allowed(G, k) || (G.tokens < cost && !force) || !canBuild(G, x, y, k) || (TOWERS[k].hero && G.tw.some(t => t.k === k))) return null;
  G.tokens -= cost;
  const t = { id: G.id++, n: G.tn = (G.tn || 0) + 1, k, x, y, up: [0, 0, 0], lvl: TOWERS[k].hero ? 1 + (G.perks.dot || 0) : 0, cd: .2, spent: cost, fresh: true, aim: TOWERS[k].aim || 'first', fire: 9, tangle: 0, pops: 0, did: 0, big: 0, born: G.t, ac: {}, rage: 0, fx: x, fy: y, pa: G.id * 1.7, bcd: 1, rcd: 1 };
  if (k === 'sniper') { t.cat = look || [nextCat(G), 0, 0]; G.cats = (G.cats || 0) + 1 }
  G.tw.push(t); refreshAll(G); G.ev.push({ e: 'build', x, y, k, id: t.id }); return t;
}
function upgrade(G, t, i, force) {
  const c = upCost(G, t, i); if (G.over || c == null || (G.tokens < c && !force)) return false;
  G.tokens -= c; t.spent += c; t.up[i]++; refreshAll(G); G.ev.push({ e: 'up', x: t.x, y: t.y, n: t.up[i], k: t.k, i }); return true;
}
/* ---------- giants, and one press for a whole kind ---------- */
const done5 = t => t.up.some(n => n > 4), kin = (G, t) => G.tw.filter(o => o !== t && o.k === t.k && (o.big || 0) === (t.big || 0) && done5(o));
const canGrow = (G, t) => !TOWERS[t.k].hero && done5(t) && (t.big || 0) < 2;
function merge(G, t) { // the two nearest of its kind step into it, and their ground is free again
  if (G.over || !canGrow(G, t)) return false; const l = kin(G, t).sort((a, b) => dist(a.x, a.y, t.x, t.y) - dist(b.x, b.y, t.x, t.y) || a.n - b.n).slice(0, 2); if (l.length < 2) return false;
  for (const o of l) { t.spent += o.spent; t.pops += o.pops; t.did += o.did; G.tw.splice(G.tw.indexOf(o), 1) } t.big = (t.big || 0) + 1; t.ac = {}; t.spotR = 0; t.fresh = false; refreshAll(G); G.ev.push({ e: 'merge', x: t.x, y: t.y, k: t.k, id: t.id, n: t.big, from: l.map(o => [o.x, o.y]) }); return true;
}
function matchList(G, t) { // the steps the others of this kind still need to be like this one: [unit, path, cost]
  const out = []; for (const o of G.tw.filter(o => o !== t && o.k === t.k).sort((a, b) => b.up[0] + b.up[1] + b.up[2] - a.up[0] - a.up[1] - a.up[2] || a.n - b.n)) { const q = { ...o, up: [...o.up] }; for (const i of [0, 1, 2].sort((a, b) => t.up[b] - t.up[a] || a - b)) while (q.up[i] < t.up[i]) { const c = upCost(G, q, i); if (c == null) break; out.push([o, i, c]); q.up[i]++ } }
  return out;
}
function match(G, t, max, force) { // buys as many of those steps as the tokens allow; gives back how many
  let n = 0; const got = new Map; for (const [o, i, c] of matchList(G, t)) { if (n >= max || G.tokens < c && !force) break; G.tokens -= c; o.spent += c; o.up[i]++; n++; got.set(o, i) } if (!n) return 0;
  refreshAll(G); for (const [o, i] of got) G.ev.push({ e: 'up', x: o.x, y: o.y, n: o.up[i], k: o.k, i, many: 1 }); return n;
}
/* ---------- lasting help in deep waves ---------- */
const picked = G => Object.values(G.boons).reduce((a, b) => a + b, 0), boonsDue = G => !G.endless || G.x.vs ? 0 : Math.max(0, Math.floor((G.wave - (G.active ? 1 : 0) - 80) / 10) - picked(G));
function boonList(G) { const r = seeded(picked(G) * 977 + G.mi * 31 + G.di * 7 + 3), l = Object.keys(BOONS), out = []; while (out.length < 3) out.push(...l.splice(r() * l.length | 0, 1)); return out }
function boon(G, k) {
  if (G.over || !boonsDue(G) || !boonList(G).includes(k)) return false; G.boons[k] = (G.boons[k] || 0) + 1; if (k === 'lamp' && G.mode !== 'one') { G.lives += 75; G.maxLives += 75 } if (k === 'purse') G.tokens += 40000; refreshAll(G); G.ev.push({ e: 'boon', k }); return true;
}
function learn(G, t, i, c) { // a hero's choice
  if (!TOWERS[t.k].hero || t.lvl < PICK_AT[i] || t.pk && t.pk[i] != null) return false; t.pk = t.pk || []; t.pk[i] = c; refreshAll(G); G.ev.push({ e: 'level', x: t.x, y: t.y, n: t.lvl, k: t.k, pick: 1 }); return true;
}
const toLearn = t => TOWERS[t.k].hero ? PICK_AT.findIndex((l, i) => t.lvl >= l && (!t.pk || t.pk[i] == null)) : -1;
function parcel(G, i) { // versus: beetles a friend paid for
  const p = PACKS[i]; G.ev.push({ e: 'parcel', i }); if (G.active) post(G, p, .5); else G.mail.push(i); return true;
}
function post(G, p, at) { const [g] = readWave(`${p.k} ${p.n} ${p.gap} 0`); for (let i = 0; i < g.n; i++) G.queue.push({ t: G.t + at + i * g.gap, k: g.k, p: i % G.paths.length, sneak: g.sneak, darn: false }); G.queue.sort((a, b) => a.t - b.t) }
function sell(G, t) { if (G.nosell && !(t.fresh && !G.active)) return false; G.tokens += refund(G, t); G.tw.splice(G.tw.indexOf(t), 1); refreshAll(G); G.ev.push({ e: 'sell', x: t.x, y: t.y }); return true }

const canStart = G => !G.over && !G.active && !(G.wave === G.total && !G.endless);
function startWave(G) {
  if (!canStart(G)) return false;
  G.wave++; G.active = true;
  let pay = 0; for (const t of G.tw) { t.fresh = false; if (t.s.pay) pay += t.s.pay } let rate = 0; for (const t of G.tw) rate = Math.max(rate, t.s.rate || 0); pay += Math.min(300, G.tokens * rate);
  G.drip = pay; G.dripT = pay ? 1 : 0;
  G.bosses = 0; G.leak = {}; G.clinks = {}; G.low = false;
  for (const g of makeWave(G.wave, G.total, G.map.boss, G.plan)) { if (FOES[g.k].boss) G.bosses += g.n; const n = FOES[g.k].boss ? g.n : Math.round(g.n * (G.wave < 6 && !G.plan ? 1 : 1 + (G.diff.crowd - 1) * Math.min(1, (G.wave + G.wave0) / 20))), gap = g.gap * g.n / n; for (let i = 0; i < n; i++) G.queue.push({ t: G.t + g.at + i * gap, k: g.k, p: i % G.paths.length, sneak: g.sneak, darn: g.darn || G.moult }) }
  G.queue.sort((a, b) => a.t - b.t); G.mail.forEach((i, n) => post(G, PACKS[i], 2 + n * 2)); G.mail = []; G.ev.push({ e: 'wave' }); if (G.train) Object.assign(G.train, { t: 9, run: 0 }); return true;
}
function setKind(G, e, k) {
  const f = FOES[k]; e.k = k; e.f = f;
  const w = G.wave + G.wave0; let hp = f.hp; if (f.boss) hp = f.boss * G.diff.boss * (G.wave > G.total ? 1.5 ** ((G.wave - G.total) / 10) : 1); if (f.big && !f.boss) hp *= 1 + Math.max(0, Math.min(w, 70) - 40) * .025; if (f.big && w > 80) hp *= 1.07 ** (Math.min(w, 110) - 80) * 1.03 ** Math.max(0, w - 110); if (f.boss) hp *= Math.min(1, 2 / (G.bosses || 1)) * (G.plan && G.plan.rise || 1) ** (G.wave - 1); if (f.big && G.boons.acid) hp *= .88 ** G.boons.acid; // deep waves: a full map cannot grow at 7% a wave for ever, and three bosses share the strength of two
  e.hp = e.max = hp; e.tick = f.boss ? 5 : 1.5; e.under = 0;
}
function spawn(G, k, p, d = 0, sneak = false, darn = false) {
  const e = { id: G.id++, p, d, sneak, darn, grow: 2.5, slow: 0, slowT: 0, stun: 0, burn: 0, burnT: 0, mark: 0, markT: 0, pull: 0, hurt: 9, off: (G.rnd() - .5) * .34, ph: G.rnd() * 9, born: G.t, a: 0 };
  setKind(G, e, k); e.top = CHAIN.indexOf(k); e.path = e.f.fly ? G.air[p] : G.paths[p]; [e.x, e.y] = onPath(e.path, d); G.en.push(e); return e;
}
const immune = (e, s) => (e.f.metal && !s.metal) || (e.f.padded && s.blast && !s.soft) || (e.f.live && s.spark && !s.live);
function hurt(G, e, dmg, src, s = {}, shot) { // returns true if it did anything
  if (e.dead) return false;
  if (immune(e, s)) { G.clinks[e.k] = (G.clinks[e.k] || 0) + 1; G.ev.push({ e: 'clink', x: e.x, y: e.y }); return false }
  if (dmg <= 0) return false;
  if (e.markT > 0) dmg += e.mark;
  if (!e.f.big && !e.f.ward) for (const w of G.wards) if (!w.dead && dist(w.x, w.y, e.x, e.y) < (w.f.big ? 1.9 : 1.2)) { dmg *= .5; e.kept = G.t; break }
  if (e.f.big && s.bigdmg) dmg *= 1 + s.bigdmg;
  const tally = d => { const v = Math.min(d, Math.max(0, e.hp)), k = src ? src.k : '_'; if (src) src.did += v; G.did[k] = (G.did[k] || 0) + v };
  e.hurt = 0; tally(dmg); e.hp -= dmg;
  while (e.hp <= 0 && !e.dead) {
    const over = -e.hp, f = e.f, pay = f.pay || 1, w = G.wave + G.wave0; G.pops++; if (src) src.pops++;
    G.purse = (G.purse || 0) + pay * (G.rich > 0 ? 3 : 1) * (w > 80 ? .04 : w > 60 ? .1 : w > 45 ? .22 : w > 30 ? .5 : w > 20 ? .75 : 1); const whole = Math.floor(G.purse); G.tokens += whole; G.purse -= whole;
    G.ev.push({ e: 'peel', x: e.x, y: e.y, k: e.k, fly: f.fly });
    if (f.gas) { let n = 0; for (const t of G.tw) if (n < 3 && !(t.tangle > 0) && dist(t.x, t.y, e.x, e.y) < 1.35) { t.tangle = 2.5; n++ } G.ev.push({ e: 'gas', x: e.x, y: e.y, n }) }
    if (!f.in) { e.dead = true; break }
    const kids = f.in; setKind(G, e, kids[0]);
    for (let i = 1; i < kids.length; i++) {
      const c = spawn(G, kids[i], e.p, Math.max(0, e.d - .28 * i), e.sneak, e.darn); c.markT = e.markT; c.mark = e.mark; c.burn = e.burn; c.burnT = e.burnT; c.by = e.by; c.hurt = 0; c.born = -9; c.slow = e.slow; c.slowT = e.slowT;
      if (shot) shot.hit.add(c.id);
      if (!f.big && over > 0 && !immune(c, s)) hurt(G, c, over, src, s, shot);
    }
    if (e.top < 0) e.top = CHAIN.indexOf(e.k);
    if (f.big || immune(e, s)) break; // what is inside a vehicle gets a fresh start
    tally(over); e.hp -= over;
  }
  return true;
}
function slowBy(e, amt, t, big) { if (e.f.noslow || (e.f.big && !big)) return; if (e.f.big) amt *= .6; if (amt >= e.slow || e.slowT <= 0) e.slow = amt; e.slowT = Math.max(e.slowT, t) }
function status(G, e, s, src) { // everything a hit can do besides damage
  if (s.slow) slowBy(e, s.slow, s.slowT, s.big); if (s.stun && !e.f.big && G.rnd() < s.stun) e.stun = Math.max(e.stun, .9);
  if (s.burn) { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, s.burn); e.burnT = 3; e.by = src } if (s.mark && (!e.f.big || s.big)) { e.mark = Math.max(e.markT > 0 ? e.mark : 0, s.mark); e.markT = 3.5 } if (s.reveal) e.sneak = false;
}
const left = e => e.path.len - e.d;
const seen = (e, s, G) => !(e.under > 0) && (!e.sneak || s.eye || (G && G.reveal)) && (!e.f.fly || s.air);
const RANK = Object.keys(FOES);
const SORT = { first: (a, b) => left(a) - left(b), last: (a, b) => left(b) - left(a), strong: (a, b) => RANK.indexOf(b.k) - RANK.indexOf(a.k) || left(a) - left(b) };
function targets(G, t, n = 1, x = t.x, y = t.y, r = t.s.r) {
  const s = t.s, list = [];
  for (const e of G.en) if (!e.dead && e.d > .3 && seen(e, s, G) && dist(e.x, e.y, x, y) <= r + e.f.size * .5) list.push(e);
  if (n === 1 && t.aim !== 'near') { let b = null; const f = SORT[t.aim]; for (const e of list) if (!b || f(e, b) < 0) b = e; return b ? [b] : [] }
  return list.sort(t.aim === 'near' ? (a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y) : SORT[t.aim]).slice(0, n);
}
const pullBack = (e, d, big) => { if (e.f.big && !big) return; e.pull = Math.max(e.pull, d * (e.f.big ? .35 : 1)) };
function blast(G, x, y, r, s, src, shot) {
  let n = 0;
  for (const e of G.en.slice()) if (n < s.cap && !e.dead && (!(e.under > 0) || s.deep) && (!e.f.fly || s.air) && dist(e.x, e.y, x, y) <= r + e.f.size * .4) { n++; if (!immune(e, s)) status(G, e, s, src); if (s.dmg > 0) hurt(G, e, s.dmg, src, s) }
}
const speedNow = (G, e) => e.stun > 0 ? 0 : (e.dash > 0 ? 4 : e.under > 0 ? (e.f.boss ? 3.4 : 1.7) : 1) * e.f.sp * .92 * G.diff.speed * (G.boons.mud ? .94 ** G.boons.mud : 1) * (1 - (e.slowT > 0 ? e.slow : 0));

function layMine(G, t, x, y, s = t.s) { G.mines.push({ x, y, s, src: t, left: s.charge, t: s.life, hit: new Set, id: G.id++, sx: t.x, sy: t.y, age: 0 }); if (G.mines.length > 160) G.mines.shift() }
function fire(G, t) {
  const s = t.s, act = TOWERS[t.k].act || t.k, X = t.fx, Y = t.fy, shot = o => G.shots.push({ x: X, y: Y, sx: X, sy: Y, t: 0, src: t, s, id: G.id++, ...o });
  if (act === 'nest') {
    if (!targets(G, t).length) return false; const a0 = (t.spin = (t.spin || 0) + .2);
    for (let i = 0; i < s.multi; i++) { const a = a0 + i / s.multi * 6.283; shot({ kind: 'bullet', dx: Math.cos(a), dy: Math.sin(a), v: s.v, life: s.r / s.v, left: s.pierce, hit: new Set }) }
    G.ev.push({ e: 'nest', x: X, y: Y }); return true;
  }
  if (act === 'mine') {
    if (!G.active) return false; if (!t.spots) { t.spots = []; } if (t.spotR !== s.r) { t.spotR = s.r; t.spots = []; for (const p of G.paths) for (let i = 0; i < p.pts.length; i += 4) if (dist(...p.pts[i], t.x, t.y) <= s.r) t.spots.push(p.pts[i]) }
    if (!t.spots.length) return false; for (let i = 0; i < (s.multi || 1); i++) { const q = t.spots[G.rnd() * t.spots.length | 0]; layMine(G, t, q[0] + (G.rnd() - .5) * .4, q[1] + (G.rnd() - .5) * .4); t.tx = q[0]; t.ty = q[1] } G.ev.push({ e: 'lay', x: X, y: Y }); return true;
  }
  const many = act === 'rocket' ? s.multi : 1, hit = targets(G, t, many, X, Y); if (!hit.length) return false;
  const e = hit[0]; t.tx = e.x; t.ty = e.y; const lead = v => onPath(e.path, e.d + speedNow(G, e) * dist(X, Y, e.x, e.y) / v);
  if (act === 'flame') {
    const a = Math.atan2(e.y - Y, e.x - X); let n = 0;
    for (const q of targets(G, t, 999)) { let d = Math.abs(Math.atan2(q.y - Y, q.x - X) - a); if (d > Math.PI) d = 6.283 - d; if (d <= s.cone && n < s.cap) { n++; status(G, q, s, t); hurt(G, q, s.dmg, t, s) } }
    G.ev.push({ e: 'flame', x: X, y: Y, a, r: s.r, cone: s.cone, hot: t.up[0] > 2, smoke: s.slow && t.k === 'flame', big: t.k === 'ftank' }); if (s.scorch && !e.f.fly && (t.lay = (t.lay || 0) + 1) % 2) { G.puddles.push({ x: e.x, y: e.y, r: .85, t: 4, id: G.id++, hot: s.scorch, src: t, tk: .2 }); if (G.puddles.length > 60) G.puddles.shift() } return true;
  }
  if (act === 'sniper') {
    const got = [e]; let c = e; while (got.length <= s.bounce) { let b = null, bd = 2.4; for (const q of G.en) if (!q.dead && q.d > .3 && seen(q, s, G) && !got.includes(q)) { const d = dist(q.x, q.y, c.x, c.y); if (d < bd) { bd = d; b = q } } if (!b) break; got.push(b); c = b }
    G.ev.push({ e: 'snipe', x: X, y: Y, pts: [[X, Y], ...got.map(q => [q.x, q.y])] }); for (const q of got) { if (s.daze) q.stun = Math.max(q.stun, s.daze); hurt(G, q, s.dmg, t, s) } return true;
  }
  if (act === 'tesla') {
    const got = [e]; let c = e; while (got.length < s.chain) { let b = null, bd = 1.6; for (const q of G.en) if (!q.dead && q.d > .3 && seen(q, s, G) && !got.includes(q)) { const d = dist(q.x, q.y, c.x, c.y); if (d < bd) { bd = d; b = q } } if (!b) break; got.push(b); c = b }
    G.ev.push({ e: 'zap', x: X, y: Y, pts: [[X, Y], ...got.slice(0, 16).map(q => [q.x, q.y])] }); const z = { ...s, spark: 1 }; for (const q of got) { if (!immune(q, z)) status(G, q, s, t); hurt(G, q, s.dmg, t, z) } return true;
  }
  if (act === 'foam') { shot({ kind: 'foam', e, v: 7 }); G.ev.push({ e: 'foam', x: X, y: Y }); return true }
  if (act === 'mortar') {
    const T = .95, m = s.cluster || 1; for (let i = 0; i < m; i++) { const [x, y] = onPath(e.path, e.d + speedNow(G, e) * T + (m > 1 ? (i - (m - 1) / 2) * .6 : 0)); shot({ kind: 'lob', tx: x, ty: y, T: T + i * .05 }) }
    G.ev.push({ e: 'mortar', x: X, y: Y }); return true;
  }
  if (act === 'rocket') { for (let i = 0; i < s.multi; i++) { const a = G.rnd() * 6.28; shot({ kind: 'rocket', e: hit[i % hit.length], v: s.v * (.9 + G.rnd() * .3), dx: Math.cos(a), dy: Math.sin(a), wait: i * .04 }) } G.ev.push({ e: 'launch', x: X, y: Y }); return true }
  // straight shots: rifle, tank, plane, helicopter, Dot, the command post's gun
  const [ax, ay] = lead(s.v), a = Math.atan2(ay - Y, ax - X), fan = act === 'plane' ? .26 : act === 'heli' ? .08 : act === 'rifle' ? .1 : .16; t.tx = ax; t.ty = ay;
  for (let i = 0; i < s.multi; i++) { const q = a + (i - (s.multi - 1) / 2) * fan; shot({ kind: t.k === 'dot' ? 'grenade' : s.shell ? 'shell' : s.splash ? 'grenade' : 'bullet', dx: Math.cos(q), dy: Math.sin(q), v: s.v, life: (Math.min(s.r, 6) + 1) / s.v, left: s.pierce, hit: new Set, high: act === 'plane' || act === 'heli' }) }
  G.ev.push({ e: act === 'tank' ? 'cannon' : t.k === 'dot' ? 'throw' : 'gun', x: X, y: Y, a, k: act, fast: s.cd < .4 }); return true;
}

function flyers(G, t, dt) { // planes circle, helicopters follow the front of the column
  const s = t.s;
  if (t.k === 'plane') { t.pa += s.spd * dt / 4.6; const ox = t.fx, oy = t.fy; t.fx = 6.5 + Math.cos(t.pa) * 5.4; t.fy = 4 + Math.sin(t.pa) * 2.7 + Math.sin(t.pa * 2) * .6; t.dir = Math.atan2(t.fy - oy, t.fx - ox) }
  else { const e = G.active ? (s.leash ? targets(G, t, 1, t.x, t.y, s.leash) : targets(G, t, 1, 6.5, 4, 99))[0] : null, gx = e ? e.x : t.x, gy = e ? e.y : t.y, d = dist(t.fx, t.fy, gx, gy), keep = e ? .9 : 0; t.busy = !!e || d > .1; if (d > keep) { const m = Math.min(d - keep, s.spd * dt); t.fx += (gx - t.fx) / d * m; t.fy += (gy - t.fy) / d * m } if (d > .1) t.dir = Math.atan2(gy - t.fy, gx - t.fx) }
  if (s.bomb && (t.bcd -= dt) <= 0) { const e = targets(G, t, 1, t.fx, t.fy, 1.5); if (e.length || targets(G, { ...t, s: { ...s, air: 0 } }, 1, t.fx, t.fy, 1.5).length) { t.bcd = .8; for (let i = 0; i < 1 + (s.bombs || 0); i++) G.shots.push({ kind: 'bomb', x: t.fx, y: t.fy, sx: t.fx, sy: t.fy, tx: t.fx + Math.cos(t.dir) * (.5 - i * .5), ty: t.fy + Math.sin(t.dir) * (.5 - i * .5), T: .55, t: 0, src: t, id: G.id++, s: { dmg: s.bomb + (s.plus || 0), splash: .95, cap: 30, metal: 1, soft: 1, blast: 1, live: 1 } }) } else t.bcd = .1 }
  if (s.rocket && (t.rcd -= dt) <= 0) { const es = targets(G, t, s.rocket, t.fx, t.fy, 3.5); if (es.length) { t.rcd = 1.3; for (let i = 0; i < s.rocket; i++) G.shots.push({ kind: 'rocket', x: t.fx, y: t.fy, sx: t.fx, sy: t.fy, e: es[i % es.length], v: 8, dx: Math.cos(t.dir + i - 1), dy: Math.sin(t.dir + i - 1), t: 0, wait: i * .05, src: t, id: G.id++, high: 1, s: { dmg: 12 + (s.rdmg || 0) + (s.plus || 0), splash: .7, cap: 14, metal: 1, soft: 1, blast: 1, live: 1, air: 1, burn: s.burn } }); G.ev.push({ e: 'launch', x: t.fx, y: t.fy }) } else t.rcd = .1 }
  if (s.gust && (t.gcd = (t.gcd || 0) - dt) <= 0) { const es = targets(G, t, 14, t.fx, t.fy, 1.3); if (es.length) { t.gcd = 2.6; for (const e of es) pullBack(e, s.gust, s.big); G.ev.push({ e: 'gust', x: t.fx, y: t.fy }) } else t.gcd = .2 }
}

const BROOD = { stag: 3, warden: 2, hornet: 4, digger: 2 }; // how many a boss brings at a time
function dive(G, e, t) { e.under = t; G.ev.push({ e: 'dig', x: e.x, y: e.y, big: e.f.big, down: 1 }) }
function bossTurn(G, e, dt) {
  const f = e.f, half = e.hp < e.max * .5; if (e.dash > 0) e.dash -= dt; if ((e.tick -= dt) > 0) return; e.tick = 5.5; e.turn = (e.turn || 0) + 1;
  if (f.charge && (e.k === 'ram' || half) && e.turn % 2) { e.dash = 1.1; G.ev.push({ e: 'charge', x: e.x, y: e.y }) }
  if (f.dig && left(e) > 7) dive(G, e, 2);
  if (f.lays && (e.turn % 2 === 0 || e.k === 'brood')) { const n = BROOD[f.lays] || 5 + G.di * 2; for (let i = 0; i < n; i++) { const c = spawn(G, f.lays, e.p, Math.max(0, e.d - .5 - i * .2)); c.born = -9 } G.ev.push({ e: 'lay', x: e.x, y: e.y, egg: 1 }) }
  if (f.tangle && (e.k === 'volt' || e.turn % 2 === 0)) { const near = G.tw.filter(t => dist(t.x, t.y, e.x, e.y) < 3.2 && !(t.tangle > 0)).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y)).slice(0, 2 + G.di); for (const t of near) { t.tangle = 5; G.ev.push({ e: 'tangle', x: e.x, y: e.y, tx: t.x, ty: t.y, k: e.k }) } }
}
/* ---------- surprises on the map ---------- */
function useTrick(G, i) { // a player taps a barrel or a bridge
  const q = G.tricks[i], W = G.wave + G.wave0; if (!q || !G.active || G.over) return false;
  if (q.kind === 'keg') { if (q.back > G.wave) return false; q.back = G.wave + 3; blast(G, q.x, q.y, 1.7, { dmg: 6 + W + (W > 30 ? (W - 30) ** 1.7 : 0), cap: 60, metal: 1, soft: 1, live: 1, deep: 1, bigdmg: 3, burn: 1 + W / 10 }, null); G.ev.push({ e: 'boom', x: q.x, y: q.y, r: 1.8 }, { e: 'keg', x: q.x, y: q.y }); return true }
  if (q.cool > 0) return false; q.open = 5; q.cool = 45; const half = G.map.cut.w / 2;
  for (const e of G.en.slice()) if (!e.dead && !e.f.fly && !(e.under > 0)) for (const [p, d] of q.at) if (e.path === p && Math.abs(e.d - d) < half + .1) { G.ev.push({ e: 'splash', x: e.x, y: e.y }); hurt(G, e, (12 + W * 1.5) * (e.f.big ? 6 : 1), null, { metal: 1, soft: 1, live: 1 }) }
  G.ev.push({ e: 'bridge', x: q.x, y: q.y }); return true;
}
const TRAIN = { v: 8, len: 4.6, from: -9, to: 18 };
function surprises(G, dt) {
  for (const q of G.tricks) if (q.kind === 'bridge') { q.cool = Math.max(0, q.cool - dt); if (q.open > 0 && (q.open -= dt) <= 0) G.ev.push({ e: 'bridge', x: q.x, y: q.y, shut: 1 }) }
  const T = G.train; if (!T || !G.active) return; if (!T.run) { const a = T.t; T.t -= dt; if (a > 2.6 && T.t <= 2.6) G.ev.push({ e: 'bell', x: G.map.train.at, y: 4 }); if (T.t <= 0) { T.run = 1; T.d = TRAIN.from; T.hit = new Set; G.ev.push({ e: 'train' }) } return }
  T.d += TRAIN.v * dt; const W = G.wave + G.wave0, at = G.map.train.at; if (T.d - TRAIN.len > TRAIN.to) { T.run = 0; T.t = 22; return }
  for (const e of G.en.slice()) if (!e.dead && !e.f.fly && !(e.under > 0) && !T.hit.has(e.id) && Math.abs(e.x - at) < .4 + e.f.size * .4 && e.y < T.d + .2 && e.y > T.d - TRAIN.len) { T.hit.add(e.id); G.ev.push({ e: 'bump', x: e.x, y: e.y }); hurt(G, e, (10 + W) * (e.f.big ? 5 : 1), null, { metal: 1, soft: 1, live: 1 }) }
}
function step(G, dt) {
  if (G.over) return;
  G.t += dt; if (G.stim > 0) G.stim -= dt; if (G.guard > 0) G.guard -= dt; if (G.rich > 0) G.rich -= dt;
  while (G.queue.length && G.queue[0].t <= G.t) { const q = G.queue.shift(); spawn(G, q.k, q.p, 0, q.sneak, q.darn) }
  if (G.tricks.length || G.train) surprises(G, dt); if (G.wards.length || G.en.some(e => e.f.ward)) G.wards = G.en.filter(e => e.f.ward && !(e.under > 0));
  for (const l of G.later) if (l.t <= G.t) { l.f(); l.done = true } if (G.later.length) G.later = G.later.filter(l => !l.done);
  if (G.active) { for (const k in G.cool) G.cool[k] = Math.max(0, G.cool[k] - dt); if (G.dripT > 0 && (G.dripT -= dt) <= 0) { G.tokens += Math.round(G.drip); for (const t of G.tw) if (t.s.pay) G.ev.push({ e: 'pay', x: t.x, y: t.y, n: t.s.pay }) } }
  for (const p of G.puddles) { p.t -= dt; if (p.hot) { if ((p.tk -= dt) <= 0) { p.tk = .5; for (const e of G.en.slice()) if (!e.dead && !e.f.fly && !(e.under > 0) && dist(e.x, e.y, p.x, p.y) < p.r + e.f.size * .4) hurt(G, e, p.hot / 2, p.src, { metal: 1, soft: 1, live: 1 }) } continue } for (const e of G.en) if (!e.f.fly && dist(e.x, e.y, p.x, p.y) < p.r) slowBy(e, .5, .3) } G.puddles = G.puddles.filter(p => p.t > 0);
  for (const e of G.en.slice()) {
    if (e.dead) continue;
    e.hurt += dt; e.slowT -= dt; e.stun -= dt; e.markT -= dt;
    if (e.burnT > 0) { const a = Math.ceil(e.burnT * 2); e.burnT -= dt; if (Math.ceil(e.burnT * 2) < a) { hurt(G, e, e.burn / 2, e.by, { metal: 1, soft: 1, live: 1 }); if (e.dead) continue } }
    if (e.darn && e.top > 0) { const i = CHAIN.indexOf(e.k); if (i >= 0 && i < e.top) { if ((e.grow -= dt) <= 0) { e.grow = 2.5; setKind(G, e, CHAIN[i + 1]) } } }
    if (e.f.heal && (e.tick -= dt) <= 0) { e.tick = 1.6; let n = 0; for (const o of G.en) if (n < 4 && !o.dead && WRAP[o.k] && dist(o.x, o.y, e.x, e.y) < 1.5) { setKind(G, o, WRAP[o.k]); n++ } if (n) G.ev.push({ e: 'heal', x: e.x, y: e.y }) }
    if (e.under > 0) { if ((e.under -= dt) <= 0) G.ev.push({ e: 'dig', x: e.x, y: e.y, big: e.f.big }) } else if (e.f.dig && !e.f.boss && left(e) > 4 && (e.tick -= dt) <= 0) { e.tick = 2.8; dive(G, e, 1.7) }
    if (e.f.boss) bossTurn(G, e, dt);
    if (e.pull > 0) { const m = Math.min(e.pull, 7 * dt); e.pull -= m; e.d = Math.max(.35, e.d - m) } else { const was = e.d; e.d += speedNow(G, e) * dt; if (G.map.cut && !e.f.fly && !(e.under > 0)) for (const q of G.tricks) if (q.open > 0) for (const [p, d] of q.at) { const stop = d - G.map.cut.w / 2 - .12 - e.f.size * .5; if (e.path === p && was <= stop + .15 && e.d > stop) e.d = was } }
    const ox = e.x, oy = e.y; [e.x, e.y] = onPath(e.path, e.d); if (e.pull <= 0 && (e.x !== ox || e.y !== oy)) e.a = Math.atan2(e.y - oy, e.x - ox);
    if (e.d >= e.path.len && G.guard > 0 && !e.f.boss) { e.d = Math.max(.35, e.path.len - 3); e.stun = .4; G.ev.push({ e: 'clink', x: e.x, y: e.y }); continue }
    if (e.d >= e.path.len) {
      e.dead = true; const n = Math.min(G.lives, Math.ceil(LAYERS[e.k] - e.f.hp + Math.min(e.f.hp, e.hp))); G.lives -= n; { const q = G.leak[e.top >= 0 && !e.f.big ? CHAIN[e.top] : e.k] ||= { n: 0, lost: 0, sneak: 0, left: 0 }; q.n++; q.lost += n; if (e.sneak) q.sneak++; q.left = Math.max(q.left, e.hp / e.max) } G.ev.push({ e: 'steal', x: e.x, y: e.y, n });
      if (G.lives <= 0) { G.over = 'lose'; G.ev.push({ e: 'lose' }); break }
    }
  }
  for (const t of G.tw) {
    t.fire += dt; if (G.active) for (const k in t.ac) t.ac[k] = Math.max(0, t.ac[k] - dt); if (t.rage > 0) t.rage -= dt;
    if (t.tangle > 0) { t.tangle -= dt; continue }
    if (t.s.spd) flyers(G, t, dt);
    if (!t.s.cd) continue;
    t.cd -= dt * (1 + t.s.boost) * (t.rage > 0 ? 4 : 1) * (G.stim > 0 ? 2 : 1); if (t.cd <= 0) { if (fire(G, t)) { t.cd = Math.max(-.05, t.cd) + t.s.cd; t.fire = 0 } else t.cd = .06 }
  }
  for (const m of G.mines) {
    m.t -= dt; m.age += dt; if (m.age > .3) for (const e of G.en) if (m.left > 0 && !e.dead && !e.f.fly && !m.hit.has(e.id) && Math.abs(e.x - m.x) < .8 && dist(e.x, e.y, m.x, m.y) < .24 + e.f.size * .7) { m.hit.add(e.id); m.left--; status(G, e, m.s, m.src); hurt(G, e, m.s.dmg, m.src, m.s, m) }
    if (m.left <= 0) { m.t = 0; if (m.s.blow) { blast(G, m.x, m.y, m.s.splash, { ...m.s, dmg: m.s.blow, cap: 40 }, m.src); G.ev.push({ e: 'boom', x: m.x, y: m.y, r: m.s.splash }) } else G.ev.push({ e: 'minepop', x: m.x, y: m.y }) }
  }
  G.mines = G.mines.filter(m => m.t > 0);
  for (const b of G.shots) {
    if (b.wait > 0) { b.wait -= dt; continue }
    b.t += dt;
    if (b.life) { // flies straight and goes through things
      const n = Math.ceil(b.v * dt / .25);
      for (let i = 0; i < n && !b.done; i++) {
        b.x += b.dx * b.v * dt / n; b.y += b.dy * b.v * dt / n;
        for (const e of G.en) if (!e.dead && !b.hit.has(e.id) && Math.abs(e.x - b.x) < 1.2 && dist(e.x, e.y, b.x, b.y) < e.f.size * .8 + .12 && seen(e, b.s, G)) {
          if (b.s.splash) { b.done = true; blast(G, b.x, b.y, b.s.splash, b.s, b.src); G.ev.push({ e: 'boom', x: b.x, y: b.y, r: b.s.splash }); break }
          b.hit.add(e.id); status(G, e, b.s, b.src); const ok = hurt(G, e, b.s.dmg, b.src, b.s, b); if (--b.left <= 0 || !ok) { b.done = true; break }
        }
      }
      if (b.t >= b.life) b.done = true;
    } else if (b.kind === 'foam' || b.kind === 'rocket') {
      if (b.e.dead) { if (b.kind === 'rocket') { const q = targets(G, b.src, 1, b.x, b.y, 4)[0]; if (q) b.e = q; else if (b.hx == null) { b.done = true; continue } } else if (b.hx == null) { b.done = true; continue } } if (!b.e.dead) { b.hx = b.e.x; b.hy = b.e.y }
      const d = dist(b.x, b.y, b.hx, b.hy), m = b.v * dt * (b.kind === 'rocket' ? Math.min(2, .5 + b.t * 1.8) : 1);
      if (d <= m + .06) { b.done = true; blast(G, b.hx, b.hy, b.s.splash, b.s, b.src); if (b.s.puddle) G.puddles.push({ x: b.hx, y: b.hy, r: .8, t: b.s.puddle, id: G.id++ }); G.ev.push({ e: b.kind === 'foam' ? 'pop' : 'boom', x: b.hx, y: b.hy, r: b.s.splash }) }
      else { const w = b.kind === 'rocket' ? Math.min(1, b.t * 3) : 1; let ux = (b.hx - b.x) / d * w + (b.dx || 0) * (1 - w), uy = (b.hy - b.y) / d * w + (b.dy || 0) * (1 - w); b.x += ux * m; b.y += uy * m; b.ang = Math.atan2(uy, ux) }
    } else if (b.t >= b.T) { b.done = true; blast(G, b.tx, b.ty, b.s.splash, b.s, b.src); G.ev.push({ e: 'boom', x: b.tx, y: b.ty, r: b.s.splash }) }
  }
  G.shots = G.shots.filter(b => !b.done); G.en = G.en.filter(e => !e.dead);
  if (G.active && !G.over && !G.queue.length && !G.en.length) {
    G.active = false; G.mines = G.mines.filter(m => m.s.life > 100); const pay = 85 + (G.wave + G.wave0) * 2 + (G.plan && G.plan.pay || 0) + G.eco + 4000 * (G.boons.purse || 0); G.tokens += pay; G.ev.push({ e: 'clear', pay }); let heal = 0, over = 0;
    for (const t of G.tw) { heal += t.s.heal || 0; over = over || t.s.over; if (TOWERS[t.k].hero && t.lvl < 20 && (G.quick || G.wave % 2 === 0)) { t.lvl++; G.ev.push({ e: 'level', x: t.x, y: t.y, n: t.lvl, k: t.k }) } }
    if (heal && G.mode !== 'one') G.lives = Math.max(G.lives, Math.min(over ? 9999 : G.maxLives, G.lives + heal));
    refreshAll(G); if (G.wave === G.total && !G.endless) { G.over = 'win'; G.ev.push({ e: 'win' }) }
  }
}
const POWERS = { wash: { name: 'Artillery', cool: 45, does: 'Tap the ground to shell it' }, spin: { name: 'Fall back', cool: 80, does: 'Blows them back the way they came' } };
const heroOf = (G, k) => G.tw.find(t => k ? t.k === k : TOWERS[t.k].hero);
function power(G, k, x, y) {
  if (G.cool[k] > 0 || !G.active || G.over) return false;
  if (k === 'wash') { const W = G.wave + G.wave0, s = { dmg: 3 + W * .5 + (W > 40 ? (W - 40) ** 1.6 : 0), cap: 200, air: 1, metal: 1, soft: 1, live: 1, slow: .4, slowT: 2, bigdmg: 3, deep: 1 }; for (let i = 0; i < 6; i++) { const a = i * 1.26, r = i ? .75 : 0; G.later.push({ t: G.t + .5 + i * .09, f: () => { const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; blast(G, u, v, 1, { ...s, dmg: s.dmg / 2 }, null); G.ev.push({ e: 'boom', x: u, y: v, r: 1.1, fall: 1 }) } }) } G.ev.push({ e: 'wash', x, y, r: 1.6 }) }
  if (k === 'spin') { for (const e of G.en) { pullBack(e, 4, true); if (!e.f.big) e.stun = 1.2 } G.ev.push({ e: 'spin' }) }
  G.cool[k] = POWERS[k].cool * (G.coolK || 1) * (1 - .15 * (G.perks[k] || 0)); return true;
}
function abilities(G) { const m = new Map; for (const t of G.tw) for (const a of [t.s.abil, t.s.abil2, t.s.abil3]) if (a) { if (!m.has(a)) m.set(a, []); m.get(a).push(t) } return m }
const waitOf = (t, k) => t.ac[k] || 0;
function useAbility(G, k) { // the readiest unit that has it uses it
  const t = (abilities(G).get(k) || []).sort((a, b) => waitOf(a, k) - waitOf(b, k))[0]; if (!t || waitOf(t, k) > 0 || !G.active || G.over) return false;
  const s = t.s, all = { metal: 1, soft: 1, live: 1, air: 1 }, pow = s.pow || 0, lead = () => G.en.slice().sort(SORT.first); t.ac[k] = ABILS[k].cool * (G.coolK || 1); G.ev.push({ e: 'abil', k, x: t.x, y: t.y });
  if (k === 'shield') G.guard = 6; if (k === 'rich') G.rich = 12; if (k === 'paint') { const m = 2 + t.lvl / 2 + (G.wave + G.wave0 > 40 ? (G.wave + G.wave0 - 40) * .5 : 0); for (const e of G.en) { e.mark = Math.max(e.markT > 0 ? e.mark : 0, m); e.markT = 8 } }
  if (k === 'rage') t.rage = 8; if (k === 'stim') G.stim = 10; if (k === 'drop') { G.later.push({ t: G.t + 1.2, f: () => { G.tokens += pow; G.ev.push({ e: 'pay', x: t.x, y: t.y, n: pow }) } }) }
  if (k === 'cure') { const m = G.mode === 'one' ? 0 : pow; G.lives = Math.max(G.lives, Math.min(G.maxLives, G.lives + m)); G.ev.push({ e: 'heal', x: t.x, y: t.y }) }
  if (k === 'over') for (const u of G.tw) for (const a in u.ac) if (a !== 'over') u.ac[a] = 0;
  if (k === 'gale') { for (const e of G.en) { pullBack(e, 5, true); if (!e.f.big) e.stun = 1 } G.ev.push({ e: 'spin' }) }
  if (k === 'freeze') for (const e of G.en) { if (e.f.big) { e.slow = .5; e.slowT = 5 } else e.stun = 4 }
  if (k === 'emp') for (const e of G.en.slice()) { e.sneak = false; e.stun = Math.max(e.stun, e.f.big ? 1 : 3); hurt(G, e, 20, t, all) }
  if (k === 'out') { const n = t.lvl >= 16 ? 60 : t.lvl >= 10 ? 14 : 3; for (const e of G.en.slice()) hurt(G, e, n * (e.f.big && t.lvl >= 16 ? 10 : 1), t, all) }
  if (k === 'head') G.later.push({ t: G.t + .5, f: () => { const e = G.en.filter(e => !e.dead).sort(SORT.strong)[0]; if (e) { G.ev.push({ e: 'snipe', x: t.x, y: t.y, pts: [[t.x, t.y], [e.x, e.y]], huge: 1 }); hurt(G, e, pow, t, all) } } });
  if (k === 'strike') for (let i = 0; i < 9; i++) G.later.push({ t: G.t + .9 + i * .13, f: () => { const x = i * 1.6; G.ev.push({ e: 'boom', x, y: 2 + (i % 3) * 2, r: 1.5, fall: 1 }); for (const e of G.en.slice()) if (Math.abs(e.x - x) <= .8) hurt(G, e, pow, t, all) } });
  if (k === 'barrage') for (let i = 0; i < 14; i++) G.later.push({ t: G.t + .3 + i * .16, f: () => { const l = lead(), e = l[Math.min(l.length - 1, (G.rnd() * 5) | 0)]; if (e) { blast(G, e.x, e.y, 1.1, { ...all, dmg: pow, cap: 40 }, t); G.ev.push({ e: 'boom', x: e.x, y: e.y, r: 1.1, fall: 1 }) } } });
  if (k === 'field') for (const p of G.paths) for (let d = 1; d < p.len - .5; d += p.len / pow) { const [x, y] = onPath(p, d); layMine(G, t, x, y) }
  return true;
}
// The next cat: the first one that is not on the field yet, or the next in turn once they all are.
function nextCat(G) { const i = CATS.slice(0, FREECATS).findIndex((_, i) => !G.tw.some(t => t.cat && t.cat[0] === i)); return i < 0 ? (G.cats || 0) % FREECATS : i }
const saveRun = G => ({ v: 3, x: G.x, mi: G.mi, di: G.di, mode: G.mode, tokens: Math.floor(G.tokens), lives: G.lives, wave: G.wave, endless: G.endless, pops: G.pops, cool: G.cool, tw: G.tw.map(t => [t.k, +t.x.toFixed(3), +t.y.toFixed(3), t.up, t.lvl, t.spent, t.aim, t.pops, t.ac, t.own || 0, t.cat, t.big || 0, Math.round(t.did), t.pk || 0]), boons: G.boons, did: Object.fromEntries(Object.entries(G.did).map(([k, v]) => [k, Math.round(v)])), max: G.maxLives, tr: G.tricks.map(q => q.back || 0) });
function loadRun(s, perks, rnd = Math.random) {
  const G = newGame(s.mi, s.di, s.mode, perks, rnd, s.x || {}); (s.tr || []).forEach((b, i) => { if (G.tricks[i]) G.tricks[i].back = b }); Object.assign(G, { tokens: s.tokens, lives: s.lives, wave: s.wave, endless: s.endless, pops: s.pops, cool: { ...s.cool }, boons: { ...s.boons }, did: { ...s.did } }); if (s.max) G.maxLives = s.max;
  for (const [k, x, y, up, lvl, spent, aim, pops, ac, own, cat, big, did, pk] of s.tw) G.tw.push({ cat: k === 'sniper' ? Array.isArray(cat) ? cat : [cat ?? nextCat(G), 0, 0] : undefined, id: G.id++, n: G.tn = (G.tn || 0) + 1, k, x, y, up: [...up], lvl, spent, aim, pops, big: big || 0, did: did || 0, pk: pk ? [...pk] : null, ac: { ...ac }, own, cd: .2, fresh: false, fire: 9, tangle: 0, born: -9, rage: 0, fx: x, fy: y, pa: G.id * 1.7, bcd: 1, rcd: 1 });
  refreshAll(G); return G;
}
const starsFor = (G) => G.lives >= G.maxLives ? 3 : G.lives >= G.maxLives / 2 ? 2 : 1;
