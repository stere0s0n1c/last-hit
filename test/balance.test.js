// Бот со средней меткостью проходит первую партию. Спека: 35–60 минут, между покупками не больше трёх минут.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playParty } from '../tools/bot.js';

const parties = Array.from({ length: 16 }, (_, i) => i + 1).map((seed) => playParty({ seed, limit: 2 * 3600 }));

test('бот проходит все четыре главы: в среднем 35–50 минут, ни одной партии короче 30 и длиннее 60', () => {
  for (const { g } of parties) {
    assert.equal(g.won, true);
    assert.ok(g.time > 30 * 60 && g.time < 60 * 60, `${(g.time / 60).toFixed(1)} мин`);
  }
  const average = parties.reduce((sum, { g }) => sum + g.time, 0) / parties.length / 60;
  assert.ok(average > 35 && average < 50, `в среднем ${average.toFixed(1)} мин`);
});

test('между покупками проходит меньше трёх минут', () => {
  for (const { log } of parties) {
    const gaps = log.buys.map(([t], i) => t - (log.buys[i - 1]?.[0] ?? 0));
    assert.ok(Math.max(...gaps) < 180, `${Math.max(...gaps).toFixed(0)} с`);
  }
});

test('ни один босс не держит дольше пяти попыток', () => {
  for (const { log } of parties) for (const [wave, fails] of Object.entries(log.bossFails)) assert.ok(fails <= 5, `волна ${wave}: ${fails}`);
});

test('одной стороной не выиграть: за час ни герой без отряда, ни отряд без героя игру не проходят', () => {
  const hero = playParty({ seed: 2, plan: 'hero', limit: 3600 }).g;
  const squad = playParty({ seed: 2, plan: 'squad', limit: 3600 }).g;
  assert.ok(!hero.won && hero.bestWave <= 20, `герой дошёл до ${hero.bestWave}, знахарку без отряда не пройти`);
  assert.ok(!squad.won && squad.bestWave <= 30, `отряд дошёл до ${squad.bestWave}`);
});

test('слабый игрок тоже доходит до конца', () => {
  const { g } = playParty({ seed: 3, skill: 'weak', limit: 3 * 3600 });
  assert.equal(g.won, true);
});
