/**
 * Personal OSC action library — reusable outbound recipes (A1–A5).
 *
 * - OscLibrary / OscAction live in Electron userData (web: localStorage).
 * - OscTarget binds live on the project (.socd).
 * - Cue.osc links actionId (+ optional target / arg overrides / armed).
 * - Break-link stores a detached address+args snapshot on the cue.
 */

import {
  clampOscPort,
  normalizeOscAddress,
  type OscArg,
  type OscMessage,
} from "./osc.js";
import type { Cue } from "./types.js";

export const OSC_LIBRARY_FILE_EXTENSION = ".socdlib";
export const OSC_LIBRARY_KIND = "socdlib" as const;
export const OSC_LIBRARY_VERSION = 1 as const;
export const OSC_DEFAULT_TARGET_PORT = 9001;

/** Reusable outbound OSC recipe in the personal library. */
export type OscAction = {
  id: string;
  name: string;
  address: string;
  args: OscArg[];
  category?: string;
  notes?: string;
  updatedAt: string;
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
  /**
   * When false, crossing skips this cue's library OSC.
   * Absent / true → armed (fires).
   */
  armed?: boolean;
  detached?: CueOscDetached;
};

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

export function cloneCueOsc(osc: CueOsc): CueOsc {
  const out: CueOsc = { actionId: osc.actionId };
  if (osc.targetId) out.targetId = osc.targetId;
  if (osc.argOverrides) out.argOverrides = cloneOscArgs(osc.argOverrides);
  if (osc.armed !== undefined) out.armed = osc.armed;
  if (osc.detached) {
    out.detached = {
      name: osc.detached.name,
      address: osc.detached.address,
      args: cloneOscArgs(osc.detached.args),
    };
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
  const action: OscAction = {
    id: o.id,
    name,
    address,
    args: normalizeOscArgs(o.args),
    updatedAt,
  };
  if (typeof o.category === "string" && o.category.trim()) {
    action.category = o.category.trim();
  }
  if (typeof o.notes === "string" && o.notes !== "") {
    action.notes = o.notes;
  }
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
    const hay = [a.name, a.address, a.category ?? "", a.notes ?? "", a.id]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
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
  armed?: boolean;
}): CueOsc {
  const osc: CueOsc = { actionId: input.actionId };
  if (input.targetId) osc.targetId = input.targetId;
  if (input.argOverrides) osc.argOverrides = cloneOscArgs(input.argOverrides);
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
): CueOsc | undefined {
  if (osc.detached) return cloneCueOsc(osc);
  const action = findOscAction(library, osc.actionId);
  if (!action) {
    // Nothing to snapshot — drop the binding.
    return undefined;
  }
  const args = osc.argOverrides
    ? cloneOscArgs(osc.argOverrides)
    : cloneOscArgs(action.args);
  return {
    ...cloneCueOsc(osc),
    detached: {
      name: action.name,
      address: action.address,
      args,
    },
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
  linked: boolean;
};

/** Resolve cue binding → concrete address/args (library or detached). */
export function resolveCueOscAction(
  cueOsc: CueOsc,
  library: OscLibrary,
): ResolvedOscAction | null {
  if (cueOsc.detached) {
    return {
      name: cueOsc.detached.name,
      address: normalizeOscAddress(cueOsc.detached.address),
      args: cueOsc.argOverrides
        ? cloneOscArgs(cueOsc.argOverrides)
        : cloneOscArgs(cueOsc.detached.args),
      linked: false,
    };
  }
  const action = findOscAction(library, cueOsc.actionId);
  if (!action) return null;
  return {
    name: action.name,
    address: action.address,
    args: cueOsc.argOverrides
      ? cloneOscArgs(cueOsc.argOverrides)
      : cloneOscArgs(action.args),
    linked: true,
  };
}

export function encodeResolvedOscAction(
  resolved: ResolvedOscAction,
): OscMessage {
  return {
    address: normalizeOscAddress(resolved.address),
    args: cloneOscArgs(resolved.args),
  };
}

export function cueHasLibraryOsc(cue: Cue): boolean {
  return Boolean(cue.osc);
}

export function cueLibraryOscArmed(cue: Cue): boolean {
  if (!cue.osc) return false;
  return cue.osc.armed !== false;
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
): OscLibraryFirePlan | null {
  if (!cue.osc) return null;
  if (cue.osc.armed === false) return null;

  const warnings: string[] = [];
  const resolved = resolveCueOscAction(cue.osc, library);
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
    messages: [encodeResolvedOscAction(resolved)],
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
    );
    if (plan) plans.push(plan);
  }
  return plans;
}

export function summarizeCueOsc(
  cueOsc: CueOsc | undefined,
  library: OscLibrary | null,
): string | null {
  if (!cueOsc) return null;
  if (cueOsc.detached) {
    return `OSC · ${cueOsc.detached.name} (detached)`;
  }
  const action = library ? findOscAction(library, cueOsc.actionId) : undefined;
  const name = action?.name ?? cueOsc.actionId;
  const armed = cueOsc.armed === false ? " · disarmed" : "";
  return `OSC · ${name}${armed}`;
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
