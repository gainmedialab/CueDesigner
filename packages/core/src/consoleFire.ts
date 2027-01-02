/**
 * Timeline console fire — pure crossing detection + ordered action encode.
 * UDP send / dry-run logging lives in the renderer (Electron bridge).
 */

import {
  encodeDeskPackAction,
  type ConsoleCueAction,
  type CueConsole,
  type DeskPack,
} from "./deskPack.js";
import type { OscMessage } from "./osc.js";
import type { Cue } from "./types.js";

export type ConsoleFirePlan = {
  cueId: string;
  cueLabel: string;
  packId: string;
  /** Encoded messages in fire order (multi-action, multi-message). */
  messages: OscMessage[];
  /** Human rows for logging when encode fails mid-list. */
  warnings: string[];
};

/**
 * Cues crossed while the playhead advances forward through (prevT, nextT].
 * Empty when time does not move forward (seek back, pause, identical stamp).
 */
export function cuesCrossedForward(
  cues: Cue[],
  prevT: number,
  nextT: number,
): Cue[] {
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return [];
  if (!(nextT > prevT)) return [];
  return cues
    .filter((c) => c.tAbs > prevT && c.tAbs <= nextT)
    .sort((a, b) => {
      if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
      return a.id.localeCompare(b.id);
    });
}

/**
 * Floor for "this step is bigger than continuous chase".
 * LTC arrives in ~85 ms audio blocks, and a late block can catch up by
 * two of those at once; keep that below a real locate.
 */
export const CHASE_JUMP_MIN_SLACK_SEC = 0.28;

/** Time equality for "the jump landed on this cue". */
export const CHASE_LANDING_EPS_SEC = 1e-4;

/**
 * After a jump the clock may be a few frames past the locate point
 * (3-frame confirm, decode lag, the next UI sample). Cues in this window
 * still count as "at the landing".
 */
export function chaseLandingWindowSec(fps: number): number {
  return Math.max(6 / Math.max(1, fps), 0.2);
}

/**
 * How far a chased step may run ahead of wall time and still count as
 * continuous. Covers LTC block catch-up, a few frames of decode lag, and
 * the correction limit when correction is on.
 */
export function chaseJumpSlackSec(
  fps: number,
  correctionLimitMs: number,
  correctionEnabled: boolean,
): number {
  const frame = 1 / Math.max(1, fps);
  const correction = correctionEnabled
    ? Math.max(0, correctionLimitMs) / 1000
    : 0;
  return Math.max(
    CHASE_JUMP_MIN_SLACK_SEC,
    3 * frame,
    correction + 2 * frame,
  );
}

/**
 * True when chased show time moved further forward than wall time can
 * explain. A one-frame step, a short decode burst, and a stalled UI that
 * then catches up are not jumps. `elapsedSec` is 0 when the clock was not
 * followed since the last sample (unlock, then a return).
 */
export function chaseAdvanceIsForwardJump(
  prevT: number,
  nextT: number,
  elapsedSec: number,
  slackSec: number,
): boolean {
  if (!(Number.isFinite(prevT) && Number.isFinite(nextT))) return false;
  if (!(nextT > prevT)) return false;
  const elapsed = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const slack = Number.isFinite(slackSec)
    ? Math.max(0, slackSec)
    : CHASE_JUMP_MIN_SLACK_SEC;
  return nextT - prevT > elapsed + slack;
}

export type ChaseCrossingPlan = {
  /** Pass to the usual (prev, next] fire planners. */
  firePrevT: number;
  fireNextT: number;
  /** Cues between the old position and the landing. They must not fire. */
  skipped: Cue[];
  jumped: boolean;
};

/**
 * Plan cue fire for one chased step.
 * A normal advance fires every cue in (prevT, nextT], same as Internal.
 * A forward jump fires only cues the landing sits on; cues strictly
 * between prevT and nextT are skipped and never fire.
 */
export function planChaseCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  jumped: boolean,
  landingWindowSec: number = CHASE_LANDING_EPS_SEC,
): ChaseCrossingPlan {
  if (!jumped) {
    return {
      firePrevT: prevT,
      fireNextT: nextT,
      skipped: [],
      jumped: false,
    };
  }
  const window = Math.max(
    CHASE_LANDING_EPS_SEC,
    Number.isFinite(landingWindowSec) ? landingWindowSec : 0,
  );
  const firePrevT = Math.max(prevT, nextT - window);
  return {
    firePrevT,
    fireNextT: nextT,
    skipped: cuesCrossedForward(cues, prevT, firePrevT),
    jumped: true,
  };
}

/** Operator-facing line for a chased forward jump. */
export function chaseJumpSkipLogLine(
  prevT: number,
  nextT: number,
  skipped: readonly Cue[],
  formatTime: (t: number) => string,
): string {
  const from = formatTime(prevT);
  const to = formatTime(nextT);
  if (skipped.length === 0) {
    return `[skip] Timecode jumped ${from} → ${to}; no cues in between`;
  }
  const names = skipped
    .map((c) => c.label || c.cueNoDept || c.id)
    .join(", ");
  const noun = skipped.length === 1 ? "cue" : "cues";
  return `[skip] Timecode jumped ${from} → ${to}; skipped ${skipped.length} ${noun}: ${names}`;
}

/** True when a cue carries at least one console action. */
export function cueHasConsoleActions(cue: Cue): boolean {
  return Boolean(cue.console && cue.console.actions.length > 0);
}

/**
 * Build ordered OSC messages for one cue's console action list.
 * Unknown actions are skipped with a warning (continue + log policy).
 */
export function planCueConsoleFire(
  cue: Cue,
  pack: DeskPack | null,
): ConsoleFirePlan | null {
  const console = cue.console;
  if (!console || console.actions.length === 0) return null;
  if (!pack || pack.id !== console.packId) {
    return {
      cueId: cue.id,
      cueLabel: cue.label,
      packId: console.packId,
      messages: [],
      warnings: [`Unknown desk pack “${console.packId}”`],
    };
  }

  const messages: OscMessage[] = [];
  const warnings: string[] = [];
  for (const row of console.actions) {
    const encoded = encodeDeskPackAction(pack, row.actionId, row.params);
    if (!encoded) {
      warnings.push(`Unknown action “${row.actionId}”`);
      continue;
    }
    messages.push(...encoded);
  }
  return {
    cueId: cue.id,
    cueLabel: cue.label,
    packId: console.packId,
    messages,
    warnings,
  };
}

/**
 * Crossing pipeline used by App's RAF clock:
 *   cuesCrossedForward → planCueConsoleFire → renderer dispatch (UDP / dry-run).
 */
/** Plan fire for every console-armed cue crossed in a time step. */
export function planConsoleFiresForCrossing(
  cues: Cue[],
  prevT: number,
  nextT: number,
  packFor: (cueConsole: CueConsole) => DeskPack | null,
): ConsoleFirePlan[] {
  const crossed = cuesCrossedForward(cues, prevT, nextT).filter(
    cueHasConsoleActions,
  );
  const plans: ConsoleFirePlan[] = [];
  for (const cue of crossed) {
    const pack = cue.console ? packFor(cue.console) : null;
    const plan = planCueConsoleFire(cue, pack);
    if (plan) plans.push(plan);
  }
  return plans;
}

export function createConsoleCueAction(
  actionId: string,
  params: ConsoleCueAction["params"],
  idFactory: () => string,
): ConsoleCueAction {
  return {
    id: idFactory(),
    actionId,
    params: { ...params },
  };
}
