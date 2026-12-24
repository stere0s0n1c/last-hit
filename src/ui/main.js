import { CHAPTERS, LAST_WAVE, WAVES_PER_CHAPTER } from '../core/content.js';
import { chapterIndex, isBossWave, xpForLevel } from '../core/balance.js';
import { away, blowHorn, createGame, cupsReady, newParty, power, priceHero, strike, tick } from '../core/game.js';
import { SAVE_KEY, restore, serialize } from '../core/save.js';
import { icon } from './icons.js';
import { getLang, guessLang, setLang, short, t } from './i18n.js';
import { music, play, sleep, sound, volume, wake } from './audio.js';
import { Panel } from './panel.js';
import { Scene } from './scene.js';

const $ = (id) => document.getElementById(id);
const PREFS_KEY = 'last-hit.prefs';
const STEP = 1 / 120;
const SHOP_SPEED = 0.15;

const prefs = { sound: true, music: true, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, lang: guessLang(), seen: {} };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY)) ?? {}); } catch { /* первый запуск */ }
const savePrefs = () => store(PREFS_KEY, JSON.stringify(prefs));
function store(key, text) { try { localStorage.setItem(key, text); } catch { /* приватный режим: играем без сохранения */ } }

let g = createGame({ seed: (Date.now() ^ 0x5f3759df) | 0 });
let running = false; // идёт ли бой: стоит на паузе, пока открыто окно
let frozen = 0; // стоп-кадр после удара
let bannerLeft = 0;
let lesson = false; // первый враг вошёл в зону: ждём первого удара игрока
let shownGold = 0;
let spare = 0;
let leftAt = 0;
let browsing = 0; // сколько секунд ещё замедлять время ради магазина

setLang(prefs.lang);
const scene = new Scene($('view'));
const panel = new Panel((fn) => { const ok = fn(g); if (ok) flush(); else wake(); return ok; }, askParty);
for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
applyPrefs();

function applyPrefs() {
  sound.on = prefs.sound; sound.music = prefs.music; volume();
  scene.calmMotion = !prefs.shake;
  document.title = t('title');
  $('strike').textContent = t('strike');
  $('horn').setAttribute('aria-label', t('horn'));
  $('menu').setAttribute('aria-label', t('settings'));
  $('slow').textContent = t('slow');
  $('view').setAttribute('aria-label', t('keys'));
}

// ---- События боя ----
const ON_SOUND = {
  hit: (e) => (e.by === 'hero' ? play.early() : play.squad(e.by)), last: (e) => play.last(e.streak, e.perfect), deny: () => play.deny(), blocked: (e) => e.by === 'hero' && play.blocked(),
  explode: () => play.explode(), buy: () => play.buy(), assemble: () => play.build(), level: () => play.level(), bossFail: () => play.fail(), victory: () => play.win(), horn: () => play.horn(), zone: () => play.zone(), phase: () => play.boss(),
};

function flush() {
  while (g.events.length > 0) {
    const e = g.events.shift();
    frozen = Math.max(frozen, scene.react(g, e, coinLanded));
    ON_SOUND[e.t]?.(e);
    story(e);
  }
}

function story(e) {
  if (e.t === 'zone' && g.stats.last === 0 && !lesson) { lesson = true; hint('now', { loud: true, sticky: true }); }
  if (e.t === 'last') {
    lesson = false;
    if (g.stats.last === 1) hint('first', { force: true });
    if (g.stats.last === 6) hint('perfect');
    pop($('streak'), 'pop');
  }
  if (e.t === 'hit' && e.by === 'hero') hint('early');
  if (e.t === 'deny') hint('deny');
  if (e.t === 'wave') {
    const first = (e.wave - 1) % WAVES_PER_CHAPTER === 0;
    if (first && e.wave <= LAST_WAVE) banner(t('chapter')[chapterIndex(e.wave)], `${t('wave')} ${e.wave}`, 1.6);
    if (e.wave === 3) hint('items');
    if (e.wave === 12) hint('two');
    if (e.wave === 13 && g.squad.mage.level > 0) hint('mage');
  }
  if (e.t === 'spawn') {
    if (e.boss) { play.boss(); const [name, rule] = t(`boss.${e.kind}`); banner(name, rule, 2.4); } else if (e.kind in t('hint')) hint(e.kind);
  }
  if (e.t === 'phase') banner(t('boss.lord')[0], t(`rule.${e.rule}`), 1.7);
  if (e.t === 'bossFail') hint('bossFail', { text: t('bossFail'), force: true });
  if (e.t === 'victory') victory();
}

const pop = (node, name) => { node.classList.remove(name); void node.offsetWidth; node.classList.add(name); };
function coinLanded(last) { if (last) pop($('gold'), 'bump'); }

// ---- Подсказки и заставки ----
let hintLeft = 0;
let hintSticky = false;
function hint(id, { loud = false, sticky = false, force = false, text = t(`hint.${id}`) } = {}) {
  if (!force && prefs.seen[id]) return;
  if (hintSticky && !loud && g.stats.last === 0) return;
  prefs.seen[id] = 1; savePrefs();
  const node = $('hint');
  node.textContent = text;
  node.classList.toggle('loud', loud);
  node.classList.add('on');
  hintLeft = 4.5; hintSticky = sticky;
}
function banner(title, text, seconds) {
  const node = $('banner');
  node.hidden = true; void node.offsetWidth; node.hidden = false;
  node.querySelector('b').textContent = title;
  node.querySelector('span').textContent = text;
  bannerLeft = seconds;
}

// ---- Удар ----
function hit(id = null) {
  if (!running) return;
  wake();
  if (bannerLeft > 0.3) { bannerLeft = 0.3; return; }
  // Мышь лежит в магазине: первый удар только возвращает в бой, иначе замедление стало бы подсказкой.
  if (browsing === Infinity) { browsing = 0; return; }
  browsing = 0;
  strike(g, id);
  flush();
}
$('view').addEventListener('pointerdown', (e) => { e.preventDefault(); hit(scene.pick(e.clientX, e.clientY)); });
$('strike').addEventListener('pointerdown', (e) => { e.preventDefault(); hit(); });
$('horn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (running && blowHorn(g)) flush(); });
$('menu').addEventListener('click', settings);
document.addEventListener('contextmenu', (e) => e.target === $('view') && e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (e.repeat && e.code === 'Space') { e.preventDefault(); return; }
  if ($('dialog').open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); hit(); }
  if (/^Digit[1-4]$/.test(e.code)) { const a = [...scene.actors.values()].find((x) => x.slot === Number(e.code.at(-1)) - 1); if (a) hit(a.id); }
  if (e.code === 'KeyH' && running && blowHorn(g)) flush();
  if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); settings(); }
  if (e.code === 'KeyM') { prefs.sound = !prefs.sound; prefs.music = prefs.sound; applyPrefs(); savePrefs(); }
});
document.addEventListener('keyup', (e) => { if (e.code === 'Space' && !$('dialog').open) e.preventDefault(); });

// Пока игрок читает магазин, бой почти стоит: мышь внутри или недавнее касание.
for (const type of ['pointermove', 'pointerdown']) $('shop').addEventListener(type, (e) => { if (g.stats.last > 0) browsing = e.pointerType === 'mouse' ? Infinity : 2.5; }, { passive: true });
$('shop').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') browsing = 0; });

// ---- Окна ----
function dialog(html, wire, onClose = () => { running = true; }) {
  const node = $('dialog');
  running = false;
  node.innerHTML = html;
  wire?.(node);
  for (const b of node.querySelectorAll('[data-close]')) b.addEventListener('click', () => { wake(); node.close(); });
  node.onclose = onClose;
  if (!node.open) node.showModal();
}
function welcome(returning, gain) {
  const extra = gain && gain.xp >= 1 ? `<p>${t('awayText')(t('hours')(gain.hours), short(gain.xp), gain.levels)}</p>` : '';
  dialog(`<h1>${returning && extra ? t('away') : t('title')}</h1>${extra || `<p>${t('tagline')}</p>`}<div class="menu"><button class="main" data-close autofocus>${t(returning ? 'resume' : 'play')}</button><button data-lang>${t('lang')}</button></div><small>${t('keys')}</small>`, (node) => {
    node.querySelector('[data-lang]').addEventListener('click', () => { switchLang(); welcome(returning, gain); });
  });
}
function switchLang() { prefs.lang = getLang() === 'ru' ? 'en' : 'ru'; setLang(prefs.lang); savePrefs(); applyPrefs(); panel.rebuild(); }
function settings() {
  wake();
  const toggle = (key) => `<button class="switch" data-toggle="${key}"><span>${t(key)}</span><b>${prefs[key] ? '●' : '○'}</b></button>`;
  dialog(`<h1>${t('pause')}</h1><div class="menu"><button class="main" data-close autofocus>${t('resume')}</button>${['sound', 'music', 'shake'].map(toggle).join('')}<button data-lang>${t('lang')}</button><button class="danger" data-reset>${t('reset')}</button></div><small>${t('keys')}</small>`, (node) => {
    for (const b of node.querySelectorAll('[data-toggle]')) b.addEventListener('click', () => { prefs[b.dataset.toggle] = !prefs[b.dataset.toggle]; b.querySelector('b').textContent = prefs[b.dataset.toggle] ? '●' : '○'; applyPrefs(); savePrefs(); });
    node.querySelector('[data-lang]').addEventListener('click', () => { switchLang(); settings(); });
    node.querySelector('[data-reset]').addEventListener('click', () => confirmBox(t('resetAsk'), () => { prefs.seen = {}; savePrefs(); begin(createGame({ seed: Date.now() | 0 })); }));
  });
}
function confirmBox(question, onYes) {
  dialog(`<p>${question}</p><div class="menu"><button class="main" data-yes>${t('yes')}</button><button data-close autofocus>${t('no')}</button></div>`, (node) => {
    node.querySelector('[data-yes]').addEventListener('click', () => { onYes(); node.close(); });
  });
}
function askParty() { confirmBox(`${t('partyAsk')} <b>${cupsReady(g)}</b>`, () => { begin(newParty(g)); panel.open('party'); }); }
function begin(next) {
  g = next;
  scene.actors.clear(); scene.shots = {};
  shownGold = g.gold; lesson = false; frozen = 0;
  save();
}
function victory() {
  const time = `${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`;
  const rows = [['time', time], ['lastHits', g.stats.last], ['perfects', g.stats.perfect], ['denied', g.stats.denied], ['bestStreak', g.stats.bestStreak]];
  setTimeout(() => dialog(`<h1>${t('victory')}</h1><p>${t('victoryText')}</p><div class="stats">${rows.map(([k, v]) => `<span>${t(k)}</span><b>${v}</b>`).join('')}</div><div class="menu"><button class="main" data-party>${t('partyReady')}: +${cupsReady(g)}</button><button data-close>${t('goOn')}</button></div>`, (node) => {
    node.querySelector('[data-party]').addEventListener('click', () => { begin(newParty(g)); panel.open('party'); node.close(); });
  }), 900);
}

// ---- Сохранение ----
function save() { store(SAVE_KEY, serialize(g, Date.now())); }
setInterval(() => running && save(), 5000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); leftAt = Date.now(); sleep(); return; }
  const seconds = (Date.now() - leftAt) / 1000;
  if (leftAt && seconds > 60 && !$('dialog').open) { const gain = away(g, seconds); g.events = []; welcome(true, gain); }
  leftAt = 0;
});
addEventListener('pagehide', save);

// ---- Счётчики ----
const dots = $('wave').querySelector('.dots');
dots.append(...Array.from({ length: WAVES_PER_CHAPTER }, () => document.createElement('i')));
let slow = 0;
const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };
function hud(dt) {
  shownGold += (g.gold - shownGold) * Math.min(1, dt * 9);
  if (Math.abs(g.gold - shownGold) < 0.5) shownGold = g.gold;
  text($('gold').querySelector('b'), short(shownGold));
  $('streak').hidden = g.streak < 2;
  text($('streak').querySelector('b'), `×${g.streak}`);
  text($('streak').querySelector('span'), `+${Math.round(Math.min(power(g).streakCap, g.streak * 0.05) * 100)}%`);
  $('horn').hidden = !g.items.includes('horn');
  $('horn').querySelector('u').style.transform = `scaleY(${g.hornCd / 15})`;
  $('strike').style.setProperty('--ready', `${Math.round((1 - Math.min(1, g.hero.cd / Math.max(0.3, power(g).cooldown))) * 100)}%`);

  slow -= dt;
  if (slow > 0) return;
  slow = 0.12;
  // В бою с боссом верх экрана занят его полоской, поэтому серия опускается к герою.
  const low = g.field.some((f) => f.boss) ? scene.toPage(scene.heroX() - 40, scene.ground - 226) : null;
  Object.assign($('streak').style, low ? { left: `${Math.max(12, low.x)}px`, top: `${low.y}px` } : { left: '', top: '' });
  const at = (g.wave - 1) % WAVES_PER_CHAPTER;
  text($('wave').querySelector('span'), `${t('chapter')[chapterIndex(g.wave)]} · ${isBossWave(g.wave) ? t('boss_label') : `${t('wave')} ${g.wave}`}`);
  [...dots.children].forEach((d, i) => { d.className = i < at ? 'past' : i === at ? 'here' : ''; });
  text($('level').querySelector('b'), `${t('level')} ${g.level}`);
  $('level').querySelector('i').style.width = `${(g.xp / xpForLevel(g.level)) * 100}%`;
  panel.update(g);
  const canBuy = g.gold >= priceHero(g, 'dmg');
  panel.damageCard?.classList.toggle('nudge', canBuy && g.hero.up.dmg === 0);
  if (canBuy && g.stats.last >= 2) hint('buy');
}

// ---- Кадр ----
let before = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - before) / 1000);
  before = now;
  if (running) {
    bannerLeft -= dt;
    if (bannerLeft <= 0) $('banner').hidden = true;
    if (frozen > 0) frozen -= dt;
    else if (bannerLeft <= 0 && !lesson) {
      spare += browsing > 0 ? dt * SHOP_SPEED : dt;
      while (spare >= STEP) { tick(g, STEP); spare -= STEP; }
    }
    flush();
    browsing -= dt;
    $('stage').classList.toggle('slow', browsing > 0);
    hintLeft -= dt;
    if (hintLeft <= 0 && !lesson) $('hint').classList.remove('on');
    music(chapterIndex(g.wave), isBossWave(g.wave) && g.field.some((f) => f.boss));
  }
  scene.draw(g, running ? dt : 0);
  hud(dt);
  requestAnimationFrame(frame);
}

function place() {
  scene.resize();
  const chip = $('gold').getBoundingClientRect();
  scene.goldAt = scene.local(chip.left + 24, chip.top + chip.height / 2);
  scene.bossTop = scene.local(0, $('hud').getBoundingClientRect().bottom).y + 44;
}
new ResizeObserver(place).observe($('view'));

// ---- Старт ----
const saved = restore(localStorage.getItem(SAVE_KEY) ?? '');
let gain = null;
if (saved) { g = saved.game; shownGold = g.gold; if (Date.now() - saved.savedAt > 60000) gain = away(g, (Date.now() - saved.savedAt) / 1000); g.events = []; }
place();
welcome(Boolean(saved), gain);
if (!saved) hint('wait', { force: true });
requestAnimationFrame(frame);

// Для проверки скриптом: tools/browser.mjs играет через настоящие клики и читает состояние отсюда.
window.lastHit = { get state() { return g; }, chapters: CHAPTERS.length };
