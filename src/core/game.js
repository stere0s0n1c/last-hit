// Правила игры без единой строчки про экран. Всё, что произошло за тик, складывается в g.events.
import { nextRandom } from './rng.js';
import { BOSS, BOSSES, FOES, HERO, ITEMS, ITEM_SLOTS, LAST_WAVE, PARTS, PERKS, SQUAD } from './content.js';
import {
  bossGold, bossHp, chapterOf, cupsForWave, foeGold, foeHp, foesInWave, heroBaseDamage, heroCost, isBossWave,
  itemCost, partCost, perkCost, squadCost, squadDamage, xpForLevel,
} from './balance.js';

export const SAVE_VERSION = 1;
const zeros = (table) => Object.fromEntries(Object.keys(table).map((id) => [id, 0]));

export function createGame({ seed = 1, party = 1, cups = 0, perks = zeros(PERKS), total = null } = {}) {
  const g = {
    v: SAVE_VERSION, seed, party, cups, perks, time: 0,
    gold: 0, xp: 0, level: 1, wave: 1, bestWave: 1, won: false,
    hero: { cd: 0, up: zeros(HERO) },
    squad: Object.fromEntries(Object.keys(SQUAD).map((id) => [id, { level: id === 'sword' ? 1 : 0, t: 0 }])),
    streak: 0, wounds: 0, parts: zeros(PARTS), items: [],
    horn: 0, hornCd: 0, drum: 0, crownUsed: false, forgiven: 0,
    field: [], left: 0, spawnIn: 0, bossTime: 0, nextId: 1,
    stats: total ?? { last: 0, perfect: 0, denied: 0, bestStreak: 0, gold: 0 },
    run: { last: 0, perfect: 0, denied: 0 },
    events: [],
  };
  g.gold = perks.headstart * 60;
  startWave(g, 1);
  return g;
}

const has = (g, item) => g.items.includes(item);
const random = (g) => nextRandom(g);
const emit = (g, t, data = {}) => g.events.push({ t, ...data });

/** Итоговые числа героя и отряда с учётом прокачки, деталей, предметов и бонусов. */
export function power(g) {
  const { up } = g.hero;
  const p = g.parts;
  return {
    damage: heroBaseDamage(up.dmg) * (1 + 0.04 * (g.level - 1)) * (1 + 0.06 * p.blade) * (1 + 0.1 * g.perks.strength),
    zone: has(g, 'executioner') ? 1.35 : 1,
    cooldown: Math.max(0.3, 0.92 ** up.cooldown * (1 - 0.04 * p.glove)),
    crit: Math.min(0.75, 0.03 * up.crit + 0.03 * p.rune),
    perfect: Math.min(0.7, 0.25 + 0.035 * up.aim + 0.03 * g.perks.hunter),
    streakCap: 1 + 0.2 * up.streak,
    gold: (1 + 0.05 * p.coin) * (1 + 0.1 * g.perks.wealth),
    squad: (1 + 0.06 * p.banner) * (1 + 0.1 * g.perks.discipline) * (has(g, 'golemheart') ? 1.4 : 1),
    haste: 1 + (g.drum > 0 ? 0.25 : 0),
  };
}

export const squadDps = (g) => {
  const p = power(g);
  return Object.keys(SQUAD).reduce((sum, id) => sum + squadDamage(id, g.squad[id].level) / SQUAD[id].interval, 0) * p.squad * p.haste;
};

/** Сколько здоровья должно остаться, чтобы удар героя стал последним. */
export const zoneOf = (g, foe, p = power(g)) => p.damage * p.zone * (foe.armor ?? 1);
export const inZone = (g, foe, p) => foe.hp <= zoneOf(g, foe, p);
export const streakBonus = (g, p = power(g)) => Math.min(p.streakCap, g.streak * 0.05);

/** Начать волну заново: новый набор врагов, таймер босса, свежие «прощения». */
export function startWave(g, wave) {
  g.wave = wave;
  g.bestWave = Math.max(g.bestWave, wave);
  g.field = [];
  g.left = foesInWave(wave);
  g.spawnIn = 0.4;
  g.crownUsed = false;
  g.forgiven = g.perks.steady;
  g.bossTime = isBossWave(wave) ? BOSS.time + g.perks.secondwind * 10 : 0;
  emit(g, 'wave', { wave, boss: isBossWave(wave) });
}

function spawn(g) {
  const chapter = chapterOf(g.wave);
  const boss = isBossWave(g.wave);
  const kind = boss ? chapter.boss : chapter.foes[Math.floor(random(g) * chapter.foes.length)];
  const base = boss ? { hp: 1, gold: 1 } : FOES[kind];
  // Проиграл боссу: он возвращается раненым, поэтому застрять на нём нельзя.
  const wound = 1 - BOSS.wound * Math.min(BOSS.woundMax, g.wounds);
  const hp = (boss ? bossHp(g.wave, g.party) * wound : foeHp(g.wave, g.party) * base.hp) * (0.92 + random(g) * 0.16);
  addFoe(g, kind, base, hp, (boss ? bossGold(g.wave, g.party) : foeGold(g.wave, g.party) * base.gold), boss);
  g.left -= 1;
}

function addFoe(g, kind, base, hp, gold, boss = false) {
  const foe = { id: g.nextId++, kind, hp, max: hp, gold, armor: base.armor ?? 1, age: 0, calm: 0, seen: false, boss };
  if (boss) Object.assign(foe, { rule: BOSSES[kind].rules[0], phase: 0, stand: 0, shield: false, fake: 1, swap: false });
  g.field.push(foe);
  emit(g, 'spawn', { id: foe.id, kind, boss });
}

export function tick(g, dt) {
  g.time += dt;
  g.hero.cd = Math.max(0, g.hero.cd - dt);
  g.horn = Math.max(0, g.horn - dt);
  g.hornCd = Math.max(0, g.hornCd - dt);
  g.drum = Math.max(0, g.drum - dt);

  const slots = isBossWave(g.wave) ? 1 : chapterOf(g.wave).slots;
  g.spawnIn -= dt;
  if (g.left > 0 && g.field.length < slots && g.spawnIn <= 0) {
    spawn(g);
    g.spawnIn = 0.55;
  }

  const p = power(g);
  for (const foe of g.field) ageFoe(g, foe, dt, p);
  if (g.horn <= 0) squadTurn(g, dt, p);

  if (g.bossTime > 0 && g.field.length > 0) {
    g.bossTime -= dt;
    if (g.bossTime <= 0) return loseBoss(g);
  }
  if (g.field.length === 0 && g.left === 0) finishWave(g);
}

function ageFoe(g, foe, dt, p) {
  foe.age += dt;
  foe.calm = Math.max(0, foe.calm - dt);
  const traits = FOES[foe.kind];
  if (traits?.regen && foe.hp < foe.max) foe.hp = Math.min(foe.max, foe.hp + foe.max * traits.regen * dt);
  if (traits?.blink) foe.hidden = foe.age % traits.blink.every < traits.blink.hidden;
  if (foe.boss) {
    if (foe.rule === 'shield') foe.shield = foe.age % (BOSS.shieldUp + BOSS.shieldDown) > BOSS.shieldDown;
    if (foe.rule === 'trick') {
      foe.fake = 0.5 + 0.5 * Math.sin(foe.age * 1.9 + foe.id);
      foe.swap = Math.floor(foe.age / 7) % 2 === 1;
    }
    if (foe.stand > 0) {
      foe.stand -= dt;
      if (foe.stand <= 0) {
        foe.hp = Math.min(foe.max, foe.max * BOSS.standHeal);
        foe.stand = 0;
        emit(g, 'secondwind', { id: foe.id });
      }
    }
  }
  if (!foe.seen && inZone(g, foe, p)) {
    foe.seen = true;
    foe.calm = has(g, 'metronome') ? 0.35 : has(g, 'golemheart') ? 0.4 : 0;
    emit(g, 'zone', { id: foe.id });
  }
}

function squadTurn(g, dt, p) {
  const ids = Object.keys(SQUAD);
  ids.forEach((id, i) => {
    const unit = g.squad[id];
    if (unit.level < 1) return;
    unit.t = Math.min(SQUAD[id].interval, unit.t + dt * p.haste);
    if (unit.t < SQUAD[id].interval || g.field.length === 0) return;
    const foe = g.field[i % g.field.length];
    if (foe.age < 0.35 || foe.calm > 0) return;
    unit.t = 0;
    squadHit(g, foe, squadDamage(id, unit.level) * p.squad, id);
  });
}

function squadHit(g, foe, dmg, by) {
  if (foe.shield) return emit(g, 'blocked', { id: foe.id, by });
  if (foe.stand > 0) return emit(g, 'hit', { id: foe.id, by, dmg: 0 });
  foe.hp -= dmg;
  emit(g, 'hit', { id: foe.id, by, dmg });
  if (foe.hp > 0) return undefined;
  if (foe.boss) {
    foe.hp = 1;
    foe.stand = BOSS.stand;
    return emit(g, 'stand', { id: foe.id });
  }
  return deny(g, foe, by);
}

function deny(g, foe, by) {
  remove(g, foe);
  g.stats.denied += 1;
  g.run.denied += 1;
  gainXp(g, foe, 0.6);
  emit(g, 'deny', { id: foe.id, kind: foe.kind, by });
  const steal = FOES[foe.kind]?.steal;
  if (steal) {
    const lost = g.gold * steal;
    g.gold -= lost;
    emit(g, 'steal', { gold: lost });
  }
  breakStreak(g);
}

function breakStreak(g) {
  if (g.streak === 0) return;
  if (g.forgiven > 0) g.forgiven -= 1;
  else if (has(g, 'crown') && !g.crownUsed) g.crownUsed = true;
  else {
    emit(g, 'streakLost', { streak: g.streak });
    g.streak = 0;
    return;
  }
  emit(g, 'streakSaved', { streak: g.streak });
}

/** Цель по умолчанию: тот, кого уже можно добить, иначе первый в строю. */
export function bestTarget(g, p = power(g)) {
  const ready = g.field.filter((f) => !f.shield && inZone(g, f, p)).sort((a, b) => a.hp - b.hp);
  return ready[0] ?? g.field[0];
}

export function strike(g, id = null) {
  if (g.hero.cd > 0) return 'cooldown';
  const p = power(g);
  const foe = (id !== null && g.field.find((f) => f.id === id)) || bestTarget(g, p);
  if (!foe) return 'empty';
  g.hero.cd = p.cooldown;
  if (foe.shield) {
    emit(g, 'blocked', { id: foe.id, by: 'hero' });
    return 'blocked';
  }
  const crit = random(g) < p.crit;
  const zone = zoneOf(g, foe, p);
  if (foe.hp <= zone * (crit ? 2 : 1)) return lastHit(g, foe, p, zone, crit);
  return earlyHit(g, foe, p, crit);
}

function earlyHit(g, foe, p, crit) {
  const dmg = p.damage * foe.armor * (crit ? 2 : 1);
  foe.hp -= dmg;
  emit(g, 'hit', { id: foe.id, by: 'hero', dmg, crit });
  if (foe.boss && foe.rule === 'heal') {
    const heal = foe.max * BOSS.missHeal;
    foe.hp = Math.min(foe.max, foe.hp + heal);
    emit(g, 'bossHeal', { id: foe.id, heal });
  }
  const pause = FOES[foe.kind]?.explodes;
  if (pause) {
    g.hero.cd = pause;
    emit(g, 'explode', { id: foe.id });
    breakStreak(g);
  }
  return 'early';
}

function lastHit(g, foe, p, zone, crit) {
  if (foe.boss && foe.phase < BOSSES[foe.kind].rules.length - 1) return nextPhase(g, foe);
  const perfect = foe.hp <= zone * p.perfect;
  const bonus = 1 + streakBonus(g, p);
  const mult = (perfect ? 2 + (has(g, 'greedaxe') ? 0.6 : 0) : 1) * (crit && has(g, 'fate') ? 3 : 1);
  const gold = foe.gold * p.gold * bonus * mult;
  remove(g, foe);
  earn(g, gold);
  g.streak += 1;
  for (const s of [g.stats, g.run]) {
    s.last += 1;
    s.perfect += perfect ? 1 : 0;
  }
  g.stats.bestStreak = Math.max(g.stats.bestStreak, g.streak);
  if (foe.boss) g.wounds = 0;
  if (has(g, 'mastery')) g.hero.cd = 0;
  if (has(g, 'drum')) g.drum = 5;
  gainXp(g, foe, 1);
  emit(g, 'last', { id: foe.id, kind: foe.kind, gold, perfect, crit, streak: g.streak, boss: foe.boss });
  if (has(g, 'chain') && g.field.length > 0) {
    const next = g.field[0];
    const dmg = Math.max(0, Math.min(p.damage * 0.5, next.hp - 1));
    if (!next.shield) next.hp -= dmg;
    emit(g, 'chain', { id: next.id, dmg });
  }
  const kids = FOES[foe.kind]?.splits ?? 0;
  for (let i = 0; i < kids; i += 1) addFoe(g, 'slimelet', FOES.slimelet, foe.max * 0.35, foe.gold * 0.5);
  return perfect ? 'perfect' : 'last';
}

function nextPhase(g, foe) {
  foe.phase += 1;
  foe.rule = BOSSES[foe.kind].rules[foe.phase];
  Object.assign(foe, { hp: foe.max * BOSS.phaseHp, stand: 0, shield: false, seen: false, age: 0.35 });
  g.bossTime = Math.max(g.bossTime, BOSS.phaseTime);
  emit(g, 'phase', { id: foe.id, phase: foe.phase, rule: foe.rule });
  return 'phase';
}

const remove = (g, foe) => g.field.splice(g.field.indexOf(foe), 1);

function earn(g, gold) {
  g.gold += gold;
  g.stats.gold += gold;
}

function gainXp(g, foe, share) {
  g.xp += foe.gold * 0.8 * share * (1 + 0.15 * g.perks.scholar);
  levelUp(g);
}

function levelUp(g) {
  while (g.xp >= xpForLevel(g.level)) {
    g.xp -= xpForLevel(g.level);
    g.level += 1;
    emit(g, 'level', { level: g.level });
  }
}

function finishWave(g) {
  if (has(g, 'piggy')) {
    const interest = Math.min(g.gold * 0.04, foeGold(g.wave) * 6);
    earn(g, interest);
    emit(g, 'interest', { gold: interest });
  }
  if (g.wave === LAST_WAVE && !g.won) {
    g.won = true;
    emit(g, 'victory');
  }
  startWave(g, g.wave + 1);
}

function loseBoss(g) {
  emit(g, 'bossFail', { wave: g.wave });
  g.streak = 0;
  g.wounds += 1;
  startWave(g, Math.max(1, g.wave - BOSS.back));
}

// ---- Покупки ----
const discount = (g) => 1 - 0.04 * g.perks.haggler;
export const priceHero = (g, id) => (g.hero.up[id] >= HERO[id].max ? Infinity : Math.ceil(heroCost(id, g.hero.up[id]) * discount(g)));
export const priceSquad = (g, id) => (g.bestWave < SQUAD[id].unlock ? Infinity : Math.ceil(squadCost(id, g.squad[id].level) * discount(g)));
export const pricePart = (g) => Math.ceil(partCost(g.bestWave) * discount(g));
export const priceItem = (g) => Math.ceil(itemCost(g.bestWave) * discount(g));
export const pricePerk = (g, id) => (g.perks[id] >= PERKS[id].max ? Infinity : perkCost(PERKS[id].cost, g.perks[id]));

function pay(g, price) {
  if (!Number.isFinite(price) || g.gold < price) return false;
  g.gold -= price;
  return true;
}

export function buyHero(g, id) {
  if (!pay(g, priceHero(g, id))) return false;
  g.hero.up[id] += 1;
  emit(g, 'buy', { kind: 'hero', id });
  return true;
}

export function buySquad(g, id) {
  if (!pay(g, priceSquad(g, id))) return false;
  g.squad[id].level += 1;
  emit(g, 'buy', { kind: 'squad', id });
  return true;
}

export function buyPart(g, id) {
  if (!(id in PARTS) || !pay(g, pricePart(g))) return false;
  g.parts[id] += 1;
  emit(g, 'buy', { kind: 'part', id });
  return true;
}

export function missingParts(g, item) {
  const stock = { ...g.parts };
  return ITEMS[item].filter((part) => (stock[part] > 0 ? (stock[part] -= 1, false) : true));
}

export const canAssemble = (g, item) => !has(g, item) && g.items.length < ITEM_SLOTS && missingParts(g, item).length === 0 && g.gold >= priceItem(g);

export function assemble(g, item) {
  if (!canAssemble(g, item)) return false;
  pay(g, priceItem(g));
  for (const part of ITEMS[item]) g.parts[part] -= 1;
  g.items.push(item);
  emit(g, 'assemble', { id: item });
  return true;
}

/** Разбор возвращает детали: можно собрать другое, теряется только плата за сборку. */
export function dismantle(g, item) {
  if (!has(g, item)) return false;
  g.items.splice(g.items.indexOf(item), 1);
  for (const part of ITEMS[item]) g.parts[part] += 1;
  emit(g, 'dismantle', { id: item });
  return true;
}

export function blowHorn(g) {
  if (!has(g, 'horn') || g.hornCd > 0) return false;
  g.horn = 2;
  g.hornCd = 15;
  emit(g, 'horn');
  return true;
}

// ---- Новая партия и отсутствие ----
export const canRestart = (g) => g.bestWave > 20;
export const cupsReady = (g) => (canRestart(g) ? cupsForWave(g.bestWave, g.run.perfect) : 0);

export function newParty(g) {
  if (!canRestart(g)) return null;
  const next = createGame({ seed: g.seed, party: g.party + 1, cups: g.cups + cupsReady(g), perks: { ...g.perks }, total: g.stats });
  if (g.perks.collector > 0 && g.items.length > 0) next.items = [g.items[0]];
  return next;
}

export function buyPerk(g, id) {
  const price = pricePerk(g, id);
  if (g.cups < price) return false;
  g.cups -= price;
  g.perks[id] += 1;
  emit(g, 'buy', { kind: 'perk', id });
  return true;
}

/** Пока игрока нет, отряд понемногу набирает опыт, но не больше восьми часов. */
export function away(g, seconds) {
  const hours = Math.min(8, Math.max(0, seconds) / 3600);
  const xp = foeGold(g.bestWave) * 18 * hours * (1 + 0.15 * g.perks.scholar);
  g.xp += xp;
  const before = g.level;
  levelUp(g);
  return { hours, xp, levels: g.level - before };
}
