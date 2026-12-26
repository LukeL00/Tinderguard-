// Keeps the last few seconds of a battle in short lists of numbers, remembers the best stretch, and plays it back.
const KINDS = ['bullet', 'shell', 'grenade', 'bomb', 'lob', 'rocket', 'foam'], FK = Object.keys(FOES), RATE = 1 / 20, KEEP = 6.5;
const mix = (a, b, k) => a + (b - a) * k, turn = (a, b, k) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return a + d * k };
export class Recorder {
  constructor() { this.clear() }
  clear() { this.f = []; this.ev = []; this.hits = []; this.t = 0; this.wait = 0; this.best = null; this.due = null; this.sum = 0 }
  tick(G, dt, events) { // dt: how much of the battle has gone by
    this.t += dt; for (const v of events) {
      if (v.e === 'peel') { const n = FOES[v.k].boss ? 400 : FOES[v.k].big ? 25 : 1; this.hits.push([this.t, n, v.x, v.y]); this.sum += n } if (!'pay level clear win lose wave bell ping tangle'.includes(v.e)) this.ev.push([this.t, v]) }
    while (this.hits.length && this.hits[0][0] < this.t - 3) this.sum -= this.hits.shift()[1]; while (this.ev.length && this.ev[0][0] < this.t - KEEP) this.ev.shift();
    if ((this.wait -= dt) <= 0) { this.wait = RATE; this.f.push(this.shot(G)); while (this.f[0].t < this.t - KEEP) this.f.shift() }
    if (this.sum > 40 && this.sum > (this.due || this.best || { score: 0 }).score * 1.05) { let x = 0, y = 0, n = 0; for (const h of this.hits) { x += h[2] * h[1]; y += h[3] * h[1]; n += h[1] } this.due = { score: this.sum, at: this.t, x: x / n, y: y / n, wave: G.wave } }
    if (this.due && this.t > this.due.at + 1.2) { this.best = { ...this.due, f: this.f.slice(), ev: this.ev.slice() }; this.due = null }
  }
  shot(G) {
    const en = G.en.slice(0, 280), a = new Float32Array(en.length * 11); en.forEach((e, i) => a.set([e.id, FK.indexOf(e.k), e.x, e.y, e.a, e.d, e.off, e.ph, e.hurt, (e.sneak ? 1 : 0) + (e.burnT > 0 ? 2 : 0) + (e.slowT > 0 ? 4 : 0) + (e.stun > 0 ? 8 : 0) + (e.under > 0 ? 16 : 0) + (e.darn ? 32 : 0) + (e.dash > 0 ? 64 : 0), e.max > 3 ? e.hp / e.max : 1], i * 11));
    const sh = G.shots.filter(s => !(s.wait > 0)).slice(0, 140), b = new Float32Array(sh.length * 14); sh.forEach((s, i) => b.set([KINDS.indexOf(s.kind), s.x, s.y, s.dx ?? 99, s.dy ?? 0, s.t, s.T || 0, s.sx, s.sy, s.tx || 0, s.ty || 0, s.ang || 0, (s.high ? 1 : 0) + (s.src.k === 'dot' ? 2 : 0) + (s.s.metal ? 4 : 0) + (s.s.burn ? 8 : 0), s.s.splash || 0], i * 14));
    const c = new Float32Array(G.tw.length * 11); G.tw.forEach((t, i) => c.set([t.id, t.fx, t.fy, t.tx ?? 99, t.ty ?? 0, t.fire, t.spin || 0, t.dir || 0, (t.busy ? 1 : 0) + (t.tangle > 0 ? 2 : 0) + (t.rage > 0 ? 4 : 0), t.pa, 0], i * 11));
    return { t: this.t, a, b, c, train: G.train && G.train.run ? G.train.d : null, tr: G.tricks.map(q => q.kind === 'keg' ? q.back > G.wave ? 1 : 0 : q.open), lives: G.lives };
  }
}
export class Player {
  constructor(clip, G, view) {
    this.c = clip; this.view = view; this.t = clip.f[0].t; this.end = clip.f[clip.f.length - 1].t; this.i = 0; this.ei = 0; this.seen = new Map; this.units = new Map(G.tw.map(t => [t.id, { ...t }]));
    this.g = { ...G, wave: clip.wave, active: true, over: null, en: [], shots: [], mines: [], puddles: [], tw: [], train: G.train && { run: 0, d: 0 }, tricks: G.tricks.map(q => ({ ...q })), stim: 0 }; view.clear(); view.G = this.g;
  }
  // moves on by dt seconds and draws; false when it is over
  draw(dt, st) {
    const C = this.c, left = C.at + .35 - this.t, slow = left < 1 && left > -.9 ? .4 : 1; this.t += dt * slow; if (this.t >= this.end) return false;
    while (C.f[this.i + 1].t < this.t) this.i++; const A = C.f[this.i], B = C.f[this.i + 1], k = (this.t - A.t) / (B.t - A.t || 1), g = this.g, next = new Map; for (let i = 0; i < B.a.length; i += 11) next.set(B.a[i], i); g.en = [];
    for (let i = 0; i < A.a.length; i += 11) { const a = A.a, j = next.get(a[i]), b = B.a, id = a[i]; let e = this.seen.get(id); if (!e) this.seen.set(id, e = { id }); const n = a[i + 9]; Object.assign(e, { k: FK[a[i + 1]], f: FOES[FK[a[i + 1]]], x: j == null ? a[i + 2] : mix(a[i + 2], b[j + 2], k), y: j == null ? a[i + 3] : mix(a[i + 3], b[j + 3], k), a: a[i + 4], d: j == null ? a[i + 5] : mix(a[i + 5], b[j + 5], k), off: a[i + 6], ph: a[i + 7], hurt: a[i + 8], sneak: n & 1, burnT: n & 2, slowT: n & 4, stun: n & 8, under: n & 16, darn: n & 32, dash: n & 64, hp: a[i + 10], max: 1, kept: -9 }); g.en.push(e) }
    g.shots = []; const past = this.t - A.t; for (let i = 0; i < A.b.length; i += 14) { const s = A.b, n = s[i + 12], v = s[i] === 5 ? 6 : 13, q = { kind: KINDS[s[i]], x: s[i + 1], y: s[i + 2], t: s[i + 5] + past, T: s[i + 6] || undefined, sx: s[i + 7], sy: s[i + 8], tx: s[i + 9], ty: s[i + 10], ang: s[i + 11], high: n & 1, src: { k: n & 2 ? 'dot' : '' }, s: { metal: n & 4, burn: n & 8, splash: s[i + 13] }, life: 1 }; if (s[i + 3] < 90) { q.dx = s[i + 3]; q.dy = s[i + 4]; if (!q.T) { q.x += q.dx * v * past; q.y += q.dy * v * past } } g.shots.push(q) }
    g.tw = []; for (let i = 0; i < A.c.length; i += 11) { const a = A.c, b = B.c, j = b[i] === a[i] ? i : -1, t = this.units.get(a[i]); if (!t) continue; const n = a[i + 8]; Object.assign(t, { fx: j < 0 ? a[i + 1] : mix(a[i + 1], b[j + 1], k), fy: j < 0 ? a[i + 2] : mix(a[i + 2], b[j + 2], k), tx: a[i + 3] > 90 ? null : a[i + 3], ty: a[i + 4], fire: a[i + 5] + past, spin: j < 0 ? a[i + 6] : mix(a[i + 6], b[j + 6], k), dir: j < 0 ? a[i + 7] : turn(a[i + 7], b[j + 7], k), busy: n & 1, tangle: n & 2, rage: n & 4 }); g.tw.push(t) }
    if (g.train) { g.train.run = A.train != null ? 1 : 0; g.train.d = A.train == null ? 0 : B.train == null ? A.train : mix(A.train, B.train, k) } g.tricks.forEach((q, i) => { if (q.kind === 'keg') q.back = A.tr[i] ? 1e9 : 0; else q.open = A.tr[i] }); g.lives = A.lives; g.t = this.t;
    const heard = []; while (this.ei < C.ev.length && C.ev[this.ei][0] <= this.t) { const v = C.ev[this.ei++][1]; this.view.event(v); heard.push(v) }
    const f = Math.min(1, Math.max(0, 1 - (left - .2) / 1.6)) * Math.min(1, Math.max(0, (this.end - this.t) / .5)); this.view.draw(g, dt * slow, { ...st, focus: { x: C.x, y: C.y, k: f * .8 } }); return heard;
  }
}
