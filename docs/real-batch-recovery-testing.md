# Real batch recovery test

This runs a real two-item batch on Vinted, restarts the unpacked extension after
the first item checkpoint, and verifies that the remaining item resumes. It uses
the dedicated `samicodesit+ai-style-test@gmail.com` account and never clicks Save
or Publish.

## Run

From WSL:

```sh
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '\\wsl.localhost\Ubuntu\home\mests\projects\quick-vint\scripts\run-live-batch-recovery.ps1'
```

The first run opens a blank, persistent Chrome profile. Sign into the AutoLister
extension normally, sign into Vinted normally, and open
`https://www.vinted.nl/items/new`. Later runs reuse both logins from
`%LOCALAPPDATA%\AutoListerRealBatchTest`.

The runner does not copy another Chrome profile, cookies, or auth sessions and
does not inject authentication. If either login expires, complete the normal
sign-in again in the test browser.

Each run gives only its copied unpacked extension a higher fourth version
component (for example `1.4.3.7`) for unambiguous test diagnostics. The launcher
keeps the manifest key and worker cache, checks the runtime using the popup,
and verifies the dedicated test account before batch testing.

For an explicitly authorized upload-only check, set
`AUTOLISTER_NATIVE_UPLOAD_ONLY=1` for the launcher process. Use it without
`-ModelPhotosOnly`. This uploads two test JPEGs on the Dutch create page
without generating text, saving or publishing. The test matches multipart
files by object identity and validates distinct server receipts. It checks
the rendered URLs separately. Server acceptance alone cannot establish
that a form with persistent previews still contains the photos.

### Photo action tracking

For an authorized native edit check on Vinted.nl, set both
`AUTOLISTER_NATIVE_UPLOAD_ONLY=1` and `AUTOLISTER_PHOTO_ACTIONS=1` for the
launcher process. This uses two QA photos. The check opens and cancels the
editor, rotates and crops a photo, verifies a real reorder, removes a photo
and selects a file again. It never saves or publishes a listing.

Adding `AUTOLISTER_PHOTO_ACTIONS_BATCH=1` runs the same check in a real
one-item batch and spends one test credit. The test verifies batch and item
attribution. It captures the new action events at the network boundary and
acknowledges them locally. Production receipt of these actions requires
separate verification after the server and extension releases.

The run consumes two test-account credits. Production pins this dedicated test
account to `gpt-5.4-mini`; normal customer generations keep the production model.

Structured results are written to
`/tmp/autolister-real-batch-result.json`. A passing result has `"ok": true`, a
first checkpoint and exactly two complete work tabs after the restart, with
`"saveOrPublishClicks": 0`. Expect `"automatic": true` for a running batch.
If the batch actually pauses, check the saved count, return control and
explicit resume separately. A stale background worker stops the check before
any paid generation. Rerun after the isolated extension reloads.

Do not automate CAPTCHA or click Vinted Save/Publish.

## Model-photo attachment subcase

Run the same launcher with `-ModelPhotosOnly` from the desired checkout. Set
`AUTOLISTER_MODEL_PHOTO_ORIGINAL`, `AUTOLISTER_MODEL_PHOTO_PRIMARY` and
`AUTOLISTER_MODEL_PHOTO_SECONDARY` to existing local JPEGs. Windows Node can
use `AUTOLISTER_PLAYWRIGHT_MODULE` for an installed Playwright package when a
WSL worktree's dependency symlink cannot be resolved by Windows.

This subcase uses the same persistent, manually authenticated profile. It
uploads an original, invokes the actual extension photo controller with a
cached pair, then uploads another original to force a real host-grid rerender.
It checks that the generated pair stays first. It never calls an image provider,
generates listing text, saves or publishes. The copied extension gets only a
test entry point exposing its real controller. The isolated-world test replaces
photo-job status and model-settings responses with cached results; authentication is not injected.
This proves live host attachment behavior, not a deployed photo backend.

Model-only mode retains the manifest key and worker cache, enables extensions
explicitly, and uses the popup runtime for the normal authentication check.
It keeps the browser open after success or failure. Do not restart this window
while someone is signing in. The dedicated profile's Developer mode is enabled
so the copied unpacked extension can reload for a repeat check.

While the runner is waiting, write `live-photo-options.json` in the result
directory with `{"originals":1,"width":1440}` (or five originals and width 390
for a multirow mobile check), then write `{}` to `live-recheck.json`. The runner
reloads the copied extension and reruns the helper without closing the browser.
The New badge's prior seen state is restored after captures. Desktop/mobile
screens include the actual form, field-local languages and inline model switch.

On 2026-11-01, one-original desktop and five-original 390px runs passed native
upload, pair-first sorting, original order preservation, a subsequent host
rerender and the inline switch. Cached-pair attachment took approximately
3.6 to 4.9 seconds. Provider calls and Save/Publish clicks were zero.

Results and screenshots are retained in `%LOCALAPPDATA%\AutoListerRealBatchTest`.
`model-photos-diagnostic.json` contains the upload timing and observed host DOM
for a failure. `result.json` must report `modelPhotos.rerenderVerified: true`
before treating native ordering as verified. An authentication gate is recorded
as a blocker, never as a pass.

## Seller batch with model photos

With live testing approved, set `AUTOLISTER_LIVE_SELLER_BATCH` to `nl` or
`pl`, and `AUTOLISTER_SELLER_FIXTURES` to a Windows directory containing
`01.jpg`, `02.jpg`, `03.jpg`, `04.webp`, `05.jpg`, `06.jpg`, `07.jpg`
and `08.webp`. Use the normal launcher with the dedicated account signed
in and its model enabled. Each group uses four photos. The runner spends
two listing credits by default and adds one front photo per eligible item.
It checks that originals stay first in their existing order, then checks
distinct native uploads and HTTP responses.
It does not save or publish. Use the local batch-photo-receipts tests for
failure cases, permanent local previews and overlapping model work.

Only with approval for the additional credits, set `AUTOLISTER_SELLER_BATCH_BACK=1`
to check both views. Supply a clear front and back for every item. The runner
checks that Back starts off and verifies the estimate before Generate. Budget
up to four credits for two items or six for three. Keep the same setting for
Resume. A skipped Back returns its extra credit and leaves the two-view QA
check incomplete.

For three real credits with Back off, also set `AUTOLISTER_THREE_EDITS=1`. Supply approved
QA JPEGs numbered 01 through 09 and 13 through 15. Use 01 to 04 for the
control, 05 to 08 for the corrected group, 09 for a deliberately misplaced
photo to discard and 13 to 15 for the last item. The runner ungroups and
corrects the second item, clears and reselects the third, and checks for
zero native photo uploads before Generate. Review the printed descriptions
and the three final grid screenshots in the fixture directory for item
identity, the requested views and exclusion of the discarded photo.

### Three items from the phone uploader

Set `AUTOLISTER_PHONE_BATCH_17=1` instead of the edits option and supply
51 approved QA JPEGs named `01.jpg` through `51.jpg`. Group them by item in
order. Use the same seller launcher with a signed-in market (`nl`, `pl`, or
`uk`). The phone browser opens the production QR destination in a separate
Chrome session with Pixel 7 emulation. This exercises the live mobile page
and transfer. It does not check a physical device or its camera.

With Back off the test spends three credits. It requires three sets of 17
distinct accepted photo IDs, text, one model preview per item and 18
accepted photos per final grid. With Back selected, expect two previews
and 19 photos per grid. Inspect each grid for the correct item and views
with the 17 originals still in order. Check production batch completion and pause counts separately.
Review the upload start times per item. Expect five groups of three and
a final pair, with about a second or longer between selections. The
reported spans measure first to last request start on Vinted.
Never use seller images or submit a listing.

If a live QA batch stops, keep its result. Once the host
allows uploads again, set `AUTOLISTER_RESUME_PHONE_BATCH` to that exact
QA batch ID to test the remaining items through Resume. Record this as recovery
and report it separately from an uninterrupted full run.
