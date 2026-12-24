/**
 * Machine audio I/O prefs contract (localStorage + normalize).
 *   node packages/web/scripts/test-audio-io-prefs.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  defaultAudioIoMachinePrefs,
  normalizeAudioIoMachinePrefs,
} from "../../core/dist/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prefsSrc = fs.readFileSync(
  path.join(__dirname, "../src/audioIoPrefs.ts"),
  "utf8",
);
assert.match(prefsSrc, /cuedesigner\.audioIo\.v1/);
assert.match(prefsSrc, /getAudioIoPrefs/);
assert.match(prefsSrc, /setAudioIoPrefs/);
assert.match(prefsSrc, /loadAudioIoPrefsSync/);

const store = new Map();
const storage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => {
    store.set(k, String(v));
  },
};

const KEY = "cuedesigner.audioIo.v1";
assert.equal(storage.getItem(KEY), null);
const empty = defaultAudioIoMachinePrefs();
assert.equal(empty.slots.ltcIn.deviceId, "");

const saved = normalizeAudioIoMachinePrefs({
  slots: {
    ltcIn: { deviceId: "in-a", latencyMs: 4 },
    playOut: { deviceId: "play-a", latencyMs: 9 },
  },
});
storage.setItem(KEY, JSON.stringify(saved));
const loaded = normalizeAudioIoMachinePrefs(JSON.parse(storage.getItem(KEY)));
assert.equal(loaded.slots.ltcIn.deviceId, "in-a");
assert.equal(loaded.slots.playOut.latencyMs, 9);
assert.equal(loaded.slots.playIn.deviceId, "");

console.log("test-audio-io-prefs: ok");
