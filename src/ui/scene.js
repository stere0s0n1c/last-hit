// Сцена: переводит состояние игры в картинку. Сама ничего не решает.
import { BOSS, SQUAD, WAVES_PER_CHAPTER } from '../core/content.js';
import { chapterIndex, chapterOf, isBossWave, squadDamage } from '../core/balance.js';
import { inZone, power, zoneOf } from '../core/game.js';
import { drawFoe, drawFriend, drawShadow } from './sprites.js';
import { dustColor, paintBackdrop } from './backdrop.js';
import { Effects } from './fx.js';
import { short, t } from './i18n.js';

const HEIGHT = 560;
const GROUND = 430;
const FLIGHT = 0.2;
const TINT = { goblin: '#7ccf55', wolf: '#7c90b8', troll: '#5d9aa3', knight: '#c3cadd', ghost: '#cfe6ff', thief: '#6b5bab', slime: '#e36ab3', slimelet: '#e36ab3', bomb: '#ff7a2e', shieldbearer: '#7f9a55', healer: '#7dff9b', trickster: '#ff7ad0', lord: '#f0b93a' };
const TALL = { goblin: 128, wolf: 118, troll: 178, knight: 160, ghost: 150, thief: 142, slime: 98, slimelet: 56, bomb: 138, shieldbearer: 190, healer: 200, trickster: 176, lord: 224 };
// Место бойца относительно героя: сначала рисуем тех, кто дальше.
const PLACE = { golem: [-168, -34], archer: [-112, -30], mage: [-196, 40], sword: [-104, 46] };

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.fx = new Effects();
    this.actors = new Map();
    this.ghosts = [];
    this.shots = {};
    this.time = 0;
    this.swing = 0;
    this.lunge = 0;
    this.calmMotion = false;
    this.goldAt = { x: 60, y: 40 };
    this.backdrop = document.createElement('canvas');
    this.painted = '';
    this.resize();
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(box.width * ratio));
    this.canvas.height = Math.max(1, Math.round(box.height * ratio));
    this.scale = Math.min(this.canvas.height / HEIGHT, this.canvas.width / 500);
    this.w = this.canvas.width / this.scale;
    this.h = this.canvas.height / this.scale;
    this.ground = Math.min(GROUND, this.h - 96) + Math.max(0, this.h - HEIGHT) * 0.72;
    this.pixels = this.canvas.width / Math.max(1, box.width);
    this.painted = '';
  }

  /** Точка страницы в координаты сцены. */
  local(clientX, clientY) {
    const box = this.canvas.getBoundingClientRect();
    return { x: ((clientX - box.left) * this.pixels) / this.scale, y: ((clientY - box.top) * this.pixels) / this.scale };
  }
  pick(clientX, clientY) {
    const p = this.local(clientX, clientY);
    let best = null;
    let near = 150;
    for (const a of this.actors.values()) {
      const d = Math.hypot(p.x - a.x, (p.y - (a.y - TALL[a.kind] * a.size * 0.5)) * 0.6);
      if (d < near) { near = d; best = a.id; }
    }
    return best;
  }

  /** Точка сцены в пикселях страницы относительно холста. */
  toPage(x, y) { return { x: (x * this.scale) / this.pixels, y: (y * this.scale) / this.pixels }; }

  get narrow() { return this.w < 580; }
  heroX() { return this.narrow ? 92 : Math.max(196, Math.min(this.w * 0.3, 360)); }
  /** На узком экране отряд стоит теснее. */
  spread() { return this.narrow ? 0.36 : Math.min(1, this.heroX() / 235); }

  slotX(slot, slots, boss) {
    if (boss) return this.w * 0.69;
    const from = this.heroX() + (this.narrow ? 44 : 96);
    const to = this.w - (this.narrow ? 4 : 30);
    return slots === 1 ? from + (to - from) * 0.58 : from + ((to - from) * (slot + 0.5)) / slots;
  }
  /** Чётные места стоят чуть дальше: полоски соседей не налезают друг на друга. */
  slotY(slot, slots) { return this.ground + (slots > 1 && slot % 2 === 1 ? -62 : slots > 1 ? 22 : 0); }

  sync(g) {
    const boss = isBossWave(g.wave);
    const alive = new Set(g.field.map((f) => f.id));
    for (const id of [...this.actors.keys()]) if (!alive.has(id)) this.actors.delete(id);
    for (const foe of g.field) {
      if (this.actors.has(foe.id)) continue;
      const taken = new Set([...this.actors.values()].map((a) => a.slot));
      let slot = 0;
      while (taken.has(slot)) slot += 1;
      const small = foe.kind === 'slimelet';
      this.actors.set(foe.id, { id: foe.id, kind: foe.kind, slot, size: foe.boss ? this.bossSize(foe.kind) : small ? 1 : 1.06, x: small ? (this.lastDeath?.x ?? this.w * 0.7) : this.w + 90, y: this.ground, shown: foe.hp, lag: foe.hp, hurt: 0, pulse: 0 });
    }
    const slots = boss ? 1 : Math.max(chapterOf(g.wave).slots, 1 + Math.max(0, ...[...this.actors.values()].map((a) => a.slot)));
    for (const a of this.actors.values()) { a.slots = slots; a.goal = this.slotX(a.slot, slots, boss); a.y = a.kind === 'slimelet' ? this.ground + 36 : this.slotY(a.slot, slots); }
  }

  /** Босс большой, но макушкой не должен закрывать свою полоску. */
  bossSize(kind) { return Math.max(0.8, Math.min(1.42, (this.ground - (this.bossTop ?? 74) - 70) / TALL[kind])); }

  center(id) {
    const a = this.actors.get(id) ?? this.lastDeath;
    return a ? { x: a.x, y: a.y - TALL[a.kind] * a.size * 0.5 } : { x: this.w * 0.7, y: this.ground - 60 };
  }

  /** События правил превращаются в эффекты. Возвращает длину стоп-кадра. */
  react(g, e, onCoin) {
    const at = 'id' in e && typeof e.id === 'number' ? this.center(e.id) : null;
    const a = this.actors.get(e.id);
    const soft = this.calmMotion ? 0 : 1;
    switch (e.t) {
      case 'hit':
        if (a) a.hurt = 1;
        if (e.by === 'hero') { this.swing = 1; this.lunge = 1; this.fx.slash(at.x, at.y, 0.6); this.fx.burst(at.x, at.y, '#fff', 6, 180, 5); this.fx.word(at.x, at.y - 30, short(e.dmg), e.crit ? '#ffb03a' : '#fff', 21, 0.55); this.fx.kick(3 * soft); } else { this.shots[e.by] = null; this.fx.burst(at.x - 12, at.y, { sword: '#ffd9a0', archer: '#d6ffb0', mage: '#9fe6ff', golem: '#cfcbe0' }[e.by], e.by === 'golem' ? 9 : 3, 130, 5); }
        return 0;
      case 'last': {
        this.swing = 1; this.lunge = 1;
        const big = e.boss ? 3 : e.perfect ? 1.6 : 1;
        this.ghosts.push({ ...a, age: 0, life: 0.42, how: 'cut' });
        this.lastDeath = { ...a };
        this.fx.burst(at.x, at.y, TINT[e.kind], 16 * big, 330, 9);
        this.fx.burst(at.x, at.y, '#ffd24a', 8 * big, 260, 6);
        this.fx.slash(at.x, at.y, Math.min(2, big));
        this.fx.ring(at.x, at.y, e.perfect ? '#fff3b0' : '#ffd24a', 90 * big);
        this.fx.word(at.x, at.y - 52, `+${short(e.gold)}`, '#ffd24a', e.perfect ? 34 : 28);
        if (e.perfect) this.fx.word(at.x, at.y - 92, t('pop.perfect'), '#fff3b0', 25, 1);
        else if (e.crit) this.fx.word(at.x, at.y - 92, t('pop.crit'), '#ff9d4d', 23);
        this.fx.coinsTo(at.x, at.y, this.goldAt, Math.min(14, 4 + Math.round(2 * big + e.streak / 8)), onCoin);
        this.fx.kick((e.boss ? 20 : e.perfect ? 11 : 7) * soft);
        return e.boss ? 0.22 : e.perfect ? 0.085 : 0.05;
      }
      case 'deny':
        this.ghosts.push({ ...a, age: 0, life: 0.5, how: 'fade' });
        this.lastDeath = { ...a };
        this.fx.burst(at.x, at.y, '#8b8799', 10, 130, 8);
        this.fx.word(at.x, at.y - 46, t('pop.deny'), '#c9c4d6', 25);
        return 0;
      case 'phase':
        this.swing = 1; this.lunge = 1;
        this.fx.burst(at.x, at.y, '#f0b93a', 34, 420, 10); this.fx.ring(at.x, at.y, '#fff', 200, 0.5); this.fx.kick(16 * soft);
        return 0.2;
      case 'blocked': if (e.by === 'hero') { this.swing = 1; this.fx.kick(4 * soft); this.fx.word(at.x - 40, at.y - 20, t('pop.blocked'), '#9fc0ff', 25); } else this.shots[e.by] = null; this.fx.burst(at.x - 60, at.y, '#9fc0ff', 5, 170, 5); return 0;
      case 'bossHeal': if (a) a.glow = 1; this.fx.burst(at.x, at.y, '#7dff9b', 16, 190, 7); this.fx.word(at.x, at.y - 60, t('pop.heal'), '#7dff9b', 27); return 0;
      case 'explode': this.fx.burst(at.x, at.y, '#ff7a2e', 32, 430, 11); this.fx.ring(at.x, at.y, '#ffb03a', 170, 0.4); this.fx.word(at.x, at.y - 60, t('pop.explode'), '#ff9d4d', 34); this.fx.kick(18 * soft); return 0.08;
      case 'steal': this.fx.word(this.goldAt.x + 60, this.goldAt.y + 40, `−${short(e.gold)}`, '#ff7a7a', 24, 1.1); return 0;
      case 'chain': this.fx.ring(at.x, at.y, '#9fe6ff', 60, 0.25); this.fx.burst(at.x, at.y, '#9fe6ff', 9, 220, 5); return 0;
      case 'stand': this.fx.word(at.x, at.y - 70, t('pop.stand'), '#fff3b0', 30, 1); return 0;
      case 'level': this.fx.word(this.heroX(), this.ground - 170, `${t('pop.levelUp')} ${e.level}`, '#9fe6ff', 25, 1.2); this.fx.ring(this.heroX(), this.ground - 60, '#9fe6ff', 100, 0.5); return 0;
      case 'interest': if (e.gold > 1) this.fx.word(this.goldAt.x + 70, this.goldAt.y + 40, `+${short(e.gold)}`, '#ffd24a', 20, 1); return 0;
      case 'streakSaved': this.fx.word(this.heroX(), this.ground - 170, t('pop.saved'), '#ffd24a', 22, 1); return 0;
      default: return 0;
    }
  }

  draw(g, dt) {
    const c = this.c;
    this.time += dt;
    this.sync(g);
    this.fx.update(dt);
    this.swing = Math.max(0, this.swing - dt * 5.5);
    this.lunge = Math.max(0, this.lunge - dt * 6.5);
    const chapter = chapterIndex(g.wave);
    if (this.painted !== `${chapter}:${this.canvas.width}x${this.canvas.height}`) this.paint(chapter);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.backdrop, 0, 0);
    const jolt = this.fx.shake;
    c.setTransform(this.scale, 0, 0, this.scale, (Math.random() - 0.5) * jolt * this.scale, (Math.random() - 0.5) * jolt * this.scale);
    this.dust(c, chapter);

    this.friends(c, g);
    for (const k of this.ghosts) this.ghost(c, k, dt);
    this.ghosts = this.ghosts.filter((k) => k.age < k.life);
    const p = power(g);
    for (const foe of [...g.field].sort((a, b) => this.actors.get(a.id).y - this.actors.get(b.id).y)) this.foe(c, g, foe, p, dt);
    this.projectiles(c, g, p, dt);
    for (const foe of g.field) if (!foe.boss) this.bar(c, g, foe, p);
    this.fx.draw(c);
    const boss = g.field.find((f) => f.boss);
    if (boss) this.bossBar(c, g, boss, p);
  }

  paint(chapter) {
    this.backdrop.width = this.canvas.width; this.backdrop.height = this.canvas.height;
    const b = this.backdrop.getContext('2d');
    b.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    paintBackdrop(b, this.w, this.h, this.ground - 22, chapter);
    this.painted = `${chapter}:${this.canvas.width}x${this.canvas.height}`;
  }

  dust(c, chapter) {
    c.fillStyle = dustColor(chapter);
    for (let i = 0; i < 16; i += 1) {
      const x = (i * 137 + this.time * (7 + (i % 5) * 4)) % this.w;
      const y = this.ground - 60 - ((i * 71 + (chapter === 3 ? this.time * 26 : Math.sin(this.time * 0.7 + i) * 24)) % (this.ground - 90));
      c.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(this.time * 1.3 + i));
      c.beginPath(); c.arc(x, y, 1.6 + (i % 3), 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  friends(c, g) {
    const hx = this.heroX();
    const tight = this.spread();
    const push = Math.sin(this.lunge * Math.PI) * 26;
    for (const id of ['golem', 'archer', 'hero', 'mage', 'sword']) {
      if (id === 'hero') {
        c.save(); c.translate(hx + push, this.ground + 6); c.scale(1.12, 1.12); drawShadow(c, 40);
        drawFriend(c, 'hero', this.time, { swing: Math.sin(this.swing * Math.PI), power: Math.min(1, g.streak / 25) }); c.restore();
        continue;
      }
      const unit = g.squad[id];
      if (unit.level < 1) continue;
      const wind = Math.max(0, (unit.t / SQUAD[id].interval - 0.45) / 0.55);
      const [dx, dy] = PLACE[id];
      const hold = g.horn > 0 ? Math.sin(this.time * 40) * 1.5 : 0;
      c.save(); c.translate(Math.max(26, hx + dx * tight) + hold, this.ground + dy); c.scale(1.12, 1.12); drawShadow(c, id === 'golem' ? 40 : 26);
      drawFriend(c, id, this.time, { wind }); c.restore();
    }
  }

  foe(c, g, foe, p, dt) {
    const a = this.actors.get(foe.id);
    if (!a) return;
    a.x += (a.goal - a.x) * Math.min(1, dt * 11);
    a.hurt = Math.max(0, a.hurt - dt * 7);
    a.glow = Math.max(0, (a.glow ?? 0) - dt * 2);
    a.shown = foe.hp;
    a.lag += (foe.hp - a.lag) * Math.min(1, dt * (foe.hp > a.lag ? 20 : 5));
    const ready = inZone(g, foe, p) && !foe.shield;
    a.pulse = ready ? a.pulse + dt : 0;
    const beat = ready ? Math.sin(a.pulse * 16) * 0.025 : 0;
    c.save(); c.translate(a.x + a.hurt * 9, a.y); c.scale(a.size * (1 + a.hurt * 0.07 + beat), a.size * (1 - a.hurt * 0.09 + beat));
    drawShadow(c, 46);
    if (ready) { c.save(); c.globalAlpha = 0.3 + 0.12 * Math.sin(a.pulse * 16); c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(0, -TALL[foe.kind] * 0.45, TALL[foe.kind] * 0.5 + 14, TALL[foe.kind] * 0.55 + 14, 0, 0, 7); c.fill(); c.restore(); }
    drawFoe(c, foe.kind, this.time + foe.id, { hidden: foe.hidden, shield: foe.shield, phase: foe.phase, glow: a.glow });
    c.restore();
  }

  ghost(c, k, dt) {
    k.age += dt;
    const q = Math.min(1, k.age / k.life);
    c.save(); c.globalAlpha = 1 - q;
    c.translate(k.x + (k.how === 'cut' ? q * 120 : 0), k.y - (k.how === 'cut' ? Math.sin(q * 2.4) * 60 : 0)); c.rotate(k.how === 'cut' ? q * 1.3 : 0); c.scale(k.size, k.size * (k.how === 'cut' ? 1 : 1 - q * 0.6));
    drawFoe(c, k.kind, this.time, {}); c.restore();
  }

  /** Удар отряда вылетает чуть раньше, чтобы попасть в цель ровно в момент урона. */
  projectiles(c, g, p, dt) {
    const ids = Object.keys(SQUAD);
    ids.forEach((id, i) => {
      const unit = g.squad[id];
      if (unit.level < 1 || g.field.length === 0) { this.shots[id] = null; return; }
      const foe = g.field[i % g.field.length];
      const left = (SQUAD[id].interval - unit.t) / p.haste;
      const free = g.horn <= 0 && foe.calm <= 0 && foe.age + left > 0.35;
      if (!this.shots[id] && left <= FLIGHT && left > 0 && free) this.shots[id] = { foe: foe.id, age: 0, life: Math.max(0.02, left) };
      const shot = this.shots[id];
      if (!shot) return;
      shot.age += dt;
      if (shot.age > shot.life + 0.06) { this.shots[id] = null; return; }
      const to = this.center(shot.foe);
      const from = { x: Math.max(26, this.heroX() + PLACE[id][0] * this.spread()) + 30, y: this.ground + PLACE[id][1] - 56 };
      const k = Math.min(1, shot.age / shot.life);
      const x = from.x + (to.x - from.x) * k;
      const y = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * { sword: 10, archer: 34, mage: 46, golem: 84 }[id];
      this.shotShape(c, id, x, y, Math.atan2(to.y - from.y, to.x - from.x), k);
    });
  }
  shotShape(c, id, x, y, angle, k) {
    c.save(); c.translate(x, y); c.rotate(angle); c.strokeStyle = '#1b1430'; c.lineWidth = 3.5; c.lineCap = 'round';
    if (id === 'sword') { c.fillStyle = '#fff1d0'; c.beginPath(); c.arc(-14, 0, 24, -0.9, 0.9); c.quadraticCurveTo(6, 0, -14 + 24 * Math.cos(-0.9), 24 * Math.sin(-0.9)); c.fill(); c.stroke(); }
    if (id === 'archer') { c.lineWidth = 7; c.beginPath(); c.moveTo(-22, 0); c.lineTo(14, 0); c.stroke(); c.strokeStyle = '#efe6cf'; c.lineWidth = 3; c.stroke(); }
    if (id === 'mage') { c.fillStyle = 'rgba(127,216,255,.35)'; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill(); c.fillStyle = '#7fd8ff'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke(); }
    if (id === 'golem') { c.rotate(k * 7); c.fillStyle = '#8b889c'; c.beginPath(); for (let i = 0; i < 7; i += 1) c.lineTo(Math.cos((i / 7) * 6.283) * (20 + (i % 2) * 5), Math.sin((i / 7) * 6.283) * (20 + (i % 3) * 3)); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }

  /** Полоска здоровья: золотая часть слева это зона добивания, яркая это «идеально». */
  gauge(c, x, y, w, h, hp, max, zone, perfect, { ready, lag = hp, next = 0, dim = 1, time = 0, under = '#3b3155', color = '#e8455a', last = true } = {}) {
    const part = (v) => Math.max(0, Math.min(1, v / max)) * (w - 6);
    c.save(); c.globalAlpha *= dim; c.translate(x, y);
    c.fillStyle = '#1b1430'; c.beginPath(); c.roundRect(-3, -3, w + 6, h + 6, h / 2 + 3); c.fill();
    if (ready) { c.shadowColor = '#ffd24a'; c.shadowBlur = 24 + Math.sin(time * 18) * 10; c.strokeStyle = '#ffe98a'; c.lineWidth = 3; c.beginPath(); c.roundRect(-3, -3, w + 6, h + 6, h / 2 + 3); c.stroke(); c.shadowBlur = 0; }
    c.beginPath(); c.roundRect(0, 0, w, h, h / 2); c.clip();
    c.fillStyle = under; c.fillRect(0, 0, w, h);
    if (last) { c.fillStyle = 'rgba(255,210,74,.32)'; c.fillRect(0, 0, 3 + part(zone), h); c.fillStyle = 'rgba(255,250,210,.4)'; c.fillRect(0, 0, 3 + part(zone * perfect), h); }
    c.fillStyle = '#fff'; c.globalAlpha *= 0.8; c.fillRect(0, 0, 3 + part(lag), h); c.globalAlpha /= 0.8;
    c.fillStyle = ready ? (hp <= zone * perfect ? '#fff3b0' : '#ffc72e') : color; c.fillRect(0, 0, 3 + part(hp), h);
    if (!ready && last) { c.fillStyle = '#ff9d3a'; c.fillRect(0, 0, 3 + part(Math.min(hp, zone)), h); c.fillStyle = '#ffd98a'; c.fillRect(0, 0, 3 + part(Math.min(hp, zone * perfect)), h); }
    if (next > 0) { c.fillStyle = 'rgba(27,20,48,.45)'; const from = part(Math.max(0, hp - next)); c.fillRect(3 + from, 0, part(hp) - from, h); }
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, 2, w, h * 0.26);
    c.restore();
    if (!last) return;
    c.save(); c.globalAlpha *= dim; c.translate(x + 3 + part(zone), y);
    c.fillStyle = '#1b1430'; c.fillRect(-2.5, -4, 5, h + 8); c.fillStyle = '#ffe98a'; c.beginPath(); c.moveTo(-8, -15); c.lineTo(8, -15); c.lineTo(0, -3); c.closePath(); c.fill(); c.strokeStyle = '#1b1430'; c.lineWidth = 2.5; c.stroke();
    c.restore();
  }

  /** Кружок с мечом слева от полоски: готов герой бить или ещё переводит дух. */
  readiness(c, x, y, r, g, p) {
    const k = g.hero.cd > 0 ? 1 - Math.min(1, g.hero.cd / Math.max(p.cooldown, g.hero.cd)) : 1;
    c.save(); c.translate(x, y);
    c.fillStyle = '#1b1430'; c.beginPath(); c.arc(0, 0, r + 3, 0, 7); c.fill();
    c.fillStyle = k < 1 ? '#4a3f68' : '#ffd24a'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    if (k < 1) { c.fillStyle = '#8f83b8'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.closePath(); c.fill(); }
    c.rotate(-0.78); c.strokeStyle = '#1b1430'; c.lineCap = 'round'; c.lineWidth = r * 0.3; c.beginPath(); c.moveTo(-r * 0.5, 0); c.lineTo(r * 0.6, 0); c.moveTo(-r * 0.22, -r * 0.34); c.lineTo(-r * 0.22, r * 0.34); c.stroke();
    c.restore();
  }

  nextHit(g, foe) {
    if (!g.items.includes('eye')) return 0;
    const p = power(g);
    const ids = Object.keys(SQUAD);
    let soon = Infinity;
    let dmg = 0;
    ids.forEach((id, i) => {
      if (g.squad[id].level < 1 || g.field[i % g.field.length] !== foe) return;
      const left = SQUAD[id].interval - g.squad[id].t;
      if (left < soon) { soon = left; dmg = squadDamage(id, g.squad[id].level) * p.squad; }
    });
    return dmg;
  }

  bar(c, g, foe, p) {
    const a = this.actors.get(foe.id);
    if (!a) return;
    const room = a.slots === 1 ? (this.narrow ? 230 : 290) : Math.min(230, ((this.w - this.heroX() - 60) / a.slots) * (a.slots > 2 ? 1.3 : 0.92));
    const w = foe.kind === 'slimelet' ? room * 0.72 : room;
    const h = a.slots === 1 ? 26 : 21;
    // Мелкий слизень стоит впереди всех, его полоска под ногами: так она не спорит с соседними.
    const y = foe.kind === 'slimelet' ? a.y + 14 : a.y - TALL[foe.kind] * a.size - 46;
    const x = Math.min(this.w - w - 8, a.x - w / 2 + 12);
    const zone = zoneOf(g, foe, p);
    this.gauge(c, x, y, w, h, foe.hp, foe.max, zone, p.perfect, { ready: foe.hp <= zone, lag: a.lag, next: this.nextHit(g, foe), dim: foe.hidden ? 0.08 : 1, time: this.time });
    this.readiness(c, x - 19, y + h / 2, h * 0.62, g, p);
  }

  /** У босса несколько полосок одна под другой. На последней зона добивания занимает заметную часть. */
  layered(c, x, y, w, h, hp, foe, zone, perfect, options) {
    const count = foe.layers;
    const size = foe.max / count;
    const n = Math.min(count, Math.max(1, Math.ceil(hp / size)));
    const colors = ['#e8455a', '#b14fd0', '#4f7be0', '#35a6a0'];
    const base = (n - 1) * size;
    this.gauge(c, x, y, w, h, hp - base, size, zone, perfect, { ...options, lag: Math.min(size, Math.max(0, (options.lag ?? hp) - base)), last: n === 1, color: colors[(n - 1) % 4], under: n > 1 ? colors[(n - 2) % 4] : undefined });
    if (n > 1) { c.font = '900 19px system-ui, sans-serif'; c.textAlign = 'right'; c.lineWidth = 5; c.strokeStyle = '#1b1430'; c.fillStyle = '#fff'; c.strokeText(`×${n}`, x + w - 12, y + h / 2 + 7); c.fillText(`×${n}`, x + w - 12, y + h / 2 + 7); }
  }

  bossBar(c, g, foe, p) {
    const w = Math.min(560, this.w - 96);
    const x = (this.w - w) / 2 + 16;
    const top = this.bossTop ?? 74;
    const zone = zoneOf(g, foe, p);
    const ready = foe.hp <= zone && !foe.shield;
    const a = this.actors.get(foe.id);
    if (!foe.layers) foe.layers = Math.max(2, Math.min(9, Math.round(foe.max / (zone * 4.2))));
    c.font = '800 21px system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#1b1430'; c.fillStyle = '#fff';
    c.strokeText(t(`boss.${foe.kind}`)[0], this.w / 2, top - 22); c.fillText(t(`boss.${foe.kind}`)[0], this.w / 2, top - 22);
    const trick = foe.rule === 'trick';
    const real = trick && foe.swap ? top + 38 : top;
    if (trick) {
      // У обмана всё как у настоящей полоски, кроме главного: она не вздрагивает от ударов отряда.
      const fakeHp = Math.max(zone * 0.2, Math.min(foe.max, foe.hp * 1.9 * foe.fake));
      this.layered(c, x, foe.swap ? top : top + 38, w, 26, fakeHp, foe, zone, p.perfect, { ready: fakeHp <= zone, time: this.time });
    }
    this.layered(c, x, real, w, 26, foe.hp, foe, zone, p.perfect, { ready, lag: trick ? foe.hp : a?.lag, next: this.nextHit(g, foe), time: this.time });
    if (foe.shield) { c.save(); c.globalAlpha = 0.55; c.fillStyle = '#7f9fe0'; c.beginPath(); c.roundRect(x, real, w, 26, 13); c.fill(); c.restore(); }
    this.readiness(c, x - 26, top + 13, 18, g, p);
    const line = top + (trick ? 76 : 36);
    const left = Math.max(0, g.bossTime / BOSS.time);
    c.fillStyle = 'rgba(27,20,48,.8)'; c.beginPath(); c.roundRect(x, line, w, 9, 5); c.fill();
    c.fillStyle = left < 0.25 ? '#ff6a5a' : '#9fe6ff'; c.beginPath(); c.roundRect(x, line, Math.max(9, w * Math.min(1, left)), 9, 5); c.fill();
    c.font = '700 16px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#1b1430'; c.fillStyle = '#ffe98a';
    const words = `${t(`rule.${foe.rule}`)} · ${Math.ceil(g.bossTime)} ${t('sec')}`;
    c.strokeText(words, this.w / 2, line + 27); c.fillText(words, this.w / 2, line + 27);
  }
}

export const waveInChapter = (wave) => ((wave - 1) % WAVES_PER_CHAPTER) + 1;
