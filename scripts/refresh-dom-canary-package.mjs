import { execFile } from "node:child_process";
import { createHash, createPublicKey, verify } from "node:crypto";
import { lstat, mkdtemp, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const extensionId = "mommklhpammnlojjobejddmidmdcalcl";
const updateService = "https://clients2.google.com/service/update2/crx";
const allowedDownloadHosts = new Set(["clients2.google.com", "clients2.googleusercontent.com"]);
const maxDownloadBytes = 16 * 1024 * 1024;
const extract = promisify(execFile);

function fields(buffer) {
  const entries = [];
  let position = 0;
  const readVarint = () => {
    let value = 0;
    for (let shift = 0; shift <= 28 && position < buffer.length; shift += 7) {
      const byte = buffer[position++];
      value += (byte & 0x7f) * 2 ** shift;
      if (byte < 128) return value;
    }
    throw new Error("Invalid CRX3 header varint");
  };
  while (position < buffer.length) {
    const tag = readVarint();
    const number = Math.floor(tag / 8);
    if (!number || tag % 8 !== 2) throw new Error("Invalid CRX3 header field");
    const length = readVarint();
    const end = position + length;
    if (end > buffer.length) throw new Error("Truncated CRX3 header field");
    entries.push([number, buffer.subarray(position, end)]);
    position = end;
  }
  return entries;
}

function first(entries, key) {
  return entries.find(([number]) => number === key)?.[1];
}

export function verifyCrx3(crx, expectedId = extensionId) {
  if (crx.length < 16 || crx.toString("ascii", 0, 4) !== "Cr24" || crx.readUInt32LE(4) !== 3)
    throw new Error("Expected a CRX3 package");
  const archiveStart = 12 + crx.readUInt32LE(8);
  if (archiveStart + 4 > crx.length || crx.readUInt32LE(archiveStart) !== 0x04034b50)
    throw new Error("Invalid CRX3 archive offset");

  const header = fields(crx.subarray(12, archiveStart));
  const signedHeader = first(header, 10000);
  const id = signedHeader && first(fields(signedHeader), 1);
  const idString = id && [...id.toString("hex")].map((hex) => "abcdefghijklmnop"[parseInt(hex, 16)]).join("");
  if (id?.length !== 16 || idString !== expectedId)
    throw new Error("CRX3 extension ID does not match AutoLister");

  const archive = crx.subarray(archiveStart);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(signedHeader.length);
  const signed = Buffer.concat([Buffer.from("CRX3 SignedData\0"), length, signedHeader, archive]);
  for (const [algorithm, value] of header) {
    if (algorithm !== 2 && algorithm !== 3) continue;
    const proof = fields(value);
    const key = first(proof, 1);
    const signature = first(proof, 2);
    if (!key || !signature || !createHash("sha256").update(key).digest().subarray(0, 16).equals(id)) continue;
    const publicKey = createPublicKey({ key, type: "spki", format: "der" });
    if (publicKey.asymmetricKeyType === (algorithm === 2 ? "rsa" : "ec") &&
        verify("sha256", signed, publicKey, signature)) return archive;
  }
  throw new Error("CRX3 developer signature verification failed");
}

async function download(chromeVersion) {
  if (!/^\d+(\.\d+){3}$/.test(chromeVersion)) throw new Error("Invalid canary Chrome version");
  let url = new URL(updateService);
  url.search = new URLSearchParams({
    response: "redirect",
    prodversion: chromeVersion,
    acceptformat: "crx3",
    x: `id=${extensionId}&uc`,
  });
  const signal = AbortSignal.timeout(35_000);
  for (let redirects = 0; redirects < 4; redirects++) {
    if (url.protocol !== "https:" || url.port || url.username || url.password || !allowedDownloadHosts.has(url.hostname))
      throw new Error("Unexpected Chrome Web Store download host");
    const response = await fetch(url, { redirect: "manual", signal, cache: "no-store" });
    if (response.status >= 300 && response.status < 400 && response.headers.has("location")) {
      await response.body?.cancel();
      url = new URL(response.headers.get("location"), url);
      continue;
    }
    if (response.status !== 200 || !response.body) {
      await response.body?.cancel();
      throw new Error(`Chrome Web Store download returned HTTP ${response.status}`);
    }
    const chunks = [];
    let bytes = 0;
    for await (const chunk of response.body) {
      bytes += chunk.length;
      if (bytes > maxDownloadBytes) throw new Error("Chrome Web Store package exceeds size limit");
      chunks.push(chunk);
    }
    return Buffer.concat(chunks, bytes);
  }
  throw new Error("Chrome Web Store redirected too many times");
}

export async function refreshStoreExtension(chromeVersion, extensionPath) {
  const target = path.resolve(extensionPath);
  if (path.basename(target) !== "StoreExtension")
    throw new Error("Expected a dedicated canary StoreExtension directory");
  const parent = path.dirname(target);
  const actualParent = await realpath(parent);
  if (path.relative(actualParent, parent) !== "") throw new Error("Canary directory must not be a link");
  const crx = await download(chromeVersion);
  const archive = verifyCrx3(crx);
  const sha256 = createHash("sha256").update(crx).digest("hex");

  const stage = await mkdtemp(path.join(parent, "store-package-"));
  const zip = path.join(stage, "package.zip");
  const unpacked = path.join(stage, "unpacked");
  const previous = path.join(stage, "previous");
  let keepStage = false;
  try {
    await writeFile(zip, archive, { flag: "wx" });
    await extract("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-Command",
      "Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($env:AUTOLISTER_CANARY_ZIP, $env:AUTOLISTER_CANARY_UNPACKED)",
    ], {
      env: { ...process.env, AUTOLISTER_CANARY_ZIP: zip, AUTOLISTER_CANARY_UNPACKED: unpacked },
      timeout: 25_000,
      windowsHide: true,
    });
    const manifest = JSON.parse(await readFile(path.join(unpacked, "manifest.json"), "utf8"));
    const config = await readFile(path.join(unpacked, "canary-config.js"), "utf8");
    if (manifest.manifest_version !== 3 || !/^\d+(\.\d+){2,3}$/.test(manifest.version) ||
        !/enabled:\s*false/.test(config)) throw new Error("Invalid AutoLister Store manifest or canary config");
    // Chrome generates this directory for installed packages. It is reserved
    // when loading the signed package's runtime files as an unpacked extension.
    await rm(path.join(unpacked, "_metadata"), { recursive: true, force: true });

    const existing = await lstat(target).catch((error) => {
      if (error.code !== "ENOENT") throw error;
      return null;
    });
    if (existing && (!existing.isDirectory() || existing.isSymbolicLink()))
      throw new Error("Canary StoreExtension must be a directory owned by the task");
    if (existing) await rename(target, previous);
    try {
      await rename(unpacked, target);
    } catch (error) {
      if (existing) {
        keepStage = true;
        await rename(previous, target);
        keepStage = false;
      }
      throw error;
    }
    return { version: manifest.version, sha256 };
  } finally {
    if (!keepStage) await rm(stage, { recursive: true, force: true });
  }
}
