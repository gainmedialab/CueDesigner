import type { ProjectView } from "../types.js";
import {
  cueExportName,
  deskCueNumber,
  resolveExportCues,
  sanitizeFilename,
} from "./helpers.js";
import type { ExportFile, ExportOptions } from "./types.js";

/**
 * Format a fade as USITT ASCII time (seconds, optional tenths).
 * Eos accepts bare seconds or mm:ss — prefer seconds for short fades.
 */
function formatEosFade(sec: number): string {
  const s = Math.max(0, sec);
  if (s === 0) return "0";
  // One decimal when needed; whole seconds otherwise.
  const rounded = Math.round(s * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Strip non-ASCII for USITT Text (Eos uses $$UText for extended chars;
 * MVP labels stay plain ASCII).
 */
function asciiLabel(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/"/g, "'")
    .trim();
}

/**
 * ETC Eos Family — USITT ASCII 3.0 cue list (export-only).
 *
 * Import: Files → Import → USITT ASCII (merge into empty / new show).
 * All cues land in Cue List 1. Looks / levels stay on the desk — we emit
 * cue numbers, labels, and fade times only. Show TC is annotated in `!`
 * comments for operators wiring Event List / TC triggers on Eos.
 *
 * Reference: ETC “Eos Family USITT ASCII Import”; USITT ASCII 3.0.
 */
export function exportEosAscii(
  project: ProjectView,
  options: ExportOptions = {},
): ExportFile[] {
  const content = buildEosAscii(project, options);
  const base = sanitizeFilename(project.name);
  return [
    {
      filename: `${base}_Eos.asc`,
      mimeType: "text/plain;charset=utf-8",
      content,
      formatId: "eos",
      label: "Eos USITT ASCII",
    },
  ];
}

function buildEosAscii(project: ProjectView, options: ExportOptions): string {
  const rows = resolveExportCues(project, options.departmentIds);
  const lines: string[] = [
    "Ident 3:0",
    `! ShowCueDesigner Eos export — ${project.name}`,
    `! FPS=${project.settings.fps}; TC offset=${project.settings.showTcOffsetSec || 0}s`,
    "! Planning only — empty cues (no channel levels). Assign looks / TC events on Eos.",
    "! Cue List Follows",
  ];

  rows.forEach((r, i) => {
    const cueNo = deskCueNumber(r.cue, i + 1);
    const fade =
      r.cue.fadeSec != null && Number.isFinite(r.cue.fadeSec)
        ? Math.max(0, r.cue.fadeSec)
        : 0;
    const fadeStr = formatEosFade(fade);
    const label = asciiLabel(cueExportName(r.cue, r.department)) || `Cue ${cueNo}`;
    const note = asciiLabel(r.cue.note ?? "");
    lines.push(`! ShowTC ${r.magicqTc}  dept=${r.department?.name ?? "?"}  ordinal=${r.cue.ordinalGlobal}`);
    lines.push(`Cue ${cueNo}`);
    lines.push(`Text ${label}`);
    lines.push(`Up ${fadeStr}`);
    lines.push(`Down ${fadeStr}`);
    if (note) lines.push(`! Note ${note}`);
  });

  lines.push("EndData");
  lines.push("");
  return lines.join("\r\n");
}
