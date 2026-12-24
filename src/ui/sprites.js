// Персонажи рисуются кодом. Начало координат у ног, вверх идёт отрицательный y, рост обычного врага около 130.
const INK = '#1b1430';
const TAU = Math.PI * 2;

function shape(c, fill, build, line = 5) {
  c.beginPath();
  build(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
const oval = (c, fill, x, y, rx, ry, line = 5, turn = 0) => shape(c, fill, () => c.ellipse(x, y, rx, ry, turn, 0, TAU), line);
const poly = (c, fill, points, line = 5) => shape(c, fill, () => { points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, line);
const box = (c, fill, x, y, w, h, r = 8, line = 5) => shape(c, fill, () => c.roundRect(x, y, w, h, r), line);
const stroke = (c, color, width, points) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
/** Палка с обводкой: рука, рукоять, лапа. */
const limb = (c, color, width, points) => { stroke(c, INK, width + 8, points); stroke(c, color, width, points); };
const shade = (c, x, y, rx, ry, alpha = 0.16) => { c.save(); c.globalAlpha *= alpha; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); c.restore(); };
const shine = (c, x, y, rx, ry, turn = -0.5) => { c.save(); c.globalAlpha *= 0.35; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fill(); c.restore(); };
function eye(c, x, y, r, { iris = INK, white = '#fff', look = -0.25, angry = 0 } = {}) {
  oval(c, white, x, y, r, r, 3.5);
  oval(c, iris, x + r * look, y + r * 0.1, r * 0.48, r * 0.52, 0);
  if (angry) stroke(c, INK, 5, [[x - r * 1.15, y - r * (1.1 - angry)], [x + r * 1.1, y - r * (1.1 + angry * 0.4)]]);
}

const FOES = {
  goblin(c, t) {
    const sway = Math.sin(t * 5) * 3;
    limb(c, '#4f8f3a', 13, [[-14, -28], [-18, -4]]);
    limb(c, '#4f8f3a', 13, [[16, -28], [20, -4]]);
    box(c, '#8a5a34', -26, -62, 54, 40, 14);
    stroke(c, '#5c3a20', 5, [[-24, -34], [26, -34]]);
    c.save(); c.translate(-26, -52); c.rotate(-0.5 + sway * 0.03);
    limb(c, '#6fbf4b', 12, [[0, 0], [-18, 8]]);
    limb(c, '#7b5130', 12, [[-18, 14], [-34, -34]]);
    oval(c, '#94653f', -37, -42, 14, 17);
    c.restore();
    c.translate(0, sway * 0.6);
    poly(c, '#6fbf4b', [[-32, -96], [-82, -122], [-38, -76]]);
    poly(c, '#6fbf4b', [[34, -96], [80, -118], [38, -76]]);
    poly(c, '#d98a6a', [[-40, -94], [-66, -110], [-42, -84]], 0);
    oval(c, '#7ccf55', 0, -88, 42, 35);
    shine(c, -14, -108, 14, 7);
    eye(c, -18, -92, 11, { white: '#ffe86b', angry: 0.35 });
    eye(c, 12, -92, 10, { white: '#ffe86b', angry: 0.35 });
    oval(c, '#5ba83c', -5, -80, 8, 6, 4);
    shape(c, '#3d1f2c', () => { c.moveTo(-26, -70); c.quadraticCurveTo(-4, -56, 20, -70); c.quadraticCurveTo(-4, -64, -26, -70); }, 4);
    poly(c, '#fff', [[-17, -67], [-13, -56], [-9, -65]], 3);
  },
  wolf(c, t) {
    const run = Math.sin(t * 9);
    limb(c, '#4c5a78', 12, [[34, -34], [40 + run * 5, -4]]);
    limb(c, '#4c5a78', 12, [[-20, -34], [-24 - run * 5, -4]]);
    shape(c, '#6d7fa3', () => { c.moveTo(52, -58); c.quadraticCurveTo(88, -96, 100, -58 + run * 5); c.quadraticCurveTo(84, -50, 54, -40); c.closePath(); });
    oval(c, '#7c90b8', 12, -50, 50, 27);
    limb(c, '#6d7fa3', 13, [[44, -34], [50 - run * 5, -4]]);
    limb(c, '#6d7fa3', 13, [[-10, -34], [-12 + run * 5, -4]]);
    poly(c, '#dfe7f5', [[-34, -60], [-20, -26], [6, -40], [0, -66]], 0);
    poly(c, '#6d7fa3', [[-32, -96], [-24, -128], [-10, -98]]);
    poly(c, '#6d7fa3', [[-54, -92], [-54, -124], [-36, -100]]);
    shape(c, '#7c90b8', () => { c.moveTo(-6, -96); c.quadraticCurveTo(-30, -112, -58, -94); c.lineTo(-92, -74); c.quadraticCurveTo(-96, -62, -80, -60); c.lineTo(-46, -56); c.quadraticCurveTo(-8, -54, -6, -96); });
    oval(c, INK, -90, -73, 7, 6, 0);
    eye(c, -44, -84, 8, { white: '#ffd24a', angry: 0.45 });
    stroke(c, INK, 4, [[-84, -62], [-52, -62]]);
    poly(c, '#fff', [[-76, -62], [-72, -52], [-68, -62]], 3);
    shine(c, 6, -66, 24, 6, 0);
  },
  troll(c, t) {
    const breath = Math.sin(t * 2.4) * 3;
    limb(c, '#3f6f78', 22, [[-22, -40], [-26, -8]]);
    limb(c, '#3f6f78', 22, [[26, -40], [30, -8]]);
    oval(c, '#5d9aa3', 4, -76, 56 + breath * 0.5, 50 + breath * 0.5);
    oval(c, '#a9d3c4', -8, -64, 32, 30, 0);
    box(c, '#7a4b2e', -40, -42, 90, 20, 8);
    limb(c, '#5d9aa3', 20, [[48, -96], [70, -60], [62, -30 + breath]]);
    limb(c, '#5d9aa3', 20, [[-42, -96], [-66, -62], [-60, -32 - breath]]);
    oval(c, '#6fae55', 38, -118, 26, 13);
    oval(c, '#6fae55', -30, -120, 24, 12);
    oval(c, '#6aabb5', -8, -128 + breath, 31, 28);
    shape(c, '#2f4f6a', () => { c.moveTo(-34, -146 + breath); c.quadraticCurveTo(-8, -184, 20, -146 + breath); c.quadraticCurveTo(-6, -156, -34, -146 + breath); });
    eye(c, -22, -134 + breath, 7, { white: '#fff3a0' });
    eye(c, 4, -134 + breath, 7, { white: '#fff3a0' });
    oval(c, '#4f8f98', -14, -120 + breath, 12, 9);
    stroke(c, INK, 4, [[-26, -108 + breath], [4, -108 + breath]]);
    poly(c, '#fff', [[-22, -108 + breath], [-18, -118 + breath], [-14, -108 + breath]], 3);
  },
  knight(c, t) {
    const sway = Math.sin(t * 3) * 2;
    limb(c, '#6c7288', 18, [[-15, -38], [-18, -6]]);
    limb(c, '#6c7288', 18, [[17, -38], [20, -6]]);
    box(c, '#a9b1c9', -34, -98, 70, 64, 18);
    poly(c, '#c6463f', [[-16, -98], [20, -98], [14, -40], [-10, -40]], 4);
    oval(c, '#868fa9', 38, -90, 17, 15);
    c.save(); c.translate(-2, sway);
    shape(c, '#e14b43', () => { c.moveTo(6, -146); c.quadraticCurveTo(44, -176, 56, -128); c.quadraticCurveTo(34, -138, 14, -132); c.closePath(); });
    box(c, '#c3cadd', -30, -146, 60, 52, 20);
    box(c, '#2a2140', -30, -126, 44, 11, 5, 4);
    oval(c, '#ff6a4d', -16, -120.5, 4, 3, 0);
    oval(c, '#ff6a4d', 2, -120.5, 4, 3, 0);
    shine(c, -10, -138, 13, 4, 0);
    c.restore();
    shape(c, '#7d879f', () => { c.moveTo(-64, -104); c.lineTo(-18, -104); c.quadraticCurveTo(-16, -52, -41, -34); c.quadraticCurveTo(-68, -52, -64, -104); }, 6);
    shape(c, '#d9a441', () => { c.moveTo(-54, -94); c.lineTo(-28, -94); c.quadraticCurveTo(-28, -62, -41, -50); c.quadraticCurveTo(-55, -62, -54, -94); }, 4);
  },
  ghost(c, t, { hidden } = {}) {
    const lift = Math.sin(t * 3) * 7;
    c.save(); c.globalAlpha *= hidden ? 0.4 : 0.94; c.translate(0, -16 + lift);
    shape(c, '#cfe6ff', () => {
      c.moveTo(-44, -20);
      c.quadraticCurveTo(-52, -122, 0, -124);
      c.quadraticCurveTo(52, -122, 46, -20);
      for (let i = 0; i < 4; i += 1) c.quadraticCurveTo(46 - i * 23 - 6, (i % 2 ? -26 : 4) + Math.sin(t * 6 + i) * 4, 46 - (i + 1) * 22.5, -16);
    });
    c.globalAlpha *= 0.9;
    limb(c, '#cfe6ff', 13, [[-42, -66], [-66, -58 + Math.sin(t * 4) * 6]]);
    limb(c, '#cfe6ff', 13, [[42, -66], [62, -78 - Math.sin(t * 4) * 6]]);
    oval(c, '#2c2350', -18, -84, 9, 13, 0);
    oval(c, '#2c2350', 12, -84, 9, 13, 0);
    oval(c, '#7ff3ff', -20, -82, 3.5, 5, 0);
    oval(c, '#7ff3ff', 10, -82, 3.5, 5, 0);
    oval(c, '#2c2350', -4, -56, 8, 11 + Math.sin(t * 3) * 3, 0);
    shine(c, -20, -106, 12, 6);
    c.restore();
  },
  thief(c, t) {
    const step = Math.sin(t * 7) * 3;
    limb(c, '#2f2b4a', 13, [[-10, -34], [-14 - step, -4]]);
    limb(c, '#2f2b4a', 13, [[14, -34], [18 + step, -4]]);
    oval(c, '#c9a063', 40, -78 + step, 34, 32);
    stroke(c, '#8a6636', 6, [[24, -106 + step], [44, -112 + step]]);
    shape(c, null, () => { c.moveTo(48, -90 + step); c.quadraticCurveTo(28, -92 + step, 32, -78 + step); c.quadraticCurveTo(52, -78 + step, 48, -66 + step); c.quadraticCurveTo(34, -60 + step, 28, -68 + step); }, 5);
    shape(c, '#5a4c8f', () => { c.moveTo(-28, -26); c.quadraticCurveTo(-34, -84, 0, -92); c.quadraticCurveTo(32, -84, 28, -26); c.closePath(); });
    shape(c, '#6b5bab', () => { c.moveTo(-40, -86); c.quadraticCurveTo(-38, -144, 4, -146); c.quadraticCurveTo(42, -132, 32, -82); c.quadraticCurveTo(0, -66, -40, -86); });
    oval(c, '#231b3a', -8, -98, 27, 23, 4);
    eye(c, -18, -100, 7.5, { white: '#fff6d8', angry: 0.4 });
    eye(c, 2, -100, 7.5, { white: '#fff6d8', angry: 0.4 });
    c.save(); c.translate(-28, -58); c.rotate(-0.4 + step * 0.04);
    limb(c, '#6b5bab', 11, [[0, 0], [-20, 6]]);
    poly(c, '#e8edf8', [[-22, 0], [-54, -8], [-24, 12]], 4);
    c.restore();
  },
  slime(c, t) {
    const w = Math.sin(t * 5) * 0.06;
    c.save(); c.scale(1 + w, 1 - w);
    shape(c, '#e36ab3', () => { c.moveTo(-58, -2); c.quadraticCurveTo(-66, -88, 0, -96); c.quadraticCurveTo(66, -88, 60, -2); c.quadraticCurveTo(0, 8, -58, -2); });
    c.save(); c.globalAlpha *= 0.35; oval(c, '#ffc4e6', 12, -26, 38, 20, 0); c.restore();
    shine(c, -26, -70, 14, 9);
    eye(c, -18, -48, 11); eye(c, 14, -48, 11);
    shape(c, '#7a1f56', () => { c.moveTo(-14, -28); c.quadraticCurveTo(-2, -14, 10, -28); c.closePath(); }, 4);
    c.restore();
  },
  slimelet(c, t) { c.save(); c.scale(0.55, 0.55); FOES.slime(c, t * 1.4); c.restore(); },
  bomb(c, t) {
    const hop = Math.abs(Math.sin(t * 5)) * 7;
    oval(c, '#e08a3a', -18, -7, 15, 8); oval(c, '#e08a3a', 18, -7, 15, 8);
    c.translate(0, -hop);
    oval(c, '#3b3a55', 0, -58, 47, 46);
    shine(c, -18, -80, 14, 8);
    box(c, '#6a6a86', -13, -112, 26, 15, 5);
    shape(c, null, () => { c.moveTo(0, -112); c.quadraticCurveTo(8, -136, 28, -132); }, 6);
    const spark = 7 + Math.sin(t * 26) * 3;
    oval(c, '#ff7a2e', 30, -133, spark + 5, spark + 5, 0); oval(c, '#ffe25e', 30, -133, spark, spark, 0);
    eye(c, -18, -60, 11, { white: '#ffd9c2', angry: 0.5 }); eye(c, 13, -60, 11, { white: '#ffd9c2', angry: 0.5 });
    stroke(c, '#ff9d7a', 5, [[-16, -36], [-8, -40], [0, -36], [8, -40], [14, -36]]);
  },

  shieldbearer(c, t, { shield } = {}) {
    const b = Math.sin(t * 2) * 2;
    limb(c, '#4b5f3a', 24, [[-20, -44], [-26, -8]]); limb(c, '#4b5f3a', 24, [[26, -44], [32, -8]]);
    oval(c, '#7f9a55', 4, -82, 54, 50 + b);
    box(c, '#63432b', -44, -80, 98, 40, 12);
    stroke(c, '#d9a441', 7, [[-40, -60], [50, -60]]);
    limb(c, '#7f9a55', 21, [[48, -106], [76, -76], [70, -44]]);
    limb(c, '#94653f', 11, [[70, -30], [84, -132]]);
    poly(c, '#b9c2d8', [[60, -128], [84, -164], [112, -122], [88, -112]], 6);
    oval(c, '#8fae60', -10, -140 + b, 37, 33);
    poly(c, '#b9c2d8', [[-46, -150 + b], [-10, -186 + b], [28, -150 + b]], 6);
    poly(c, '#f2ead6', [[-44, -156 + b], [-66, -184 + b], [-34, -166 + b]]); poly(c, '#f2ead6', [[24, -158 + b], [44, -186 + b], [14, -168 + b]]);
    eye(c, -26, -140 + b, 8, { white: '#ffdf5a', angry: 0.5 }); eye(c, 2, -140 + b, 8, { white: '#ffdf5a', angry: 0.5 });
    poly(c, '#fff', [[-30, -118 + b], [-25, -132 + b], [-20, -118 + b]], 3); poly(c, '#fff', [[-4, -118 + b], [1, -132 + b], [6, -118 + b]], 3);
    c.save(); c.translate(-54, shield ? -78 : -34); c.rotate(shield ? 0 : -1.15);
    shape(c, shield ? '#6f86c9' : '#56689c', () => { c.moveTo(-38, -62); c.quadraticCurveTo(0, -76, 38, -62); c.quadraticCurveTo(42, 26, 0, 62); c.quadraticCurveTo(-42, 26, -38, -62); }, 7);
    shape(c, '#d9a441', () => { c.moveTo(0, -46); c.lineTo(14, -10); c.lineTo(0, 34); c.lineTo(-14, -10); c.closePath(); }, 4);
    c.restore();
  },
  healer(c, t, { glow = 0 } = {}) {
    const b = Math.sin(t * 2.2) * 3;
    limb(c, '#4d7d4a', 22, [[-44, -34], [-62, -6]]); limb(c, '#4d7d4a', 22, [[48, -34], [64, -6]]);
    shape(c, '#6aa862', () => { c.moveTo(-70, -18); c.quadraticCurveTo(-78, -108 - b, 0, -114 - b); c.quadraticCurveTo(78, -108 - b, 72, -18); c.quadraticCurveTo(0, 2, -70, -18); });
    oval(c, '#cfe5a6', -4, -44, 46, 32 + b, 0);
    for (const [x, y, r] of [[36, -92, 7], [52, -66, 5], [22, -106, 5]]) oval(c, '#558d4e', x, y, r, r, 3);
    oval(c, '#6aa862', -34, -118 - b, 19, 19); oval(c, '#6aa862', 18, -120 - b, 19, 19);
    eye(c, -36, -119 - b, 13, { white: '#ffcf5a' }); eye(c, 16, -121 - b, 13, { white: '#ffcf5a' });
    stroke(c, INK, 5, [[-46, -80 - b], [-8, -72 - b], [32, -82 - b]]);
    shape(c, '#8a4fa0', () => { c.moveTo(-44, -134 - b); c.quadraticCurveTo(-8, -152 - b, 30, -136 - b); c.lineTo(8, -196 - b); c.quadraticCurveTo(-2, -204 - b, -8, -192 - b); c.closePath(); });
    limb(c, '#7b5130', 9, [[-82, -4], [-86, -132]]);
    oval(c, '#7dff9b', -86, -146, 17 + glow * 8, 17 + glow * 8); shine(c, -92, -152, 5, 4);
    limb(c, '#6aa862', 14, [[-56, -60], [-82, -66]]);
  },
  trickster(c, t) {
    const b = Math.sin(t * 3.4) * 5;
    limb(c, '#b03a6b', 13, [[-12, -44], [-20, -6]]); limb(c, '#3a7ab0', 13, [[14, -44], [22, -6]]);
    poly(c, '#d84a82', [[-32, -40], [0, -108], [0, -36]]); poly(c, '#4a9ad8', [[34, -40], [0, -108], [0, -36]]);
    limb(c, '#4a9ad8', 12, [[20, -84], [58, -96 + b]]); limb(c, '#d84a82', 12, [[-20, -84], [-58, -70 - b]]);
    oval(c, '#ffe25e', 62, -100 + b, 11, 11, 4); oval(c, '#ff7ad0', -64, -72 - b, 11, 11, 4);
    c.save(); c.translate(0, b * 0.7);
    shape(c, '#d84a82', () => { c.moveTo(-6, -156); c.quadraticCurveTo(-64, -190, -74, -128); c.quadraticCurveTo(-48, -150, -34, -128); c.closePath(); });
    shape(c, '#4a9ad8', () => { c.moveTo(6, -156); c.quadraticCurveTo(64, -190, 74, -128); c.quadraticCurveTo(48, -150, 34, -128); c.closePath(); });
    oval(c, '#ffe25e', -74, -122, 9, 9, 4); oval(c, '#ffe25e', 74, -122, 9, 9, 4);
    shape(c, '#fdf6ea', () => c.arc(0, -124, 38, Math.PI / 2, -Math.PI / 2)); shape(c, '#2c2350', () => c.arc(0, -124, 38, -Math.PI / 2, Math.PI / 2));
    oval(c, INK, -16, -130, 6, 9, 0); oval(c, '#fdf6ea', 16, -130, 6, 9, 0);
    shape(c, null, () => { c.moveTo(-22, -110); c.quadraticCurveTo(-10, -96, 0, -104); }, 5);
    stroke(c, '#fdf6ea', 5, [[0, -104], [10, -112], [22, -104]]);
    c.restore();
  },
  lord(c, t, { phase = 0, shield } = {}) {
    const b = Math.sin(t * 1.8) * 3;
    const aura = ['#6f86c9', '#7dff9b', '#ff7ad0'][phase] ?? '#6f86c9';
    c.save(); c.globalAlpha *= 0.28 + Math.sin(t * 4) * 0.08; oval(c, aura, 0, -100, 104, 116, 0); c.restore();
    shape(c, '#6b1f3a', () => { c.moveTo(-30, -140); c.quadraticCurveTo(-90, -70, -76, -4); c.quadraticCurveTo(0, -20, 84, -4); c.quadraticCurveTo(92, -70, 36, -140); c.closePath(); });
    limb(c, '#d8d2c4', 14, [[-16, -46], [-20, -8]]); limb(c, '#d8d2c4', 14, [[20, -46], [24, -8]]);
    box(c, '#3a3352', -40, -128, 82, 86, 18);
    for (let i = 0; i < 3; i += 1) stroke(c, '#d8d2c4', 7, [[-22, -110 + i * 20], [24, -110 + i * 20]]);
    limb(c, '#d8d2c4', 13, [[40, -114], [70, -86 + b], [64, -60 + b]]);
    limb(c, '#4a4468', 10, [[66, -34 + b], [66, -176 + b]]); oval(c, aura, 66, -190 + b, 19, 19); shine(c, 60, -196 + b, 6, 4);
    c.save(); c.translate(0, b);
    oval(c, '#ece6d6', -4, -160, 36, 34); box(c, '#ece6d6', -26, -140, 44, 24, 8);
    for (const x of [-14, -4, 6]) stroke(c, INK, 3.5, [[x, -132], [x, -118]]);
    oval(c, INK, -20, -162, 10, 12, 0); oval(c, INK, 8, -162, 10, 12, 0);
    oval(c, aura, -21, -161, 5, 6, 0); oval(c, aura, 7, -161, 5, 6, 0);
    poly(c, '#f0b93a', [[-42, -178], [-46, -218], [-24, -198], [-4, -226], [16, -198], [38, -218], [34, -178]], 6);
    oval(c, '#e14b43', -4, -190, 6, 6, 3);
    c.restore();
    if (shield) { c.save(); c.globalAlpha *= 0.5; oval(c, '#9fc0ff', -20, -96, 92, 104, 6); c.restore(); }
  },
};

const FRIENDS = {
  hero(c, t, { swing = 0, power = 0 } = {}) {
    const b = Math.sin(t * 3) * 2;
    shape(c, '#e8683c', () => { c.moveTo(-12, -86); c.quadraticCurveTo(-66, -82 + Math.sin(t * 5) * 8, -78, -50 + Math.sin(t * 5 + 1) * 10); c.quadraticCurveTo(-48, -56, -16, -64); c.closePath(); });
    limb(c, '#33406e', 15, [[-12, -34], [-16, -6]]); limb(c, '#33406e', 15, [[14, -34], [18, -6]]);
    box(c, '#5571c2', -28, -82, 56, 52, 16);
    stroke(c, '#d9a441', 6, [[-24, -46], [24, -46]]);
    c.save(); c.translate(0, b);
    oval(c, '#f6c9a0', 4, -104, 32, 29);
    shape(c, '#c3cadd', () => { c.moveTo(-32, -100); c.quadraticCurveTo(-34, -146, 6, -146); c.quadraticCurveTo(42, -144, 38, -106); c.quadraticCurveTo(6, -120, -32, -100); });
    shape(c, '#e8683c', () => { c.moveTo(0, -146); c.quadraticCurveTo(-22, -176, -48, -152); c.quadraticCurveTo(-28, -150, -14, -138); c.closePath(); });
    oval(c, INK, 14, -102, 4.5, 7, 0); oval(c, INK, 30, -102, 4, 7, 0);
    stroke(c, INK, 4, [[16, -88], [28, -89]]);
    c.restore();
    c.save(); c.translate(22, -64); c.rotate(-0.9 + swing * 1.75);
    limb(c, '#5571c2', 12, [[0, 0], [18, 0]]);
    if (power > 0) { c.save(); c.globalAlpha *= 0.2 + power * 0.45; oval(c, '#ffb03a', 66, 0, 58, 18 + power * 8, 0); c.restore(); }
    poly(c, '#eef3ff', [[30, -9], [104, -8], [122, 0], [104, 8], [30, 9]], 5);
    stroke(c, '#b5c0da', 3, [[36, 0], [104, 0]]);
    box(c, '#d9a441', 22, -17, 11, 34, 4);
    c.restore();
  },
  sword(c, t, { wind = 0 } = {}) {
    limb(c, '#4a2f3f', 10, [[-8, -22], [-10, -4]]); limb(c, '#4a2f3f', 10, [[10, -22], [12, -4]]);
    box(c, '#c6463f', -19, -56, 38, 36, 11);
    oval(c, '#f2bd94', 2, -72, 21, 19, 4.5);
    shape(c, '#7a3b22', () => { c.moveTo(-20, -72); c.quadraticCurveTo(-22, -98, 4, -96); c.quadraticCurveTo(26, -94, 22, -76); c.quadraticCurveTo(4, -86, -20, -72); }, 4.5);
    oval(c, INK, 10, -70, 3, 4.5, 0); oval(c, INK, 19, -70, 3, 4.5, 0);
    c.save(); c.translate(15, -44); c.rotate(-0.4 - wind * 1.5); limb(c, '#c6463f', 8, [[0, 0], [11, 0]]);
    poly(c, '#eef3ff', [[18, -5], [56, -4], [64, 0], [56, 4], [18, 5]], 4); box(c, '#d9a441', 13, -9, 6, 18, 3, 3); c.restore();
  },
  archer(c, t, { wind = 0 } = {}) {
    limb(c, '#3f3a2c', 9, [[-7, -22], [-9, -4]]); limb(c, '#3f3a2c', 9, [[9, -22], [11, -4]]);
    box(c, '#b9853a', -17, -54, 34, 34, 11);
    oval(c, '#f2bd94', 3, -68, 19, 17, 4.5);
    shape(c, '#f0c24b', () => { c.moveTo(-22, -58); c.quadraticCurveTo(-26, -96, 6, -94); c.quadraticCurveTo(20, -90, 22, -76); c.quadraticCurveTo(4, -80, -6, -58); c.closePath(); }, 4.5);
    oval(c, INK, 10, -67, 2.8, 4.2, 0); oval(c, INK, 18, -67, 2.8, 4.2, 0);
    c.save(); c.translate(28, -42);
    shape(c, null, () => c.arc(-10, 0, 28, -1.1, 1.1), 9); c.strokeStyle = '#a06a3a'; c.lineWidth = 4.5; c.beginPath(); c.arc(-10, 0, 28, -1.1, 1.1); c.stroke();
    stroke(c, '#efe6cf', 2, [[3, -25], [3 - wind * 17, 0], [3, 25]]);
    if (wind > 0.1) stroke(c, '#efe6cf', 4, [[3 - wind * 17, 0], [28 - wind * 8, 0]]);
    c.restore();
    limb(c, '#b9853a', 8, [[8, -44], [22, -42]]);
  },
  mage(c, t, { wind = 0 } = {}) {
    shape(c, '#5b4bb0', () => { c.moveTo(-24, -4); c.quadraticCurveTo(-18, -56, 0, -58); c.quadraticCurveTo(18, -56, 24, -4); c.closePath(); }, 4.5);
    oval(c, '#f2bd94', 3, -70, 18, 16, 4.5);
    shape(c, '#e9ecf7', () => { c.moveTo(-8, -64); c.quadraticCurveTo(8, -30, 20, -62); c.quadraticCurveTo(6, -56, -8, -64); }, 4);
    shape(c, '#6f5cd6', () => { c.moveTo(-28, -78); c.quadraticCurveTo(2, -90, 32, -78); c.lineTo(4, -132); c.quadraticCurveTo(-10, -136, -8, -122); c.closePath(); }, 4.5);
    oval(c, INK, 9, -72, 2.6, 4, 0); oval(c, INK, 17, -72, 2.6, 4, 0);
    limb(c, '#7b5130', 6, [[32, -4], [32, -74]]);
    oval(c, '#7fd8ff', 32, -84, 9 + wind * 7, 9 + wind * 7, 4);
    if (wind > 0.4) { c.save(); c.globalAlpha *= wind * 0.4; oval(c, '#bff0ff', 32, -84, 22, 22, 0); c.restore(); }
    limb(c, '#5b4bb0', 8, [[12, -46], [30, -44]]);
  },
  golem(c, t, { wind = 0 } = {}) {
    box(c, '#6d6a7d', -24, -26, 18, 26, 5, 4.5); box(c, '#6d6a7d', 8, -26, 18, 26, 5, 4.5);
    box(c, '#8b889c', -36, -88, 74, 66, 16);
    oval(c, '#6fae55', -20, -88, 16, 8, 4);
    box(c, '#9d9aae', -16, -116, 40, 34, 10);
    oval(c, '#7fe8ff', 2, -99, 5, 6, 0); oval(c, '#7fe8ff', 16, -99, 5, 6, 0);
    c.save(); c.translate(34, -72); c.rotate(-wind * 2); limb(c, '#8b889c', 15, [[0, 0], [14, 22]]); box(c, '#a8a5ba', 2, 18, 30, 28, 9, 4.5); c.restore();
  },
};

export function drawFoe(c, kind, t, state = {}) { c.save(); FOES[kind](c, t, state); c.restore(); }
export function drawFriend(c, kind, t, state = {}) { c.save(); FRIENDS[kind](c, t, state); c.restore(); }
export function drawShadow(c, width) { shade(c, 0, 0, width, width * 0.2, 0.28); }
