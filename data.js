// All the numbers of the game: maps, units, heroes, the Rust and its waves. Distances are in floor squares (the floor is 14 by 9).
const COLS = 14, ROWS = 9;

const DIFFS = [
  { name: 'Easy', waves: 40, price: .85, speed: .95, crowd: 1.1, boss: 1500, lives: 200, note: '40 waves, 200 lives, cheaper kit' },
  { name: 'Medium', waves: 60, price: 1, speed: 1.06, crowd: 1.4, boss: 11000, lives: 150, note: '60 waves, 150 lives' },
  { name: 'Hard', waves: 80, price: 1.1, speed: 1.14, crowd: 1.45, boss: 50000, lives: 100, note: '80 waves, 100 lives, dear and quick' },
];
// Extra ways to play a map. Each earns its own medal.
const MODES = {
  std: { name: 'Standard', does: 'The full battle' },
  inf: { name: 'Infantry only', does: 'No vehicles, aircraft or buildings', only: ['hero', 'rifle', 'flame', 'foam', 'sniper', 'mine'] },
  rev: { name: 'Reverse', does: 'They come from the other end', rev: 1 },
  one: { name: 'Last stand', does: 'One life. Let nothing through', lives: 1 },
};

// Things that bend the rules: used by missions, the daily battle and random maps.
const MODS = {
  rush: { name: 'Forced march', does: 'They move a fifth faster', speed: 1.2 },
  horde: { name: 'Full strength', does: 'Half as many again', crowd: 1.5 },
  fog: { name: 'Fog', does: 'Your units see 12% less far', range: .88 },
  gold: { name: 'Payday', does: 'Twice the tokens to start, a third of the lives', cash: 2, lives: .34 },
  wings: { name: 'Clear skies', does: 'Aircraft cost a third less', cheap: { plane: .67, heli: .67 } },
  armour: { name: 'Armoured column', does: 'Tanks and rockets cost a third less, soldiers a third more', cheap: { tank: .67, rocket: .67, rifle: 1.33, flame: 1.33, sniper: 1.33 } },
  moult: { name: 'Moulting season', does: 'All of them grow their shells back', darn: 1 },
  drill: { name: 'Fast promotion', does: 'Your hero goes up a level every wave', hero: 1 },
  final: { name: 'No refunds', does: 'Units cannot be sold', nosell: 1 },
  powder: { name: 'Dry powder', does: 'Everything of yours does 1 more damage a hit', plus: 1 },
  lean: { name: 'Short supplies', does: 'Upgrades cost a fifth more', upg: 1.2 },
};

// paths: corner points, rounded off by `bend`. The enemy comes in from the left (from the top on an upright phone).
// boss: who leads the last wave here.
const MAPS = [
  { name: 'Parade Ground', theme: 'yard', level: 'Gentle', bend: .9, boss: 'ram',
    paths: [[[-1, 1], [10, 1], [10, 4], [2, 4], [2, 7], [12, 7]]],
    props: [['hut', .3, -.1], ['crates', 3, -.1], ['tent', 5.5, -.2], ['barrel', 13, 0], ['hut', 13, 2.6], ['sandbags', 13, 4.6], ['barrel', 0, 5], ['tree', 0, 8], ['crates', 6, 8.2]] },
  { name: 'Orchard Crossroads', theme: 'grass', level: 'Gentle', bend: 1.1, boss: 'ram',
    paths: [[[-1, 2], [10, 2], [10, 6], [5, 6], [5, 0], [12.4, 0], [12.4, 7]]],
    props: [['tree', 0, 0], ['tree', 2, 0], ['bush', 3, .2], ['rock', 1, 4.4], ['tree', 0, 6], ['bush', 2, 8], ['tent', 2.8, 5.6], ['bush', 8, 8.1], ['tree', 7.5, 4]] },
  { name: 'Dry Wells Pass', theme: 'desert', level: 'Steady', bend: .9, boss: 'ram',
    paths: [[[-1, 7], [2, 7], [2, 1], [5, 1], [5, 7], [8, 7], [8, 1], [11, 1], [11, 6]]],
    kegs: 2, props: [['cactus', 0, 0], ['rock', 1, 0], ['wreck', .1, 3], ['cactus', 0, 5], ['rock', 6.5, 0], ['hedgehog', 7.2, 0], ['cactus', 13, 2], ['rock', 13, 5], ['tent', 12.5, 8], ['barrel', 9.6, 8.2]] },
  { name: 'Canal Crossing', theme: 'canal', level: 'Steady', bend: 1.3, wet: 1.2, boss: 'brood',
    paths: [[[-1, 6], [2, 6], [2, 2], [6, 2], [6, 6], [9, 6], [9, 2], [12, 2], [12, 7]]],
    props: [['reeds', 0, 0], ['reeds', 5, 0], ['boat', 3, -.2], ['reeds', 12, 0], ['lamp', 4, 4], ['crates', 0, 8], ['lamp', 10.5, 5], ['sandbags', 7.5, 8], ['reeds', 8, 0]] },
  { name: 'White Ridge', theme: 'snow', level: 'Tricky', bend: .8, boss: 'brood',
    paths: [[[-1, 4], [6, 4], [6, 1], [2, 1], [2, 7], [10, 7], [10, 1], [12.6, 1]]],
    props: [['pine', 0, 0], ['pine', 0, 2], ['rock', 13, 3], ['pine', 13, 6], ['pine', 13, 8], ['tent', 8, -.1], ['pine', 0, 6], ['hedgehog', 0, 8], ['pine', 4, 2.5]] },
  { name: 'Bunker Nine', theme: 'bunker', level: 'Tricky', bend: .7, boss: 'volt',
    paths: [[[-1, 1], [4, 1], [4, 4], [8, 4], [8, 1], [11, 1], [11, 7], [6, 7]], [[-1, 7], [2, 7], [2, 4], [8, 4], [8, 1], [11, 1], [11, 7], [6, 7]]],
    kegs: 2, props: [['boiler', 0, 4], ['barrel', 0, 2.9], ['crates', 6, 0], ['crates', 13, 0], ['boiler', 13, 4], ['barrel', 13, 5.2], ['crates', 13, 8], ['barrel', 4, 8.2], ['crates', 0, 8.4], ['barrel', 6, 2]] },
  { name: 'Rooftop Airbase', theme: 'roof', level: 'Hard', bend: 1, boss: 'volt',
    paths: [[[-1, 1], [11, 1], [11, 4], [4, 4]], [[-1, 7], [11, 7], [11, 4], [4, 4]]],
    air: [[[-1, 1], [10, 2], [4, 4]], [[-1, 7], [10, 6], [4, 4]]],
    props: [['chimney', 0, 4], ['skylight', 1.2, 4], ['vent', 5, -.2], ['chimney', 13, 0], ['vent', 13, 4], ['skylight', 8, 8.2], ['crates', 13, 8], ['barrel', 2, -.2]] },
  { name: 'The Foundry', theme: 'foundry', level: 'Hard', bend: 1, boss: 'king',
    paths: [[[-1, 4], [3, 4], [3, 1], [11, 1], [11, 7], [6, 7], [6, 4], [8.5, 4]], [[-1, 4], [3, 4], [3, 7], [6, 7], [6, 4], [8.5, 4]]],
    kegs: 2, props: [['ingots', 0, 0], ['ingots', 0, 7.5], ['boiler', 13, 0], ['hedgehog', 13, 6], ['crates', 5, 2.6], ['ingots', 9, 8.2], ['hedgehog', 1, 2.2], ['boiler', 13, 3]] },
  { name: 'Night Harbour', theme: 'dock', level: 'Steady', bend: .8, wet: 1.1, boss: 'brood',
    paths: [[[-1, 3], [4, 3], [4, 7], [8, 7], [8, 2.4], [12.4, 2.4], [12.4, 7]]],
    props: [['boat', 2, -.3], ['boat', 9.5, -.4], ['lamp', 2.2, 5], ['container', 0.4, 6.4], ['container', 0.4, 7.8], ['lamp', 6, 4.4], ['crates', 6, 2], ['container', 10.3, 8.1], ['lamp', 10.3, 5]] },
  { name: 'Broken Street', theme: 'city', level: 'Tricky', bend: .5, boss: 'volt',
    paths: [[[-1, 6], [3, 6], [3, 2], [7, 2], [7, 7.4], [11.6, 7.4], [11.6, 1.2], [9, 1.2]]],
    kegs: 3, props: [['ruin', .6, .4], ['ruin', 4.9, 4.6], ['ruin', 13, 4], ['wreck', 1, 3.6], ['sandbags', 5, 0], ['lamp', 9.3, 4.4], ['barrel', 13, 0], ['crates', 4.8, 8], ['wreck', 0, 8.1]] },
  { name: 'Green Hell', theme: 'jungle', level: 'Tricky', bend: 1.2, boss: 'volt',
    paths: [[[-1, 1], [6, 1], [6, 5], [2, 5], [2, 7.4], [9.4, 7.4], [9.4, 1.6], [12.6, 1.6], [12.6, 6.6]]],
    props: [['palm', 0, 3], ['palm', 3.8, 3], ['fern', 8, 0], ['palm', 11, 5], ['fern', 0, 6], ['palm', 0, 8], ['rock', 7.6, 3.4], ['tent', 11, 8.1], ['fern', 13, 0], ['palm', 7.8, 5.4]] },
  { name: 'Cinder Gorge', theme: 'lava', level: 'Hard', bend: 1, wet: .9, boss: 'king',
    paths: [[[-1, 2.4], [5, 2.4], [5, 6.6], [1.4, 6.6]], [[-1, 2.4], [5, 2.4], [5, 6.6], [12, 6.6], [12, 2.4], [8, 2.4]]],
    air: [[[-1, 2.4], [1.4, 6.6]], [[-1, 2.4], [8, 2.4]]],
    props: [['rock', 0, 4.6], ['rock', 3, 4.6], ['hedgehog', 7, 4.6], ['rock', 9.6, 4.6], ['barrel', 13, 8], ['rock', 3, 8.4], ['ingots', 13, .9]] },
  { name: 'Swing Bridge', theme: 'canal', level: 'Steady', bend: .9, boss: 'brood', cut: { at: 6.5, w: 1.15 }, note: 'Tap a bridge to open it',
    paths: [[[-1, 1.4], [10.4, 1.4], [10.4, 4.4], [2.4, 4.4], [2.4, 7.2], [12.2, 7.2]]],
    props: [['lamp', 0, 3], ['crates', 0, 5], ['bush', 0, 8], ['tree', 13, 0], ['lamp', 12.4, 3], ['crates', 13, 5], ['tree', 3.4, -.1], ['bush', 9.6, -.1]] },
  { name: 'Level Crossing', theme: 'yard', level: 'Tricky', bend: .7, boss: 'auger', train: { at: 6.5 }, note: 'Trains run over whatever is on the line',
    paths: [[[-1, 2], [10.6, 2], [10.6, 5.2], [2, 5.2], [2, 7.8], [12.2, 7.8]]],
    props: [['hut', 0, .2], ['crates', 0, 4], ['lamp', 5, .4], ['tree', 13, 0], ['sandbags', 12.6, 3.4], ['barrel', 0, 6.8], ['tree', 13, 5.8], ['lamp', 8, 3.6]] },
  { name: 'Powder Works', theme: 'foundry', level: 'Tricky', bend: .8, boss: 'auger', kegs: 6, note: 'Tap a powder barrel to blow it up',
    paths: [[[-1, 7], [3, 7], [3, 1], [7, 1], [7, 5], [10, 5], [10, 1], [12.6, 1], [12.6, 7.4], [6, 7.4]]],
    props: [['ingots', 0, 0], ['boiler', 0, 3], ['crates', 0, 5], ['barrel', 5, 7.8], ['hedgehog', 5, 4.4], ['ingots', 0, 8.4], ['crates', 8.5, 0]] },
  { name: 'The Deep', theme: 'deep', level: 'Hard', bend: 1.1, boss: 'moth', kegs: 3, train: { at: 9.2 }, note: 'Ore wagons and powder barrels',
    paths: [[[-1, 4], [2.4, 4], [2.4, 1], [6.6, 1], [6.6, 7.4], [11.8, 7.4], [11.8, 3.6]], [[-1, 4], [2.4, 4], [2.4, 7.4], [11.8, 7.4], [11.8, 3.6]]],
    air: [[[-1, 1], [6, 2], [11.8, 3.6]], [[-1, 7], [6, 6], [11.8, 3.6]]],
    props: [['crystal', 0, 1], ['crystal', 4.5, 4], ['rock', 0, 7], ['crystal', 13, 0], ['lamp', 7.8, 3], ['rock', 13, 6], ['crystal', 0, 8.4], ['lamp', 4.6, 2.6]] },
  { name: 'The Copper Court', theme: 'copper', level: 'Hard', bend: 1, boss: 'queen', kegs: 3, cut: { at: 7, w: 1.1 }, note: 'Bridges to open and barrels to light',
    paths: [[[-1, 1], [11, 1], [11, 4.2], [4, 4.2]], [[-1, 7.6], [11, 7.6], [11, 4.2], [4, 4.2]]],
    air: [[[-1, 1], [9, 2], [4, 4.2]], [[-1, 7.6], [9, 6.4], [4, 4.2]]],
    props: [['pillar', 0, 2.6], ['pillar', 0, 6], ['pillar', 13, 0], ['pillar', 13, 8.4], ['crystal', 13, 4.2], ['pillar', 1.6, 4.2], ['crystal', 9.2, 6]] },
  { name: 'Long Lake', theme: 'canal', level: 'Gentle', bend: 1, wet: 1.2, boss: 'brood', kegs: 2, note: 'Deep water, so submarines can come',
    paths: [[[-1, 2.4], [11, 2.4], [11, 5], [2.4, 5], [2.4, 7.6], [12.2, 7.6]]],
    props: [['reeds', 0, .1], ['boat', 6.6, -.4], ['reeds', 13, .1], ['tree', 13, 3.4], ['bush', 0, 4], ['tree', 0, 6.4], ['lamp', 4.6, 3.7], ['bush', 13, 6], ['crates', 7.4, 6.3]] },
];

// The campaign: seven chapters of three missions, in two parts. from: where in the list of waves it starts. waves: how many.
const CHAPTERS = [
  { name: 'The Border', text: 'The tin garrison has kept the Lamp burning for a hundred years. Rust hates that light. Last night the border posts went quiet.' },
  { name: 'The Cold Road', text: 'The Ram is scrap, but it was only a door-knocker. A bigger column is coming up the cold road, and it is laying eggs as it goes.' },
  { name: 'The Lost City', text: 'The Rust took the old city first. There is a storm over it that never moves, and something with horns is standing in the middle.' },
  { name: 'Into the Foundry', text: 'Every one of them comes out of the Foundry. So that is where the garrison is going. Bring matches.' },
  { part: 1, name: 'The Rattling Line', text: 'Six quiet weeks. Then the signalman at the crossing hears something walking about under his tracks. Rust is red. What he found on his boots is green.' },
  { name: 'Down the Shaft', text: 'The Lamp burns oil from the old mine, and the oil has stopped coming. Somebody has to go down and ask why.' },
  { name: 'The Copper Court', text: 'Under the mine there is a palace, all of it copper, all of it green. The Queen in it says the Lamp was hers first.' },
];
const PART1 = 12; // missions in the first campaign
const MISSIONS = [
  { c: 0, map: 0, name: 'First light', waves: 12, from: 0, di: 0, cash: 900, say: 'Sergeant Dot reporting. They are small, but they eat metal, and we are made of tin. Riflemen by the road, please.', win: 'Parade ground secured. One of them had a map on it. Our map.' },
  { c: 0, map: 1, name: 'The orchard', waves: 14, from: 5, di: 0, cash: 1600, mods: ['drill'], say: 'Their road crosses itself here. A good gun by the crossing gets two goes at them.', win: 'Orchard held. The apples are fine, thank you for asking.' },
  { c: 0, map: 2, name: 'Something heavy', waves: 14, from: 11, di: 0, cash: 2900, boss: 'ram', hp: 850, say: 'The ground is shaking. There is a Ram coming through the pass. It charges, so do not leave gaps at the end.', win: 'That was a Ram. Was. The road north is open.' },
  { c: 1, map: 3, name: 'Along the water', waves: 14, from: 14, di: 1, cash: 4200, say: 'They follow the canal, because water made them. Hold the bank.', win: 'Not one got past the lock. The ducks saluted.' },
  { c: 1, map: 8, name: 'Lights out', waves: 14, from: 18, di: 1, cash: 5800, mods: ['fog'], say: 'Fog in the harbour, and half of them are painted black. Keep something about that can spot Sneaks.', win: 'Harbour clear. We found shells on the dock. Empty ones. Big ones.' },
  { c: 1, map: 4, name: 'The nest', waves: 15, from: 22, di: 1, cash: 10000, boss: 'brood', hp: 1700, say: 'Mother Brood is up on the ridge. She lays Skitters while she walks. Shoot her, but watch her feet.', win: 'No more eggs from her. Doctor Tonic has asked for the biggest shell as a bath.' },
  { c: 2, map: 9, name: 'Broken street', waves: 15, from: 26, di: 0, cash: 18000, mods: ['armour'], say: 'Our tanks can get in here, just about. Mind the shop windows. There are none left, but mind them.', win: 'Street by street. That was one street.' },
  { c: 2, map: 5, name: 'Two doors', waves: 15, from: 30, di: 0, cash: 20500, say: 'Two ways into the bunker, and they know both. They meet in the middle. So should we.', win: 'Bunker cleared. The radio works. It only plays thunder.' },
  { c: 2, map: 10, name: 'Stormhorn', waves: 16, from: 33, di: 0, cash: 27000, boss: 'volt', hp: 4600, say: 'There he is. Stormhorn knocks units out with lightning. Tap them to wake them up. Lightning does nothing to him, obviously.', win: 'The sky is clearing. First time in years. I can see chimneys.' },
  { c: 3, map: 6, name: 'Take the roof', waves: 16, from: 36, di: 0, cash: 37000, mods: ['wings'], say: 'We need this roof to fly from. They need it so that we do not.', win: 'Airbase is ours. The Foundry is under that red cloud.' },
  { c: 3, map: 11, name: 'Cinder Gorge', waves: 17, from: 40, di: 0, cash: 66000, mods: ['rush'], say: 'Two Lamps here, one down each fork, and they are in a hurry. Do not put it all on one side.', win: 'Both Lamps lit. You can see them from the gates.' },
  { c: 3, map: 7, name: 'General Corrosion', waves: 18, from: 45, di: 0, cash: 72000, boss: 'king', hp: 9500, say: 'This is it. General Corrosion himself. He charges, he spits rust, he brings friends. We bring everything.', win: 'It is quiet. Somebody has put the kettle on the last furnace. The Lamp is still lit. Well done, everyone. Stand easy.' },
  { c: 4, map: 13, name: 'The crossing', waves: 14, from: 20, di: 0, cash: 7000, add: { 1: 'digger 3 2 1', 4: 'digger 6 1.4 3', 7: 'digger 10 1 2', 10: 'fizzer 8 1 4', 13: 'digger 16 .8 3' }, say: 'These ones dig. They go under your guns and come up behind. Cover the whole road, and mind the trains.', win: 'Crossing held. The 4.15 was only six beetles late.' },
  { c: 4, map: 12, name: 'Mind the gap', waves: 14, from: 25, di: 0, cash: 11000, add: { 2: 'fizzer 6 1.2 2', 5: 'fizzer 14 .7 3', 9: 'warden 3 2 2', 12: 'fizzer 24 .5 2' }, say: 'Two bridges, and we have the handles. Tap a bridge to open it. Whoever is on it at the time gets a bath.', win: 'They cannot swim. We did wonder.' },
  { c: 4, map: 14, name: 'The Auger', waves: 15, from: 29, di: 0, cash: 21000, boss: 'auger', hp: 3400, add: { 3: 'digger 12 1 2', 8: 'warden 4 2 3', 11: 'digger 24 .6 2' }, say: 'The biggest digger of the lot is under the powder works. Tap a barrel when it comes up beside one. Then cover your ears.', win: 'The Auger is a corkscrew now. The cook has asked for it.' },
  { c: 5, map: 15, name: 'Lamps on hats', waves: 15, from: 33, di: 0, cash: 31000, mods: ['fog'], add: { 2: 'warden 3 2 1', 6: 'digger 20 .7 2', 10: 'warden 8 1.4 2' }, say: 'It is dark, it is damp, and the wagons still run by themselves. Stay off the rails.', win: 'First gallery clear. The canary has been promoted.' },
  { c: 5, map: 4, name: 'Cold air', waves: 15, from: 37, di: 0, cash: 38000, mods: ['drill'], add: { 3: 'fizzer 30 .4 2', 7: 'digger 30 .5 2', 11: 'warden 12 1 2' }, say: 'Something flies out of the air shaft up here every night. We hold the ridge until it does.', win: 'We saw it. It has wings like a burnt curtain, and it saw us too.' },
  { c: 5, map: 6, name: 'Ash Moth', waves: 16, from: 40, di: 0, cash: 52000, boss: 'moth', hp: 8000, mods: ['wings'], add: { 4: 'hornet 40 .3 2', 9: 'warden 12 1 2' }, say: 'She flies, so mines, mortars and flames will not touch her. Rifles, snipers, rockets and aircraft will. And she comes to light, so she is coming here.', win: 'She went for the Lamp and got the searchlight. Oil is running again.' },
  { c: 6, map: 8, name: 'Green water', waves: 16, from: 43, di: 0, cash: 58000, mods: ['lean'], add: { 2: 'digger 40 .4 2', 6: 'warden 14 1 2', 12: 'fizzer 60 .25 2' }, say: 'The harbour has gone green overnight. Supplies are stuck on the wrong side of it. Make do.', win: 'Harbour open. The ducks are filing a complaint.' },
  { c: 6, map: 15, name: 'The long gallery', waves: 17, from: 46, di: 0, cash: 72000, mods: ['powder'], add: { 3: 'digger 50 .3 2', 8: 'warden 20 .8 2', 13: 'fizzer 80 .2 2' }, say: 'The last gallery before the palace. We carried down the good powder for this one.', win: 'There is a door at the end, forty feet high. Somebody has polished the handle.' },
  { c: 6, map: 16, name: 'Queen Verdigris', waves: 18, from: 48, di: 0, cash: 86000, boss: 'queen', hp: 14000, add: { 5: 'digger 60 .3 2', 10: 'warden 24 .7 2', 14: 'fizzer 90 .2 2' }, say: 'The Queen herself. Her guards shield whoever walks beside them, so break the guards first. Bridges, barrels, everything. For the Lamp.', win: 'The Queen has agreed to a scrubbing. There is a second lamp down here, and it is lit now too. Home, everyone.' },
];
// what a mission needs to start
const missionX = i => { const m = MISSIONS[i]; return { camp: i, mods: m.mods, plan: { waves: m.waves, from: m.from, boss: m.boss, hp: m.hp, cash: m.cash, add: m.add } } };

// Defences. Each has a base and three upgrade paths of five steps, written "name|what it does|cost|changes".
// One path can go to step 5, a second stops at step 2, and the third stays shut.
// Changes: a+2 adds, a*.8 multiplies, a=x sets, a bare word switches something on.
// eye: spots Sneaks. metal: hurts Ironbacks. soft: blasts hurt Mudbacks. live: sparks hurt Sparkbugs. air: reaches Hornets.
const TOWERS = {
  rifle: { name: 'Rifleman', key: 'Q', rank: 1, cost: 190, rad: .36, does: 'Cheap and steady. Each shot goes through two.', base: { dmg: 1, cd: .9, r: 2.4, pierce: 2, multi: 1, v: 13, air: 1 }, up: [[
    'Longer rounds|Goes through 2 more|130|pierce+2', 'Steel core|Goes through 3 more|230|pierce+3', 'Armour piercing|2 more damage, hurts Ironbacks|750|dmg+2 metal', 'Heavy calibre|8 damage, through 6 more|3200|dmg+5 pierce+6', 'One-man army|30 damage, through 20 more|17000|dmg+22 pierce+20 r+.4'], [
    'Quick drill|Fires faster|110|cd*.82', 'Fast hands|Faster again|220|cd*.76', 'Light machine gun|Sprays rounds|1250|cd*.36 lmg', 'Heavy machine gun|Two barrels. Ability: Hold the trigger|4300|multi+1 cd*.75 abil=rage', 'Wall of lead|Four barrels, 3 damage|19000|multi+2 dmg+2 cd*.7'], [
    'Field glasses|Longer reach|100|r+.5', 'Night goggles|Spots Sneaks|190|eye r+.3', 'Grenade launcher|Rounds burst in a group|1300|splash+.8 cap+12 dmg+1 metal', 'Demolition|Bigger bursts, hurts Mudbacks|3600|splash+.35 dmg+3 soft cap+14', 'Bunker buster|Huge bursts that daze|16000|splash+.6 dmg+14 stun+.5 cap+40']] },
  nest: { name: 'Gun nest', key: 'W', rank: 1, cost: 290, rad: .4, does: 'Sandbags and barrels. Fires in eight directions.', base: { dmg: 1, cd: 1.15, r: 1.7, pierce: 1, multi: 8, v: 9 }, up: [[
    'More barrels|Twelve shots a turn|210|multi+4', 'Belt feed|Each shot goes through 2 more|300|pierce+2', 'Tungsten|2 damage, hurts Ironbacks|950|dmg+1 metal', 'Flak ring|5 damage, reaches Hornets|3600|dmg+3 air multi+4', 'Fortress guns|18 damage, through 8 more|18000|dmg+13 pierce+8 multi+4'], [
    'Oiled bearings|Fires faster|170|cd*.78', 'Water cooling|Faster again|290|cd*.72', 'Chain drive|Nearly twice as fast|1300|cd*.55', 'Bullet storm|Ability: Hold the trigger|4200|cd*.65 abil=rage', 'Lead hurricane|Never stops|17500|cd*.45 dmg+2'], [
    'Raised mount|Reaches further|140|r+.45', 'Searchlight|Spots Sneaks|260|eye r+.15', 'Hot tracers|Sets them burning|1100|burn+2', 'White heat|Burns much harder|3400|burn+8 pierce+1', 'Ring of fire|Burns through anything|15000|burn+45 metal r+.5']] },
  flame: { name: 'Flame trooper', key: 'E', rank: 1, cost: 380, rad: .38, does: 'A cone of fire. Short reach, hurts nearly anything.', base: { dmg: 1, cd: .8, r: 1.7, cap: 10, cone: .5, metal: 1, soft: 1, live: 1 }, up: [[
    'Hotter fuel|1 more damage|300|dmg+1', 'Sticky fuel|Keeps burning for 3 seconds|420|burn+2', 'Blue flame|4 damage, burns harder|1500|dmg+2 burn+5', 'Dragon|10 damage, double to vehicles|5200|dmg+6 bigdmg+1 burn+10', 'Volcano|45 damage, triple to vehicles|24000|dmg+35 bigdmg+1 burn+50'], [
    'Bigger tank|Reaches 8 more at once|220|cap+8', 'Pressure valve|Fires faster|300|cd*.75', 'Twin nozzle|Wider cone, 16 more|1200|cone+.5 cap+16 cd*.85', 'Ring burner|Burns all round|3900|cone+3 cap+20 dmg+2', 'Firestorm|Twice as fast, all round|17000|cd*.45 dmg+8 cap+60'], [
    'Long lance|Reaches further|190|r+.35', 'Signal flares|Spots Sneaks, reaches Hornets|320|eye air', 'Smoke screen|They slow down in it|1100|slow+.35 slowT+1', 'Choking fog|Slower, for longer|3000|slow+.2 slowT+1.5 r+.3', 'Total blackout|Even vehicles crawl|14000|big slow+.1 dmg+10 r+.4']] },
  foam: { name: 'Foam cannon', key: 'R', rank: 1, cost: 260, rad: .38, does: 'Riot foam. Slows a whole group down.', base: { dmg: 0, cd: 1.3, r: 2.4, splash: .8, slow: .4, slowT: 2, cap: 10, air: 1, metal: 1, soft: 1, live: 1 }, up: [[
    'Bigger bubbles|Covers a bigger group|150|splash+.25 cap+10', 'Thick foam|Slows more, for longer|250|slow+.12 slowT+1', 'Foam slick|Leaves slippery foam on the road|850|puddle+4', 'Deep freeze|Ability: Freeze everything|3400|abil=freeze stun+.25', 'Ice age|Slows vehicles, freezes for longer|15000|big slow+.15 stun+.3 dmg+6 cap+30'], [
    'Caustic mix|Takes off a layer|230|dmg+1', 'Double pump|Fires faster|300|cd*.62', 'Acid|3 damage, eats through metal|1200|dmg+2 burn+2', 'Dissolver|8 damage, keeps burning|4000|dmg+5 burn+10', 'Universal solvent|40 damage, triple to vehicles|21000|dmg+30 bigdmg+2 burn+40'], [
    'Long hose|Reaches further|130|r+.5', 'Paint dye|Shows up Sneaks for everyone|280|eye reveal', 'Hardening foam|They take 1 extra damage|1400|mark+1', 'Quick-set|They take 3 extra|4200|mark+2 cd*.8', 'Concrete|They take 9 extra, vehicles too|18000|mark+6 big splash+.4 cap+30']] },
  mortar: { name: 'Mortar pit', key: 'T', rank: 1, cost: 520, rad: .42, does: 'Lobs shells a long way. Bursts in a group.', base: { dmg: 1, cd: 1.9, r: 4.6, splash: .9, cap: 18, metal: 1, blast: 1 }, up: [[
    'Bigger shells|Bigger burst|280|splash+.25 cap+14', 'High explosive|2 damage, hurts Mudbacks|450|dmg+1 soft', 'Shell shock|5 damage, dazes them|1600|dmg+3 stun+.35', 'The Big One|20 damage, double to vehicles|6000|dmg+15 splash+.35 cap+30 bigdmg+1', 'Earthquake|100 damage, dazes nearly all|28000|dmg+80 splash+.5 cap+80 stun+.4'], [
    'Drilled crew|Fires faster|250|cd*.76', 'Second tube|Faster again|400|cd*.7', 'Cluster shells|Scatters four shells|1700|cluster+4', 'Rolling barrage|Ability: Barrage|5400|cluster+2 cd*.75 abil=barrage pow+25', 'Artillery command|Ten shells, a huge barrage|23000|cluster+4 cd*.7 dmg+5 pow+150'], [
    'Range tables|Reaches much further|200|r+1.4', 'Flare shells|Spots Sneaks|300|eye', 'Fire shells|Sets the group burning|1300|burn+4', 'Scorched earth|Burns harder|3900|burn+14 splash+.2', 'Sea of fire|Burns nearly anything away|18000|burn+85 cap+40 splash+.3']] },
  sniper: { name: 'Mangle the sniper', key: 'Y', rank: 1, cost: 400, rad: .4, aim: 'strong', does: 'A cat with a rifle. Reaches the whole map, and every one is a different cat.', base: { dmg: 3, cd: 1.7, r: 99, air: 1, bounce: 0 }, up: [[
    'Full metal jacket|6 damage, hurts Ironbacks|320|dmg+3 metal', 'Hollow point|10 damage|700|dmg+4', 'Heavy rifle|25 damage|2200|dmg+15 soft live', 'Vehicle hunter|80 damage, dazes vehicles|6200|dmg+55 daze+.5', 'Nine lives|450 damage|30000|dmg+370 daze+.6'], [
    'Light sleeper|Fires faster|260|cd*.72', 'Cat reflexes|Faster again|420|cd*.7', 'Semi-automatic|More than twice as fast|2300|cd*.42', 'Automatic|Even faster|5200|cd*.55', 'Mad half hour|Never seems to stop|21000|cd*.4 dmg+12'], [
    'Night eyes|Spots Sneaks|240|eye', 'Trick shot|Bounces to 2 more|480|bounce+2', 'Pinball|Bounces to 5 more|1700|bounce+3 dmg+2', 'Head shot|Ability: Head shot|4400|abil=head pow+1200 bounce+2', 'Every last one|Bounces to 20, fierce head shot|18000|bounce+12 dmg+10 pow+9000']] },
  tank: { name: 'Tank', key: 'U', rank: 2, cost: 880, rad: .52, does: 'A turret that fires bursting shells.', base: { dmg: 2, cd: 1.35, r: 2.9, pierce: 1, multi: 1, splash: .7, cap: 12, v: 10, metal: 1, blast: 1, shell: 1 }, up: [[
    'Longer barrel|2 more damage|480|dmg+2', 'Sabot rounds|4 more, hurts Mudbacks|850|dmg+4 soft', 'Heavy tank|20 damage|3000|dmg+12 r+.3', 'Tank destroyer|60 damage, triple to vehicles|9000|dmg+40 bigdmg+2', 'Land battleship|250 damage|42000|dmg+190 splash+.3'], [
    'Autoloader|Fires faster|420|cd*.75', 'Hull gun|Fires two shells|900|multi+1', 'Twin cannon|Four shells|3200|multi+2', 'Blitz|Ability: Hold the trigger|8000|cd*.6 abil=rage dmg+2', 'Iron column|Twice as fast, 12 more damage|32000|cd*.5 dmg+12'], [
    'Wide shells|Bigger bursts|380|splash+.3 cap+10', 'Commander|Spots Sneaks, reaches Hornets|520|eye air r+.4', 'Incendiary|Sets them burning|2200|burn+6', 'Thermal shells|Burns hard, dazes|6800|burn+22 stun+.4', 'Doomsday shell|Vast bursts|30000|splash+1 cap+80 dmg+30 burn+60']] },
  mine: { name: 'Mine layer', key: 'I', rank: 3, cost: 720, rad: .4, does: 'Lays mines on the road nearby. They wait.', base: { dmg: 1, cd: 2.4, r: 2, charge: 5, life: 60, metal: 1, soft: 1, live: 1, eye: 1 }, up: [[
    'Bigger mines|Each stops 4 more|420|charge+4', 'Shrapnel|2 damage|650|dmg+1', 'Anti-tank mines|6 damage, double to vehicles|2600|dmg+4 bigdmg+1', 'Blast mines|Burst when used up|7000|splash+1 blow+30 charge+4', 'Super mines|Each one is a small disaster|34000|blow+500 dmg+20 splash+.6'], [
    'Quick hands|Lays faster|380|cd*.7', 'Two at a time|Lays two|800|multi+1', 'Mine factory|Lays much faster|2700|cd*.5', 'Carpet of mines|Ability: Minefield|7200|abil=field pow+20 cd*.75', 'Perimeter|Four at a time|27000|multi+2 dmg+5 charge+6'], [
    'Long throw|Reaches further|240|r+.7', 'Tar|Mined enemies slow down|500|slow+.35 slowT+1.5', 'Magnets|They take 1 extra damage|1900|mark+1', 'Buried deep|Mines last, and hit 5 harder|5200|life+120 dmg+4', 'No way through|Vehicles slow, 25 damage|24000|big slow+.2 dmg+18']] },
  tesla: { name: 'Tesla coil', key: 'O', rank: 4, cost: 520, rad: .38, does: 'Lightning jumps from one to the next.', base: { dmg: 1, cd: 1.05, r: 2.3, chain: 6, air: 1, metal: 1, soft: 1 }, up: [[
    'Extra windings|Jumps to 4 more|280|chain+4', 'High voltage|2 damage|480|dmg+1', 'Thunder|5 damage, jumps to 8 more|2000|dmg+3 chain+8', 'Storm|16 damage|6600|dmg+11 chain+6', 'Act of God|90 damage, jumps to 50|29000|dmg+74 chain+25'], [
    'Capacitors|Fires faster|260|cd*.78', 'Grounding rods|Hurts Sparkbugs|350|live', 'Overload|Twice as fast|1900|cd*.52', 'Pulse|Ability: Shockwave|5200|abil=emp cd*.75', 'Power station|Constant lightning|22000|cd*.4 dmg+6'], [
    'Taller mast|Reaches further|200|r+.5', 'Ion trail|Spots Sneaks|320|eye', 'Static cling|They slow down|1300|slow+.35 slowT+1.2', 'Paralysis|Often stops them dead|4100|stun+.35', 'Blackout|Slows vehicles too|18000|big stun+.3 dmg+12']] },
  plane: { name: 'Fighter plane', key: 'A', rank: 5, cost: 1050, rad: .55, does: 'Circles the whole battlefield, firing as it goes.', base: { dmg: 1, cd: .5, r: 2.2, pierce: 3, multi: 4, v: 11, air: 1, spd: 3.4, eye: 0 }, up: [[
    'Wing guns|Two more guns|450|multi+2', 'Belted ammo|Goes through 4 more|650|pierce+4', 'Cannon|4 damage, hurts Ironbacks|2600|dmg+3 metal', 'Ace pilot|12 damage, much faster|8500|dmg+8 cd*.6', 'Sky king|50 damage|38000|dmg+38 multi+4'], [
    'Bomb rack|Drops bombs too|600|bomb+3', 'Heavy bombs|Bombs hit 5 harder|900|bomb+5', 'Bomber|Two at a time, 25 damage|3600|bomb+17 bombs+1', 'Carpet bomber|Ability: Air strike|10500|bomb+40 abil=strike pow+200', 'Flying fortress|Four at a time, 300 damage|45000|bomb+235 bombs+2 pow+2500'], [
    'Better engine|Flies faster|300|spd*1.3', 'Spy camera|Spots Sneaks|400|eye', 'Spy plane|Shows Sneaks to everyone|1800|reveal pierce+4', 'Guided rounds|Wider fire, 5 damage|5500|multi+4 dmg+4', 'Stealth wing|Twice as fast, 20 more damage|25000|cd*.5 dmg+20 metal']] },
  heli: { name: 'Helicopter', key: 'S', rank: 6, cost: 1300, rad: .55, does: 'Chases the front of the column with twin guns.', base: { dmg: 1, cd: .42, r: 2.4, pierce: 3, multi: 2, v: 13, air: 1, spd: 2.6 }, up: [[
    'Quad guns|Four guns|800|multi+2', 'Long belts|Goes through 3 more|650|pierce+3', 'Gunship|3 damage, faster|3400|dmg+2 cd*.7 metal', 'Apache|Fires rockets as well|13000|rocket+2 dmg+4', 'Death from above|Twice as fast, 25 damage|46000|cd*.5 dmg+18 rocket+4'], [
    'Turbo rotor|Flies faster|300|spd*1.5', 'Infrared|Spots Sneaks|420|eye', 'Downdraught|Blows them back|2600|gust+1.3', 'Heavy lift|Drops supplies. Ability: Supply drop|7000|abil=drop pow+1200', 'Sky crane|Blows vehicles back too|24000|big gust+1 dmg+12 pow+2500'], [
    'Hot rounds|1 more damage|500|dmg+1', 'Fuel drops|Sets them burning|900|burn+3', 'Rocket pods|Fires two rockets|3200|rocket+2', 'Hellfire|Rockets hit far harder|9500|rdmg+35', 'Raid|Six rockets, ruinous|40000|rocket+4 rdmg+200']] },
  depot: { name: 'Supply depot', key: 'D', rank: 7, cost: 1000, rad: .52, idle: 1, does: 'Pays out tokens during every wave.', base: { pay: 80, r: .9 }, up: [[
    'More crates|50 more a wave|500|pay+50', 'Fork-lift|90 more a wave|850|pay+90', 'Rail link|320 more a wave|2900|pay+320', 'War bonds|1000 more a wave|9000|pay+1000', 'Arsenal of plenty|4500 more a wave|42000|pay+4500'], [
    'Good paperwork|Selling gives back more|220|sell+.08', 'War chest|4% interest each wave, up to 300|700|rate+.04', 'Quartermaster|Everything costs 5% less|2200|cheap+.05', 'Black market|Ability: Supply drop|6000|abil=drop pow+3000', 'War economy|All 10% cheaper, vast drops|26000|cheap+.05 pow+9000'], [
    'Field kitchen|One life back a wave|400|heal+1', 'Medics|3 lives back a wave|900|heal+2', 'Field hospital|8 lives, and past the limit|3200|heal+5 over', 'Morale|Depot also speeds up neighbours|5500|boost+.15 r+1', 'Home front|25 lives a wave|20000|heal+17 boost+.15']] },
  rocket: { name: 'Rocket battery', key: 'F', rank: 8, cost: 1200, rad: .5, does: 'Homing rockets, each to its own target.', base: { dmg: 2, cd: 2.1, r: 3.6, multi: 3, splash: .6, cap: 8, v: 6, air: 1, metal: 1, blast: 1 }, up: [[
    'Warheads|2 more damage|600|dmg+2', 'Shaped charge|4 more, hurts Mudbacks|1000|dmg+4 soft', 'Anti-armour|25 damage|4200|dmg+17 bigdmg+1', 'Cruise missiles|100 damage|13000|dmg+75 splash+.3', 'Ballistic missile|600 damage, vast burst|55000|dmg+500 splash+1 cap+80'], [
    'More tubes|Two more rockets|650|multi+2', 'Fast reload|Fires faster|850|cd*.7', 'Salvo|Ten rockets|3800|multi+5', 'Saturation|Ability: Barrage|11000|cd*.6 multi+4 abil=barrage pow+90', 'Rocket storm|Thirty rockets|44000|multi+16 pow+600 dmg+6'], [
    'Boosters|Reaches further|350|r+1 v+2', 'Radar guidance|Spots Sneaks|500|eye', 'Napalm|Sets the group burning|2400|burn+6', 'Anti-air screen|Rockets daze|6000|stun+.5 cap+10', 'Star wars|Reaches everywhere, 30 more damage|30000|r+90 dmg+30 burn+30']] },
  radio: { name: 'Command post', key: 'G', rank: 9, cost: 950, rad: .5, aura: 1, does: 'Units near it fire faster.', base: { r: 2, boost: .12 }, up: [[
    'Field telephone|Wider area|350|r+.5', 'Drums and bugles|A quarter faster in all|800|boost+.13', 'Officer corps|1 more damage nearby|2800|plus+1', 'War room|Ability: All guns|9500|boost+.15 plus+1 abil=stim', 'High command|5 more damage, half as fast again|38000|plus+3 boost+.2 r+.8'], [
    'Radar|Units nearby spot Sneaks|500|seer', 'Spotter tower|Units nearby reach further|500|far+.12', 'Engineers|Units nearby can hurt anything|1700|all', 'Contracts|Upgrades nearby cost 20% less|3500|off+.2', 'Pentagon Street|Further, and 3 more damage|22000|far+.15 plus+3 r+1'], [
    'Guard post|Has its own gun|300|gun+1', 'Machine gun|A better one|600|gun+2', 'Flak tower|A much better one|2600|gun+6', 'Gun tower|Damage 25|7500|gun+16', 'Citadel|Damage 150|30000|gun+125']] },
  drone: { name: 'Drone operator', key: 'J', rank: 5, cost: 640, rad: .38, act: 'heli', does: 'Stays put and sends out drones. They hunt near him.', base: { dmg: 1, cd: .5, r: 2, pierce: 2, multi: 1, v: 12, air: 1, spd: 3.2, leash: 4 }, up: [[
    'Second drone|Two at a time|350|multi+1', 'Hollow points|2 damage|480|dmg+1', 'Swarm|Four drones, hurts Ironbacks|2100|multi+2 metal', 'Hunter swarm|Five drones, 8 damage|7500|multi+1 dmg+6', 'Locusts|Eight drones, 34 damage|34000|multi+3 dmg+26'], [
    'Longer signal|They fly further, and faster|250|leash+2 spd+.6', 'Heat camera|Spots Sneaks|380|eye', 'Paint the target|What they hit takes 2 extra|1800|mark+2', 'Jammer|Slows them. Ability: Shockwave|5200|slow+.35 slowT+1.5 abil=emp', 'Eye in the sky|Hunts everywhere, they take 8 extra|23000|leash+90 mark+6 big reveal'], [
    'Grenade drop|Drops grenades too|420|bomb+4', 'Bigger payload|Grenades hit 8 harder|700|bomb+8', 'Kamikaze|One dives at a target|2800|rocket+1 rdmg+10', 'Bomb run|Two at a time, far harder|9000|bomb+50 bombs+1 rocket+1', 'Rain of fire|Four at a time, ruinous|38000|bomb+240 bombs+2 rocket+2 rdmg+150']] },
  ftank: { name: 'Flame tank', key: 'H', rank: 8, cost: 1150, rad: .52, act: 'flame', does: 'A tank that breathes fire. Hurts nearly anything on the ground.', base: { dmg: 3, cd: .8, r: 2.1, cap: 16, cone: .45, burn: 1, metal: 1, soft: 1, live: 1 }, up: [[
    'Hotter mix|7 damage|600|dmg+4', 'Thick oil|Burns much harder|950|burn+6', 'Salamander|18 damage, double to vehicles|3600|dmg+11 bigdmg+1', 'Furnace|60 damage|11000|dmg+42 burn+30', 'Sun on tracks|260 damage, triple to vehicles|46000|dmg+200 bigdmg+1 burn+150'], [
    'Pressure pump|Fires faster|450|cd*.75', 'Wide nozzle|Wider, and 14 more at once|800|cone+.35 cap+14', 'Twin throwers|Much faster|3000|cd*.6 cap+10', 'Fire sweep|Burns all round. Ability: Hold the trigger|9000|cone+3 cap+30 abil=rage', 'Ring of the sun|Twice as fast, 14 more damage|36000|cd*.5 dmg+14 cap+60'], [
    'Long nozzle|Reaches further|380|r+.5', 'Flare rack|Spots Sneaks, reaches Hornets|600|eye air', 'Burning road|Leaves fire on the ground|2600|scorch+5', 'Wall of fire|Hotter ground, and it slows them|8000|scorch+25 slow+.2 slowT+1', 'Nobody passes|Vehicles crawl through the blaze|34000|scorch+170 big slow+.15 r+.5']] },
  sub: { name: 'Submarine', key: 'K', rank: 3, cost: 780, rad: .45, sea: 1, act: 'rocket', does: 'Only for maps with deep water. Torpedoes that find their own way, even on land.', base: { dmg: 3, cd: 2, r: 4.6, multi: 2, splash: .7, cap: 10, v: 5, metal: 1, blast: 1 }, up: [[
    'Bigger warheads|7 damage|520|dmg+4', 'Shaped charge|13 damage, hurts Mudbacks|900|dmg+6 soft', 'Heavy torpedo|35 damage, double to vehicles|3900|dmg+22 bigdmg+1', 'Deep hammer|140 damage|12000|dmg+105 splash+.2', 'Leviathan|700 damage, vast burst|50000|dmg+560 splash+1 cap+80'], [
    'Crew drill|Fires faster|420|cd*.75', 'More tubes|Two more torpedoes|800|multi+2', 'Wolf pack|Eight torpedoes|3400|multi+4 cd*.8', 'Silent running|Faster. Ability: Barrage|10000|cd*.6 abil=barrage pow+100', 'Never surfaces|Eighteen torpedoes|40000|multi+10 dmg+10 pow+700'], [
    'Periscope|Reaches further|320|r+1.2', 'Sonar|Spots Sneaks|450|eye', 'Missile hatch|Reaches Hornets, sets them burning|2400|air burn+6', 'Depth charges|Dazes a bigger group|6000|stun+.4 cap+12', 'First strike|Reaches everywhere, 40 more damage|32000|r+90 dmg+40 burn+40']] },
  // Heroes. One a battle. They go up a level every two waves, and learn a second ability at 12.
  dot: { name: 'Sergeant Dot', key: 'Z', rank: 1, cost: 560, rad: .38, hero: 1, does: 'Grenades. Good at everything, and says so.', base: { dmg: 1, cd: 1.15, r: 2.6, pierce: 1, multi: 1, splash: .6, cap: 8, v: 9, air: 1, eye: 1, metal: 1, soft: 1, shell: 1 }, up: [[], [], []] },
  fuse: { name: 'Corporal Fuse', key: 'Z', rank: 3, cost: 700, rad: .4, hero: 1, act: 'mortar', does: 'Bombs, thrown a long way. Best against crowds and vehicles.', base: { dmg: 2, cd: 1.8, r: 3.9, splash: 1, cap: 16, metal: 1, blast: 1, eye: 1, bigdmg: .5 }, up: [[], [], []] },
  tonic: { name: 'Doctor Tonic', key: 'Z', rank: 5, cost: 650, rad: .38, hero: 1, act: 'rifle', does: 'Her darts slow them and make them easier to hurt. Heals a life every wave.', base: { dmg: 1, cd: .8, r: 2.7, pierce: 2, multi: 1, v: 12, air: 1, eye: 1, metal: 1, slow: .25, slowT: 1.5, mark: 1, heal: 1 }, up: [[], [], []] },
  cog: { name: 'Engineer Cog', key: 'Z', rank: 7, cost: 750, rad: .38, hero: 1, act: 'tesla', aid: 1, does: 'Lightning wrench. Units beside him fire faster.', base: { dmg: 1, cd: 1.1, r: 2.1, chain: 4, air: 1, metal: 1, soft: 1, eye: 1, boost: .1 }, up: [[], [], []] },
  swift: { name: 'Captain Swift', key: 'Z', rank: 10, cost: 900, rad: .4, hero: 1, act: 'heli', does: 'A jetpack and two pistols. Goes wherever the fighting is.', base: { dmg: 1, cd: .5, r: 2.2, pierce: 2, multi: 2, v: 13, air: 1, eye: 1, metal: 1, spd: 2.6 }, up: [[], [], []] },
};
const HEROES = ['dot', 'fuse', 'tonic', 'cog', 'swift'];
// Every sniper is a different cat. Their colours are in models.js, in the same order.
const CATS = ['Mangle', 'Socks', 'Snowball', 'Smoky', 'Patches', 'Biscuit', 'Cocoa', 'Bubblegum', 'Lavender', 'Minty', 'Midnight', 'Domino', 'Cloud', 'Tiger', 'Cherry', 'Copper', 'Galaxy', 'Goldie', 'Rusty', 'Boo', 'Nova'];
// What cats can wear. The first of each is nothing at all.
const HATS = ['Cap', 'Party hat', 'Wizard hat', 'Sailor cap', 'Top hat', 'Flower', 'Pirate hat', 'Chef hat', 'Headphones', 'Halo', 'Fried egg'];
const FITS = ['Nothing', 'Scarf', 'Cape', 'Bow tie', 'Star jumper', 'Life ring', 'Butterfly wings', 'Medal', 'Backpack'];
const FREECATS = 10; // coats everybody has from the start
const DEEPCATS = 18; // from here on, cats only turn up deep in endless battles
const PRIZES = [...CATS.slice(FREECATS, DEEPCATS).map((_, i) => 'c' + (i + FREECATS)), ...HATS.slice(1).map((_, i) => 'h' + (i + 1)), ...FITS.slice(1).map((_, i) => 'f' + (i + 1))];
const UNITS = ['rifle', 'nest', 'flame', 'foam', 'mortar', 'sniper', 'tank', 'mine', 'tesla', 'plane', 'heli', 'depot', 'rocket', 'radio', 'drone', 'ftank', 'sub'];
for (const k of UNITS) TOWERS[k].up = TOWERS[k].up.map(p => p.map(u => { const [name, does, cost, eff] = u.split('|'); return { name, does, cost: +cost, eff } }));
// What a hero learns at each level, to 20.
const HERO_LEVELS = { dot: { 2: ['Longer reach', 'r+.3'], 3: ['Bigger bang', 'splash+.2 cap+6'], 4: ['Ability: Everybody out', 'abil=out'], 5: ['Throws faster', 'cd*.75'], 6: ['2 damage', 'dmg+1'], 7: ['Bigger bang', 'splash+.2 cap+10'], 8: ['Two grenades', 'multi+1'], 9: ['Throws faster', 'cd*.75'], 10: ['Stronger Everybody out', 'dmg+2'], 11: ['6 damage', 'dmg+2'], 12: ['Ability: All guns', 'abil2=stim r+.5'], 13: ['Three grenades', 'multi+1'], 14: ['Throws faster', 'cd*.7'], 15: ['12 damage', 'dmg+6'], 16: ['Everybody out hits vehicles hard', 'bigdmg+1'], 17: ['Dazes them', 'stun+.4'], 18: ['25 damage', 'dmg+13'], 19: ['Throws faster', 'cd*.7'], 20: ['Field Marshal: 60 damage', 'dmg+35 splash+.4'] },
  fuse: { 2: ['Bigger bang', 'splash+.15 cap+6'], 3: ['Longer throw', 'r+.5'], 4: ['Ability: Minefield', 'abil=field pow+14 charge=6 life=60'], 5: ['Throws faster', 'cd*.75'], 6: ['4 damage', 'dmg+2'], 7: ['Two bombs', 'cluster+2'], 8: ['Hurts Mudbacks', 'soft live'], 9: ['Throws faster', 'cd*.75'], 10: ['9 damage', 'dmg+5'], 11: ['Dazes them', 'stun+.3'], 12: ['Ability: Barrage', 'abil2=barrage pow+20'], 13: ['Three bombs', 'cluster+1'], 14: ['Double to vehicles', 'bigdmg+.5'], 15: ['20 damage', 'dmg+11'], 16: ['Bigger bang', 'splash+.3 cap+20'], 17: ['Throws faster', 'cd*.7'], 18: ['45 damage', 'dmg+25'], 19: ['Four bombs', 'cluster+1'], 20: ['Master of works: 100 damage', 'dmg+55 bigdmg+1'] },
  tonic: { 2: ['Longer reach', 'r+.3'], 3: ['Goes through 2 more', 'pierce+2'], 4: ['Ability: Second wind', 'abil=cure pow+15'], 5: ['Two lives a wave', 'heal+1'], 6: ['2 damage', 'dmg+1'], 7: ['Fires faster', 'cd*.75'], 8: ['Hurts anything', 'live soft'], 9: ['They take 1 more', 'mark+1'], 10: ['Two darts', 'multi+1'], 11: ['Slows more', 'slow+.15 slowT+1'], 12: ['Ability: Freeze', 'abil2=freeze'], 13: ['Three lives a wave', 'heal+1'], 14: ['They take 2 more', 'mark+2'], 15: ['6 damage', 'dmg+4'], 16: ['Vehicles too', 'big pow+25'], 17: ['Three darts', 'multi+1'], 18: ['They take 4 more', 'mark+4'], 19: ['Fires faster', 'cd*.6'], 20: ['Surgeon General: 25 damage', 'dmg+19 heal+5'] },
  cog: { 2: ['Jumps to 2 more', 'chain+2'], 3: ['Longer reach', 'r+.3'], 4: ['Ability: Shockwave', 'abil=emp'], 5: ['Neighbours faster still', 'boost+.05'], 6: ['2 damage', 'dmg+1'], 7: ['Hurts Sparkbugs', 'live'], 8: ['Jumps to 4 more', 'chain+4'], 9: ['Zaps faster', 'cd*.7'], 10: ['5 damage', 'dmg+3'], 11: ['Neighbours faster still', 'boost+.07'], 12: ['Ability: Overtime', 'abil2=over'], 13: ['Longer reach', 'r+.5'], 14: ['Stuns some', 'stun+.25'], 15: ['12 damage', 'dmg+7'], 16: ['Jumps to 10 more', 'chain+10'], 17: ['Zaps faster', 'cd*.7'], 18: ['30 damage', 'dmg+18'], 19: ['Neighbours faster still', 'boost+.1'], 20: ['Chief of works: 70 damage', 'dmg+40 chain+10'] },
  swift: { 2: ['Flies faster', 'spd+.6'], 3: ['Goes through 2 more', 'pierce+2'], 4: ['Ability: Air strike', 'abil=strike pow+25'], 5: ['Fires faster', 'cd*.75'], 6: ['2 damage', 'dmg+1'], 7: ['Longer reach', 'r+.3'], 8: ['Fires a rocket too', 'rocket+1'], 9: ['Hurts anything', 'soft live'], 10: ['4 damage', 'dmg+2'], 11: ['Fires faster', 'cd*.75'], 12: ['Ability: Gale', 'abil2=gale'], 13: ['Two rockets', 'rocket+1'], 14: ['Hits vehicles harder', 'bigdmg+.5'], 15: ['9 damage', 'dmg+5 pow+150'], 16: ['Rockets hit harder', 'rdmg+30'], 17: ['Goes through 4 more', 'pierce+4'], 18: ['20 damage', 'dmg+11'], 19: ['Four rockets', 'rocket+2'], 20: ['Air Marshal: 40 damage', 'dmg+20 rdmg+60 pow+600'] },
};
// Three times on the way up a hero may choose one of two things: at level 3, 8 (a new power) and 15.
const PICK_AT = [3, 8, 15], HERO_PICKS = {
  dot: [[['Good arm', 'Throws much further', 'r+.7'], ['Quick hands', 'Throws a fifth faster', 'cd*.8']], [['Hold the line', 'Power: nothing gets past the Lamp for 6 seconds', 'abil3=shield'], ['Double pay', 'Power: every shell pays three times over for 12 seconds', 'abil3=rich']], [['Whole box', 'Two more grenades', 'multi+2'], ['Tank buster', 'Far harder on vehicles', 'bigdmg+2']]],
  fuse: [[['Wider blast', 'Bursts a bigger group', 'splash+.25 cap+10'], ['Hot powder', 'Sets them burning', 'burn+4']], [['Mark them', 'Power: everything on the road takes far more damage for 8 seconds', 'abil3=paint'], ['Hold the line', 'Power: nothing gets past the Lamp for 6 seconds', 'abil3=shield']], [['Double charge', '20 more damage', 'dmg+20'], ['Short fuse', 'Throws a third faster, and dazes more', 'cd*.7 stun+.25']]],
  tonic: [[['House calls', 'Two more lives a wave', 'heal+2'], ['Long needles', 'Darts go through 3 more', 'pierce+3']], [['Hold the line', 'Power: nothing gets past the Lamp for 6 seconds', 'abil3=shield'], ['Mark them', 'Power: everything on the road takes far more damage for 8 seconds', 'abil3=paint']], [['Strong stuff', 'They take 4 more damage', 'mark+4'], ['Two bags', 'Two more darts at once', 'multi+2']]],
  cog: [[['Oil can', 'Units beside him fire faster still', 'boost+.06'], ['Loose wires', 'Lightning jumps to 5 more', 'chain+5']], [['Double pay', 'Power: every shell pays three times over for 12 seconds', 'abil3=rich'], ['Hold the line', 'Power: nothing gets past the Lamp for 6 seconds', 'abil3=shield']], [['Works manager', 'Units beside him fire much faster', 'boost+.14'], ['Big battery', '25 more damage', 'dmg+25']]],
  swift: [[['Afterburner', 'Flies far faster', 'spd+1.4'], ['Long barrels', 'Shots go through 3 more', 'pierce+3']], [['Mark them', 'Power: everything on the road takes far more damage for 8 seconds', 'abil3=paint'], ['Double pay', 'Power: every shell pays three times over for 12 seconds', 'abil3=rich']], [['Rocket belt', 'Two more rockets', 'rocket+2'], ['Third pistol', 'One more shot, a quarter faster', 'multi+1 cd*.75']]],
};
// Lasting help, one every ten waves past 80. They add up.
const BOONS = {
  powder: { name: 'Better powder', does: 'Everything of yours hits 15% harder' }, drill: { name: 'Night drill', does: 'Everything of yours fires 10% faster' }, acid: { name: 'Rust remover', does: 'Vehicles and bosses are 12% weaker' }, lamp: { name: 'Spare Lamp', does: '75 more lives, now and at most' }, purse: { name: 'War loan', does: '40,000 tokens now, and 4,000 more every wave' }, quick: { name: 'Fresh batteries', does: 'Abilities, Artillery and Fall back are ready 20% sooner' }, reach: { name: 'Long glasses', does: 'Everything of yours reaches 8% further' }, mud: { name: 'Mud on the road', does: 'All of them walk 6% slower' },
};
// Things you keep for good, for reaching a wave in any endless battle. c: a cat, p: a coat of paint for the army
const DEEP = [[90, 'c18'], [100, 'p1'], [110, 'c19'], [120, 'p2'], [130, 'c20'], [140, 'p3'], [150, 'p4']];
const PAINTS = [{ name: 'Standard issue' }, { name: 'Gold', u: ['#f2c14a', '#b07f1e', '#e0a62c'] }, { name: 'Verdigris', u: ['#4fb8a0', '#23695c', '#3a9a86'] }, { name: 'Midnight', u: ['#39406e', '#1b1f3e', '#5a63a8'] }, { name: 'Rainbow', u: null }];
// Giants: three finished units of one kind become one.
const BIG = ['', 'Giant', 'Colossal'];

const ABILS = {
  shield: { name: 'Hold the line', cool: 90, does: 'Nothing gets past the Lamp for 6 seconds. Bosses still do' }, rich: { name: 'Double pay', cool: 80, does: 'Every shell pays three times over for 12 seconds' }, paint: { name: 'Mark them', cool: 65, does: 'Everything on the road takes far more damage for 8 seconds' },
  rage: { name: 'Hold the trigger', cool: 50, does: 'This unit fires four times as fast for 8 seconds' }, freeze: { name: 'Freeze', cool: 60, does: 'Stops everything for 4 seconds, and slows vehicles' }, barrage: { name: 'Barrage', cool: 55, does: 'Shells rain down on the leaders' }, head: { name: 'Head shot', cool: 45, does: 'One terrible shot at the strongest' }, field: { name: 'Minefield', cool: 60, does: 'Mines all along the road' }, emp: { name: 'Shockwave', cool: 50, does: 'Stuns all, unmasks Sneaks, hits for 20' }, strike: { name: 'Air strike', cool: 60, does: 'Bombers hit every enemy' }, drop: { name: 'Supply drop', cool: 70, does: 'Tokens from the sky' }, stim: { name: 'All guns', cool: 70, does: 'Every unit fires twice as fast for 10 seconds' }, cure: { name: 'Second wind', cool: 75, does: 'Gives lives back' }, over: { name: 'Overtime', cool: 80, does: 'Every other ability is ready again' }, gale: { name: 'Gale', cool: 60, does: 'Blows all of them back down the road' }, out: { name: 'Everybody out', cool: 45, does: 'Dot clears the field of small ones' },
};

// The Rust: beetles that eat metal. They wear one shell on top of another, and `in` is what is underneath.
const FOES = {
  grub: { name: 'Grub', hp: 1, sp: 1, size: .26, note: 'What is left when all the shells are off. Soft and hungry.' },
  tick: { name: 'Tick', hp: 1, sp: 1.2, in: ['grub'], size: .27, note: 'A Grub in its first shell. Blue, and proud of it.' },
  weevil: { name: 'Weevil', hp: 1, sp: 1.4, in: ['tick'], size: .285, note: 'Three shells deep, with a drill for a nose.' },
  hopper: { name: 'Hopper', hp: 1, sp: 1.85, in: ['weevil'], size: .3, note: 'Red, long in the leg and quick.' },
  skitter: { name: 'Skitter', hp: 1, sp: 2.45, in: ['hopper'], size: .3, note: 'Yellow. Gone if you blink.' },
  mudback: { name: 'Mudback', hp: 1, sp: 1.5, in: ['skitter', 'skitter'], size: .34, padded: 1, note: 'Caked in wet clay, so blasts do nothing. Two Skitters inside.' },
  sparkbug: { name: 'Sparkbug', hp: 1, sp: 1.6, in: ['skitter', 'skitter'], size: .32, live: 1, noslow: 1, note: 'Full of lightning. Lightning and foam do nothing to it.' },
  ironback: { name: 'Ironback', hp: 1, sp: 1, in: ['mudback', 'sparkbug'], size: .34, metal: 1, note: 'Steel plate. Bullets bounce off; fire, blasts and lightning work.' },
  stag: { name: 'Stag', hp: 4, sp: 1.35, in: ['mudback', 'sparkbug'], size: .36, note: 'Big jaws, thick shell. Takes four hits.' },
  hornet: { name: 'Hornet', hp: 3, sp: 1.05, size: .3, fly: 1, pay: 3, note: 'Air force. Flies straight at the Lamp, over most ground weapons.' },
  mender: { name: 'Mender', hp: 6, sp: 1, in: ['hopper'], size: .32, heal: 1, pay: 3, note: 'Field medic. Puts new shells on those around it.' },
  fizzer: { name: 'Fizzer', hp: 5, sp: 1.3, in: ['weevil'], size: .33, gas: 1, pay: 3, note: 'Full of gas. It goes off when it breaks and stuns units right beside it, so shoot it from further away.' },
  digger: { name: 'Digger', hp: 8, sp: 1.05, in: ['stag'], size: .37, dig: 1, pay: 3, note: 'Goes under the road and comes up further on. Only mines and artillery reach it down there.' },
  warden: { name: 'Warden', hp: 16, sp: .95, in: ['stag'], size: .42, ward: 1, pay: 4, note: 'Holds a copper shield over the others. Shots at anything small beside it do half the damage. Break it first.' },
  goliath: { name: 'Goliath', hp: 12, sp: 1.5, in: ['stag', 'stag'], size: .4, note: 'Tough, quick, and there are two Stags inside.' },
  buggy: { name: 'Scrap buggy', hp: 170, sp: .85, in: ['goliath', 'goliath', 'goliath'], size: .58, big: 1, note: 'Bolted together out of things they ate. Carries three Goliaths.' },
  crusher: { name: 'Crusher', hp: 700, sp: .52, in: ['buggy', 'buggy', 'buggy'], size: .72, big: 1, note: 'A tank with a roller on the front. Three Buggies inside.' },
  crawler: { name: 'Land crawler', hp: 3600, sp: .36, in: ['crusher', 'crusher', 'crusher'], size: .9, big: 1, note: 'A furnace the size of a house, on tracks. Three Crushers inside.' },
  ram: { name: 'The Ram', hp: 1, sp: .36, size: .85, big: 1, boss: .9, charge: 1, pay: 200, note: 'Boss. Puts its head down and charges every few seconds.' },
  brood: { name: 'Mother Brood', hp: 1, sp: .32, size: .92, big: 1, boss: .9, lays: 'skitter', pay: 250, note: 'Boss. Drops Skitters behind her as she walks.' },
  volt: { name: 'Stormhorn', hp: 1, sp: .34, size: .9, big: 1, boss: .95, live: 1, tangle: 1, pay: 300, note: 'Boss. Its lightning knocks units out: tap one to wake it. Lightning cannot hurt it.' },
  auger: { name: 'The Auger', hp: 1, sp: .33, size: .9, big: 1, boss: .9, dig: 1, lays: 'digger', pay: 300, note: 'Boss. Dives under the road and comes up past your guns. Spread out, and save the artillery for when it is down.' },
  moth: { name: 'Ash Moth', hp: 1, sp: .15, size: .95, big: 1, boss: .8, fly: 1, lays: 'hornet', pay: 300, note: 'Boss. Flies the short way to the Lamp and brings Hornets. Only what can hit aircraft can hit her.' },
  queen: { name: 'Queen Verdigris', hp: 1, sp: .32, size: 1, big: 1, boss: 1, tangle: 1, ward: 1, lays: 'warden', pay: 400, note: 'The boss below. Calls Wardens, shields the small ones and turns units green until you tap them.' },
  king: { name: 'General Corrosion', hp: 1, sp: .33, size: 1, big: 1, boss: 1, tangle: 1, charge: 1, lays: 'stag', pay: 400, note: 'The last boss. Spits rust over units, charges when hurt, and brings Stags.' },
};
const WRAP = { grub: 'tick', tick: 'weevil', weevil: 'hopper', hopper: 'skitter' }, CHAIN = ['grub', 'tick', 'weevil', 'hopper', 'skitter'];
const LAYERS = {}; for (const k in FOES) LAYERS[k] = FOES[k].hp + (FOES[k].in || []).reduce((a, i) => a + LAYERS[i], 0); for (const k in FOES) if (FOES[k].boss) LAYERS[k] = 9999;

// Waves: "kind count gap start", separated by commas. ^ marks Sneaks (camouflaged), + marks Moulters, which grow their shells back.
function readWave(w) { return w.split(',').map(g => { const [k, n, gap, at] = g.split(' '); return { k: k.replace(/[\^+]/g, ''), sneak: k.includes('^'), darn: k.includes('+'), n: +n, gap: +gap, at: +at } }) }
const WAVES = `grub 14 .9 0|grub 24 .6 0|grub 18 .6 0,tick 6 .8 5|tick 16 .6 0,grub 14 .4 4|weevil 6 1 0,tick 18 .5 2|weevil 14 .7 0,grub 20 .3 4|hornet 5 1.1 0,tick 20 .4 1|hopper 6 .9 0,weevil 14 .5 2|weevil 28 .4 0|hopper 16 .6 0,hornet 7 .8 3
skitter 5 .9 0,weevil 20 .4 2|^weevil 10 .7 0,hopper 12 .5 3|skitter 12 .6 0,tick 40 .2 1|ironback 2 2 0,hopper 18 .5 2|mudback 6 .9 0,skitter 10 .5 4|sparkbug 6 .9 0,hopper 22 .35 2|+weevil 14 .7 0,skitter 18 .45 2|ironback 6 1.2 0,hornet 12 .6 3|mudback 12 .6 0,+hopper 14 .5 3|^skitter 14 .5 0,skitter 20 .3 5
stag 4 1.4 0,mudback 12 .5 2|ironback 12 .8 0,sparkbug 12 .6 4|skitter 60 .18 0|^sparkbug 8 .8 0,mender 4 1.8 0,hopper 40 .2 2|stag 14 .7 0,^+hopper 14 .4 3|mudback 28 .35 0,ironback 10 .8 3|goliath 3 2 0,stag 10 .7 2|^ironback 9 1 0,skitter 46 .18 2|stag 24 .5 0,mender 6 1.2 2|buggy 1 1 0,goliath 5 1.2 4
goliath 9 .9 0,+skitter 30 .3 3|stag 36 .35 0,hornet 30 .3 4|^goliath 6 1.2 0,mudback 44 .22 2|ironback 34 .4 0,goliath 8 .9 4|buggy 2 5 0,stag 28 .4 2|goliath 22 .55 0|skitter 110 .1 0,buggy 2 6 3|^stag 28 .4 0,goliath 14 .7 4,mender 8 1 1|buggy 4 3.5 0,ironback 36 .35 2|buggy 3 4 0,goliath 14 .7 3
buggy 6 2.5 0,stag 40 .3 3|goliath 44 .35 0,hornet 50 .18 3|^goliath 20 .6 0,buggy 4 3 3|ironback 80 .17 0,buggy 6 2 4|crusher 1 1 0,buggy 5 3 4|goliath 70 .25 0|buggy 12 1.5 0|crusher 2 9 0,^goliath 24 .5 3|buggy 10 1.4 0,stag 100 .12 2|crusher 3 8 0,buggy 6 2.5 3
+goliath 24 .5 0,^ironback 40 .3 3|buggy 14 1.4 0|crusher 4 6 0,stag 60 .2 3|goliath 90 .2 0,mender 12 .8 0|crusher 5 5 0,buggy 8 2 3|^goliath 50 .3 0,crusher 3 6 6|buggy 24 .9 0|crusher 7 4 0,+goliath 30 .4 2|goliath 120 .15 0,hornet 90 .1 3|crawler 1 1 0,crusher 3 6 6
buggy 30 .8 0,^goliath 40 .3 4|crusher 9 3.4 0|ironback 150 .1 0,crusher 5 4 5|crawler 1 1 0,buggy 20 1 5|+goliath 100 .2 0,crusher 6 4 4|crusher 12 2.8 0|crawler 2 12 0,^goliath 60 .25 4|buggy 50 .5 0,crusher 6 4 6|goliath 200 .1 0|crawler 3 10 0,crusher 6 4 5
crusher 18 2.2 0|crawler 3 9 0,buggy 40 .6 4|^goliath 150 .14 0,crawler 2 9 5|crusher 24 1.8 0|crawler 5 7 0|buggy 90 .35 0,crawler 3 8 4|crawler 6 6 0,crusher 10 3 4|goliath 300 .08 0,crusher 16 2 3|crawler 8 5 0|crawler 8 4.5 0,crusher 16 2 5`.split(/[|\n]/).map(readWave);
// a few of the later kinds, mixed into the waves above
for (const [n, s] of Object.entries({ 26: 'digger 3 2 2', 29: 'fizzer 6 1.2 2', 32: 'digger 6 1.4 2', 35: 'warden 2 3 2', 38: 'fizzer 10 .8 4', 42: 'digger 14 .8 3', 46: 'warden 4 2 2', 52: 'digger 20 .6 3', 57: 'warden 8 1.4 3', 64: 'fizzer 40 .3 3', 71: 'digger 50 .4 3', 76: 'warden 20 .8 3' })) WAVES[n - 1].push(...readWave(s));
const BOSSES = ['ram', 'brood', 'volt', 'king', 'auger', 'moth', 'queen'];
// plan (missions, daily): { from, boss }. The boss comes with a wave from a little earlier.
function makeWave(n, total, boss = 'king', plan) {
  if (plan && plan.list) return readWave(plan.list[Math.min(n, plan.list.length) - 1]); // lessons bring their own
  const g = baseWave(n, total, boss, plan), more = plan && plan.add && plan.add[n]; return more ? [...g, ...readWave(more)] : g;
}
function baseWave(n, total, boss, plan) {
  const at = n + (plan ? plan.from - Math.round(Math.max(0, 5 - n) * plan.from / 11) : 0), // missions start gently
     lead = plan ? plan.boss : boss;
  if (n === total && lead) return [{ k: lead, n: 1, gap: 1, at: 5 }, ...WAVES[Math.min(at - 4 - (at > 70 ? 6 : 0), WAVES.length - 1)]];
  if (at <= WAVES.length) return WAVES[at - 1];
  const m = at - WAVES.length, g = [{ k: 'crawler', n: 6 + m * 2, gap: 5 / (1 + m * .15), at: 0 }, { k: 'crusher', n: 10 + m * 3, gap: 2, at: 2 }, { k: 'goliath', n: 60 + m * 8, gap: .2, at: 3, sneak: m % 2 === 0, darn: m % 3 === 0 }];
  if (m % 5 === 0) g.push({ k: BOSSES[(m / 5 - 1) % 7], n: 1 + (m / 20 | 0), gap: 9, at: 6 });
  return g;
}

// Maps nobody has seen before, made from a number. The same number always makes the same map.
const seeded = s => { s = (s >>> 0) % 2147483646 + 1; return () => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646 } };
const GEN_LOOK = { yard: ['crates', 'hut', 'barrel', 'sandbags'], grass: ['tree', 'bush', 'rock', 'tree'], desert: ['cactus', 'rock', 'wreck', 'hedgehog'], snow: ['pine', 'pine', 'rock', 'hedgehog'], city: ['ruin', 'wreck', 'lamp', 'sandbags'], jungle: ['palm', 'fern', 'rock', 'palm'], bunker: ['crates', 'barrel', 'boiler', 'crates'], foundry: ['ingots', 'boiler', 'barrel', 'hedgehog'], deep: ['crystal', 'rock', 'lamp', 'crystal'], copper: ['pillar', 'crystal', 'pillar', 'rock'] };
const GEN_A = ['Copper', 'Lonely', 'Whistling', 'Salt', 'Crooked', 'Empty', 'Tin', 'Windy', 'Broken', 'Silent', 'Upper', 'Lower', 'Old', 'Burnt'], GEN_B = ['Hill', 'Cross', 'Junction', 'Hollow', 'Post', 'Gate', 'Bend', 'Yard', 'Ridge', 'Corner', 'Field', 'Mill'];
const offRoad = (pts, x, y) => Math.min(...pts.slice(1).map((q, i) => { const a = pts[i], dx = q[0] - a[0], dy = q[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) }));
function strew(r, pts, theme, keep = () => true) { // scenery, mostly round the edge and never on the road
  const props = []; for (let i = 0; i < 300 && props.length < 8; i++) { const x = +(r() * 13).toFixed(1), y = +(r() * 8.4 - .2).toFixed(1), edge = x < .8 || x > 12.2 || y < .4 || y > 7.6; if ((edge || r() < .12) && offRoad(pts, x, y) > .95 && keep(x, y) && props.every(q => Math.hypot(q[1] - x, q[2] - y) > 1.4)) props.push([GEN_LOOK[theme][r() * GEN_LOOK[theme].length | 0], x, y]) }
  return props;
}
function randomMap(seed) {
  const r = seeded(seed), pick = a => a[r() * a.length | 0], X = [1, 3.4, 5.8, 8.2, 10.6, 12.6], Y = [.7, 3, 5.2, 7.4], theme = pick(Object.keys(GEN_LOOK)); let way;
  for (let go = 0; go < 4000 && !way; go++) { // a wander over a coarse grid that never crosses itself
    let x = 0, y = r() * 4 | 0; const seen = new Set([x + ',' + y]), w = [[x, y]], want = 12 + (r() * 5 | 0);
    while (w.length < want) { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < 6 && b < 4 && !seen.has(a + ',' + b)); if (!o.length) break; [x, y] = pick(o); seen.add(x + ',' + y); w.push([x, y]) }
    if (w.length === want && x > 1) { const run = w.reduce((n, p, i) => i > 1 && (p[0] - w[i - 1][0] !== w[i - 1][0] - w[i - 2][0] || p[1] - w[i - 1][1] !== w[i - 1][1] - w[i - 2][1]) ? n + 1 : n, 0); if (run >= 5) way = w }
  }
  const p = way.map(([a, b]) => [X[a], Y[b]]), pts = [[-1, p[0][1]], ...p].filter((q, i, a) => !(i && i < a.length - 1 && (a[i - 1][0] === q[0]) === (q[0] === a[i + 1][0]) && (a[i - 1][1] === q[1]) === (q[1] === a[i + 1][1]))), props = strew(r, pts, theme);
  return { name: pick(GEN_A) + ' ' + pick(GEN_B), theme, level: 'Unknown', bend: .5 + r() * .7, boss: pick(BOSSES), paths: [pts], props, seed, kegs: 2 };
}
// Maps drawn by a player. The whole map is a short code: look, boss, surprises, scenery number, the row it starts on, then
// one letter for each straight piece (which way, and how long), a check letter, and the name after a dash.
const A32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', OWN_LOOKS = Object.keys(GEN_LOOK), WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]], tally = s => A32[[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1021, 7) % 32];
const mapName = s => String(s ?? '').replace(/[^\p{L}\p{N} .']/gu, '').trim().slice(0, 18);
function roadFault(cells) { // what is wrong with a road, or nothing
  const at = new Set(cells.map(c => c + '')); if (!cells.length || cells[0][0] !== 0) return 'Start the road on the left edge.'; if (at.size < cells.length) return 'The road cannot cross itself.';
  for (let i = 0; i < cells.length; i++) { const [x, y] = cells[i]; if (x < 0 || y < 0 || x > 13 || y > 8 || x % 1 || y % 1) return 'The road has to stay on the field.'; for (const [a, b] of WAYS) { const j = cells.findIndex(c => c[0] === x + a && c[1] === y + b); if (j >= 0 && Math.abs(i - j) > 1) return 'Leave a gap between two bits of road.' } if (i && Math.abs(x - cells[i - 1][0]) + Math.abs(y - cells[i - 1][1]) !== 1) return 'The road has a hole in it.' }
  return cells.length < 14 ? 'Make the road a bit longer.' : '';
}
function packMap(m) { // { look, boss, kegs, train, seed, cells, name }
  let s = A32[m.look] + A32[m.boss] + A32[(m.kegs ? 1 : 0) + (m.train ? 2 : 0)] + A32[m.seed >> 5 & 31] + A32[m.seed & 31] + A32[m.cells[0][1]];
  for (let i = 1; i < m.cells.length;) { const w = (a, b) => WAYS.findIndex(q => q[0] === b[0] - a[0] && q[1] === b[1] - a[1]), d = w(m.cells[i - 1], m.cells[i]); let n = 1; while (n < 8 && i + n < m.cells.length && w(m.cells[i + n - 1], m.cells[i + n]) === d) n++; s += A32[d * 8 + n - 1]; i += n }
  return s + tally(s) + '-' + mapName(m.name).replace(/ /g, '_');
}
function unpackMap(code) { // gives nothing back if the code is not a good one
  const [raw, ...rest] = String(code ?? '').trim().split('-'), s = raw.toUpperCase().replace(/[^A-Z0-9]/g, ''), v = [...s].map(c => A32.indexOf(c)); if (s.length < 9 || s.length > 90 || v.includes(-1) || tally(s.slice(0, -1)) !== s[s.length - 1]) return null;
  const [look, boss, bits, a, b, y] = v; if (!OWN_LOOKS[look] || !BOSSES[boss] || y > 8) return null; const cells = [[0, y]]; for (const q of v.slice(6, -1)) for (let i = 0, [dx, dy] = WAYS[q >> 3]; i <= (q & 7); i++) { const c = cells[cells.length - 1]; cells.push([c[0] + dx, c[1] + dy]) }
  return roadFault(cells) ? null : { look, boss, kegs: bits & 1, train: bits >> 1 & 1, seed: a * 32 + b, cells, name: mapName(rest.join('-').replace(/_/g, ' ')) || 'Somewhere' };
}
function ownMap(code) {
  const m = unpackMap(code); if (!m) return null; const theme = OWN_LOOKS[m.look], c = m.cells, pts = [[-1, c[0][1]], ...c].filter((q, i, a) => !i || i === a.length - 1 || (q[0] - a[i - 1][0]) * (a[i + 1][1] - q[1]) !== (q[1] - a[i - 1][1]) * (a[i + 1][0] - q[0])), r = seeded(m.seed * 97 + 5);
  let train = null; if (m.train) { const end = c[c.length - 1], ok = []; for (let x = 1; x < 13; x++) if (Math.abs(x - end[0]) > 1 && c.some(q => q[0] === x) && !c.some((q, i) => i && q[0] === x && c[i - 1][0] === x)) ok.push(x); if (ok.length) train = { at: ok[r() * ok.length | 0] } }
  return { name: m.name, theme, level: 'Home made', bend: .7, boss: BOSSES[m.boss], paths: [pts], props: strew(r, pts, theme, x => !train || Math.abs(x - train.at) > 1), seed: tally(code) + raw(code), kegs: m.kegs ? 4 : 0, train };
}
const raw = code => String(code).split('-')[0];
// Where the powder barrels stand: beside the road, spread out along it
function kegSpots(map) {
  const out = [], r = seeded(map.name.length * 131 + (map.kegs || 0)), ends = map.paths.map(p => p[p.length - 1]), off = (x, y) => Math.min(...map.paths.map(p => offRoad(p, x, y)));
  for (let i = 0; i < 3000 && out.length < (map.kegs || 0); i++) { const x = +(.4 + r() * 12.2).toFixed(1), y = +((map.wet || 0) + .1 + r() * (7.8 - (map.wet || 0))).toFixed(1), d = off(x, y); if (d > .74 && d < .92 && ends.every(e => Math.hypot(e[0] - x, e[1] - y) > 2) && map.props.every(p => Math.hypot(p[1] - x, p[2] - y) > .8) && out.every(q => Math.hypot(q[0] - x, q[1] - y) > (i < 1500 ? 3 : 1.6)) && !(map.train && Math.abs(x - map.train.at) < 1) && !(map.cut && Math.abs(x - map.cut.at) < 1.2)) out.push([x, y]) }
  return out;
}
// Today's battle: a new map, two twists and a boss. Everybody gets the same one.
const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
function dailyPlan(day) {
  const r = seeded(day * 7919 + 13), keys = Object.keys(MODS), a = keys[r() * keys.length | 0]; let b; do b = keys[r() * keys.length | 0]; while (b === a);
  return { gen: 100000 + day * 31, mods: [a, b], plan: { from: 6 + (r() * 6 | 0), boss: BOSSES[r() * 7 | 0], hp: 3000, waves: 25, cash: 2600 }, daily: day };
}
// This week's challenge: a hard one, three twists, the same for everybody. Weeks start on Monday.
const weekNo = (d = new Date()) => Math.floor((dayNo(d) + 3) / 7);
function weeklyPlan(week) {
  const r = seeded(week * 5407 + 29), keys = Object.keys(MODS).filter(k => k !== 'gold'), mods = []; while (mods.length < 3) { const k = keys[r() * keys.length | 0]; if (!mods.includes(k)) mods.push(k) }
  return { mi: r() * MAPS.length | 0, di: 1, x: { mods, plan: { from: 14 + (r() * 8 | 0), boss: BOSSES[r() * 7 | 0], hp: 6500, waves: 30, cash: 6500 }, week } };
}
// Boss rush: all seven bosses in a row, each with company and each tougher than the last.
const RUSH = ['ram 1 1 4,stag 14 .7 0', 'brood 1 1 4,goliath 6 1.2 0', 'volt 1 1 4,ironback 24 .4 0', 'auger 1 1 4,digger 14 .7 0,buggy 2 4 6', 'moth 1 1 4,hornet 30 .3 0', 'queen 1 1 5,warden 8 1.2 0,buggy 5 2.5 4', 'king 1 1 6,buggy 6 2 0,stag 50 .3 3'];
const RUSHES = [{ name: 'Easy', hp: 500, cash: 20000 }, { name: 'Medium', hp: 1200, cash: 22000 }, { name: 'Hard', hp: 2400, cash: 28000 }];
const rushPlan = lvl => ({ rush: lvl + 1, plan: { waves: 7, from: 24, list: RUSH, hp: RUSHES[lvl].hp, rise: 1.45, cash: RUSHES[lvl].cash, boss: 'king', pay: 2600 + lvl * 900 } });
// Versus: what you can send a friend. cost in tokens; every parcel also raises what you earn each wave. from: the first wave it is for sale.
const PACKS = [{ name: 'Ticks', k: 'tick', n: 12, gap: .25, cost: 90, eco: 9, from: 1 }, { name: 'Skitters', k: 'skitter', n: 10, gap: .22, cost: 260, eco: 22, from: 3 }, { name: 'Sneaks', k: '^hopper', n: 14, gap: .25, cost: 420, eco: 28, from: 5 }, { name: 'Hornets', k: 'hornet', n: 10, gap: .4, cost: 620, eco: 40, from: 7 }, { name: 'Ironbacks', k: 'ironback', n: 14, gap: .35, cost: 1100, eco: 60, from: 9 }, { name: 'Goliaths', k: 'goliath', n: 8, gap: .6, cost: 2300, eco: 105, from: 13 }, { name: 'Buggies', k: 'buggy', n: 4, gap: 1.6, cost: 5200, eco: 190, from: 17 }, { name: 'Crusher', k: 'crusher', n: 2, gap: 4, cost: 13000, eco: 340, from: 23 }, { name: 'A boss', k: 'king', n: 1, gap: 1, cost: 30000, eco: 500, from: 28 }];
const versusPlan = () => ({ vs: 1, plan: { waves: 999, from: 2, cash: 900, hp: 2500, add: { 10: 'ram 1 1 6', 16: 'brood 1 1 6', 22: 'volt 1 1 6', 28: 'queen 1 1 6', 34: 'king 1 1 6' } } });
// Medals for doing particular things. n: how many it takes.
const MEDALS = [
  { id: 'pops', name: 'Shell collector', does: 'Break 10,000 shells', n: 10000 }, { id: 'pops2', name: 'Scrap merchant', does: 'Break 250,000 shells', n: 250000 },
  { id: 'boss', name: 'Giant killer', does: 'Beat 5 bosses', n: 5 }, { id: 'boss2', name: 'Boss of bosses', does: 'Beat all seven kinds of boss', n: 7 },
  { id: 'five', name: 'Top of the tree', does: 'Take a unit to step 5', n: 1 }, { id: 'five2', name: 'Full museum', does: 'Buy 15 different step 5 upgrades', n: 15 },
  { id: 'heroes', name: 'Good company', does: 'Win with every hero', n: 5 }, { id: 'clean', name: 'Not a scratch', does: 'Win 5 battles without losing a life', n: 5 },
  { id: 'daily', name: 'Regular', does: 'Win 7 daily battles', n: 7 }, { id: 'camp', name: 'Stand easy', does: 'Finish the first campaign', n: 12 }, { id: 'camp2', name: 'Bottom of the mine', does: 'Finish the second campaign', n: 9 },
  { id: 'deep', name: 'Night shift', does: 'Reach wave 100 in an endless battle', n: 100 }, { id: 'duo', name: 'Two is a crowd', does: 'Win a battle with a friend', n: 1 },
  { id: 'hard', name: 'Hard as nails', does: 'Win 3 maps on Hard', n: 3 }, { id: 'abil', name: 'Button pusher', does: 'Use 200 abilities', n: 200 },
  { id: 'giant', name: 'Tall story', does: 'Build 5 giants', n: 5 }, { id: 'week', name: 'Every Monday', does: 'Win 4 weekly challenges', n: 4 }, { id: 'rush', name: 'Seven in a row', does: 'Finish the boss rush on all three levels', n: 3 }, { id: 'vs', name: 'Good neighbours', does: 'Beat a friend in versus', n: 1 },
  { id: 'school', name: 'Top of the class', does: 'Finish every lesson', n: 5 }, { id: 'cats', name: 'Cat person', does: 'Collect 20 things for the cats', n: 20 },
];

// Lasting upgrades, bought with stars.
const PERKS = [
  { id: 'float', name: 'Bigger war chest', does: 'Start with 100 more tokens', cost: 2, max: 3 },
  { id: 'pegs', name: 'Recruiting drive', does: 'Riflemen and Gun nests cost 10% less', cost: 2, max: 2 },
  { id: 'wash', name: 'Forward spotters', does: 'Artillery is ready 15% sooner', cost: 3, max: 3 },
  { id: 'spin', name: 'Bigger fans', does: 'Fall back is ready 15% sooner', cost: 3, max: 3 },
  { id: 'dot', name: 'Strong tea', does: 'Heroes start one level higher', cost: 3, max: 3 },
  { id: 'far', name: 'Better maps', does: 'Every unit reaches 4% further', cost: 4, max: 2 },
  { id: 'back', name: 'Receipts kept', does: 'Selling gives back 5% more', cost: 2, max: 2 },
  { id: 'luck', name: 'Reserves', does: '25 more lives', cost: 5, max: 2 },
];
const RANK_XP = [0, 0, 250, 700, 1400, 2400, 3800, 5600, 8000, 11000, 15000, 20000, 26000, 34000, 44000, 56000, 70000, 90000];
const RANKS = ['', 'Recruit', 'Private', 'Lance Corporal', 'Corporal', 'Sergeant', 'Staff Sergeant', 'Sergeant Major', 'Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier', 'Major General', 'Lieutenant General', 'General', 'Field Marshal'];

// Short lessons. units: already on the field. steps: what Dot says, what to light up, and what has to happen before the next one.
// done gets the battle and what the player has open: { hold, sel, aim }.
const LESSONS = [
  { name: 'Placing a soldier', does: 'Where to put him, and why', map: 0, cash: 200, list: ['grub 12 .8 0'], steps: [
    { say: 'Tap the Rifleman to pick him up.', hi: 'rifle', done: (G, u) => u.hold === 'rifle' || G.tw.length }, { say: 'Now tap beside the road. Inside a bend is best, because he can shoot both ways.', done: G => G.tw.length }, { say: 'Good spot. Press Start wave.', hi: 'go', done: G => G.active }, { say: 'He fires by himself. You can press the button again to speed things up.', done: G => G.over } ] },
  { name: 'Upgrades', does: 'Three paths, and how to choose', map: 0, cash: 900, units: [['rifle', 8.8, 2.2]], list: ['tick 14 .6 0,weevil 6 .8 4'], steps: [
    { say: 'This time, do not buy anybody. Tap the soldier you have.', at: 1, done: (G, u) => u.sel }, { say: 'He has three paths. Buy a step on any of them.', hi: 'ups', done: G => G.tw.some(t => t.up.some(n => n > 0)) }, { say: 'One path can go all five steps, a second can go two, and the third shuts. Press See all steps to look before you pay.', hi: 'ups', done: G => G.tw.some(t => t.up.reduce((a, b) => a + b) > 1) }, { say: 'One good soldier is often better than three plain ones. Start the wave.', hi: 'go', done: G => G.over } ] },
  { name: 'Sneaks', does: 'Finding the ones you cannot shoot', map: 1, cash: 700, units: [['rifle', 8.6, 3.2], ['flame', 5.9, 1.1]], list: ['^tick 10 1 0'], steps: [
    { say: 'Sneaks are painted like the ground, and most units cannot see them. These two cannot.', wait: 6, done: () => 0 }, { say: 'Heroes always can. Put Sergeant Dot beside the road. That is me.', hi: 'dot', done: G => G.tw.some(t => t.k === 'dot') }, { say: 'A Rifleman can learn to see them too. Look for the upgrade that spots Sneaks. Start when you are ready.', hi: 'go', done: G => G.active }, { say: 'The faint ones are Sneaks. Watch who shoots.', done: G => G.over } ] },
  { name: 'Armour', does: 'The right tool for each shell', map: 2, cash: 900, units: [['rifle', 3.4, 3], ['rifle', 3.4, 5]], list: ['ironback 7 1.4 0'], steps: [
    { say: 'Ironbacks are coming. Bullets bounce off steel, so your two Riflemen are no use.', wait: 6, done: () => 0 }, { say: 'Fire works. So do blasts and lightning. Put a Flame trooper by the road.', hi: 'flame', done: G => G.tw.some(t => t.k === 'flame') }, { say: 'The Field guide on the first screen says what works on whom. Start the wave.', hi: 'go', done: G => G.active }, { say: 'Hear the ping? That is a bullet bouncing off. Your Flame trooper does not ping.', done: G => G.over } ] },
  { name: 'Artillery and abilities', does: 'The big buttons at the bottom', map: 2, cash: 300, units: [['fuse', 3.4, 4, 6], ['rifle', 6.4, 4]], list: ['weevil 40 .22 0,hopper 20 .3 6'], steps: [
    { say: 'Too many for two of you. Start the wave, and then we cheat.', hi: 'go', done: G => G.active }, { say: 'The round target is Artillery. Tap it, then tap the thick of them.', hi: 'wash', done: G => G.cool.wash > 0 }, { say: 'The arrow blows them all back the way they came. Use it when they are close to the Lamp.', hi: 'spin', done: G => G.cool.spin > 0 }, { say: 'The blue button is an ability. Heroes and unit upgrades bring them. Press it.', hi: 'ability', done: G => G.tw.some(t => Object.values(t.ac).some(c => c > 0)) }, { say: 'They all come back after a while, so do not save them for ever.', done: G => G.over } ] },
];
