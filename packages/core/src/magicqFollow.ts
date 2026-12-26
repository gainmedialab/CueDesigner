/**
 * MagicQ live follow (Phase C6) — display only.
 *
 * What MagicQ documents over OSC (ChamSys manual, "Open Sound Control"):
 * - `/feedback/pb` asks the desk to transmit playback state. That is the fader
 *   level as `/pb/<n>`; it carries no cue number.
 * - A cue can send any OSC address from its Macro field: `K/<address>`.
 *
 * So the desk reports a cue only when the operator adds a macro to it. The
 * macro uses a ShowCueDesigner address, not `/pb/<n>/<cue>`: that is MagicQ's
 * own jump-to-cue command, and a broadcast would move other MagicQ desks.
 *
 * Nothing here moves the playhead, edits cue times, or touches the export.
 */

import type { OscArg, OscMessage } from "./osc.js";
import { normalizeOscAddress } from "./osc.js";
import { departmentLibraryOscArmed } from "./departments.js";
import { cueExportName, resolveExportCues } from "./export/helpers.js";
import { showModeAllowsLibraryOscFire, type AppEditMode } from "./showMode.js";
import type { Department, ProjectView } from "./types.js";

/** Suggested MagicQ OSC receive port (ChamSys manual). */
export const MAGICQ_OSC_DEFAULT_PORT = 8000;

/** Playbacks on a full console; built-in OSC feedback covers the first 10. */
export const MAGICQ_MAX_PLAYBACK = 202;
export const MAGICQ_FEEDBACK_PLAYBACKS = 10;

/** Address a MagicQ cue macro sends: `<prefix>/<playback>/<cue id>`. */
export const MAGICQ_CUE_REPORT_PREFIX = "/cuedesigner/mq";

export const MAGICQ_FOLLOW_WEB = "Live MagicQ I/O needs the desktop app";

export const MAGICQ_FOLLOW_UNCERTIFIED =
  "Not a certified live desk link. ShowCueDesigner owns timing; the desk owns looks.";

export interface MagicqBinding {
  /** Desk host for the feedback request. */
  host: string;
  /** Desk OSC receive port. */
  port: number;
  /** Playback holding the cue stack for this show. */
  playback: number;
  /**
   * Department whose cue numbers the desk cue IDs refer to. Cue numbers repeat
   * across departments, so matching never spans more than one. Absent means
   * the Lighting department.
   */
  departmentId?: string;
  /** When true, log the feedback request without sending UDP. */
  dryRun: boolean;
}

export type MagicqFollowMessage =
  | { kind: "level"; playback: number; percent: number }
  | { kind: "cue"; playback: number; cueNo: string }
  | { kind: "flash"; playback: number };

/** Last values the desk reported for one playback. */
export interface MagicqPlaybackReport {
  playback: number;
  percent: number | null;
  cueNo: string | null;
  /** Receive time (epoch ms) of the last cue report. */
  cueAt: number | null;
  /** Receive time (epoch ms) of the last report of any kind. */
  lastAt: number;
}

export type MagicqFollowState = Readonly<Record<number, MagicqPlaybackReport>>;

export interface MagicqCueRow {
  cueId: string;
  label: string;
  /** SCD cue number as shown in the app. */
  scdCueNo: string;
  /** MagicQ cue ID, or null when the number is not a valid one. */
  cueNo: string | null;
  /** Text for the MagicQ cue's Macro field. */
  macro: string | null;
}

export type MagicqCueMatch =
  | { kind: "none" }
  | { kind: "matched"; row: MagicqCueRow }
  | { kind: "ambiguous"; count: number };

export function defaultMagicqBinding(): MagicqBinding {
  return {
    host: "127.0.0.1",
    port: MAGICQ_OSC_DEFAULT_PORT,
    playback: 1,
    dryRun: true,
  };
}

function intInRange(
  v: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  const i = Math.trunc(n);
  return i < min || i > max ? fallback : i;
}

/** Sanitize a binding; missing or invalid values take the fallback's. */
export function normalizeMagicqBinding(
  raw: unknown,
  d: MagicqBinding = defaultMagicqBinding(),
): MagicqBinding {
  if (!raw || typeof raw !== "object") return d;
  const s = raw as Record<string, unknown>;
  return {
    host:
      typeof s.host === "string" && s.host.trim() ? s.host.trim() : d.host,
    port: intInRange(s.port, 1, 65535, d.port),
    playback: intInRange(s.playback, 1, MAGICQ_MAX_PLAYBACK, d.playback),
    ...(typeof s.departmentId === "string" && s.departmentId
      ? { departmentId: s.departmentId }
      : {}),
    dryRun: typeof s.dryRun === "boolean" ? s.dryRun : d.dryRun,
  };
}

/**
 * Department to match against. A deleted department gives null instead of
 * falling back, so a desk cue is never matched to a department nobody chose.
 */
export function resolveMagicqDepartment(
  departments: readonly Department[],
  binding: MagicqBinding,
): Department | null {
  if (binding.departmentId) {
    return departments.find((d) => d.id === binding.departmentId) ?? null;
  }
  const active = departments.filter((d) => !d.archived);
  return (
    active.find((d) => d.name.trim().toLowerCase() === "lighting") ??
    active.find((d) => /\blight|\blx\b/i.test(d.name)) ??
    null
  );
}

/**
 * Canonical MagicQ cue ID: whole part 1–65536 with up to two decimals, no
 * trailing zeros, so `5.1`, `5.10` and `05.1` are the same cue. Anything else
 * (such as `5A`) is null rather than a guess.
 */
export function magicqCueId(raw: string): string | null {
  const m = raw.trim().match(/^(\d{1,5})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const whole = Number(m[1]);
  if (whole < 1 || whole > 65536) return null;
  const decimals = (m[2] ?? "").replace(/0+$/, "");
  return decimals ? `${whole}.${decimals}` : String(whole);
}

/** Macro field text that makes a MagicQ cue report itself. */
export function magicqCueReportMacro(playback: number, cueNo: string): string {
  return `K${MAGICQ_CUE_REPORT_PREFIX}/${playback}/${cueNo}`;
}

/** Active-song cues of the followed department, in show order. */
export function magicqCueRows(
  project: ProjectView,
  binding: MagicqBinding,
): MagicqCueRow[] {
  const department = resolveMagicqDepartment(project.departments, binding);
  if (!department) return [];
  return resolveExportCues(project, [department.id]).map(({ cue }) => {
    const scdCueNo = cue.cueNoDept?.trim() ?? "";
    const cueNo = magicqCueId(scdCueNo);
    return {
      cueId: cue.id,
      label: cueExportName(cue, department),
      scdCueNo,
      cueNo,
      macro: cueNo ? magicqCueReportMacro(binding.playback, cueNo) : null,
    };
  });
}

/** Ask MagicQ to transmit playback levels, now and on every change. */
export function magicqFeedbackRequest(): OscMessage {
  return { address: "/feedback/pb", args: [] };
}

function levelPercent(arg: OscArg | undefined): number | null {
  if (!arg || (arg.type !== "f" && arg.type !== "i")) return null;
  if (!Number.isFinite(arg.value)) return null;
  // Floats run 0.0–1.0 (full can arrive as 256/255); ints run 0–100.
  const pct = arg.type === "f" ? arg.value * 100 : arg.value;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

/** Parse MagicQ playback feedback or a cue report; null for anything else. */
export function parseMagicqFollowOsc(
  address: string,
  args: readonly OscArg[] = [],
): MagicqFollowMessage | null {
  const path = normalizeOscAddress(address);
  const feedback = path.match(/^\/pb\/(\d{1,3})(\/flash)?$/);
  if (feedback) {
    const playback = Number(feedback[1]);
    if (playback < 1 || playback > MAGICQ_MAX_PLAYBACK) return null;
    if (feedback[2]) return { kind: "flash", playback };
    const percent = levelPercent(args[0]);
    return percent == null ? null : { kind: "level", playback, percent };
  }
  if (path.startsWith(`${MAGICQ_CUE_REPORT_PREFIX}/`)) {
    const m = path
      .slice(MAGICQ_CUE_REPORT_PREFIX.length)
      .match(/^\/(\d{1,3})\/([^/]+)$/);
    if (!m) return null;
    const playback = Number(m[1]);
    const cueNo = magicqCueId(m[2] ?? "");
    if (playback < 1 || playback > MAGICQ_MAX_PLAYBACK || !cueNo) return null;
    return { kind: "cue", playback, cueNo };
  }
  return null;
}

/** Fold one desk report into the display state. */
export function applyMagicqFollow(
  state: MagicqFollowState,
  message: MagicqFollowMessage,
  atMs: number,
): MagicqFollowState {
  // Bitfocus reports that /flash follows playback activity rather than the flash
  // button (companion-module-chamsys-magicq-osc #49), so its value is not shown.
  if (message.kind === "flash") return state;
  const prev = state[message.playback];
  return {
    ...state,
    [message.playback]: {
      playback: message.playback,
      percent:
        message.kind === "level" ? message.percent : (prev?.percent ?? null),
      cueNo: message.kind === "cue" ? message.cueNo : (prev?.cueNo ?? null),
      cueAt: message.kind === "cue" ? atMs : (prev?.cueAt ?? null),
      lastAt: atMs,
    },
  };
}

/** Match the followed playback's reported cue within the bound department. */
export function matchMagicqCue(
  state: MagicqFollowState,
  binding: MagicqBinding,
  rows: readonly MagicqCueRow[],
): MagicqCueMatch {
  const cueNo = state[binding.playback]?.cueNo;
  if (!cueNo) return { kind: "none" };
  const hits = rows.filter((r) => r.cueNo === cueNo);
  if (hits.length > 1) return { kind: "ambiguous", count: hits.length };
  return hits[0] ? { kind: "matched", row: hits[0] } : { kind: "none" };
}

export function formatMagicqFollow(message: MagicqFollowMessage): string {
  if (message.kind === "cue") {
    return `MagicQ PB${message.playback}: cue ${message.cueNo}`;
  }
  if (message.kind === "level") {
    return `MagicQ PB${message.playback}: ${message.percent}%`;
  }
  return `MagicQ PB${message.playback}: flash feedback`;
}

/**
 * Reason the feedback request may not be sent, or null. Same Show Mode and
 * department gates as library OSC.
 */
export function magicqRequestBlock(
  departments: readonly Department[],
  binding: MagicqBinding,
  editMode: AppEditMode = "edit",
): string | null {
  if (!showModeAllowsLibraryOscFire(editMode)) {
    return "Show Mode blocks OSC send.";
  }
  const department = resolveMagicqDepartment(departments, binding);
  if (department && !departmentLibraryOscArmed(department)) {
    return `${department.name} OSC is off.`;
  }
  return null;
}

export type MagicqSendOutcome =
  | { kind: "dry-run" }
  | { kind: "web" }
  | { kind: "blocked"; reason: string }
  | { kind: "sent" }
  | { kind: "failed"; error: string };

/** What actually happened to the feedback request. */
export function describeMagicqSend(
  outcome: MagicqSendOutcome,
  binding: MagicqBinding,
): string {
  const { address } = magicqFeedbackRequest();
  const target = `${binding.host}:${binding.port}`;
  switch (outcome.kind) {
    case "dry-run":
      return `Dry-run: ${address} not sent to ${target}.`;
    case "web":
      return `${MAGICQ_FOLLOW_WEB}. ${address} not sent.`;
    case "blocked":
      return `${outcome.reason} ${address} not sent.`;
    case "sent":
      return `Sent ${address} to ${target}. UDP does not confirm delivery; only a desk report does.`;
    case "failed":
      return `Send failed: ${outcome.error}`;
  }
}
