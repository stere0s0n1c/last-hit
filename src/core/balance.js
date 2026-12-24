// Все формулы в одном месте. Числа подобраны ботом из tools/sim.js.
import { BOSS, BOSSES, CHAPTERS, HERO, SQUAD, TUNE, WAVES_PER_CHAPTER } from './content.js';

export const chapterIndex = (wave) => Math.min(CHAPTERS.length - 1, Math.floor((wave - 1) / WAVES_PER_CHAPTER));
export const chapterOf = (wave) => CHAPTERS[chapterIndex(wave)];
export const isBossWave = (wave) => wave % WAVES_PER_CHAPTER === 0;
export const foesInWave = (wave) => (isBossWave(wave) ? 1 : TUNE.foes[chapterIndex(wave)] + Math.floor(((wave - 1) % WAVES_PER_CHAPTER) / TUNE.foesStep));

const partyFactor = (party) => 1 + (party - 1) * 0.6;
export function foeHp(wave, party = 1) {
  let hp = TUNE.hpBase * partyFactor(party);
  for (let w = 2; w <= wave; w += 1) hp *= TUNE.hpGrow[chapterIndex(w)];
  return hp;
}
export const foeGold = (wave, party = 1) => TUNE.goldBase * TUNE.goldGrow ** (wave - 1) * partyFactor(party);
export const bossHp = (wave, party = 1) => foeHp(wave, party) * BOSSES[chapterOf(wave).boss].hp;
export const bossGold = (wave, party = 1) => foeGold(wave, party) * BOSS.gold;

// Каждые десять уровней скачок в полтора раза: есть к чему копить.
const milestone = (level) => TUNE.milestone ** Math.floor(level / 10);
export const heroBaseDamage = (level) => (6 + 1.2 * level) * milestone(level);
export const squadDamage = (id, level) => (level < 1 ? 0 : SQUAD[id].dmg * (1 + 0.5 * (level - 1)) * milestone(level));

export const heroCost = (id, level) => Math.round(HERO[id].cost * HERO[id].grow ** level);
export const squadCost = (id, level) => Math.round(SQUAD[id].cost * TUNE.squadGrow ** level);
export const partCost = (wave) => Math.round(foeGold(wave) * 9);
export const itemCost = (wave) => Math.round(foeGold(wave) * 6);
export const perkCost = (base, level) => base * (level + 1);

export const xpForLevel = (level) => Math.round(24 * 1.28 ** (level - 1));
export const cupsForWave = (wave, perfect) => Math.floor(Math.max(0, wave - 15) / 2.5) + Math.floor(Math.sqrt(perfect));
