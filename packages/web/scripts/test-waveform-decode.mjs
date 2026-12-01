/**
 * Guard: waveform decode must not fetch(blob:) under CSP connect-src.
 *   node packages/web/scripts/test-waveform-decode.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const audioSrc = fs.readFileSync(
  path.join(__dirname, "../src/audio.ts"),
  "utf8",
);
const appSrc = fs.readFileSync(
  path.join(__dirname, "../src/App.tsx"),
  "utf8",
);
const htmlSrc = fs.readFileSync(
  path.join(__dirname, "../index.html"),
  "utf8",
);
const cssSrc = fs.readFileSync(
  path.join(__dirname, "../src/styles.css"),
  "utf8",
);
const electronMain = fs.readFileSync(
  path.join(__dirname, "../../electron/src/main.ts"),
  "utf8",
);

// loadWaveformData reads Blob/ArrayBuffer — never fetch(objectUrl).
assert.match(audioSrc, /source:\s*Blob\s*\|\s*ArrayBuffer/);
assert.match(audioSrc, /source\.arrayBuffer\(\)/);
assert.doesNotMatch(
  audioSrc,
  /loadWaveformData[\s\S]*?fetch\(/,
  "loadWaveformData must not fetch (CSP blocks blob: under connect-src)",
);

// App passes the media Blob into decode (same bytes as playback).
assert.match(appSrc, /loadWaveformData\(blob\)/);
assert.doesNotMatch(appSrc, /loadWaveformData\(objectUrl\)/);

// Defense in depth: connect-src allows blob: (media-src already did).
assert.match(htmlSrc, /connect-src 'self' blob:/);
assert.match(electronMain, /connect-src 'self' blob:/);

// Dark show-floor: keep waveform opacity high enough to read.
assert.match(cssSrc, /\.waveform\s*\{[^}]*opacity:\s*0\.55/s);

console.log("test-waveform-decode: ok");
