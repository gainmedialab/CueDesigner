import type { ProjectView } from "../types.js";
import { exportAvolites } from "./avolites.js";
import { exportEosAscii } from "./eos.js";
import { exportFireControlG3 } from "./firecontrol.js";
import { exportFireOne } from "./fireone.js";
import { exportGenericCsv, exportGenericTab } from "./generic.js";
import { exportGrandMA2, exportGrandMA3 } from "./grandma.js";
import { exportHog } from "./hog.js";
import { exportMagicQ } from "./magicq.js";
import { exportSfxFinale } from "./sfx.js";
import type {
  ExportFile,
  ExportFormatId,
  ExportOptions,
} from "./types.js";

export * from "./types.js";
export * from "./helpers.js";
export * from "./multiSong.js";
export { exportMagicQ } from "./magicq.js";
export { exportGrandMA2, exportGrandMA3 } from "./grandma.js";
export { exportEosAscii } from "./eos.js";
export { exportHog } from "./hog.js";
export { exportAvolites } from "./avolites.js";
export { exportSfxFinale } from "./sfx.js";
export { exportFireOne } from "./fireone.js";
export {
  exportFireControlG3,
  fireControlCueNote,
  fireControlFpsAttr,
  fireControlTimeMs,
} from "./firecontrol.js";
export { exportGenericCsv, exportGenericTab } from "./generic.js";

/** Build one or more downloadable files for the selected format. */
export function buildExport(
  project: ProjectView,
  formatId: ExportFormatId,
  options: ExportOptions = {},
): ExportFile[] {
  switch (formatId) {
    case "magicq":
      return exportMagicQ(project, options);
    case "grandma3":
      return exportGrandMA3(project, options);
    case "grandma2":
      return exportGrandMA2(project, options);
    case "eos":
      return exportEosAscii(project, options);
    case "hog":
      return exportHog(project, options);
    case "avolites":
      return exportAvolites(project, options);
    case "sfx-finale":
      return exportSfxFinale(project, options);
    case "fireone":
      return exportFireOne(project, options);
    case "firecontrol-g3":
      return exportFireControlG3(project, options);
    case "generic-csv":
      return exportGenericCsv(project, options);
    case "generic-tab":
      return exportGenericTab(project, options);
    default: {
      const _exhaustive: never = formatId;
      return _exhaustive;
    }
  }
}

/** Build files for multiple formats (e.g. Export dialog multi-select). */
export function buildExportPack(
  project: ProjectView,
  formatIds: readonly ExportFormatId[],
  options: ExportOptions = {},
): ExportFile[] {
  const out: ExportFile[] = [];
  const seen = new Set<ExportFormatId>();
  for (const id of formatIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(...buildExport(project, id, options));
  }
  return out;
}

/** Count cues that would be included for the given department filter. */
export function countExportCues(
  project: ProjectView,
  departmentIds?: readonly string[],
): number {
  if (!departmentIds?.length) return project.cues.length;
  const set = new Set(departmentIds);
  return project.cues.filter((c) => set.has(c.departmentId)).length;
}
