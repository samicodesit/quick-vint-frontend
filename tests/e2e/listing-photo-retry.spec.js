const { test, expect } = require('@playwright/test');
const path = require('path');

async function openRetry(page) {
  await page.route('https://photo-fixture.invalid/**', route => route.fulfill({ contentType: 'text/html', body: '<div id="photos"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></div>' }));
  await page.goto('https://photo-fixture.invalid/items/123/edit');
  await page.evaluate(() => {
    window.fixture = { owner: 'owner-a', requests: [], status: 404 };
    window.chrome = { storage: { onChanged: { addListener() {}, removeListener() {} } }, runtime: { sendMessage: async message => {
      fixture.requests.push(message);
      if (message.action === 'retry') {
        if (fixture.pause) await new Promise(resolve => fixture.release = resolve);
        if (fixture.status === 'offline') throw new Error('Failed to fetch');
        if (fixture.status !== 200) return { ok: false, status: fixture.status };
      }
      return { ok: true, data: { status: message.action === 'retry' || fixture.status === 200 ? 'skipped' : 'failed', canRetry: true, photos: [] } };
    } } };
  });
  for (const file of ['listing-model-photos.js', 'listing-photo-client.js']) await page.addScriptTag({ path: path.join(__dirname, '../../lib', file) });
  await page.evaluate(async () => {
    window.controller = AutoListerListingPhotos.create({ owner: async () => fixture.owner, enabled: () => true, images: () => [...document.querySelectorAll('#photos img')], grid: () => document.querySelector('#photos') });
    await controller.start({ jobId: '11111111-2222-4333-8444-555555555555' }, 'owner-a');
  });
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
}

for (const status of [401, 403, 404, 409]) test(`model photo retry ends unavailable job on HTTP ${status}`, async ({ page }) => {
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await openRetry(page);
  await page.evaluate(status => fixture.status = status, status);
  const originals = await page.locator('#photos').innerHTML();
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect.poll(() => page.evaluate(() => controller.status)).toBe(status === 409 ? 'failed' : 'cancelled');
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(await page.locator('#photos').innerHTML()).toBe(originals);
  expect(await page.evaluate(() => fixture.requests.filter(r => r.action === 'retry').length)).toBe(1);
});

for (const status of [503, 'offline']) test(`model photo retry remains usable after ${status}`, async ({ page }) => {
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await openRetry(page);
  await page.evaluate(status => fixture.status = status, status);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeEnabled();
  await page.evaluate(() => fixture.status = 200);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect.poll(() => page.evaluate(() => controller.status)).toBe('skipped');
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => fixture.requests.filter(r => r.action === 'retry').length)).toBe(2);
});

test('model photo retry cannot resume after account change during request', async ({ page }) => {
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await openRetry(page);
  await page.evaluate(() => { fixture.pause = true; fixture.status = 200; });
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await page.waitForFunction(() => fixture.release);
  await page.evaluate(() => { fixture.owner = 'owner-b'; fixture.release(); });
  await expect.poll(() => page.evaluate(() => controller.status)).toBe('cancelled');
  expect(await page.evaluate(() => fixture.requests.filter(r => r.method === 'GET').length)).toBe(1);
  expect(errors).toEqual([]);
});
