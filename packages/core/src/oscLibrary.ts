/**
 * Personal OSC action library — reusable outbound recipes (A1–A6).
 *
 * - OscLibrary / OscAction live in Electron userData (web: localStorage).
 * - OscTarget binds live on the project (.socd).
 * - Cue.osc links actionId (+ optional target / arg overrides / pack params / armed).
 * - Break-link stores a detached address+args snapshot on the cue.
 * - Device-pack actions (A6) carry source: "devicePack" and re-encode from the catalog.
 * - Generic JSON/CSV imports (A7) carry source: "imported" and stable `imported:` ids.
 * - B1: cue `osc.armed` and department `oscArmed` skip library OSC / MIDI / DMX / raw only.
 *   Show Mode still allows armed library fire (same operate rule as Wing console).
 * - D1: action.kind osc | midi; MIDI recipes share this library and cue.osc link.
 * - D2/D3: action.kind dmx; thin Pulse / Hold / Clear on the project DMX output.
 * - D4: action.kind raw; exact UDP / TCP bytes to a project RawTarget.
 */

import {
  clampOscPort,
  normalizeOscAddress,
  type OscArg,
  type OscMessage,
} from "./osc.js";
import type { Cue, Department } from "./types.js";
import { departmentLibraryOscArmed } from "./departments.js";
import {
  showModeAllowsLibraryOscFire,
  type AppEditMode,
} from "./showMode.js";
import {
  cloneMidiActionPayload,
  defaultMidiActionPayload,
  encodeMidiActionBytes,
  findMidiTarget,
  formatMidiActionPreview,
  midiActionSearchHaystack,
  normalizeMidiActionPayload,
  type LibraryActionKind,
  type MidiActionPayload,
  type MidiTarget,
} from "./midiLibrary.js";
import {
  cloneDmxActionPayload,
  defaultDmxActionPayload,
  dmxActionSearchHaystack,
  formatDmxActionPreview,
  normalizeDmxActionPayload,
  resolveDmxTrigger,
  type DmxActionPayload,
  type DmxTriggerMode,
} from "./dmxLibrary.js";
import type { NetworkIoBinding } from "./networkTimecode.js";
import {
  encodeRawPayload,
  findRawTarget,
  formatRawActionPreview,
  normalizeRawActionPayload,
  rawActionSearchHaystack,
  type RawActionPayload,
  type RawLibraryFirePlan,
  type RawTarget,
} from "./rawLibrary.js";

export const OSC_LIBRARY_FILE_EXTENSION = ".socdlib";
export const OSC_LIBRARY_KIND = "socdlib" as const;
export const OSC_LIBRARY_VERSION = 1 as const;
export const OSC_DEFAULT_TARGET_PORT = 9001;

export type OscActionSource = "personal" | "devicePack" | "imported";

/** Cue / pack parameter values for catalog-backed library actions. */
export type OscPackParams = Record<string, string | number | boolean>;

/** Reusable outbound OSC, MIDI, DMX, or raw recipe in the personal library. */
export type OscAction = {
  id: string;
  name: string;
  address: string;
  args: OscArg[];
  category?: string;
  notes?: string;
  updatedAt: string;
  /** Absent / "osc" = OSC recipe. "midi" = channel / MSC. "dmx" = thin trigger. "raw" = exact bytes. */
  kind?: LibraryActionKind;
  /** MIDI / MSC payload when kind is midi. */
  midi?: MidiActionPayload;
  /** Thin DMX trigger when kind is dmx. */
  dmx?: DmxActionPayload;
  /** Exact UDP / TCP payload when kind is raw. */
  raw?: RawActionPayload;
  /** Absent / "personal" = user-authored recipe. "imported" = generic JSON/CSV. */
  source?: OscActionSource;
  /** Device id when source is devicePack (A6: "wing"). */
  device?: string;
  /** Catalog action id inside the device pack (e.g. "ch.mute"). */
  packActionId?: string;
  /** Default catalog params used when the cue does not override. */
  packParams?: OscPackParams;
  /**
   * All encoded messages for this recipe (first matches address+args).
   * Used when a catalog action sends more than one OSC message.
   */
  messages?: OscMessage[];
};

/** Project-bound UDP destination for library actions. */
export type OscTarget = {
  id: string;
  name: string;
  host: string;
  port: number;
  /** Encode + log without UDP send. */
  dryRun: boolean;
};

/** Personal device library (not embedded in .socd by default). */
export type OscLibrary = {
  version: typeof OSC_LIBRARY_VERSION;
  id: string;
  name: string;
  actions: OscAction[];
  updatedAt: string;
};

/** Frozen snapshot when the cue breaks its library link. */
export type CueOscDetached = {
  name: string;
  address: string;
  args: OscArg[];
  /** Remaining messages when the recipe fires more than one OSC packet. */
  messages?: OscMessage[];
  kind?: LibraryActionKind;
  midi?: MidiActionPayload;
  dmx?: DmxActionPayload;
  raw?: RawActionPayload;
};

/**
 * Per-cue library OSC binding.
 * Linked: resolve `actionId` from the personal library.
 * Detached (`detached` set): fire the snapshot; library edits no longer apply.
 */
export type CueOsc = {
  actionId: string;
  targetId?: string;
  /** When set, replaces the action's args at fire time. */
  argOverrides?: OscArg[];
  /** Per-cue catalog params for device-pack library actions. */
  packParams?: OscPackParams;
  /**
   * When false, crossing skips this cue's library OSC.
   * Absent / true → armed (fires).
   */
  armed?: boolean;
  detached?: CueOscDetached;
};

/** Encode a device-pack library action at fire / preview time. */
export type DevicePackEncoder = (
  action: OscAction,
  params: OscPackParams | undefined,
) => OscMessage[] | null;

export type OscLibraryPackFile = {
  kind: typeof OSC_LIBRARY_KIND;
  version: typeof OSC_LIBRARY_VERSION;
  library: OscLibrary;
};

export const EMPTY_OSC_LIBRARY = (idFactory: () => string): OscLibrary => {
  const now = new Date().toISOString();
  return {
    version: OSC_LIBRARY_VERSION,
    id: idFactory(),
    name: "Personal OSC",
    actions: [],
    updatedAt: now,
  };
};

export function cloneOscArgs(args: readonly OscArg[]): OscArg[] {
  return args.map((a) => {
    if (a.type === "i" || a.type === "f") return { type: a.type, value: a.value };
    if (a.type === "s") return { type: "s", value: a.value };
    return { type: a.type };
  });
}

export function cloneOscMessages(messages: readonly OscMessage[]): OscMessage[] {
  return messages.map((m) => ({
    address: m.address,
    args: cloneOscArgs(m.args),
  }));
}

export function cloneOscPackParams(
  params: OscPackParams | undefined,
): OscPackParams | undefined {
  if (!params) return undefined;
  return { ...params };
}

export function isDevicePackAction(action: OscAction | undefined): boolean {
  return action?.source === "devicePack";
}

export function cloneCueOsc(osc: CueOsc): CueOsc {
  const out: CueOsc = { actionId: osc.actionId };
  if (osc.targetId) out.targetId = osc.targetId;
  if (osc.argOverrides) out.argOverrides = cloneOscArgs(osc.argOverrides);
  if (osc.packParams) out.packParams = cloneOscPackParams(osc.packParams);
  if (osc.armed !== undefined) out.armed = osc.armed;
  if (osc.detached) {
    out.detached = {
      name: osc.detached.name,
      address: osc.detached.address,
      args: cloneOscArgs(osc.detached.args),
    };
    if (osc.detached.messages) {
      out.detached.messages = cloneOscMessages(osc.detached.messages);
    }
    if (osc.detached.kind === "midi") out.detached.kind = "midi";
    if (osc.detached.midi) {
      out.detached.midi = cloneMidiActionPayload(osc.detached.midi);
    }
    if (osc.detached.kind === "dmx") out.detached.kind = "dmx";
    if (osc.detached.dmx) {
      out.detached.dmx = cloneDmxActionPayload(osc.detached.dmx);
    }
    if (osc.detached.raw) {
      out.detached.kind = "raw";
      out.detached.raw = { ...osc.detached.raw };
    }
  }
  return out;
}

export function libraryActionKind(
  action: Pick<OscAction, "kind"> | Pick<CueOscDetached, "kind"> | undefined,
): LibraryActionKind {
  if (action?.kind === "midi") return "midi";
  if (action?.kind === "dmx") return "dmx";
  if (action?.kind === "raw") return "raw";
  return "osc";
}

export function isMidiLibraryAction(
  action: OscAction | undefined,
): boolean {
  return libraryActionKind(action) === "midi";
}

export function isDmxLibraryAction(
  action: OscAction | undefined,
): boolean {
  return libraryActionKind(action) === "dmx";
}

export function isRawLibraryAction(action: OscAction | undefined): boolean {
  return libraryActionKind(action) === "raw";
}

/** Short badge / summary tag for an action kind. */
export function libraryActionKindTag(kind: LibraryActionKind): string {
  return kind === "raw" ? "Raw" : kind.toUpperCase();
}

export function cueOscBindingKind(
  cueOsc: CueOsc,
  library: OscLibrary | null | undefined,
): LibraryActionKind {
  if (cueOsc.detached) {
    if (cueOsc.detached.kind === "raw" || cueOsc.detached.raw) return "raw";
    if (cueOsc.detached.kind === "dmx" || cueOsc.detached.dmx) return "dmx";
    if (cueOsc.detached.kind === "midi" || cueOsc.detached.midi) return "midi";
    return "osc";
  }
  const action = library ? findOscAction(library, cueOsc.actionId) : undefined;
  return libraryActionKind(action);
}

export function normalizeOscPackParams(raw: unknown): OscPackParams | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: OscPackParams = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!key) continue;
    if (typeof value === "string" || typeof value === "boolean") {
      out[key] = value;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = value;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function normalizeOscMessages(raw: unknown): OscMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: OscMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const address = normalizeOscAddress(
      typeof o.address === "string" ? o.address : "/",
    );
    out.push({ address, args: normalizeOscArgs(o.args) });
  }
  return out;
}

export function normalizeOscArg(raw: unknown): OscArg | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.type === "i" || o.type === "f") {
    const n = typeof o.value === "number" ? o.value : Number(o.value);
    if (!Number.isFinite(n)) return null;
    return o.type === "i"
      ? { type: "i", value: Math.trunc(n) }
      : { type: "f", value: n };
  }
  if (o.type === "s") {
    return { type: "s", value: o.value == null ? "" : String(o.value) };
  }
  if (o.type === "T" || o.type === "F" || o.type === "N") {
    return { type: o.type };
  }
  return null;
}

export function normalizeOscArgs(raw: unknown): OscArg[] {
  if (!Array.isArray(raw)) return [];
  const out: OscArg[] = [];
  for (const item of raw) {
    const a = normalizeOscArg(item);
    if (a) out.push(a);
  }
  return out;
}

export function normalizeOscAction(raw: unknown): OscAction | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const name =
    typeof o.name === "string" && o.name.trim() ? o.name.trim() : null;
  if (!name) return null;
  const addressRaw = typeof o.address === "string" ? o.address : "";
  const address = normalizeOscAddress(addressRaw || "/");
  const updatedAt =
    typeof o.updatedAt === "string" && o.updatedAt
      ? o.updatedAt
      : new Date(0).toISOString();
  const kind: LibraryActionKind =
    o.kind === "midi" || o.kind === "dmx" || o.kind === "raw" ? o.kind : "osc";
  const midi =
    kind === "midi"
      ? (normalizeMidiActionPayload(o.midi) ?? defaultMidiActionPayload())
      : undefined;
  const dmx =
    kind === "dmx"
      ? (normalizeDmxActionPayload(o.dmx) ?? defaultDmxActionPayload())
      : undefined;
  const rawPayload = kind === "raw" ? normalizeRawActionPayload(o.raw) : undefined;
  const action: OscAction = {
    id: o.id,
    name,
    address:
      kind === "midi"
        ? addressRaw.trim() || formatMidiActionPreview(midi!)
        : kind === "dmx"
          ? addressRaw.trim() || formatDmxActionPreview(dmx!)
          : rawPayload
            ? formatRawActionPreview(rawPayload)
            : address,
    args: kind === "osc" ? normalizeOscArgs(o.args) : [],
    updatedAt,
  };
  if (kind === "midi") {
    action.kind = "midi";
    action.midi = midi;
  }
  if (kind === "dmx") {
    action.kind = "dmx";
    action.dmx = dmx;
  }
  if (rawPayload) {
    action.kind = "raw";
    action.raw = rawPayload;
  }
  if (typeof o.category === "string" && o.category.trim()) {
    action.category = o.category.trim();
  }
  if (typeof o.notes === "string" && o.notes !== "") {
    action.notes = o.notes;
  }
  if (o.source === "devicePack") action.source = "devicePack";
  else if (o.source === "imported") action.source = "imported";
  else if (o.source === "personal") action.source = "personal";
  if (typeof o.device === "string" && o.device.trim()) {
    action.device = o.device.trim();
  }
  if (typeof o.packActionId === "string" && o.packActionId.trim()) {
    action.packActionId = o.packActionId.trim();
  }
  const packParams = normalizeOscPackParams(o.packParams);
  if (packParams) action.packParams = packParams;
  const messages = normalizeOscMessages(o.messages);
  if (messages.length > 0) action.messages = messages;
  return action;
}

export function normalizeOscTarget(raw: unknown): OscTarget | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const name =
    typeof o.name === "string" && o.name.trim() ? o.name.trim() : "Target";
  const host =
    typeof o.host === "string" && o.host.trim() ? o.host.trim() : "127.0.0.1";
  const port = clampOscPort(
    typeof o.port === "number" ? o.port : Number(o.port),
    OSC_DEFAULT_TARGET_PORT,
  );
  const dryRun = typeof o.dryRun === "boolean" ? o.dryRun : true;
  return { id: o.id, name, host, port, dryRun };
}

export function normalizeOscTargets(raw: unknown): OscTarget[] {
  if (!Array.isArray(raw)) return [];
  const out: OscTarget[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const t = normalizeOscTarget(item);
    if (!t || seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out;
}

function detachedRaw(name: string, raw: RawActionPayload): CueOscDetached {
  return {
    name,
    address: formatRawActionPreview(raw),
    args: [],
    kind: "raw",
    raw: { ...raw },
  };
}

export function normalizeCueOsc(raw: unknown): CueOsc | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const o = raw as Record<string, unknown>;
  if (typeof o.actionId !== "string" || !o.actionId) return undefined;
  const cueOsc: CueOsc = { actionId: o.actionId };
  if (typeof o.targetId === "string" && o.targetId) {
    cueOsc.targetId = o.targetId;
  }
  const overrides = normalizeOscArgs(o.argOverrides);
  if (overrides.length > 0 || Array.isArray(o.argOverrides)) {
    // Preserve empty override arrays when explicitly provided.
    if (Array.isArray(o.argOverrides)) cueOsc.argOverrides = overrides;
  }
  const packParams = normalizeOscPackParams(o.packParams);
  if (packParams) cueOsc.packParams = packParams;
  if (typeof o.armed === "boolean") cueOsc.armed = o.armed;
  if (o.detached && typeof o.detached === "object") {
    const d = o.detached as Record<string, unknown>;
    const name =
      typeof d.name === "string" && d.name.trim() ? d.name.trim() : "Detached";
    const address = normalizeOscAddress(
      typeof d.address === "string" ? d.address : "/",
    );
    cueOsc.detached = {
      name,
      address,
      args: normalizeOscArgs(d.args),
    };
    const messages = normalizeOscMessages(d.messages);
    if (messages.length > 0) cueOsc.detached.messages = messages;
    if (d.kind === "midi" || d.midi) {
      cueOsc.detached.kind = "midi";
      cueOsc.detached.midi =
        normalizeMidiActionPayload(d.midi) ?? defaultMidiActionPayload();
      cueOsc.detached.address =
        typeof d.address === "string" && d.address.trim()
          ? d.address.trim()
          : formatMidiActionPreview(cueOsc.detached.midi);
    }
    if (d.kind === "dmx" || d.dmx) {
      cueOsc.detached.kind = "dmx";
      cueOsc.detached.dmx =
        normalizeDmxActionPayload(d.dmx) ?? defaultDmxActionPayload();
      cueOsc.detached.address =
        typeof d.address === "string" && d.address.trim()
          ? d.address.trim()
          : formatDmxActionPreview(cueOsc.detached.dmx);
    }
    if (d.kind === "raw" || d.raw) {
      cueOsc.detached = detachedRaw(name, normalizeRawActionPayload(d.raw));
    }
  }
  return cueOsc;
}

export function normalizeOscLibrary(
  raw: unknown,
  idFactory: () => string = () => `osclib_${Date.now().toString(36)}`,
): OscLibrary {
  const empty = EMPTY_OSC_LIBRARY(idFactory);
  if (!raw || typeof raw !== "object") return empty;
  const o = raw as Record<string, unknown>;
  // Accept wrapped .socdlib packs as well as bare library objects.
  const libRaw =
    o.kind === OSC_LIBRARY_KIND && o.library && typeof o.library === "object"
      ? (o.library as Record<string, unknown>)
      : o;
  const actions: OscAction[] = [];
  const list = Array.isArray(libRaw.actions) ? libRaw.actions : [];
  const seen = new Set<string>();
  for (const item of list) {
    const a = normalizeOscAction(item);
    if (!a || seen.has(a.id)) continue;
    seen.add(a.id);
    actions.push(a);
  }
  return {
    version: OSC_LIBRARY_VERSION,
    id:
      typeof libRaw.id === "string" && libRaw.id ? libRaw.id : empty.id,
    name:
      typeof libRaw.name === "string" && libRaw.name.trim()
        ? libRaw.name.trim()
        : empty.name,
    actions,
    updatedAt:
      typeof libRaw.updatedAt === "string" && libRaw.updatedAt
        ? libRaw.updatedAt
        : empty.updatedAt,
  };
}

export function findOscAction(
  library: OscLibrary,
  actionId: string,
): OscAction | undefined {
  return library.actions.find((a) => a.id === actionId);
}

export function findOscTarget(
  targets: readonly OscTarget[],
  targetId: string | undefined,
  defaultTargetId?: string,
): OscTarget | undefined {
  if (targetId) {
    const hit = targets.find((t) => t.id === targetId);
    if (hit) return hit;
  }
  if (defaultTargetId) {
    const hit = targets.find((t) => t.id === defaultTargetId);
    if (hit) return hit;
  }
  return targets[0];
}

export function upsertOscAction(
  library: OscLibrary,
  action: OscAction,
  now: () => string = () => new Date().toISOString(),
): OscLibrary {
  const stamp = now();
  const nextAction = { ...action, updatedAt: stamp };
  const idx = library.actions.findIndex((a) => a.id === action.id);
  const actions =
    idx < 0
      ? [nextAction, ...library.actions]
      : library.actions.map((a, i) => (i === idx ? nextAction : a));
  return { ...library, actions, updatedAt: stamp };
}

export function removeOscAction(
  library: OscLibrary,
  actionId: string,
  now: () => string = () => new Date().toISOString(),
): OscLibrary {
  return {
    ...library,
    actions: library.actions.filter((a) => a.id !== actionId),
    updatedAt: now(),
  };
}

export function searchOscActions(
  actions: readonly OscAction[],
  query: string,
): OscAction[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...actions];
  return actions.filter((a) => {
    const hay = [
      a.name,
      a.address,
      a.category ?? "",
      a.notes ?? "",
      a.id,
      a.device ?? "",
      a.packActionId ?? "",
      a.source ?? "",
      a.kind ?? "osc",
      midiActionSearchHaystack(a.midi),
      dmxActionSearchHaystack(a.dmx),
      rawActionSearchHaystack(a.raw),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

export function createMidiAction(input: {
  id: string;
  name: string;
  midi?: MidiActionPayload;
  category?: string;
  notes?: string;
  now?: () => string;
}): OscAction {
  const stamp = (input.now ?? (() => new Date().toISOString()))();
  const midi = normalizeMidiActionPayload(input.midi) ?? defaultMidiActionPayload();
  const action: OscAction = {
    id: input.id,
    name: input.name.trim() || "MIDI action",
    address: formatMidiActionPreview(midi),
    args: [],
    kind: "midi",
    midi,
    updatedAt: stamp,
  };
  if (input.category?.trim()) action.category = input.category.trim();
  if (input.notes) action.notes = input.notes;
  return action;
}

export function createDmxAction(input: {
  id: string;
  name: string;
  dmx?: DmxActionPayload;
  category?: string;
  notes?: string;
  now?: () => string;
}): OscAction {
  const stamp = (input.now ?? (() => new Date().toISOString()))();
  const dmx = normalizeDmxActionPayload(input.dmx) ?? defaultDmxActionPayload();
  const action: OscAction = {
    id: input.id,
    name: input.name.trim() || "DMX action",
    address: formatDmxActionPreview(dmx),
    args: [],
    kind: "dmx",
    dmx,
    updatedAt: stamp,
  };
  if (input.category?.trim()) action.category = input.category.trim();
  if (input.notes) action.notes = input.notes;
  return action;
}

export function createRawAction(input: {
  id: string;
  name: string;
  raw: RawActionPayload;
  category?: string;
  notes?: string;
  now?: () => string;
}): OscAction {
  const raw = normalizeRawActionPayload(input.raw);
  const action: OscAction = {
    id: input.id,
    name: input.name.trim() || "Raw action",
    address: formatRawActionPreview(raw),
    args: [],
    kind: "raw",
    raw,
    updatedAt: (input.now ?? (() => new Date().toISOString()))(),
  };
  if (input.category?.trim()) action.category = input.category.trim();
  if (input.notes) action.notes = input.notes;
  return action;
}

export function createOscAction(input: {
  id: string;
  name: string;
  address: string;
  args?: OscArg[];
  category?: string;
  notes?: string;
  now?: () => string;
}): OscAction {
  const stamp = (input.now ?? (() => new Date().toISOString()))();
  const action: OscAction = {
    id: input.id,
    name: input.name.trim() || "OSC action",
    address: normalizeOscAddress(input.address || "/"),
    args: cloneOscArgs(input.args ?? []),
    updatedAt: stamp,
  };
  if (input.category?.trim()) action.category = input.category.trim();
  if (input.notes) action.notes = input.notes;
  return action;
}

export function createOscTarget(input: {
  id: string;
  name: string;
  host?: string;
  port?: number;
  dryRun?: boolean;
}): OscTarget {
  return {
    id: input.id,
    name: input.name.trim() || "Target",
    host: input.host?.trim() || "127.0.0.1",
    port: clampOscPort(input.port ?? OSC_DEFAULT_TARGET_PORT, OSC_DEFAULT_TARGET_PORT),
    dryRun: input.dryRun ?? true,
  };
}

/** Link a cue to a library action (clears any detached snapshot). */
export function linkCueOsc(input: {
  actionId: string;
  targetId?: string;
  argOverrides?: OscArg[];
  packParams?: OscPackParams;
  armed?: boolean;
}): CueOsc {
  const osc: CueOsc = { actionId: input.actionId };
  if (input.targetId) osc.targetId = input.targetId;
  if (input.argOverrides) osc.argOverrides = cloneOscArgs(input.argOverrides);
  if (input.packParams) osc.packParams = cloneOscPackParams(input.packParams);
  if (input.armed !== undefined) osc.armed = input.armed;
  return osc;
}

/**
 * Break the library link: freeze name/address/args onto the cue.
 * Keeps actionId for UI history; fire uses `detached`.
 */
export function detachCueOsc(
  osc: CueOsc,
  library: OscLibrary,
  snapshot?: CueOscDetached,
): CueOsc | undefined {
  if (osc.detached) return cloneCueOsc(osc);
  const action = findOscAction(library, osc.actionId);
  if (!action && !snapshot) {
    // Nothing to snapshot — drop the binding.
    return undefined;
  }
  const rawSource = snapshot ?? action;
  if (rawSource?.kind === "raw") {
    return {
      ...cloneCueOsc(osc),
      detached: detachedRaw(
        rawSource.name,
        normalizeRawActionPayload(rawSource.raw),
      ),
    };
  }
  if (snapshot) {
    const detached: CueOscDetached = {
      name: snapshot.name,
      address:
        snapshot.kind === "midi" ||
        snapshot.midi ||
        snapshot.kind === "dmx" ||
        snapshot.dmx
          ? snapshot.address
          : normalizeOscAddress(snapshot.address),
      args: cloneOscArgs(snapshot.args),
    };
    if (snapshot.messages && snapshot.messages.length > 0) {
      detached.messages = cloneOscMessages(snapshot.messages);
    }
    if (snapshot.kind === "midi" || snapshot.midi) {
      detached.kind = "midi";
      detached.midi =
        normalizeMidiActionPayload(snapshot.midi) ?? defaultMidiActionPayload();
      detached.address =
        snapshot.address.trim() || formatMidiActionPreview(detached.midi);
    }
    if (snapshot.kind === "dmx" || snapshot.dmx) {
      detached.kind = "dmx";
      detached.dmx =
        normalizeDmxActionPayload(snapshot.dmx) ?? defaultDmxActionPayload();
      detached.address =
        snapshot.address.trim() || formatDmxActionPreview(detached.dmx);
    }
    return {
      ...cloneCueOsc(osc),
      detached,
    };
  }
  if (isMidiLibraryAction(action) && action?.midi) {
    const midi = cloneMidiActionPayload(action.midi);
    return {
      ...cloneCueOsc(osc),
      detached: {
        name: action.name,
        address: formatMidiActionPreview(midi),
        args: [],
        kind: "midi",
        midi,
      },
    };
  }
  if (isDmxLibraryAction(action) && action?.dmx) {
    const dmx = cloneDmxActionPayload(action.dmx);
    return {
      ...cloneCueOsc(osc),
      detached: {
        name: action.name,
        address: formatDmxActionPreview(dmx),
        args: [],
        kind: "dmx",
        dmx,
      },
    };
  }
  const args = osc.argOverrides
    ? cloneOscArgs(osc.argOverrides)
    : cloneOscArgs(action!.args);
  const detached: CueOscDetached = {
    name: action!.name,
    address: action!.address,
    args,
  };
  if (action!.messages && action!.messages.length > 1 && !osc.argOverrides) {
    detached.messages = cloneOscMessages(action!.messages);
  }
  return {
    ...cloneCueOsc(osc),
    detached,
  };
}

/** Re-link a detached cue to a (possibly new) library action. */
export function relinkCueOsc(
  osc: CueOsc,
  actionId: string,
): CueOsc {
  const next = cloneCueOsc(osc);
  next.actionId = actionId;
  delete next.detached;
  return next;
}

export type ResolvedOscAction = {
  name: string;
  address: string;
  args: OscArg[];
  messages: OscMessage[];
  linked: boolean;
};

function resolvedFromMessages(
  name: string,
  messages: OscMessage[],
  linked: boolean,
): ResolvedOscAction {
  const first = messages[0] ?? { address: "/", args: [] };
  return {
    name,
    address: normalizeOscAddress(first.address),
    args: cloneOscArgs(first.args),
    messages: cloneOscMessages(messages),
    linked,
  };
}

function storedActionMessages(action: OscAction): OscMessage[] {
  if (action.messages && action.messages.length > 0) {
    return cloneOscMessages(action.messages);
  }
  return [{ address: action.address, args: cloneOscArgs(action.args) }];
}

/** Resolve cue binding → concrete address/args (library or detached). */
export function resolveCueOscAction(
  cueOsc: CueOsc,
  library: OscLibrary,
  encodeDevicePack?: DevicePackEncoder,
): ResolvedOscAction | null {
  if (cueOscBindingKind(cueOsc, library) !== "osc") return null;
  if (cueOsc.detached) {
    const messages =
      cueOsc.detached.messages && cueOsc.detached.messages.length > 0
        ? cloneOscMessages(cueOsc.detached.messages)
        : [
            {
              address: normalizeOscAddress(cueOsc.detached.address),
              args: cloneOscArgs(cueOsc.detached.args),
            },
          ];
    if (cueOsc.argOverrides) {
      messages[0] = {
        address: messages[0]!.address,
        args: cloneOscArgs(cueOsc.argOverrides),
      };
    }
    return resolvedFromMessages(cueOsc.detached.name, messages, false);
  }
  const action = findOscAction(library, cueOsc.actionId);
  if (!action) return null;
  if (isDevicePackAction(action) && encodeDevicePack) {
    const encoded = encodeDevicePack(
      action,
      cueOsc.packParams ?? action.packParams,
    );
    if (encoded && encoded.length > 0) {
      return resolvedFromMessages(action.name, encoded, true);
    }
  }
  let messages = storedActionMessages(action);
  if (cueOsc.argOverrides) {
    messages = [
      {
        address: messages[0]!.address,
        args: cloneOscArgs(cueOsc.argOverrides),
      },
      ...messages.slice(1),
    ];
  }
  return resolvedFromMessages(action.name, messages, true);
}

export function encodeResolvedOscAction(
  resolved: ResolvedOscAction,
): OscMessage {
  return {
    address: normalizeOscAddress(resolved.address),
    args: cloneOscArgs(resolved.args),
  };
}

export function encodeResolvedOscMessages(
  resolved: ResolvedOscAction,
): OscMessage[] {
  if (resolved.messages.length > 0) {
    return cloneOscMessages(resolved.messages).map((m) => ({
      address: normalizeOscAddress(m.address),
      args: cloneOscArgs(m.args),
    }));
  }
  return [encodeResolvedOscAction(resolved)];
}

export function cueHasLibraryOsc(cue: Cue): boolean {
  return Boolean(cue.osc);
}

export function cueLibraryOscArmed(cue: Cue): boolean {
  if (!cue.osc) return false;
  return cue.osc.armed !== false;
}

export function findDepartmentForCue(
  cue: Cue,
  departments: readonly Department[] | undefined,
): Department | undefined {
  if (!departments) return undefined;
  return departments.find((d) => d.id === cue.departmentId);
}

/** Cue armed and its department armed (absent department list = all armed). */
export function cueLibraryOscArmedForFire(
  cue: Cue,
  departments?: readonly Department[],
): boolean {
  if (!cueLibraryOscArmed(cue)) return false;
  if (!departments) return true;
  return departmentLibraryOscArmed(findDepartmentForCue(cue, departments));
}

export type LibraryOscSkipReason =
  | "cue-disarmed"
  | "department-disarmed"
  | "show-mode";

export function libraryOscSkipReason(
  cue: Cue,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): LibraryOscSkipReason | null {
  if (!cue.osc) return null;
  if (!showModeAllowsLibraryOscFire(editMode)) return "show-mode";
  if (cue.osc.armed === false) return "cue-disarmed";
  if (
    departments &&
    !departmentLibraryOscArmed(findDepartmentForCue(cue, departments))
  ) {
    return "department-disarmed";
  }
  return null;
}

/** True when only `armed` changed on an otherwise identical library binding. */
export function cueOscArmOnlyChange(
  prev: CueOsc | undefined,
  next: CueOsc | undefined,
): boolean {
  if (!prev || !next) return false;
  if (prev.actionId !== next.actionId) return false;
  if ((prev.targetId ?? "") !== (next.targetId ?? "")) return false;
  if (Boolean(prev.detached) !== Boolean(next.detached)) return false;
  if (JSON.stringify(prev.argOverrides ?? null) !== JSON.stringify(next.argOverrides ?? null)) {
    return false;
  }
  if (JSON.stringify(prev.packParams ?? null) !== JSON.stringify(next.packParams ?? null)) {
    return false;
  }
  if (JSON.stringify(prev.detached ?? null) !== JSON.stringify(next.detached ?? null)) {
    return false;
  }
  return (prev.armed !== false) !== (next.armed !== false);
}

export type OscLibraryFirePlan = {
  cueId: string;
  cueLabel: string;
  actionName: string;
  target: OscTarget;
  messages: OscMessage[];
  warnings: string[];
};

/**
 * Plan library OSC for one cue.
 * Skips when unarmed; warns when action/target missing.
 */
export function planCueLibraryOscFire(
  cue: Cue,
  library: OscLibrary,
  targets: readonly OscTarget[],
  defaultTargetId?: string,
  encodeDevicePack?: DevicePackEncoder,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): OscLibraryFirePlan | null {
  if (!cue.osc) return null;
  if (libraryOscSkipReason(cue, departments, editMode)) return null;
  if (cueOscBindingKind(cue.osc, library) !== "osc") return null;

  const warnings: string[] = [];
  const resolved = resolveCueOscAction(cue.osc, library, encodeDevicePack);
  if (!resolved) {
    return {
      cueId: cue.id,
      cueLabel: cue.label,
      actionName: cue.osc.actionId,
      target: findOscTarget(targets, cue.osc.targetId, defaultTargetId) ?? {
        id: "",
        name: "missing",
        host: "127.0.0.1",
        port: OSC_DEFAULT_TARGET_PORT,
        dryRun: true,
      },
      messages: [],
      warnings: [`Unknown OSC action “${cue.osc.actionId}”`],
    };
  }

  const target = findOscTarget(targets, cue.osc.targetId, defaultTargetId);
  if (!target) {
    warnings.push("No OSC target on this project");
    return {
      cueId: cue.id,
      cueLabel: cue.label,
      actionName: resolved.name,
      target: {
        id: "",
        name: "missing",
        host: "127.0.0.1",
        port: OSC_DEFAULT_TARGET_PORT,
        dryRun: true,
      },
      messages: [],
      warnings,
    };
  }

  return {
    cueId: cue.id,
    cueLabel: cue.label,
    actionName: resolved.name,
    target,
    messages: encodeResolvedOscMessages(resolved),
    warnings,
  };
}

/**
 * Multi-department simultaneous fire: all armed library-OSC cues crossed
 * in (prevT, nextT] become ordered plans (same tick batch as Wing console).
 */
export function planLibraryOscFiresForCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  library: OscLibrary,
  targets: readonly OscTarget[],
  defaultTargetId?: string,
  encodeDevicePack?: DevicePackEncoder,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): OscLibraryFirePlan[] {
  // Local import-free crossing: keep dependency direction core → consoleFire free.
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return [];
  if (!(nextT > prevT)) return [];
  const crossed = cues
    .filter((c) => c.tAbs > prevT && c.tAbs <= nextT && cueHasLibraryOsc(c))
    .sort((a, b) => {
      if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
      return a.id.localeCompare(b.id);
    });
  const plans: OscLibraryFirePlan[] = [];
  for (const cue of crossed) {
    const plan = planCueLibraryOscFire(
      cue,
      library,
      targets,
      defaultTargetId,
      encodeDevicePack,
      departments,
      editMode,
    );
    if (plan) plans.push(plan);
  }
  return plans;
}

export type LibraryOscSkip = {
  cueId: string;
  cueLabel: string;
  reason: LibraryOscSkipReason;
};

/** Crossed library-OSC cues that arm / Show Mode gate skipped. */
export function listLibraryOscSkipsForCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): LibraryOscSkip[] {
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return [];
  if (!(nextT > prevT)) return [];
  const crossed = cues
    .filter((c) => c.tAbs > prevT && c.tAbs <= nextT && cueHasLibraryOsc(c))
    .sort((a, b) => {
      if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
      return a.id.localeCompare(b.id);
    });
  const skips: LibraryOscSkip[] = [];
  for (const cue of crossed) {
    const reason = libraryOscSkipReason(cue, departments, editMode);
    if (!reason) continue;
    skips.push({ cueId: cue.id, cueLabel: cue.label, reason });
  }
  return skips;
}

export function libraryOscSkipLogLine(skip: LibraryOscSkip): string {
  if (skip.reason === "cue-disarmed") {
    return `[skip] ${skip.cueLabel}: library fire cue disarmed`;
  }
  if (skip.reason === "department-disarmed") {
    return `[skip] ${skip.cueLabel}: library fire department disarmed`;
  }
  return `[skip] ${skip.cueLabel}: library fire blocked by Show Mode gate`;
}

export function summarizeCueOsc(
  cueOsc: CueOsc | undefined,
  library: OscLibrary | null,
): string | null {
  if (!cueOsc) return null;
  if (cueOsc.detached) {
    const kind = cueOscBindingKind(cueOsc, library);
    const tag = libraryActionKindTag(kind);
    return `${tag} · ${cueOsc.detached.name} (detached)`;
  }
  const action = library ? findOscAction(library, cueOsc.actionId) : undefined;
  const name = action?.name ?? cueOsc.actionId;
  const kind = libraryActionKind(action);
  const tag = libraryActionKindTag(kind);
  const pack =
    action?.source === "devicePack"
      ? " · Wing"
      : action?.source === "imported"
        ? " · imported"
        : "";
  const armed = cueOsc.armed === false ? " · disarmed" : "";
  return `${tag} · ${name}${pack}${armed}`;
}

export function summarizeCueOscArm(
  cue: Cue,
  departments?: readonly Department[],
): string | null {
  if (!cue.osc) return null;
  if (cue.osc.armed === false) return "disarmed";
  if (
    departments &&
    !departmentLibraryOscArmed(findDepartmentForCue(cue, departments))
  ) {
    return "dept disarmed";
  }
  return "armed";
}

/** Serialize personal library as a `.socdlib` pack. */
export function serializeOscLibraryPack(library: OscLibrary): string {
  const normalized = normalizeOscLibrary(library, () => library.id);
  const pack: OscLibraryPackFile = {
    kind: OSC_LIBRARY_KIND,
    version: OSC_LIBRARY_VERSION,
    library: normalized,
  };
  return JSON.stringify(pack, null, 2);
}

/** Parse `.socdlib` (or bare library JSON) into an OscLibrary. */
export function deserializeOscLibraryPack(
  json: string,
  idFactory?: () => string,
): OscLibrary {
  try {
    return normalizeOscLibrary(JSON.parse(json), idFactory);
  } catch {
    return normalizeOscLibrary(null, idFactory);
  }
}

/**
 * Merge imported actions into an existing library (id collisions → new ids).
 * Returns the next library + count of imported actions.
 */
export function importOscLibraryActions(
  dest: OscLibrary,
  incoming: OscLibrary,
  idFactory: () => string,
  now: () => string = () => new Date().toISOString(),
): { library: OscLibrary; imported: number } {
  const stamp = now();
  let actions = [...dest.actions];
  let imported = 0;
  const existingIds = new Set(actions.map((a) => a.id));
  for (const action of incoming.actions) {
    // Device-pack / generic-import recall: same stable id updates in place.
    if (
      (action.source === "devicePack" || action.source === "imported") &&
      existingIds.has(action.id)
    ) {
      const existing = actions.find((a) => a.id === action.id);
      const canReplace =
        action.source === "devicePack"
          ? existing?.source === "devicePack"
          : existing?.source === "imported";
      if (canReplace) {
        actions = actions.map((a) =>
          a.id === action.id ? { ...action, updatedAt: stamp } : a,
        );
        imported += 1;
        continue;
      }
    }
    let id = action.id;
    if (existingIds.has(id)) {
      id = idFactory();
    }
    existingIds.add(id);
    actions = [
      { ...action, id, updatedAt: stamp },
      ...actions,
    ];
    imported += 1;
  }
  return {
    library: { ...dest, actions, updatedAt: stamp },
    imported,
  };
}

export type ResolvedMidiAction = {
  name: string;
  midi: MidiActionPayload;
  bytes: number[];
  preview: string;
  linked: boolean;
};

export function resolveCueMidiAction(
  cueOsc: CueOsc,
  library: OscLibrary,
): ResolvedMidiAction | null {
  if (cueOscBindingKind(cueOsc, library) !== "midi") return null;
  if (cueOsc.detached) {
    const midi =
      normalizeMidiActionPayload(cueOsc.detached.midi) ??
      defaultMidiActionPayload();
    return {
      name: cueOsc.detached.name,
      midi,
      bytes: encodeMidiActionBytes(midi),
      preview: formatMidiActionPreview(midi),
      linked: false,
    };
  }
  const action = findOscAction(library, cueOsc.actionId);
  if (!action || !isMidiLibraryAction(action)) return null;
  const midi =
    normalizeMidiActionPayload(action.midi) ?? defaultMidiActionPayload();
  return {
    name: action.name,
    midi,
    bytes: encodeMidiActionBytes(midi),
    preview: formatMidiActionPreview(midi),
    linked: true,
  };
}

export type MidiLibraryFirePlan = {
  cueId: string;
  cueLabel: string;
  actionName: string;
  target: MidiTarget;
  bytes: number[];
  preview: string;
  warnings: string[];
};

const MISSING_MIDI_TARGET: MidiTarget = {
  id: "",
  name: "missing",
  portId: "",
  portName: "",
  dryRun: true,
};

/** Plan library MIDI for one cue. Skips OSC bindings and unarmed cues. */
export function planCueLibraryMidiFire(
  cue: Cue,
  library: OscLibrary,
  targets: readonly MidiTarget[],
  defaultTargetId?: string,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): MidiLibraryFirePlan | null {
  if (!cue.osc) return null;
  if (libraryOscSkipReason(cue, departments, editMode)) return null;
  if (cueOscBindingKind(cue.osc, library) !== "midi") return null;

  const warnings: string[] = [];
  const resolved = resolveCueMidiAction(cue.osc, library);
  if (!resolved) {
    return {
      cueId: cue.id,
      cueLabel: cue.label,
      actionName: cue.osc.actionId,
      target: findMidiTarget(targets, cue.osc.targetId, defaultTargetId) ??
        MISSING_MIDI_TARGET,
      bytes: [],
      preview: "",
      warnings: [`Unknown MIDI action “${cue.osc.actionId}”`],
    };
  }

  const target = findMidiTarget(targets, cue.osc.targetId, defaultTargetId);
  if (!target) {
    warnings.push("No MIDI target on this project");
    return {
      cueId: cue.id,
      cueLabel: cue.label,
      actionName: resolved.name,
      target: MISSING_MIDI_TARGET,
      bytes: [],
      preview: resolved.preview,
      warnings,
    };
  }

  return {
    cueId: cue.id,
    cueLabel: cue.label,
    actionName: resolved.name,
    target,
    bytes: resolved.bytes,
    preview: resolved.preview,
    warnings,
  };
}

export function planLibraryMidiFiresForCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  library: OscLibrary,
  targets: readonly MidiTarget[],
  defaultTargetId?: string,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): MidiLibraryFirePlan[] {
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return [];
  if (!(nextT > prevT)) return [];
  const crossed = cues
    .filter((c) => c.tAbs > prevT && c.tAbs <= nextT && cueHasLibraryOsc(c))
    .sort((a, b) => {
      if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
      return a.id.localeCompare(b.id);
    });
  const plans: MidiLibraryFirePlan[] = [];
  for (const cue of crossed) {
    const plan = planCueLibraryMidiFire(
      cue,
      library,
      targets,
      defaultTargetId,
      departments,
      editMode,
    );
    if (plan) plans.push(plan);
  }
  return plans;
}

export type ResolvedDmxAction = {
  name: string;
  dmx: DmxActionPayload;
  preview: string;
  linked: boolean;
};

export function resolveCueDmxAction(
  cueOsc: CueOsc,
  library: OscLibrary,
): ResolvedDmxAction | null {
  if (cueOscBindingKind(cueOsc, library) !== "dmx") return null;
  if (cueOsc.detached) {
    const dmx =
      normalizeDmxActionPayload(cueOsc.detached.dmx) ?? defaultDmxActionPayload();
    return {
      name: cueOsc.detached.name,
      dmx,
      preview: formatDmxActionPreview(dmx),
      linked: false,
    };
  }
  const action = findOscAction(library, cueOsc.actionId);
  if (!action || !isDmxLibraryAction(action)) return null;
  const dmx =
    normalizeDmxActionPayload(action.dmx) ?? defaultDmxActionPayload();
  return {
    name: action.name,
    dmx,
    preview: formatDmxActionPreview(dmx),
    linked: true,
  };
}

export type DmxLibraryFirePlan = {
  cueId: string;
  cueLabel: string;
  actionName: string;
  mode: DmxTriggerMode;
  channel: number;
  value: number;
  preview: string;
  warnings: string[];
};

/** Plan library DMX for one cue. Skips OSC/MIDI bindings and unarmed cues. */
export function planCueLibraryDmxFire(
  cue: Cue,
  library: OscLibrary,
  binding: Pick<NetworkIoBinding, "dmxChannel" | "dmxValue">,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): DmxLibraryFirePlan | null {
  if (!cue.osc) return null;
  if (libraryOscSkipReason(cue, departments, editMode)) return null;
  if (cueOscBindingKind(cue.osc, library) !== "dmx") return null;

  const resolved = resolveCueDmxAction(cue.osc, library);
  if (!resolved) {
    return {
      cueId: cue.id,
      cueLabel: cue.label,
      actionName: cue.osc.actionId,
      mode: "pulse",
      channel: binding.dmxChannel,
      value: binding.dmxValue,
      preview: "",
      warnings: [`Unknown DMX action “${cue.osc.actionId}”`],
    };
  }

  const trigger = resolveDmxTrigger(resolved.dmx, binding);
  return {
    cueId: cue.id,
    cueLabel: cue.label,
    actionName: resolved.name,
    mode: trigger.mode,
    channel: trigger.channel,
    value: trigger.value,
    preview: resolved.preview,
    warnings: [],
  };
}

export function planLibraryDmxFiresForCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  library: OscLibrary,
  binding: Pick<NetworkIoBinding, "dmxChannel" | "dmxValue">,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): DmxLibraryFirePlan[] {
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return [];
  if (!(nextT > prevT)) return [];
  const crossed = cues
    .filter((c) => c.tAbs > prevT && c.tAbs <= nextT && cueHasLibraryOsc(c))
    .sort((a, b) => {
      if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
      return a.id.localeCompare(b.id);
    });
  const plans: DmxLibraryFirePlan[] = [];
  for (const cue of crossed) {
    const plan = planCueLibraryDmxFire(
      cue,
      library,
      binding,
      departments,
      editMode,
    );
    if (plan) plans.push(plan);
  }
  return plans;
}

export type ResolvedRawAction = {
  name: string;
  raw: RawActionPayload;
  preview: string;
};

export function resolveCueRawAction(
  cueOsc: CueOsc,
  library: OscLibrary,
): ResolvedRawAction | null {
  if (cueOscBindingKind(cueOsc, library) !== "raw") return null;
  const source = cueOsc.detached ?? findOscAction(library, cueOsc.actionId);
  if (!source) return null;
  const raw = normalizeRawActionPayload(source.raw);
  return { name: source.name, raw, preview: formatRawActionPreview(raw) };
}

/** Plan raw UDP / TCP for one cue. Skips other kinds and unarmed cues. */
export function planCueLibraryRawFire(
  cue: Cue,
  library: OscLibrary,
  targets: readonly RawTarget[],
  defaultTargetId?: string,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): RawLibraryFirePlan | null {
  if (!cue.osc) return null;
  if (libraryOscSkipReason(cue, departments, editMode)) return null;
  const resolved = resolveCueRawAction(cue.osc, library);
  if (!resolved) return null;
  const base = {
    cueId: cue.id,
    cueLabel: cue.label,
    actionName: resolved.name,
    preview: resolved.preview,
  };
  const encoded = encodeRawPayload(resolved.raw);
  if (!encoded.ok) return { ...base, ok: false, error: encoded.error };
  const target = findRawTarget(targets, cue.osc.targetId, defaultTargetId);
  if (!target) {
    return {
      ...base,
      ok: false,
      error: cue.osc.targetId
        ? "Its raw target was removed. Choose one in the cue Inspector."
        : "It has no raw target. Add one in Window → Raw UDP / TCP…",
    };
  }
  return { ...base, ok: true, target, bytes: encoded.bytes };
}

export function planLibraryRawFiresForCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  library: OscLibrary,
  targets: readonly RawTarget[],
  defaultTargetId?: string,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): RawLibraryFirePlan[] {
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return [];
  if (!(nextT > prevT)) return [];
  return cues
    .filter((c) => c.tAbs > prevT && c.tAbs <= nextT && cueHasLibraryOsc(c))
    .sort((a, b) =>
      a.tAbs !== b.tAbs ? a.tAbs - b.tAbs : a.id.localeCompare(b.id),
    )
    .flatMap((cue) => {
      const plan = planCueLibraryRawFire(
        cue,
        library,
        targets,
        defaultTargetId,
        departments,
        editMode,
      );
      return plan ? [plan] : [];
    });
}
