// End-to-end smoke test + screenshot tour for the clean-UI pass.
// Uses system Chrome via playwright-core. Run: npm run build && node scripts/e2e.mjs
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
const subTab = (label) => page.locator('.subnav-tab').filter({ hasText: label }).first().click();
const log = (k, v) => console.log('   ', k + ':', v);
const assert = (cond, msg) => {
  if (!cond) throw new Error('ASSERT: ' + msg);
};
const tutorialTitle = () => page.locator('.tutorial-title').first().innerText().catch(() => 'none');
const scrollSheet = (y = 0) =>
  page.locator('.sheet-body').evaluate((el, yy) => el.scrollTo(0, yy), y);

try {
  /* ---------------- first-run: clean title → intro → creation ---------------- */
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.title-logo');
  await wait(500);
  assert((await page.getByRole('button', { name: 'Continue' }).count()) === 0, 'no Continue on title');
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
  await page.locator('.creation-foot .btn.primary').click();

  /* ---------------- base: lone tent in dark fog ---------------- */
  step = 'base-start';
  await page.waitForSelector('.base-canvas-host canvas');
  await wait(1400);
  await shot('05-base-start');
  log('tutorial', await tutorialTitle());
  assert((await tutorialTitle()) === 'You wake.', 'first tutorial step');

  // tap the tent on the canvas
  await page.mouse.click(195, 385);
  await wait(400);
  const tentTitle = await page.locator('.bp-title').innerText().catch(() => 'MISSING');
  log('canvas tap tent →', tentTitle);
  assert(tentTitle === 'Tent', 'tapping the tent opens the tent panel');
  assert((await page.locator('.bp-fire').count()) === 1, 'tent panel has the fire section');
  await shot('06-tent-panel');
  await page.locator('.bp-close').click();
  await wait(300);

  /* ---------------- tasks sheet → quest tab → map picker ---------------- */
  step = 'quest + map picker';
  await dock('Tasks');
  await page.waitForSelector('.sheet');
  await wait(450);
  await shot('07-tasks-quest');
  await page.locator('.loc-field').click();
  await page.waitForSelector('.map-picker-modal');
  await wait(350);
  await shot('08-map-picker');
  await page.locator('.map-node.known').first().click();
  await wait(200);
  await page.locator('.picker-actions .btn.primary').click(); // Quest here
  await wait(400);
  assert((await page.locator('.loc-field .loc-text b').innerText()) === 'Surrounding Woods', 'area chosen');
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-picker .party-chip').first().click();
  await scrollSheet(0);
  await wait(200);
  await shot('09-tasks-ready');
  await page.locator('.send-btn').click();
  await wait(350);
  await scrollSheet(99999);
  await wait(300);
  await shot('10-quest-active');
  assert((await page.locator('.quest-card').count()) === 1, 'active quest card appears');

  /* ---------------- finish now ---------------- */
  step = 'finish now';
  await page.locator('.rush-btn').click();
  await page.waitForFunction(() => !document.querySelector('.quest-card'), null, { timeout: 5000 });
  await wait(300);
  log('tutorial after rush', await tutorialTitle());
  assert((await tutorialTitle()) === 'Light the fire', 'tutorial advances after rush');
  await scrollSheet(0);
  await wait(250);
  await shot('11-tasks-after-rush');

  /* ---------------- news article with full haul ---------------- */
  step = 'news article';
  await dock('News');
  await wait(500);
  await shot('12-news');
  await page.locator('.news-item').first().click();
  await page.waitForSelector('.article-modal');
  await wait(350);
  const haulCount = await page.locator('.article-modal .haul-item').count();
  log('haul items in article', haulCount);
  assert(haulCount >= 4, 'quest article lists every resource gained');
  await shot('13-article-haul');
  await page.locator('.article-modal .modal-x').click();
  await wait(250);

  /* ---------------- tent: light fire → cook ---------------- */
  step = 'fire + cook via tent';
  await dock('Base');
  await wait(500);
  await shot('14-base-tutorial');
  await page.locator('.tutorial-actions .btn.primary').click(); // Show me the tent
  await page.waitForSelector('.building-panel');
  await wait(300);
  await page.locator('.building-panel .bp-fire .btn.primary').click(); // light fire
  await wait(500);
  await page.locator('.building-panel .bp-fire .btn.primary').click(); // cook squirrel
  await wait(500);
  await shot('15-tent-fire-lit');
  await page.locator('.bp-close').click();
  await wait(500);
  await shot('16-base-fire-glow');
  log('tutorial after cook', await tutorialTitle());

  /* ---------------- second quest → cabin ---------------- */
  step = 'cabin upgrade';
  await page.locator('.tutorial-actions .btn.primary').click(); // Open Tasks
  await wait(400);
  await subTab('Quest');
  await wait(250);
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-picker .party-chip').first().click();
  await page.locator('.send-btn').click();
  await wait(300);
  await page.locator('.rush-btn').click();
  await page.waitForFunction(() => !document.querySelector('.quest-card'), null, { timeout: 5000 });
  await wait(300);
  await dock('Base');
  await wait(500);
  assert((await tutorialTitle()) === 'Raise a cabin', 'tutorial asks for the cabin');
  await page.locator('.tutorial-actions .btn.primary').click(); // Show me the tent
  await page.waitForSelector('.building-panel');
  await wait(300);
  await page.locator('.bp-upgrade .btn.primary').click(); // raise cabin
  await wait(600);
  assert((await page.locator('.bp-title').innerText()) === 'One-Room Cabin', 'panel flips to cabin');
  await shot('17-cabin-panel');
  await page.locator('.bp-close').click();
  await wait(300);
  log('tutorial after cabin', await tutorialTitle());
  assert((await tutorialTitle()) === 'Someone at the treeline', 'arrival tutorial step');

  /* ---------------- while waiting for the real-time arrival (60 s) ---------------- */
  step = 'zoom';
  await page.locator('.zoom-btn[aria-label="Zoom in"]').click();
  await page.locator('.zoom-btn[aria-label="Zoom in"]').click();
  await wait(500);
  await shot('18-zoom-in');
  await page.locator('.zoom-btn[aria-label="Zoom out"]').click();
  await page.locator('.zoom-btn[aria-label="Zoom out"]').click();
  await wait(300);

  step = 'base tasks + hurry';
  await dock('Tasks');
  await wait(450);
  await subTab('Base');
  await wait(350);
  await shot('19-tasks-base');
  await page.locator('.camp-task-row select').first().selectOption('farm');
  await wait(400);
  const berriesBefore = await page.evaluate(async () => {
    // read via Resources view later; here just count hurry clicks
    return true;
  });
  void berriesBefore;
  await page.locator('.hurry-btn').first().click();
  await page.locator('.hurry-btn').first().click();
  await wait(350);
  await dock('Resources');
  await wait(500);
  const berries = await page
    .locator('.res-card')
    .filter({ hasText: 'Berries' })
    .locator('.res-count')
    .innerText();
  log('berries after 2 farm hurries', berries);
  assert(Number(berries) >= 2, 'Hurry grants a farm batch instantly');
  await shot('20-resources');

  step = 'explore';
  await dock('Tasks');
  await wait(450);
  await subTab('Explore');
  await wait(350);
  await shot('21-tasks-explore');
  await page.locator('.explore-card .explore-form .btn.primary').first().click(); // send scout
  await wait(400);
  await page.locator('.explore-card .explore-form .btn.primary').first().click(); // finish now
  await wait(500);
  await shot('22-explore-after-scout');

  step = 'map view';
  await dock('Map');
  await wait(500);
  await shot('23-map');
  await page.locator('.map-node.unknown').first().click();
  await wait(300);
  await shot('24-map-unknown');

  /* ---------------- wait for the arrival (wall clock!) ---------------- */
  step = 'arrival (real time wait)';
  await dock('Characters');
  await page.waitForSelector('.arrival-card', { timeout: 90000 });
  await wait(450);
  assert((await page.locator('.arrival-card .stat-lock').count()) === 1, 'arrival stats are locked');
  assert((await page.locator('.arrival-stats').count()) === 0, 'no stat grid on arrival card');
  await shot('25-characters-arrival');

  step = 'stranger news → locked sheet → welcome';
  await dock('News');
  await wait(500);
  await page.locator('.news-item.kind-arrival').first().click();
  await page.waitForSelector('.character-modal');
  await wait(350);
  assert((await page.locator('.stat-lock-box').count()) === 1, 'stranger sheet hides stats');
  await shot('26-stranger-sheet');
  await page.locator('.modal-arrival-actions .btn.primary').click();
  await wait(500);
  await dock('Base');
  await wait(450);
  assert((await page.locator('.tutorial-card').count()) === 0, 'tutorial finished');
  await dock('Characters');
  await wait(500);
  assert((await page.locator('.roster-row').count()) === 2, 'roster has two hands');
  await shot('27-characters-roster');

  step = 'character sheet';
  await page.locator('.roster-row').first().click();
  await page.waitForSelector('.character-modal');
  await wait(400);
  await shot('28-character-sheet');
  await page.locator('.modal-body').evaluate((el) => el.scrollTo(0, 430));
  await wait(250);
  await shot('29-character-skills');
  await page.locator('.modal-x').click();

  /* ---------------- profile + prefs ---------------- */
  step = 'profile & prefs';
  await dock('Base');
  await wait(300);
  await page.locator('.tb-btn[aria-label="Profile"]').click();
  await wait(300);
  await shot('30-profile');
  await page.locator('.modal-x').click();
  await page.locator('.tb-btn[aria-label="Preferences"]').click();
  await wait(300);
  assert((await page.locator('.seg-row').count()) === 0, 'no time-skip control remains');
  await shot('31-prefs');
  await page.locator('.modal-x').click();

  /* ---------------- landscape ---------------- */
  step = 'landscape';
  await page.setViewportSize({ width: 844, height: 390 });
  await wait(900);
  await shot('32-base-landscape');
  await dock('Tasks');
  await wait(550);
  await shot('33-tasks-landscape');
  await dock('Characters');
  await wait(500);
  await shot('34-characters-landscape');
  await dock('Base');
  await wait(400);

  /* ---------------- persistence reload → splash → straight to base ---------------- */
  step = 'persistence reload';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.splash-screen', { timeout: 5000 });
  await shot('35-splash');
  assert((await page.locator('.title-screen').count()) === 0, 'returning player skips title');
  await page.waitForSelector('.base-canvas-host canvas', { timeout: 8000 });
  await wait(1200);
  await shot('36-base-reloaded');
  await dock('Characters');
  await wait(500);
  assert((await page.locator('.roster-row').count()) === 2, 'roster persisted');
  log('persisted roster', await page.locator('.roster-row').count());

  /* ---------------- offline time passes while closed ---------------- */
  step = 'offline catch-up';
  await dock('Tasks');
  await wait(450);
  await subTab('Quest');
  await wait(250);
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-picker .party-chip').first().click();
  await page.locator('.send-btn').click();
  await wait(350);
  assert((await page.locator('.quest-card').count()) === 1, 'quest active before closing');
  await page.evaluate(() => {
    const raw = localStorage.getItem('gather-save-v1');
    const save = JSON.parse(raw);
    save.state.wallTime = Date.now() - 10 * 60 * 1000; // pretend the app was closed for 10 minutes
    localStorage.setItem('gather-save-v1', JSON.stringify(save));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.splash-screen', { timeout: 5000 });
  await page.waitForSelector('.base-canvas-host canvas', { timeout: 8000 });
  await wait(1000);
  await dock('News');
  await wait(500);
  const newsTexts = await page.locator('.news-text').allInnerTexts();
  log('top news after offline', JSON.stringify(newsTexts.slice(0, 2).map((t) => t.slice(0, 48))));
  assert(newsTexts.some((t) => t.includes('while you were away')), 'offline note in news');
  assert(newsTexts.some((t) => t.includes('Quest returned')), 'quest completed while closed');
  await shot('37-offline-catchup');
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
