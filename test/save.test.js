import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, power, tick } from '../src/core/game.js';
import { restore, serialize } from '../src/core/save.js';

const played = () => {
  const g = createGame({ seed: 9, party: 2, cups: 3 });
  Object.assign(g, { gold: 512.5, xp: 11, level: 6, bestWave: 17, wave: 15, streak: 8 });
  g.hero.up.dmg = 12;
  g.squad.archer.level = 3;
  g.parts.coin = 2;
  g.items = ['mastery', 'horn'];
  g.stats.last = 77;
  return g;
};

test('сохранил и открыл: прогресс на месте', () => {
  const before = played();
  const { game, savedAt } = restore(serialize(before, 1700000000000));
  assert.equal(savedAt, 1700000000000);
  for (const key of ['party', 'cups', 'gold', 'xp', 'level', 'bestWave', 'wave', 'streak', 'items', 'parts', 'stats', 'hero', 'perks']) {
    assert.deepEqual(game[key], { ...before, hero: { cd: 0, up: before.hero.up } }[key], key);
  }
  assert.equal(game.squad.archer.level, 3);
  assert.equal(power(game).damage, power(before).damage);
  tick(game, 1);
});

test('битое сохранение не роняет игру', () => {
  for (const text of ['', 'null', '{', '[]', '{"v":0}', '{"v":1}', '{"v":1,"gold":"много"}', JSON.stringify({ ...played(), gold: null })]) {
    assert.equal(restore(text), null, text.slice(0, 30));
  }
});

test('подделанные числа зажаты в пределы', () => {
  const s = JSON.parse(serialize(played()));
  s.hero.up.cooldown = 999;
  s.items = ['horn', 'horn', 'чужое', 'drum', 'eye', 'crown', 'fate'];
  s.wave = 400;
  const { game } = restore(JSON.stringify(s));
  assert.equal(game.hero.up.cooldown, 10);
  assert.deepEqual(game.items, ['horn', 'drum', 'eye', 'crown']);
  assert.equal(game.wave, 17);
});
