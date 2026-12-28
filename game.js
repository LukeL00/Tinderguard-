// Screens, touch, the heads-up display and saving. The rules are in sim.js and the 3D picture is in view.js.
import { View } from './view.js';
import { Duo, cleanName } from './net.js';
import { extras } from './more.js';
import { Recorder, Player } from './replay.js';
const $ = id => document.getElementById(id), KEY = 'tinderguard', LAST = 'tin-bastion', OLD = 'thirteen-socks', clampN = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, num = n => Math.floor(n).toLocaleString('en-GB');
const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } };
const save = Object.assign({ xp: 0, stars: {}, medals: {}, perks: {}, run: null, best: {}, camp: {}, daily: { last: 0, streak: 0, best: 0, wins: 0 }, n: { pops: 0, boss: 0, kinds: {}, five: {}, heroes: {}, clean: 0, deep: 0, duo: 0, hard: {}, abil: 0 }, got: {}, name: '', seen3: 0, cats: null, maps: [], school: {}, fails: {}, hints: {}, duo: null, opts: {} }, read(KEY) || read(LAST) || (o => o ? { xp: o.xp || 0, stars: o.stars || {}, medals: o.medals || {}, perks: o.perks || {}, best: o.best || {}, seen3: o.seen3 } : {})(read(OLD))); // progress from when the game had its earlier names carries over
save.opts = Object.assign({ fx: .7, mus: .45, auto: false, gfx: 'auto', fps: false, shake: true, buzz: true, voice: true, hero: 'dot', sharp: false }, save.opts);
if (save.run && save.run.v !== 3) save.run = null;
// own: cats, hats and outfits found. wear: what each cat has on. out: cats that stay at home. gifts: presents to open
save.cats = Object.assign({ own: {}, wear: {}, out: {}, gifts: Math.min(6, Object.keys(save.camp).length) }, save.cats);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)) } catch (e) {} };
Sound.set({ fx: save.opts.fx, mus: save.opts.mus });

let view; try { view = new View($('gl')) } catch (e) { console.warn(e); $('load').textContent = 'This game needs 3D graphics (WebGL), which this browser has switched off.'; throw e }
const ov = $('over'), ox = ov.getContext('2d');
let G = null, W = 0, H = 0, P = false, mode = 'home', paused = false, speed = 1, hold = null, ghost = null, drag = false, sel = null, aim = false, txt = [], tipT = 0, tut = -1, autoT = 0, duo = null, holdPing = false, field = [0, 0, 1, 1];

/* ---------- ranks and stars ---------- */
const rankOf = xp => { let r = 1; while (r + 1 < RANK_XP.length && xp >= RANK_XP[r + 1]) r++; return r }, unlocked = k => rankOf(save.xp) >= TOWERS[k].rank;
const campStars = () => Object.values(save.camp).reduce((a, b) => a + b, 0), starTotal = () => Object.values(save.stars).reduce((a, b) => a + b, 0) + Object.keys(save.medals).length + campStars() + Object.keys(save.got).length * 2, starSpent = () => PERKS.reduce((a, p) => { let n = 0; for (let i = 0; i < (save.perks[p.id] || 0); i++) n += p.cost; return a + n }, 0);
// how far along each medal is
const count = o => Object.keys(o).length, medalNow = { pops: () => save.n.pops, pops2: () => save.n.pops, boss: () => save.n.boss, boss2: () => count(save.n.kinds), five: () => count(save.n.five), five2: () => count(save.n.five), heroes: () => count(save.n.heroes), clean: () => save.n.clean, daily: () => save.daily.wins, camp: () => Object.keys(save.camp).filter(i => i < PART1).length, camp2: () => Object.keys(save.camp).filter(i => i >= PART1).length, school: () => count(save.school), cats: () => count(save.cats.own), deep: () => save.n.deep, duo: () => save.n.duo, hard: () => count(save.n.hard), abil: () => save.n.abil };
function medals() { for (const m of MEDALS) if (!save.got[m.id] && medalNow[m.id]() >= m.n) { save.got[m.id] = 1; store(); Sound.play('up'); toast(`Medal: ${m.name}. 2 stars for headquarters`) } }

/* ---------- graphics that look after themselves ---------- */
const TIERS = ['Low', 'Medium', 'High', 'Ultra'], touch = matchMedia('(pointer:coarse)').matches, dots = devicePixelRatio || 1;
// A ladder of [effects, dots drawn for each point of the screen], from the lightest to the best. Dots matter most: fewer
// than the screen has looks blurry, so effects go first and the picture itself last.
const gov = { t: 0, n: 0, good: 0, bad: 0, tier: 1, dpr: 1, rung: 0, top: 0, steps: [], fps: 60, budget: 16.7, probe: null,
  ladder() {
    const o = save.opts, q = +o.gfx, all = o.gfx !== 'auto' ? (o.sharp ? [3] : [1.5, 2, 2.5, 3]).map(d => [q, d]) : o.sharp ? [[0, 3], [1, 3], [2, 3]] : [[0, touch ? 1 : .7], [0, 1.5], [0, 2], [1, 2], [1, 2.5], [2, 2.5], [2, 3]];
    return all.map(([q, d]) => [q, Math.min(d, dots)]).filter((a, i, l) => !i || a[0] !== l[i - 1][0] || a[1] !== l[i - 1][1])
  },
  start() { const o = save.opts, l = this.steps = this.ladder(); this.top = l.length - 1; this.t = this.n = this.good = this.bad = 0; this.probe = null; let r = o.gfx !== 'auto' || o.sharp ? this.top : l.findIndex(a => a[0] === (touch ? 1 : 2) && a[1] >= Math.min(2.5, dots)); if (o.rung && o.rung[0] === this.key()) r = o.rung[1]; this.set(r, true) },
  key() { return `${save.opts.gfx}${save.opts.sharp ? 's' : ''}${this.steps.length}` },
  // Battery savers hold every page to 30 frames a second, and simpler graphics cannot change that. So before lowering
  // anything, stop drawing for a moment: if the frames are still slow, it is the phone's own limit, not our work.
  check(ms) { this.probe.push(ms); if (this.probe.length < 14) return; const l = this.probe.slice(4).sort((a, b) => a - b), slow = this.slow; this.probe = null; this.t = this.n = 0; this.budget = l[5] > 25 ? 33.4 : 16.7; if (slow > this.budget * 1.38) this.lower() },
  lower() { if (this.rung) { this.top = this.rung - 1; this.set(this.top) } },
  frame(ms) {
    if (ms > 400) return; this.t += ms; this.n++; if (this.t < 1000) return; const avg = this.t / this.n; this.fps = 1000 / avg; this.t = this.n = 0; if (save.opts.fps) $('fps').textContent = `${Math.round(this.fps)} fps, ${TIERS[this.tier].toLowerCase()}, sharpness ${Math.round(this.dpr / dots * 100)}%`; if (mode !== 'play' || paused || !G) return;
    if (avg > this.budget * 1.38) { this.good = 0; if (++this.bad < 2) return; this.bad = 0; this.slow = avg; if (this.rung) this.probe = [] }
    else { this.bad = 0; if (avg < 18) this.budget = 16.7; if (avg < this.budget * 1.08 && ++this.good > 6) { this.good = 0; if (this.rung < this.top) this.set(this.rung + 1) } } }, // a battery saver's steady 30 counts as good too
  set(r, first) { const l = this.steps; this.rung = r = clampN(r, 0, l.length - 1); [this.tier, this.dpr] = l[r]; if (!first) { save.opts.rung = [this.key(), r]; store() } view.quality(this.tier); if (!first) layout() } };

/* ---------- layout ---------- */
function layout() {
  W = innerWidth; H = innerHeight; const p = H > W, turned = p !== P; P = p; const b = document.body.classList; b.toggle('port', P); b.toggle('land', !P); b.toggle('tall', P && H >= 760);
  document.documentElement.style.setProperty('--sw', clampN(W * .2, 196, 236) + 'px'); const d = Math.min(dots, 3); ov.width = Math.round(W * d); ov.height = Math.round(H * d); view.size(W, H, gov.dpr);
  if (mode === 'play') {
    const top = $('hud').offsetHeight, s = $('side'), r = P ? 0 : s.offsetWidth, bot = P ? s.offsetHeight : 0; $('hud').style.right = r + 'px'; field = [0, top, W - r, H - top - bot];
    view.setMap(G, P); view.fit(4, top - 2, W - r - 8, H - top - bot); $('tip').style.top = top + 6 + 'px'; $('tip').style.left = (W - r) / 2 + 'px'; const sw = Math.min(W - r - 16, 470); $('say').style.cssText = `top:${top + 6}px;left:${(W - r - sw) / 2}px;width:${sw}px`; if (sel) inspect();
  } else if (demo) { view.setMap(demo, false); view.sunFit() }
}
let rz; const again = () => { clearTimeout(rz); rz = setTimeout(layout, 80) }; addEventListener('resize', again);
if (navigator.standalone) { // installed on an iPhone: the real height arrives a moment after the start, not always with a resize
  document.documentElement.classList.add('ios-app'); window.visualViewport && visualViewport.addEventListener('resize', again); const fit = () => { if (innerWidth !== W || innerHeight !== H) again() }; for (const t of [300, 700, 1200, 2500]) setTimeout(fit, t); addEventListener('orientationchange', () => { setTimeout(fit, 400); setTimeout(fit, 1200) }); document.addEventListener('visibilitychange', () => setTimeout(fit, 400));
}

/* ---------- a battle that plays itself behind the title ---------- */
let demo = null;
function makeDemo() {
  let s = 5; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647 }; demo = newGame(1, 0, 'std', {}, r, { heroes: HEROES }); demo.tokens = 1e6; demo.lives = demo.maxLives = 1e9; demo.wave = 12;
  for (const [k, x, y, up] of [['rifle', 7.2, 3.1, [0, 3, 2]], ['tank', 8.6, 4.6, [3, 2, 0]], ['flame', 3.9, 3.2, [0, 3, 0]], ['sniper', 6.4, 4.9, [2, 0, 0]], ['dot', 3.7, 4.4, 0], ['swift', 8, 7.4, 0], ['heli', 9.2, .7, [0, 0, 3]], ['mortar', 11.3, 5.4, [0, 0, 3]], ['rifle', 11.3, 3.2, [3, 0, 0]], ['tesla', 6.2, 1.1, [0, 0, 0]], ['rocket', 11.2, 7.6, [0, 2, 0]], ['plane', 1.2, 7, [0, 3, 0]]]) { const p = nearSpot(demo, x, y, k, 1), t = p && build(demo, k, ...p); if (t) { if (up) t.up = up; else t.lvl = 9; refreshAll(demo) } }
}

/* ---------- the overlay: health bars and floating words ---------- */
const say2 = (x, y, t, col = '#fff', big = 1) => txt.push({ x, y, t, col, big, a: 0 });
function overlay(dt) {
  const k = ov.width / W; ox.setTransform(k, 0, 0, k, 0, 0); ox.clearRect(0, 0, W, H); if (mode !== 'play' || !G) return;
  for (const e of G.en) if (e.max > 3 && e.hp < e.max && e.max < 1e9 && !(e.under > 0)) { const [x, y] = view.at(e.x, e.y, e.f.big ? e.f.size * 2 + .2 : e.f.fly ? 1.5 : .95), w = Math.max(view.unit * .5, e.f.size * view.unit * 1.5), h = e.f.big ? 7 : 4; ox.fillStyle = '#14170f'; ox.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3); ox.fillStyle = e.hp / e.max > .4 ? '#8fd04a' : '#ff6a3d'; ox.fillRect(x - w / 2, y, w * Math.max(0, e.hp / e.max), h) }
  { const u = more.inLesson() && more.inLesson().unit; if (u) { const [x, y] = view.at(u.x, u.y, 1.1), z = 15, b = y - 8 - Math.abs(Math.sin(performance.now() / 260)) * 12; ox.fillStyle = '#ffc23d'; ox.strokeStyle = '#14170f'; ox.lineWidth = 4; ox.beginPath(); ox.moveTo(x, b); ox.lineTo(x - z, b - z); ox.lineTo(x - z * .4, b - z); ox.lineTo(x - z * .4, b - z * 2.2); ox.lineTo(x + z * .4, b - z * 2.2); ox.lineTo(x + z * .4, b - z); ox.lineTo(x + z, b - z); ox.closePath(); ox.stroke(); ox.fill() } }
  ox.textAlign = 'center'; ox.lineJoin = 'round'; for (const t of txt) { t.a += dt; const [x, y] = view.at(t.x, t.y, .9 + t.a * .9); ox.globalAlpha = clampN((1.3 - t.a) * 3, 0, 1); ox.font = `400 ${Math.round(clampN(view.unit * .36, 15, 24) * t.big)}px "Black Ops One",sans-serif`; const w = ox.measureText(t.t).width / 2 + 6, X = clampN(x, w, field[2] - w); ox.lineWidth = 4; ox.strokeStyle = '#14170f'; ox.strokeText(t.t, X, y); ox.fillStyle = t.col; ox.fillText(t.t, X, y) } ox.globalAlpha = 1; txt = txt.filter(t => t.a < 1.3);
}
let buzzT = 0; const buzz = (p, gap = 0) => { const t = performance.now(); if (!save.opts.buzz || t < buzzT) return; buzzT = t + gap; try { navigator.vibrate && navigator.vibrate(p) } catch (x) { /* not on this device */ } };
let slowT = 0, slowAt = null; const slowK = () => slowT <= 0 ? 1 : slowT > .5 ? .3 : 1 - slowT * 1.4; // a boss going down: a moment in slow motion, looking its way
const VOICE = { dot: ['Reporting for duty.', 'Eyes front.'], fuse: ['Stand well back. Further.', 'I brought the big box.'], tonic: ['Nobody rusts on my watch.', 'Drink up.'], cog: ['I can fix that. Or break it.', 'Give me two minutes and a spanner.'], swift: ['Is it windy up here, or is that me?', 'Going up.'] };
const BOSS_SAY = { dot: 'Big one! All guns on it.', fuse: 'Ooh. That is a lot of target.', tonic: 'Deep breaths, everyone. Then shoot.', cog: 'Look at the size of that spanner job.', swift: 'I can see it from up here. I wish I could not.' };
function onEvent(v) {
  const e = v.e; view.event(v); Sound.play(e);
  if (e === 'build') { if (v.k === 'sniper') { const t = G.tw.find(t => t.id === v.id); if (t && t.cat) { if (save.opts.voice) Sound.meow(t.cat[0]); say2(v.x, v.y, CATS[t.cat[0]], '#ffd45e') } } else if (TOWERS[v.k].hero && G.x.lesson == null) dot(VOICE[v.k][Math.random() * 2 | 0], 3, v.k) }
  else if (e === 'boom' && v.r > 1.05) buzz(v.r > 1.5 ? 28 : 14, 140); else if (e === 'keg') buzz([40, 30, 40]); else if (e === 'bump') buzz(12, 160); else if (e === 'bell') { if (hint('train')) tip('A train is coming. It runs over whatever is on the line', 4) }
  else if (e === 'gas' && v.n && hint('gas')) tip('A Fizzer stunned a unit. Tap it to wake it, or wait a moment', 5); else if (e === 'dig' && v.down && hint('dig')) tip('It has gone under the road. Mines and artillery still reach it', 5);
  if (e === 'pay') say2(v.x, v.y, '+' + num(v.n), '#ffd45e'); else if (e === 'level') say2(v.x, v.y, 'Level ' + v.n, '#ffd45e');
  else if (e === 'peel') { save.n.pops++; const f = FOES[v.k]; if (f.boss) { save.n.boss++; save.n.kinds[v.k] = 1; toast(`${f.name} is scrap!`); medals(); buzz([60, 40, 60, 40, 160], 900); if (!calm && !G.en.some(q => q.f.boss && !q.dead)) { slowT = 2.2; slowAt = { x: v.x, y: v.y } } } }
  else if (e === 'up' && v.n === 5) { save.n.five[v.k + v.i] = 1; medals() } else if (e === 'ping') say2(v.x, v.y, 'Here!', v.own ? '#ff9a3d' : '#4fd6e8', 1.3);
  else if (e === 'charge') say2(v.x, v.y, 'Charge!', '#ff8a7a', 1.2);
  else if (e === 'steal') { say2(v.x, v.y, '-' + num(v.n), '#ff8a7a', 1.2); bump('h-lives'); buzz(50, 200) }
  else if (e === 'abil') save.n.abil++, say2(v.x, v.y, ABILS[v.k].name + '!', '#ffd45e', 1.2); else if (e === 'tangle') { if (!save.tang) { save.tang = 1; tip('That unit is out of action. Tap it to bring it back', 5) } }
  else if (e === 'clear') waveDone(v); else if (e === 'win' || e === 'lose') { const g = G; setTimeout(() => g === G && finish(e === 'win'), slowT > 0 ? 2700 : 1200) }
}

const hint = k => { if (save.hints[k]) return false; save.hints[k] = 1; store(); return true };

/* ---------- panels ---------- */
const IC = { cure: '<path d="M12 20S4 14.500 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 5.500-8 11-8 11zM12 10v5M9.500 12.500h5"/>', over: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l4 2"/>', gale: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h6"/>', wash: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="6"/>', spin: '<path d="M20 12H5M11 5l-7 7 7 7"/>', rage: '<path d="M4 9h11v5H4zM15 11h6M7 14v5M11 14v3"/>', freeze: '<path d="M12 3v18M4 7.500l16 9M20 7.500l-16 9"/>', barrage: '<path d="M6 3v9M12 6v9M18 3v9M4 20l3-4 3 4 3-4 3 4 3-4 2 4"/>', head: '<circle cx="12" cy="12" r="8"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>', field: '<path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 12V8M6 11 4 9M18 11l2-2"/>', emp: '<path d="M13 2 5 14h6l-1 8 9-13h-6z"/>', strike: '<path d="M12 3v18M3 13l9-5 9 5M8 20h8"/>', drop: '<path d="M4 10a8 7 0 0 1 16 0zM4 10l6 6M20 10l-6 6M9 16h6v5H9z"/>', stim: '<path d="M12 3l2.700 6 6.300.6-4.800 4.300 1.500 6.300L12 17l-5.700 3.200 1.500-6.300L3 9.600 9.300 9z"/>', out: '<path d="M4 9v6h4l7 4V5L8 9zM19 9a5 5 0 0 1 0 6"/>' };
const el = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t != null) e.textContent = t; return e }, pics = {}, pic = (k, foe) => { const id = (foe ? 'F' : '') + k; if (!pics[id]) pics[id] = foe ? view.foePic(k, 132) : view.unitPic(k, 132); const c = el('canvas'); c.width = c.height = 132; c.getContext('2d').drawImage(pics[id], 0, 0); return c };
const trayB = {}, powB = {};
function buildTray() {
  const t = $('tray'); t.textContent = ''; for (const k in trayB) delete trayB[k]; for (const k of [myHero(), ...UNITS]) { const b = el('button'); b.dataset.k = k; b.append(pic(k), el('span')); b.setAttribute('aria-label', TOWERS[k].name); b.onpointerdown = e => { if (!e.button) down = { k, x: e.clientX, y: e.clientY, was: hold === k } }; b.onclick = () => { if (!drag) pick(k) }; b.hidden = !allowed(G, k) || !!G.x.only && !G.x.only.includes(k); t.append(b); trayB[k] = b }
  const p = $('powers'); p.textContent = ''; for (const k of [...Object.keys(POWERS), ...Object.keys(ABILS)]) { const b = el('button', POWERS[k] ? '' : 'ab'); b.dataset.k = k; b.innerHTML = `<svg viewBox="0 0 24 24">${IC[k]}</svg><i></i><small></small>`; const d = POWERS[k] || ABILS[k]; b.setAttribute('aria-label', d.name); b.title = `${d.name}. ${d.does}`; b.onclick = () => usePower(k); p.append(b); powB[k] = b }
}
const can = k => unlocked(k) || !!G && G.x.lesson != null, myHero = () => G.heroes[duo ? Math.min(duo.me, G.heroes.length - 1) : 0];
const set = (e, t) => { if (e.textContent !== t) e.textContent = t };
function hud() {
  if (!G || mode !== 'play') return; set($('h-lives').lastElementChild, num(G.lives)); $('h-lives').classList.toggle('low', G.lives < G.maxLives * .3); set($('h-tok').lastElementChild, num(G.tokens)); set($('h-wave').lastElementChild, G.endless ? '' + G.wave : `${G.wave}/${G.total}`);
  for (const k in trayB) { const b = trayB[k], c = priceOf(G, k), l = !can(k), used = TOWERS[k].hero && heroOf(G, k), n = l || used ? 'lock' : hold === k ? 'on' : G.tokens < c ? 'poor' : ''; if (b.className !== n) b.className = n; set(b.lastChild, l ? 'Rank ' + TOWERS[k].rank : used ? 'On duty' : num(c)) }
  const ab = abilities(G); for (const k in powB) { const b = powB[k], pw = POWERS[k], l = !pw && ab.get(k), c = pw ? G.cool[k] : l ? Math.min(...l.map(t => waitOf(t, k))) : 0; b.hidden = !pw && !l; if (b.hidden) continue; b.classList.toggle('on', aim && k === 'wash'); const max = pw ? pw.cool * (1 - .15 * (save.perks[k] || 0)) : ABILS[k].cool; b.children[1].style.transform = `scaleY(${clampN(c / max, 0, 1)})`; set(b.lastChild, c > 0 ? '' + Math.ceil(c) : '') }
  const go = $('b-go'), cl = G.active ? 'run' : tut === 1 ? '' : 'pulse'; if (go.className !== cl) go.className = cl; set(go.firstChild, G.active ? `Speed ${speed}x` : 'Start wave'); set(go.lastChild, G.active ? '' : wavePeek(G.wave + 1)); if (sel) inspect(true);
  const bs = G.en.find(e => e.f.boss); Sound.boss(!!bs); if (bs && G.saidBoss !== bs.k) { G.saidBoss = bs.k; if (heroOf(G, myHero()) && !(save.met4 && !save.met4[bs.k])) dot(BOSS_SAY[myHero()], 4, myHero()) } $('boss').hidden = !bs; document.body.classList.toggle('bossy', !!bs); if (bs) { set($('boss').firstChild, bs.f.name); $('boss').lastChild.firstChild.style.width = Math.max(0, bs.hp / bs.max * 100) + '%' }
}
function wavePeek(n) { if (n > G.total && !G.endless) return ''; const g = makeWave(n, G.total, G.map.boss, G.plan), b = g.reduce((a, x) => RANK.indexOf(x.k) > RANK.indexOf(a.k) ? x : a); return (b.sneak ? 'Hidden ' : b.darn || G.moult ? 'Moulting ' : '') + FOES[b.k].name.replace('The ', '') }
let inspKey = '';
function inspect(quiet) {
  const box = $('insp'), t = sel; box.hidden = !t; if (!t) { inspKey = ''; return } const def = TOWERS[t.k], costs = def.hero ? [] : [0, 1, 2].map(i => upCost(G, t, i)), key = [t.id, t.up, t.lvl, costs.map(c => c != null && G.tokens >= c), costs, t.aim, refund(G, t), G.over, P].join('|'), pops = t.s.dmg != null && !def.idle ? `${num(t.pops)} shells broken` : def.does;
  if (quiet && key === inspKey) { const p = box.querySelector('.pops'); if (p) set(p, pops); return } inspKey = key; box.textContent = '';
  const h = el('div', 'ih'), d = el('div'); d.append(el('b', '', t.cat ? `${CATS[t.cat[0]]} the sniper` : def.name), el('br'), el('span', 'pops', pops)); const x = el('button', '', '×'); x.setAttribute('aria-label', 'Close'); x.onclick = () => choose(null); h.append(d, x); box.append(h);
  if (def.hero) { const n = HERO_LEVELS[t.k][t.lvl + 1]; box.append(el('div', 'lvl', `Level ${t.lvl} of 20. ` + (n ? `Next: ${n[0]}. Goes up a level every ${G.quick ? 'wave' : 'two waves'}.` : 'There is nobody left to salute.'))) }
  else { const u = el('div', 'ups'); def.up.forEach((path, i) => { const n = t.up[i], b = el('button'), pip = el('div', 'pips'), after = t.up.map((v, j) => j === i ? Math.min(5, v + (costs[i] == null ? 0 : 1)) : v); for (let j = 0; j < 5; j++) pip.append(el('i', j < n ? 'f' : '')); b.append(pip); const c = costs[i]; if (c == null) { b.append(el('b', '', n ? path[n - 1].name : 'Closed'), el('span', '', n >= 5 ? 'Finished' : n ? 'As far as this path goes' : 'Two other paths are in use')); b.disabled = true } else { b.append(el('b', '', path[n].name), more.stepPic(t.k, after, t.cat), el('span', '', path[n].does), el('em', '', num(c))); b.disabled = G.tokens < c } b.id = 'up' + i; b.onclick = () => act(['u', t.n, i]) || Sound.play('no'); u.append(b) }); box.append(u) }
  const see = def.hero ? null : el('button', 'see', 'See all steps'); if (see) see.onclick = () => { Sound.play('tap'); const g = G, was = paused; if (!duo) paused = true; more.steps(G, t, () => { if (!duo) paused = was; screen(null); inspect(); hud() }, i => { const ok = G === g && act(['u', t.n, i]); if (!ok) Sound.play('no'); return ok }) };
  const row = el('div', 'ib'); if (see) row.append(see); if (!def.aura && !def.idle && !'nest flame mine'.includes(t.k)) { const names = { first: 'first', last: 'last', strong: 'strongest', near: 'nearest' }, b = el('button', '', 'Aims at ' + names[t.aim]); b.onclick = () => { const o = Object.keys(names); act(['t', t.n, o[(o.indexOf(t.aim) + 1) % 4]]); Sound.play('tap'); inspect() }; row.append(b) }
  const s = el('button', 'sell', `Sell for ${num(refund(G, t))}`); s.onclick = () => { act(['s', t.n]) ? choose(null) : Sound.play('no') }; if (G.nosell && !(t.fresh && !G.active)) { s.textContent = 'No refunds today'; s.disabled = true } row.append(s); box.append(row);
  sayAway();
  // keep the panel clear of the unit it is about
  const [ux, uy] = view.at(t.x, t.y), [, top, fw, fh] = field; box.style.maxHeight = fh - 8 + 'px'; if (P) { const low = uy > top + fh * .5; box.style.top = low ? top + 4 + 'px' : 'auto'; box.style.bottom = low ? 'auto' : H - top - fh + 7 + 'px'; box.style.left = box.style.right = '7px'; box.style.width = 'auto' } else { const w = Math.min(236, fw * .36); box.style.width = w + 'px'; box.style.top = top + 4 + 'px'; box.style.bottom = 'auto'; const lft = ux > fw / 2; box.style.left = lft ? '8px' : 'auto'; box.style.right = lft ? 'auto' : W - fw + 8 + 'px' }
}
// what is being said keeps clear of the open panel
function sayAway() { const s = $('say'), [ux, uy] = view.at(sel.x, sel.y), [, top, fw, fh] = field; if (P) { const low = uy > top + fh * .5; s.style.top = low ? 'auto' : top + 6 + 'px'; s.style.bottom = low ? H - top - fh + 8 + 'px' : 'auto' } else { if (more.inLesson()) { s.style.top = 'auto'; s.style.bottom = '8px' } const w = Math.min(470, fw - Math.min(236, fw * .36) - 26); s.style.width = w + 'px'; s.style.left = (ux > fw / 2 ? fw - w - 8 : 8) + 'px' } }
function choose(t) { sel = t; if (t) { hold = null; aim = false } inspect(); hud() }
function tip(t, secs = 3) { $('tip').textContent = t; $('tip').hidden = false; tipT = secs }
function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') }
let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3600) }
let sayT; function dot(t, secs = 9, who = 'dot') { const s = $('say'); if (s.dataset.who !== who || !s.firstChild.firstChild) { s.dataset.who = who; s.firstChild.replaceChildren(pic(who)) } if (save.opts.voice) Sound.speak(who, Math.min(11, 2 + t.split(' ').length * .8 | 0)); s.lastChild.textContent = t; s.hidden = false; $('tip').hidden = true; if (!P && more.inLesson()) { s.style.top = 'auto'; s.style.bottom = '8px' } if (sel && G) sayAway(); clearTimeout(sayT); sayT = setTimeout(() => s.hidden = true, secs * 1000) }
$('say').onclick = () => { if (!more.inLesson()) $('say').hidden = true };

/* ---------- orders ---------- */
// Everything a player does to the battle goes through here, so that a friend's game can be told about it.
function apply(c, own, force) {
  const [k, a, b, d, look] = c, t = 'usft'.includes(k) && G.tw.find(t => t.n === a);
  if (k === 'b') { const t = build(G, a, b, d, force, look); if (t) { t.own = duo || G.duo ? own : null; if (force) G.tokens = Math.max(0, G.tokens) } return t }
  if (k === 'w') { if (G.active && force) { G.en = []; G.queue = []; step(G, 1 / 60) } if (!startWave(G)) return false; Sound.busy(true); if (duo) duo.keep(); if (G.train && hint('rail')) tip('Trains use that track. Keep an eye on it', 4); else if (G.tricks.some(q => q.kind === 'bridge') && hint('bridge')) tip('Tap a bridge to swing it open. They have to wait', 5); else if (G.tricks.some(q => q.kind === 'keg') && hint('keg')) tip('Tap a red powder barrel when they are beside it', 5); $('say').hidden = true; if (tut >= 0) { tut = -1; save.seen3 = 1; store() } intro(); return true }
  if (k === 'p') return power(G, a, b, d); if (k === 'a') return useAbility(G, a); if (k === 'g') { G.ev.push({ e: 'ping', x: a, y: b, own }); return true } if (k === 'v') { speed = a; return true } if (k === 'x') return useTrick(G, a); if (k === 'z') { return true }
  if (!t) return false; if (k === 'u') return upgrade(G, t, b, force); if (k === 's') return sell(G, t); if (k === 'f') { t.tangle = 0; Sound.play('pop'); view.burst(t.x, t.y, .4, 12, 2.4, () => ({ col: '#ff9a4a', s: .06, dur: .5, g: 4 })); return true } if (k === 't') { t.aim = b; return true }
}
function act(c) { const r = duo ? duo.send(c) : apply(c, 0); if (r) { inspect(); hud(); autosave() } return r }

/* ---------- playing ---------- */
function pick(k, dragging) {
  Sound.start(); if (!G || G.over || paused) return; if (!can(k)) { Sound.play('no'); tip(`${TOWERS[k].name}. ${TOWERS[k].does} Unlocks at rank ${TOWERS[k].rank}, ${RANKS[TOWERS[k].rank]}`, 4); return } if (TOWERS[k].hero && heroOf(G, k)) { choose(heroOf(G, k)); return }
  if (hold === k && !dragging) { hold = ghost = null; $('tip').hidden = true; hud(); return } if (G.tokens < priceOf(G, k)) { Sound.play('no'); tip(`${TOWERS[k].name}. ${TOWERS[k].does} Costs ${num(priceOf(G, k))}`, 4); return }
  sel = null; inspect(); aim = false; hold = k; ghost = null; Sound.play('tap'); $('say').hidden = true; tip(`${TOWERS[k].name}. ${TOWERS[k].does}`, 6); if (tut === 0) tut = 1; hud();
}
function usePower(k) {
  Sound.start(); if (!G || paused || G.over) return; const d = POWERS[k] || ABILS[k]; if (!G.active) { Sound.play('no'); tip(`${d.name}. ${d.does}. Use it during a wave`); return }
  if (k === 'wash') { if (G.cool.wash > 0) { Sound.play('no'); return } aim = !aim; hold = null; sel = null; inspect(); if (aim) tip(d.does); hud(); return } if (!act(POWERS[k] ? ['p', k] : ['a', k])) Sound.play('no'); hud();
}
function go() {
  Sound.start(); if (!G || G.over || paused) return; if (G.active) { act(['v', speed % 3 + 1]); Sound.play('tap'); return }
  if (!canStart(G)) return; autosave(); act(['w']); hud();
}
$('b-go').onclick = go;
const INTRO = { hornet: 'Air raid! Hornets fly straight at the Lamp. Flame, mortars and mines cannot reach them. Rifles can.', ironback: 'Ironbacks are armoured. Bullets bounce off. You want fire, blasts, lightning or a tank.', mudback: 'Mudbacks are caked in clay, so blasts do nothing to them. Shoot them or burn them.', sparkbug: 'Sparkbugs are full of lightning. Tesla coils and foam do not work on them.', mender: 'That is a Mender, their medic. It puts new shells on the others. Get it early.', buggy: 'A Scrap buggy. Tough, and three Goliaths inside. This is what upgrades are for.', crusher: 'Crusher! Three Buggies inside. Hit it with everything.', crawler: 'That is a Land crawler. I had hoped they were a story.', ram: 'The Ram! It puts its head down and charges. Slow it, stun it, and keep guns near the Lamp.', brood: 'Mother Brood. She drops Skitters as she walks, so you need something quick beside something strong.', volt: 'Stormhorn. When he knocks a unit out, tap it to bring it back.', king: 'General Corrosion. He does everything the others did. So do we.', digger: 'Diggers! They go under the road and come up further along. Mines and artillery reach them down there.', fizzer: 'Fizzers are full of gas, and it stuns units close by. Shoot them from a distance.', warden: 'Wardens hold a shield over the small ones. Break the Warden first.', auger: 'The Auger. It will dive past your guns, so keep some near the Lamp.', moth: 'The Ash Moth flies. Only what can hit aircraft can hit her.', queen: 'Queen Verdigris. Break her Wardens, wake your units, and use everything on the map.' };
function intro() { save.met4 = save.met4 || {}; for (const g of makeWave(G.wave, G.total, G.map.boss, G.plan)) for (const id of [g.sneak && 'sneak', g.darn && 'darn', g.k]) { if (!id || save.met4[id]) continue; save.met4[id] = 1; const t = id === 'sneak' ? 'Sneaks are camouflaged. Heroes can see them. Most units have an upgrade for it.' : id === 'darn' ? 'Moulters grow their shells back. Hit them hard and fast.' : INTRO[id]; if (t) { dot(t, 7); store(); return } } }
function waveDone(v) {
  Sound.busy(false); tip(`Wave ${G.wave} clear. ${v.pay} tokens`, 2); const a = rankOf(save.xp); save.xp += Math.round((20 + Math.min(G.wave + G.wave0 * .5, 80) * 4) * (1 + G.di * .25)); save.n.deep = Math.max(save.n.deep, G.wave); const b = rankOf(save.xp); if (G.endless) { const id = G.mi + '-' + G.di; if (!G.map.seed) save.best[id] = Math.max(save.best[id] || 0, G.wave) } medals();
  if (b > a) { const n = [...UNITS, ...HEROES].filter(k => TOWERS[k].rank > a && TOWERS[k].rank <= b); Sound.play('up'); dot(`You are now a ${RANKS[b]}.` + (n.length ? ` New for you: ${n.map(k => TOWERS[k].name).join(', ')}.` : ''), 7) } autosave(); autoT = 1.4; aim = false;
}
function autosave() { if (G && !G.active && !G.over && !duo && !G.duo && G.x.lesson == null) save.run = saveRun(G); store() }
const SONG = { snow: 'cold', canal: 'cold', dock: 'cold', city: 'city', bunker: 'city', jungle: 'city', roof: 'city', foundry: 'foundry', lava: 'foundry', deep: 'deep', copper: 'copper' };
// x: see newGame. run: a saved battle to carry on with
function begin(mi, di, md = 'std', run, x = {}) {
  if (duo && duo.st !== 'play') { duo.leave(); duo = null }
  if (!run && !duo) x = { heroes: [heroNow()], ...x }; more.endLesson(); slowT = 0; replay = null; G = run ? loadRun(run, duo ? {} : save.perks, duo ? seeded(x.seed) : Math.random) : newGame(mi, di, md, duo ? {} : save.perks, x.seed ? seeded(x.seed) : Math.random, x); G.duo = !!duo; mode = 'play'; paused = false; speed = 1; sel = hold = ghost = null; aim = holdPing = false; txt = []; autoT = 0; rec.clear(); Sound.song(SONG[G.map.theme]); screen(null); $('hud').hidden = $('side').hidden = false; tut = save.seen3 || run || x.lesson != null ? -1 : 0; $('b-ping').hidden = !duo; buildTray(); inspect(); hud(); layout(); Sound.busy(false);
  if (!run) { const m = MISSIONS[x.camp], w = x.mods && x.mods.length ? ' ' + x.mods.map(k => `${MODS[k].name}: ${MODS[k].does.toLowerCase()}.`).join(' ') : ''; dot((m ? m.say : x.own ? `${G.map.name}. Drawn by hand, and defended the same way. ${FOES[G.map.boss].name} is with them.` : x.gen ? `${G.map.name}. Nobody has been here before, so nobody can say you are doing it wrong. ${FOES[G.plan ? G.plan.boss : G.map.boss].name} is with them.` : G.map.name + '. Keep them off the Lamp.') + (tut === 0 ? ' Pick a Rifleman, then place him beside the road.' : w), 12); autosave() }
}
const heroNow = () => unlocked(save.opts.hero) ? save.opts.hero : 'dot';
function leave(fn) { more.endLesson(); replay = null; Sound.boss(false); Sound.song(''); if (duo) { duo.leave(); duo = null } $('boss').hidden = true; G = null; mode = 'home'; $('hud').hidden = $('side').hidden = $('tip').hidden = $('say').hidden = $('insp').hidden = true; sel = hold = null; aim = false; Sound.busy(false); layout(); fn() }
const perfect = g => g.lives >= g.maxLives;
function finish(win) {
  if (!G || !G.over) return; if (G.x.lesson != null) { Sound.busy(false); return more.lessonOver(win) } const g = G, x = g.x, id = g.mi + '-' + g.di, retry = save.run, two = duo || g.duo; if (duo) { save.duo = null; duo.mine = null } choose(null); hold = null; aim = false; const c = el('div', 'card'), again = () => duo ? duo.lobby() : begin(g.mi, g.di, g.mode, null, x);
  if (win) {
    if (!two) save.run = null; const st = starsFor(g), before = starTotal(); save.xp += 400 * (1 + g.di); for (const h of g.heroes) if (heroOf(g, h)) save.n.heroes[h] = 1; if (perfect(g)) save.n.clean++; if (two) save.n.duo++; if (g.di === 2 && !x.gen && !x.own) save.n.hard[g.mi] = 1; let line = 'The Lamp is still lit.', of = 3, n = st; const next = x.camp != null && MISSIONS[x.camp + 1];
    if (x.camp != null) { if (x.camp <= nextMission()) save.camp[x.camp] = Math.max(st, save.camp[x.camp] || 0); delete save.fails[x.camp]; line = MISSIONS[x.camp].win } else if (x.own) line = `${g.map.name} held. Whoever drew it should be proud.`; else if (x.daily) { const d = save.daily; if (d.last !== x.daily) { d.streak = d.last === x.daily - 1 ? d.streak + 1 : 1; d.best = Math.max(d.best, d.streak); d.last = x.daily; d.wins++; save.xp += 500 } line = `Daily battle won. ${d.streak} ${d.streak === 1 ? 'day' : 'days'} in a row. There is a new one tomorrow.` } else if (x.gen) line = `${g.map.name} is ours. Somebody should draw a map.`; else if (g.mode === 'std') save.stars[id] = Math.max(st, save.stars[id] || 0); else { save.medals[id + '-' + g.mode] = 1; n = of = 1 }
    if (save.cats.gifts < 9) save.cats.gifts++; store(); medals(); const extra = starTotal() - before; c.append(el('h2', '', x.camp === PART1 - 1 ? 'The Foundry is quiet' : x.camp === MISSIONS.length - 1 ? 'Two lamps lit' : 'Victory!'), starRow(n, of), el('p', '', line)); if (extra > 0) c.append(el('p', '', `${extra} new ${extra > 1 ? 'stars' : 'star'} to spend at headquarters.`)); if (more.collected() < PRIZES.length) { const b = btn(save.cats.gifts > 1 ? `Open ${save.cats.gifts} presents for the cats` : 'Open a present for the cats', () => more.present(() => { b.remove(); screen(c, true) }), 'sun'); c.append(b) }
    if (x.camp != null && !two) c.append(btn(next ? `Next: ${next.name}` : 'Campaign', () => leave(next ? () => brief(x.camp + 1) : campaign), 'main')); else if (!two) c.append(btn('Fight on, endless', () => { g.over = null; g.endless = true; screen(null); autosave(); hud() }, 'main'));
    addReplay(c); if (duo) c.append(btn('Another battle', again, 'main')); else if (x.camp == null && !x.daily) c.append(btn('Pick another map', () => leave(maps))); c.append(btn('Home', () => leave(home)));
  } else {
    if (x.camp != null && !two) save.fails[x.camp] = (save.fails[x.camp] || 0) + 1; c.append(el('h2', '', 'The Lamp is out'), el('p', '', `They broke through on wave ${g.wave}${g.endless ? '' : ' of ' + g.total}. You broke ${num(g.pops)} shells.`)); if (!two && retry && g.mode !== 'one' && retry.wave >= 1) c.append(btn(`Try wave ${retry.wave + 1} again`, () => begin(0, 0, 0, retry), 'main')); else if (!two) save.run = null; store(); c.append(btn(duo ? 'Another battle' : 'Start again', again, !two && retry && retry.wave >= 1 ? '' : 'main'), btn(x.camp != null ? 'Campaign' : 'Home', () => leave(x.camp != null ? campaign : home))); if (x.camp != null && !two && save.fails[x.camp] > 1 && !x.help) c.insertBefore(btn('Start again with a third more tokens', () => begin(g.mi, g.di, g.mode, null, { ...x, help: 1, plan: { ...x.plan, cash: Math.round(x.plan.cash * 1.33) } }), 'sun'), c.querySelector('.btn')); addReplay(c)
  }
  screen(c, true);
}

const nextMission = () => { const i = MISSIONS.findIndex((_, i) => !save.camp[i]); return i < 0 ? MISSIONS.length : i };
const rec = new Recorder; let replay = null;
function addReplay(c) { if (!rec.best) return; const clip = rec.best; c.append(btn('Watch the best moment', () => { const s = $('screen'); s.style.display = 'none'; $('hud').hidden = $('side').hidden = $('boss').hidden = true; $('film').hidden = false; const f = view; f.fit(4, 4, W - 8, H - 8); replay = new Player(clip, G, view); replay.stop = () => { replay = null; view.clear(); view.G = G; $('film').hidden = true; s.style.display = ''; if (mode === 'play') { $('hud').hidden = $('side').hidden = false; layout() } } })) }
addEventListener('pointerdown', () => { if (replay) replay.stop() });

/* ---------- screens ---------- */
const btn = (t, fn, cls = '') => { const b = el('button', 'btn ' + cls, t); b.onclick = () => { Sound.start(); Sound.play('tap'); fn() }; return b }, starRow = (n, of = 3) => { const s = el('div', 'st'); for (let i = 0; i < of; i++) s.append(el('i', i < n ? 'f' : '')); s.setAttribute('aria-label', `${n} of ${of} stars`); return s };
let page = 0; function screen(node, dim) { page++; const s = $('screen'); s.textContent = ''; s.className = node ? 'on' + (dim ? ' dim' : '') : ''; if (node) s.append(node); s.scrollTop = 0 }
function head(t, back, extra) { const h = el('header'), b = el('button', 'ico'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 3 5 12l10 9z"/></svg>'; b.setAttribute('aria-label', 'Back'); b.onclick = () => { Sound.play('tap'); back() }; h.append(b, el('h2', '', t)); if (extra) h.append(el('span', '', extra)); return h }
function home() {
  const h = el('div', 'home'), m = el('div', 'menu'), r = save.run, big = (t, sub, fn, cls) => { const b = btn('', fn, cls); b.append(el('b', '', t), el('small', '', sub)); m.append(b) }, next = MISSIONS.findIndex((_, i) => !save.camp[i]), d = save.daily, today = dayNo(), done = d.last === today;
  h.append(el('h1', '', 'Tinderguard'), el('p', '', 'The Rust is coming for the Lamp. Tin soldiers, hold the line.'));
  if (r) big('Carry on', `${r.x && r.x.camp != null ? MISSIONS[r.x.camp].name : r.x && r.x.own && ownMap(r.x.own) ? ownMap(r.x.own).name : r.x && r.x.gen ? randomMap(r.x.gen).name : MAPS[r.mi].name}, wave ${r.wave + 1}`, () => begin(0, 0, 0, r), 'main wide');
  if (!count(save.school) && !starTotal() && !r) big('Learn to play', 'Five short lessons', more.school, 'main wide');
  big('Campaign', next < 0 ? 'Finished' : `Mission ${next + 1}: ${MISSIONS[next].name}`, campaign, r || !starTotal() && !count(save.school) ? '' : 'main'); big('Battle', `${MAPS.length} maps, or draw your own`, maps, ''); big('Daily battle', done ? `Won. ${d.streak} in a row` : d.last === today - 1 && d.streak ? `Keep your ${d.streak} in a row` : 'New today', daily, done ? '' : 'sun'); big('With a friend', 'Two phones, one battle', friend, '');
  const l = el('div', 'lites'); l.append(btn(save.cats.gifts > 0 && more.collected() < PRIZES.length ? `Cats (${save.cats.gifts})` : 'Cats', more.cats, 'lite'), btn('Lessons', more.school, 'lite'), btn('Headquarters', perks, 'lite'), btn('Medals', medalPage, 'lite'), btn('Field guide', book, 'lite'), btn('Settings', () => settings(home), 'lite')); if (window.tbInstall && window.tbInstall.ready()) l.append(btn('Install app', () => window.tbInstall.go(home), 'lite')); m.append(l); h.append(m); screen(h);
}
const thumbs = {};
function thumb(id, make) { // photograph a battlefield once, from the real 3D scene
  if (thumbs[id]) return thumbs[id]; const g = make(), [w, h, p] = [view.W, view.H, view.r.getPixelRatio()], keep = view.scale; view.scale = 1; view.size(504, 324, 1); view.setMap(g, false); view.fit(-6, -6, 516, 336); g.wave = 1; view.draw(g, 0, {}); const c = document.createElement('canvas'); c.width = 504; c.height = 324; c.getContext('2d').drawImage(view.r.domElement, 0, 0, 504, 324); view.scale = keep; view.size(w, h, p / keep); return thumbs[id] = c;
}
const copyOf = t => { const c = el('canvas'); c.width = 504; c.height = 324; c.getContext('2d').drawImage(t, 0, 0); return c };
function photos(list) { const me = page; let i = 0; const next = () => { if (page !== me) { if (mode === 'home') layout(); return } if (i < list.length) { const [slot, id, make] = list[i++]; slot.replaceChildren(copyOf(thumb(id, make))); setTimeout(next, 30) } else layout() }; setTimeout(next, 60) }
function heroRow(taken) { // who comes along
  const w = el('div', 'heroes'), t = el('p', 'hd'), draw = () => { const k = heroNow(); t.textContent = `${TOWERS[k].name}. ${TOWERS[k].does}`; [...w.children].forEach((b, i) => { b.className = HEROES[i] === k ? 'on' : unlocked(HEROES[i]) ? '' : 'lock' }) };
  for (const k of HEROES) { const b = el('button'); b.append(pic(k), el('span', '', unlocked(k) ? TOWERS[k].name.split(' ')[1] : 'Rank ' + TOWERS[k].rank)); b.setAttribute('aria-label', TOWERS[k].name); b.onclick = () => { if (!unlocked(k)) { Sound.play('no'); t.textContent = `${TOWERS[k].name}. ${TOWERS[k].does} Unlocks at rank ${TOWERS[k].rank}, ${RANKS[TOWERS[k].rank]}.`; return } save.opts.hero = k; store(); Sound.start(); Sound.play('tap'); draw(); taken && taken(k) }; w.append(b) } draw(); return [w, t];
}
const modText = l => (l || []).map(k => `${MODS[k].name}: ${MODS[k].does.toLowerCase()}`), overwrite = () => save.run ? `This replaces your saved battle on wave ${save.run.wave + 1}.` : '';
function campaign() {
  const p = el('div', 'pan'), next = MISSIONS.findIndex((_, i) => !save.camp[i]); p.append(head(duo ? 'Pick a mission' : 'Campaign', duo ? () => duo.lobby() : home, `${campStars()} of ${MISSIONS.length * 3} stars`)); CHAPTERS.forEach((ch, c) => { const l = el('div', 'list'), open = !c || save.camp[c * 3 - 1]; if (ch.part || !c) p.append(el('h2', 'part', ch.part ? 'Part two: The Green Below' : 'Part one: The Lamp')); p.append(el('h3', 'sec', `${c + 1}. ${ch.name}`), el('p', '', open ? ch.text : 'Beat the boss of the chapter before to find out.'), l);
    MISSIONS.forEach((m, i) => { if (m.c !== c) return; const ok = i <= next || next < 0, w = el('button', 'row mis' + (i === next ? ' now' : '') + (ok ? '' : ' lock')), d = el('div'); w.append(m.boss ? pic(m.boss, 1) : el('i', '', '' + (i + 1))); d.append(el('b', '', m.name), ok ? `${MAPS[m.map].name}, ${m.waves} waves${m.boss ? `. Boss: ${FOES[m.boss].name}` : ''}` : 'Locked'); w.append(d); if (ok) w.append(starRow(save.camp[i] || 0)); w.onclick = () => { Sound.start(); Sound.play(ok ? 'tap' : 'no'); if (!ok) return; if (duo) duo.choose({ mi: m.map, di: m.di, camp: i }); else brief(i) }; l.append(w) }) }); screen(p); const n = p.querySelector('.now'); if (n && next > 2) n.scrollIntoView({ block: 'center' });
}
function brief(i) {
  const m = MISSIONS[i], c = el('div', 'card'), ph = el('div', 'photo'), mods = modText(m.mods); c.append(el('h2', '', m.name), ph, el('p', '', m.say)); if (m.boss) mods.unshift(`Boss: ${FOES[m.boss].name}`); if (MAPS[m.map].note) mods.push(MAPS[m.map].note); if (mods.length) c.append(el('p', 'mods', mods.join('. ') + '.')); c.append(...heroRow(), el('p', 'small', overwrite()), btn('Begin', () => begin(m.map, m.di, 'std', null, missionX(i)), 'main'), btn('Go back', campaign)); screen(c, true); photos([[ph, 'm' + m.map, () => newGame(m.map, 0)]]);
}
function daily() {
  const t = dayNo(), x = dailyPlan(t), d = save.daily, done = d.last === t, map = randomMap(x.gen), c = el('div', 'card'), ph = el('div', 'photo'), left = 24 - new Date().getHours(); c.append(el('h2', '', `Daily battle: ${map.name}`), ph, el('p', '', done ? `Won today. ${d.streak} in a row, best ${d.best}. A new one in ${left} ${left === 1 ? 'hour' : 'hours'}.` : `A new map, two twists and a boss, the same for everybody. ${d.last === t - 1 && d.streak ? `You have won ${d.streak} in a row.` : 'Win one every day to build a streak.'}`), el('p', 'mods', [`Boss: ${FOES[x.plan.boss].name}`, ...modText(x.mods)].join('. ') + '.'), ...heroRow(), el('p', 'small', overwrite()), btn(done ? 'Play it again' : 'Begin', () => begin(0, 1, 'std', null, x), 'main'), btn('Go back', home)); screen(c, true); photos([[ph, 'g' + x.gen, () => newGame(0, 0, 'std', {}, Math.random, { gen: x.gen })]]);
}
let seedNow = 0;
function maps() {
  const p = el('div', 'pan'), g = el('div', 'maps'), list = [], pickIt = duo ? (i, j, gen) => duo.choose({ mi: i, di: j, gen: gen || 0 }) : (i, j, gen) => modes(i, j, gen); seedNow = seedNow || 1 + (Math.random() * 1e6 | 0); p.append(head('Pick a battlefield', duo ? () => duo.lobby() : home, `${starTotal()} stars`));
  const card = (name, level, stars, tap) => { const c = el('div', 'map'), a = el('div'), d = el('div'), h = el('h3', '', name); h.append(el('span', '', level)); const ds = el('div', 'ds'); DIFFS.forEach((f, j) => { const b = el('button', '', f.name); if (stars) b.append(starRow(stars(j))); b.onclick = () => { Sound.start(); Sound.play('tap'); tap(j) }; ds.append(b) }); d.append(h, ds); c.append(a, d); g.append(c); return [a, d, h] };
  if (duo) { const w = el('div', 'two'); w.append(btn('A campaign mission', campaign), btn('Today\'s battle', () => duo.choose({ mi: 0, di: 1, day: dayNo() }))); p.append(w) }
  else { const w = el('div', 'own'), i = el('input'), b = btn('Open', () => { if (!more.takeMap(i.value, maps)) { Sound.play('no'); toast('That map code is not right') } }); i.type = 'text'; i.id = 'map-code'; i.placeholder = 'A friend\'s map code'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Map code from a friend'); w.append(btn('Draw your own map', more.newMap, 'main'), i, b); p.append(w) }
  save.maps.forEach((code, n) => { const m = ownMap(code); if (!m) return; const [a, d] = card(m.name, 'Home made', null, j => duo ? duo.choose({ mi: 0, di: j, own: code }) : modesOwn(code, maps, j)); if (!duo) { const w = el('div', 'two'); w.append(btn('Change', () => more.maker(code, n), 'another'), btn('Send', () => more.sendMap(code), 'another'), btn('Delete', () => ask('Delete this map?', `${m.name} will be gone.`, 'Delete', () => { save.maps.splice(n, 1); store(); maps() }, maps), 'another')); d.append(w) } list.push([a, 'o' + code, () => newGame(0, 0, 'std', {}, Math.random, { own: code })]) });
  [0, 1, 2, 3, 8, 12, 4, 9, 13, 5, 10, 14, 6, 11, 15, 7, 16].forEach(i => { const m = MAPS[i], [a] = card(m.name, m.level, j => save.stars[i + '-' + j] || 0, j => pickIt(i, j)); list.push([a, 'm' + i, () => newGame(i, 0)]) });
  const rm = randomMap(seedNow), [a, d] = card(rm.name, 'Made up just now', null, j => pickIt(0, j, seedNow)); d.append(btn('Make another', () => { seedNow = 1 + (Math.random() * 1e6 | 0); maps(); const s = $('screen'); s.scrollTop = s.scrollHeight }, 'another')); list.push([a, 'g' + seedNow, () => newGame(0, 0, 'std', {}, Math.random, { gen: seedNow })]);
  p.append(g, el('p', '', DIFFS.map(d => `${d.name}: ${d.note}.`).join(' '))); screen(p); photos(list);
}
function modesOwn(code, back, at) { // a battle on a map somebody drew
  const m = ownMap(code), c = el('div', 'card'), ph = el('div', 'photo'); c.append(el('h2', '', m.name), ph, el('p', '', `Boss: ${FOES[m.boss].name}.`), ...heroRow(), el('p', 'small', overwrite())); DIFFS.forEach((f, j) => { if (at == null || at === j) c.append(btn(at == null ? `${f.name}: ${f.waves} waves` : `Begin, ${f.name.toLowerCase()}`, () => begin(0, j, 'std', null, { own: code }), j === (at ?? 0) ? 'main' : '')) }); c.append(btn('Go back', back)); screen(c, true); photos([[ph, 'o' + code, () => newGame(0, 0, 'std', {}, Math.random, { own: code })]]);
}
function modes(i, j, gen) {
  const c = el('div', 'card'), id = i + '-' + j, m = gen ? randomMap(gen) : MAPS[i]; c.append(el('h2', '', `${m.name}, ${DIFFS[j].name.toLowerCase()}`), el('p', '', `${DIFFS[j].note}. Boss: ${FOES[m.boss].name}.${m.note ? ' ' + m.note + '.' : ''}` + (!gen && save.best[id] ? ` Best endless wave: ${save.best[id]}.` : '')), ...heroRow(), el('p', 'small', overwrite()));
  for (const k in MODES) { if (gen && k !== 'std') continue; const b = el('button', 'md'), d = el('div'); d.append(el('b', '', MODES[k].name), MODES[k].does); b.append(d); if (!gen) b.append(k === 'std' ? starRow(save.stars[id] || 0) : starRow(save.medals[id + '-' + k] ? 1 : 0, 1)); b.onclick = () => { Sound.start(); Sound.play('tap'); begin(i, j, k, null, gen ? { gen } : {}) }; c.append(b) } c.append(btn('Go back', maps)); screen(c, true);
}
function medalPage() { const p = el('div', 'pan'), l = el('div', 'list'); p.append(head('Medals', home, `${count(save.got)} of ${MEDALS.length}`), el('p', '', 'Each medal is worth 2 stars at headquarters.'), l); for (const m of MEDALS) { const n = Math.min(m.n, medalNow[m.id]()), w = el('div', 'row med' + (save.got[m.id] ? ' got' : '')), d = el('div'), b = el('div', 'pbar'), f = el('i'); f.style.width = n / m.n * 100 + '%'; b.append(f); d.append(el('b', '', m.name), `${m.does}. ${num(n)} of ${num(m.n)}`, b); const i = el('i', 'medal'); w.append(i, d); l.append(w) } screen(p) }
function ask(t, body, yes, fn, no) { const c = el('div', 'card'); c.append(el('h2', '', t), el('p', '', body), btn(yes, fn, 'main'), btn('Go back', no)); screen(c, true) }
function perks() {
  const free = starTotal() - starSpent(), p = el('div', 'pan'), xp = save.xp, r = rankOf(xp); p.append(head('Headquarters', home, `${free} ${free === 1 ? 'star' : 'stars'}`), el('p', '', `You are a ${RANKS[r]}, rank ${r}. ${r + 1 < RANK_XP.length ? `${num(RANK_XP[r + 1] - xp)} more experience makes you a ${RANKS[r + 1]}.` : 'There is no higher rank.'} You have ${free} ${free === 1 ? 'star' : 'stars'} to spend on things that last. Win battles and medals for more.`)); const l = el('div', 'list');
  for (const k of PERKS) { const n = save.perks[k.id] || 0, w = el('div', 'row'), d = el('div'); d.append(el('b', '', k.name), k.does, el('br'), `Have ${n} of ${k.max}`); const b = el('button', '', n >= k.max ? 'Done' : k.cost + ' stars'); b.disabled = n >= k.max || free < k.cost; b.onclick = () => { save.perks[k.id] = n + 1; store(); Sound.start(); Sound.play('up'); perks() }; w.append(d, b); l.append(w) }
  p.append(l); if (starSpent()) p.append(el('br'), btn('Take all stars back', () => { save.perks = {}; store(); perks() })); screen(p);
}
function book() {
  const p = el('div', 'pan'); p.append(head('Field guide', home)); const sec = (t, items) => { p.append(el('h3', 'sec', t)); const l = el('div', 'list'); for (const [n, d, c] of items) { const w = el('div', 'row'), q = el('div'); q.append(el('b', '', n), d); if (c) w.append(c); w.append(q); l.append(w) } p.append(l) };
  sec('How it works', [['Three paths', 'Each unit has three upgrade paths. One can go to step 5, a second to step 2, and the third stays shut. Heroes go up by themselves.'], ['Shells', 'Break a shell and what was underneath runs on. If one gets through, you lose a life for every shell it still had.'], ['Surprises', 'Red powder barrels blow up when you tap them, and come back three waves later. Tap a bridge to open it and make them wait. Trains look after themselves.'], ['Sneaks and Moulters', 'Sneaks are camouflaged and need a unit that can spot them. Moulters grow their shells back.'], ['Keys', 'Letters pick a unit, Space starts a wave or changes speed, 1 to 3 upgrade, Delete sells, P pauses, Esc puts things down.']]);
  sec('Heroes', HEROES.map(k => [TOWERS[k].name, TOWERS[k].does + ` Learns ${ABILS[/abil=(\w+)/.exec(HERO_LEVELS[k][4][1])[1]].name} at level 4 and ${ABILS[/abil2=(\w+)/.exec(HERO_LEVELS[k][12][1])[1]].name} at level 12.` + (unlocked(k) ? '' : ` Unlocks at rank ${TOWERS[k].rank}.`), pic(k)])); sec('Your army', UNITS.map(k => [TOWERS[k].name, TOWERS[k].does + (unlocked(k) ? '' : ` Unlocks at rank ${TOWERS[k].rank}.`), pic(k)])); sec('The Rust', Object.keys(FOES).map(k => [FOES[k].name, FOES[k].note, pic(k, 1)])); screen(p);
}
function settings(back) {
  const c = el('div', 'card'), o = save.opts; c.append(el('h2', '', 'Settings')); const range = (id, t, k) => { const l = el('label', 'set'), i = el('input'); i.type = 'range'; i.id = id; i.min = 0; i.max = 1; i.step = .05; i.value = o[k]; i.oninput = () => { o[k] = +i.value; Sound.start(); Sound.set({ [k]: o[k] }); store() }; l.append(el('span', '', t), i); return l }, check = (id, t, k, fn) => { const l = el('label', 'set'), i = el('input'); i.type = 'checkbox'; i.id = id; i.checked = o[k]; i.onchange = () => { o[k] = i.checked; store(); fn && fn() }; l.append(el('span', '', t), i); return l };
  const g = el('label', 'set'), q = el('select'); q.id = 's-gfx'; for (const [v, t] of [['auto', 'Automatic'], ...TIERS.map((t, i) => ['' + i, t])]) { const e = el('option', '', t); e.value = v; q.append(e) } q.value = o.gfx; q.onchange = () => { o.gfx = q.value; store(); gov.start(); view.mapId = null; layout() }; g.append(el('span', '', 'Graphics'), q);
  c.append(range('s-fx', 'Sound effects', 'fx'), range('s-mus', 'Music', 'mus'), g, el('p', 'small', 'Automatic picks the best your device can keep smooth.'), check('s-sharp', 'Always the sharpest picture', 'sharp', () => { gov.start(); layout() }), check('s-fps', 'Show speed and sharpness', 'fps', () => { $('fps').hidden = !o.fps }), check('s-shake', 'Shake the picture on big blasts', 'shake'), check('s-voice', 'Voices', 'voice'), ...(navigator.vibrate ? [check('s-buzz', 'Buzz on big blasts', 'buzz', () => buzz(40))] : []), check('s-auto', 'Start the next wave by itself', 'auto'), btn('Done', back, 'main'), ...(G ? [] : [btn('Move progress to another phone', () => more.backup(() => settings(back)))]), el('p', 'small', 'Made with three.js, postprocessing, N8AO, cannon-es, FastNoiseLite and webgl-noise.' + (window.TB_SITE ? ' Friend battles use PeerJS.' : ''))); screen(c, true);
}
/* ---------- with a friend ---------- */
const duoHooks = { name: () => save.name, setName: v => { save.name = cleanName(v); store(); return save.name }, hero: heroNow, heroRow, el, btn, head, screen, home: () => { duo = null; if (G) leave(home); else home() }, maps, apply, G: () => G, busy: () => G && G.active, toast, tip,
  begin: (o, run) => { const x = { ...xOf(o), seed: o.seed, heroes: o.heroes }; begin(o.mi, o.di, 'std', run, x); if (run) G.x = x }, label: o => o.camp != null ? `Mission ${o.camp + 1}: ${MISSIONS[o.camp].name}` : o.day ? `Today's battle: ${randomMap(dailyPlan(o.day).gen).name}` : `${(o.own ? ownMap(o.own) : o.gen ? randomMap(o.gen) : MAPS[o.mi]).name}, ${DIFFS[o.di].name.toLowerCase()}`, remember: c => { save.duo = c ? { code: c, t: Date.now() } : null; store() }, last: () => save.duo && Date.now() - save.duo.t < 108e5 ? save.duo.code : null, solo: run => { duo = null; begin(0, 0, 0, run) }, okRun, setPaused: b => { if (!G || G.over) return; if (b && !paused) { paused = true; pauseCard() } else if (!b && paused) { paused = false; screen(null) } }, isPaused: () => paused, speed: () => speed, setSpeed: v => speed = v, hud: () => { inspect(); hud() }, quit: () => { $('hud').hidden = $('side').hidden = $('tip').hidden = $('say').hidden = $('insp').hidden = $('boss').hidden = true; G = null; mode = 'home'; sel = hold = null; paused = false; Sound.busy(false); layout() }, end: () => { duo = null; $('b-ping').hidden = true; hud() } };
// what a chosen battle needs, on both phones
const xOf = o => o.camp != null ? missionX(o.camp) : o.day ? dailyPlan(o.day) : o.own ? { own: o.own } : o.gen ? { gen: o.gen } : {};
function okRun(s) { // a saved battle that came from outside
  const n = Number.isFinite; return !!s && s.v === 3 && !!MAPS[s.mi] && !!DIFFS[s.di] && !!MODES[s.mode] && [s.tokens, s.lives, s.wave, s.pops].every(n) && s.lives > 0 && s.wave >= 0 && Array.isArray(s.tw) && s.tw.length < 200 && !!s.cool && n(s.cool.wash) && n(s.cool.spin) && s.x && typeof s.x === 'object' && (s.x.camp == null || !!MISSIONS[s.x.camp]) && (!s.x.own || !!ownMap(s.x.own)) && (s.x.gen == null || n(s.x.gen)) && (!s.x.mods || s.x.mods.every(k => Object.hasOwn(MODS, k))) && (!s.x.heroes || s.x.heroes.every(k => HEROES.includes(k)))
    && s.tw.every(r => Array.isArray(r) && Object.hasOwn(TOWERS, r[0]) && n(r[1]) && n(r[2]) && Array.isArray(r[3]) && r[3].length === 3 && r[3].every(v => [0, 1, 2, 3, 4, 5].includes(v)) && [r[4], r[5], r[7]].every(n) && ['first', 'last', 'strong', 'near'].includes(r[6]) && !!r[8]);
}
function friend() { duo = duo || new Duo(duoHooks); duo.open() }
const more = extras({ save, store, view, el, btn, screen, head, Sound, toast, num, medals, starRow, dot, ask, begin, leave, okRun, home: () => home(), campaign, maps, modesOwn, G: () => G, open: () => ({ hold, sel, aim }), refresh: () => { inspect(); hud() }, adopt: o => { Object.assign(save, more.deep(o)); save.cats = Object.assign({ own: {}, wear: {}, out: {}, gifts: 0 }, save.cats); store() } });
function pause() { if (!G || G.over || mode !== 'play') return; paused = true; if (duo) duo.pause(true); pauseCard() }
function pauseCard() {
  const c = el('div', 'card'), x = G.x, on = () => { paused = false; screen(null); if (duo) duo.pause(false) }; c.append(el('h2', '', 'Paused'), el('p', '', `${x.camp != null ? MISSIONS[x.camp].name + ', ' : ''}${G.map.name}, ${G.diff.name.toLowerCase()}${G.mode === 'std' ? '' : ', ' + MODES[G.mode].name.toLowerCase()}. ${duo ? 'It is paused for both of you.' : x.lesson != null ? 'This is only a lesson.' : G.active ? 'If you leave now, you come back at the start of this wave.' : 'Your battle is saved.'}`)); if (x.mods && x.mods.length) c.append(el('p', 'mods', modText(x.mods).join('. ') + '.'));
  c.append(btn('Carry on', on, 'main'), btn('Settings', () => settings(pauseCard))); if (!duo && x.lesson == null) c.append(btn('Start this map again', () => ask('Start again?', 'You will lose this battle.', 'Start again', () => begin(G.mi, G.di, G.mode, null, x), pauseCard))); c.append(btn(duo ? 'Leave the battle' : x.lesson != null ? 'Leave the lesson' : 'Home', () => { if (duo) save.duo = null; autosave(); leave(x.lesson != null ? more.school : home) })); screen(c, true);
}
$('b-ping').onclick = () => { holdPing = !holdPing; $('b-ping').classList.toggle('on', holdPing); if (holdPing) tip('Tap the spot you want your friend to look at') };
$('b-pause').onclick = () => { Sound.play('tap'); pause() };

/* ---------- fingers, mouse and keys ---------- */
let down = null, shift = false; const lift = e => e.pointerType === 'touch' && hold ? 26 : 0, at = e => view.pick(e.clientX, e.clientY - lift(e)), over = e => P ? e.clientY < field[1] + field[3] : e.clientX < field[2];
function place() {
  if (!hold || !ghost) return; const k = hold, s = nearSpot(G, ...ghost, k); if (s) { const t = act(['b', k, +s[0].toFixed(3), +s[1].toFixed(3), ...(k === 'sniper' ? [more.nextLook(G, duo ? duo.me : null)] : [])]); if (t) { if (!(shift && G.tokens >= priceOf(G, k))) hold = null; $('tip').hidden = true; if (tut === 1) { tut = 2; dot('Good. Tap him to see his upgrades. Then press Start wave.', 8) } autosave() } } else { Sound.play('no'); tip('It does not fit there. Keep clear of the road and other things.') } ghost = null; hud();
}
const cv = $('gl'); cv.addEventListener('pointerdown', e => {
  Sound.start(); if (mode !== 'play' || paused || !G || G.over || e.button) return; shift = e.shiftKey; if (holdPing) { holdPing = false; $('b-ping').classList.remove('on'); const q = at(e); act(['g', +q[0].toFixed(2), +q[1].toFixed(2)]); return } if (hold || aim) { ghost = at(e); drag = 'field'; return }
  const [x, y] = view.pick(e.clientX, e.clientY + view.unit * .22); let b = null, bd = .7; for (const t of G.tw) { const d = dist(t.x, t.y, x, y); if (d < bd) { bd = d; b = t } } if (b && b.tangle > 0) { act(['f', b.n]); return } if (!b) { const [u, v] = view.pick(e.clientX, e.clientY + view.unit * .12), i = G.tricks.findIndex(q => dist(q.x, q.y, u, v) < (q.kind === 'keg' ? .55 : .75)); if (i >= 0) { const q = G.tricks[i]; if (!act(['x', i])) { Sound.play('no'); tip(!G.active ? (q.kind === 'keg' ? 'A powder barrel. Tap it during a wave to blow it up' : 'A bridge. Tap it during a wave to open it') : q.kind === 'keg' ? 'That barrel is gone. There will be a new one in a few waves' : `The bridge needs ${Math.ceil(q.cool)} more seconds`) } return } } if (b) { Sound.play('tap'); if (b.cat && b !== sel && save.opts.voice) Sound.meow(b.cat[0], 1) } choose(b === sel ? null : b);
});
addEventListener('pointermove', e => {
  if (mode !== 'play' || !G) return; if (down && !drag && over(e)) { const k = down.k; down = null; pick(k, true); if (hold === k) drag = 'tray' } if (!(hold || aim)) return; if (drag || (e.pointerType === 'mouse' && e.target === cv)) ghost = over(e) ? at(e) : null; else if (e.pointerType === 'mouse') ghost = null;
});
addEventListener('pointerup', e => { down = null; if (!drag || !G) { drag = false; return } const d = drag; setTimeout(() => drag = false); if (aim && d === 'field') { ghost = at(e); if (act(['p', 'wash', ...ghost.map(v => +v.toFixed(2))])) aim = false; ghost = null; hud(); return } shift = e.shiftKey; if (over(e)) { ghost = at(e); place() } else { ghost = null; if (d === 'tray') hold = null; hud() } });
addEventListener('pointercancel', () => { down = null; drag = false; ghost = null }); addEventListener('contextmenu', e => { e.preventDefault(); if (G) { hold = ghost = null; aim = false; choose(null) } });
{ // some phones drop the click that follows a drag, so taps on the panels are read straight from the finger
  let b0 = null, x0 = 0, y0 = 0, s0 = 0; const near = e => e.target.closest && e.target.closest('#bar button, #insp button, .maker button'); for (const id of ['side', 'insp', 'screen']) { $(id).addEventListener('touchstart', e => { b0 = e.touches.length === 1 ? near(e) : null; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true }); $(id).addEventListener('touchend', e => { const t = e.changedTouches[0]; if (b0 && Math.hypot(t.clientX - x0, t.clientY - y0) < 14 && e.cancelable) { e.preventDefault(); if (!b0.disabled) b0.click() } b0 = null }) }
}
addEventListener('keydown', e => {
  if (mode !== 'play' || !G || e.ctrlKey || e.metaKey || e.repeat) return; const k = e.key.toUpperCase(); if (k === 'P' || k === 'ESCAPE') { if (k === 'ESCAPE' && (hold || aim || sel)) { hold = ghost = null; aim = false; choose(null); return } if (paused) { paused = false; screen(null); if (duo) duo.pause(false) } else pause(); return }
  if (paused || G.over) return; if (k === ' ') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); go(); return } if (sel && '123'.includes(k)) { act(['u', sel.n, +k - 1]) || Sound.play('no') } if (sel && (k === 'DELETE' || k === 'BACKSPACE')) { if (act(['s', sel.n])) choose(null) } const t = Object.keys(trayB).find(t => TOWERS[t].key === k); if (t && allowed(G, t)) pick(t);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { Sound.pause(); if (G && G.active && !paused && !G.over) pause() } else Sound.resume() });

/* ---------- the clock ---------- */
let lastT = 0, acc = 0, hudT = 0; const ghostLook = () => more.nextLook(G, duo ? duo.me : null);
function tick(dt) {
  const real = dt; if (slowT > 0) { slowT -= dt; if (mode === 'play' && !paused) dt *= slowK() }
  if (more.inLesson() && !paused) more.lessonTick(real);
  if (tipT > 0 && (tipT -= dt) <= 0) $('tip').hidden = true;
  if (mode === 'play' && G && !paused) {
    if (duo) duo.run(dt, speed); else if (!G.over) { acc = Math.min(acc + dt * speed, .2); const h = slowT > 0 ? 1 / 240 : 1 / 60; /* finer steps, or slow motion stutters */ while (acc >= h) { acc -= h; step(G, h); if (G.over) break } } const ev = G.ev; G.ev = []; if (G.active || ev.length) rec.tick(G, dt * speed, ev); for (const v of ev) onEvent(v); if (save.opts.auto && G.x.lesson == null && (!duo || duo.host && !duo.back) && !G.active && !G.over && G.wave && autoT > 0 && (autoT -= dt) <= 0 && !hold) go(); if (sel && !G.tw.includes(sel)) choose(null); if ((hudT += dt) > .12) { hudT = 0; hud() }
  } else if (mode === 'home' && demo) { if (!demo.active) { demo.wave = 11 + (demo.wave - 10) % 8; startWave(demo) } step(demo, Math.min(dt, .04)); const ev = demo.ev; demo.ev = []; for (const v of ev) view.event(v) }
}
function draw(dt) {
  if (replay) { const h = replay.draw(dt, { calm: calm || !save.opts.shake }); if (!h) replay.stop(); else for (const v of h) Sound.play(v.e); ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, ov.width, ov.height); return }
  if (mode === 'play' && G) { const f = hold && ghost ? nearSpot(G, ...ghost, hold) : null, r = hold && TOWERS[hold].base.r * (1 + .04 * (save.perks.far || 0)); view.draw(G, paused ? 0 : dt * slowK() * (G.active ? 1 + (speed - 1) * .5 : 1), { sel, focus: slowT > 0 && slowAt && !calm ? { ...slowAt, k: Math.min(1, slowT / .7, (2.2 - slowT) / .35) * .75 } : null, look: hold === 'sniper' ? ghostLook() : null, calm: calm || !save.opts.shake, aim: aim && ghost, hold: hold && ghost && [hold, ...(f || ghost), !!f, r] }) } else if (demo && !document.querySelector('.pan')) { if (view.G !== demo) return; view.draw(demo, dt, { demo: 1, calm: 1, lift: P ? -.6 : 0 }) } overlay(dt);
}
function frame(now) {
  requestAnimationFrame(frame); const raw = now - lastT, dt = Math.min(.05, raw / 1000 || 0); lastT = now; tick(dt); if (gov.probe) gov.check(raw); else { draw(dt); gov.frame(raw) }
}
gov.start(); $('fps').hidden = !save.opts.fps;
makeDemo(); layout(); home(); const manual = /#manual/.test(location.hash); if (!manual) requestAnimationFrame(frame); document.fonts && document.fonts.load('20px "Black Ops One"');
{ const j = /#join-([a-z]{4})/i.exec(location.hash); if (j) { try { history.replaceState(null, '', location.pathname) } catch (e) { /* the page may not change its address */ } friend(); duo.act('join', j[1]) } const m = /#map-(.+)/.exec(location.hash); if (m) { try { history.replaceState(null, '', location.pathname) } catch (e) { /* the page may not change its address */ } if (!more.takeMap(m[1], home)) toast('That map link is not whole') } }
window.__game = { homeIfIdle: () => { if (mode === 'home' && $('screen').querySelector('.menu')) home() }, save, view, gov, act, campaign, brief, daily, friend, medalPage, more, rec, get replay() { return replay }, brief, get duo() { return duo }, get speed() { return speed }, get paused() { return paused }, get G() { return G }, get demo() { return demo }, begin, home, maps, modes, perks, book, settings, pause, go, choose, tick, draw, layout, hud, thumb };
