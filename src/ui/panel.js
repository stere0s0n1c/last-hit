// Магазин. Карточки создаются один раз, потом обновляются только изменившиеся надписи.
import { HERO, ITEMS, ITEM_SLOTS, PARTS, PERKS, SQUAD } from '../core/content.js';
import { heroBaseDamage, squadDamage } from '../core/balance.js';
import {
  assemble, buyHero, buyPart, buyPerk, buySquad, canAssemble, canRestart, cupsReady, dismantle, missingParts, power,
  priceHero, priceItem, pricePart, pricePerk, priceSquad, squadDps,
} from '../core/game.js';
import { HERO_ICON, PERK_ICON, icon } from './icons.js';
import { short, t } from './i18n.js';
import { drawFriend } from './sprites.js';

const TABS = ['hero', 'squad', 'items', 'party'];
const PARTS_FROM_WAVE = 3;

function el(tag, className, html = '') {
  const node = document.createElement(tag);
  if (tag === 'button') node.type = 'button';
  node.className = className;
  node.innerHTML = html;
  return node;
}
const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const flag = (node, name, on) => { if (node.classList.contains(name) !== on) node.classList.toggle(name, on); };

export class Panel {
  /** act(fn) выполняет покупку и возвращает, удалась ли она. */
  constructor(act, askParty) {
    this.act = act;
    this.askParty = askParty;
    this.tab = 'hero';
    this.box = document.getElementById('cards');
    this.nav = document.getElementById('tabs');
    this.gap = document.getElementById('window');
    this.rebuild();
  }

  rebuild() {
    this.nav.replaceChildren(...TABS.map((id) => {
      const b = el('button', '', t(`tabs.${id}`));
      b.role = 'tab';
      b.addEventListener('click', () => this.open(id));
      return b;
    }));
    this.gap.title = t('windowHint');
    put(this.gap.querySelector('span'), t('window'));
    this.open(this.tab);
  }

  open(tab) {
    this.tab = tab;
    [...this.nav.children].forEach((b, i) => b.setAttribute('aria-selected', String(TABS[i] === tab)));
    this.updates = [];
    this.box.replaceChildren();
    this[tab]();
    this.box.scrollTop = 0;
    if (this.last) this.update(this.last);
  }

  card(pic, name, what, buy, refresh) {
    const node = el('button', 'card', `<span class="pic"></span><span class="name"><span></span><small></small></span><span class="what"></span><span class="price"></span><i class="fill"></i>`);
    if (typeof pic === 'string') node.querySelector('.pic').outerHTML = `<span class="pic">${pic}</span>`;
    else node.querySelector('.pic').replaceWith(pic);
    put(node.querySelector('.name span'), name);
    const [level, info, price, fill] = ['.name small', '.what', '.price', '.fill'].map((s) => node.querySelector(s));
    info.textContent = what;
    node.addEventListener('click', () => this.act(buy));
    this.box.append(node);
    this.updates.push((g) => {
      const now = refresh(g);
      put(level, now.level ?? '');
      if (info.innerHTML !== now.info) info.innerHTML = now.info;
      const can = Number.isFinite(now.price) && (now.wallet ?? g.gold) >= now.price;
      put(price, Number.isFinite(now.price) ? short(now.price) : (now.stop ?? t('max')));
      flag(node, 'can', can);
      flag(node, 'locked', Boolean(now.locked));
      node.disabled = !can;
      fill.style.width = Number.isFinite(now.price) ? `${Math.min(100, ((now.wallet ?? g.gold) / now.price) * 100)}%` : '0';
    });
    return node;
  }

  hero() {
    for (const id of Object.keys(HERO)) {
      const [name, what] = t(`hero.${id}`);
      const node = this.card(icon(HERO_ICON[id]), name, what, (g) => buyHero(g, id), (g) => ({
        level: `${t('level')} ${g.hero.up[id]}`, price: priceHero(g, id), info: `${what}. ${heroStep(g, id)}`,
      }));
      if (id === 'dmg') this.damageCard = node;
    }
  }

  squad() {
    for (const id of Object.keys(SQUAD)) {
      const [name, what] = t(`squad.${id}`);
      this.card(portrait(id), name, what, (g) => buySquad(g, id), (g) => {
        const level = g.squad[id].level;
        const price = priceSquad(g, id);
        if (!Number.isFinite(price)) return { price, locked: true, stop: '', info: `${t('locked')} ${SQUAD[id].unlock}` };
        const k = power(g).squad;
        const now = squadDamage(id, level) * k;
        const next = squadDamage(id, level + 1) * k;
        return { level: level ? `${t('level')} ${level}` : '', price, info: `${what}. ${short(now)} → <b>${short(next)}</b>, ${t('every')} ${SQUAD[id].interval} ${t('sec')}` };
      });
    }
  }

  items() {
    const note = el('div', 'note', t('itemsLocked'));
    const slotsTitle = el('h2', '', t('slots'));
    const slots = el('div', 'slots');
    const partsTitle = el('h2', '', `<span>${t('partsTitle')}</span><span class="price"></span>`);
    const parts = el('div', 'parts');
    const recipesTitle = el('h2', '', `<span>${t('recipes')}</span><span class="price"></span>`);
    this.box.append(note, slotsTitle, slots, partsTitle, parts, recipesTitle);

    let shown = null;
    this.updates.push((g) => {
      const open = g.bestWave >= PARTS_FROM_WAVE || g.party > 1;
      note.hidden = open;
      for (const node of [slotsTitle, slots, partsTitle, parts, recipesTitle]) node.hidden = !open;
      if (shown !== g.items.join()) {
        shown = g.items.join();
        slots.replaceChildren(...Array.from({ length: ITEM_SLOTS }, (_, i) => {
          const id = g.items[i];
          if (!id) return el('div', 'slot empty', t('emptySlot'));
          const b = el('button', 'slot', `<span class="combo">${ITEMS[id].map(icon).join('')}</span>${t(`items.${id}`)[0]}<small>${t('dismantle')}</small>`);
          b.addEventListener('click', () => this.act((game) => dismantle(game, id)));
          return b;
        }));
      }
      for (const [title, price] of [[partsTitle, pricePart(g)], [recipesTitle, priceItem(g)]]) {
        const tag = title.querySelector('.price');
        put(tag, short(price));
        flag(tag, 'can', g.gold >= price);
      }
    });
    for (const id of Object.keys(PARTS)) {
      const b = el('button', 'part', `${icon(id)}<span>${t(`parts.${id}`)}</span><small>${t(`partEffect.${id}`)}</small><em></em>`);
      b.addEventListener('click', () => this.act((g) => buyPart(g, id)));
      parts.append(b);
      this.updates.push((g) => { put(b.querySelector('em'), g.parts[id] ? String(g.parts[id]) : ''); const can = g.gold >= pricePart(g); flag(b, 'can', can); b.disabled = !can; });
    }
    for (const id of Object.keys(ITEMS)) {
      const [name, what] = t(`items.${id}`);
      const node = this.card('', name, what, (g) => assemble(g, id), (g) => {
        const lack = missingParts(g, id);
        const left = [...lack];
        const icons = ITEMS[id].map((part) => { const no = left.includes(part) && left.splice(left.indexOf(part), 1); return no ? icon(part).replace('<svg', '<svg class="no"') : icon(part); }).join('');
        const worn = g.items.includes(id);
        return { price: worn || !canAssemble({ ...g, gold: Infinity }, id) ? Infinity : priceItem(g), stop: worn ? '✓' : '', locked: false, info: `${what}<br><span class="need">${icons}</span>` };
      });
      node.querySelector('.pic').outerHTML = `<span class="pic combo">${[...new Set(ITEMS[id])].slice(0, 2).map(icon).join('')}</span>`;
      this.updates.push((g) => { node.hidden = g.bestWave < PARTS_FROM_WAVE && g.party === 1; });
    }
  }

  party() {
    const note = el('div', 'note');
    const go = el('button', 'big');
    go.addEventListener('click', () => this.askParty());
    const title = el('h2', '', `<span>${t('cups')}</span><span class="price"></span>`);
    this.box.append(note, go, title);
    this.updates.push((g) => {
      const open = canRestart(g);
      const text = `<strong>${t('party')} ${g.party}.</strong> ${t('partyText')}`;
      if (note.innerHTML !== text) note.innerHTML = text;
      go.disabled = !open;
      flag(go, 'can', open);
      put(go, open ? `${t('partyReady')}: +${cupsReady(g)}` : t('partyLocked'));
      put(title.querySelector('.price'), String(g.cups));
      flag(title.querySelector('.price'), 'can', g.cups > 0);
    });
    for (const id of Object.keys(PERKS)) {
      const [name, what] = t(`perks.${id}`);
      this.card(icon(PERK_ICON[id]), name, what, (g) => buyPerk(g, id), (g) => ({ level: `${g.perks[id]}/${PERKS[id].max}`, price: pricePerk(g, id), wallet: g.cups, info: what }));
    }
  }

  update(g) {
    this.last = g;
    for (const fn of this.updates) fn(g);
    const can = {
      hero: Object.keys(HERO).some((id) => g.gold >= priceHero(g, id)),
      squad: Object.keys(SQUAD).some((id) => g.gold >= priceSquad(g, id)),
      items: Object.keys(ITEMS).some((id) => canAssemble(g, id)),
      party: Object.keys(PERKS).some((id) => g.cups >= pricePerk(g, id)),
    };
    [...this.nav.children].forEach((b, i) => flag(b, 'can', can[TABS[i]]));
    const p = power(g);
    const seconds = (p.damage * p.zone) / Math.max(0.01, squadDps(g));
    put(this.gap.querySelector('b'), `${seconds.toFixed(2)} ${t('sec')}`);
    const color = seconds > 1.3 ? 'var(--good)' : seconds > 0.75 ? 'var(--gold)' : 'var(--bad)';
    this.gap.querySelector('b').style.color = color;
    Object.assign(this.gap.querySelector('i').style, { width: `${Math.min(100, (seconds / 2.5) * 100)}%`, background: color });
  }
}

function heroStep(g, id) {
  const p = power(g);
  const up = g.hero.up[id];
  const percent = (v) => `${Math.round(v * 100)}%`;
  const next = power({ ...g, hero: { ...g.hero, up: { ...g.hero.up, [id]: up + 1 } } });
  if (id === 'dmg') return `${short(p.damage)} → <b>${short((p.damage * heroBaseDamage(up + 1)) / heroBaseDamage(up))}</b>`;
  if (up >= HERO[id].max) return '';
  if (id === 'cooldown') return `${p.cooldown.toFixed(2)} → <b>${next.cooldown.toFixed(2)} ${t('sec')}</b>`;
  if (id === 'crit') return `${percent(p.crit)} → <b>${percent(next.crit)}</b>`;
  if (id === 'aim') return `${percent(p.perfect)} → <b>${percent(next.perfect)}</b>`;
  return `+${percent(p.streakCap)} → <b>+${percent(next.streakCap)}</b>`;
}

function portrait(id) {
  const canvas = el('canvas', 'pic');
  canvas.width = 100; canvas.height = 100;
  const c = canvas.getContext('2d');
  const [scale, x, y] = { sword: [0.98, 42, 98], archer: [0.98, 42, 98], mage: [0.74, 42, 104], golem: [0.82, 44, 102] }[id];
  c.translate(x, y); c.scale(scale, scale);
  drawFriend(c, id, 1, {});
  return canvas;
}
