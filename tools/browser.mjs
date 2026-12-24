// Проходит игру как пользователь: настоящие клики, покупки, перезагрузка, телефон, босс, новая партия.
// Запуск: python3 -m http.server 8642 и node tools/browser.mjs [адрес]. Playwright ставится отдельно или берётся из PLAYWRIGHT.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(process.env.PLAYWRIGHT ?? import.meta.url);
const { chromium, webkit } = require('playwright');
const url = process.argv[2] ?? 'http://127.0.0.1:8642/';

const state = (page) => page.evaluate(() => { const g = window.lastHit.state; return JSON.parse(JSON.stringify(g)); });
const until = (page, code, timeout = 20000) => page.waitForFunction(code, null, { timeout, polling: 30 });

async function open(browser, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  return { page, errors, context };
}

async function desktop(browser) {
  const { page, errors, context } = await open(browser, { viewport: { width: 1280, height: 760 }, locale: 'ru-RU' });
  assert.equal(await page.title(), 'Последний удар');
  await page.click('[data-close]');
  const started = Date.now();

  // Первый враг: ждём большую подсказку и бьём мышью по нему самому.
  await until(page, () => document.querySelector('#hint.loud.on'));
  const box = await page.locator('#view').boundingBox();
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.65);
  await until(page, () => window.lastHit.state.stats.last === 1);
  const seconds = (Date.now() - started) / 1000;
  assert.ok(seconds < 20, `первое добивание за ${seconds.toFixed(1)} с`);
  assert.ok((await state(page)).gold > 2);

  // Играем пробелом, пока не хватит на улучшение, и покупаем его кликом.
  await playUntil(page, () => window.lastHit.state.gold >= 8);
  const rich = await state(page);
  await page.click('#cards .card:first-child');
  const bought = await state(page);
  assert.equal(bought.hero.up.dmg, 1);
  assert.ok(bought.gold < rich.gold);

  // Закрыли и открыли: прогресс на месте.
  await page.reload();
  const back = await state(page);
  assert.equal(back.hero.up.dmg, 1);
  assert.ok(Math.abs(back.gold - (await state(page)).gold) < 1 && back.stats.last >= bought.stats.last);
  await page.click('[data-close]');

  // Язык переключается на ходу, карточки остаются рабочими.
  await page.click('#menu');
  await page.click('dialog [data-lang]');
  assert.equal(await page.textContent('#tabs button:first-child'), 'Hero');
  await page.click('dialog [data-lang]');
  await page.click('[data-close]');

  // В магазине время замедляется, на сцене идёт как обычно.
  await page.mouse.move(1100, 400);
  await until(page, () => document.querySelector('#stage.slow'));
  await page.mouse.move(300, 300);
  await until(page, () => !document.querySelector('#stage.slow'));

  // Предметы: покупаем две перчатки, собираем, разбираем.
  await page.evaluate(() => { Object.assign(window.lastHit.state, { gold: 1e6, bestWave: 5 }); });
  await page.click('#tabs button:nth-child(3)');
  await page.click('.part:nth-child(2)');
  await page.click('.part:nth-child(2)');
  await page.locator('#cards .card').nth(2).click();
  assert.deepEqual((await state(page)).items, ['mastery']);
  await page.click('.slot:not(.empty)');
  assert.equal((await state(page)).parts.glove, 2);

  // Босс: удар в поднятый щит не проходит.
  await page.mouse.move(300, 300);
  await page.evaluate(() => import(document.baseURI.replace(/[^/]*$/, '') + 'src/core/game.js').then((m) => m.startWave(window.lastHit.state, 10)));
  await until(page, () => window.lastHit.state.field[0]?.shield === true && document.querySelector('#banner').hidden);
  const hp = await page.evaluate(() => { const g = window.lastHit.state; g.hero.cd = 0; const before = g.field[0].hp; document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); return g.field[0].hp - before; });
  assert.equal(hp, 0);

  // Новая партия через вкладку.
  await page.evaluate(() => { window.lastHit.state.bestWave = 25; });
  await page.click('#tabs button:nth-child(4)');
  await page.click('.big.can');
  await page.click('[data-yes]');
  const fresh = await state(page);
  assert.equal(fresh.party, 2);
  assert.ok(fresh.cups >= 4 && fresh.wave === 1);
  assert.deepEqual(errors, []);
  await context.close();
  return seconds;
}

/** Бьём пробелом, когда здоровье в зоне. */
async function playUntil(page, done) {
  await page.evaluate(() => {
    window.robot = setInterval(() => {
      const g = window.lastHit.state;
      const foe = g.field[0];
      if (foe && g.hero.cd <= 0 && foe.hp <= 6 + 1.2 * g.hero.up.dmg) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    }, 40);
  });
  await until(page, done, 60000);
  await page.evaluate(() => clearInterval(window.robot));
}

/** Все волны подряд, по секунде с небольшим на каждую: ищем ошибки на экране, а не в правилах. */
async function allWaves(browser) {
  const { page, errors, context } = await open(browser, { viewport: { width: 1100, height: 700 }, locale: 'ru-RU' });
  await page.click('[data-close]');
  const seen = await page.evaluate(async () => {
    const core = await import(document.baseURI.replace(/[^/]*$/, '') + 'src/core/game.js');
    const g = window.lastHit.state;
    const kinds = new Set();
    Object.assign(g, { items: ['chain', 'eye', 'horn', 'piggy'], bestWave: 41 });
    g.stats.last = 50;
    for (const id of Object.keys(g.squad)) g.squad[id].level = 12;
    for (let wave = 1; wave <= 41; wave += 1) {
      g.hero.up.dmg = Math.round(wave * 1.4);
      core.startWave(g, wave);
      for (let i = 0; i < 24; i += 1) {
        await new Promise((done) => setTimeout(done, 50));
        for (const foe of g.field) kinds.add(foe.kind);
        g.hero.cd = 0;
        document.dispatchEvent(new KeyboardEvent('keydown', { code: i % 9 === 8 ? 'KeyH' : i % 5 === 4 ? 'Digit2' : 'Space' }));
      }
    }
    return [...kinds].sort();
  });
  assert.deepEqual(seen, ['bomb', 'ghost', 'goblin', 'healer', 'knight', 'lord', 'shieldbearer', 'slime', 'slimelet', 'thief', 'trickster', 'troll', 'wolf']);
  assert.deepEqual(errors, []);
  await context.close();
}

async function phone(browser) {
  const { page, errors, context } = await open(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'en-US' });
  assert.equal(await page.title(), 'Last Hit');
  await page.tap('[data-close]');
  await until(page, () => document.querySelector('#hint.loud.on'));
  await page.tap('#strike');
  await until(page, () => window.lastHit.state.stats.last === 1);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(wide <= 390, `страница шире экрана: ${wide}`);
  assert.deepEqual(errors, []);
  await context.close();
}

for (const [name, engine] of [['Chromium', chromium], ['WebKit', webkit]]) {
  const browser = await engine.launch();
  const seconds = await desktop(browser);
  await phone(browser);
  await allWaves(browser);
  await browser.close();
  console.log(`${name}: всё прошло, первое добивание за ${seconds.toFixed(1)} с`);
}
