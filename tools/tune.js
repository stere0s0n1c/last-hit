// Перебор чисел баланса: цель по минутам на конец каждой главы и по числу попыток на боссах.
import { BOSSES, BOSS, HERO, TUNE } from '../src/core/content.js';
import { foeHp } from '../src/core/balance.js';
import { playParty } from './bot.js';

const TARGET = { 11: 6, 21: 16, 31: 28, 41: 43 }; // минута, к которой средний бот закрывает главу
let dice = Number(process.argv[2] ?? 1);
const rnd = () => { dice = (dice * 48271) % 2147483647; return dice / 2147483647; };
const pick = (a, b) => a + (b - a) * rnd();

function sample() {
  return {
    hpGrow: [pick(1.15, 1.26), pick(1.14, 1.22), pick(1.11, 1.19), pick(1.08, 1.17)], goldGrow: pick(1.1, 1.14), milestone: pick(1.45, 1.6), hpBase: pick(18, 22), goldBase: pick(2.6, 3.8),
    boss: [pick(10, 26), pick(6, 14), pick(12, 30), pick(6, 14)], phaseHp: pick(0.3, 0.6), phaseTime: pick(35, 50),
    dmgGrow: pick(1.11, 1.15), squadGrow: pick(1.13, 1.18),
  };
}
function apply(v) {
  Object.assign(TUNE, { milestone: v.milestone, hpGrow: v.hpGrow, goldGrow: v.goldGrow, hpBase: v.hpBase, goldBase: v.goldBase });
  Object.keys(BOSSES).forEach((id, i) => { BOSSES[id].hp = v.boss[i]; });
  Object.assign(BOSS, { phaseHp: v.phaseHp, phaseTime: v.phaseTime });
  HERO.dmg.grow = v.dmgGrow;
  TUNE.squadGrow = v.squadGrow;
}
function score(v, seeds) {
  apply(v);
  let sum = 0;
  const info = [];
  const shares = [];
  for (let seed = 1; seed <= seeds; seed += 1) {
    const { g, log } = playParty({ seed, limit: 90 * 60 });
    for (const [wave, target] of Object.entries(TARGET)) {
      const at = (wave === '41' ? (g.won ? g.time : 5400) : log.waves[wave]?.at ?? 5400) / 60;
      sum += Math.log(at / target) ** 2 * 6;
    }
    for (const wave of [10, 20, 30, 40]) {
      const fails = log.bossFails[wave] ?? 0;
      sum += fails > 2 ? (fails - 2) * 0.5 : fails === 0 ? 0.25 : 0;
    }
    for (const w of [5, 15, 25, 35]) {
      const x = log.waves[w];
      const share = x ? x.dmg / foeHp(w) : 1;
      sum += Math.max(0, share - 0.45) * 6 + Math.max(0, 0.16 - share) * 12;
      if (seed === 1) shares.push(share.toFixed(2));
    }
    const gaps = log.buys.map(([t], i) => t - (log.buys[i - 1]?.[0] ?? 0));
    sum += Math.max(0, Math.max(...gaps) - 90) / 60;
    info.push([11, 21, 31].map((w) => ((log.waves[w]?.at ?? 0) / 60).toFixed(0)).join('/') + '/' + (g.time / 60).toFixed(0) + ' ' + JSON.stringify(log.bossFails));
  }
  info.push('доля зоны ' + shares.join(' '));
  return { sum: sum / seeds, info };
}

let best = { sum: Infinity };
const started = Date.now();
while (Date.now() - started < Number(process.argv[3] ?? 60) * 1000) {
  const v = best.v && rnd() < 0.7 ? mutate(best.v) : sample();
  const quick = score(v, 2);
  if (quick.sum > best.sum * 1.3) continue;
  const full = score(v, 6);
  if (full.sum < best.sum) best = { ...full, v };
}
function mutate(v) {
  const s = sample();
  const out = { ...v, boss: [...v.boss] };
  for (const key of Object.keys(v)) {
    if (rnd() > 0.35) continue;
    if (Array.isArray(v[key])) out[key] = v[key].map((x, i) => (rnd() < 0.5 ? x + (s[key][i] - x) * 0.4 : x));
    else out[key] = v[key] + (s[key] - v[key]) * 0.4;
  }
  return out;
}
console.log(best.sum.toFixed(3), JSON.stringify(best.v, (k, x) => (typeof x === 'number' ? Number(x.toFixed(3)) : x)));
console.log(best.info.join('\n'));
