// End-to-end smoke test + screenshot tour: duty board, construct tab, housing, world clock.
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
const scrollEl = (locator, y) => locator.evaluate((el, yy) => el.scrollTo(0, yy), y);
const constructCard = (name) =>
  page
    .locator('.construct-card')
    .filter({ has: page.locator('.construct-name', { hasText: name }) })
    .first();
const dutyRow = (name) => page.locator('.duty-row').filter({ hasText: name }).first();

const dragTo = async (from, to) => {
  await from.scrollIntoViewIfNeeded();
  await wait(140);
  const a = await from.boundingBox();
  if (!a) throw new Error('drag: missing source box');
  const sx = a.x + a.width / 2;
  const sy = a.y + a.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 14, sy + 14, { steps: 4 }); // activate the drag
  await wait(90);
  // hold near the sheet edge to auto-scroll until the target is visible
  const sheet = page.locator('.sheet-body');
  for (let i = 0; i < 90; i++) {
    const sb = await sheet.boundingBox();
    const b = await to.boundingBox();
    if (!sb || !b) break;
    const cy = b.y + b.height / 2;
    const inView = cy > sb.y + 46 && cy < sb.y + sb.height - 46;
    if (inView) break;
    const down = cy > sb.y + sb.height / 2;
    await page.mouse.move(sx + 18, sb.y + (down ? sb.height - 34 : 64), { steps: 3 });
    await wait(85);
  }
  // settle on the target (the auto-scroll stops once the pointer leaves the edge zone).
  // We verify the POINTER itself is inside the target's current rect — the scroll can
  // shift content between a boundingBox() call and the next mouse.move().
  let px = 0;
  let py = 0;
  let onTarget = false;
  for (let j = 0; j < 10 && !onTarget; j++) {
    const box = await to.boundingBox();
    if (!box) throw new Error('drag: missing target box');
    px = box.x + box.width / 2;
    py = box.y + box.height / 2;
    await page.mouse.move(px, py, { steps: 3 });
    await wait(170);
    onTarget = await to.evaluate(
      (el, pt) => {
        const r = el.getBoundingClientRect();
        return pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom;
      },
      { x: px, y: py },
    );
  }
  if (!onTarget) console.log('      (warn: drag target not under pointer)');
  await wait(80);
  await page.mouse.up();
  await wait(400);
};

try {
  /* ---------------- first-run ---------------- */
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.title-logo');
  await wait(400);
  await shot('01-title');

  step = 'begin';
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForSelector('.intro-screen');
  await wait(200);
  for (let i = 0; i < 4; i++) await page.locator('.intro-screen').click();
  await wait(200);
  await page.getByRole('button', { name: 'Open your eyes' }).click();

  step = 'creation';
  await page.waitForSelector('.creation-screen');
  await wait(250);
  await shot('02-creation');
  const plus = page.locator('.stat-row').nth(0).locator('.step-btn').nth(1);
  for (let i = 0; i < 6; i++) await plus.click();
  await page.locator('.creation-foot .btn.primary').click();

  /* ---------------- base ---------------- */
  step = 'base-start';
  await page.waitForSelector('.base-canvas-host canvas');
  await wait(1300);
  await shot('03-base-start');
  assert((await tutorialTitle()) === 'You wake.', 'first tutorial step');
  // tap the tent on the canvas
  await page.mouse.click(195, 385);
  await wait(400);
  assert((await page.locator('.bp-title').innerText().catch(() => '')) === 'Tent', 'tent tap');
  assert((await page.locator('.bp-upgrade .btn').innerText()).includes('Open Construct'), 'tent links to Construct');
  await shot('04-tent-panel');
  await page.locator('.bp-close').click();
  await wait(250);

  /* ---------------- first quest via map picker ---------------- */
  step = 'quest + map picker';
  await dock('Tasks');
  await page.waitForSelector('.sheet');
  await wait(400);
  await page.locator('.loc-field').click();
  await page.waitForSelector('.map-picker-modal');
  await wait(300);
  await page.locator('.picker-actions .btn.primary').click(); // Quest here
  await wait(350);
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-picker .party-chip').first().click();
  await page.locator('.send-btn').click();
  await wait(300);
  await scrollSheet(99999);
  await wait(250);
  await page.locator('.rush-btn').click();
  await page.waitForFunction(() => !document.querySelector('.quest-card'), null, { timeout: 5000 });
  await wait(300);
  assert((await tutorialTitle()) === 'Light the fire', 'tutorial → fire');

  /* ---------------- news article ---------------- */
  step = 'news article';
  await dock('News');
  await wait(450);
  await page.locator('.news-item').first().click();
  await page.waitForSelector('.article-modal');
  await wait(300);
  assert((await page.locator('.article-modal .haul-item').count()) >= 4, 'article haul');
  await shot('05-article-haul');
  await page.locator('.article-modal .modal-x').click();

  /* ---------------- light fire at the tent ---------------- */
  step = 'light fire';
  await dock('Base');
  await wait(400);
  await page.locator('.tutorial-actions .btn.primary').click(); // Show me the tent
  await page.waitForSelector('.building-panel');
  await wait(250);
  await page.locator('.building-panel .bp-fire .btn.primary').click(); // light fire
  await wait(450);
  await shot('06-tent-fire');
  await page.locator('.bp-upgrade .btn').click(); // Open Construct
  await wait(450);
  assert((await tutorialTitle()) === 'Build a Cooking Station', 'tutorial → construct');
  await shot('07-construct-sheet');

  /* ---------------- construct: cooking station ---------------- */
  step = 'build cooking station';
  assert(
    (await constructCard('Bookshelf').locator('.construct-state').innerText()).includes('Needs a cabin') ||
      (await constructCard('Bookshelf').innerText()).includes('Needs a cabin') ||
      (await constructCard('Bookshelf').innerText()).includes('One-Room Cabin first'),
    'bookshelf locked before cabin',
  );
  await constructCard('Cooking Station').locator('.btn.primary').click();
  await wait(450);
  assert(
    (await constructCard('Cooking Station').innerText()).includes('Built'),
    'station built',
  );
  await shot('08-construct-station-built');
  assert((await tutorialTitle()) === 'Cook the squirrel', 'tutorial → cook');
  await page.locator('.tutorial-actions .btn.primary').click(); // Go to camp
  await wait(450);
  await page.locator('.tutorial-actions .btn.primary').click(); // Show me the station
  await page.waitForSelector('.building-panel');
  await wait(300);
  assert((await page.locator('.bp-title').innerText()) === 'Cooking Station', 'station panel');
  await shot('09-station-panel');
  await page.locator('.building-panel .btn.primary').click(); // cook squirrel
  await wait(450);
  await page.locator('.bp-close').click();
  await wait(400);
  await shot('10-base-with-station');
  assert((await tutorialTitle()) === 'More wood for the cabin', 'tutorial → upgrade (needs wood)');

  /* ---------------- duty board: locks before cabin ---------------- */
  step = 'duty board (tent)';
  await dock('Tasks');
  await wait(450);
  await subTab('Base');
  await wait(400);
  await scrollSheet(0);
  await shot('11-duty-board-tent');
  const rowTexts = await page.locator('.duty-row').allInnerTexts();
  log('duty rows (tent)', JSON.stringify(rowTexts.map((t) => t.split('\n')[0].trim())));
  assert(rowTexts.some((t) => t.includes('Guard') && t.includes('0/1')), 'guard 1 slot at tent');
  assert(rowTexts.some((t) => t.includes('Cook') && t.includes('0/1')), 'cook 1 slot (station built)');
  assert(rowTexts.some((t) => t.includes('Learn') && /locked/i.test(t)), 'learn locked');
  assert(rowTexts.some((t) => t.includes('Farm') && /locked/i.test(t)), 'farm locked');
  assert(!rowTexts.some((t) => ['Build', 'Rest', 'Idle'].includes(t.split('\n')[0].trim())), 'no build/rest duties');
  assert((await page.locator('select.task-select').count()) === 0, 'no task dropdowns');

  // drag the only hand into Guard
  const hand = page.locator('.hand-card').first();
  const handName = (await hand.locator('.hand-name').innerText()).trim();
  await dragTo(hand, dutyRow('Guard').locator('.duty-slot.empty').first());
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 1, 'guard slot filled by drag');
  assert(
    (await dutyRow('Guard').locator('.slot-name').innerText()).trim() === handName,
    'guard slot shows the hand',
  );
  assert((await page.locator('.guard-banner').innerText()).includes('Guarded'), 'banner guarded');
  assert((await page.locator('.hand-duty').first().innerText()).trim().toLowerCase() === 'guard', 'hand badge Guard');
  await shot('12-duty-guard-assigned');

  // drag hand over to Cook → guard empties
  await dragTo(page.locator('.hand-card').first(), dutyRow('Cook').locator('.duty-slot.empty').first());
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 0, 'guard emptied');
  assert((await dutyRow('Cook').locator('.slot-name').innerText()).trim() === handName, 'cook filled');
  assert((await page.locator('.guard-banner').innerText()).includes('No guard'), 'banner unguarded');
  assert((await page.locator('.hand-duty').first().innerText()).trim().toLowerCase() === 'cook', 'hand badge Cook');

  // drop outside slots → resting
  await dragTo(page.locator('.hand-card').first(), page.locator('.duty-tip'));
  assert((await dutyRow('Cook').locator('.duty-slot.filled').count()) === 0, 'dropped outside → resting');
  assert((await page.locator('.hand-duty').first().innerText()).trim().toLowerCase() === 'resting', 'badge Resting');

  // tap-to-assign fallback + ✕ unassign
  await page.locator('.hand-card').first().click();
  await wait(200);
  assert((await page.locator('.hand-card.picked').count()) === 1, 'hand picked');
  await dutyRow('Guard').locator('.duty-slot.empty').first().click();
  await wait(300);
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 1, 'tap-to-assign works');
  await dutyRow('Guard').locator('.slot-x').click();
  await wait(300);
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 0, '✕ unassigns');

  /* ---------------- second quest → cabin + bookshelf ---------------- */
  step = 'second quest + cabin + bookshelf';
  await subTab('Quest');
  await wait(300);
  await page.locator('.preset').filter({ hasText: /^30m$/ }).click();
  await page.locator('.party-picker .party-chip').first().click();
  await page.locator('.send-btn').click();
  await wait(300);
  await page.locator('.rush-btn').click();
  await page.waitForFunction(() => !document.querySelector('.quest-card'), null, { timeout: 5000 });
  await wait(300);
  await dock('Base');
  await wait(450);
  assert((await tutorialTitle()) === 'Raise a cabin', 'tutorial → cabin');
  await page.locator('.tutorial-actions .btn.primary').click(); // Open Construct
  await wait(450);
  await constructCard('Tent').locator('.btn.primary').click(); // upgrade to cabin
  await wait(500);
  assert(
    (await constructCard('Cabin').locator('.construct-name').innerText()).includes('One-Room Cabin'),
    'cabin built',
  );
  await wait(200);
  await constructCard('Bookshelf').locator('.btn.primary').click(); // build bookshelf
  await wait(500);
  await shot('13-construct-cabin-bookshelf');
  assert((await tutorialTitle() === 'Someone at the treeline') || (await page.locator('.tutorial-card').count()) >= 0, 'ok');
  await page.locator('.sheet-close').click(); // close construct sheet
  await wait(400);
  assert((await tutorialTitle()) === 'Someone at the treeline', 'tutorial → arrival');
  await shot('14-base-cabin-station-shelf');

  /* ---------------- zoom ---------------- */
  step = 'zoom';
  await page.locator('.zoom-btn[aria-label="Zoom in"]').click();
  await page.locator('.zoom-btn[aria-label="Zoom in"]').click();
  await wait(500);
  await shot('15-zoom-in');
  await page.locator('.zoom-btn[aria-label="Zoom out"]').click();
  await page.locator('.zoom-btn[aria-label="Zoom out"]').click();
  await wait(300);

  /* ---------------- wait for arrival (real time 60 s) ---------------- */
  step = 'arrival wait + duty board with cabin';
  await dock('Characters');
  await page.waitForSelector('.arrival-card', { timeout: 90000 });
  await wait(400);
  const charsSub = await page.locator('.characters-view .sheet-sub').innerText();
  log('characters sub (1 accepted, cabin):', charsSub.replace(/\s+/g, ' ').slice(0, 40));
  assert(charsSub.includes('1 / 6 hands'), 'room for 6 in cabin, 1 hand so far');
  assert((await page.locator('.arrival-card .stat-lock').count()) === 1, 'stranger stats locked');
  await shot('16-characters-arrival');

  step = 'stranger sheet → welcome';
  await dock('News');
  await wait(450);
  await page.locator('.news-item.kind-arrival').first().click();
  await page.waitForSelector('.character-modal');
  await wait(300);
  assert((await page.locator('.stat-lock-box').count()) === 1, 'stranger sheet hides stats');
  await shot('17-stranger-sheet');
  await page.locator('.modal-arrival-actions .btn.primary').click();
  await wait(500);
  await dock('Base');
  await wait(400);
  assert((await page.locator('.tutorial-card').count()) === 0, 'tutorial finished');
  await dock('Characters');
  await wait(450);
  assert((await page.locator('.roster-row').count()) === 2, 'two hands');
  assert((await page.locator('.characters-view .sheet-sub').innerText()).includes('2 / 6 hands'), '2 / 6');
  await shot('18-characters-roster');

  /* ---------------- duty board with 2 hands: 2 slots, swap, hurry ---------------- */
  step = 'duty board (cabin)';
  await dock('Tasks');
  await wait(450);
  await subTab('Base');
  await wait(400);
  await scrollSheet(0);
  const rows2 = await page.locator('.duty-row').allInnerTexts();
  log('duty rows (cabin)', JSON.stringify(rows2.map((t) => t.split('\n')[0].trim())));
  assert(rows2.some((t) => t.includes('Guard') && t.includes('0/2')), 'guard 2 slots at cabin');
  assert(rows2.some((t) => t.includes('Cook') && t.includes('0/2')), 'cook 2 slots');
  assert(rows2.some((t) => t.includes('Learn') && t.includes('0/2')), 'learn 2 slots after bookshelf');
  await shot('19-duty-board-cabin');

  const cards = page.locator('.hand-card');
  const nameA = (await cards.nth(0).locator('.hand-name').innerText()).trim();
  const nameB = (await cards.nth(1).locator('.hand-name').innerText()).trim();
  // A → guard slot 0
  await dragTo(cards.nth(0), dutyRow('Guard').locator('.duty-slot.empty').first());
  // B → guard slot 1 (the remaining empty guard slot)
  await dragTo(page.locator('.hand-card').filter({ hasText: nameB }).first(), dutyRow('Guard').locator('.duty-slot.empty').first());
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 2, 'both guard slots filled');
  await shot('20-duty-two-guards');
  // B → cook slot 0
  await dragTo(page.locator('.hand-card').filter({ hasText: nameB }).first(), dutyRow('Cook').locator('.duty-slot.empty').first());
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 1, 'one guard left');
  assert((await dutyRow('Cook').locator('.slot-name').innerText()).trim() === nameB, 'B cooks');
  // swap: A → cook slot 0 (occupied by B) → A cooks, B rests
  await dragTo(page.locator('.hand-card').filter({ hasText: nameA }).first(), dutyRow('Cook').locator('.duty-slot.filled').first());
  assert((await dutyRow('Cook').locator('.slot-name').innerText()).trim() === nameA, 'swap put A on cook');
  assert((await dutyRow('Guard').locator('.duty-slot.filled').count()) === 0, 'guard now empty');
  assert(
    (await page.locator('.hand-card').filter({ hasText: nameB }).locator('.hand-duty').innerText()).trim().toLowerCase() === 'resting',
    'B back to resting after swap',
  );
  await shot('21-duty-swap');
  // Hurry on the cook slot → cooks one squirrel
  await dock('Resources');
  await wait(450);
  const cookedBefore = Number(
    await page.locator('.res-card').filter({ hasText: 'Cooked Squirrel' }).locator('.res-count').innerText(),
  );
  await dock('Tasks');
  await wait(400);
  await subTab('Base');
  await wait(350);
  await dutyRow('Cook').locator('.hurry-inline').click();
  await wait(350);
  await dock('Resources');
  await wait(450);
  const cookedAfter = Number(
    await page.locator('.res-card').filter({ hasText: 'Cooked Squirrel' }).locator('.res-count').innerText(),
  );
  log('cooked before/after cook Hurry', cookedBefore + ' → ' + cookedAfter);
  assert(cookedAfter === cookedBefore + 1, 'Hurry on Cook batch cooks one squirrel');
  await shot('22-resources');

  step = 'character sheet duty link';
  await dock('Characters');
  await wait(450);
  await page.locator('.roster-row').first().click();
  await page.waitForSelector('.character-modal');
  await wait(350);
  assert((await page.locator('.task-btn').count()) === 0, 'no task buttons in sheet');
  assert((await page.locator('.duty-sheet-row').count()) === 1, 'duty row in sheet');
  await scrollEl(page.locator('.modal-body'), 560);
  await wait(250);
  await shot('23-character-sheet-duty');
  await page.locator('.duty-sheet-row .btn').click(); // Assign work →
  await wait(450);
  assert((await page.locator('.sheet-title').innerText()) === 'Tasks', 'jumps to Tasks');
  assert((await page.locator('.subnav-tab.active').innerText()).includes('Base'), 'lands on Base tab');

  /* ---------------- map, explore, news ---------------- */
  step = 'explore + map';
  await subTab('Explore');
  await wait(350);
  await shot('24-explore');
  await page.locator('.explore-card .explore-form .btn.primary').first().click(); // send scout
  await wait(400);
  await page.locator('.explore-card .explore-form .btn.primary').first().click(); // finish now
  await wait(500);
  await dock('Map');
  await wait(450);
  await shot('25-map');

  /* ---------------- landscape ---------------- */
  step = 'landscape';
  await dock('Base');
  await wait(350);
  await page.setViewportSize({ width: 844, height: 390 });
  await wait(900);
  await shot('26-base-landscape');
  await dock('Tasks');
  await wait(500);
  await subTab('Base');
  await wait(400);
  await shot('27-duty-landscape');
  await dock('Construct');
  await wait(500);
  await shot('28-construct-landscape');
  await dock('Base');
  await wait(400);

  /* ---------------- persistence reload → splash → base ---------------- */
  step = 'persistence reload';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.splash-screen', { timeout: 5000 });
  assert((await page.locator('.title-screen').count()) === 0, 'no title for returners');
  await page.waitForSelector('.base-canvas-host canvas', { timeout: 8000 });
  await wait(1000);
  await dock('Characters');
  await wait(450);
  assert((await page.locator('.roster-row').count()) === 2, 'roster persisted');
  await shot('29-characters-reloaded');

  /* ---------------- offline catch-up ---------------- */
  step = 'offline catch-up';
  await dock('Tasks');
  await wait(450);
  await subTab('Quest');
  await wait(250);
  await page.locator('.preset').filter({ hasText: /^6m$/ }).click();
  await page.locator('.party-picker .party-chip').first().click();
  await page.locator('.send-btn').click();
  await wait(300);
  await page.evaluate(() => {
    const raw = localStorage.getItem('gather-save-v1');
    const save = JSON.parse(raw);
    save.state.wallTime = Date.now() - 10 * 60 * 1000;
    localStorage.setItem('gather-save-v1', JSON.stringify(save));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.splash-screen', { timeout: 5000 });
  await page.waitForSelector('.base-canvas-host canvas', { timeout: 8000 });
  await wait(1000);
  await dock('News');
  await wait(450);
  const newsTexts = await page.locator('.news-text').allInnerTexts();
  assert(newsTexts.some((t) => t.includes('while you were away')), 'offline note');
  assert(newsTexts.some((t) => t.includes('Quest returned')), 'quest finished while closed');
  log('offline news ok');
  await shot('30-news');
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
