/**
 * Unit checks for shortcut matching + remapping (mirrors packages/web/src/shortcuts.ts).
 *   node packages/web/scripts/test-shortcuts.mjs
 */
import assert from "node:assert/strict";

const SHORTCUT_ACTION_ORDER = [
  "play",
  "follow",
  "zoomOut",
  "zoomIn",
  "snap",
  "home",
  "click",
  "placeCue",
  "setLoopIn",
  "setLoopOut",
  "toggleLoop",
  "help",
];

const DEFAULT_SHORTCUT_BINDINGS = {
  play: { code: "Space", key: " " },
  follow: { code: "KeyF", key: "f" },
  zoomOut: { code: "KeyG", key: "g" },
  zoomIn: { code: "KeyH", key: "h" },
  snap: { code: "KeyS", key: "s" },
  home: { code: "KeyJ", key: "j" },
  click: { code: "KeyC", key: "c" },
  placeCue: { code: "KeyN", key: "n" },
  setLoopIn: { code: "KeyI", key: "i" },
  setLoopOut: { code: "KeyO", key: "o" },
  toggleLoop: { code: "KeyL", key: "l" },
  help: { code: "Slash", key: "?", shift: true },
};

const SHORTCUT_STORAGE_KEY = "cuedesigner.shortcutBindings";

function normalizeKeyChar(raw) {
  if (raw === " " || raw.toLowerCase() === "spacebar") return " ";
  if (raw.length === 1) return raw === "?" ? "?" : raw.toLowerCase();
  return raw.toLowerCase();
}

function bindingEquals(a, b) {
  return (
    a.code === b.code &&
    normalizeKeyChar(a.key) === normalizeKeyChar(b.key) &&
    Boolean(a.shift) === Boolean(b.shift)
  );
}

function formatBindingLabel(binding) {
  if (
    binding.code === "Space" ||
    binding.key === " " ||
    binding.key === "spacebar"
  ) {
    return "Space";
  }
  if (binding.code === "Slash" && binding.shift) return "?";
  if (binding.key === "?") return "?";
  if (binding.key.length === 1) return binding.key.toUpperCase();
  if (binding.code.startsWith("Key") && binding.code.length === 4) {
    return binding.code.slice(3);
  }
  return binding.key || binding.code;
}

function cloneBindings(src) {
  const out = {};
  for (const action of SHORTCUT_ACTION_ORDER) {
    const b = src[action];
    out[action] = {
      code: b.code,
      key: b.key,
      ...(b.shift ? { shift: true } : {}),
    };
  }
  return out;
}

function findBindingConflict(bindings, candidate, except) {
  for (const action of SHORTCUT_ACTION_ORDER) {
    if (action === except) continue;
    if (bindingEquals(bindings[action], candidate)) return action;
  }
  return null;
}

function assignShortcutBinding(bindings, action, binding) {
  const next = cloneBindings(bindings);
  const normalized = {
    code: binding.code,
    key: normalizeKeyChar(binding.key),
    ...(binding.shift ? { shift: true } : {}),
  };
  const conflict = findBindingConflict(next, normalized, action);
  const previous = next[action];
  next[action] = normalized;
  if (conflict) next[conflict] = previous;
  return next;
}

function eventMatchesBinding(e, binding) {
  const code = e.code ?? "";
  const keyRaw = e.key ?? "";
  const key =
    keyRaw.length === 1 || keyRaw.toLowerCase() === "spacebar"
      ? normalizeKeyChar(keyRaw)
      : "";
  const codeMatch = Boolean(code) && code === binding.code;
  const keyMatch =
    Boolean(key) &&
    (key === normalizeKeyChar(binding.key) ||
      (binding.code === "Space" && (key === " " || key === "spacebar")));
  if (!codeMatch && !keyMatch) return false;
  if (binding.shift) {
    if (key === "?") return true;
    return Boolean(e.shiftKey);
  }
  return true;
}

function matchTransportShortcut(e, bindings = DEFAULT_SHORTCUT_BINDINGS) {
  if (e.ctrlKey || e.metaKey) return null;
  if (e.repeat) return null;
  if (eventMatchesBinding(e, bindings.placeCue)) return "placeCue";
  if (e.altKey) return null;
  for (const action of SHORTCUT_ACTION_ORDER) {
    if (action === "placeCue") continue;
    if (eventMatchesBinding(e, bindings[action])) return action;
  }
  return null;
}

function bridgedLetterBindings(bindings) {
  const out = [];
  for (const action of SHORTCUT_ACTION_ORDER) {
    const b = bindings[action];
    if (b.shift) continue;
    if (!(b.code.startsWith("Key") || /^[a-z]$/i.test(b.key))) continue;
    out.push({ action, code: b.code, key: normalizeKeyChar(b.key) });
  }
  return out;
}

function normalizeBindings(raw) {
  const base = cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
  if (!raw || typeof raw !== "object") return base;
  for (const action of SHORTCUT_ACTION_ORDER) {
    const candidate = raw[action];
    if (
      !candidate ||
      typeof candidate.code !== "string" ||
      typeof candidate.key !== "string"
    ) {
      continue;
    }
    base[action] = {
      code: candidate.code,
      key: normalizeKeyChar(candidate.key),
      ...(candidate.shift ? { shift: true } : {}),
    };
  }
  return base;
}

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

function loadShortcutBindings(storage) {
  if (!storage) return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
  try {
    const raw = storage.getItem(SHORTCUT_STORAGE_KEY);
    if (!raw) return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
    return normalizeBindings(JSON.parse(raw));
  } catch {
    return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
  }
}

function saveShortcutBindings(bindings, storage) {
  if (!storage) return;
  const isDefault = SHORTCUT_ACTION_ORDER.every((action) =>
    bindingEquals(bindings[action], DEFAULT_SHORTCUT_BINDINGS[action]),
  );
  if (isDefault) {
    storage.removeItem(SHORTCUT_STORAGE_KEY);
    return;
  }
  const payload = {};
  for (const action of SHORTCUT_ACTION_ORDER) payload[action] = bindings[action];
  storage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(payload));
}

// ——— default matching (current behavior) ———
assert.equal(matchTransportShortcut({ code: "KeyC" }), "click");
assert.equal(matchTransportShortcut({ key: "c" }), "click");
assert.equal(matchTransportShortcut({ key: "C" }), "click");
assert.equal(matchTransportShortcut({ code: "KeyC", metaKey: true }), null);
assert.equal(matchTransportShortcut({ code: "KeyC", ctrlKey: true }), null);
assert.equal(matchTransportShortcut({ code: "KeyC", repeat: true }), null);
assert.equal(matchTransportShortcut({ code: "KeyS" }), "snap");
assert.equal(matchTransportShortcut({ code: "Space" }), "play");
assert.equal(matchTransportShortcut({ code: "KeyN" }), "placeCue");
assert.equal(matchTransportShortcut({ key: "n" }), "placeCue");
assert.equal(matchTransportShortcut({ code: "KeyN", altKey: true }), "placeCue");
assert.equal(matchTransportShortcut({ code: "KeyC", altKey: true }), null);
assert.equal(matchTransportShortcut({ code: "KeyN", metaKey: true }), null);
assert.equal(matchTransportShortcut({ code: "KeyI" }), "setLoopIn");
assert.equal(matchTransportShortcut({ code: "KeyO" }), "setLoopOut");
assert.equal(matchTransportShortcut({ code: "KeyL" }), "toggleLoop");
assert.equal(matchTransportShortcut({ key: "i" }), "setLoopIn");
assert.equal(matchTransportShortcut({ code: "KeyL", altKey: true }), null);
assert.equal(matchTransportShortcut({ code: "KeyI", metaKey: true }), null);
assert.equal(
  matchTransportShortcut({ code: "Slash", key: "?", shiftKey: true }),
  "help",
);
assert.equal(matchTransportShortcut({ key: "?" }), "help");
assert.equal(matchTransportShortcut({ code: "KeyF" }), "follow");
assert.equal(matchTransportShortcut({ code: "KeyG" }), "zoomOut");
assert.equal(matchTransportShortcut({ code: "KeyH" }), "zoomIn");
assert.equal(matchTransportShortcut({ code: "KeyJ" }), "home");

// ——— remapping ———
const remapped = assignShortcutBinding(
  DEFAULT_SHORTCUT_BINDINGS,
  "click",
  { code: "KeyK", key: "k" },
);
assert.equal(matchTransportShortcut({ code: "KeyK" }, remapped), "click");
assert.equal(matchTransportShortcut({ code: "KeyC" }, remapped), null);
assert.equal(formatBindingLabel(remapped.click), "K");

// Swap on conflict: assign play → C (was click); click gets Space.
const swapped = assignShortcutBinding(DEFAULT_SHORTCUT_BINDINGS, "play", {
  code: "KeyC",
  key: "c",
});
assert.equal(matchTransportShortcut({ code: "KeyC" }, swapped), "play");
assert.equal(matchTransportShortcut({ code: "Space" }, swapped), "click");

// placeCue remap keeps Alt free placement match
const placeRemap = assignShortcutBinding(DEFAULT_SHORTCUT_BINDINGS, "placeCue", {
  code: "KeyM",
  key: "m",
});
assert.equal(
  matchTransportShortcut({ code: "KeyM", altKey: true }, placeRemap),
  "placeCue",
);
assert.equal(matchTransportShortcut({ code: "KeyN" }, placeRemap), null);

// ——— persistence ———
const storage = createMemoryStorage();
const custom = assignShortcutBinding(DEFAULT_SHORTCUT_BINDINGS, "follow", {
  code: "KeyZ",
  key: "z",
});
saveShortcutBindings(custom, storage);
const loaded = loadShortcutBindings(storage);
assert.equal(matchTransportShortcut({ code: "KeyZ" }, loaded), "follow");
assert.equal(matchTransportShortcut({ code: "KeyF" }, loaded), null);

saveShortcutBindings(cloneBindings(DEFAULT_SHORTCUT_BINDINGS), storage);
assert.equal(storage.getItem(SHORTCUT_STORAGE_KEY), null);

const partial = loadShortcutBindings(
  createMemoryStorage({
    [SHORTCUT_STORAGE_KEY]: JSON.stringify({
      click: { code: "KeyX", key: "x" },
    }),
  }),
);
assert.equal(matchTransportShortcut({ code: "KeyX" }, partial), "click");
assert.equal(matchTransportShortcut({ code: "Space" }, partial), "play");

// ——— Electron bridge letter list ———
const bridged = bridgedLetterBindings(remapped);
assert.ok(bridged.some((b) => b.action === "click" && b.key === "k"));
assert.ok(!bridged.some((b) => b.action === "click" && b.key === "c"));
assert.ok(bridged.some((b) => b.action === "placeCue" && b.key === "n"));
assert.ok(!bridged.some((b) => b.action === "help"));
assert.ok(!bridged.some((b) => b.action === "play")); // Space not a letter

console.log(
  JSON.stringify({
    ok: true,
    clickViaCode: true,
    clickViaKey: true,
    cmdCIgnored: true,
    placeCueViaN: true,
    altNAllowed: true,
    loopInOutToggle: true,
    helpDefault: true,
    remapClickToK: true,
    conflictSwap: true,
    persistLocal: true,
    resetClearsStorage: true,
    bridgeLetters: true,
  }),
);
