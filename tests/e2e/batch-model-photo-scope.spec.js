const { test, expect } = require('@playwright/test');
const { openBatchJourney } = require('./batch-journey');

// Chrome can announce its startup tab after the controller has opened.
// Only bring new listing tabs forward so the first seller click stays visible.
function followListingTabs(context) {
  context.on('page', page => {
    page.waitForURL('https://www.vinted.com/items/new*', { waitUntil: 'commit', timeout: 10000 })
      .then(() => page.bringToFront()).catch(() => {});
  });
}

test('late native photo previews keep model jobs visible for each batch item', async () => {
  test.setTimeout(90000);
  const ids = ['11111111-2222-4333-8444-555555555555', '22222222-2222-4333-8444-555555555555'];
  const f = await openBatchJourney({
    realVisibility: true, photos: 5, groupSizes: [1, 4], hostImageElementDelay: 4000,
    beforeNavigate: async ({ context }) => {
      followListingTabs(context);
      await context.route('https://autolister.app/api/listing-model-photos**', route => route.fulfill({
        json: { jobId: new URL(route.request().url()).searchParams.get('id'), status: 'failed', eligible: true, canRetry: true, photos: [] },
      }));
    },
    generate: async ({ route, request }) => {
      await new Promise(resolve => setTimeout(resolve, 5000));
      const count = request.body.imageUrls.length;
      return route.fulfill({ json: { title: `Item ${count}`, description: 'Original photos retained.',
        modelPhotos: { jobId: ids[count === 1 ? 0 : 1], status: 'queued' } } });
    },
  });
  try {
    await f.restartWorker(); await f.start();
    await expect.poll(() => f.requests.length, { timeout: 40000 }).toBe(2);
    expect(f.requests.map(r => r.body.modelPhotoSourceKey)).toEqual(['[]', '[]']);
    const pages = f.context.pages().filter(p => p !== f.controller && p.url().includes('/items/new'));
    expect(pages).toHaveLength(2);
    for (const [index, page] of pages.entries()) {
      const count = index === 0 ? 1 : 4;
      await expect(page.locator('[data-testid="title--input"]')).toHaveValue(`Item ${count}`);
      await expect(page.locator('[data-testid="media-upload-grid"] img')).toHaveCount(count);
      await expect(page.locator('[data-autolister-photo-progress] .mp-retry')).toBeVisible();
      const record = await page.evaluate(() => JSON.parse(sessionStorage.getItem('autolisterListingModelPhotosV1')));
      expect(record.jobId).toBe(ids[index]); expect(record.status).toBe('failed');
      expect(JSON.parse(record.sourceKey)).toHaveLength(count);
    }
    await f.restartWorker();
    expect(f.requests).toHaveLength(2); expect(f.unexpected).toEqual([]);
  } finally { await f.close(); }
});

for (const change of ['photos', 'account']) {
  test(`late model result stays fenced when the batch ${change} change`, async () => {
    test.setTimeout(60000);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const f = await openBatchJourney({
      realVisibility: true, photos: 1, hostImageElementDelay: 1500,
      beforeNavigate: async ({ context }) => {
        followListingTabs(context);
      },
      generate: async ({ route }) => {
        await gate;
        return route.fulfill({ json: { title: 'Original item', description: 'Retained draft.',
          modelPhotos: { jobId: '11111111-2222-4333-8444-555555555555', status: 'queued' } } });
      },
    });
    try {
      await f.start();
      await expect.poll(() => f.requests.length, { timeout: 25000 }).toBe(1);
      const work = f.context.pages().find(p => p !== f.controller && p.url().includes('/items/new'));
      expect(work).toBeTruthy();
      if (change === 'photos') {
        await work.locator('[data-testid="add-photos-input"]').setInputFiles({ name: 'replacement.png', mimeType: 'image/png',
          buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64') });
      } else {
        await f.worker.evaluate(async () => {
          const { supabaseSession } = await chrome.storage.local.get('supabaseSession');
          await chrome.storage.local.set({ supabaseSession: { ...supabaseSession, user: { id: 'other-owner', email: 'other@example.invalid' } } });
        });
      }
      release();
      await expect(work.locator('[data-testid="media-upload-grid"] img')).toHaveCount(change === 'photos' ? 2 : 1);
      if (change === 'photos') await expect(work.locator('[data-testid="title--input"]')).toHaveValue('Original item');
      else await expect(work.locator('[data-testid="title--input"]')).toHaveValue('');
      await expect.poll(() => work.evaluate(() => sessionStorage.getItem('autolisterListingModelPhotosV1'))).toBeNull();
      expect(f.requests).toHaveLength(1);
      expect(await work.locator('.mp-preview-image img').count()).toBe(0);
    } finally { release(); await f.close(); }
  });
}
