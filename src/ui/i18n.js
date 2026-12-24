const TEXT = {
  ru: {
    title: 'Последний удар', tagline: 'Отряд бьёт, золото твоё. Если успеешь ударить последним.',
    play: 'Играть', resume: 'Продолжить', settings: 'Настройки', close: 'Закрыть', pause: 'Пауза',
    wave: 'Волна', chapter: ['Луг', 'Болото', 'Руины', 'Цитадель'], endless: 'Без конца',
    gold: 'золото', level: 'ур.', streak: 'серия', strike: 'Удар', horn: 'Рог',
    tabs: { hero: 'Герой', squad: 'Отряд', items: 'Предметы', party: 'Партия' },
    window: 'Окно удара', windowHint: 'Столько секунд отряд проходит зону добивания. Качаешь отряд: времени меньше. Качаешь урон героя: больше.',
    sec: 'с', max: 'макс.', buy: 'Купить', locked: 'Откроется на волне', perSec: 'в секунду', every: 'раз в',
    hero: {
      dmg: ['Урон', 'Шире зона добивания'], cooldown: ['Скорость', 'Меньше пауза между ударами'], crit: ['Удача', 'Крит: зона вдвое шире'],
      aim: ['Точность', 'Легче попасть в «идеально»'], streak: ['Кураж', 'Выше потолок награды за серию'],
    },
    squad: {
      sword: ['Мечник', 'Бьёт ровно раз в секунду'], archer: ['Лучница', 'Частые слабые выстрелы'],
      mage: ['Маг', 'Редко и сильно: следи за посохом'], golem: ['Голем', 'Один удар может решить всё'],
    },
    parts: { blade: 'Лезвие', glove: 'Перчатка', coin: 'Монета', clock: 'Часы', rune: 'Руна', banner: 'Знамя' },
    partEffect: { blade: '+6% урона героя', glove: '−4% к паузе героя', coin: '+5% золота', clock: 'только для рецептов', rune: '+3% к криту', banner: '+6% урона отряда' },
    items: {
      metronome: ['Метроном', 'Враг вошёл в зону: отряд замирает на 0.35 с'],
      greedaxe: ['Секира жадности', '«Идеально» даёт ещё +60% золота'],
      mastery: ['Перчатка мастера', 'После добивания можно бить сразу'],
      executioner: ['Клинок палача', 'Зона добивания шире на 35%'],
      horn: ['Боевой рог', 'Кнопка: отряд молчит 2 с, раз в 15 с'],
      chain: ['Цепная молния', 'Добивание бьёт соседа на половину урона'],
      piggy: ['Копилка', '+4% от золота в конце каждой волны'],
      eye: ['Око', 'На полоске виден следующий удар отряда'],
      drum: ['Барабан', 'Добивание ускоряет отряд на 5 с'],
      crown: ['Корона серии', 'Первый промах за волну серию не рвёт'],
      golemheart: ['Сердце голема', '+40% урона отряда, у зоны он ждёт 0.4 с'],
      fate: ['Рука судьбы', 'Добил критом: золота втрое больше'],
    },
    partsTitle: 'Детали', recipes: 'Рецепты', slots: 'Надето', emptySlot: 'пусто', assemble: 'Собрать', dismantle: 'Разобрать',
    itemsLocked: 'Детали продают с третьей волны', part: 'Любая деталь',
    cups: 'Кубки', party: 'Партия', partyText: 'Начнёшь с первой волны, зато за кубки покупаешь бонусы навсегда. Враги чуть крепче.',
    partyLocked: 'Откроется после босса болота (волна 20)', partyReady: 'Новая партия, кубки', partyAsk: 'Начать заново? Золото, улучшения и предметы пропадут. Получишь кубков:', yes: 'Начать', no: 'Нет',
    perks: {
      strength: ['Сила', '+10% урона героя'], wealth: ['Богатство', '+10% золота'], discipline: ['Дисциплина', '+10% урона отряда'],
      headstart: ['Запас', '+60 золота на старте'], steady: ['Хладнокровие', 'Ещё один промах за волну не рвёт серию'], hunter: ['Охотник', '«Идеально» шире на 3%'],
      scholar: ['Учёба', '+15% опыта'], haggler: ['Торг', 'Цены ниже на 4%'], secondwind: ['Второе дыхание', '+10 с на бой с боссом'], collector: ['Коллекция', 'Первый предмет остаётся с тобой'],
    },
    boss: {
      shieldbearer: ['Щитоносец', 'Бей, когда щит опущен'], healer: ['Болотная знахарка', 'Каждый удар мимо зоны её лечит'],
      trickster: ['Обманщик', 'Две полоски. Настоящая падает в такт ударам отряда'], lord: ['Владыка цитадели', 'Меняет правила по ходу боя'],
    },
    rule: { shield: 'Щит: бей, когда он опущен', heal: 'Лечение: мимо зоны не бей', trick: 'Обман: найди настоящую полоску' },
    pop: { perfect: 'Идеально!', early: 'Рано', deny: 'Упустил', blocked: 'Щит', heal: 'Лечится', explode: 'Бум!', steal: 'Украл', crit: 'Крит', saved: 'Серия цела', stand: 'Добей!', levelUp: 'Уровень', interest: 'Проценты' },
    hint: {
      wait: 'Отряд бьёт сам. Жди, пока здоровье дойдёт до золотой зоны', now: 'Бей!', first: 'Золото твоё. Каждое добивание подряд платит больше',
      buy: 'Хватает на улучшение. Урон расширяет зону', deny: 'Врага добил отряд: золота нет, серия пропала', early: 'Рано: это просто урон. Герой переводит дух',
      two: 'Врагов двое. Бей того, кто в зоне', perfect: 'В яркой части зоны золота вдвое больше', bomb: 'Бомбу бей только в зоне, иначе взорвётся', thief: 'Вора не упусти: унесёт золото',
      slime: 'Слизень делится надвое', ghost: 'У призрака полоска пропадает', knight: 'Броня: зона у рыцаря уже', troll: 'Тролль лечится сам', wolf: 'Волк слабее, но падает быстро', items: 'Открылись предметы: собери первый из двух деталей', mage: 'Маг бьёт редко и сильно, может увести добивание',
    },
    bossFail: 'Время вышло. Ещё волна, и он вернётся, уже раненый', chapterDone: 'Глава пройдена', away: 'Пока тебя не было', awayText: (h, xp, lv) => `Отряд тренировался ${h}: опыт +${xp}${lv ? `, уровней +${lv}` : ''}`,
    hours: (h) => (h >= 1 ? `${h.toFixed(1)} ч` : `${Math.max(1, Math.round(h * 60))} мин`),
    victory: 'Цитадель пала', victoryText: 'Ты прошёл все четыре главы.', time: 'Время', lastHits: 'Добил', perfects: 'Идеально', denied: 'Упустил', bestStreak: 'Лучшая серия', goOn: 'Играть дальше',
    sound: 'Звук', music: 'Музыка', shake: 'Тряска экрана', lang: 'Language: English', reset: 'Стереть прогресс', resetAsk: 'Стереть весь прогресс?', keys: 'Пробел: удар. 1, 2, 3: выбрать врага. H: рог. P: пауза.', boss_label: 'Босс', slow: 'Пока ты в магазине, время замедлено',
  },
  en: {
    title: 'Last Hit', tagline: 'Your squad does the damage. You get the gold if you strike last.',
    play: 'Play', resume: 'Continue', settings: 'Settings', close: 'Close', pause: 'Paused',
    wave: 'Wave', chapter: ['Meadow', 'Swamp', 'Ruins', 'Citadel'], endless: 'Endless',
    gold: 'gold', level: 'lv.', streak: 'streak', strike: 'Strike', horn: 'Horn',
    tabs: { hero: 'Hero', squad: 'Squad', items: 'Items', party: 'New run' },
    window: 'Strike window', windowHint: 'How long the squad takes to burn through your last-hit zone. A stronger squad leaves you less time. A stronger hero gives you more.',
    sec: 's', max: 'max', buy: 'Buy', locked: 'Unlocks at wave', perSec: 'per second', every: 'every',
    hero: {
      dmg: ['Damage', 'Wider last-hit zone'], cooldown: ['Speed', 'Shorter pause between strikes'], crit: ['Luck', 'Crits double the zone'],
      aim: ['Precision', 'Perfect hits are easier'], streak: ['Nerve', 'Higher cap on the streak bonus'],
    },
    squad: {
      sword: ['Swordsman', 'Hits once a second, like a clock'], archer: ['Archer', 'Quick, weak shots'],
      mage: ['Mage', 'Slow and heavy: watch the staff'], golem: ['Golem', 'One punch can decide everything'],
    },
    parts: { blade: 'Blade', glove: 'Glove', coin: 'Coin', clock: 'Clock', rune: 'Rune', banner: 'Banner' },
    partEffect: { blade: '+6% hero damage', glove: '−4% hero cooldown', coin: '+5% gold', clock: 'for recipes only', rune: '+3% crit', banner: '+6% squad damage' },
    items: {
      metronome: ['Metronome', 'A foe enters the zone: the squad freezes for 0.35 s'],
      greedaxe: ['Greed Axe', 'Perfect hits pay 60% more'],
      mastery: ['Master Glove', 'No cooldown after a last hit'],
      executioner: ['Executioner', 'Last-hit zone is 35% wider'],
      horn: ['War Horn', 'Button: the squad holds for 2 s, every 15 s'],
      chain: ['Chain Lightning', 'A last hit deals half damage to a neighbour'],
      piggy: ['Piggy Bank', '4% interest on gold after each wave'],
      eye: ['Eye', 'Shows the next squad hit on the health bar'],
      drum: ['War Drum', 'A last hit speeds up the squad for 5 s'],
      crown: ['Streak Crown', 'The first miss each wave keeps your streak'],
      golemheart: ['Golem Heart', '+40% squad damage, but it waits 0.4 s at the zone'],
      fate: ['Hand of Fate', 'A critical last hit pays triple'],
    },
    partsTitle: 'Parts', recipes: 'Recipes', slots: 'Equipped', emptySlot: 'empty', assemble: 'Build', dismantle: 'Take apart',
    itemsLocked: 'Parts go on sale at wave 3', part: 'Any part',
    cups: 'Cups', party: 'Run', partyText: 'You start from wave one, but cups buy bonuses that stay forever. Foes get a little tougher.',
    partyLocked: 'Unlocks after the swamp boss (wave 20)', partyReady: 'New run, cups', partyAsk: 'Start over? Gold, upgrades and items will be gone. Cups you get:', yes: 'Start', no: 'No',
    perks: {
      strength: ['Strength', '+10% hero damage'], wealth: ['Wealth', '+10% gold'], discipline: ['Discipline', '+10% squad damage'],
      headstart: ['Head Start', '+60 gold at the start'], steady: ['Steady', 'One more miss per wave keeps the streak'], hunter: ['Hunter', 'Perfect zone is 3% wider'],
      scholar: ['Scholar', '+15% experience'], haggler: ['Haggler', 'Prices are 4% lower'], secondwind: ['Second Wind', '+10 s in boss fights'], collector: ['Collector', 'Your first item stays with you'],
    },
    boss: {
      shieldbearer: ['Shieldbearer', 'Strike when the shield is down'], healer: ['Swamp Witch', 'Every strike outside the zone heals her'],
      trickster: ['Trickster', 'Two bars. The real one drops with every squad hit'], lord: ['Lord of the Citadel', 'Changes the rules mid-fight'],
    },
    rule: { shield: 'Shield: strike when it is down', heal: 'Healing: do not strike outside the zone', trick: 'Trick: find the real bar' },
    pop: { perfect: 'Perfect!', early: 'Too early', deny: 'Missed', blocked: 'Blocked', heal: 'Heals', explode: 'Boom!', steal: 'Stolen', crit: 'Crit', saved: 'Streak saved', stand: 'Finish it!', levelUp: 'Level', interest: 'Interest' },
    hint: {
      wait: 'The squad attacks on its own. Wait until the health reaches the golden zone', now: 'Strike!', first: 'The gold is yours. Every last hit in a row pays more',
      buy: 'You can afford an upgrade. Damage widens the zone', deny: 'The squad got the kill: no gold, the streak is gone', early: 'Too early: only damage. The hero catches a breath',
      two: 'Two foes now. Strike the one in the zone', perfect: 'The bright part of the zone pays double', bomb: 'Strike the bomb only in the zone, or it blows up', thief: 'Do not miss the thief: he takes your gold',
      slime: 'The slime splits in two', ghost: 'The ghost hides its health bar', knight: 'Armour: the zone is narrower', troll: 'The troll heals by itself', wolf: 'The wolf is weaker and falls fast', items: 'Items are open: build your first one from two parts', mage: 'The mage hits rarely but hard, and can steal your last hit',
    },
    bossFail: 'Time is up. One more wave and the boss is back, already wounded', chapterDone: 'Chapter complete', away: 'While you were away', awayText: (h, xp, lv) => `The squad trained for ${h}: +${xp} experience${lv ? `, +${lv} levels` : ''}`,
    hours: (h) => (h >= 1 ? `${h.toFixed(1)} h` : `${Math.max(1, Math.round(h * 60))} min`),
    victory: 'The Citadel has fallen', victoryText: 'You finished all four chapters.', time: 'Time', lastHits: 'Last hits', perfects: 'Perfect', denied: 'Missed', bestStreak: 'Best streak', goOn: 'Keep playing',
    sound: 'Sound', music: 'Music', shake: 'Screen shake', lang: 'Язык: русский', reset: 'Erase progress', resetAsk: 'Erase all progress?', keys: 'Space: strike. 1, 2, 3: pick a foe. H: horn. P: pause.', boss_label: 'Boss', slow: 'Time slows down while you shop',
  },
};

let lang = 'ru';
export const setLang = (next) => { lang = next in TEXT ? next : 'en'; document.documentElement.lang = lang; };
export const getLang = () => lang;
export const guessLang = () => ((navigator.languages ?? [navigator.language ?? 'en']).some((l) => /^(ru|be|kk|hy)/i.test(l)) ? 'ru' : 'en');
/** t('hero.dmg') возвращает текст, массив или функцию из словаря текущего языка. */
export const t = (path) => path.split('.').reduce((node, key) => node?.[key], TEXT[lang]) ?? path;
export const DICTIONARIES = TEXT;

const UNITS = ['', 'K', 'M', 'B', 'T', 'Q'];
export function short(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 100 && n % 1 > 0.05) return n.toFixed(1);
  if (n < 1000) return String(Math.floor(n));
  const i = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3));
  const v = n / 1000 ** i;
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + UNITS[i];
}
