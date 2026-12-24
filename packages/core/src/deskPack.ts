/**
 * Desk pack schema — curated console OSC actions (not raw address trees).
 * Packs encode intent → OSC message(s); cue UI picks actions + params.
 */

import type { OscArg, OscMessage } from "./osc.js";
import { normalizeOscAddress } from "./osc.js";
import { cloneCueOsc } from "./oscLibrary.js";
import type { Cue } from "./types.js";

/** Category id — leaf or parent; packs define the browse tree separately. */
export type DeskPackCategory = string;

/** Nested category chip tree for large packs (search remains primary). */
export type DeskPackCategoryNode = {
  id: DeskPackCategory;
  label: string;
  children?: readonly DeskPackCategoryNode[];
};

export type DeskPackParamKind = "int" | "float" | "enum" | "bool";

export type DeskPackParamOption = {
  value: string | number | boolean;
  label: string;
};

export type DeskPackParamDef = {
  id: string;
  label: string;
  kind: DeskPackParamKind;
  min?: number;
  max?: number;
  step?: number;
  options?: DeskPackParamOption[];
  default: string | number | boolean;
};

/**
 * How one OSC argument is filled from constants or cue params.
 * Bool mute params expand to int 0/1 when type is `i`.
 */
export type DeskPackArgTemplate =
  | { type: "i" | "f"; from: "const"; value: number }
  | { type: "s"; from: "const"; value: string }
  | { type: "i" | "f" | "s"; from: "param"; param: string }
  | { type: "T" | "F" | "N" };

export type DeskPackMessageTemplate = {
  /** OSC address; `{paramId}` placeholders substituted from params. */
  address: string;
  args?: DeskPackArgTemplate[];
};

export type DeskPackAction = {
  id: string;
  label: string;
  /** Leaf (or flat) category id from the pack category tree. */
  category: DeskPackCategory;
  /** Extra search tokens (action id / label always searched). */
  keywords?: string[];
  params: DeskPackParamDef[];
  messages: DeskPackMessageTemplate[];
};

export type DeskPack = {
  id: string;
  label: string;
  /** Short firmware / protocol hint shown in UI. */
  firmwareHint: string;
  defaultPort: number;
  /** Browse tree for the picker; omit only for tiny packs. */
  categories?: readonly DeskPackCategoryNode[];
  actions: DeskPackAction[];
};

export type ConsoleActionParams = Record<string, string | number | boolean>;

/** One row in a cue's ordered console action list. */
export type ConsoleCueAction = {
  /** Stable row id (reorder / edit). */
  id: string;
  /** Pack action id. */
  actionId: string;
  params: ConsoleActionParams;
};

export type CueConsole = {
  packId: string;
  actions: ConsoleCueAction[];
};

export type ConsoleDeskKind = "none" | "wing";

/** Project-level desk target (persisted with the show). */
export type ConsoleTarget = {
  kind: ConsoleDeskKind;
  host: string;
  port: number;
  /** Encode + log OSC without UDP send. */
  dryRun: boolean;
};

// ── Project console target (Wing / none) ─────────────────────────────
export const WING_OSC_DEFAULT_PORT = 2223;

export const DEFAULT_CONSOLE_TARGET: ConsoleTarget = {
  kind: "none",
  host: "127.0.0.1",
  port: WING_OSC_DEFAULT_PORT,
  dryRun: true,
};

export function clampConsolePort(
  port: number,
  fallback: number = WING_OSC_DEFAULT_PORT,
): number {
  if (!Number.isFinite(port)) return fallback;
  const n = Math.trunc(port);
  if (n < 1 || n > 65535) return fallback;
  return n;
}

export function normalizeConsoleTarget(raw: unknown): ConsoleTarget {
  const d = DEFAULT_CONSOLE_TARGET;
  if (!raw || typeof raw !== "object") return { ...d };
  const o = raw as Record<string, unknown>;
  const kind: ConsoleDeskKind = o.kind === "wing" ? "wing" : "none";
  const host =
    typeof o.host === "string" && o.host.trim() ? o.host.trim() : d.host;
  const port = clampConsolePort(
    typeof o.port === "number" ? o.port : Number(o.port),
    kind === "wing" ? WING_OSC_DEFAULT_PORT : d.port,
  );
  const dryRun = typeof o.dryRun === "boolean" ? o.dryRun : d.dryRun;
  return { kind, host, port, dryRun };
}

export function cloneCueConsole(console: CueConsole): CueConsole {
  return {
    packId: console.packId,
    actions: console.actions.map((a) => ({
      id: a.id,
      actionId: a.actionId,
      params: { ...a.params },
    })),
  };
}

/** Merge fields + console + library OSC onto a createCue draft when copying. */
export function withCopiedCueExtras(
  draft: Omit<Cue, "ordinalGlobal">,
  source: Cue,
): Omit<Cue, "ordinalGlobal"> {
  let out = draft;
  if (source.fields) out = { ...out, fields: { ...source.fields } };
  if (source.console) out = { ...out, console: cloneCueConsole(source.console) };
  if (source.osc) out = { ...out, osc: cloneCueOsc(source.osc) };
  return out;
}

// ── Action params + numeric draft parsing (inspector text fields) ────
export function findDeskPackAction(
  pack: DeskPack,
  actionId: string,
): DeskPackAction | undefined {
  return pack.actions.find((a) => a.id === actionId);
}

export function defaultParamsForAction(
  action: DeskPackAction,
): ConsoleActionParams {
  const params: ConsoleActionParams = {};
  for (const p of action.params) {
    params[p.id] = p.default;
  }
  return params;
}

/**
 * Allow empty / `-` / `.` / `-1.` style drafts while typing numeric desk params
 * (inspector uses text inputs; commit on blur/Enter).
 */
export function isConsoleNumericDraft(
  raw: string,
  kind: "int" | "float",
): boolean {
  if (raw === "" || raw === "-" || raw === "+") return true;
  if (kind === "float") {
    if (raw === "." || raw === "-." || raw === "+.") return true;
    return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw);
  }
  return /^[+-]?\d+$/.test(raw);
}

/** Parse + clamp a numeric param draft; empty/incomplete → default. */
export function parseConsoleNumericParam(
  raw: string,
  param: Pick<DeskPackParamDef, "kind" | "min" | "max" | "default">,
): number {
  const fallback =
    typeof param.default === "number" && Number.isFinite(param.default)
      ? param.default
      : 0;
  const trimmed = raw.trim();
  if (
    trimmed === "" ||
    trimmed === "-" ||
    trimmed === "+" ||
    trimmed === "." ||
    trimmed === "-." ||
    trimmed === "+."
  ) {
    return fallback;
  }
  const n =
    param.kind === "int"
      ? Number.parseInt(trimmed, 10)
      : Number.parseFloat(trimmed);
  if (!Number.isFinite(n)) return fallback;
  let out = param.kind === "int" ? Math.trunc(n) : n;
  if (param.min != null && out < param.min) out = param.min;
  if (param.max != null && out > param.max) out = param.max;
  return out;
}

// ── Encode pack action → OSC message(s) ──────────────────────────────
/** Substitute `{param}` tokens in an address template. */
export function fillAddressTemplate(
  template: string,
  params: ConsoleActionParams,
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_m, key: string) => {
    const v = params[key];
    if (v === undefined || v === null) return "";
    return String(v);
  });
}

function coerceNumber(v: string | number | boolean): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function resolveArg(
  tmpl: DeskPackArgTemplate,
  params: ConsoleActionParams,
): OscArg {
  if (tmpl.type === "T" || tmpl.type === "F" || tmpl.type === "N") {
    return { type: tmpl.type };
  }
  if ("from" in tmpl && tmpl.from === "const") {
    if (tmpl.type === "s") return { type: "s", value: tmpl.value };
    if (tmpl.type === "i") return { type: "i", value: Math.trunc(tmpl.value) };
    return { type: "f", value: tmpl.value };
  }
  const paramId = "param" in tmpl ? tmpl.param : "";
  const raw = params[paramId];
  if (tmpl.type === "s") {
    return { type: "s", value: raw == null ? "" : String(raw) };
  }
  const n = coerceNumber(raw ?? 0);
  if (tmpl.type === "i") return { type: "i", value: Math.trunc(n) };
  return { type: "f", value: n };
}

/**
 * Encode one cue action row into OSC message(s) via the pack template.
 * Returns null when the action id is unknown.
 */
export function encodeDeskPackAction(
  pack: DeskPack,
  actionId: string,
  params: ConsoleActionParams,
): OscMessage[] | null {
  const action = findDeskPackAction(pack, actionId);
  if (!action) return null;
  const merged = { ...defaultParamsForAction(action), ...params };
  return action.messages.map((msg) => ({
    address: normalizeOscAddress(fillAddressTemplate(msg.address, merged)),
    args: (msg.args ?? []).map((a) => resolveArg(a, merged)),
  }));
}

export function formatOscMessagePreview(msg: OscMessage): string {
  if (!msg.args.length) return msg.address;
  const tags = msg.args.map((a) => a.type).join("");
  const values = msg.args
    .map((a) => {
      if (a.type === "i" || a.type === "f") return String(a.value);
      if (a.type === "s") return JSON.stringify(a.value);
      return "";
    })
    .filter((v) => v.length > 0);
  return values.length
    ? `${msg.address} ,${tags} ${values.join(" ")}`
    : `${msg.address} ,${tags}`;
}

/** Human-readable one-line summary for a single action row. */
export function summarizeConsoleAction(
  pack: DeskPack | null,
  row: ConsoleCueAction,
): string {
  const action = pack ? findDeskPackAction(pack, row.actionId) : undefined;
  if (!action) return row.actionId;
  const bits: string[] = [action.label];
  for (const p of action.params) {
    const v = row.params[p.id] ?? p.default;
    if (p.kind === "bool" || p.kind === "enum") {
      const opt = p.options?.find((o) => o.value === v);
      bits.push(opt ? opt.label : String(v));
    } else {
      bits.push(`${p.label} ${v}`);
    }
  }
  return bits.join(" · ");
}

/**
 * Cue chip / list summary: `Wing · Snap 12 + 2 more`.
 * Prefers a short first-action hint when available.
 */
export function summarizeCueConsole(
  pack: DeskPack | null,
  cueConsole: CueConsole | undefined,
  deskLabel = "Wing",
): string | null {
  if (!cueConsole || cueConsole.actions.length === 0) return null;
  const n = cueConsole.actions.length;
  const first = cueConsole.actions[0]!;
  const action = pack ? findDeskPackAction(pack, first.actionId) : undefined;
  let head: string;
  if (action?.id === "snap.recall") {
    const idx = first.params.index ?? action.params[0]?.default ?? "?";
    head = `Snap ${idx}`;
  } else if (action) {
    head = action.label;
  } else {
    head = first.actionId;
  }
  if (n === 1) return `${deskLabel} · ${head}`;
  return `${deskLabel} · ${head} + ${n - 1} more`;
}

// ── Category tree helpers (picker chips / search filter) ─────────────
/** Collect this node id plus all descendant ids (for category chip filtering). */
export function collectCategoryIds(
  node: DeskPackCategoryNode,
): Set<DeskPackCategory> {
  const out = new Set<DeskPackCategory>([node.id]);
  for (const child of node.children ?? []) {
    for (const id of collectCategoryIds(child)) out.add(id);
  }
  return out;
}

/** Find a category node (DFS) by id. */
export function findCategoryNode(
  nodes: readonly DeskPackCategoryNode[],
  id: DeskPackCategory,
): DeskPackCategoryNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    const hit = n.children ? findCategoryNode(n.children, id) : undefined;
    if (hit) return hit;
  }
  return undefined;
}

/**
 * Flat fallback chips when a pack has no category tree:
 * unique action.category values in first-seen order.
 */
export function deriveCategoryChips(
  pack: DeskPack,
): DeskPackCategoryNode[] {
  if (pack.categories && pack.categories.length > 0) {
    return [...pack.categories];
  }
  const seen = new Set<string>();
  const chips: DeskPackCategoryNode[] = [];
  for (const a of pack.actions) {
    if (seen.has(a.category)) continue;
    seen.add(a.category);
    chips.push({ id: a.category, label: a.category });
  }
  return chips;
}

export function searchDeskPackActions(
  pack: DeskPack,
  query: string,
  category?: DeskPackCategory | "all",
): DeskPackAction[] {
  const q = query.trim().toLowerCase();
  let allowed: Set<DeskPackCategory> | null = null;
  if (category && category !== "all") {
    const tree = pack.categories ?? deriveCategoryChips(pack);
    const node = findCategoryNode(tree, category);
    allowed = node ? collectCategoryIds(node) : new Set([category]);
  }
  return pack.actions.filter((a) => {
    if (allowed && !allowed.has(a.category)) return false;
    if (!q) return true;
    const hay = [a.id, a.label, a.category, ...(a.keywords ?? [])]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

/** Resolve pack by id from a registry. */
export function getDeskPack(
  packs: readonly DeskPack[],
  packId: string,
): DeskPack | undefined {
  return packs.find((p) => p.id === packId);
}
