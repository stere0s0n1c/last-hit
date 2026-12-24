// Бот со средней меткостью проходит первую партию. Спека: 35–60 минут, между покупками не больше трёх минут.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playParty } from '../tools/bot.js';

const parties = [1, 2, 3, 4, 5, 6].map((seed) => playParty({ seed, limit: 2 * 3600 }));

test('бот проходит все четыре главы за 35–60 минут', () => {
  for (const { g } of parties) {
    assert.equal(g.won, true);
    assert.ok(g.time > 33 * 60 && g.time < 60 * 60, `${(g.time / 60).toFixed(1)} мин`);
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

test('слабый игрок тоже доходит до конца', () => {
  const { g } = playParty({ seed: 3, skill: 'weak', limit: 3 * 3600 });
  assert.equal(g.won, true);
});
