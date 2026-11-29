/**
 * Unit checks for Tempo Track visibility preference persistence.
 *   node packages/web/scripts/test-tempo-track-prefs.mjs
 */
import assert from "node:assert/strict";

const TEMPO_TRACK_VISIBLE_STORAGE_KEY = "cuedesigner.tempoTrackVisible";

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

function loadTempoTrackVisible(storage) {
  if (!storage) return false;
  try {
    return storage.getItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function saveTempoTrackVisible(visible, storage) {
  if (!storage) return;
  try {
    if (visible) {
      storage.setItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY, "true");
    } else {
      storage.removeItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY);
    }
  } catch {
    // storage optional
  }
}

const storage = createMemoryStorage();
assert.equal(loadTempoTrackVisible(storage), false);

saveTempoTrackVisible(true, storage);
assert.equal(storage.getItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY), "true");
assert.equal(loadTempoTrackVisible(storage), true);

saveTempoTrackVisible(false, storage);
assert.equal(storage.getItem(TEMPO_TRACK_VISIBLE_STORAGE_KEY), null);
assert.equal(loadTempoTrackVisible(storage), false);

assert.equal(loadTempoTrackVisible(null), false);
saveTempoTrackVisible(true, null);

assert.equal(
  loadTempoTrackVisible(
    createMemoryStorage({ [TEMPO_TRACK_VISIBLE_STORAGE_KEY]: "bogus" }),
  ),
  false,
);

console.log(
  JSON.stringify({
    ok: true,
    defaultHidden: true,
    persistsShown: true,
    clearsWhenHidden: true,
    nullStorageSafe: true,
  }),
);
