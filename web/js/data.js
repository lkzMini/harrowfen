/* Everything the rules are made of. No code here touches the page, so the dedicated server uses this file too. */
export const VERSION = '0.6.0', MAX_LEVEL = 20, PARTY = 4;

export const ATTR = { mi: 'Might', wi: 'Wits', vi: 'Vigour', sp: 'Spirit', lu: 'Luck' };
export const ATTR_INFO = { mi: 'Paladins hit harder', wi: 'Sorcerers, clerics and necromancers hit harder', vi: '7 health each', sp: '5 mana each, and it returns faster', lu: 'Critical chance' };
export const SLOTS = [['weapon', 'Weapon'], ['armour', 'Armour'], ['hands', 'Hands'], ['feet', 'Feet'], ['neck', 'Neck'], ['ring', 'Ring']];
export const GRADE = [['Battered', '#8f887a'], ['Common', '#d8ccb0'], ['Fine', '#8fae5a'], ['Rare', '#6f9cc4'], ['Relic', '#d08a3c'], ['Unique', '#c8586a']];

/* ---- abilities. unlock = hero level, sig = learned through a talent branch ---- */
export const ABIL = {
  d1: { n: 'Shield Slam', m: 22, cd: 8, d: 'Strike everything around you and stun it' },
  d2: { n: 'Iron Vigil', m: 26, cd: 16, d: 'Take 60% less damage for 6 seconds' },
  d3: { n: 'Chain Haul', m: 18, cd: 12, d: 'Drag enemies to you and hold their anger. Run from them and they forget you' },
  d4: { n: 'Judgement', m: 24, cd: 9, d: 'One crushing blow that returns some mana' },
  sd1: { n: 'Last Rampart', m: 55, cd: 40, d: 'The whole party takes 50% less damage for 6 seconds' },
  sd2: { n: 'Pyre Blade', m: 45, cd: 32, d: 'For 8 seconds your blows burn and hit 60% harder' },
  sd3: { n: 'Hallowed Ground', m: 55, cd: 30, d: 'Blessed earth heals friends and sears foes for 8 seconds' },
  l1: { n: 'Cinderburst', m: 27, cd: 7, d: 'Burning blast around your target', aim: 1 },
  l2: { n: 'Witchbolt', m: 22, cd: 10, d: 'A heavy bolt that keeps burning its victim', aim: 1 },
  l3: { n: 'Grave Rime', m: 36, cd: 14, d: 'Freeze enemies around you' },
  l4: { n: 'Storm Lash', m: 30, cd: 9, d: 'Lightning that leaps between four enemies', aim: 1 },
  sl1: { n: 'Falling Embers', m: 60, cd: 28, d: 'Fire rains around your target for 6 seconds', aim: 1 },
  sl2: { n: "Winter's Grave", m: 60, cd: 34, d: 'Freeze everything in a wide circle for 4 seconds' },
  sl3: { n: 'Tempest', m: 58, cd: 30, d: 'Lightning strikes around you for 7 seconds' },
  b1: { n: 'Blood Chalice', m: 20, cd: 4, d: 'On an enemy it burns, on a friend it heals. Point at one, or at a portrait' },
  b2: { n: 'Vigil Candles', m: 42, cd: 16, d: 'Friends nearby heal over 6 seconds, and burns and poison leave them' },
  b3: { n: 'Dread Hush', m: 28, cd: 13, d: 'Wound your target and leave it stupefied', aim: 1 },
  b4: { n: 'Raise the Fallen', m: 60, cd: 20, cast: 2.6, d: 'A slow prayer that brings a fallen friend back. Moving breaks it' },
  sb1: { n: 'Open Vein', m: 70, cd: 30, d: 'Heal friends nearby for 40% of their health' },
  sb2: { n: 'Candle Ward', m: 55, cd: 28, d: 'A ward on each friend absorbs a quarter of their health in damage' },
  sb3: { n: 'Reckoning', m: 55, cd: 24, d: 'Holy ruin around your target. Half the damage heals the party', aim: 1 },
  n1: { n: 'Raise Bones', m: 18, cd: 6, d: 'Raise a skeleton to fight for you, two at most' },
  n2: { n: 'Marrow Curse', m: 38, cd: 9, d: 'Curse up to five foes near your target: they rot, weaken and take 25% more damage', aim: 1 },
  n3: { n: 'Call Imps', m: 36, cd: 20, d: 'Two imps throw fire at your side for 22 seconds' },
  n4: { n: 'Bone Colossus', m: 60, cd: 55, d: 'A towering servant draws the enemy for 26 seconds' },
  sn1: { n: 'The Army Below', m: 60, cd: 45, d: 'Four more skeletons claw out of the ground for 14 seconds' },
  sn2: { n: 'Infernal Tithe', m: 40, cd: 30, d: 'Your imps and spare skeletons burst, ruining all around them' },
  sn3: { n: 'Plague Bell', m: 62, cd: 28, d: 'Every foe in a wide circle is cursed, slowed and rotting' }
};
export const UNLOCK = [1, 2, 4, 6];

/* talents: [id, name, text, ranks, points needed in the branch, effect per rank]. % is replaced by the value */
export const CLASS = {
  knight: { name: 'Aldric', role: 'Paladin', main: 'mi', rng: 1.35, rate: 1.15, base: { mi: 8, wi: 3, vi: 9, lu: 4 }, ab: ['d1', 'd2', 'd3', 'd4'],
    about: 'Holds the line, draws the anger of the dead and protects the others.',
    tree: [
      { n: 'Bulwark', t: [['k1', 'Heavy Mail', '+% armour', 3, 0, { arm: 12 }], ['k2', 'Deep Breath', '+% mana', 3, 0, { mana: 10 }], ['k3', 'Spiked Rim', 'Attackers take % of their damage back', 3, 3, { thorns: 8 }], ['k4', 'Long Vigil', 'Iron Vigil returns % sooner', 2, 5, { 'cd:d2': 20 }], ['k5', 'Last Rampart', 'New ability', 1, 7, { sig: 'sd1' }]] },
      { n: 'Zeal', t: [['k6', 'Whetted', '+% damage', 3, 0, { dmg: 5 }], ['k7', 'Quick Hands', '+% attack speed', 3, 0, { haste: 5 }], ['k8', 'Verdict', 'Judgement deals +% damage', 3, 3, { 'pw:d4': 20 }], ['k9', 'Killing Edge', '+% critical chance', 2, 5, { crit: 5 }], ['k10', 'Pyre Blade', 'New ability', 1, 7, { sig: 'sd2' }]] },
      { n: 'Mercy', t: [['k11', 'Sworn Hand', 'Weapon blows return % more mana', 3, 0, { mhit: 1 }], ['k12', 'Field Prayer', 'Mana returns % faster', 3, 0, { mreg: 15 }], ['k13', 'Good Shepherd', 'Your healing is % stronger', 3, 3, { heal: 12 }], ['k14', 'Unhurried', 'All abilities return % sooner', 2, 5, { cdr: 6 }], ['k15', 'Hallowed Ground', 'New ability', 1, 7, { sig: 'sd3' }]] }] },
  witch: { name: 'Corvane', role: 'Sorcerer', main: 'wi', rng: 5.8, rate: 1.3, shot: '#ff7a28', base: { mi: 3, wi: 9, vi: 5, lu: 5 }, ab: ['l1', 'l2', 'l3', 'l4'],
    about: 'Fire, frost and lightning from a safe distance. Breaks easily.',
    tree: [
      { n: 'Cinder', t: [['w1', 'Hot Ash', 'Fire abilities deal +% damage', 3, 0, { 'pw:l1': 10, 'pw:l2': 10, 'pw:sl1': 10 }], ['w2', 'Slow Burn', 'Burns last % longer', 3, 0, { burn: 25 }], ['w3', 'Kindling', 'Cinderburst returns % sooner', 3, 3, { 'cd:l1': 10 }], ['w4', 'White Heat', '+% critical damage', 2, 5, { critd: 25 }], ['w5', 'Falling Embers', 'New ability', 1, 7, { sig: 'sl1' }]] },
      { n: 'Rime', t: [['w6', 'Cold Blood', '+% mana', 3, 0, { mana: 10 }], ['w7', 'Black Ice', 'Grave Rime deals +% damage', 3, 0, { 'pw:l3': 30 }], ['w8', 'Frozen Hours', 'Grave Rime returns % sooner', 3, 3, { 'cd:l3': 12 }], ['w9', 'Still Water', 'All abilities cost % less mana', 2, 5, { cost: 8 }], ['w10', "Winter's Grave", 'New ability', 1, 7, { sig: 'sl2' }]] },
      { n: 'Storm', t: [['w11', 'Static', '+% critical chance', 3, 0, { crit: 3 }], ['w12', 'Quicksilver', '+% attack speed', 3, 0, { haste: 5 }], ['w13', 'Forked', 'Storm Lash deals +% damage', 3, 3, { 'pw:l4': 15 }], ['w14', 'Restless', 'All abilities return % sooner', 2, 5, { cdr: 6 }], ['w15', 'Tempest', 'New ability', 1, 7, { sig: 'sl3' }]] }] },
  monk: { name: 'Osric', role: 'Cleric', main: 'wi', rng: 5.2, rate: 1.2, shot: '#e0c070', base: { mi: 5, wi: 7, vi: 7, lu: 4 }, ab: ['b1', 'b2', 'b3', 'b4'],
    about: 'Burns the dead and mends the living, one friend at a time.',
    tree: [
      { n: 'Chalice', t: [['m1', 'Deep Cup', 'Healing is % stronger', 3, 0, { heal: 8 }], ['m2', 'Practised', 'Blood Chalice deals and heals +%', 3, 0, { 'pw:b1': 10 }], ['m3', 'Long Wick', 'Vigil Candles heal +%', 3, 3, { 'pw:b2': 15 }], ['m4', 'Calm', 'All abilities return % sooner', 2, 5, { cdr: 6 }], ['m5', 'Open Vein', 'New ability', 1, 7, { sig: 'sb1' }]] },
      { n: 'Vigil', t: [['m6', 'Coarse Habit', '+% armour', 3, 0, { arm: 14 }], ['m7', 'Fasting', '+% mana', 3, 0, { mana: 10 }], ['m8', 'Gravedigger', 'Raise the Fallen returns % sooner', 3, 3, { 'cd:b4': 12 }], ['m9', 'Composure', 'All abilities cost % less mana', 2, 5, { cost: 8 }], ['m10', 'Candle Ward', 'New ability', 1, 7, { sig: 'sb2' }]] },
      { n: 'Penance', t: [['m11', 'Stern Hand', '+% damage', 3, 0, { dmg: 6 }], ['m12', 'Quick Prayer', '+% attack speed', 3, 0, { haste: 5 }], ['m13', 'Terrible Quiet', 'Dread Hush deals +% damage', 3, 3, { 'pw:b3': 30 }], ['m14', 'Certainty', '+% critical chance', 2, 5, { crit: 5 }], ['m15', 'Reckoning', 'New ability', 1, 7, { sig: 'sb3' }]] }] },
  necro: { name: 'Isaude', role: 'Necromancer', main: 'wi', rng: 5.4, rate: 1.35, shot: '#58c890', base: { mi: 3, wi: 8, vi: 6, lu: 6 }, ab: ['n1', 'n3', 'n2', 'n4'],
    about: 'Curses the enemy and lets the dead do the work.',
    tree: [
      { n: 'Ossuary', t: [['n_1', 'Good Bones', 'Servants have +% health', 3, 0, { peth: 15 }], ['n_2', 'Sharp Ribs', 'Skeletons and the Colossus deal +% damage', 3, 0, { petb: 12 }], ['n_3', 'Quarry', 'Bone Colossus returns % sooner', 3, 3, { 'cd:n4': 10 }], ['n_4', 'Marrow Link', 'Mana returns % faster', 2, 5, { mreg: 20 }], ['n_5', 'The Army Below', 'New ability', 1, 7, { sig: 'sn1' }]] },
      { n: 'Pact', t: [['n_6', 'Hotter Coals', 'Imps deal +% damage', 3, 0, { peti: 15 }], ['n_7', 'Quick Bargain', 'Call Imps returns % sooner', 3, 0, { 'cd:n3': 10 }], ['n_8', 'Fine Print', '+% damage', 3, 3, { dmg: 5 }], ['n_9', 'Hungry', '+% critical chance', 2, 5, { crit: 5 }], ['n_10', 'Infernal Tithe', 'New ability', 1, 7, { sig: 'sn2' }]] },
      { n: 'Blight', t: [['n_11', 'Lingering', 'Curses last % longer', 3, 0, { curse: 20 }], ['n_12', 'Rot', 'Curses deal +% damage', 3, 0, { 'pw:n2': 20, 'pw:sn3': 20 }], ['n_13', 'Spite', 'Marrow Curse returns % sooner', 3, 3, { 'cd:n2': 12 }], ['n_14', 'Pale Habit', 'All abilities cost % less mana', 2, 5, { cost: 8 }], ['n_15', 'Plague Bell', 'New ability', 1, 7, { sig: 'sn3' }]] }] }
};
export const KEYS = Object.keys(CLASS);

/* ---- gear. Three makes decide the look; item level decides the numbers ---- */
export const WEAPON = {
  knight: [['Gnarled Club', 6], ['Militia Sword and Shield', 6.6], ['Longsword and Kite Shield', 7]], witch: [['Crooked Stick', 7], ['Bone-Hung Staff', 7.6], ['Emberhead Staff', 8]],
  monk: [['Walking Cudgel', 5.4], ['Iron-Shod Mace', 6], ['Flanged Mace and Censer', 6.4]], necro: [['Rusted Sickle', 5.6], ['Skull Wand', 6.2], ['Reaping Scythe', 6.6]] };
export const ARMOUR = {
  knight: [['Ragged Tunic', 5], ['Boiled Leathers', 7], ['Plate Harness and Helm', 9]], witch: [['Threadbare Smock', 2], ['Hedge Robe', 2.6], ['Night-Dyed Robe', 3.2]],
  monk: [['Sackcloth', 3], ['Novice Habit', 3.8], ['Barrow Habit', 4.6]], necro: [['Burial Shift', 2.4], ['Gravecloth Robe', 3], ['Ossuary Vestments', 3.6]] };
export const MISC = {
  hands: [['Rag Wraps', 1], ['Leather Gloves', 1.4], ['Iron Gauntlets', 1.9]], feet: [['Foot Wraps', 1], ['Leather Boots', 1.4], ['Iron Sabatons', 1.9]],
  neck: [['Cord Charm', 0], ['Bronze Amulet', 0], ['Warden Amulet', 0]], ring: [['Bent Ring', 0], ['Bronze Ring', 0], ['Signet of the Fen', 0]] };
export const AFFIX = [['dmg', '+% damage', 3, 7], ['hp', '+% health', 3, 7], ['crit', '+% critical chance', 2, 5], ['cdr', 'Abilities return % sooner', 2, 6], ['mana', '+% mana', 5, 12], ['mreg', 'Mana returns % faster', 8, 20], ['haste', '+% attack speed', 3, 7], ['heal', 'Healing is % stronger', 4, 9], ['red', 'Take % less damage', 1, 4]];
export const MOD_TEXT = { arm: '+% armour', hp: '+% health', dmg: '+% damage', crit: '+% critical chance', critd: '+% critical damage', cdr: 'Abilities return % sooner', heal: 'Healing is % stronger', mana: '+% mana', mreg: 'Mana returns % faster', mhit: 'Weapon blows return % more mana', cost: 'All abilities cost % less mana', haste: '+% attack speed', red: 'Take % less damage', thorns: 'Attackers take % of their damage back', burn: 'Burns last % longer', peth: 'Servants have +% health', petb: 'Bone servants deal +% damage', peti: 'Imps deal +% damage', echo: '% chance that an ability does not go on cooldown', raise: '% chance to raise a skeleton from anything you kill', wind: 'Once every % seconds, a killing blow leaves you at a third of your health', ignite: '% chance for a blow to set the enemy alight', bones: '+% skeleton at your side', curse: 'Curses last % longer' };
export const UNIQUE = [
  { id: 'u1', n: "The Sexton's Spade", slot: 'weapon', cls: 'knight', fx: { ignite: 25, dmg: 10 }, from: 'boss', lore: 'Forty years of honest work, and one dishonest year.' },
  { id: 'u2', n: 'Eleventh Gravestone', slot: 'armour', cls: 'knight', fx: { thorns: 25, arm: 20 }, from: 'crypt', lore: 'The name on it is yours. The date is not.' },
  { id: 'u3', n: 'Last Ember of Hallow Hill', slot: 'weapon', cls: 'witch', fx: { burn: 60, 'pw:l1': 35 }, from: 'crypt', lore: 'It was a watchfire once. It remembers.' },
  { id: 'u4', n: "Drowned Scholar's Robe", slot: 'armour', cls: 'witch', fx: { echo: 15, hp: 8 }, from: 'mire', lore: 'Every pocket is full of notes and water.' },
  { id: 'u5', n: "The Prioress's Censer", slot: 'weapon', cls: 'monk', fx: { heal: 25, cdr: 8 }, from: 'prior', lore: 'The smoke still smells of her certainty.' },
  { id: 'u6', n: 'Habit of the Silent Nine', slot: 'armour', cls: 'monk', fx: { wind: 90, hp: 10 }, from: 'crypt', lore: 'Nine monks wore it. One at a time, briefly.' },
  { id: 'u7', n: 'Widowmaker', slot: 'weapon', cls: 'necro', fx: { raise: 22, petb: 15 }, from: 'mire', lore: 'It made widows first. Then it asked the husbands back.' },
  { id: 'u8', n: 'Shroud of Many', slot: 'armour', cls: 'necro', fx: { bones: 1, peth: 25 }, from: 'crypt', lore: 'Stitched from the hems of thirty burials.' },
  { id: 'u9', n: "Tithe-Collector's Ring", slot: 'ring', cls: '', fx: { mhit: 2, dmg: 8 }, from: 'any', lore: 'It is always one size too small.' },
  { id: 'u10', n: 'Knucklebone Chain', slot: 'neck', cls: '', fx: { crit: 9, critd: 35 }, from: 'any', lore: 'Count them. Now count them again.' },
  { id: 'u11', n: "Father Mire's Crown Root", slot: 'neck', cls: '', fx: { mreg: 40, hp: 12 }, from: 'mire', lore: 'Kept in a drawer, it flowers.' },
  { id: 'u12', n: 'Hands of the Hanged Man', slot: 'hands', cls: '', fx: { haste: 14, crit: 5 }, from: 'any', lore: 'They were quick. Not quick enough.' },
  { id: 'u13', n: 'Boots of the Long Way Home', slot: 'feet', cls: '', fx: { red: 7, cdr: 8 }, from: 'any', lore: 'Worn through at the heel, from walking backwards.' },
  { id: 'u14', n: 'The Reeve’s Own Seal', slot: 'ring', cls: '', fx: { echo: 12, cdr: 6 }, from: 'prior', lore: 'Pressed into eleven letters. None were answered.' }];
/* what only the great dead leave on their belongings: [name, text, value] */
export const TRAIT = {
  tremor: ['of the Sexton', '% chance for a blow to break the ground around the target', 14], cull: ['of the Eleventh Grave', '+% damage to foes below a third of their health', 25],
  flame: ['of the Prioress', 'Every % seconds a flame takes a hit for you', 18], flow: ['of the Counting', '% chance for an ability to return its mana', 20],
  rot: ['of the Mire', 'Blows poison for % of their damage', 45], tide: ['of the Drowned Bell', '% chance when struck to throw back everything near you', 18] };
export const TRAITS = { boss: ['tremor', 'cull'], prior: ['flame', 'flow'], mire: ['rot', 'tide'] };
export const JUNK = { tail: ['Rat Tail', 2], teeth: ['Ghoul Teeth', 4], bonepile: ['Old Bones', 7] };
export const MATS = { iron: ['Iron Scrap', 6], cloth: ['Grave Cloth', 6], bone: ['Bone Dust', 8], ash: ['Ember Ash', 14], resin: ['Fen Resin', 18] };
export const TONIC_MAX = 6, TONIC_CD = 14;
export const POTIONS = {
  tonic: { n: 'Red Tonic', d: 'Heals 45% of your health over 3 seconds. Needs a pause between sips', c: 10, icon: 'tonic' },
  might: { n: 'Elixir of Fury', d: '+25% damage for 3 minutes', cost: { bone: 3, ash: 1 }, silver: 15, icon: 'elixir' },
  stone: { n: 'Elixir of Stone', d: '20% less damage taken for 3 minutes', cost: { iron: 3, resin: 1 }, silver: 15, icon: 'elixir' }
};

/* ---- foes: multipliers over a level curve ---- */
/* sp: a hero runs at 3.1. aim: the shot flies straight and can be dodged; home: it always finds you. dot/chill: what a hit leaves behind */
export const FOE = {
  rat: { n: 'Grave Rat', hp: .85, dmg: .75, rng: .95, rate: 1.2, sp: 2.7, xp: .8, h: 34 },
  ghoul: { n: 'Fen Ghoul', hp: 1.15, dmg: 1.05, rng: 1.1, rate: 1.3, sp: 2.8, xp: 1, h: 62 },
  bones: { n: 'Barrow Bones', hp: 1.5, dmg: 1.25, rng: 1.25, rate: 1.5, sp: 2.5, xp: 1.3, h: 78 },
  cult: { n: 'Grave Cultist', hp: 1, dmg: 1.2, rng: 6, rate: 1.9, sp: 2.3, xp: 1.4, h: 78, shot: '#8ac83a', aim: 1 },
  ash: { n: 'Ash Cantor', hp: .95, dmg: 1.05, rng: 6, rate: 2.2, sp: 2.3, xp: 1.5, h: 78, shot: '#ff7a28', aim: 1, dot: ['burn', .3, 4] },
  rime: { n: 'Rime Mourner', hp: .95, dmg: .9, rng: 6.5, rate: 2.6, sp: 2.2, xp: 1.6, h: 78, shot: '#a8d8f0', aim: 1, freeze: 1 },
  spit: { n: 'Bile Ghoul', hp: .9, dmg: .5, rng: 5.5, rate: 2.4, sp: 2.6, xp: 1.4, h: 60, shot: '#a0c040', dot: ['poison', .22, 6] },
  wraith: { n: 'Pale Mourner', hp: .95, dmg: 1.4, rng: 1.3, rate: 1.7, sp: 3.6, xp: 1.5, h: 80, drain: .5 },
  hound: { n: 'Grave Hound', hp: .8, dmg: .95, rng: 1.1, rate: 1, sp: 4.4, xp: 1.2, h: 50 },
  bloat: { n: 'Bloated Dead', hp: 1, dmg: 2.6, rng: 1.3, rate: 3, sp: 3.7, xp: 1.4, h: 66, bomb: 1 },
  charger: { n: 'Barrow Knight', hp: 2.4, dmg: 1.6, rng: 1.4, rate: 1.7, sp: 2.4, xp: 2, h: 92, charge: 1 },
  drowned: { n: 'Drowned Man', hp: 1.9, dmg: 1.3, rng: 1.2, rate: 1.7, sp: 2.1, xp: 1.6, h: 70, slow: 1 },
  candle: { n: 'Vigil Flame', hp: 1.6, dmg: 0, rng: 0, rate: 9, sp: 0, xp: 0, h: 30, still: 1 },
  boss: { n: 'The Black Sexton', hp: 44, dmg: 2.2, rng: 2.3, rate: 1.8, sp: 2.5, xp: 14, h: 150, big: 1, from: 'boss' },
  prior: { n: 'The Hollow Prioress', hp: 48, dmg: 1.9, rng: 6, rate: 1.7, sp: 2.4, xp: 18, h: 150, big: 1, shot: '#ffb050', aim: 1, from: 'prior' },
  mire: { n: 'Father Mire', hp: 58, dmg: 2.5, rng: 2.4, rate: 2, sp: 2.5, xp: 24, h: 150, big: 1, from: 'mire', dot: ['poison', .1, 5] }
};
export const PET = { thrall: { n: 'Risen Bones', hp: 0.44, dmg: 0.33, rng: 1.2, rate: 1.3, sp: 3, h: 76, kind: 'petb' }, imp: { n: 'Imp', hp: 0.24, dmg: 0.28, rng: 5, rate: 1.4, sp: 3.3, h: 50, shot: '#ff7a28', kind: 'peti' }, golem: { n: 'Bone Colossus', hp: 1.92, dmg: 0.99, rng: 1.7, rate: 1.9, sp: 2.5, h: 110, kind: 'petb', taunt: 1 } };
/* boss rites: [health share below which it is used, act, seconds between uses] */
export const RITES = {
  boss: [[1, 'slam', 9], [.85, 'marks', 10], [.66, 'raise', 24], [.45, 'volley', 11]],
  prior: [[1, 'marks', 10], [1, 'volley', 8], [.95, 'share', 17], [.75, 'candles', 30], [.4, 'nova', 14]],
  mire: [[1, 'slam', 10], [.9, 'spread', 15], [.8, 'volley', 12], [.7, 'share', 19], [.5, 'raise', 26], [.3, 'marks', 9]]
};
export const RITE_TEXT = {
  slam: 'Get off the marked ground!', marks: 'Marked ground! Keep moving.', share: 'A burden falls. Stand together in the pale circle and share it!', spread: 'The rot seeks company. Stand apart!',
  candles: 'Vigil flames! Put them out before she drinks them.', nova: 'Come close to her, the outer ring will burn!', raise: 'The ground opens...', leap: 'You cannot outrun it. Leave the mark!', volley: 'A fan of grave-light. Slip between!'
};
export const OMEN = { swift: ['Swift', 'Enemies move and strike faster'], thick: ['Thick-skinned', 'Enemies have 35% more health'], spite: ['Spiteful', 'The dead burst when they fall'], leech: ['Thirsty', 'Enemies heal by what they hurt'], grim: ['Grim', 'More champions, better spoils'], dark: ['Lightless', 'The torches here do not help much'] };
export const DIFF = { normal: { n: 'Normal', d: 'The way the story is meant to be played', hp: 1, dmg: 1, loot: 0 }, grim: { n: 'Grim', d: 'Tougher foes, more champions, faster rites and better loot', hp: 1.55, dmg: 1.5, loot: .12 } };

/* ---- story ---- */
export const QUEST = [
  ['Empty graves', 'Speak with Reeve Halden by the well'], ['Vermin first', 'Kill grave rats at the edge of the village', 8, 'rat'], ['Vermin first', 'Return to Reeve Halden'],
  ['Teeth in the dark', 'Slay fen ghouls on the heath to the east', 10, 'ghoul'], ['Teeth in the dark', 'Return to Reeve Halden'],
  ['The three watchfires', 'Slay the guards and light the three watchfires', 3], ['The iron gate', 'Cross the bridge to the east and face the Black Sexton'],
  ['Turned earth', 'Return to Reeve Halden'], ['What he was digging for', 'Enter the crypt in the burial yard, break its wax seals and reach the third floor'], ['The Hollow Prioress', 'Bring the ledger to Widow Aske'],
  ['The Sunken Fen', 'Take the west road out of Harrowfen and find the drowned abbey'], ['Father Mire', 'Return to Widow Aske'], ['The Deep Tithe', 'The crypt has no bottom any more. See how far down you can go']];
export const PAGES = [
  ['The first stone', 'The parish was built on a promise. The fen would hold still under our feet, and in return it would keep what we buried.'],
  ['Of the tithe', 'One in eleven, the old reeves wrote. Nobody asked one in eleven of what.'],
  ['The watchfires', 'We were told they keep the dead in. Look at which way they face.'],
  ['The sexton’s hand', 'If I dig them up before it comes to collect, there is nothing to collect. They walk about, poor things. They are still better off.'],
  ['The sisters', 'The priory below prays all night now. The words are ours, but they are facing down.'],
  ['A small sum', 'Eleven graves opened this winter. I am a tired man and I am four hundred years behind.'],
  ['The Prioress', 'She says it is not hunger. She says it is only bookkeeping.'],
  ['Father Mire', 'The abbot walked into the water to argue with it. It listened. That was the worst of it.'],
  ['What the fen is', 'Not a beast. Not a god. A debt, very old, that has learned to walk upright.'],
  ['Last entry', 'If they bury me, burn me first. If they kill me, God help them, who is going to dig?']];
export const TOWNSFOLK = ['Grimwald', 'Edda', 'Tam Halfpenny', 'Radulf', 'Osgyth', 'Wulfric', 'Maud', 'Hobb'];
export const CHATTER = ['The dogs stopped barking again.', 'Fine helm. Is there anyone in it?', 'Do not go past the gate alone.', 'Who dug up my grandfather?', 'Rain again. Good for the smell.', 'Marta waters the tonic. Tastes better that way.', 'I sleep with a shovel now.', 'My aunt came back. We were not close.', 'Is it always raining here?', 'You are bleeding on the cobbles.'];
export const BANTER = { sexton: [['knight', 'Off the marks. He is mine.'], ['monk', 'Fresh earth. All of it.']], sexton_end: [['monk', 'Rest now, old man. Somebody has to.'], ['necro', 'He was not raising them. He was hiding them.']], crypt: [['necro', 'Mind the third step. It is not a step.'], ['witch', 'Someone is praying down here.']], prior_end: [['monk', 'I know that prayer. She was saying it backwards.']], fen: [['knight', 'I hate boats. I hate that there are no boats.']], mire_end: [['witch', 'It is not dead. It is thinking about it.']] };
