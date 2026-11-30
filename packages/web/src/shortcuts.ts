/** Transport / grid / rehearsal shortcuts shared by App + tests. */

export type ShortcutAction =
  | "play"
  | "follow"
  | "zoomOut"
  | "zoomIn"
  | "snap"
  | "home"
  | "click"
  | "placeCue"
  | "setLoopIn"
  | "setLoopOut"
  | "toggleLoop"
  | "help";

/** @deprecated Prefer ShortcutAction — kept for older call sites / tests. */
export type TransportShortcut = Exclude<ShortcutAction, "help">;

export interface KeyBinding {
  /** Physical key code (e.g. KeyC, Space, Slash). */
  code: string;
  /**
   * Layout-facing key for display / Electron before-input fallback.
   * Single printable chars are lowercased except Space (" ").
   */
  key: string;
  /** When true, require Shift (used for "?" help via Shift+/). */
  shift?: boolean;
}

export type ShortcutBindings = Record<ShortcutAction, KeyBinding>;

export interface ShortcutKeyLike {
  code?: string;
  key?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
}

export const SHORTCUT_STORAGE_KEY = "cuedesigner.shortcutBindings";

export const SHORTCUT_ACTION_LABELS: Record<ShortcutAction, string> = {
  play: "Play / pause",
  follow: "Follow playhead",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
  snap: "Magnetic snap",
  home: "Home (start)",
  click: "Click metronome",
  placeCue: "Cue at playhead",
  setLoopIn: "Loop In (A)",
  setLoopOut: "Loop Out (B)",
  toggleLoop: "Arm loop",
  help: "Shortcut help",
};

/** Display order in Help + Customize panel. */
export const SHORTCUT_ACTION_ORDER: ShortcutAction[] = [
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

/** Defaults match current ShowCueDesigner behavior (pre-customize). */
export const DEFAULT_SHORTCUT_BINDINGS: ShortcutBindings = {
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

const ACTION_SET = new Set<string>(SHORTCUT_ACTION_ORDER);

function normalizeKeyChar(raw: string): string {
  if (raw === " " || raw.toLowerCase() === "spacebar") return " ";
  if (raw.length === 1) {
    // Keep "?" as-is; lowercase letters/digits.
    return raw === "?" ? "?" : raw.toLowerCase();
  }
  return raw.toLowerCase();
}

export function bindingEquals(a: KeyBinding, b: KeyBinding): boolean {
  return (
    a.code === b.code &&
    normalizeKeyChar(a.key) === normalizeKeyChar(b.key) &&
    Boolean(a.shift) === Boolean(b.shift)
  );
}

/** Human-readable key label for kbd / hints (Space, C, ?, …). */
export function formatBindingLabel(binding: KeyBinding): string {
  if (binding.code === "Space" || binding.key === " " || binding.key === "spacebar") {
    return "Space";
  }
  if (binding.code === "Slash" && binding.shift) return "?";
  if (binding.key === "?") return "?";
  if (binding.key.length === 1) return binding.key.toUpperCase();
  if (binding.code.startsWith("Key") && binding.code.length === 4) {
    return binding.code.slice(3);
  }
  if (binding.code.startsWith("Digit") && binding.code.length === 6) {
    return binding.code.slice(5);
  }
  return binding.key || binding.code;
}

export function cloneBindings(src: ShortcutBindings): ShortcutBindings {
  const out = {} as ShortcutBindings;
  for (const action of SHORTCUT_ACTION_ORDER) {
    const b = src[action];
    out[action] = { code: b.code, key: b.key, ...(b.shift ? { shift: true } : {}) };
  }
  return out;
}

export function bindingsAreDefault(bindings: ShortcutBindings): boolean {
  return SHORTCUT_ACTION_ORDER.every((action) =>
    bindingEquals(bindings[action], DEFAULT_SHORTCUT_BINDINGS[action]),
  );
}

function isKeyBinding(value: unknown): value is KeyBinding {
  if (!value || typeof value !== "object") return false;
  const obj = value as { code?: unknown; key?: unknown; shift?: unknown };
  return (
    typeof obj.code === "string" &&
    obj.code.length > 0 &&
    typeof obj.key === "string" &&
    (obj.shift === undefined || typeof obj.shift === "boolean")
  );
}

/** Merge stored partial map onto defaults; drop unknown actions. */
export function normalizeBindings(
  raw: unknown,
): ShortcutBindings {
  const base = cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
  if (!raw || typeof raw !== "object") return base;
  const src = raw as Record<string, unknown>;
  for (const action of SHORTCUT_ACTION_ORDER) {
    const candidate = src[action];
    if (!isKeyBinding(candidate)) continue;
    base[action] = {
      code: candidate.code,
      key: normalizeKeyChar(candidate.key),
      ...(candidate.shift ? { shift: true } : {}),
    };
  }
  return base;
}

export function loadShortcutBindings(
  storage: Pick<Storage, "getItem"> | null | undefined = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): ShortcutBindings {
  if (!storage) return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
  try {
    const raw = storage.getItem(SHORTCUT_STORAGE_KEY);
    if (!raw) return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
    return normalizeBindings(JSON.parse(raw) as unknown);
  } catch {
    return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
  }
}

export function saveShortcutBindings(
  bindings: ShortcutBindings,
  storage: Pick<Storage, "setItem" | "removeItem"> | null | undefined = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): void {
  if (!storage) return;
  try {
    if (bindingsAreDefault(bindings)) {
      storage.removeItem(SHORTCUT_STORAGE_KEY);
      return;
    }
    const payload: Record<string, KeyBinding> = {};
    for (const action of SHORTCUT_ACTION_ORDER) {
      payload[action] = bindings[action];
    }
    storage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Quota / private mode — keep in-memory bindings only.
  }
}

/** Find which action already owns this binding (excluding `except`). */
export function findBindingConflict(
  bindings: ShortcutBindings,
  candidate: KeyBinding,
  except?: ShortcutAction,
): ShortcutAction | null {
  for (const action of SHORTCUT_ACTION_ORDER) {
    if (action === except) continue;
    if (bindingEquals(bindings[action], candidate)) return action;
  }
  return null;
}

/**
 * Assign `binding` to `action`. If another action owns it, swap keys
 * (so every action always has exactly one binding).
 */
export function assignShortcutBinding(
  bindings: ShortcutBindings,
  action: ShortcutAction,
  binding: KeyBinding,
): ShortcutBindings {
  const next = cloneBindings(bindings);
  const normalized: KeyBinding = {
    code: binding.code,
    key: normalizeKeyChar(binding.key),
    ...(binding.shift ? { shift: true } : {}),
  };
  const conflict = findBindingConflict(next, normalized, action);
  const previous = next[action];
  next[action] = normalized;
  if (conflict) {
    next[conflict] = previous;
  }
  return next;
}

export function resetShortcutBindings(): ShortcutBindings {
  return cloneBindings(DEFAULT_SHORTCUT_BINDINGS);
}

function eventMatchesBinding(e: ShortcutKeyLike, binding: KeyBinding): boolean {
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
    // "?" may arrive as key "?" with or without shiftKey depending on layout.
    if (key === "?") return true;
    return Boolean(e.shiftKey);
  }
  // Non-shift bindings: allow either shift state for letters (Caps), but
  // reject when the event is clearly a shifted punctuation chord for help.
  return true;
}

/**
 * Map a key event to a shortcut action using the active binding table.
 * Prefers `code` (physical), falls back to `key` (layout / Electron before-input).
 * Ignores Ctrl/⌘ chords (Electron Edit menu owns ⌘C copy).
 * Alt is ignored except for **placeCue** (free / unsnapped cue).
 */
export function matchTransportShortcut(
  e: ShortcutKeyLike,
  bindings: ShortcutBindings = DEFAULT_SHORTCUT_BINDINGS,
): ShortcutAction | null {
  if (e.ctrlKey || e.metaKey) return null;
  if (e.repeat) return null;

  // placeCue allows Alt (bypass snap). Match it before the Alt reject.
  if (eventMatchesBinding(e, bindings.placeCue)) return "placeCue";
  if (e.altKey) return null;

  for (const action of SHORTCUT_ACTION_ORDER) {
    if (action === "placeCue") continue;
    if (eventMatchesBinding(e, bindings[action])) return action;
  }
  return null;
}

/**
 * Build a KeyBinding from a KeyboardEvent-like object while capturing.
 * Rejects Ctrl/⌘ chords and bare modifier keys.
 */
export function keyBindingFromEvent(e: ShortcutKeyLike): KeyBinding | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.repeat) return null;
  const code = e.code ?? "";
  if (!code || code.startsWith("Meta") || code.startsWith("Control") ||
      code.startsWith("Alt") || code.startsWith("Shift")) {
    return null;
  }
  const keyRaw = e.key ?? "";
  if (code === "Space" || keyRaw === " " || keyRaw.toLowerCase() === "spacebar") {
    return { code: "Space", key: " " };
  }
  if (keyRaw === "?" || (code === "Slash" && e.shiftKey)) {
    return { code: "Slash", key: "?", shift: true };
  }
  if (keyRaw.length === 1) {
    return {
      code: code || `Key${keyRaw.toUpperCase()}`,
      key: normalizeKeyChar(keyRaw),
      ...(e.shiftKey && !/^[a-z0-9]$/i.test(keyRaw) ? { shift: true } : {}),
    };
  }
  // Fallback for keys without a single-char `key` (rare).
  if (code.startsWith("Key") && code.length === 4) {
    return { code, key: code.slice(3).toLowerCase() };
  }
  if (code.startsWith("Digit") && code.length === 6) {
    return { code, key: code.slice(5) };
  }
  return null;
}

/** Letter-key bindings that Electron should claim via before-input-event. */
export function bridgedLetterBindings(
  bindings: ShortcutBindings,
): Array<{ action: ShortcutAction; code: string; key: string }> {
  const out: Array<{ action: ShortcutAction; code: string; key: string }> = [];
  for (const action of SHORTCUT_ACTION_ORDER) {
    const b = bindings[action];
    if (b.shift) continue;
    if (!(b.code.startsWith("Key") || /^[a-z]$/i.test(b.key))) continue;
    out.push({ action, code: b.code, key: normalizeKeyChar(b.key) });
  }
  return out;
}

export function isShortcutAction(value: string): value is ShortcutAction {
  return ACTION_SET.has(value);
}
