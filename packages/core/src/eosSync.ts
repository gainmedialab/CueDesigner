/**
 * Eos OSC fire / follow + limited cue push (Phase C5).
 *
 * SCD owns timing and programming; the desk owns looks. Live I/O uses
 * public Eos OSC (ETC OSC Dictionary): `/eos/cue/<list>/<cue>/fire`,
 * outbound `/eos/out/active/cue/…`, and `/eos/set/cue/<list>/<cue>/label`
 * plus notes. This is not a certified live desk link.
 *
 * Limited push does not Record looks, write channel levels, create missing
 * cues, set fade times, delete or reorder cues, or write Event List
 * timecode. File → Export still writes Eos USITT ASCII.
 */

import type { OscArg, OscMessage } from "./osc.js";
import { normalizeOscAddress } from "./osc.js";
import { cueExportName, resolveExportCues } from "./export/helpers.js";
import {
  departmentLibraryOscArmed,
  pinBoundDepartment,
  resolveBoundDepartment,
} from "./departments.js";
import {
  showModeAllowsLibraryOscFire,
  type AppEditMode,
} from "./showMode.js";
import type { Cue, Department, ProjectView } from "./types.js";

/** Default Eos OSC UDP RX port (desk receives). Operator may change it. */
export const EOS_OSC_DEFAULT_PORT = 8000;

/** Web copy — live send uses desktop UDP, same as library OSC. */
export const EOS_SYNC_WEB = "Live Eos send needs the desktop app";

/** Honest operator copy — never claim a certified live link. */
export const EOS_SYNC_UNCERTIFIED =
  "Not a certified live desk link. ShowCueDesigner owns timing; the desk owns looks.";

/** Show-lock status when a rewrite is refused. */
export const EOS_SHOW_LOCK_BLOCKED =
  "Show-lock — unlock to push cue labels to Eos.";

/** Shown when the bound department is missing. */
export const EOS_DEPARTMENT_MISSING =
  "Choose a department for Eos. Nothing is fired, followed or pushed until you do.";

/** What limited push writes, and what it leaves on the desk / export path. */
export const EOS_PUSH_SCOPE =
  "Limited push writes cue labels and notes on the bound list via /eos/set/cue. It does not Record looks, set channel levels, create missing cues, set fade times, delete or reorder cues, or write Event List timecode. File → Export still writes Eos USITT ASCII, including fade times.";

export interface EosBinding {
  /** Desk host for OSC send. */
  host: string;
  /** Desk OSC UDP RX port. */
  port: number;
  /** Cue list that File → Export Eos also uses (list 1). */
  cueList: number;
  /**
   * Department whose cues are on this Eos list. Cue numbers repeat across
   * departments, so one list never takes more than one. Absent means the
   * Lighting department.
   */
  departmentId?: string;
  /** When true, plan and log OSC without sending UDP. */
  dryRun: boolean;
  /**
   * When true, playhead crossing fires bound Eos cues.
   * Default off so opening a show does not fire the desk.
   */
  fireEnabled: boolean;
}

/** One SCD cue mapped onto an Eos cue list number. */
export interface EosCueBinding {
  cueId: string;
  departmentId: string;
  departmentName: string;
  cueList: number;
  /** Eos cue number, or null when the SCD number is not a plain Eos one. */
  cueNo: string | null;
  /** File-relative cue time. */
  tAbs: number;
  /** Show-timeline seconds (file abs + Start TC). */
  eventTimeSec: number;
  label: string;
  note: string;
}

export type EosPushOp = "label" | "notes";

export interface EosPushCommand {
  op: EosPushOp;
  cueId: string;
  message: OscMessage;
}

export interface EosPushPlan {
  bindings: EosCueBinding[];
  commands: EosPushCommand[];
  /** Always empty — C5 never emits Record / Chan / At / Delete / Time. */
  unsafeCommands: string[];
}

export type EosFollowMessage = {
  cueList: number | null;
  cueNo: string;
  label: string;
  /** Active-cue fade percent 0–1 when the desk sent it. */
  percent: number | null;
  source: "active" | "active-text" | "event-fire" | "pending";
};

export type EosFireSkipReason =
  | "fire-disabled"
  | "cue-disarmed"
  | "department-disarmed"
  | "department-missing"
  | "cue-number"
  | "show-mode";

export interface EosFirePlan {
  cueId: string;
  cueLabel: string;
  cueList: number;
  cueNo: string;
  message: OscMessage;
}

export function defaultEosBinding(): EosBinding {
  return {
    host: "127.0.0.1",
    port: EOS_OSC_DEFAULT_PORT,
    cueList: 1,
    dryRun: true,
    fireEnabled: false,
  };
}

function finitePort(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  const p = Math.trunc(n);
  if (p < 1 || p > 65535) return fallback;
  return p;
}

function finiteList(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.floor(n));
}

/** Sanitize a stored binding; missing / legacy files get defaults. */
export function normalizeEosBinding(raw: unknown): EosBinding {
  const d = defaultEosBinding();
  if (!raw || typeof raw !== "object") return d;
  const s = raw as Record<string, unknown>;
  const host =
    typeof s.host === "string" && s.host.trim() ? s.host.trim() : d.host;
  return {
    host,
    port: finitePort(s.port, d.port),
    cueList: finiteList(s.cueList, d.cueList),
    ...(typeof s.departmentId === "string" && s.departmentId
      ? { departmentId: s.departmentId }
      : {}),
    dryRun: typeof s.dryRun === "boolean" ? s.dryRun : d.dryRun,
    fireEnabled:
      typeof s.fireEnabled === "boolean" ? s.fireEnabled : d.fireEnabled,
  };
}

export function pinEosDepartment(
  binding: EosBinding,
  departments: readonly Department[],
): EosBinding {
  return pinBoundDepartment(binding, departments);
}

/** Bound department, or null when the operator must choose one. */
export function resolveEosDepartment(
  departments: readonly Department[],
  binding: EosBinding,
): Department | null {
  return resolveBoundDepartment(departments, binding);
}

/**
 * Canonical Eos cue number: 0.001–9999.999 (Eos manual, "Cue Numbering")
 * without padding zeros, so `5.1` and `5.10` are the same cue. Anything else
 * (such as `5A`) is null rather than a guess at another cue.
 */
export function eosCueNumber(raw: string): string | null {
  const m = raw.trim().match(/^(\d{0,4})(?:\.(\d{1,3}))?$/);
  if (!m) return null;
  const whole = Number(m[1] || 0);
  const decimals = (m[2] ?? "").replace(/0+$/, "");
  if (whole === 0 && !decimals) return null;
  return decimals ? `${whole}.${decimals}` : String(whole);
}

function eosLabelText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/"/g, "'")
    .trim();
}

/**
 * Map the bound department’s active-song cues onto one Eos cue list.
 * Unlike the export, a cue without a plain Eos number is not given one from
 * its position: live, that would fire an unrelated desk cue.
 */
export function bindEosCues(
  project: ProjectView,
  binding: EosBinding = defaultEosBinding(),
): EosCueBinding[] {
  const b = normalizeEosBinding(binding);
  const department = resolveEosDepartment(project.departments, b);
  if (!department) return [];
  const rows = resolveExportCues(project, [department.id]);
  const offsetSec = project.settings.showTcOffsetSec || 0;
  return rows.map((r) => {
    const cueNo = eosCueNumber(r.cue.cueNoDept ?? "");
    const label =
      eosLabelText(cueExportName(r.cue, department)) || `Cue ${cueNo ?? "?"}`;
    return {
      cueId: r.cue.id,
      departmentId: r.cue.departmentId,
      departmentName: department.name,
      cueList: b.cueList,
      cueNo,
      tAbs: r.cue.tAbs,
      eventTimeSec: r.cue.tAbs + offsetSec,
      label,
      note: eosLabelText(r.cue.note ?? ""),
    };
  });
}

/** Bound cues that share one Eos cue, in show order. Display only. */
export function eosSharedCueNumbers(
  rows: readonly EosCueBinding[],
): { cueNo: string; rows: EosCueBinding[] }[] {
  const byNumber = new Map<string, EosCueBinding[]>();
  for (const row of rows) {
    if (!row.cueNo) continue;
    byNumber.set(row.cueNo, [...(byNumber.get(row.cueNo) ?? []), row]);
  }
  return [...byNumber]
    .filter(([, shared]) => shared.length > 1)
    .map(([cueNo, shared]) => ({ cueNo, rows: shared }));
}

/** Public Eos fire address, or null when the cue number is not an Eos one. */
export function eosCueFireAddress(
  cueList: number,
  cueNo: string,
): string | null {
  const n = eosCueNumber(cueNo);
  return n ? `/eos/cue/${finiteList(cueList, 1)}/${n}/fire` : null;
}

export function eosCueFireMessage(
  cueList: number,
  cueNo: string,
): OscMessage | null {
  const address = eosCueFireAddress(cueList, cueNo);
  return address ? { address, args: [] } : null;
}

/** Public Eos label set: `/eos/set/cue/<list>/<cue>/label`. */
export function eosCueLabelMessage(
  cueList: number,
  cueNo: string,
  label: string,
): OscMessage | null {
  const n = eosCueNumber(cueNo);
  if (!n) return null;
  return {
    address: `/eos/set/cue/${finiteList(cueList, 1)}/${n}/label`,
    args: [{ type: "s", value: eosLabelText(label) || `Cue ${cueNo}` }],
  };
}

/** Public Eos notes set: `/eos/set/cue/<list>/<cue>/notes`. */
export function eosCueNotesMessage(
  cueList: number,
  cueNo: string,
  note: string,
): OscMessage | null {
  const n = eosCueNumber(cueNo);
  if (!n) return null;
  return {
    address: `/eos/set/cue/${finiteList(cueList, 1)}/${n}/notes`,
    args: [{ type: "s", value: eosLabelText(note) }],
  };
}

/**
 * Limited cue push: labels, plus notes when the SCD cue has a note.
 * Does not Record, write looks, create cues, or set fade / wait / follow.
 */
export function planEosCuePush(
  project: ProjectView,
  binding: EosBinding = defaultEosBinding(),
): EosPushPlan {
  const b = normalizeEosBinding(binding);
  const bindings = bindEosCues(project, b);
  const commands: EosPushCommand[] = [];
  for (const row of bindings) {
    if (!row.cueNo) continue;
    const label = eosCueLabelMessage(row.cueList, row.cueNo, row.label);
    if (label) commands.push({ op: "label", cueId: row.cueId, message: label });
    const notes = row.note
      ? eosCueNotesMessage(row.cueList, row.cueNo, row.note)
      : null;
    if (notes) commands.push({ op: "notes", cueId: row.cueId, message: notes });
  }
  return { bindings, commands, unsafeCommands: [] };
}

/** True when a message would program looks, Record, or rewrite cue order. */
export function isEosUnsafePushMessage(message: OscMessage): boolean {
  const path = normalizeOscAddress(message.address).toLowerCase();
  if (path === "/eos/cmd" || path.startsWith("/eos/cmd/")) return true;
  if (path === "/eos/newcmd" || path.startsWith("/eos/newcmd/")) return true;
  if (path.includes("/chan") || path.includes("/param")) return true;
  if (/\brecord\b/i.test(path)) return true;
  const str = message.args.find((a) => a.type === "s");
  if (str && str.type === "s") {
    if (/\b(record|chan|delete|at\s+\d)/i.test(str.value)) return true;
  }
  return false;
}

/**
 * C4 lesson — live directory rewrite (label / notes push).
 * Locked shows refuse rewrite until the operator unlocks.
 * Fire and follow stay operate tools.
 */
export function canRewriteEosDirectory(showLocked: boolean): boolean {
  return !showLocked;
}

export function eosShowLockStatus(showLocked: boolean): string {
  return showLocked ? "Show-lock on" : "Show-lock unlocked";
}

/**
 * Eos fire reuses library OSC arm:
 * department OSC off skips; a disarmed library binding on the cue skips.
 * Cues without a library action still fire when the department is armed.
 */
export function cueEosArmedForFire(
  cue: Cue,
  departments?: readonly Department[],
): boolean {
  if (cue.osc?.armed === false) return false;
  if (!departments) return true;
  return departmentLibraryOscArmed(
    departments.find((d) => d.id === cue.departmentId),
  );
}

export function eosFireSkipReason(
  cue: Cue,
  binding: EosBinding,
  departments?: readonly Department[],
  editMode: AppEditMode = "edit",
): EosFireSkipReason | null {
  if (!normalizeEosBinding(binding).fireEnabled) return "fire-disabled";
  if (!showModeAllowsLibraryOscFire(editMode)) return "show-mode";
  if (cue.osc?.armed === false) return "cue-disarmed";
  if (
    departments &&
    !departmentLibraryOscArmed(
      departments.find((d) => d.id === cue.departmentId),
    )
  ) {
    return "department-disarmed";
  }
  if (!eosCueNumber(cue.cueNoDept ?? "")) return "cue-number";
  return null;
}

export function eosFireSkipLogLine(
  cueLabel: string,
  reason: EosFireSkipReason,
): string {
  if (reason === "fire-disabled") {
    return `[skip] Eos fire ${cueLabel}: Fire on playhead is off`;
  }
  if (reason === "cue-disarmed") {
    return `[skip] Eos fire ${cueLabel}: cue disarmed`;
  }
  if (reason === "department-disarmed") {
    return `[skip] Eos fire ${cueLabel}: department OSC off`;
  }
  if (reason === "department-missing") {
    return `[skip] Eos fire: no department chosen in Eos I/O`;
  }
  if (reason === "cue-number") {
    return `[skip] Eos fire ${cueLabel}: not an Eos cue number`;
  }
  return `[skip] Eos fire ${cueLabel}: Show Mode gate`;
}

/**
 * Plan Eos fires for bound cues crossed in (prevT, nextT].
 * Same forward-crossing window as library OSC.
 */
export function planEosFiresForCrossing(
  project: ProjectView,
  prevT: number,
  nextT: number,
  binding: EosBinding = defaultEosBinding(),
  editMode: AppEditMode = "edit",
): { fires: EosFirePlan[]; skips: { cueLabel: string; reason: EosFireSkipReason }[] } {
  const b = normalizeEosBinding(binding);
  const fires: EosFirePlan[] = [];
  const skips: { cueLabel: string; reason: EosFireSkipReason }[] = [];
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT)) || !(nextT > prevT)) {
    return { fires, skips };
  }
  const crossed = (tAbs: number) => tAbs > prevT && tAbs <= nextT;
  if (!resolveEosDepartment(project.departments, b)) {
    if (b.fireEnabled && project.cues.some((c) => crossed(c.tAbs))) {
      skips.push({ cueLabel: "", reason: "department-missing" });
    }
    return { fires, skips };
  }
  const rows = bindEosCues(project, b);
  const byId = new Map(project.cues.map((c) => [c.id, c]));
  for (const row of rows) {
    if (!crossed(row.tAbs)) continue;
    const cue = byId.get(row.cueId);
    if (!cue) continue;
    const reason = eosFireSkipReason(cue, b, project.departments, editMode);
    if (reason) {
      if (reason !== "fire-disabled") {
        skips.push({ cueLabel: row.label, reason });
      }
      continue;
    }
    const message = row.cueNo && eosCueFireMessage(row.cueList, row.cueNo);
    if (!row.cueNo || !message) continue;
    fires.push({
      cueId: row.cueId,
      cueLabel: row.label,
      cueList: row.cueList,
      cueNo: row.cueNo,
      message,
    });
  }
  return { fires, skips };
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

/**
 * Label from Eos active-cue text. ETC documents the tail as `<duration>` or
 * `<duration> <percent>%`, for example `Label 5.0` and `Label 5.00 100%`.
 * A lone whole number stays, because it can be part of the label (`Scene 2`).
 */
function eosActiveTextLabel(text: string): string {
  return text
    .trim()
    .replace(
      /(?:^|\s+)(?:(?:\d+:)*\d+(?:\.\d+)?\s+\d+(?:\.\d+)?%|(?:\d+:)*\d+\.\d+|\d+(?:\.\d+)?%)$/,
      "",
    )
    .trim();
}

/**
 * Parse public Eos outbound OSC used for follow (display-only).
 * Does not rewrite SCD cue times or labels.
 */
export function parseEosFollowOsc(
  address: string,
  args: readonly OscArg[] = [],
): EosFollowMessage | null {
  const path = normalizeOscAddress(address);
  const active = path.match(/^\/eos\/out\/active\/cue\/(\d+)\/([^/]+)$/);
  if (active) {
    const cueNo = eosCueNumber(active[2] ?? "");
    if (!cueNo) return null;
    return {
      cueList: Number.parseInt(active[1] ?? "1", 10),
      cueNo,
      label: "",
      percent: oscNumberArg(args, 0),
      source: "active",
    };
  }
  const pending = path.match(/^\/eos\/out\/pending\/cue\/(\d+)\/([^/]+)$/);
  if (pending) {
    const cueNo = eosCueNumber(pending[2] ?? "");
    if (!cueNo) return null;
    return {
      cueList: Number.parseInt(pending[1] ?? "1", 10),
      cueNo,
      label: "",
      percent: null,
      source: "pending",
    };
  }
  const eventFire = path.match(
    /^\/eos\/out\/event\/cue\/(\d+)\/([^/]+)\/fire$/,
  );
  if (eventFire) {
    const cueNo = eosCueNumber(eventFire[2] ?? "");
    if (!cueNo) return null;
    return {
      cueList: Number.parseInt(eventFire[1] ?? "1", 10),
      cueNo,
      label: oscStringArg(args, 0).trim(),
      percent: null,
      source: "event-fire",
    };
  }
  if (path === "/eos/out/active/cue/text") {
    const text = oscStringArg(args, 0).trim();
    const m = text.match(/^(\d+)\/([\d.]+)(?:\s+(.*))?$/);
    const cueNo = eosCueNumber(m?.[2] ?? "");
    if (!m || !cueNo) return null;
    return {
      cueList: Number.parseInt(m[1] ?? "1", 10),
      cueNo,
      label: eosActiveTextLabel(m[3] ?? ""),
      percent: null,
      source: "active-text",
    };
  }
  return null;
}

/** Match a follow message to a bound SCD cue (list + cue number). */
export function matchEosFollowToBinding(
  follow: EosFollowMessage,
  rows: readonly EosCueBinding[],
): EosCueBinding | null {
  const list = follow.cueList;
  return (
    rows.find(
      (r) =>
        r.cueNo === follow.cueNo && (list == null || r.cueList === list),
    ) ?? null
  );
}

export function formatEosFollowStatus(follow: EosFollowMessage): string {
  const list = follow.cueList != null ? `${follow.cueList}/` : "";
  const label = follow.label ? ` ${follow.label}` : "";
  const pct =
    follow.percent != null && follow.source === "active"
      ? ` ${(follow.percent * 100).toFixed(0)}%`
      : "";
  const kind = follow.source === "pending" ? "pending" : "active";
  return `Eos ${kind}: ${list}${follow.cueNo}${label}${pct}`;
}
