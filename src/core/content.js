// Главные ручки баланса. Их подбирает tools/tune.js, прогоняя бота.
export const TUNE = {
  hpBase: 19.5,
  hpGrow: [1.222, 1.164, 1.166, 1.103], // рост здоровья врага за волну, своя цифра на каждую главу
  goldBase: 3,
  goldGrow: 1.122,
  foes: [8, 12, 14, 15], // врагов в первой волне главы
  foesStep: 3, // каждые столько волн врагов на одного больше
  squadGrow: 1.157,
  milestone: 1.564, // скачок силы каждые десять уровней
};

// Данные игры. Здесь можно сменить мир, имена и числа, не трогая логику.
export const WAVES_PER_CHAPTER = 10;
export const CHAPTERS = [
  { id: 'meadow', slots: 1, foes: ['goblin', 'wolf'], boss: 'shieldbearer' },
  { id: 'swamp', slots: 2, foes: ['goblin', 'troll', 'knight'], boss: 'healer' },
  { id: 'ruins', slots: 2, foes: ['knight', 'ghost', 'thief'], boss: 'trickster' },
  { id: 'citadel', slots: 3, foes: ['thief', 'ghost', 'slime', 'bomb'], boss: 'lord' },
];
export const LAST_WAVE = CHAPTERS.length * WAVES_PER_CHAPTER;

export const FOES = {
  goblin: { hp: 1, gold: 1 },
  wolf: { hp: 0.6, gold: 0.8 },
  troll: { hp: 1.1, gold: 1.2, regen: 0.03 },
  knight: { hp: 1.25, gold: 1.45, armor: 0.7 },
  ghost: { hp: 0.9, gold: 1.3, blink: { every: 1.7, hidden: 0.55 } },
  thief: { hp: 0.8, gold: 2, steal: 0.05 },
  slime: { hp: 1.2, gold: 1.1, splits: 2 },
  slimelet: { hp: 0.4, gold: 0.5 },
  bomb: { hp: 1, gold: 1.6, explodes: 2.4 },
};

// hp: во сколько раз босс крепче обычного врага своей волны.
export const BOSSES = {
  shieldbearer: { hp: 18.5, rules: ['shield'] },
  healer: { hp: 9.5, rules: ['heal'] },
  trickster: { hp: 21, rules: ['trick'] },
  lord: { hp: 9.5, rules: ['shield', 'heal', 'trick'] },
};
export const BOSS = { gold: 12, phaseHp: 0.5, phaseTime: 45, time: 60, stand: 2.5, standHeal: 0.3, missHeal: 0.12, wound: 0.08, woundMax: 5, shieldUp: 1.7, shieldDown: 1.6, back: 1 };

export const SQUAD = {
  sword: { interval: 1.0, dmg: 3, cost: 12, unlock: 0 },
  archer: { interval: 0.55, dmg: 2.2, cost: 45, unlock: 4 },
  mage: { interval: 2.4, dmg: 16, cost: 320, unlock: 11 },
  golem: { interval: 3.2, dmg: 58, cost: 1700, unlock: 21 },
};

export const HERO = {
  dmg: { cost: 8, grow: 1.124, max: Infinity },
  cooldown: { cost: 30, grow: 1.75, max: 10 },
  crit: { cost: 45, grow: 1.6, max: 12 },
  aim: { cost: 40, grow: 1.7, max: 8 },
  streak: { cost: 60, grow: 1.8, max: 10 },
};

export const PARTS = { blade: 1, glove: 1, coin: 1, clock: 1, rune: 1, banner: 1 };
export const ITEM_SLOTS = 4;
export const ITEMS = {
  metronome: ['clock', 'coin'],
  greedaxe: ['blade', 'coin'],
  mastery: ['glove', 'glove'],
  executioner: ['blade', 'blade'],
  horn: ['banner', 'clock'],
  chain: ['rune', 'blade'],
  piggy: ['coin', 'coin'],
  eye: ['rune', 'clock'],
  drum: ['banner', 'glove'],
  crown: ['rune', 'coin'],
  golemheart: ['banner', 'banner'],
  fate: ['blade', 'glove', 'rune'],
};

// Постоянные бонусы новой партии: цена первого уровня в кубках и потолок.
export const PERKS = {
  strength: { cost: 1, max: 10 },
  wealth: { cost: 1, max: 10 },
  discipline: { cost: 1, max: 10 },
  headstart: { cost: 2, max: 5 },
  steady: { cost: 2, max: 3 },
  hunter: { cost: 2, max: 5 },
  scholar: { cost: 1, max: 5 },
  haggler: { cost: 3, max: 5 },
  secondwind: { cost: 3, max: 2 },
  collector: { cost: 4, max: 1 },
};
