const { test, expect } = require('@playwright/test');
const { openBatchJourney } = require('./batch-journey');
const jobId = '11111111-2222-4333-8444-555555555555';
async function openSingle(status) {
  const f = await openBatchJourney({
    nativeXhr: true, hostPhotoHttpStatus: status, keepLocalPreview: true,
    beforeNavigate: async ({ context }) => {
      let enabled = true;
      await context.route('https://autolister.app/api/user/model', route => {
        if (route.request().method() === 'PATCH') enabled = route.request().postDataJSON().enabled;
        return route.fulfill({ json: {
          enabled, listingPhotosAvailable: true, model: { state: 'ready', gender: 'female' },
        } });
      });
      await context.route('https://autolister.app/api/listing-model-photos**', route => route.fulfill({ json: {
        jobId, status: 'ready', eligible: true, expectedPhotos: 1,
        photos: [{ slot: 'primary', url: 'https://storage.test/model.jpg' }],
      } }));
      await context.route('https://storage.test/model.jpg', route => route.fulfill({
        path: require.resolve('../../images/quickvint-upload-single.jpg'), contentType: 'image/jpeg',
      }));
    },
    generate: ({ route, requests }) => route.fulfill({ json: {
      title: 'Generated ' + requests.length, description: 'Generated description',
      ...(requests.length === 1 ? { modelPhotos: { jobId, status: 'queued' } } : {}),
    } }),
  });
  const page = f.controller;
  f.pageErrors = []; page.on('pageerror', e => f.pageErrors.push(e.message));
  await page.evaluate(() => {
    const grid = document.querySelector('[data-testid="media-upload-grid"]');
    for (let n = 0; n < 9; n++) {
      const box = document.createElement('div'); box.className = 'photo-box';
      const img = document.createElement('img'); img.src = 'https://images1.vinted.net/t/qa-' + n + '.png';
      img.className = 'web_ui__Image__content'; img.alt = 'Uploaded photo ' + (n + 1); box.append(img); grid.append(box);
    }
  });
  await expect.poll(() => page.locator('.photo-box img').evaluateAll(imgs =>
    imgs.length === 9 && imgs.every(img => img.complete && img.naturalWidth))).toBe(true);
  await page.locator('#quickvint-gen-btn').click();
  try { await expect(page.locator('.mp-preview-panel img')).toHaveCount(1); } catch(error) { await f.close(); throw error; }
  return f;
}
test('single accepted model upload uses its native receipt while the preview stays local', async () => {
  const f = await openSingle(200);
  try {
    const page = f.controller;
    const originals = await page.locator('.photo-box img').evaluateAll(imgs => imgs.map(img => img.src));
    await page.locator('.mp-preview-actions button:visible').click();
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('autolisterListingModelPhotosV1')).completed), { timeout: 6500 }).toBe(true);
    await expect(page.locator('.photo-box img')).toHaveCount(10);
    expect(await page.locator('.photo-box img').evaluateAll(imgs => imgs.slice(0, 9).map(img => img.src))).toEqual(originals);
    expect(f.hostPhotoRequests).toHaveLength(1);
    expect(f.requests).toHaveLength(1);
    expect(f.unexpected).toEqual([]);
    expect(f.pageErrors).toEqual([]);
  } finally { await f.close(); }
});
test('a rejected single model upload leaves text regeneration usable with model photos off', async () => {
  test.setTimeout(50000);
  const f = await openSingle(429);
  try {
    const page = f.controller;
    await page.locator('.mp-preview-actions button:visible').click();
    await expect(page.getByText('Couldn’t add model photos.', { exact: true })).toBeVisible({ timeout: 25000 });
    await page.locator('[data-testid="title--input"]').fill('Seller edited title');
    const toggle = page.locator('#quickvint-model-toggle');
    if (await toggle.getAttribute('aria-checked') === 'true') await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await page.locator('#quickvint-gen-btn').click();
    await page.getByRole('button', { name: 'Replace existing text', exact: true }).click();
    await expect.poll(() => f.requests.length, { timeout: 5000 }).toBe(2);
    await expect(page.locator('[data-testid="title--input"]')).toHaveValue('Generated 2');
    expect(f.requests[1].body.imageUrls).toHaveLength(9);
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('autolisterListingModelPhotosV1')).completed)).toBe(false);
    expect(f.hostPhotoRequests).toHaveLength(1);
    await expect(page.locator('.photo-box img')).toHaveCount(10);
    expect(f.unexpected).toEqual([]);
    expect(f.pageErrors).toEqual([]);
    if (process.env.MODEL_RECEIPT_SCREENSHOT) {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.screenshot({ path: process.env.MODEL_RECEIPT_SCREENSHOT });
    }
  } finally { await f.close(); }
});
