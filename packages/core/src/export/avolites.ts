import type { ProjectView } from "../types.js";
import {
  csvRow,
  cueExportName,
  deskCueNumber,
  resolveExportCues,
  sanitizeFilename,
} from "./helpers.js";
import type { ExportFile, ExportOptions } from "./types.js";

/**
 * Avolites Titan cue-list CSV (best-effort).
 *
 * Columns: Cue Number, Cue Legend, Timecode (HH:MM:SS:FF).
 * Intended for third-party Titan WebAPI importers (e.g. Reaper CSV Import
 * widget) or Timeline marker workflows. Native Titan has no built-in cue-list
 * CSV import — validate on desk / widget before show use.
 *
 * Reference: Avolites WebAPI community Reaper/CSV import tools.
 */
export function exportAvolites(
  project: ProjectView,
  options: ExportOptions = {},
): ExportFile[] {
  const base = sanitizeFilename(project.name);
  if (options.perDepartment) {
    const depts = project.departments.filter(
      (d) =>
        !options.departmentIds?.length ||
        options.departmentIds.includes(d.id),
    );
    const files: ExportFile[] = [];
    for (const d of depts) {
      const resolved = resolveExportCues(project, [d.id]);
      if (resolved.length === 0) continue;
      files.push({
        filename: `${base}_Avolites_${sanitizeFilename(d.name)}.csv`,
        mimeType: "text/csv;charset=utf-8",
        content: buildAvolitesCsv(project, {
          ...options,
          departmentIds: [d.id],
        }),
        formatId: "avolites",
        label: `Avolites — ${d.name}`,
      });
    }
    return files;
  }

  return [
    {
      filename: `${base}_Avolites.csv`,
      mimeType: "text/csv;charset=utf-8",
      content: buildAvolitesCsv(project, options),
      formatId: "avolites",
      label: "Avolites Titan CSV",
    },
  ];
}

function buildAvolitesCsv(project: ProjectView, options: ExportOptions): string {
  const rows = resolveExportCues(project, options.departmentIds);
  const lines = [csvRow(["Cue Number", "Cue Legend", "Timecode"])];
  rows.forEach((r, i) => {
    const cueNo = deskCueNumber(r.cue, i + 1);
    const legend = cueExportName(r.cue, r.department);
    // Zero-pad hours for Titan-style four-part TC (HH:MM:SS:FF).
    const parts = r.magicqTc.split(":");
    const tc =
      parts.length === 4
        ? `${parts[0]!.padStart(2, "0")}:${parts[1]}:${parts[2]}:${parts[3]}`
        : r.magicqTc;
    lines.push(csvRow([cueNo, legend, tc]));
  });
  return `${lines.join("\n")}\n`;
}
