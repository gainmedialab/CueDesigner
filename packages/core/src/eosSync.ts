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
import {
  cueExportName,
  deskCueNumber,
  resolveExportCues,
} from "./export/helpers.js";
import { departmentLibraryOscArmed } from "./departments.js";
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
  /** When true, plan and log OSC without sending UDP. */
  dryRun: boolean;
  /**
   * When true, playhead crossing fires bound Eos cues.
   * Default off so opening a show does not fire the desk.
   */
  fireEnabled: boolean;
}

/** One SCD cue mapped onto an Eos cue list number (same grouping as export). */
export interface EosCueBinding {
  cueId: string;
  departmentId: string;
  departmentName: string;
  cueList: number;
  /** Desk cue number (same as Eos USITT export). */
  cueNo: string;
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
    dryRun: typeof s.dryRun === "boolean" ? s.dryRun : d.dryRun,
    fireEnabled:
      typeof s.fireEnabled === "boolean" ? s.fireEnabled : d.fireEnabled,
  };
}

function eosPathToken(value: string): string {
  return value.replace(/[^0-9.]/g, "") || "1";
}

function eosLabelText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/"/g, "'")
    .trim();
}

/**
 * Map the active song’s cues onto one Eos cue list.
 * Cue numbers match File → Export Eos USITT ASCII (`deskCueNumber`).
 */
export function bindEosCues(
  project: ProjectView,
  binding: EosBinding = defaultEosBinding(),
  departmentIds?: readonly string[],
): EosCueBinding[] {
  const b = normalizeEosBinding(binding);
  const rows = resolveExportCues(project, departmentIds);
  const offsetSec = project.settings.showTcOffsetSec || 0;
  return rows.map((r, i) => {
    const cueNo = deskCueNumber(r.cue, i + 1);
    const label =
      eosLabelText(cueExportName(r.cue, r.department)) || `Cue ${cueNo}`;
    return {
      cueId: r.cue.id,
      departmentId: r.cue.departmentId,
      departmentName: r.department?.name ?? "Cues",
      cueList: b.cueList,
      cueNo,
      tAbs: r.cue.tAbs,
      eventTimeSec: r.cue.tAbs + offsetSec,
      label,
      note: eosLabelText(r.cue.note ?? ""),
    };
  });
}

/** Public Eos fire address for a bound cue. */
export function eosCueFireAddress(cueList: number, cueNo: string): string {
  return `/eos/cue/${finiteList(cueList, 1)}/${eosPathToken(cueNo)}/fire`;
}

export function eosCueFireMessage(
  cueList: number,
  cueNo: string,
): OscMessage {
  return { address: eosCueFireAddress(cueList, cueNo), args: [] };
}

/** Public Eos label set: `/eos/set/cue/<list>/<cue>/label`. */
export function eosCueLabelMessage(
  cueList: number,
  cueNo: string,
  label: string,
): OscMessage {
  return {
    address: `/eos/set/cue/${finiteList(cueList, 1)}/${eosPathToken(cueNo)}/label`,
    args: [{ type: "s", value: eosLabelText(label) || `Cue ${cueNo}` }],
  };
}

/** Public Eos notes set: `/eos/set/cue/<list>/<cue>/notes`. */
export function eosCueNotesMessage(
  cueList: number,
  cueNo: string,
  note: string,
): OscMessage {
  return {
    address: `/eos/set/cue/${finiteList(cueList, 1)}/${eosPathToken(cueNo)}/notes`,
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
    commands.push({
      op: "label",
      cueId: row.cueId,
      message: eosCueLabelMessage(row.cueList, row.cueNo, row.label),
    });
    if (row.note) {
      commands.push({
        op: "notes",
        cueId: row.cueId,
        message: eosCueNotesMessage(row.cueList, row.cueNo, row.note),
      });
    }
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
  const rows = bindEosCues(project, b);
  const byId = new Map(project.cues.map((c) => [c.id, c]));
  for (const row of rows) {
    if (!(row.tAbs > prevT && row.tAbs <= nextT)) continue;
    const cue = byId.get(row.cueId);
    if (!cue) continue;
    const reason = eosFireSkipReason(cue, b, project.departments, editMode);
    if (reason) {
      if (reason !== "fire-disabled") {
        skips.push({ cueLabel: row.label, reason });
      }
      continue;
    }
    fires.push({
      cueId: row.cueId,
      cueLabel: row.label,
      cueList: row.cueList,
      cueNo: row.cueNo,
      message: eosCueFireMessage(row.cueList, row.cueNo),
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

function parseCueNoToken(raw: string): string | null {
  const t = raw.trim();
  if (!t || !/^\d+(\.\d+)?$/.test(t)) return null;
  return t;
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
    const cueNo = parseCueNoToken(active[2] ?? "");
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
    const cueNo = parseCueNoToken(pending[2] ?? "");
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
    const cueNo = parseCueNoToken(eventFire[2] ?? "");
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
    const m = text.match(/^(\d+)\/(\d+(?:\.\d+)?)\s*(.*)$/);
    if (!m) return null;
    const rest = (m[3] ?? "").trim();
    const label = rest.replace(/\s+\d+(?:\.\d+)?%?\s*$/, "").trim();
    return {
      cueList: Number.parseInt(m[1] ?? "1", 10),
      cueNo: m[2] ?? "",
      label,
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
