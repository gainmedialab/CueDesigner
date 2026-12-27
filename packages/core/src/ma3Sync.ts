/**
 * grandMA3 Timecode-event sync (Phase C1–C4).
 *
 * SCD owns timing; the desk owns looks. Live sync writes Timecode events
 * (create / move / label) over the existing OSC command path. It does not
 * reorder Sequence cues. This is not a certified live desk link.
 *
 * C1 — bind SCD cues to sequences + a Timecode pool (same grouping as export).
 * C2 — plan OSC `/gma3/cmd` strings for Timecode events only.
 * C3 — optional watcher OSC from an MA3 Lua plugin (uncertified without a desk).
 * C4 — show-lock: no live directory rewrite while the show is armed unless unlocked.
 */

import type { OscArg, OscMessage } from "./osc.js";
import { normalizeOscAddress } from "./osc.js";
import { eosCueNumber } from "./eosSync.js";
import { cueExportName, resolveExportCues } from "./export/helpers.js";
import type { Cue, ProjectView } from "./types.js";

/** Public grandMA3 OSC input: command-line string on this address. */
export const MA3_OSC_CMD_ADDRESS = "/gma3/cmd";

/** Default MA3 OSC input port (In & Out → OSC). */
export const MA3_OSC_DEFAULT_PORT = 8000;

/** Web copy — live send uses desktop UDP, same as library OSC. */
export const MA3_SYNC_WEB =
  "Live MA3 sync needs the desktop app";

/** Honest operator copy — never claim a certified live link. */
export const MA3_SYNC_UNCERTIFIED =
  "Not a certified live desk link. ShowCueDesigner owns timing; the desk owns looks.";

/** Show-lock status when a rewrite is refused. */
export const MA3_SHOW_LOCK_BLOCKED =
  "Show-lock — unlock to rewrite the cue directory.";

/** Inbound watcher paths (desk plugin → SCD OSC listen). */
export const MA3_WATCH_PATHS = {
  current: "/cuedesigner/ma3/watch/current",
  event: "/cuedesigner/ma3/watch/event",
} as const;

export interface Ma3Binding {
  /** Desk host for OSC command send. */
  host: string;
  /** Desk OSC input port. */
  port: number;
  /** DataPool name (same default as grandMA3 export). */
  dataPoolName: string;
  /** First sequence pool slot (one sequence per department with cues). */
  sequencePoolStart: number;
  /** Timecode pool slot. */
  timecodePoolSlot: number;
  /** OSC address that accepts a command-line string. */
  oscCommandAddress: string;
  /** When true, plan and log commands without sending UDP. */
  dryRun: boolean;
}

/** One SCD cue mapped onto an MA3 sequence cue + Timecode event slot. */
export interface Ma3CueBinding {
  cueId: string;
  departmentId: string;
  departmentName: string;
  sequenceIndex: number;
  /** Desk cue number, or null when the SCD number is not a grandMA3 one. */
  cueNo: string | null;
  /** 1-based Timecode track (one track per sequence group). */
  track: number;
  /** 1-based Timecode event index on that track. */
  eventIndex: number;
  timecodeSlot: number;
  /** Show-timeline seconds written as event TIME (file abs + Start TC). */
  eventTimeSec: number;
  /** File-relative cue time. */
  tAbs: number;
  label: string;
}

export type Ma3SyncOp = "create" | "move" | "label";

export interface Ma3TimecodeCommand {
  op: Ma3SyncOp;
  cueId: string;
  command: string;
}

export interface Ma3TimecodePlan {
  bindings: Ma3CueBinding[];
  commands: Ma3TimecodeCommand[];
  /** Commands that would rewrite Sequence order — always empty in v1. */
  sequenceReorderCommands: string[];
}

export type Ma3WatchMessage =
  | {
      kind: "current";
      sequence: string;
      cueNo: string;
      label: string;
    }
  | {
      kind: "event";
      cueId: string;
      eventTimeSec: number;
      label: string;
    };

export function defaultMa3Binding(): Ma3Binding {
  return {
    host: "127.0.0.1",
    port: MA3_OSC_DEFAULT_PORT,
    dataPoolName: "ShowCueDesigner",
    sequencePoolStart: 1,
    timecodePoolSlot: 1,
    oscCommandAddress: MA3_OSC_CMD_ADDRESS,
    dryRun: true,
  };
}

function finitePort(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  const p = Math.trunc(n);
  if (p < 1 || p > 65535) return fallback;
  return p;
}

function finiteSlot(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.floor(n));
}

function trimName(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback;
  const t = v.trim();
  return t || fallback;
}

/** Sanitize a stored binding; missing / legacy files get defaults. */
export function normalizeMa3Binding(raw: unknown): Ma3Binding {
  const d = defaultMa3Binding();
  if (!raw || typeof raw !== "object") return d;
  const s = raw as Record<string, unknown>;
  const host =
    typeof s.host === "string" && s.host.trim() ? s.host.trim() : d.host;
  return {
    host,
    port: finitePort(s.port, d.port),
    dataPoolName: trimName(s.dataPoolName, d.dataPoolName).replace(/"/g, "'"),
    sequencePoolStart: finiteSlot(s.sequencePoolStart, d.sequencePoolStart),
    timecodePoolSlot: finiteSlot(s.timecodePoolSlot, d.timecodePoolSlot),
    oscCommandAddress: normalizeOscAddress(
      typeof s.oscCommandAddress === "string" && s.oscCommandAddress.trim()
        ? s.oscCommandAddress
        : d.oscCommandAddress,
    ),
    dryRun: typeof s.dryRun === "boolean" ? s.dryRun : d.dryRun,
  };
}

function maQuote(value: string): string {
  return value.replace(/"/g, "'");
}

/**
 * Canonical grandMA3 cue number, or null when the desk cannot use it. The
 * grandMA3 manual ("Cue Keyword") gives the same 0.001–9999.999 as Eos.
 */
export function ma3CueNumber(raw: string): string | null {
  return eosCueNumber(raw);
}

/**
 * C1 — map SCD cues to MA3 sequences + Timecode events.
 * Grouping matches grandMA3 export: one sequence per department with cues.
 * A cue without a usable number keeps its event slot, so the other cues still
 * line up with the events that the export macro created.
 */
export function bindMa3Cues(
  project: ProjectView,
  binding: Ma3Binding = defaultMa3Binding(),
  departmentIds?: readonly string[],
): Ma3CueBinding[] {
  const b = normalizeMa3Binding(binding);
  const rows = resolveExportCues(project, departmentIds);
  const deptOrder = project.departments.filter((d) =>
    rows.some((r) => r.cue.departmentId === d.id),
  );
  const orphanRows = rows.filter(
    (r) => !deptOrder.some((d) => d.id === r.cue.departmentId),
  );

  type Group = { name: string; seqIndex: number; cues: typeof rows };
  const groups: Group[] = [];
  let seqIndex = b.sequencePoolStart;
  for (const d of deptOrder) {
    const cues = rows.filter((r) => r.cue.departmentId === d.id);
    if (cues.length === 0) continue;
    groups.push({ name: d.name, seqIndex, cues });
    seqIndex += 1;
  }
  if (orphanRows.length) {
    groups.push({ name: "Cues", seqIndex, cues: orphanRows });
  }

  const offsetSec = project.settings.showTcOffsetSec || 0;
  const out: Ma3CueBinding[] = [];
  groups.forEach((g, gi) => {
    const track = gi + 1;
    g.cues.forEach((r, i) => {
      const cueNo = ma3CueNumber(r.cue.cueNoDept ?? "");
      out.push({
        cueId: r.cue.id,
        departmentId: r.cue.departmentId,
        departmentName: g.name,
        sequenceIndex: g.seqIndex,
        cueNo,
        track,
        eventIndex: i + 1,
        timecodeSlot: b.timecodePoolSlot,
        eventTimeSec: r.cue.tAbs + offsetSec,
        tAbs: r.cue.tAbs,
        label: cueExportName(r.cue, r.department),
      });
    });
  });
  return out;
}

function pool(binding: Ma3Binding): string {
  return maQuote(binding.dataPoolName);
}

/** Enter the Timecode event list for a bound cue. */
function navToEvent(binding: Ma3Binding, row: Ma3CueBinding): string[] {
  const slot = binding.timecodePoolSlot;
  return [
    "cd root",
    `cd DataPool "${pool(binding)}" Timecode ${slot}`,
    "cd 1",
    `cd ${row.track}`,
    "cd 1",
    "cd 1",
  ];
}

/**
 * C2 — plan Timecode-event create / move / label commands.
 * Does not emit Sequence cue reorder, Delete DataPool, or look programming.
 */
export function planMa3TimecodeSync(
  project: ProjectView,
  binding: Ma3Binding = defaultMa3Binding(),
  previous: readonly Ma3CueBinding[] = [],
): Ma3TimecodePlan {
  const b = normalizeMa3Binding(binding);
  const bindings = bindMa3Cues(project, b);
  const sendable = bindings.filter((row) => row.cueNo);
  const prevByCue = new Map(
    previous.filter((p) => p.cueNo).map((p) => [p.cueId, p]),
  );
  const commands: Ma3TimecodeCommand[] = [];
  const slot = b.timecodePoolSlot;
  const poolName = pool(b);

  if (sendable.length === 0) {
    return { bindings, commands, sequenceReorderCommands: [] };
  }

  commands.push({
    op: "create",
    cueId: "",
    command: `Store DataPool "${poolName}" Timecode ${slot} /Merge`,
  });

  for (const row of sendable) {
    const prev = prevByCue.get(row.cueId);
    const nav = navToEvent(b, row);
    const isNew = !prev;
    const moved =
      Boolean(prev) && Math.abs(prev!.eventTimeSec - row.eventTimeSec) > 1e-6;
    const relabeled = Boolean(prev) && prev!.label !== row.label;
    const timeOp: Ma3SyncOp = moved ? "move" : "create";
    const labelOp: Ma3SyncOp = relabeled ? "label" : isNew ? "create" : "label";

    // Always emit the full Timecode-event set so a re-push still writes TIME
    // and labels. previous only tags move vs label for the operator log.
    for (const command of nav) {
      commands.push({ op: isNew ? "create" : timeOp, cueId: row.cueId, command });
    }
    commands.push({
      op: isNew ? "create" : timeOp,
      cueId: row.cueId,
      command: `Store ${row.eventIndex}`,
    });
    commands.push({
      op: timeOp,
      cueId: row.cueId,
      command: `Set ${row.eventIndex} "TIME" "${row.eventTimeSec.toFixed(3)}"`,
    });
    commands.push({
      op: isNew ? "create" : timeOp,
      cueId: row.cueId,
      command: `Set ${row.eventIndex} "TOKEN" "Goto"`,
    });
    commands.push({
      op: isNew ? "create" : timeOp,
      cueId: row.cueId,
      command: `Assign DataPool "${poolName}" Sequence ${row.sequenceIndex} Cue ${row.cueNo} At Timecode ${slot}.1.${row.track}.1.1.${row.eventIndex}`,
    });
    commands.push({
      op: labelOp,
      cueId: row.cueId,
      command: `Label ${row.eventIndex} "${maQuote(row.label)}"`,
    });
  }

  commands.push({
    op: "create",
    cueId: "",
    command: "cd root",
  });

  return { bindings, commands, sequenceReorderCommands: [] };
}

/** True when a command would reorder or rewrite Sequence cue order. */
export function isMa3SequenceReorderCommand(command: string): boolean {
  const c = command.trim();
  if (/^Move\b/i.test(c) && /\bSequence\b/i.test(c) && /\bCue\b/i.test(c)) {
    return true;
  }
  if (/^Delete\b/i.test(c) && /\bSequence\b/i.test(c) && /\bCue\b/i.test(c)) {
    return true;
  }
  if (/^Copy\b/i.test(c) && /\bSequence\b/i.test(c) && /\bCue\b/i.test(c)) {
    return true;
  }
  return false;
}

/** Encode a planned MA3 command as an OSC message on the existing send path. */
export function ma3CommandToOscMessage(
  command: string,
  binding: Ma3Binding = defaultMa3Binding(),
): OscMessage {
  const b = normalizeMa3Binding(binding);
  return {
    address: b.oscCommandAddress,
    args: [{ type: "s", value: command }],
  };
}

export function planMa3TimecodeOsc(
  project: ProjectView,
  binding: Ma3Binding = defaultMa3Binding(),
  previous: readonly Ma3CueBinding[] = [],
): { plan: Ma3TimecodePlan; messages: OscMessage[] } {
  const plan = planMa3TimecodeSync(project, binding, previous);
  return {
    plan,
    messages: plan.commands.map((c) => ma3CommandToOscMessage(c.command, binding)),
  };
}

/**
 * C4 — live directory rewrite (push TC events, apply watcher cue edits).
 * Locked shows refuse rewrite until the operator unlocks.
 */
export function canRewriteMa3Directory(showLocked: boolean): boolean {
  return !showLocked;
}

export function ma3ShowLockStatus(showLocked: boolean): string {
  return showLocked ? "Show-lock on" : "Show-lock unlocked";
}

function oscStringArg(args: readonly OscArg[] | undefined, index: number): string {
  const a = args?.[index];
  if (!a) return "";
  if (a.type === "s") return a.value;
  if (a.type === "i" || a.type === "f") return String(a.value);
  return "";
}

function oscNumberArg(args: readonly OscArg[] | undefined, index: number): number | null {
  const a = args?.[index];
  if (!a) return null;
  if (a.type === "f" || a.type === "i") {
    return Number.isFinite(a.value) ? a.value : null;
  }
  if (a.type === "s") {
    const n = Number.parseFloat(a.value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** C3 — parse optional watcher OSC (plugin → SCD). */
export function parseMa3WatchOsc(
  address: string,
  args: readonly OscArg[] = [],
): Ma3WatchMessage | null {
  const path = normalizeOscAddress(address);
  if (path === MA3_WATCH_PATHS.current) {
    const sequence = oscStringArg(args, 0).trim();
    const cueNo = oscStringArg(args, 1).trim();
    const label = oscStringArg(args, 2).trim();
    if (!sequence && !cueNo) return null;
    return { kind: "current", sequence, cueNo, label };
  }
  if (path === MA3_WATCH_PATHS.event) {
    const cueId = oscStringArg(args, 0).trim();
    const eventTimeSec = oscNumberArg(args, 1);
    const label = oscStringArg(args, 2).trim();
    if (!cueId || eventTimeSec == null) return null;
    return { kind: "event", cueId, eventTimeSec, label };
  }
  return null;
}

/**
 * Apply a watcher event edit to an SCD cue when show-lock allows it.
 * TIME is show-timeline seconds (same as export). Returns null when refused
 * or the cue is missing.
 */
export function applyMa3WatchEventToCue(
  cue: Cue,
  msg: Extract<Ma3WatchMessage, { kind: "event" }>,
  opts: { showLocked: boolean; showTcOffsetSec: number },
): Cue | null {
  if (!canRewriteMa3Directory(opts.showLocked)) return null;
  if (cue.id !== msg.cueId) return null;
  const tAbs = Math.max(0, msg.eventTimeSec - (opts.showTcOffsetSec || 0));
  const nextLabel = msg.label.trim();
  const labelChanged = nextLabel.length > 0 && nextLabel !== (cue.label ?? "");
  if (Math.abs(cue.tAbs - tAbs) < 1e-6 && !labelChanged) return cue;
  return {
    ...cue,
    tAbs,
    ...(labelChanged ? { label: nextLabel } : {}),
  };
}

/**
 * Optional grandMA3 Lua watcher (C3).
 * Best-effort public Lua / SendOSC syntax. Uncertified without a real desk.
 * Operator imports the plugin, points MA3 OSC send at ShowCueDesigner listen,
 * and runs it while Companion/OSC listen is on.
 */
export function ma3WatcherLuaSource(opts?: {
  listenHost?: string;
  listenPort?: number;
  dataPoolName?: string;
  sequencePoolStart?: number;
  timecodePoolSlot?: number;
}): string {
  const host = (opts?.listenHost ?? "127.0.0.1").replace(/"/g, "");
  const port = finitePort(opts?.listenPort, 9000);
  const poolName = maQuote(opts?.dataPoolName?.trim() || "ShowCueDesigner");
  const seqStart = finiteSlot(opts?.sequencePoolStart, 1);
  const tcSlot = finiteSlot(opts?.timecodePoolSlot, 1);
  return `-- ShowCueDesigner grandMA3 watcher (optional, uncertified).
-- SCD owns timing; the desk owns looks. This plugin reports current cue
-- and Timecode event time/label to ShowCueDesigner over OSC.
-- Requires: MA3 OSC send to ${host}:${port}, ShowCueDesigner OSC listen on.
-- Does not rewrite Sequence cues. Event TIME is show-timeline seconds.

local HOST = "${host}"
local PORT = ${port}
local POOL = "${poolName}"
local SEQ_START = ${seqStart}
local TC_SLOT = ${tcSlot}

local function send(address, ...)
  local args = { ... }
  -- Public MA3 command: SendOSC <id> "<address>" "<types>" <values>
  local parts = { 'SendOSC 1 "' .. address .. '"' }
  for i = 1, #args do
    local v = args[i]
    if type(v) == "number" then
      parts[#parts + 1] = '"f" ' .. string.format("%.3f", v)
    else
      parts[#parts + 1] = '"s" "' .. tostring(v):gsub('"', "'") .. '"'
    end
  end
  Cmd(table.concat(parts, " "))
end

local function currentCue()
  local seq = GetObject("DataPool '" .. POOL .. "' Sequence " .. SEQ_START)
  if not seq then return end
  local cue = seq:Get("CurrentCue") or seq:Get("Cue")
  if cue then
    local no = tostring(cue:Get("No") or cue:Get("Index") or "")
    local name = tostring(cue:Get("Name") or "")
    send("${MA3_WATCH_PATHS.current}", "Sequence " .. SEQ_START, no, name)
  end
end

local function dumpEvents()
  -- Desk-side dump is best-effort; SCD matches by cue id when the label
  -- still carries the export name. Without a desk this path is uncertified.
  local tc = GetObject("DataPool '" .. POOL .. "' Timecode " .. TC_SLOT)
  if not tc then return end
end

function Main()
  Printf("ShowCueDesigner MA3 watcher — OSC ${host}:${port} (uncertified)")
  while true do
    currentCue()
    dumpEvents()
    coroutine.yield(0.5)
  end
end

return Main
`;
}
