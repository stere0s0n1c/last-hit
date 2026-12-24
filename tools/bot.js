// Бот со средней меткостью: видит поле с задержкой, иногда ошибается и покупает не идеально.
import { FOES, HERO, ITEMS, LAST_WAVE, PARTS, SQUAD } from '../src/core/content.js';
import {
  assemble, blowHorn, buyHero, buyPart, buySquad, canAssemble, createGame, inZone, missingParts, power, priceHero,
  pricePart, priceSquad, squadDps, strike, tick, zoneOf,
} from '../src/core/game.js';

export const SKILLS = {
  weak: { react: 0.42, spread: 0.12, slip: 0.16, eager: 0.5 },
  average: { react: 0.3, spread: 0.08, slip: 0.08, eager: 0.7 },
  strong: { react: 0.22, spread: 0.05, slip: 0.03, eager: 0.9 },
};
const WANTED = ['mastery', 'metronome', 'greedaxe', 'executioner'];

/** plan: 'mix' держит окно около секунды, 'hero' и 'squad' качают только одну сторону. */
export function playParty({ seed = 1, skill = 'average', plan: taste = 'mix', limit = 3 * 3600, game = null, until = LAST_WAVE } = {}) {
  const s = SKILLS[skill];
  const g = game ?? createGame({ seed });
  let dice = seed * 7919 + 13;
  const random = () => ((dice = (dice * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const log = { waves: {}, buys: [], results: {}, bossFails: {}, clicks: 0 };
  const dt = 1 / 60;
  let plan = null;
  let shopAt = 3;

  while (g.time < limit && !(g.won || g.wave > until)) {
    tick(g, dt);
    for (const e of g.events) {
      if (e.t === 'wave' && !log.waves[e.wave]) {
        log.waves[e.wave] = { at: g.time, window: zoneOf(g, { armor: 1 }) / Math.max(0.01, squadDps(g)), gold: g.gold, dps: squadDps(g), dmg: power(g).damage, level: g.level, streak: g.streak };
      }
      if (e.t === 'bossFail') log.bossFails[e.wave] = (log.bossFails[e.wave] ?? 0) + 1;
      if (['last', 'deny', 'explode', 'blocked', 'steal'].includes(e.t)) log.results[e.t] = (log.results[e.t] ?? 0) + 1;
      if (e.t === 'last' && e.perfect) log.results.perfect = (log.results.perfect ?? 0) + 1;
    }
    g.events.length = 0;

    if (plan && g.time >= plan.at) {
      if (strike(g, plan.id) !== 'cooldown') log.clicks += 1;
      plan = null;
    }
    if (!plan && g.hero.cd <= 0) plan = decide(g, s, random);
    if (g.time >= shopAt) {
      const bought = shop(g, random, taste);
      if (bought) log.buys.push([g.time, g.wave, bought]);
      shopAt = g.time + (bought ? 1.2 : 2);
    }
  }
  return { g, log };
}

function decide(g, s, random) {
  const p = power(g);
  const delay = Math.max(0.08, s.react + (random() + random() - 1) * s.spread * 2);
  for (const foe of g.field) {
    if (foe.shield || foe.hidden) continue;
    if (inZone(g, foe, p)) return { at: g.time + delay, id: foe.id };
  }
  const foe = g.field.find((f) => !f.shield && f.age > 0.3);
  if (!foe) return null;
  const dps = squadDps(g) / Math.max(1, g.field.length);
  const zone = zoneOf(g, foe, p);
  const toZone = (foe.hp - zone) / Math.max(0.01, dps);
  if (random() < s.slip / 40 && toZone < 0.6) return { at: g.time + 0.05, id: foe.id };
  if (foe.kind === 'bomb' || (foe.boss && foe.rule === 'heal')) return null;
  // Ранний удар имеет смысл, если герой успеет перезарядиться до зоны.
  const after = (foe.hp - p.damage * foe.armor - zone) / Math.max(0.01, dps);
  if (after > p.cooldown * 0.9 && random() < s.eager / 6) return { at: g.time + 0.1, id: foe.id };
  // Отряд слишком слаб, чтобы довести врага до зоны: герой бьёт сам, первым ударом ослабляет, вторым добивает.
  const heal = (FOES[foe.kind]?.regen ?? 0) * foe.max;
  if ((foe.hp - zone) / Math.max(0.01, dps - heal) > p.cooldown + 1 && random() < s.eager / 6) return { at: g.time + 0.1, id: foe.id };
  if (foe.items?.includes?.('horn')) blowHorn(g);
  return null;
}

function shop(g, random, taste) {
  for (const item of WANTED) {
    if (canAssemble(g, item) && assemble(g, item)) return `item:${item}`;
  }
  const window = zoneOf(g, { armor: 1 }) / Math.max(0.01, squadDps(g));
  const options = [];
  if (taste !== 'squad') for (const id of Object.keys(HERO)) {
    const price = priceHero(g, id);
    if (price <= g.gold) options.push([id === 'dmg' ? (window < 1.1 ? 4 : 1.6) : 1, price, () => buyHero(g, id), `hero:${id}`]);
  }
  if (taste !== 'hero') for (const id of Object.keys(SQUAD)) {
    const price = priceSquad(g, id);
    if (price <= g.gold) options.push([window > 1.1 ? 2.4 : 0.5, price, () => buySquad(g, id), `squad:${id}`]);
  }
  const goal = WANTED.find((item) => !g.items.includes(item));
  if (goal && g.wave > 5 && pricePart(g) <= g.gold) {
    const part = missingParts(g, goal)[0];
    if (part && part in PARTS && ITEMS[goal]) options.push([1.6, pricePart(g), () => buyPart(g, part), `part:${part}`]);
  }
  if (options.length === 0) return null;
  const best = options.map(([value, price, buy, name]) => ({ score: (value * (0.7 + random() * 0.6)) / Math.sqrt(price), buy, name })).sort((a, b) => b.score - a.score)[0];
  return best.buy() ? best.name : null;
}
