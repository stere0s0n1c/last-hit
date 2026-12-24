// Ожидаемые числа посчитаны руками, а не взяты из кода.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assemble, away, blowHorn, buyHero, buyPart, buyPerk, buySquad, canAssemble, createGame, cupsReady, dismantle, inZone,
  missingParts, newParty, power, priceHero, priceSquad, squadDps, startWave, strike, tick, zoneOf,
} from '../src/core/game.js';

/** Поле с одним врагом нужного вида и точным здоровьем. */
function arena(kind = 'goblin', hp = 100, extra = {}) {
  const g = createGame({ seed: 5 });
  g.field = [{ id: 900, kind, hp, max: 100, gold: 10, armor: 1, age: 1, calm: 0, seen: false, boss: false, ...extra }];
  g.left = 0;
  g.events = [];
  return g;
}
const types = (g) => g.events.map((e) => e.t);
const run = (g, seconds, step = 1 / 60) => { for (let t = 0; t < seconds - 1e-9; t += step) tick(g, step); };
/** Отряд молчит: удобно проверять только героя. */
const quiet = (g) => { for (const u of Object.values(g.squad)) u.level = 0; return g; };

test('начало: урон героя 6, отряд бьёт 3 раз в секунду, окно около двух секунд', () => {
  const g = createGame();
  assert.equal(power(g).damage, 6);
  assert.equal(squadDps(g), 3);
  assert.equal(zoneOf(g, { armor: 1 }) / squadDps(g), 2);
});

test('клик в зоне убивает врага и даёт золото', () => {
  const g = arena('goblin', 6);
  assert.equal(strike(g), 'last');
  assert.equal(g.gold, 10);
  assert.equal(g.streak, 1);
  assert.equal(g.field.length, 0);
});

test('граница зоны: 6 здоровья это добивание, 6.01 ещё нет', () => {
  assert.equal(inZone(arena(), { hp: 6, armor: 1 }), true);
  assert.equal(inZone(arena(), { hp: 6.01, armor: 1 }), false);
});

test('клик раньше времени наносит урон, золота нет, перезарядка секунда', () => {
  const g = quiet(arena('goblin', 50));
  assert.equal(strike(g), 'early');
  assert.equal(g.field[0].hp, 44);
  assert.equal(g.gold, 0);
  assert.equal(strike(g), 'cooldown');
  run(g, 0.95);
  assert.equal(strike(g), 'cooldown');
  run(g, 0.1);
  assert.equal(strike(g), 'early');
});

test('врага добил отряд: золота нет, серия сброшена, часть опыта есть', () => {
  const g = arena('goblin', 2);
  g.streak = 7;
  run(g, 1.1);
  assert.equal(g.gold, 0);
  assert.equal(g.streak, 0);
  assert.equal(g.run.denied, 1);
  assert.ok(Math.abs(g.xp - 4.8) < 1e-9, `опыт 10 * 0.8 * 0.6 = 4.8, а не ${g.xp}`);
  assert.ok(types(g).includes('deny') && types(g).includes('streakLost'));
});

test('идеальный удар удваивает золото: зона 6, идеально до 1.5', () => {
  const exact = arena('goblin', 1.5);
  assert.equal(strike(exact), 'perfect');
  assert.equal(exact.gold, 20);
  const above = arena('goblin', 1.51);
  assert.equal(strike(above), 'last');
  assert.equal(above.gold, 10);
});

test('серия даёт 5% за удар и упирается в потолок 100%', () => {
  const g = arena('goblin', 6);
  g.streak = 4;
  strike(g);
  assert.equal(g.gold, 12);
  const top = arena('goblin', 6);
  top.streak = 300;
  strike(top);
  assert.equal(top.gold, 20);
});

test('рыцарь: броня 0.7 сужает зону до 4.2', () => {
  assert.ok(Math.abs(zoneOf(arena(), { armor: 0.7 }) - 4.2) < 1e-9);
  const g = arena('knight', 5, { armor: 0.7 });
  assert.equal(strike(g), 'early');
  assert.ok(Math.abs(g.field[0].hp - 0.8) < 1e-9);
});

test('тролль лечится на 3% в секунду', () => {
  const g = quiet(arena('troll', 50));
  run(g, 2);
  assert.ok(Math.abs(g.field[0].hp - 56) < 0.1, String(g.field[0].hp));
});

test('вор, которого упустили, уносит 5% золота', () => {
  const g = arena('thief', 1);
  g.gold = 200;
  run(g, 1.1);
  assert.equal(g.gold, 190);
});

test('слизень делится на двух мелких, каждый с половиной награды', () => {
  const g = arena('slime', 5);
  strike(g);
  assert.deepEqual(g.field.map((f) => [f.kind, f.hp, f.gold]), [['slimelet', 35, 5], ['slimelet', 35, 5]]);
});

test('бомба: клик мимо зоны взрывает её, пауза 2.4 с и серия пропала', () => {
  const g = quiet(arena('bomb', 60));
  g.streak = 5;
  strike(g);
  assert.equal(g.hero.cd, 2.4);
  assert.equal(g.streak, 0);
  assert.ok(types(g).includes('explode'));
});

const boss = (kind, hp, extra = {}) => arena(kind, hp, { boss: true, phase: 0, stand: 0, shield: false, fake: 1, swap: false, ...extra });

test('босса отряд не добивает: стоит на 1 здоровья 2.5 с и лечится до 30%', () => {
  const g = boss('shieldbearer', 2, { rule: 'none' });
  run(g, 1.05);
  assert.equal(g.field[0].hp, 1);
  assert.ok(types(g).includes('stand'));
  run(g, 2.3);
  assert.equal(g.field[0].hp, 1);
  quiet(g);
  run(g, 0.3);
  assert.equal(g.field[0].hp, 30);
});

test('щит: удар в поднятый щит не проходит', () => {
  const g = boss('shieldbearer', 5, { rule: 'shield', shield: true });
  assert.equal(strike(g), 'blocked');
  assert.equal(g.field[0].hp, 5);
  assert.ok(g.hero.cd > 0);
});

test('щит опущен 1.6 с, потом поднят 1.7 с', () => {
  const g = quiet(boss('shieldbearer', 100, { rule: 'shield', age: 0 }));
  run(g, 1.5);
  assert.equal(g.field[0].shield, false);
  run(g, 0.3);
  assert.equal(g.field[0].shield, true);
  run(g, 1.6);
  assert.equal(g.field[0].shield, false);
});

test('лекарь за промах получает 12% здоровья: 50 - 6 + 12 = 56', () => {
  const g = quiet(boss('healer', 50, { rule: 'heal' }));
  strike(g);
  assert.equal(g.field[0].hp, 56);
});

test('последний босс меняет правило после каждого добивания и падает на третьем', () => {
  const g = quiet(boss('lord', 3, { rule: 'shield' }));
  const seen = [g.field[0].rule];
  for (let i = 0; i < 2; i += 1) {
    assert.equal(strike(g), 'phase');
    seen.push(g.field[0].rule);
    assert.equal(g.field[0].hp, 50);
    Object.assign(g.field[0], { hp: 3, shield: false });
    g.hero.cd = 0;
  }
  assert.deepEqual(seen, ['shield', 'heal', 'trick']);
  assert.ok(['last', 'perfect'].includes(strike(g)));
  assert.equal(g.field.length, 0);
});

test('время боя вышло: откат на одну волну', () => {
  const g = quiet(createGame());
  startWave(g, 10);
  run(g, 62);
  assert.equal(g.wave, 9);
  assert.equal(g.bestWave, 10);
  assert.ok(types(g).includes('bossFail'));
});

test('после двух поражений босс приходит с 84% здоровья, после победы рана забыта', () => {
  const bossAfter = (wounds) => {
    const g = quiet(createGame({ seed: 11 }));
    g.wounds = wounds;
    startWave(g, 10);
    run(g, 0.5);
    return g.field[0].max;
  };
  assert.ok(Math.abs(bossAfter(2) / bossAfter(0) - 0.84) < 1e-9);
  assert.ok(Math.abs(bossAfter(99) / bossAfter(0) - 0.6) < 1e-9, 'не ниже 60%');
  const g = boss('shieldbearer', 3, { rule: 'none' });
  g.wounds = 3;
  strike(g);
  assert.equal(g.wounds, 0);
});

test('покупка снимает цену, без золота не проходит, максимум не превысить', () => {
  const g = createGame();
  assert.equal(buyHero(g, 'dmg'), false);
  g.gold = 8;
  assert.equal(buyHero(g, 'dmg'), true);
  assert.equal(g.gold, 0);
  assert.ok(Math.abs(power(g).damage - 7.2) < 1e-9);
  assert.equal(priceHero(g, 'dmg'), 9, '8 * 1.124 = 8.992');
  g.gold = 1e12;
  while (buyHero(g, 'cooldown'));
  assert.equal(g.hero.up.cooldown, 10);
  assert.equal(priceHero(g, 'cooldown'), Infinity);
});

test('лучница открывается с четвёртой волны', () => {
  const g = createGame();
  g.gold = 1e6;
  assert.equal(buySquad(g, 'archer'), false);
  g.bestWave = 4;
  assert.equal(priceSquad(g, 'archer'), 45);
  assert.equal(buySquad(g, 'archer'), true);
  assert.equal(g.squad.archer.level, 1);
});

test('рецепт: детали уходят в предмет, разбор их возвращает', () => {
  const g = createGame();
  g.gold = 1e6;
  assert.deepEqual(missingParts(g, 'mastery'), ['glove', 'glove']);
  buyPart(g, 'glove');
  assert.deepEqual(missingParts(g, 'mastery'), ['glove']);
  assert.equal(canAssemble(g, 'mastery'), false);
  buyPart(g, 'glove');
  assert.equal(assemble(g, 'mastery'), true);
  assert.equal(g.parts.glove, 0);
  assert.equal(assemble(g, 'mastery'), false);
  assert.equal(dismantle(g, 'mastery'), true);
  assert.equal(g.parts.glove, 2);
});

test('слотов четыре', () => {
  const g = createGame();
  g.gold = 1e9;
  for (const id of Object.keys(g.parts)) g.parts[id] = 9;
  for (const item of ['metronome', 'greedaxe', 'mastery', 'horn']) assert.equal(assemble(g, item), true, item);
  assert.equal(assemble(g, 'drum'), false);
});

const withItem = (g, ...items) => { g.items = items; return g; };

test('предметы делают то, что написано', () => {
  const metronome = withItem(arena('goblin', 5), 'metronome');
  metronome.squad.sword.t = 1;
  run(metronome, 0.3);
  assert.equal(metronome.field[0].hp, 5, 'метроном: отряд ждёт 0.35 с у зоны');
  run(metronome, 0.12);
  assert.equal(metronome.field[0].hp, 2);

  const greed = withItem(arena('goblin', 1), 'greedaxe');
  strike(greed);
  assert.equal(greed.gold, 26);

  const mastery = withItem(arena('goblin', 5), 'mastery');
  strike(mastery);
  assert.equal(mastery.hero.cd, 0);

  assert.ok(Math.abs(zoneOf(withItem(arena(), 'executioner'), { armor: 1 }) - 8.1) < 1e-9);

  const horn = withItem(arena('goblin', 50), 'horn');
  assert.equal(blowHorn(horn), true);
  run(horn, 1.9);
  assert.equal(horn.field[0].hp, 50);
  assert.equal(blowHorn(horn), false);

  const chain = withItem(arena('goblin', 5), 'chain');
  chain.field.push({ ...chain.field[0], id: 901, hp: 40 });
  strike(chain, 900);
  assert.equal(chain.field[0].hp, 37);

  const drum = withItem(arena('goblin', 5), 'drum');
  strike(drum);
  assert.equal(squadDps(drum), 3.75);

  const crown = withItem(arena('goblin', 1), 'crown');
  crown.streak = 9;
  crown.left = 1;
  run(crown, 1.05);
  assert.equal(crown.streak, 9);

  assert.ok(Math.abs(squadDps(withItem(arena(), 'golemheart')) - 4.2) < 1e-9);

  const piggy = withItem(arena('goblin', 5), 'piggy');
  piggy.gold = 100;
  strike(piggy);
  tick(piggy, 0.01);
  assert.ok(Math.abs(piggy.gold - 114.4) < 1e-9, `110 + 4% = 114.4, а не ${piggy.gold}`);
});

test('рука судьбы: добивание критом стоит втрое', () => {
  let crits = 0;
  for (let seed = 1; seed < 200; seed += 1) {
    const g = withItem(arena('goblin', 6), 'fate');
    g.seed = seed;
    g.hero.up.crit = 12;
    strike(g);
    if (g.gold === 30) crits += 1;
    else assert.equal(g.gold, 10);
  }
  assert.ok(crits > 50 && crits < 95, `шанс 36%: из 199 ожидаем около 72, вышло ${crits}`);
});

test('новая партия открывается после второго босса и сохраняет бонусы', () => {
  const g = createGame();
  g.bestWave = 20;
  assert.equal(newParty(g), null);
  g.bestWave = 25;
  g.run.perfect = 16;
  assert.equal(cupsReady(g), 8, '(25 - 15) / 2.5 + корень из 16');
  const next = newParty(g);
  assert.deepEqual([next.party, next.cups, next.wave, next.gold], [2, 8, 1, 0]);
  assert.equal(buyPerk(next, 'strength'), true);
  assert.equal(next.cups, 7);
  assert.ok(Math.abs(power(next).damage - 6.6) < 1e-9);
});

test('без вкладки отряд копит опыт, но не дольше восьми часов', () => {
  const g = createGame();
  assert.equal(away(g, 3600).hours, 1);
  const day = away(createGame(), 86400);
  assert.equal(day.hours, 8);
  assert.equal(away(createGame(), -50).hours, 0);
});

test('одно зерно, одна партия: два прогона совпадают до последней цифры', () => {
  const play = () => {
    const g = createGame({ seed: 42 });
    for (let i = 0; i < 60 * 120; i += 1) {
      tick(g, 1 / 60);
      if (g.field[0] && inZone(g, g.field[0])) strike(g);
      g.events = [];
    }
    return g;
  };
  assert.deepEqual(play(), play());
});
