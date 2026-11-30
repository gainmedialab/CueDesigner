/**
 * Unit checks for Sections Track visibility preference persistence.
 *   node packages/web/scripts/test-sections-track-prefs.mjs
 */
import assert from "node:assert/strict";

const SECTIONS_TRACK_VISIBLE_STORAGE_KEY = "cuedesigner.sectionsTrackVisible";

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

function loadSectionsTrackVisible(storage) {
  if (!storage) return false;
  try {
    return storage.getItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function saveSectionsTrackVisible(visible, storage) {
  if (!storage) return;
  try {
    if (visible) {
      storage.setItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY, "true");
    } else {
      storage.removeItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY);
    }
  } catch {
    // storage optional
  }
}

const storage = createMemoryStorage();
assert.equal(loadSectionsTrackVisible(storage), false);

saveSectionsTrackVisible(true, storage);
assert.equal(storage.getItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY), "true");
assert.equal(loadSectionsTrackVisible(storage), true);

saveSectionsTrackVisible(false, storage);
assert.equal(storage.getItem(SECTIONS_TRACK_VISIBLE_STORAGE_KEY), null);
assert.equal(loadSectionsTrackVisible(storage), false);

assert.equal(loadSectionsTrackVisible(null), false);
saveSectionsTrackVisible(true, null);

assert.equal(
  loadSectionsTrackVisible(
    createMemoryStorage({ [SECTIONS_TRACK_VISIBLE_STORAGE_KEY]: "bogus" }),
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
