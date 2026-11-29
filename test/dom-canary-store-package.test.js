const assert = require("node:assert/strict");
const { createHash, generateKeyPairSync, sign } = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

function field(number, bytes) {
  const key = number * 8 + 2;
  const encodedKey = key < 128 ? [key] : [key % 128 + 128, Math.floor(key / 128) % 128 + 128, Math.floor(key / 16384)];
  const length = bytes.length;
  const encodedLength = length < 128 ? [length] : [length % 128 + 128, Math.floor(length / 128)];
  return Buffer.concat([Buffer.from([...encodedKey, ...encodedLength]), bytes]);
}

function fixture() {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const key = publicKey.export({ format: "der", type: "spki" });
  const id = createHash("sha256").update(key).digest().subarray(0, 16);
  const extensionId = [...id.toString("hex")].map((digit) => "abcdefghijklmnop"[parseInt(digit, 16)]).join("");
  const signedHeader = field(1, id);
  const archive = Buffer.from("PK\x03\x04fixture archive", "latin1");
  const signedHeaderLength = Buffer.alloc(4);
  signedHeaderLength.writeUInt32LE(signedHeader.length);
  const signature = sign("sha256", Buffer.concat([
    Buffer.from("CRX3 SignedData\0"),
    signedHeaderLength,
    signedHeader,
    archive,
  ]), privateKey);
  const proof = field(3, Buffer.concat([field(1, key), field(2, signature)]));
  const header = Buffer.concat([proof, field(10000, signedHeader)]);
  const prefix = Buffer.alloc(12);
  prefix.write("Cr24");
  prefix.writeUInt32LE(3, 4);
  prefix.writeUInt32LE(header.length, 8);
  return { crx: Buffer.concat([prefix, header, archive]), archive, extensionId };
}

test("accepts the store package only when the archive signature matches the extension ID", async () => {
  const { verifyCrx3 } = await import("../scripts/refresh-dom-canary-package.mjs");
  const { crx, archive, extensionId } = fixture();
  assert.deepEqual(verifyCrx3(crx, extensionId), archive);
  assert.throws(() => verifyCrx3(crx, "a".repeat(32)), /extension ID/);
  const tampered = Buffer.from(crx);
  tampered[tampered.length - 1] ^= 1;
  assert.throws(() => verifyCrx3(tampered, extensionId), /signature/);
  assert.throws(() => verifyCrx3(crx.subarray(0, 14), extensionId), /CRX3/);
});

test("a store refresh failure reports a failed canary before launching the old package", async (t) => {
  const { getConfig, runDomCanary } = await import("../scripts/run-dom-canary.mjs");
  const reports = [];
  let storeRequests = 0;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "autolister-canary-package-fixture-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const profileDir = path.join(root, "Chrome");
  const packageDir = path.join(root, "StoreExtension");
  await fs.mkdir(packageDir);
  const staleManifest = path.join(packageDir, "manifest.json");
  const stalePackage = JSON.stringify({ manifest_version: 3, version: "1.4.27" });
  await fs.writeFile(staleManifest, stalePackage);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.match(String(url), /^(https:\/\/clients2\.google\.com\/|https:\/\/fixture\.example\/)/);
    if (String(url).startsWith("https://clients2.google.com/")) {
      storeRequests++;
      return new Response(null, { status: 503 });
    }
    reports.push(JSON.parse(options.body));
    return new Response(null, { status: 202 });
  });

  const result = await runDomCanary(getConfig({
    DOM_CANARY_SECRET: "fixture",
    DOM_CANARY_PROFILE_DIR: profileDir,
    DOM_CANARY_EXTENSION_PATH: packageDir,
    DOM_CANARY_STORE_CHROME_VERSION: "151.0.7922.34",
    DOM_CANARY_API_BASE_URL: "https://fixture.example",
  }));

  assert.equal(result.status, "failed");
  assert.equal(result.result.phase, "package_refresh");
  assert.equal(result.result.reason, "package_refresh_failed");
  assert.equal(result.extensionVersion, "");
  assert.match(result.result.error, /HTTP 503/);
  assert.equal(storeRequests, 1);
  assert.equal(await fs.readFile(staleManifest, "utf8"), stalePackage);
  await assert.rejects(fs.stat(profileDir), { code: "ENOENT" });
  assert.deepEqual(reports, [result]);
});
