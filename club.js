// Challenges, records, the rewards of deep waves, the battle report, and the screens of a versus battle.
import { dress } from './models.js';
export function club(h) { // h: what game.js lends us
  const { save, store, view, el, btn, screen, head, Sound, toast, num, short, pic, starRow } = h, X = {}, $ = id => document.getElementById(id);
  const row = (t, sub, tap, art, cls = '') => { const b = el('button', 'row mis ' + cls), d = el('div'); d.append(el('b', '', t), sub); if (art) b.append(art); b.append(d); b.onclick = () => { Sound.start(); Sound.play('tap'); tap() }; return b };

  /* ---------- challenges ---------- */
  X.challenges = () => {
    const p = el('div', 'pan'), l = el('div', 'list'), d = save.daily, t = dayNo(), w = save.week, k = weekNo(), W = weeklyPlan(k), D = dailyPlan(t);
    l.append(row('Daily battle', d.last === t ? `Won today. ${d.streak} in a row.` : `A new map, two twists and a boss. ${d.last === t - 1 && d.streak ? `${d.streak} in a row so far.` : 'Ready now.'}`, h.daily, pic(D.plan.boss, 1), d.last === t ? '' : 'now'),
      row('Weekly challenge', w.last === k ? `Won this week. ${w.wins} in all.` : `${MAPS[W.mi].name}, three twists. Two presents for the cats.`, X.weekly, pic(W.x.plan.boss, 1), w.last === k ? '' : 'now'),
      row('Boss rush', `All seven bosses in a row. ${h.count(save.rush)} of 3 levels done.`, X.rush, pic('king', 1)));
    p.append(head('Challenges', h.home), l); screen(p);
  };
  const daysLeft = () => { const n = 7 - (dayNo() + 3) % 7; return n === 1 ? 'today is the last day' : `${n} days left` };
  X.weekly = () => {
    const k = weekNo(), w = weeklyPlan(k), s = save.week, c = el('div', 'card'), ph = el('div', 'photo'); c.append(el('h2', '', 'Weekly challenge'), ph, el('p', '', `${MAPS[w.mi].name}, ${w.x.plan.waves} waves, ${daysLeft()}. ${s.last === k ? 'You have won this one.' : 'Win it for two presents for the cats and 1,500 experience.'}`), el('p', 'mods', [`Boss: ${FOES[w.x.plan.boss].name}`, ...h.modText(w.x.mods)].join('. ') + '.'), ...h.heroRow(), el('p', 'small', h.overwrite()), btn(s.last === k ? 'Play it again' : 'Begin', () => h.begin(w.mi, w.di, 'std', null, w.x), 'main'), btn('Go back', X.challenges)); screen(c, true); h.photos([[ph, 'm' + w.mi, () => newGame(w.mi, 0)]]);
  };
  X.rush = () => {
    const c = el('div', 'card'), line = el('div', 'bosses'); for (const k of ['ram', 'brood', 'volt', 'auger', 'moth', 'queen', 'king']) line.append(pic(k, 1)); c.append(el('h2', '', 'Boss rush'), line, el('p', '', 'All seven, one after the other, each tougher than the last. You start with a full war chest and are paid well between them.'), ...h.heroRow(), el('p', 'small', h.overwrite()));
    RUSHES.forEach((r, i) => { const b = el('button', 'md'), d = el('div'); d.append(el('b', '', r.name), `${num(r.cash)} tokens to start`); b.append(d, starRow(save.rush[i] || 0)); b.onclick = () => { Sound.start(); Sound.play('tap'); h.begin(6, i, 'std', null, rushPlan(i)) }; c.append(b) }); c.append(btn('Go back', X.challenges)); screen(c, true);
  };
  X.won = (x, st) => { // the line on the winner's card, and what was earned
    if (x.rush) { save.rush[x.rush - 1] = Math.max(st, save.rush[x.rush - 1] || 0); save.xp += 700 * x.rush; return 'Seven bosses, seven piles of scrap. The cook has run out of ways to say corkscrew.' }
    const w = save.week; if (w.last !== x.week) { w.streak = w.last === x.week - 1 ? w.streak + 1 : 1; w.last = x.week; w.wins++; save.xp += 1500; save.cats.gifts = Math.min(9, save.cats.gifts + 1); return `Weekly challenge won${w.streak > 1 ? `, ${w.streak} weeks in a row` : ''}. There is a new one on Monday.` } return 'Won again. There is a new one on Monday.';
  };

  /* ---------- records ---------- */
  const idOf = G => G.mi + '-' + G.di, counts = G => { const x = G.x; return G.mode === 'std' && !G.map.seed && x.camp == null && x.lesson == null && !x.vs && !x.rush && !x.week && !x.daily };
  const rivals = id => Object.entries(save.pals).filter(([, p]) => p.best[id]).map(([n, p]) => [n, p.best[id]]).sort((a, b) => a[1] - b[1]);
  X.record = () => { const G = h.G(), id = idOf(G); if (!counts(G)) return; const was = save.best[id] || 0; if (G.wave <= was) return; save.best[id] = G.wave; for (const [n, w] of rivals(id)) if (was <= w && G.wave > w) { toast(`You passed ${n}'s best here, wave ${w}`); Sound.play('party') } };
  X.chase = () => { const G = h.G(); if (!counts(G) || G.wave < 10) return ''; const id = idOf(G), t = rivals(id).find(([, w]) => w >= G.wave), me = save.best[id] || 0; return t ? `. ${t[1] + 1 - G.wave} more to pass ${t[0]}` : G.endless && me > G.wave ? `. ${me - G.wave + 1} more for a new best` : '' };
  X.palLine = id => { const l = rivals(id); return l.length ? ' ' + l.map(([n, w]) => `${n}: ${w}.`).join(' ') : '' };
  X.mine = () => Object.entries(save.best).filter(([k, v]) => /^\d+-[012]$/.test(k) && v > 0).map(([k, v]) => [...k.split('-').map(Number), v]);
  X.takePal = (name, list) => { if (!name || !Array.isArray(list)) return 0; const best = {}; let n = 0; for (const r of list.slice(0, 80)) if (Array.isArray(r) && MAPS[r[0]] && DIFFS[r[1]] && Number.isInteger(r[2]) && r[2] > 0 && r[2] < 1e4) { best[r[0] + '-' + r[1]] = r[2]; n++ } if (!n) return 0; const all = Object.keys(save.pals); if (!save.pals[name] && all.length > 11) delete save.pals[all[0]]; save.pals[name] = { best }; store(); return n };
  const encode = () => { const { b64, sum } = h.more.codec, s = b64(new TextEncoder().encode(JSON.stringify([save.name || 'A friend', X.mine()]))); return 'TR-' + s + sum(s) }, decode = t => { const m = /TR-([\w-]+)(\w{3})\s*$/.exec(String(t || '').replace(/\s/g, '')), { un64, sum } = h.more.codec; if (!m || sum(m[1]) !== m[2]) return null; try { const [n, l] = JSON.parse(new TextDecoder().decode(un64(m[1]))), name = String(n).replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 12); return name && X.takePal(name, l) ? name : null } catch (e) { return null } };
  X.records = () => {
    const p = el('div', 'pan'), far = save.n.deep || 0; p.append(head('Records', h.home, far ? `Furthest: wave ${far}` : ''));
    p.append(el('h3', 'sec', 'For going deep'), el('p', '', 'Win a map, choose Fight on, and keep going. Every ten waves past 80 you also pick a boost for that battle.')); const r = el('div', 'deeps');
    for (const [w, k] of DEEP) { const got = far >= w, d = el('div', got ? 'got' : ''); d.append(k[0] === 'c' ? h.more.picOf(+k.slice(1)) : X.swatch(+k.slice(1)), el('b', '', got ? k[0] === 'c' ? CATS[+k.slice(1)] : PAINTS[+k.slice(1)].name + ' paint' : `Wave ${w}`)); r.append(d) } p.append(r);
    const have = PAINTS.map((q, i) => i).filter(i => !i || save.deep['p' + i]); if (have.length > 1) { const w = el('div', 'chips'); p.append(el('h3', 'sec', 'Paint for the army'), w); have.forEach(i => { const b = el('button', save.opts.paint === i ? 'on' : '', PAINTS[i].name); b.onclick = () => { save.opts.paint = i; store(); X.paint(); Sound.play('tap'); [...w.children].forEach((q, z) => q.classList.toggle('on', have[z] === i)) }; w.append(b) }) }
    p.append(el('h3', 'sec', 'Your best wave on every map')); const t = el('div', 'recs'); MAPS.forEach((m, i) => { const d = el('div', 'rec'); d.append(el('b', '', m.name)); DIFFS.forEach((f, j) => { const id = i + '-' + j, q = el('div'); q.append(el('span', '', f.name), el('em', '', save.best[id] ? '' + save.best[id] : 'None')); for (const [n, w] of rivals(id)) q.append(el('small', w >= (save.best[id] || 0) ? 'up' : '', `${n} ${w}`)); d.append(q) }); t.append(d) }); p.append(t);
    p.append(el('h3', 'sec', 'A friend\'s best')); const w = el('div', 'own'), i = el('input'); i.type = 'text'; i.id = 'rec-code'; i.placeholder = 'A friend\'s records code'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Records code from a friend');
    w.append(btn('Send mine', () => h.more.copyCard('Your records', `Send this code to a friend. They put it under Records, and your waves show up beside theirs.${save.name ? '' : ' Set your name first, under With a friend, or it says A friend.'}`, encode(), X.records), 'main'), i, btn('Add', () => { const n = decode(i.value); if (!n) { Sound.play('no'); toast('That records code is not right'); return } toast(`Now you can chase ${n}`); X.records() })); p.append(w, el('p', '', 'When you play with a friend, your records are swapped by themselves.'));
    const names = Object.keys(save.pals); if (names.length) { const l = el('div', 'chips'); for (const n of names) { const b = el('button', '', `Forget ${n}`); b.onclick = () => { delete save.pals[n]; store(); X.records() }; l.append(b) } p.append(l) } screen(p);
  };

  /* ---------- rewards of deep waves ---------- */
  X.paint = () => { const n = save.deep['p' + save.opts.paint] ? save.opts.paint : 0; dress.n = n; dress.u = PAINTS[n].u || null; view.repaint(); h.hud() };
  X.swatch = n => { const c = el('canvas'); c.width = c.height = 150; const was = [dress.n, dress.u]; dress.n = n; dress.u = PAINTS[n].u || null; c.getContext('2d').drawImage(view.plainPic('tank', 150), 0, 0); [dress.n, dress.u] = was; return c };
  X.earned = () => { // hands over whatever the furthest wave has earned
    const l = DEEP.filter(([w, k]) => (save.n.deep || 0) >= w && !save.deep[k]); if (!l.length) return; for (const [, k] of l) { save.deep[k] = 1; if (k[0] === 'c') { save.cats.own[k] = 1; delete save.cats.out[+k.slice(1)] } } store(); Sound.play('gift');
    toast(`New from the deep: ${l.map(([, k]) => k[0] === 'c' ? `${CATS[+k.slice(1)]} the cat` : `${PAINTS[+k.slice(1)].name.toLowerCase()} paint`).join(', ')}. See Records`);
  };
  let open = null; X.boonOpen = () => open && open.isConnected && !open.closest('.mx-page');
  X.boon = () => {
    const G = h.G(); if (!G || !boonsDue(G)) { open = null; return } const c = open = el('div', 'card'), n = boonsDue(G); c.append(el('h2', '', `Wave ${Math.floor((G.wave - 80) / 10 - n + 1) * 10 + 80} held`), el('p', '', `Pick a boost. It lasts for the rest of this battle.${n > 1 ? ` You have ${n} to pick.` : ''}`));
    for (const k of boonList(G)) { const b = el('button', 'md boon'), d = el('div'), have = G.boons[k] || 0; d.append(el('b', '', BOONS[k].name + (have ? ` (have ${have})` : '')), BOONS[k].does); b.append(d); b.onclick = () => { Sound.start(); if (!h.act(['o', k])) { Sound.play('no'); return } if (h.duo()) { screen(null); setTimeout(() => boonsDue(G) && h.G() === G && !G.active && X.boon(), 900) } }; c.append(b) } screen(c, true);
  };

  /* ---------- what happened ---------- */
  X.report = (G, quiet) => {
    const box = el('div', 'report'), all = Object.entries(G.did).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), sum = all.reduce((a, [, v]) => a + v, 0) || 1;
    const got = Object.entries(G.leak).sort((a, b) => b[1].lost - a[1].lost);
    if (!quiet && got.length) { box.append(el('h3', '', 'What got through')); const l = el('div', 'got3'); for (const [k, q] of got.slice(0, 3)) { const d = el('div'); d.append(pic(k, 1), el('b', '', `${num(q.n)} ${q.sneak > q.n / 2 ? 'hidden ' : ''}${FOES[k].name.replace('The ', '')}${q.n > 1 && !FOES[k].boss ? 's' : ''}`), FOES[k].boss ? `${Math.max(1, Math.round(q.left * 100))}% strength left` : `cost ${num(q.lost)} ${q.lost === 1 ? 'life' : 'lives'}`); l.append(d) } box.append(l) }
    if (all.length) { box.append(el('h3', '', 'Who did the most damage')); for (const [k, v] of all.slice(0, quiet ? 9 : 4)) { const d = el('div', 'bar'), n = G.tw.filter(t => t.k === k).length, i = el('i'); i.style.width = Math.max(2, v / all[0][1] * 100) + '%'; d.append(el('span', '', k === '_' ? 'Artillery and the map' : `${TOWERS[k].name}${n > 1 ? `, ${n} of them` : ''}`), el('em', '', `${Math.round(v / sum * 100) || 'under 1'}%`), el('div', 'track')); d.lastChild.append(i); box.append(d) } }
    if (!quiet) { const t = X.tips(G); if (t.length) { box.append(el('h3', '', 'What would help')); const l = el('ul'); for (const s of t) l.append(el('li', '', s)); box.append(l) } } return box;
  };
  X.tips = G => {
    const out = [], leak = Object.entries(G.leak).sort((a, b) => b[1].lost - a[1].lost), top = leak[0], kinds = {}, any = f => G.tw.some(t => t.s && f(t.s, t)); for (const t of G.tw) if (done5(t)) (kinds[t.k + '|' + (t.big || 0)] ||= []).push(t);
    const trio = Object.entries(kinds).filter(([k, l]) => l.length > 2 && !k.endsWith('2')).sort((a, b) => b[1].length - a[1].length)[0], cheap = G.tw.flatMap(t => TOWERS[t.k].hero ? [] : [0, 1, 2].map(i => upCost(G, t, i)).filter(c => c != null)).sort((a, b) => a - b)[0];
    if (top) { const [k, q] = top, f = FOES[k], c = G.clinks[k] || 0;
      if (q.sneak > q.n / 2 && !any(s => s.eye)) out.push('Nobody of yours could see Sneaks. Heroes can, and most units have an upgrade for it.');
      else if (f.fly && !f.boss) out.push('Hornets fly over mines, mortars and flames. Rifles, rockets, Tesla coils and aircraft can hit them.');
      else if (k === 'moth') out.push('The Ash Moth flies. Snipers, rockets, fighter planes and helicopters are what reaches her.');
      else if (f.metal && c > 20) out.push(`${num(c)} shots bounced off Ironbacks. Flames, tanks, Tesla coils, or an upgrade that hurts Ironbacks.`);
      else if (f.padded && c > 20) out.push(`${num(c)} blasts did nothing to Mudbacks. Bullets and fire do.`);
      else if (f.live && c > 20) out.push(`${num(c)} hits of lightning or foam did nothing to ${f.boss ? f.name : 'Sparkbugs'}. Use something else beside them.`);
      else if (f.boss && q.left > .02) out.push(`${f.name} had ${Math.max(1, Math.round(q.left * 100))}% left. ${q.left < .25 ? 'Very close. Save your abilities for the end of the road.' : 'Look for upgrades that say double or triple to vehicles. They count for bosses too.'}`);
      else if (f.big) out.push('Vehicles need heavy hits. Look for upgrades that say double or triple to vehicles.'); else out.push('Small ones slipped by. Something that slows them near the Lamp, such as a Foam cannon, buys time.') }
    if (cheap && G.tokens > cheap * 2 && G.tokens > 1500) out.push(`You still had ${num(G.tokens)} tokens. An upgrade was there for ${num(cheap)}.`);
    if (trio) { const [k, b] = trio[0].split('|'); out.push(`You have ${trio[1].length} ${+b ? 'giant' : 'finished'} units of the kind ${TOWERS[k].name}. Join three into ${+b ? 'a colossus' : 'a giant'}: it is stronger than all three, and frees the ground.`) }
    if (G.tw.some(t => toLearn(t) >= 0)) out.push('Your hero has something new to learn. Tap your hero to choose it.');
    const idle = [...abilities(G)].filter(([k, l]) => l.some(t => waitOf(t, k) <= 0)).map(([k]) => ABILS[k].name); if (idle.length) out.push(`${idle.slice(0, 2).join(' and ')} ${idle.length > 1 ? 'were' : 'was'} ready and not used.`); else if (!G.cool.wash) out.push('Artillery was ready and not used.');
    if (!G.tw.some(t => t.k === 'radio') && G.tw.length > 9) out.push('A Command post in the middle makes everything round it fire faster.'); if (out.length < 2 && !any(s => s.slow)) out.push('Nothing of yours slows them down. Foam, tar and smoke give the others longer to shoot.'); return out.slice(0, 3);
  };

  /* ---------- versus ---------- */
  let shown = false, packB = [];
  X.vs = on => { shown = false; $('packs').hidden = true; $('tray').hidden = false; $('b-send').hidden = $('vs').hidden = !on; if (!on) return; const p = $('packs'); p.textContent = ''; packB = PACKS.map((q, i) => { const b = el('button'); b.append(pic(q.k.replace('^', ''), 1), el('span')); b.setAttribute('aria-label', `Send ${q.name}`); b.onclick = () => { const G = h.G(); if (!h.act(['y', i])) { Sound.play('no'); h.tip(G.wave < q.from ? `${q.name}: from wave ${q.from}` : `${q.name} cost ${num(q.cost)} tokens`) } else { Sound.play('tap'); h.tip(`${q.name} are on their way. You earn ${q.eco} more every wave`) } }; p.append(b); return b }) };
  $('b-send').onclick = () => { shown = !shown; $('packs').hidden = !shown; $('tray').hidden = shown; $('b-send').classList.toggle('on', shown); Sound.play('tap'); h.hud(); h.layout() };
  X.packs = duo => { // several times a second during a versus battle
    const G = h.G(), v = duo && duo.foe(); if (v) { const s = $('vs'), t = `${v.name}: ${num(v.lives)} ${v.lives === 1 ? 'life' : 'lives'}, wave ${v.wave}`; if (s.textContent !== t) s.textContent = t; s.classList.toggle('low', v.lives < 30) }
    if (shown) PACKS.forEach((q, i) => { const b = packB[i], ok = G.wave >= q.from, n = !ok ? 'lock' : G.tokens < q.cost ? 'poor' : ''; if (b.className !== n) b.className = n; const t = ok ? num(q.cost) : 'Wave ' + q.from; if (b.lastChild.textContent !== t) b.lastChild.textContent = t });
  };
  X.vsOver = (win, duo) => {
    const G = h.G(), n = duo && duo.pal ? duo.pal.name : duo && duo.foeName || 'Your friend', c = el('div', 'card'); if (win) { save.n.vs++; save.xp += 800; if (save.cats.gifts < 9) save.cats.gifts++ } store(); h.medals(); Sound.busy(false);
    c.append(el('h2', '', win ? 'Your Lamp burns longest' : 'Your Lamp is out'), el('p', '', win ? `You beat ${n} on wave ${G.wave}, with ${num(G.lives)} lives left. A present for the cats, too.` : `${n} wins this one, on wave ${G.wave}.`), X.report(G, win)); h.addReplay(c); if (duo && duo.pal) c.append(btn('Another battle', () => duo.lobby(), 'main')); c.append(btn('Home', () => h.leave(h.home))); screen(c, true);
  };
  return X;
}
