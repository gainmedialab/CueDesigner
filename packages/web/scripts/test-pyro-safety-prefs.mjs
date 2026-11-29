/**
 * Unit checks for per-user pyro/SFX export acknowledgement prefs.
 *   node packages/web/scripts/test-pyro-safety-prefs.mjs
 */
import assert from "node:assert/strict";

const PYRO_ACK_STORAGE_KEY = "cuedesigner.pyroExportAck.v1";

function createMemoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    _map: map,
  };
}

function loadPyroExportAck(storage) {
  if (!storage) return false;
  try {
    return storage.getItem(PYRO_ACK_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function savePyroExportAck(acknowledged, storage) {
  if (!storage) return;
  try {
    if (acknowledged) {
      storage.setItem(PYRO_ACK_STORAGE_KEY, "true");
    } else {
      storage.removeItem(PYRO_ACK_STORAGE_KEY);
    }
  } catch {
    // storage optional
  }
}

const storage = createMemoryStorage();
assert.equal(loadPyroExportAck(storage), false);

savePyroExportAck(true, storage);
assert.equal(storage.getItem(PYRO_ACK_STORAGE_KEY), "true");
assert.equal(loadPyroExportAck(storage), true);

savePyroExportAck(false, storage);
assert.equal(storage.getItem(PYRO_ACK_STORAGE_KEY), null);
assert.equal(loadPyroExportAck(storage), false);

assert.equal(loadPyroExportAck(null), false);
savePyroExportAck(true, null);

assert.equal(
  loadPyroExportAck(
    createMemoryStorage({ [PYRO_ACK_STORAGE_KEY]: "bogus" }),
  ),
  false,
);

console.log(
  JSON.stringify({
    ok: true,
    defaultFalse: true,
    persistsTrue: true,
    clearsWhenFalse: true,
    nullStorageSafe: true,
  }),
);
