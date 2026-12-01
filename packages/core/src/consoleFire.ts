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
