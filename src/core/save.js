// Сохранение: только простые данные, с проверкой при чтении. Битое или чужое сохранение не роняет игру.
import { SAVE_VERSION, createGame, startWave } from './game.js';
import { HERO, ITEMS, ITEM_SLOTS, PARTS, PERKS, SQUAD } from './content.js';

export const SAVE_KEY = 'last-hit.save';

export function serialize(g, now = 0) {
  const { events, field, ...rest } = g;
  return JSON.stringify({ ...rest, savedAt: now });
}

const num = (value, min = 0, max = Number.MAX_VALUE) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('bad number');
  return Math.min(max, Math.max(min, value));
};
const int = (value, min, max) => Math.floor(num(value, min, max));
const levels = (saved, table) => Object.fromEntries(Object.keys(table).map((id) => [id, int(saved?.[id] ?? 0, 0, table[id].max ?? 1e6)]));

/** Возвращает { game, savedAt } или null, если строка не читается. */
export function restore(text) {
  try {
    const s = JSON.parse(text);
    if (s?.v !== SAVE_VERSION) return null;
    const g = createGame({ seed: int(s.seed, -2147483648, 2147483647), party: int(s.party, 1), cups: int(s.cups), perks: levels(s.perks, PERKS) });
    Object.assign(g, { gold: num(s.gold), xp: num(s.xp), level: int(s.level, 1), won: s.won === true, streak: int(s.streak), time: num(s.time), wounds: int(s.wounds ?? 0) });
    g.hero.up = levels(s.hero?.up, HERO);
    for (const id of Object.keys(SQUAD)) g.squad[id].level = int(s.squad?.[id]?.level ?? 0, id === 'sword' ? 1 : 0);
    g.parts = levels(s.parts, PARTS);
    g.items = [...new Set(Array.isArray(s.items) ? s.items : [])].filter((id) => id in ITEMS).slice(0, ITEM_SLOTS);
    for (const key of Object.keys(g.stats)) g.stats[key] = num(s.stats?.[key] ?? 0);
    for (const key of Object.keys(g.run)) g.run[key] = num(s.run?.[key] ?? 0);
    g.bestWave = int(s.bestWave, 1);
    startWave(g, int(s.wave, 1, g.bestWave));
    g.events = [];
    return { game: g, savedAt: num(s.savedAt ?? 0) };
  } catch {
    return null;
  }
}
