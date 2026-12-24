/**
 * Device-pack → OscLibrary importer (A6).
 * Uses the existing in-app Wing catalog; does not invent a new pack.
 */

import {
  defaultParamsForAction,
  encodeDeskPackAction,
  summarizeConsoleAction,
  type ConsoleActionParams,
  type DeskPackAction,
} from "./deskPack.js";
import { WING_PACK_V0 } from "./deskPacks/wing.js";
import type { OscMessage } from "./osc.js";
import {
  cloneOscMessages,
  cloneOscPackParams,
  type DevicePackEncoder,
  type OscAction,
  type OscLibrary,
  type OscPackParams,
} from "./oscLibrary.js";

export const WING_DEVICE_ID = "wing";
export const WING_LIBRARY_ACTION_PREFIX = "wing:";

export function wingLibraryActionId(packActionId: string): string {
  return `${WING_LIBRARY_ACTION_PREFIX}${packActionId}`;
}

export function isWingLibraryAction(action: OscAction | undefined): boolean {
  return (
    action?.source === "devicePack" &&
    action.device === WING_DEVICE_ID &&
    Boolean(action.packActionId)
  );
}

function catalogActionById(packActionId: string): DeskPackAction | undefined {
  return WING_PACK_V0.actions.find((a) => a.id === packActionId);
}

/** Build one library action from a Wing catalog entry (default params). */
export function oscActionFromWingCatalog(
  packAction: DeskPackAction,
  now: string,
): OscAction {
  const params = defaultParamsForAction(packAction);
  const messages =
    encodeDeskPackAction(WING_PACK_V0, packAction.id, params) ?? [];
  const first = messages[0] ?? { address: "/", args: [] };
  const name = summarizeConsoleAction(WING_PACK_V0, {
    id: packAction.id,
    actionId: packAction.id,
    params,
  });
  const action: OscAction = {
    id: wingLibraryActionId(packAction.id),
    name,
    address: first.address,
    args: first.args,
    category: packAction.category,
    notes: `Wing pack · ${packAction.label}`,
    updatedAt: now,
    source: "devicePack",
    device: WING_DEVICE_ID,
    packActionId: packAction.id,
    packParams: { ...params },
  };
  if (messages.length > 0) action.messages = cloneOscMessages(messages);
  return action;
}

/**
 * Import / recall the in-app Wing catalog into a personal library.
 * Stable ids (`wing:<packActionId>`) update in place; personal actions stay.
 * Drops pack rows whose catalog id no longer exists.
 */
export function importWingDevicePackIntoLibrary(
  library: OscLibrary,
  now: () => string = () => new Date().toISOString(),
): { library: OscLibrary; imported: number; updated: number; removed: number } {
  const stamp = now();
  const catalogIds = new Set(
    WING_PACK_V0.actions.map((a) => wingLibraryActionId(a.id)),
  );
  let imported = 0;
  let updated = 0;
  let removed = 0;

  const next: OscAction[] = [];
  for (const action of library.actions) {
    if (isWingLibraryAction(action) && !catalogIds.has(action.id)) {
      removed += 1;
      continue;
    }
    next.push(action);
  }

  const indexById = new Map(next.map((a, i) => [a.id, i]));
  for (const packAction of WING_PACK_V0.actions) {
    const built = oscActionFromWingCatalog(packAction, stamp);
    const idx = indexById.get(built.id);
    if (idx == null) {
      next.push(built);
      indexById.set(built.id, next.length - 1);
      imported += 1;
    } else {
      next[idx] = built;
      updated += 1;
    }
  }

  return {
    library: { ...library, actions: next, updatedAt: stamp },
    imported,
    updated,
    removed,
  };
}

export function libraryHasWingDevicePack(library: OscLibrary): boolean {
  const ids = new Set(
    library.actions.filter(isWingLibraryAction).map((a) => a.id),
  );
  return WING_PACK_V0.actions.every((a) =>
    ids.has(wingLibraryActionId(a.id)),
  );
}

/** Encode a Wing pack library action with cue / default params. */
export function encodeWingLibraryAction(
  action: OscAction,
  params?: OscPackParams,
): OscMessage[] | null {
  if (!isWingLibraryAction(action) || !action.packActionId) return null;
  if (!catalogActionById(action.packActionId)) return null;
  const merged: ConsoleActionParams = {
    ...(action.packParams ?? {}),
    ...(params ?? {}),
  };
  return encodeDeskPackAction(WING_PACK_V0, action.packActionId, merged);
}

export const encodeOscLibraryDevicePackAction: DevicePackEncoder = (
  action,
  params,
) => encodeWingLibraryAction(action, params);

export function wingCatalogActionForLibrary(
  action: OscAction,
): DeskPackAction | undefined {
  if (!isWingLibraryAction(action) || !action.packActionId) return undefined;
  return catalogActionById(action.packActionId);
}

export function defaultPackParamsForLibraryAction(
  action: OscAction,
): OscPackParams | undefined {
  const catalog = wingCatalogActionForLibrary(action);
  if (!catalog) return cloneOscPackParams(action.packParams);
  return { ...defaultParamsForAction(catalog), ...(action.packParams ?? {}) };
}

/** Live label for a Wing pack library action with cue-level params. */
export function liveWingLibraryActionName(
  action: OscAction,
  packParams?: OscPackParams,
): string {
  const catalog = wingCatalogActionForLibrary(action);
  if (!catalog) return action.name;
  const params: ConsoleActionParams = {
    ...defaultParamsForAction(catalog),
    ...(action.packParams ?? {}),
    ...(packParams ?? {}),
  };
  return summarizeConsoleAction(WING_PACK_V0, {
    id: catalog.id,
    actionId: catalog.id,
    params,
  });
}
