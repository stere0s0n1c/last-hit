// node tools/sim.js [скорость игры]: сколько длится партия и где пустые места.
import { playParty, SKILLS } from './bot.js';

const minutes = (s) => (s / 60).toFixed(1);
for (const skill of Object.keys(SKILLS)) {
  const totals = [];
  for (let seed = 1; seed <= 6; seed += 1) {
    const { g, log } = playParty({ seed, skill });
    const gaps = log.buys.map(([t], i) => t - (log.buys[i - 1]?.[0] ?? 0));
    totals.push({ time: g.time, won: g.won, wave: g.bestWave, gap: Math.max(...gaps), buys: log.buys.length, ...log.results, fails: JSON.stringify(log.bossFails) });
    if (seed === 1 && skill === 'average') {
      console.log('волна | минута | окно с | урон | отряд/с | золото | уровень | серия');
      for (const [wave, w] of Object.entries(log.waves)) {
        if (wave % 3 === 1 || wave % 10 === 0) console.log([wave, minutes(w.at), w.window.toFixed(2), w.dmg.toFixed(0), w.dps.toFixed(0), w.gold.toFixed(0), w.level, w.streak].join(' | '));
      }
    }
  }
  console.log(`\n${skill}`);
  for (const t of totals) console.log(`${t.won ? 'прошёл' : 'НЕ прошёл'} за ${minutes(t.time)} мин, волна ${t.wave}, пауза между покупками до ${t.gap.toFixed(0)} с, покупок ${t.buys}, добил ${t.last}, идеально ${t.perfect ?? 0}, упустил ${t.deny ?? 0}, взрывов ${t.explode ?? 0}, боссы ${t.fails}`);
}
