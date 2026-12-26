// A battle for two, on two phones or computers. Both run the same battle; the one who made it keeps the clock.
// Every order (build, upgrade, start) goes to the maker's game first and comes back stamped with the moment it happened,
// so both armies stay the same. Only small notes travel, each repeated until the other side says it has it.
// If one phone drops out, the other keeps the battle (and the clock). When the first comes back with the same code, the battle
// as it stands at the end of the wave is sent over in pieces, and both start again from exactly that.
const CODE = 'BCDFGHJKLMNPQRSTVWXZ', newCode = () => Array.from({ length: 4 }, () => CODE[Math.random() * CODE.length | 0]).join(''), now = () => performance.now() / 1000, ok = v => Number.isFinite(v);
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 12);
const BATCH = 20, PIECE = 1500;
function sane(c, hero) { // what arrives from outside is checked before it touches the battle
  if (!Array.isArray(c)) return false; const [k, a, b, d] = c;
  if (k === 'b') return typeof a === 'string' && Object.hasOwn(TOWERS, a) && (!TOWERS[a].hero || a === hero) && ok(b) && ok(d) && (c[4] == null || Array.isArray(c[4]) && c[4].length === 3 && !!CATS[c[4][0]] && !!HATS[c[4][1]] && !!FITS[c[4][2]]); if (k === 'x') return ok(a) && a >= 0 && a < 30; if (k === 'u') return ok(a) && [0, 1, 2].includes(b); if (k === 's' || k === 'f') return ok(a); if (k === 't') return ok(a) && ['first', 'last', 'strong', 'near'].includes(b); if (k === 'w') return true;
  if (k === 'p') return Object.hasOwn(POWERS, a) && (a !== 'wash' || (ok(b) && ok(d))); if (k === 'a') return Object.hasOwn(ABILS, a); if (k === 'g') return ok(a) && ok(b); if (k === 'v') return [1, 2, 3].includes(a); return false;
}
// the chosen battle, checked: { mi, di } and one of gen (a made-up map), own (a map somebody drew), camp (a mission), day (a daily battle)
const chosen = m => { if (!m || !MAPS[m.mi] || !DIFFS[m.di]) return null; const o = { mi: m.mi, di: m.di, gen: ok(m.gen) ? m.gen : 0 }; if (m.camp != null) { if (!MISSIONS[m.camp]) return null; o.camp = m.camp } else if (m.day) { if (!ok(m.day) || m.day < 1 || m.day > 1e6) return null; o.day = m.day | 0 } else if (m.own) { if (typeof m.own !== 'string' || m.own.length > 140 || !ownMap(m.own)) return null; o.own = m.own } return o };
export class Duo {
  constructor(h) { this.h = h; this.st = 'off'; this.me = 0; this.err = ''; this.map = { mi: 0, di: 0 }; this.lobbies = [] }
  async open() {
    this.st = 'pick'; this.draw(); if (this.hall) return;
    try {
      if (window.TB_SITE) this.hall = await (await import('./direct.js')).hall();
      else { const use = window.claude && window.claude.use; if (!use) throw 0; this.hall = await Promise.race([use('room'), new Promise(q => setTimeout(q, 40000, null))]); if (!this.hall) throw 0; this.hall.onPeers(c => { const L = c.peers.filter(p => !p.sameTab && p.presence && /^[A-Z]{4}$/.test(p.presence.open)).map(p => ({ code: p.presence.open, by: cleanName(p.presence.by) || 'Someone' })); if (JSON.stringify(L) !== JSON.stringify(this.lobbies)) { this.lobbies = L; if (this.st === 'pick') this.draw() } }) }
    } catch (e) { this.err = window.TB_SITE ? 'Could not connect. Check your internet and try again.' : 'Friend battles do not work in this window. Open the game from its claude.ai page while signed in.' }
    if (this.wait) { const c = this.wait; this.wait = null; if (this.hall) return this.enter(c, false) } if (this.st === 'pick') this.draw();
  }
  act(a, v) { if (a === 'join') { const c = String(v || '').toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { this.err = 'A code has four letters.'; return this.draw() } if (!this.hall) { this.wait = c; return } this.enter(c, false) } if (a === 'make') this.enter(newCode(), true) }
  // back: this phone was in that battle before, so keep knocking for a while
  async enter(code, host, back) {
    if (!this.hall || this.st === 'joining') return; this.err = ''; this.st = 'joining'; this.back = !!back; this.draw(); try { this.r = await this.knock(code, host, back ? 6 : 2) } catch (e) { this.r = null; this.st = 'pick'; this.err = e && e.why || 'Could not connect. Try again in a moment.'; return this.draw() }
    if (this.st === 'off') { this.r.leave && this.r.leave(); this.r = null; return } Object.assign(this, { code, host, me: host ? 0 : 1, pal: null, rid: 0, rdy: 0, seen: '', last: now(), t0: now(), full: false, pz: { n: 0, on: false }, away: false, parcel: null, want: 0, box2: [] }); this.fresh(); this.un = this.r.onPeers(c => this.peers(c.peers), () => this.drop('The connection closed.')); this.st = 'lobby'; if (host && this.hall.presence) Promise.resolve(this.hall.presence({ open: code, by: this.h.name() || 'Someone' })).catch(() => {}); this.tell(); clearInterval(this.iv); this.iv = setInterval(() => this.beat(), 80); this.draw();
  }
  async knock(code, host, tries) { for (let i = 1; ; i++) try { return await this.hall.join('battle-' + code.toLowerCase(), host) } catch (e) { if (i >= tries || this.st === 'off') throw e; await new Promise(q => setTimeout(q, i > 1 || tries > 2 ? 4000 : 300)) } }
  fresh() { this.log = []; this.seq = 0; this.got = 0; this.ack = 0; this.box = []; this.sync = null; this.acc = 0 }
  // everything the other side needs to know, sent several times a second
  tell() {
    const G = this.h.G(), on = this.st === 'play' && G; if (!this.r) return;
    Promise.resolve(this.r.presence({ v: 1, n: this.nn = (this.nn || 0) + 1, host: this.host ? 1 : 0, name: this.h.name() || (this.host ? 'Player 1' : 'Player 2'), hero: this.h.hero(), g: this.host && this.pal ? this.pal.peer : null, map: this.host ? this.map : null, go: this.host && !this.away ? this.go || null : null, rid: this.rid, rdy: this.rdy, pz: this.pz, ack: this.got, f: this.parcel && this.pal ? [this.rid, this.pal.fa, this.parcel.length, this.parcel[Math.min(this.pal.fa, this.parcel.length - 1)]] : null, fa: [this.next ? this.next.rid : 0, this.box2.length], q: this.log.filter(l => l[0] > this.ack).slice(0, BATCH), T: on && this.host ? G.k : null, s: on && this.host ? [Math.floor(G.tokens), G.lives, G.over || 0] : null })).catch(() => {});
  }
  peers(L) {
    const all = L.filter(p => !p.sameTab && p.kind !== 'agent' && p.presence && p.presence.v === 1), self = (L.find(p => p.sameTab) || {}).peer; let p = this.pal && all.find(x => x.peer === this.pal.peer);
    if (this.host && this.st === 'play' && this.h.G() && !this.h.G().over && all.some(x => x.presence.host)) { if (this.slept || this.me === 1) return this.comeBack(); if (p && p.presence.host) p = null, this.pal = null, this.away = true; } // both kept the battle: one gives way
    if (!p) { p = this.pal ? null : all.find(x => this.host ? !x.presence.host : x.presence.host && (!x.presence.g || x.presence.g === self)); if (!p) { this.full = !this.host && all.some(x => x.presence.host && x.presence.g && x.presence.g !== self); return } }
    const q = p.presence, h = this.h; if (q.n !== this.pn) { this.pn = q.n; this.last = now() } const fresh = !this.pal; this.pal = { peer: p.peer, fa: this.host && Array.isArray(q.fa) && q.fa[0] === this.rid && ok(q.fa[1]) ? q.fa[1] : 0, name: cleanName(q.name) || 'Friend', hero: HEROES.includes(q.hero) ? q.hero : 'dot', rdy: q.rdy }; const m = !this.host && chosen(q.map); if (m) this.map = m;
    if (this.host && fresh && this.st === 'play') { this.away = true; h.toast(`${this.pal.name} is back, and joins when this wave is over`) }
    const k = JSON.stringify([this.pal.name, this.pal.hero, this.map]); if (this.st === 'lobby' && k !== this.seen) { this.seen = k; if (this.host && this.hall.presence) Promise.resolve(this.hall.presence({ open: null })).catch(() => {}); this.draw() }
    const o = q.go, pick = o && chosen(o); if (!this.host && o && o.run && this.next && this.next.rid === o.rid && Array.isArray(q.f) && q.f[0] === o.rid && q.f[1] === this.box2.length && typeof q.f[3] === 'string' && q.f[2] < 60) { this.box2.push(q.f[3]); this.tell(); if (this.box2.length >= q.f[2]) { let run = null; try { run = JSON.parse(this.box2.join('')) } catch (e) { /* a broken parcel is asked for again */ } this.box2 = []; const n = this.next; this.next = null; if (run && h.okRun(run)) this.start(n, run) } return }
    if (!this.host && pick && ok(o.rid) && o.rid !== this.rid && !(this.next && this.next.rid === o.rid) && Array.isArray(o.heroes) && o.heroes.length === 2 && o.heroes.every(x => HEROES.includes(x)) && ok(o.seed)) { const n = { rid: o.rid, ...pick, seed: o.seed, heroes: o.heroes, by: o.by ? 1 : 0 }; if (o.run) { this.next = n; this.box2 = []; this.tell(); this.draw() } else this.start(n) }
    if (q.rid !== this.rid || this.st !== 'play') return; if (ok(q.ack)) { this.ack = Math.max(this.ack, q.ack); if (this.log.length > 200) this.log = this.log.filter(l => l[0] > this.ack) }
    if (Array.isArray(q.q)) for (const l of q.q) { if (!Array.isArray(l) || l[0] !== this.got + 1) continue; this.got = l[0]; if (this.host) { if (sane(l[1], this.heroes[1 - this.me])) this.order(l[1], 1 - this.me) } else if (sane(l[2], this.heroes[l[3] ? 1 : 0])) this.box.push(l) }
    if (!this.host && ok(q.T) && Array.isArray(q.s)) this.sync = { T: q.T, tok: q.s[0], lives: q.s[1], over: q.s[2] };
    if (q.pz && ok(q.pz.n) && q.pz.n > this.pz.n) { this.pz = { n: q.pz.n, on: !!q.pz.on }; h.setPaused(this.pz.on) }
  }
  beat() {
    if (!this.r) return; const t = now(); if (t - (this.beatT || t) > 9) this.slept = t; else if (this.slept && t - this.slept > 25) this.slept = 0; this.beatT = t; if (this.host && this.away && this.st === 'play' && this.pal) { const G = this.h.G(); if (G && !G.active && !G.over) return this.resend() }
    const here = this.pal && (!this.r.peers || this.r.peers().some(p => p.peer === this.pal.peer)); this.tell(); if (!this.host && !this.pal && t - this.t0 > (this.back ? 30 : 8)) return this.drop(this.full ? 'That battle already has two players.' : 'No battle with that code. Check the letters, and ask your friend to keep the game open.');
    if (this.st === 'play' && !this.host && t - this.last > 3 && !this.h.isPaused()) this.h.tip(`Waiting for ${this.pal.name}`, 1);
    if (this.pal && t - this.last > (this.st === 'play' ? here ? 20 : 10 : here ? 120 : 6)) {
      const n = this.pal.name; if (this.st === 'play' && this.h.G() && !this.h.G().over) { if (this.slept) return this.comeBack(); this.pal = null; this.next = null; this.away = true; this.h.toast(`${n} dropped out. Carry on, they can come back`); if (!this.host) this.keepOn(); else this.shout() }
      else if (this.host) { this.pal = null; this.seen = ''; this.st = 'lobby'; if (!this.h.G()) this.draw() } else this.drop(`${n} has left.`) }
  }
  shout() { if (this.host && this.hall.presence) Promise.resolve(this.hall.presence({ open: this.code, by: this.h.name() || 'Someone' })).catch(() => {}) } // so a friend on claude.ai sees the battle to come back to
  // the one who kept the clock has gone: take it over from here
  async keepOn() {
    const G = this.h.G(); this.host = true; this.parcel = null; this.log = []; this.box = []; this.sync = null; G.k = G.k || 0; if (!window.TB_SITE) return this.shout();
    const old = this.r; if (this.un) this.un(); this.un = null; if (old && old.leave) Promise.resolve(old.leave()).catch(() => {}); const hush = { presence: async () => {}, peers: () => [] }; this.r = hush; // the old line is dead; open a new one under the same code
    try { const r = await this.knock(this.code, true, 12); if (this.st !== 'play' || this.r !== hush) { r.leave && r.leave(); return } this.r = r; this.un = r.onPeers(c => this.peers(c.peers), () => {}); this.tell() } catch (e) { if (e && e.taken && this.st === 'play') this.comeBack() } // the code is still in use, so the friend is there after all
  }
  // this phone was asleep and the friend has the battle now: go back in as a guest
  comeBack() { const c = this.code, mine = this.mine; this.leave(); this.slept = 0; this.h.quit(); this.mine = mine; this.st = 'pick'; this.enter(c, false, true) }
  // the battle, as it stands between two waves, for a friend who is back
  resend() { const G = this.h.G(), run = JSON.parse(JSON.stringify(saveRun(G))), s = JSON.stringify(run); this.away = false; this.go = { rid: 1 + (Math.random() * 1e9 | 0), ...this.map, seed: 1 + (Math.random() * 1e9 | 0), heroes: this.heroes, by: this.me, run: 1 }; const L = []; for (let i = 0; i < s.length; i += PIECE) L.push(s.slice(i, i + PIECE)); this.start(this.go, run); this.parcel = L; this.pal.fa = 0; this.tell() }
  keep() { const G = this.h.G(); this.h.remember(this.code); if (G && !G.over) this.mine = JSON.parse(JSON.stringify({ ...saveRun(G), wave: G.wave - 1 })) } // called as a wave starts
  // an order given on this side
  send(c) {
    const G = this.h.G(); if (this.host) return this.order(c, this.me); if (c[0] === 'x') { const q = G.tricks[c[1]]; if (!q || !G.active || (q.kind === 'keg' ? q.back > G.wave : q.cool > 0)) return false }
    if (c[0] === 'b' && (G.tokens < priceOf(G, c[1]) || !canBuild(G, c[2], c[3], c[1]))) return false; if (c[0] === 'u') { const t = G.tw.find(t => t.n === c[1]), p = t && upCost(G, t, c[2]); if (p == null || G.tokens < p) return false } if (c[0] === 'p' && G.cool[c[1]] > 0) return false; if (c[0] === 's' && G.nosell) return false;
    this.log.push([++this.seq, c]); return true;
  }
  order(c, own) { const r = this.h.apply(c, own); if (r) { if (this.pal && !this.away) this.log.push([++this.seq, this.h.G().k, c, own]); if (own !== this.me) this.h.hud() } return r }
  run(dt, speed) {
    const G = this.h.G(); G.k = G.k || 0; if (this.host) { if (this.pal && !this.away && this.pal.rdy !== this.rid && now() - this.t1 < (this.parcel ? 40 : 20)) { this.h.tip(`Waiting for ${this.pal.name}`, 1); return } if (G.over) return; this.acc = Math.min(this.acc + dt * speed, .2); while (this.acc >= 1 / 60 && !G.over) { this.acc -= 1 / 60; G.k++; step(G, 1 / 60) } return }
    const S = this.sync, T = S ? S.T : 0; this.acc = Math.min(this.acc + dt * speed, .2); const late = T - G.k; let n = Math.floor(this.acc * 60); this.acc -= n / 60; if (late > 30 * speed) n += Math.min(40, Math.ceil(late / 20)); let did = false;
    for (;;) { while (this.box.length && this.box[0][1] <= G.k) { const l = this.box.shift(); this.h.apply(l[2], l[3] ? 1 : 0, true); did = true } if (n-- <= 0 || G.k >= T) break; G.k++; if (!G.over) step(G, 1 / 60); if (G.over === 'lose' && S.over !== 'lose') { G.over = null; G.lives = Math.max(1, S.lives); G.ev = G.ev.filter(e => e.e !== 'lose') } }
    if (S && T - G.k < 15) { G.tokens = S.tok; if (S.over !== 'lose' && !G.over) G.lives = Math.max(1, S.lives); if (S.over && !G.over && G.k >= T) { G.lives = S.lives; G.over = S.over; G.active = false; G.ev.push({ e: S.over }) } } if (did) this.h.hud();
  }
  pause(on) { this.pz = { n: this.pz.n + 1, on }; this.tell() }
  choose(o) { this.map = chosen(o) || this.map; this.lobby() }
  lobby() { this.st = 'lobby'; this.away = false; this.parcel = null; this.go = this.go || null; if (this.h.G()) { this.h.quit() } this.seen = ''; this.draw() }
  begin() { let a = this.h.hero(), b = this.pal.hero; if (b === a) b = a === 'dot' ? 'fuse' : 'dot'; if (this.me) [a, b] = [b, a]; this.go = { rid: 1 + (Math.random() * 1e9 | 0), ...this.map, seed: 1 + (Math.random() * 1e9 | 0), heroes: [a, b], by: this.me }; this.start(this.go) }
  start(o, run) { this.rid = o.rid; this.heroes = o.heroes; if (!this.host) { this.me = 1 - (o.by || 0); this.map = chosen(o) || this.map } this.parcel = null; this.next = null; this.fresh(); this.pz = { n: 0, on: false }; this.st = 'play'; this.t1 = now(); this.h.begin(o, run); this.h.G().k = 0; this.h.remember(this.code); if (run) this.h.tip('Both of you are back. Start the next wave when you are ready', 4); this.rdy = o.rid; this.tell() }
  drop(why) { const mine = this.mine; this.leave(); this.mine = this.back ? mine : null; this.err = why; const G = this.h.G(); if (G) this.h.home(); this.st = 'pick'; this.draw() }
  leave() { clearInterval(this.iv); if (this.un) this.un(); this.un = null; if (this.host && this.hall && this.hall.presence) Promise.resolve(this.hall.presence({ open: null })).catch(() => {}); if (this.r && this.r.leave) Promise.resolve(this.r.leave()).catch(() => {}); this.r = null; this.pal = null; this.go = null; this.st = 'off' }
  async share() { const url = location.origin + location.pathname + '#join-' + this.code.toLowerCase(); try { if (navigator.share) return await navigator.share({ title: 'Tinderguard', text: `Join my battle in Tinderguard. The code is ${this.code}.`, url }) } catch (e) { if (e && e.name === 'AbortError') return } try { await navigator.clipboard.writeText(url); this.h.toast('Link copied') } catch (e) { this.h.toast(url) } }
  draw() {
    const { el, btn, screen } = this.h, c = el('div', 'card'), say = t => c.append(el('p', '', t)); if (this.st === 'off' || this.st === 'play') return; if (this.err) c.append(el('p', 'err', this.err)); const quit = () => { this.leave(); this.h.home() };
    const name = () => { const l = el('label', 'set'), i = el('input'); i.type = 'text'; i.id = 'd-name'; i.maxLength = 12; i.value = this.h.name(); i.placeholder = 'Shown to your friend'; i.autocomplete = 'off'; i.onchange = () => { i.value = this.h.setName(i.value); this.tell() }; l.append(el('span', '', 'Your name'), i); return l };
    if (this.st === 'pick' || this.st === 'joining') {
      c.prepend(el('h2', '', 'Battle with a friend')); say('You each play on your own phone or computer, on the same map, with one shared pot of tokens and a hero each.'); c.append(name()); const old = this.h.last(), busy = !this.hall || this.st === 'joining', mk = btn(busy && !this.err ? 'Connecting' : 'Make a battle', () => this.act('make'), 'main'); mk.disabled = busy; if (old && !this.joiningNew) { const b = btn(`Back to your battle (${old})`, () => this.enter(old, false, true), 'main'); b.disabled = busy; c.append(b) } if (this.mine && !busy) c.append(btn('Carry on alone', () => { const run = this.mine; this.mine = null; this.h.remember(null); this.leave(); this.h.solo(run) }, 'main')); for (const o of this.lobbies) { const b = btn(`Join ${o.by}`, () => this.act('join', o.code), 'main'); b.disabled = busy; c.append(b) } c.append(mk);
      const l = el('div', 'set code'), i = el('input'); i.type = 'text'; i.id = 'd-code'; i.maxLength = 4; i.placeholder = 'ABCD'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Code from your friend'); const j = btn('Join', () => this.act('join', i.value)); j.disabled = busy; l.append(el('span', '', 'Have a code?'), i, j); c.append(l); if (window.TB_SITE) c.append(el('p', 'small', 'PeerJS, a free outside service, connects the two of you. It and your friend can see your internet address.')); c.append(btn('Go back', quit));
    } else {
      const p = this.pal, m = this.map, mm = this.h.label(m); if (this.back && !this.host) { c.append(el('h2', '', 'Going back in'), el('p', '', p ? `${p.name} is still holding the line. You are in as soon as this wave is over.` : 'Looking for your friend.'), btn('Stop', quit)); return screen(c, true) } c.append(el('h2', '', p ? `You and ${p.name}` : this.host ? 'Waiting for your friend' : 'Joining'));
      if (this.host && !p) { c.append(el('div', 'bigcode', this.code)); if (window.TB_SITE) c.append(btn('Send a link', () => this.share(), 'main')); say(window.TB_SITE ? 'They tap the link, or choose With a friend and type this code.' : 'They open this same page, choose With a friend, then tap your name or type this code.') }
      c.append(name(), ...this.h.heroRow(() => { this.tell(); this.draw() })); if (p) { const mine = this.h.hero(), alt = TOWERS[mine === 'dot' ? 'fuse' : 'dot'].name; say(p.hero !== mine ? `${p.name} brings ${TOWERS[p.hero].name}.` : this.host ? `${p.name} picked the same hero, so ${p.name} gets ${alt}.` : `${p.name} picked the same hero, so you get ${alt} unless you change.`) } c.append(el('p', 'mods', mm)); if (this.host) { if (p) c.append(btn('Begin', () => this.begin(), 'main')); c.append(btn('Change battlefield', () => this.h.maps())) } else if (p) say(`${p.name} starts the battle.`); c.append(btn('Leave', quit));
    }
    screen(c, true);
  }
}
