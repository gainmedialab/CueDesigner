/**
 * Hog and Avolites live Go (Phase C7) — optional, next to File → Export.
 *
 * Only commands the desk makers publish are used:
 * - Hog 4: OSC `/hog/playback/go/0/<cuelist>.<cue>` (Hog 4 manual,
 *   "OSC Playback Mappings": goto a specific cue in a list).
 * - Avolites Titan: Titan has no OSC input. Its WebAPI (HTTP, port 4430) runs
 *   `Playbacks/DoesCueExist`, `CueLists/SetNextCue`, then `CueLists/Play`
 *   (api.avolites.com). The check matters: SetNextCue ignores a missing cue
 *   without an error, so Play alone would run whichever cue was next.
 *
 * Nothing here writes labels, times or looks, and nothing reads the desk's cue
 * directory. This is not a certified live desk link.
 */

import type { OscMessage } from "./osc.js";
import type { OscSendStatus } from "./oscSend.js";
import {
  departmentLibraryOscArmed,
  pinBoundDepartment,
  resolveBoundDepartment,
} from "./departments.js";
import { cueExportName, resolveExportCues } from "./export/helpers.js";
import { showModeAllowsLibraryOscFire, type AppEditMode } from "./showMode.js";
import type { Cue, Department, ProjectView } from "./types.js";

export type DeskGoKind = "hog" | "avolites";

export const DESK_GO_KINDS: readonly DeskGoKind[] = ["hog", "avolites"];

export interface DeskGoBinding {
  /** Desk host. */
  host: string;
  /** Hog OSC In port (UDP), or Titan WebAPI port (TCP). */
  port: number;
  /** Hog cuelist number, or the User Number of the Titan cue list playback. */
  cueList: number;
  /**
   * Department whose cues are on this list. Cue numbers repeat across
   * departments, so one list never takes more than one.
   */
  departmentId?: string;
  /** When true, plan and log without sending. */
  dryRun: boolean;
  /** When true, playhead crossing sends Go. Off so opening a show is safe. */
  fireEnabled: boolean;
}

export type DeskGoBindings = Record<DeskGoKind, DeskGoBinding>;

export interface DeskGoProfile {
  /** Short desk name used in menus and status lines. */
  name: string;
  defaultPort: number;
  /** What `cueList` means on this desk. */
  listLabel: string;
  portLabel: string;
  /** Name used for the desk's cue numbers. */
  cueNumberName: string;
  web: string;
}

export const DESK_GO_PROFILES: Readonly<Record<DeskGoKind, DeskGoProfile>> = {
  hog: {
    name: "Hog",
    // ETC's Hog 4 setup articles use 7001 for OSC In.
    defaultPort: 7001,
    listLabel: "Cuelist number",
    portLabel: "Desk OSC In port",
    cueNumberName: "Hog cue number",
    web: "Live Hog Go needs the desktop app",
  },
  avolites: {
    name: "Avolites",
    defaultPort: 4430,
    listLabel: "Cue list User Number",
    portLabel: "Titan WebAPI port",
    cueNumberName: "Titan cue number",
    web: "Live Avolites Go needs the desktop app",
  },
};

export const DESK_GO_UNCERTIFIED =
  "Not a certified live desk link. ShowCueDesigner owns timing; the desk owns looks.";

const MAX_CUE_LIST = 9999;

export function defaultDeskGoBinding(kind: DeskGoKind): DeskGoBinding {
  return {
    host: "127.0.0.1",
    port: DESK_GO_PROFILES[kind].defaultPort,
    cueList: 1,
    dryRun: true,
    fireEnabled: false,
  };
}

function intInRange(v: unknown, max: number, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isInteger(n) && n >= 1 && n <= max ? n : fallback;
}

/** Sanitize a binding; missing or invalid values take the fallback's. */
export function normalizeDeskGoBinding(
  kind: DeskGoKind,
  raw: unknown,
  d: DeskGoBinding = defaultDeskGoBinding(kind),
): DeskGoBinding {
  if (!raw || typeof raw !== "object") return d;
  const s = raw as Record<string, unknown>;
  return {
    host: typeof s.host === "string" && s.host.trim() ? s.host.trim() : d.host,
    port: intInRange(s.port, 65535, d.port),
    cueList: intInRange(s.cueList, MAX_CUE_LIST, d.cueList),
    ...(typeof s.departmentId === "string" && s.departmentId
      ? { departmentId: s.departmentId }
      : {}),
    dryRun: typeof s.dryRun === "boolean" ? s.dryRun : d.dryRun,
    fireEnabled:
      typeof s.fireEnabled === "boolean" ? s.fireEnabled : d.fireEnabled,
  };
}

/** Both desk bindings, each with its department stored (Lighting by default). */
export function normalizeDeskGoBindings(
  raw: unknown,
  departments: readonly Department[],
): DeskGoBindings {
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const one = (kind: DeskGoKind) =>
    pinBoundDepartment(normalizeDeskGoBinding(kind, s[kind]), departments);
  return { hog: one("hog"), avolites: one("avolites") };
}

/**
 * Canonical cue number for the desk, or null. `5.1` and `5.10` are the same
 * cue; `5A` is null rather than a guess at cue 5.
 * Hog allows five digits before the decimal and four after (Hog manual,
 * "Recording Cues"). Titan publishes no limit, so this keeps to what its
 * single-precision cue number holds exactly enough: 9999.999.
 */
export function deskGoCueNumber(kind: DeskGoKind, raw: string): string | null {
  const pattern =
    kind === "hog"
      ? /^(\d{0,5})(?:\.(\d{1,4}))?$/
      : /^(\d{0,4})(?:\.(\d{1,3}))?$/;
  const m = raw.trim().match(pattern);
  if (!m) return null;
  const whole = Number(m[1] || 0);
  const decimals = (m[2] ?? "").replace(/0+$/, "");
  if (whole === 0 && !decimals) return null;
  return decimals ? `${whole}.${decimals}` : String(whole);
}

/** Hog goto: the list and cue are joined by a dot, so cue 5.1 is `1.5.1`. */
export function hogGoMessage(cueList: number, cueNo: string): OscMessage {
  return { address: `/hog/playback/go/0/${cueList}.${cueNo}`, args: [] };
}

export interface DeskGoRow {
  cueId: string;
  label: string;
  /** File-relative cue time. */
  tAbs: number;
  /** Desk cue number, or null when the cue has none the desk can hold. */
  cueNo: string | null;
}

/** Active-song cues of the bound department, in show order. */
export function deskGoRows(
  kind: DeskGoKind,
  project: ProjectView,
  binding: DeskGoBinding,
): DeskGoRow[] {
  const department = resolveBoundDepartment(project.departments, binding);
  if (!department) return [];
  return resolveExportCues(project, [department.id]).map(({ cue }) => ({
    cueId: cue.id,
    label: cueExportName(cue, department),
    tAbs: cue.tAbs,
    cueNo: deskGoCueNumber(kind, cue.cueNoDept ?? ""),
  }));
}

/** One Go, ready to send. */
export interface DeskGoPlan {
  cueLabel: string;
  cueList: number;
  cueNo: string;
}

export type DeskGoSkipReason =
  | "cue-disarmed"
  | "department-disarmed"
  | "department-missing"
  | "cue-number"
  | "show-mode";

export interface DeskGoSkip {
  cueLabel: string;
  reason: DeskGoSkipReason;
}

export function deskGoSkipText(kind: DeskGoKind, skip: DeskGoSkip): string {
  const { name, cueNumberName } = DESK_GO_PROFILES[kind];
  switch (skip.reason) {
    case "department-missing":
      return `${name} Go not sent: choose a department first.`;
    case "cue-disarmed":
      return `${name} Go not sent for ${skip.cueLabel}: cue is disarmed.`;
    case "department-disarmed":
      return `${name} Go not sent for ${skip.cueLabel}: department OSC is off.`;
    case "cue-number":
      return `${name} Go not sent for ${skip.cueLabel}: not a ${cueNumberName}.`;
    case "show-mode":
      return `${name} Go not sent for ${skip.cueLabel}: Show Mode gate.`;
  }
}

function planRow(
  row: DeskGoRow,
  cue: Cue | undefined,
  binding: DeskGoBinding,
  department: Department,
  editMode: AppEditMode,
): DeskGoPlan | DeskGoSkip {
  const skip = (reason: DeskGoSkipReason) => ({ cueLabel: row.label, reason });
  if (!showModeAllowsLibraryOscFire(editMode)) return skip("show-mode");
  if (cue?.osc?.armed === false) return skip("cue-disarmed");
  if (!departmentLibraryOscArmed(department)) {
    return skip("department-disarmed");
  }
  if (!row.cueNo) return skip("cue-number");
  return { cueLabel: row.label, cueList: binding.cueList, cueNo: row.cueNo };
}

/**
 * Plan Go for bound cues crossed in (prevT, nextT], the same window as
 * library OSC. Empty unless "Go on playhead" is on.
 */
export function planDeskGoForCrossing(
  kind: DeskGoKind,
  project: ProjectView,
  prevT: number,
  nextT: number,
  binding: DeskGoBinding,
  editMode: AppEditMode = "edit",
): { plans: DeskGoPlan[]; skips: DeskGoSkip[] } {
  const plans: DeskGoPlan[] = [];
  const skips: DeskGoSkip[] = [];
  if (!binding.fireEnabled || !(nextT > prevT)) return { plans, skips };
  const crossed = (tAbs: number) => tAbs > prevT && tAbs <= nextT;
  const department = resolveBoundDepartment(project.departments, binding);
  if (!department) {
    if (project.cues.some((c) => crossed(c.tAbs))) {
      skips.push({ cueLabel: "", reason: "department-missing" });
    }
    return { plans, skips };
  }
  for (const row of deskGoRows(kind, project, binding)) {
    if (!crossed(row.tAbs)) continue;
    const cue = project.cues.find((c) => c.id === row.cueId);
    const result = planRow(row, cue, binding, department, editMode);
    if ("reason" in result) skips.push(result);
    else plans.push(result);
  }
  return { plans, skips };
}

/** Cue the manual Go button sends: the first one at or after the playhead. */
export function nextDeskGoRow(
  rows: readonly DeskGoRow[],
  playheadSec: number,
): DeskGoRow | null {
  return rows.find((r) => r.tAbs >= playheadSec - 1e-6) ?? null;
}

/** Plan the manual Go. Same gates as the playhead, except "Go on playhead". */
export function planNextDeskGo(
  kind: DeskGoKind,
  project: ProjectView,
  playheadSec: number,
  binding: DeskGoBinding,
  editMode: AppEditMode = "edit",
): DeskGoPlan | DeskGoSkip | null {
  const department = resolveBoundDepartment(project.departments, binding);
  if (!department) return { cueLabel: "", reason: "department-missing" };
  const row = nextDeskGoRow(deskGoRows(kind, project, binding), playheadSec);
  if (!row) return null;
  const cue = project.cues.find((c) => c.id === row.cueId);
  return planRow(row, cue, binding, department, editMode);
}

export interface DeskGoResult {
  plan: DeskGoPlan;
  /** Why the Go is not known to have run; null when the send went through. */
  error: string | null;
}

/** Status line for Go sent together. Any failure makes the line a failure. */
export function describeDeskGo(
  kind: DeskGoKind,
  binding: DeskGoBinding,
  results: readonly DeskGoResult[],
): OscSendStatus {
  const { name } = DESK_GO_PROFILES[kind];
  const target = `${binding.host}:${binding.port}`;
  const cues = (items: readonly DeskGoResult[]) =>
    `cue ${items.map((r) => r.plan.cueNo).join(", ")}`;
  const failed = results.filter((r) => r.error != null);
  if (failed.length > 0) {
    const of = results.length > 1 ? ` (${failed.length} of ${results.length})` : "";
    return {
      kind: "failed",
      text: `${name} Go failed for ${cues(failed)}${of}, ${target}. ${failed[0]!.error}`,
    };
  }
  if (binding.dryRun) {
    return {
      kind: "planned",
      text: `Dry-run: ${name} Go for ${cues(results)} not sent to ${target}.`,
    };
  }
  return {
    kind: "sent",
    text:
      kind === "hog"
        ? `Sent Hog Go for ${cues(results)} to ${target}. UDP does not confirm delivery.`
        : `Titan at ${target} accepted Go for ${cues(results)}.`,
  };
}
