import type { ProjectView } from "../types.js";
import { csvRow, cueExportName, resolveExportCues, sanitizeFilename } from "./helpers.js";
import type { ExportFile, ExportOptions } from "./types.js";

/**
 * Hog 4 cuelist import via Reaper region/marker CSV (official Hog path).
 *
 * Hog 4 OS: List → Open → Cuelist Import → select this CSV.
 * Same Reaper marker layout MagicQ uses (`#,Name,Start,…` with leading `#`).
 * Markers become cues; with no regions, Hog appends one cuelist.
 * Times are show TC `H:MM:SS:FF` at project FPS — match Hog frame type.
 *
 * Reference: ETC Hog 4 “Importing Cuelist Data from Reaper”.
 */
export function exportHog(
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
        filename: `${base}_Hog4_${sanitizeFilename(d.name)}.csv`,
        mimeType: "text/csv;charset=utf-8",
        content: buildHogReaperCsv(project, {
          ...options,
          departmentIds: [d.id],
        }),
        formatId: "hog",
        label: `Hog 4 — ${d.name}`,
      });
    }
    return files;
  }

  return [
    {
      filename: `${base}_Hog4.csv`,
      mimeType: "text/csv;charset=utf-8",
      content: buildHogReaperCsv(project, options),
      formatId: "hog",
      label: "Hog 4 Reaper CSV",
    },
  ];
}

function buildHogReaperCsv(project: ProjectView, options: ExportOptions): string {
  const rows = resolveExportCues(project, options.departmentIds);
  const lines = ["#,Name,Start,End,Length,Color"];
  rows.forEach((r, i) => {
    const name = cueExportName(r.cue, r.department);
    lines.push(csvRow([`M${i + 1}`, name, r.magicqTc, "", "", ""]));
  });
  return `${lines.join("\n")}\n`;
}
