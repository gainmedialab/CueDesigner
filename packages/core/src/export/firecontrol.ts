import type { FrameRateLabel, ProjectView } from "../types.js";
import { frameRateInfo } from "../time.js";
import { cueExportName, sanitizeFilename } from "./helpers.js";
import type { ExportFile, ExportOptions } from "./types.js";

/**
 * Escape an XML attribute value. FireControl G3 marker files use quoted
 * attributes only — no child text — so `&`, `"`, `<`, and `>` are enough.
 */
function xmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * FPS attribute written on CUELIST. Integer project rates stay as-is;
 * 23.976 / 29.97 labels become the playback numbers G3 can parse.
 */
export function fireControlFpsAttr(fps: FrameRateLabel): string {
  if (fps === "23.976") return "23.976";
  if (fps === "29.97 DF" || fps === "29.97 NDF") return "29.97";
  return String(frameRateInfo(fps).nominalFps);
}

/**
 * Show-timeline milliseconds for a FireControl G3 marker.
 * TIME = round((cue tAbs + SMPTE offset) * 1000), clamped at 0.
 */
export function fireControlTimeMs(tAbs: number, showTcOffsetSec: number): number {
  const showSec = Math.max(0, tAbs + (showTcOffsetSec || 0));
  return Math.round(showSec * 1000);
}

/**
 * Marker NOTE. Default / empty labels become "Department cueNo" so the
 * imported G3 list matches the verified Khanta-markers shape (e.g. "Pyro/SFX 1").
 * A custom cue label is appended so the marker stays identifiable.
 */
export function fireControlCueNote(
  cue: ProjectView["cues"][number],
  department: ProjectView["departments"][number] | undefined,
): string {
  const base = department
    ? `${department.name} ${cue.cueNoDept?.trim() || "?"}`
    : cueExportName(cue, department);
  const label = cue.label?.trim();
  if (label && label !== "Cue") return `${base} ${label}`;
  return base;
}

interface FireControlMarker {
  timeMs: number;
  note: string;
  deptIndex: number;
  cueNo: string;
  ordinal: number;
}

/**
 * FireControl G3 cuelist XML — markers only (IDX / TIME / NOTE).
 *
 * Verified import shape:
 *   <?xml version="1.0" encoding="UTF-8"?>
 *   <CUELIST NAME="…" FPS="25" TIMER="smpte">
 *     <CUE IDX="1" TIME="90864" NOTE="Pyro/SFX 1" />
 *   </CUELIST>
 *
 * TIME is integer milliseconds on the SMPTE show timeline (file time +
 * project / song Start TC offset). FPS is the project frame rate. TIMER is
 * always "smpte". Cues stay markers — no device or effect children.
 *
 * Same-time markers sort by department list order, then cue number as text
 * (so "10" precedes "2"), matching the Khanta reference IDX order.
 *
 * Planning export only — ShowCueDesigner does not arm or fire hardware.
 */
export function exportFireControlG3(
  project: ProjectView,
  options: ExportOptions = {},
): ExportFile[] {
  const content = buildFireControlXml(project, options);
  const base = sanitizeFilename(project.name);
  return [
    {
      filename: `${base}_FireControl_G3.xml`,
      mimeType: "application/xml;charset=utf-8",
      content,
      formatId: "firecontrol-g3",
      label: "FireControl G3 XML",
    },
  ];
}

function buildFireControlXml(
  project: ProjectView,
  options: ExportOptions,
): string {
  const deptFilter =
    options.departmentIds && options.departmentIds.length > 0
      ? new Set(options.departmentIds)
      : null;
  const deptIndex = new Map(project.departments.map((d, i) => [d.id, i]));
  const deptMap = new Map(project.departments.map((d) => [d.id, d]));
  const offsetSec = project.settings.showTcOffsetSec || 0;

  const markers: FireControlMarker[] = project.cues
    .filter((c) => !deptFilter || deptFilter.has(c.departmentId))
    .map((cue) => {
      const department = deptMap.get(cue.departmentId);
      return {
        timeMs: fireControlTimeMs(cue.tAbs, offsetSec),
        note: fireControlCueNote(cue, department),
        deptIndex: deptIndex.get(cue.departmentId) ?? Number.MAX_SAFE_INTEGER,
        cueNo: cue.cueNoDept?.trim() || "",
        ordinal: cue.ordinalGlobal,
      };
    })
    .sort((a, b) => {
      if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
      if (a.deptIndex !== b.deptIndex) return a.deptIndex - b.deptIndex;
      if (a.cueNo !== b.cueNo) return a.cueNo < b.cueNo ? -1 : 1;
      return a.ordinal - b.ordinal;
    });

  const name = xmlAttr(project.name?.trim() || "Show");
  const fps = xmlAttr(fireControlFpsAttr(project.settings.fps));
  const lines = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<CUELIST NAME="${name}" FPS="${fps}" TIMER="smpte">`,
  ];
  markers.forEach((m, i) => {
    lines.push(
      `  <CUE IDX="${i + 1}" TIME="${m.timeMs}" NOTE="${xmlAttr(m.note)}" />`,
    );
  });
  lines.push(`</CUELIST>`);
  lines.push("");
  return lines.join("\n");
}
