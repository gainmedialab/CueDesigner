/**
 * Unit checks for personal cue library localStorage prefs.
 *   node packages/web/scripts/test-cue-library-prefs.mjs
 */
import assert from "node:assert/strict";

const CUE_LIBRARY_STORAGE_KEY = "cuedesigner.cueLibrary.v1";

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

function normalizeCueLibraryStore(raw) {
  if (!raw || typeof raw !== "object") return { version: 1, entries: [] };
  const list = Array.isArray(raw.entries) ? raw.entries : [];
  const entries = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    if (typeof item.id !== "string" || !item.id) continue;
    const name =
      typeof item.name === "string" && item.name.trim()
        ? item.name.trim()
        : null;
    if (!name) continue;
    entries.push({
      id: item.id,
      name,
      label:
        typeof item.label === "string" && item.label.trim()
          ? item.label.trim()
          : name,
      createdAt:
        typeof item.createdAt === "string" ? item.createdAt : "1970-01-01T00:00:00.000Z",
      updatedAt:
        typeof item.updatedAt === "string" ? item.updatedAt : "1970-01-01T00:00:00.000Z",
      ...(item.console && typeof item.console === "object"
        ? { console: item.console }
        : {}),
    });
  }
  return { version: 1, entries };
}

function loadCueLibrary(storage) {
  if (!storage) return { version: 1, entries: [] };
  try {
    const raw = storage.getItem(CUE_LIBRARY_STORAGE_KEY);
    if (!raw) return { version: 1, entries: [] };
    return normalizeCueLibraryStore(JSON.parse(raw));
  } catch {
    return { version: 1, entries: [] };
  }
}

function saveCueLibrary(store, storage) {
  if (!storage) return;
  try {
    const normalized = normalizeCueLibraryStore(store);
    storage.setItem(
      CUE_LIBRARY_STORAGE_KEY,
      JSON.stringify({ version: 1, entries: normalized.entries }),
    );
  } catch {
    // ignore
  }
}

function clearCueLibrary(storage) {
  if (!storage) return;
  try {
    storage.removeItem(CUE_LIBRARY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const storage = createMemoryStorage();
assert.deepEqual(loadCueLibrary(storage), { version: 1, entries: [] });

const store = {
  version: 1,
  entries: [
    {
      id: "e1",
      name: "Snap 12",
      label: "Snap 12",
      createdAt: "t",
      updatedAt: "t",
      console: {
        packId: "wing",
        actions: [{ id: "a", actionId: "snap.recall", params: { index: 12 } }],
      },
    },
  ],
};
saveCueLibrary(store, storage);
assert.equal(storage.getItem(CUE_LIBRARY_STORAGE_KEY) != null, true);
const loaded = loadCueLibrary(storage);
assert.equal(loaded.entries.length, 1);
assert.equal(loaded.entries[0].name, "Snap 12");
assert.equal(loaded.entries[0].console.packId, "wing");

clearCueLibrary(storage);
assert.equal(storage.getItem(CUE_LIBRARY_STORAGE_KEY), null);
assert.deepEqual(loadCueLibrary(null), { version: 1, entries: [] });
saveCueLibrary(store, null);

assert.deepEqual(
  loadCueLibrary(createMemoryStorage({ [CUE_LIBRARY_STORAGE_KEY]: "{not-json" })),
  { version: 1, entries: [] },
);

console.log(
  JSON.stringify({
    ok: true,
    key: CUE_LIBRARY_STORAGE_KEY,
    roundTrip: true,
    nullStorageSafe: true,
    corruptSafe: true,
  }),
);
