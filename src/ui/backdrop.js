// Фон главы рисуется один раз на отдельный холст, потом просто копируется.
const PALETTE = [
  { sky: ['#6fc9e8', '#c9f0e4'], far: '#8fd0b4', mid: '#5fae7a', ground: ['#7cc85f', '#4f9b4c'], detail: '#3f8a45', dust: '#ffffff' },
  { sky: ['#2f4a58', '#86a583'], far: '#54756c', mid: '#3b5a50', ground: ['#5c7d4c', '#3c5a3c'], detail: '#2c4632', dust: '#d8ff9a' },
  { sky: ['#7a3f78', '#f7b267'], far: '#c06a6a', mid: '#8f4d63', ground: ['#c9986a', '#94684e'], detail: '#7a5144', dust: '#ffe2a8' },
  { sky: ['#17122e', '#7a2645'], far: '#3a1f45', mid: '#291736', ground: ['#4b3a5c', '#2b2140'], detail: '#1f1730', dust: '#ff9a4d' },
];
export const dustColor = (chapter) => PALETTE[chapter].dust;

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export function paintBackdrop(c, w, h, ground, chapter) {
  const p = PALETTE[chapter];
  const rnd = seeded(77 + chapter * 13);
  const sky = c.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, p.sky[0]); sky.addColorStop(1, p.sky[1]);
  c.fillStyle = sky; c.fillRect(0, 0, w, h);

  glow(c, w * 0.78, ground * 0.3, chapter);
  if (chapter === 0) for (let i = 0; i < 5; i += 1) cloud(c, rnd() * w, 40 + rnd() * ground * 0.35, 0.6 + rnd() * 0.7);
  if (chapter === 3) { c.fillStyle = '#fff'; for (let i = 0; i < 70; i += 1) { c.globalAlpha = 0.2 + rnd() * 0.6; c.fillRect(rnd() * w, rnd() * ground * 0.6, 2, 2); } c.globalAlpha = 1; }

  hills(c, w, ground, p.far, 0.42, 150, rnd);
  landmarks(c, w, ground, chapter, p, rnd);
  hills(c, w, ground, p.mid, 0.24, 90, rnd);
  if (chapter < 2) for (let x = -20; x < w + 40; x += 46 + rnd() * 70) tree(c, x, ground - 6 - rnd() * 14, 0.7 + rnd() * 0.6, chapter, p);

  const soil = c.createLinearGradient(0, ground - 20, 0, h);
  soil.addColorStop(0, p.ground[0]); soil.addColorStop(1, p.ground[1]);
  c.fillStyle = soil; c.fillRect(0, ground - 14, w, h - ground + 14);
  c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(0, ground - 14, w, 5);
  for (let i = 0; i < w / 14; i += 1) speck(c, rnd() * w, ground + 6 + rnd() * (h - ground), chapter, p, rnd);
}

function glow(c, x, y, chapter) {
  const [core, halo, r] = [['#fff6cf', 'rgba(255,246,200,.75)', 34], ['#dfeec0', 'rgba(210,235,170,.4)', 24], ['#ffe7a8', 'rgba(255,214,130,.8)', 46], ['#ff8a5c', 'rgba(255,90,70,.45)', 30]][chapter];
  const g = c.createRadialGradient(x, y, 4, x, y, r * 6);
  g.addColorStop(0, halo); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
  c.fillStyle = core; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
function cloud(c, x, y, s) {
  c.fillStyle = '#e4f5fb';
  for (const [dx, dy, r] of [[0, 0, 22], [26, -9, 28], [56, 0, 21], [28, 8, 24]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); }
}
function hills(c, w, ground, color, lift, step, rnd) {
  c.fillStyle = color; c.beginPath(); c.moveTo(0, ground);
  let y = ground * (1 - lift);
  c.lineTo(0, y);
  for (let x = 0; x < w + step; x += step) { const next = ground * (1 - lift * (0.55 + rnd() * 0.75)); c.quadraticCurveTo(x + step * 0.5, y - 26 + rnd() * 24, x + step, next); y = next; }
  c.lineTo(w + step, ground); c.closePath(); c.fill();
}
function tree(c, x, y, s, chapter, p) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (chapter === 0) {
    c.fillStyle = '#6b4a33'; c.fillRect(-5, -40, 10, 42);
    c.fillStyle = p.detail;
    for (const [cx, cy, r] of [[0, -66, 30], [-20, -48, 22], [22, -48, 22]]) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.arc(-8, -76, 15, 0, 7); c.fill();
  } else {
    c.strokeStyle = p.detail; c.lineCap = 'round';
    for (const [width, pts] of [[11, [[0, 4], [2, -58], [-6, -104]]], [6, [[1, -52], [26, -84], [30, -108]]], [5, [[-1, -72], [-26, -92], [-30, -116]]], [4, [[26, -84], [44, -92]]]]) {
      c.lineWidth = width; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    }
  }
  c.restore();
}
function landmarks(c, w, ground, chapter, p, rnd) {
  if (chapter === 2) {
    for (let x = 30; x < w; x += 120 + rnd() * 90) {
      const height = 90 + rnd() * 120;
      c.fillStyle = p.detail; c.fillRect(x, ground - height, 30, height); c.fillRect(x - 8, ground - height - 12, 46, 14); c.fillRect(x - 6, ground - 26, 42, 26);
      c.fillStyle = 'rgba(255,220,160,.16)'; c.fillRect(x + 4, ground - height, 6, height);
      if (rnd() > 0.55) { c.strokeStyle = p.detail; c.lineWidth = 20; c.beginPath(); c.arc(x + 82, ground - height + 4, 66, Math.PI, 0); c.stroke(); }
    }
  }
  if (chapter === 3) {
    const base = w * 0.5;
    c.fillStyle = p.detail;
    for (const [dx, width, height] of [[-190, 54, 170], [-120, 70, 230], [-30, 96, 300], [84, 70, 240], [170, 54, 180]]) {
      c.fillRect(base + dx, ground - height, width, height);
      c.beginPath(); c.moveTo(base + dx - 9, ground - height); c.lineTo(base + dx + width / 2, ground - height - 62); c.lineTo(base + dx + width + 9, ground - height); c.fill();
    }
    c.fillRect(base - 210, ground - 110, 460, 110);
    c.fillStyle = '#ffb04d';
    for (let i = 0; i < 26; i += 1) c.fillRect(base - 176 + rnd() * 400, ground - 200 + rnd() * 160, 5, 10);
  }
}
function speck(c, x, y, chapter, p, rnd) {
  c.save(); c.translate(x, y);
  if (chapter === 0 && rnd() > 0.72) { c.fillStyle = ['#fff', '#ffd84d', '#ff8fb1'][Math.floor(rnd() * 3)]; c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fill(); }
  else if (chapter === 3 && rnd() > 0.86) { c.strokeStyle = '#ff6a3d'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(12, 5); c.lineTo(28, 2); c.stroke(); }
  else { c.strokeStyle = p.detail; c.globalAlpha = 0.5; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(-7, -8); c.moveTo(0, 0); c.lineTo(0, -10); c.moveTo(4, 0); c.lineTo(7, -8); c.stroke(); }
  c.restore();
}
