// Частицы, монеты, всплывающие слова и тряска. Живут только на экране и на правила игры не влияют.
const TAU = Math.PI * 2;

export class Effects {
  constructor() { this.bits = []; this.coins = []; this.words = []; this.rings = []; this.cuts = []; this.shake = 0; }

  burst(x, y, color, count = 14, speed = 260, size = 7) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const v = speed * (0.35 + Math.random() * 0.8);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0.35 + Math.random() * 0.35, age: 0, size: size * (0.5 + Math.random()), color, spin: Math.random() * 9 });
    }
  }
  ring(x, y, color, radius = 90, life = 0.3) { this.rings.push({ x, y, color, radius, life, age: 0 }); }
  slash(x, y, size = 1) { this.cuts.push({ x, y, size, age: 0, life: 0.18, turn: 0.55 + Math.random() * 0.35 }); }
  word(x, y, text, color, size = 26, life = 0.85) { this.words.push({ x: x + (Math.random() - 0.5) * 16, y, text, color, size, life, age: 0 }); }
  coinsTo(x, y, target, count, onArrive) {
    for (let i = 0; i < count; i += 1) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      this.coins.push({ x, y, sx: x + Math.cos(a) * (50 + Math.random() * 60), sy: y + Math.sin(a) * (50 + Math.random() * 50), ox: x, oy: y, target, age: -i * 0.028, life: 0.62, onArrive, last: i === count - 1 });
    }
  }
  kick(power) { this.shake = Math.max(this.shake, power); }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 42);
    for (const b of this.bits) { b.age += dt; b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    for (const w of this.words) w.age += dt;
    for (const r of this.rings) r.age += dt;
    for (const s of this.cuts) s.age += dt;
    for (const c of this.coins) {
      c.age += dt;
      const k = Math.min(1, Math.max(0, c.age / c.life));
      const up = Math.min(1, k / 0.35);
      const fly = Math.max(0, (k - 0.3) / 0.7) ** 2;
      const ax = c.ox + (c.sx - c.ox) * (1 - (1 - up) ** 2);
      const ay = c.oy + (c.sy - c.oy) * (1 - (1 - up) ** 2);
      c.x = ax + (c.target.x - ax) * fly;
      c.y = ay + (c.target.y - ay) * fly;
      if (k >= 1) c.onArrive?.(c.last);
    }
    const alive = (list) => list.filter((e) => e.age < e.life);
    this.bits = alive(this.bits).slice(-220);
    this.words = alive(this.words).slice(-14);
    this.rings = alive(this.rings);
    this.cuts = alive(this.cuts);
    this.coins = alive(this.coins);
  }

  draw(c) {
    for (const r of this.rings) {
      const k = r.age / r.life;
      c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = 10 * (1 - k) + 1;
      c.beginPath(); c.arc(r.x, r.y, r.radius * (0.35 + 0.65 * Math.sqrt(k)), 0, TAU); c.stroke();
    }
    for (const s of this.cuts) {
      const k = s.age / s.life;
      const reach = 128 * s.size;
      const width = 30 * s.size * (1 - k);
      c.save(); c.translate(s.x, s.y); c.rotate(s.turn); c.globalAlpha = 1 - k * k; c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(-reach, 0); c.quadraticCurveTo(0, -width, reach * Math.min(1, 0.3 + k * 4), 0); c.quadraticCurveTo(0, width * 0.4, -reach, 0); c.fill(); c.restore();
    }
    for (const b of this.bits) {
      c.globalAlpha = 1 - (b.age / b.life) ** 2; c.fillStyle = b.color;
      c.save(); c.translate(b.x, b.y); c.rotate(b.spin + b.age * 8); c.fillRect(-b.size / 2, -b.size / 2, b.size, b.size); c.restore();
    }
    c.globalAlpha = 1;
    for (const k of this.coins) if (k.age > 0) coin(c, k.x, k.y, 9, k.age * 14);
    for (const w of this.words) {
      const k = w.age / w.life;
      const pop = k < 0.12 ? 0.6 + (k / 0.12) * 0.6 : Math.max(1, 1.2 - (k - 0.12) * 1.6);
      c.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      c.font = `800 ${w.size * pop}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 6; c.strokeStyle = '#1b1430'; c.lineJoin = 'round';
      c.strokeText(w.text, w.x, w.y - 46 * Math.sqrt(k)); c.fillStyle = w.color; c.fillText(w.text, w.x, w.y - 46 * Math.sqrt(k));
    }
    c.globalAlpha = 1;
  }
}

export function coin(c, x, y, r, turn = 0) {
  c.save(); c.translate(x, y); c.scale(0.35 + 0.65 * Math.abs(Math.cos(turn)), 1);
  c.fillStyle = '#ffd24a'; c.strokeStyle = '#1b1430'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#fff1b0'; c.beginPath(); c.arc(-r * 0.25, -r * 0.25, r * 0.35, 0, TAU); c.fill();
  c.restore();
}
