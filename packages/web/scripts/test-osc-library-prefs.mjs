/**
 * Personal OSC library prefs (localStorage hybrid).
 *   node packages/web/scripts/test-osc-library-prefs.mjs
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../../..");

// Load compiled core + prefs via dynamic import of TS transpiled? Prefs is TS —
// test the pure storage helpers by evaluating a minimal mirror.

const store = new Map();
const storage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => {
    store.set(k, String(v));
  },
  removeItem: (k) => {
    store.delete(k);
  },
};

const { normalizeOscLibrary, EMPTY_OSC_LIBRARY, createOscAction, upsertOscAction } =
  await import(
    pathToFileURL(path.join(root, "packages/core/dist/index.js")).href
  );

const KEY = "cuedesigner.oscLibrary.v1";

function load(storageLike) {
  const raw = storageLike.getItem(KEY);
  if (!raw) return EMPTY_OSC_LIBRARY(() => "empty");
  return normalizeOscLibrary(JSON.parse(raw), () => "empty");
}

function save(library, storageLike) {
  storageLike.setItem(KEY, JSON.stringify(normalizeOscLibrary(library, () => library.id)));
}

let lib = EMPTY_OSC_LIBRARY(() => "lib");
lib = upsertOscAction(
  lib,
  createOscAction({
    id: "a1",
    name: "Go",
    address: "/go",
    args: [],
  }),
);
save(lib, storage);
const loaded = load(storage);
assert.equal(loaded.actions.length, 1);
assert.equal(loaded.actions[0].name, "Go");

const { importWingDevicePackIntoLibrary, wingLibraryActionId } = await import(
  pathToFileURL(path.join(root, "packages/core/dist/index.js")).href
);
lib = importWingDevicePackIntoLibrary(lib, () => "t-pack").library;
save(lib, storage);
const withPack = load(storage);
const mute = withPack.actions.find((a) => a.id === wingLibraryActionId("ch.mute"));
assert.ok(mute);
assert.equal(mute.source, "devicePack");
assert.equal(mute.device, "wing");

storage.removeItem(KEY);
assert.equal(load(storage).actions.length, 0);

console.log("test-osc-library-prefs: ok");
