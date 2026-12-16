// End-to-end smoke test + screenshot tour. Uses the system Chrome via playwright-core.
// Usage: npm run build && node scripts/e2e.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 4173;
const BASE = `http://localhost:${PORT}`;
const shots = 'shots';
fs.mkdirSync(shots, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
});
await wait(1800);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

let step = '';
const shot = async (name) => {
  await page.screenshot({ path: `${shots}/${name}.png` });
  console.log('shot', name);
};
const dock = (label) => page.locator('.dock-item').filter({ hasText: label }).first().click();
const log = (k, v) => console.log('   ', k + ':', v);
const assert = (cond, msg) => {
  if (!cond) throw new Error('ASSERT: ' + msg);
};

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.title-logo');
  await wait(600);
  await shot('01-title');

  step = 'begin';
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForSelector('.intro-screen');
  await wait(250);
  await page.locator('.intro-screen').click();
  await page.locator('.intro-screen').click();
  await shot('02-intro');
  await page.locator('.intro-screen').click();
  await page.locator('.intro-screen').click();
  await wait(250);
  await page.getByRole('button', { name: 'Open your eyes' }).click();

  step = 'creation';
  await page.waitForSelector('.creation-screen');
  await wait(250);
  await shot('03-creation');
  const plus = page.locator('.stat-row').nth(0).locator('.step-btn').nth(1);
  for (let i = 0; i < 6; i++) await plus.click();
  await shot('04-creation-allocated');
  assert(await page.locator('.points-left.done').count(), 'points should be spent');
  await page.locator('.creation-foot .btn.primary').click();

  step = 'base-start + canvas taps';
  await page.waitForSelector('.base-canvas-host canvas');
  await wait(1300);
  await shot('05-base-start');
  log('tutorial', await page.locator('.tutorial-title').innerText());
  // tap the tent on the Pixi canvas (coords derived from the portrait layout math)
  await page.mouse.click(195, 385);
  await wait(400);
  const tentTitle = await page.locator('.bp-title').innerText().catch(() => 'MISSING');
  log('canvas tap tent →', tentTitle);
  assert(tentTitle === 'Tent', 'tapping the tent should open the tent panel');
  await shot('06-tent-tap');
  await page.locator('.building-panel .icon-btn').click();
  await wait(300);
  // tap the campfire
  await page.mouse.click(225, 425);
  await wait(400);
  const fireTitle = await page.locator('.bp-title').innerText().catch(() => 'MISSING');
  log('canvas tap campfire →', fireTitle);
  assert(fireTitle === 'Cold Campfire', 'tapping the campfire should open the campfire panel');
  await page.locator('.building-panel .icon-btn').click();
  await wait(300);

  step = 'tasks';
  await dock('Tasks');
  await wait(400);
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-chip').first().click();
  await page.locator('.view-overlay').evaluate((el) => el.scrollTo(0, 0));
  await wait(250);
  await shot('07-tasks-ready');
  await page.locator('.send-btn').click();
  await wait(400);
  await shot('08-tasks-sent');

  step = 'speed & wait quest 1';
  await page.locator('.tb-speed').click();
  await page.locator('.tb-speed').click();
  await page.waitForFunction(() => !document.querySelector('.quest-card'), null, { timeout: 25000 });
  await wait(400);
  await page.locator('.view-overlay').evaluate((el) => el.scrollTo(0, 220));
  await shot('09-tasks-returned');

  step = 'fire & cook';
  await dock('Base');
  await wait(500);
  await shot('10-base-returned');
  await page.locator('.tutorial-actions .btn.primary').click(); // Show me the fire
  await page.waitForSelector('.building-panel');
  await wait(350);
  await shot('11-campfire-panel');
  await page.locator('.building-panel .btn.primary').click(); // light fire
  await wait(500);
  await page.locator('.building-panel .btn.primary').click(); // cook squirrel
  await wait(500);
  await shot('12-campfire-cooked');
  await page.locator('.building-panel .icon-btn').click();
  await wait(400);
  await shot('13-base-fire-lit');
  log('tutorial after cook', await page.locator('.tutorial-title').innerText());

  step = 'second quest';
  await page.locator('.tutorial-actions .btn.primary').click(); // Open Tasks
  await wait(400);
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-chip').first().click();
  await page.locator('.send-btn').click();
  await wait(300);
  await page.waitForFunction(() => !document.querySelector('.quest-card'), null, { timeout: 25000 });

  step = 'upgrade cabin';
  await dock('Base');
  await wait(500);
  await page.locator('.tutorial-actions .btn.primary').click(); // Show me the tent
  await page.waitForSelector('.building-panel');
  await wait(350);
  await shot('14-tent-panel');
  await page.locator('.building-panel .btn.primary').click(); // raise cabin
  await wait(700);
  assert((await page.locator('.bp-title').innerText()) === 'One-Room Cabin', 'panel should flip to cabin');
  await shot('15-base-cabin');
  await page.locator('.building-panel .icon-btn').click();
  await wait(2600); // 60 game-seconds at ×60
  log('tutorial after cabin', await page.locator('.tutorial-title').innerText());
  assert(
    (await page.locator('.tutorial-title').innerText()) === 'Someone at the treeline',
    'arrival tutorial step expected',
  );

  step = 'arrival';
  await page.locator('.tutorial-actions .btn.primary').click(); // Open Characters
  await page.waitForSelector('.arrival-card');
  await wait(400);
  await shot('16-characters-arrival');
  await page.locator('.arrival-card .btn.primary').click();
  await wait(600);
  await shot('17-characters-roster');
  assert((await page.locator('.tutorial-card').count()) === 0, 'tutorial should be finished');
  log('roster names', JSON.stringify(await page.locator('.rr-name').allInnerTexts()));
  const truncated = await page
    .locator('.rr-name')
    .evaluateAll((els) => els.some((el) => el.scrollWidth > el.clientWidth + 1));
  log('roster name truncated?', truncated);

  step = 'character modal';
  await page.locator('.roster-row').first().click();
  await page.waitForSelector('.character-modal');
  await wait(400);
  await shot('18-character-modal');
  await page.locator('.modal-body').evaluate((el) => el.scrollTo(0, 430));
  await wait(250);
  const equipBefore = await page.locator('.equip-name').allInnerTexts();
  const swapBtn = page.locator('.equip-opt').first();
  if (await swapBtn.count()) {
    await swapBtn.click();
    await wait(250);
  }
  const equipAfter = await page.locator('.equip-name').allInnerTexts();
  log('equip swap', JSON.stringify(equipBefore), '→', JSON.stringify(equipAfter));
  await shot('19-character-modal-skills');
  await page.locator('.modal-body').evaluate((el) => el.scrollTo(0, 99999));
  await wait(250);
  await shot('20-character-modal-history');
  // assign Guard duty
  await page.locator('.modal-body').evaluate((el) => el.scrollTo(0, 760));
  await page.locator('.task-btn').filter({ hasText: 'Guard' }).click();
  await wait(300);
  assert(
    (await page.locator('.task-btn.active').innerText()).includes('Guard'),
    'Guard task should be active',
  );
  await page.locator('.modal-x').click();
  await wait(300);
  await dock('Tasks');
  await wait(300);
  const banner = await page.locator('.guard-banner').innerText();
  log('guard banner', banner.replace(/\s+/g, ' '));
  assert(banner.includes('Guarded'), 'guard banner should report guarded');
  await page.locator('.view-overlay').evaluate((el) => el.scrollTo(0, 99999));
  await wait(300);
  await shot('21-tasks-camp');

  step = 'map scout';
  await dock('Map');
  await wait(400);
  await shot('22-map');
  await page.locator('.map-node.unknown').first().click();
  await wait(300);
  await page.locator('.scout-form .btn.primary').click();
  await page.waitForFunction(
    () => document.querySelectorAll('.map-node.known').length >= 2,
    null,
    { timeout: 30000 },
  );
  await page.locator('.map-node.known').first().click();
  await wait(300);
  await shot('23-map-scouted');

  step = 'resources & news';
  await dock('Resources');
  await wait(400);
  await shot('24-resources');
  await dock('News');
  await wait(400);
  await shot('25-news');

  step = 'profile & prefs';
  await page.locator('.tb-btn[aria-label="Profile"]').click();
  await wait(300);
  await shot('26-profile');
  await page.locator('.modal-x').click();
  await page.locator('.tb-btn[aria-label="Preferences"]').click();
  await wait(300);
  await shot('27-prefs');
  await page.locator('.modal-x').click();

  step = 'landscape';
  await page.locator('.tb-speed').click(); // back to ×1
  await dock('Base');
  await page.setViewportSize({ width: 844, height: 390 });
  await wait(1000);
  await shot('28-base-landscape');
  await dock('Characters');
  await wait(500);
  await shot('29-characters-landscape');
  await dock('Tasks');
  await wait(500);
  await shot('30-tasks-landscape');
  await dock('Base');
  await wait(600);
  await shot('31-base-landscape-settled');

  step = 'persistence reload';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.title-logo');
  await wait(500);
  assert((await page.getByRole('button', { name: 'Continue' }).count()) === 1, 'Continue should exist');
  await shot('32-title-continue');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForSelector('.base-canvas-host canvas');
  await wait(1200);
  await shot('33-base-reloaded');
  await dock('Characters');
  await wait(400);
  assert((await page.locator('.roster-row').count()) === 2, 'roster should persist across reload');
  log('persisted roster size', await page.locator('.roster-row').count());
  console.log('\nE2E PASSED');
} catch (e) {
  console.error('E2E FAILED at step:', step, '\n', e);
  try {
    await shot('99-failure');
  } catch {}
  process.exitCode = 1;
}

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
server.kill('SIGTERM');
process.exit(process.exitCode ?? 0);
