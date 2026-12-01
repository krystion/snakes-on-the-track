import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8080/';
const OUT = process.env.OUT || 'shots';
mkdirSync(OUT, { recursive: true });

const errors = [];
const log = [];
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});

function watch(page, tag) {
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${tag}] ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`[${tag}] pageerror: ${e.message}\n${e.stack || ''}`));
  page.on('requestfailed', r => errors.push(`[${tag}] requestfailed: ${r.url()} ${r.failure() && r.failure().errorText}`));
}

const wait = ms => new Promise(r => setTimeout(r, ms));
const st = page => page.evaluate(() => window.__sott.state());

async function waitFor(page, fn, ms = 30000, what = '') {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await st(page);
    if (fn(s)) return s;
    await wait(150);
  }
  const s = await st(page);
  errors.push(`timeout waiting for ${what}: ${JSON.stringify(s).slice(0, 400)}`);
  return s;
}

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png` });
  log.push(`shot ${name}`);
}

async function typeLock(page, n = 1) {
  for (let i = 0; i < n; i++) {
    const s = await st(page);
    const e = s.entries.find(x => x.text === s.lock);
    if (!e) return;
    const ch = e.text[e.typed];
    await page.keyboard.press(ch === ' ' ? 'Space' : ch);
    await wait(120);
  }
}

async function playThrough(page, maxMs = 90000) {
  const t0 = Date.now();
  await page.evaluate(() => window.__sott.speed(3));
  let lastLog = 0;
  while (Date.now() - t0 < maxMs) {
    const s = await st(page);
    if (s.state === 'results') {
      await page.evaluate(() => window.__sott.speed(1));
      return s;
    }
    if (Date.now() - lastLog > 15000) {
      lastLog = Date.now();
      log.push(`  progress ${JSON.stringify({ phase: s.phase, gi: s.gi, groups: s.groups, s: s.s && +s.s.toFixed(1), goal: s.goal, lock: s.lock, n: s.entries.length })}`);
    }
    if (s.lock) await typeLock(page, 1);
    else await wait(100);
  }
  await page.evaluate(() => window.__sott.speed(1));
  errors.push('playThrough timeout');
  return st(page);
}

async function advanceUntil(page, pred, maxMs = 90000, what = '') {
  const t0 = Date.now();
  await page.evaluate(() => window.__sott.speed(2));
  while (Date.now() - t0 < maxMs) {
    const s = await st(page);
    if (pred(s)) {
      await page.evaluate(() => window.__sott.speed(1));
      return s;
    }
    const le = s.lock && s.entries.find(e => e.text === s.lock && e.state !== 'die' && e.state !== 'gone');
    if (le && (le.p >= 0.3 || le.typed > 0 || le.state === 'boss')) await typeLock(page, 1);
    else await wait(100);
  }
  await page.evaluate(() => window.__sott.speed(1));
  log.push(`note: "${what}" did not line up for the screenshot, took it anyway`);
  return st(page);
}

{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  watch(page, 'desktop');
  const t0 = Date.now();
  await page.goto(BASE + '?test=1', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sott, null, { timeout: 30000 });
  await wait(2500);
  log.push(`boot ${Date.now() - t0}ms`);
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
  log.push(`fps title ${fps}`);
  await shot(page, '01-title');

  await page.evaluate(() => { window.__sott.seedPlayer(); window.__sott.toMap(); });
  await wait(1200);
  await shot(page, '02-map');

  await page.evaluate(() => window.__sott.startStop(0));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro');
  await wait(1200);
  await shot(page, '03-intro-fj');
  await page.keyboard.press('f');
  await waitFor(page, s => s.lock, 30000, 'first lock');
  await wait(600);
  await shot(page, '04-play-fj');
  const r1 = await playThrough(page, 120000);
  await wait(1500);
  log.push(`stop1 result ${JSON.stringify(r1.stats)}`);
  await shot(page, '05-results');

  await page.evaluate(() => window.__sott.startStop(6));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro 7');
  await page.keyboard.press('e');
  await advanceUntil(page, s => s.lock && s.lock.length >= 3 && s.entries.filter(e => e.state === 'go').length >= 2, 90000, 'two word snakes');
  await wait(1600);
  await page.evaluate(() => window.__sott.freeze(true));
  await typeLock(page, 1);
  await wait(400);
  await shot(page, '06-play-ei');
  await page.evaluate(() => window.__sott.freeze(false));

  await page.evaluate(() => window.__sott.launch({ kind: 'stop', index: 13 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro 14');
  await page.keyboard.press('c');
  await advanceUntil(page, s => s.lock && s.lock.length >= 4, 90000, 'word snake');
  await wait(1500);
  await page.evaluate(() => window.__sott.freeze(true));
  await typeLock(page, 2);
  await wait(400);
  await shot(page, '07-play-snow');
  await page.evaluate(() => window.__sott.freeze(false));

  await page.evaluate(() => window.__sott.launch({ kind: 'stop', index: 5 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro boss');
  await page.keyboard.press('Space');
  await advanceUntil(page, x => x.phase === 'boss' && x.entries.some(e => e.text && e.text.length > 1 && e.state === 'boss'), 90000, 'boss word');
  await wait(2500);
  await page.evaluate(() => window.__sott.freeze(true));
  await typeLock(page, 1);
  await wait(50);
  await shot(page, '08-boss');
  await wait(400);
  await shot(page, '08-boss-b');
  await page.evaluate(() => window.__sott.freeze(false));
  const r2 = await playThrough(page, 120000);
  await wait(1500);
  log.push(`boss result ${JSON.stringify(r2.stats)}`);
  await shot(page, '09-boss-results');

  await page.evaluate(() => window.__sott.launch({ kind: 'stop', index: 18 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro lava');
  await page.keyboard.press('Space');
  await advanceUntil(page, s => s.lock && s.lock.includes(' ') && s.entries.some(e => e.text === s.lock && e.state === 'go' && e.typed === 0), 60000, 'phrase');
  await wait(1500);
  await page.evaluate(() => window.__sott.freeze(true));
  await typeLock(page, 3);
  await wait(400);
  await shot(page, '10-play-lava');
  await page.evaluate(() => window.__sott.freeze(false));

  await page.evaluate(() => window.__sott.launch({ kind: 'stop', index: 9 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro canyon');
  await page.keyboard.press('o');
  await waitFor(page, s => s.lock, 60000, 'canyon lock');
  await wait(2200);
  await page.evaluate(() => window.__sott.freeze(true));
  await page.keyboard.press('x');
  await wait(150);
  await shot(page, '11-play-canyon-miss');
  await page.evaluate(() => window.__sott.freeze(false));

  await page.evaluate(() => window.__sott.launch({ kind: 'stop', index: 15 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro every letter');
  await page.keyboard.press('Space');
  await advanceUntil(page, s => s.entries.filter(e => e.state === 'go').length >= 2 && s.lock && s.lock.length >= 3 && s.entries.some(e => e.text === s.lock && e.typed === 0 && e.state === 'go' && e.p >= 0.2), 120000, 'two snakes');
  await wait(1200);
  await page.evaluate(() => window.__sott.freeze(true));
  await typeLock(page, 2);
  await wait(60);
  await shot(page, '14-claim');
  await wait(500);
  await shot(page, '15-claim-b');
  await page.evaluate(() => window.__sott.freeze(false));

  await page.evaluate(() => window.__sott.launch({ kind: 'stop', index: 13 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro power');
  await page.keyboard.press('c');
  const pw = await advanceUntil(page, s => s.entries.some(e => e.power && e.state === 'go'), 120000, 'power snake');
  await wait(1200);
  await shot(page, '16-power');

  await page.evaluate(() => window.__sott.launch({ kind: 'free', w: 0 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro free');
  await shot(page, '17-free-intro');
  await page.keyboard.press('Space');
  const fr = await advanceUntil(page, s => s.stats && s.stats.zapped >= 5 && s.lock, 120000, 'free ride 5');
  log.push(`free ride ${JSON.stringify(fr.stats)}`);
  await wait(800);
  await shot(page, '18-free');
  await page.evaluate(() => window.__sott.pause());
  await wait(400);
  await shot(page, '19-pause');

  const words = await page.evaluate(() => window.__sott.setWords(['Mia', 'mom', 'dad', 'rocket', 'purple', 'happy birthday']));
  log.push(`my words ${JSON.stringify(words)}`);
  await page.evaluate(() => window.__sott.launch({ kind: 'custom', w: 0 }));
  await waitFor(page, s => s.state === 'intro', 20000, 'intro custom');
  await shot(page, '22-mywords-intro');
  await page.keyboard.press('Space');
  const cw = await playThrough(page, 120000);
  log.push(`my words result ${JSON.stringify(cw.stats)}`);
  await wait(1200);
  await shot(page, '23-mywords-results');

  await page.evaluate(() => window.__sott.grown('progress'));
  await wait(600);
  await shot(page, '12-grown-progress');
  await page.evaluate(() => window.__sott.grown('settings'));
  await wait(300);
  await shot(page, '13-grown-settings');
  await ctx.close();
}

{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  watch(page, 'mobile');
  await page.goto(BASE + '?test=1', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sott, null, { timeout: 30000 });
  await wait(2000);
  await shot(page, '20-mobile-title');
  await page.evaluate(() => window.__sott.startStop(1));
  await waitFor(page, s => s.state === 'intro', 20000, 'm intro');
  await page.evaluate(() => window.__sott.begin());
  await waitFor(page, s => s.lock, 30000, 'm lock');
  await wait(1500);
  await shot(page, '21-mobile-play');
  await ctx.close();
}

{
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  const page = await ctx.newPage();
  watch(page, 'og');
  await page.goto(BASE + '?test=1&og=1', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sott, null, { timeout: 30000 });
  await wait(1500);
  await page.evaluate(() => window.__sott.og());
  await wait(1500);
  await shot(page, 'og');
  await ctx.close();
}

await browser.close();
writeFileSync(`${OUT}/log.txt`, log.join('\n') + `\n\nConsole errors, page errors, failed requests and timeouts: ${errors.length}\n` + errors.join('\n') + '\n');
console.log(log.join('\n'));
console.log('errors:', errors.length);
for (const e of errors) console.log(e);
