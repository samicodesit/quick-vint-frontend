const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function load(entries = []) {
  const root = { URL, location: { origin: 'https://www.vinted.pl' },
    performance: { getEntriesByType: () => entries } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../lib/telemetry-flow.js'), 'utf8'), root);
  return root;
}
const preview = { currentSrc: 'blob:https://www.vinted.pl/local-private-id', src: 'blob:https://www.vinted.pl/local-private-id', complete: true, naturalWidth: 480 };
const response = status => ({ name: 'https://www.vinted.pl/api/v2/photos?private=never-capture', startTime: 120, initiatorType: 'fetch', responseStatus: status });

test('busy pages keep scoped photo statuses after the resource buffer rolls over', () => {
  const root = load(Array.from({ length: 250 }, () => ({ ...response(503), startTime: 20 })));
  let deliver, closed = false;
  root.PerformanceObserver = class {
    constructor(cb) { deliver = items => cb({ getEntries: () => items }); }
    observe(options) { assert.equal(options.type, 'resource'); }
    takeRecords() { return [response(403)]; }
    disconnect() { closed = true; }
  };
  const api = root.AutoListerFlowEvidence;
  const capture = api.watchPhotoRequests(100);
  deliver([response(200), { ...response(401), startTime: 99 }, { ...response(500), name: 'https://other.invalid/api/v2/photos' }]);
  deliver(Array.from({ length: 16 }, () => response(200)));
  const result = api.photoFailureEvidence([preview], 100, capture);
  capture.close();
  assert.equal(closed, true);
  assert.equal(result.nativePhotoTimingTruncated, false);
  assert.equal(result.nativePhoto2xxCount, 17);
  assert.equal(result.nativePhotoRequestCount, 18);
  assert.equal(result.nativePhotoFirstErrorStatus, 403);
  assert.equal(JSON.stringify(result).includes('private'), false);
});

test('photo failure evidence distinguishes a held upload from completed responses with retained previews', () => {
  const held = load();
  const completed = load([response(200), response(200), response(200)]);
  assert.equal(held.AutoListerFlowEvidence.photoState([preview, preview, preview], 3).count, 0);
  assert.equal(completed.AutoListerFlowEvidence.photoState([preview, preview, preview], 3).count, 0);
  const before = held.AutoListerFlowEvidence.photoFailureEvidence([preview, preview, preview], 100);
  const after = completed.AutoListerFlowEvidence.photoFailureEvidence([preview, preview, preview], 100);
  assert.equal(before.nativePhotoRequestCount, 0);
  assert.equal(after.nativePhotoRequestCount, 3);
  assert.equal(after.nativePhoto2xxCount, 3);
  assert.equal(after.nativePhotoLastStatus, 200);
  assert.equal(after.nativePhotoFirstErrorStatus, 0);
  assert.equal(after.loadedPreviewPhotoCount, 3);
  assert.equal(after.hostPhotoEvidenceVersion, 1);
  assert.equal(JSON.stringify(after).includes('private'), false);
});

test('native upload observations include the same market core host and never certify previews', () => {
  for (const market of ['nl', 'pl', 'co.uk']) {
    const root = load(['core.vinted.' + market, 'core.vinted.de', 'core.vinted.' + market + '.invalid',
      'other.vinted.' + market, 'core.vinted.' + market + ':8443'].map(host => ({
        ...response(200), initiatorType: 'xmlhttprequest', name: 'https://' + host + '/api/v2/photos'
      })));
    root.location.origin = 'https://www.vinted.' + market;
    const api = root.AutoListerFlowEvidence;
    assert.equal(api.photoFailureEvidence([preview], 100).nativePhoto2xxCount, 1);
    assert.equal(api.photoState([preview], 1).confirmed, false);
  }
});

test('failure evidence is scoped to this injection and market photo endpoint, with bounded counts', () => {
  const entries = [response(403), response(503), response(0),
    { ...response(200), startTime: 90 },
    { ...response(200), name: 'https://other.invalid/api/v2/photos' },
    { ...response(200), name: 'https://www.vinted.pl/api/v2/item_upload/suggestions' },
    { ...response(200), initiatorType: 'img' }];
  const root = load(entries);
  const result = root.AutoListerFlowEvidence.photoFailureEvidence([
    { ...preview, src: 'https://images1.vinted.net/private-file.jpg' },
    { ...preview, complete: false }, { ...preview, naturalWidth: 0 }], 100);
  assert.equal(result.nativePhotoRequestCount, 3);
  assert.equal(result.nativePhoto4xxCount, 1);
  assert.equal(result.nativePhotoLastStatus, 503);
  assert.equal(result.nativePhotoFirstErrorStatus, 403);
  assert.equal(result.nativePhoto5xxCount, 1);
  assert.equal(result.nativePhotoUnknownStatusCount, 1);
  assert.equal(result.nativeSrcAttributePhotoCount, 1);
  assert.equal(result.loadedPreviewPhotoCount, 1);
  assert.equal(result.pendingPreviewPhotoCount, 1);
  assert.equal(result.failedPreviewPhotoCount, 1);
  const bounded = load(Array.from({ length: 300 }, () => response(200)))
    .AutoListerFlowEvidence.photoFailureEvidence(Array.from({ length: 200 }, () => preview), 100);
  assert.equal(bounded.nativePhotoRequestCount, 50);
  assert.equal(bounded.nativePhotoTimingTruncated, true);
  assert.equal(bounded.loadedPreviewPhotoCount, 100);
  assert.equal(bounded.hostPhotoPreviewTruncated, true);
});

test('unavailable timing cannot change photo confirmation or throw into batch control', () => {
  const root = load();
  root.performance.getEntriesByType = () => { throw Error('timing unavailable'); };
  const result = root.AutoListerFlowEvidence.photoFailureEvidence([preview], 100);
  assert.equal(result.nativePhotoTimingAvailable, false);
  assert.equal(result.nativePhotoRequestCount, 0);
  assert.equal(root.AutoListerFlowEvidence.photoState([preview], 1).confirmed, false);
});
