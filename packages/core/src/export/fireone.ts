import type { ProjectView } from "../types.js";
import {
  csvRow,
  cueFieldNumber,
  cueFieldString,
  resolveExportCues,
  sanitizeFilename,
} from "./helpers.js";
import type { ExportFile, ExportOptions } from "./types.js";

/** FireOne times are integer ms, rounded to nearest hundredth of a second. */
function toFireOneMs(sec: number): number {
  const hundredths = Math.round(Math.max(0, sec) * 100);
  return hundredths * 10;
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max);
}

/**
 * FireOne CSV planning export (Finale 3D / FireOne interchange).
 *
 * Columns match the public FireOne CSV field map (Row ID, Launch Time, Delay,
 * Event, Module, Cue/pin, Quantity, Product ID, DMX…, Description, Comment,
 * Priority, Position). Times are file-relative milliseconds; Delay = prefire
 * (planning data for the firing system — ShowCueDesigner does not arm or fire).
 * Module/pin from cue.fields when set; otherwise auto 1–32 pins per module.
 *
 * Reference: Finale 3D “FireOne CSV”; FireOne CSV file format PDF.
 */
export function exportFireOne(
  project: ProjectView,
  options: ExportOptions = {},
): ExportFile[] {
  const rows = resolveExportCues(project, options.departmentIds);
  const base = sanitizeFilename(project.name);
  const header = [
    "Row ID",
    "Launch Time",
    "Delay",
    "Event",
    "Module",
    "Cue",
    "Quantity",
    "Product ID",
    "DMX Channel",
    "DMX Value",
    "DMX Duration",
    "DMX Rate",
    "Description",
    "Comment",
    "Priority",
    "Position",
  ];

  let autoModule = 1;
  let autoPin = 1;
  const body: string[] = [];

  rows.forEach((r, i) => {
    const prefireSec = cueFieldNumber(r.cue, "prefireSec", 0);
    const effectAbs = r.cue.tAbs;
    const eventAbs = Math.max(0, effectAbs - Math.max(0, prefireSec));
    const launchMs = toFireOneMs(eventAbs);
    const delayMs = toFireOneMs(Math.max(0, prefireSec));

    const hasAddress =
      cueFieldString(r.cue, "module") !== "" ||
      cueFieldString(r.cue, "rail") !== "" ||
      cueFieldString(r.cue, "pin") !== "";

    let module = clampInt(
      Number.parseFloat(
        cueFieldString(r.cue, "module") ||
          cueFieldString(r.cue, "rail") ||
          String(autoModule),
      ),
      1,
      99,
    );
    let pin = clampInt(
      Number.parseFloat(cueFieldString(r.cue, "pin") || String(autoPin)),
      1,
      32,
    );

    if (!hasAddress) {
      module = autoModule;
      pin = autoPin;
      autoPin += 1;
      if (autoPin > 32) {
        autoPin = 1;
        autoModule = Math.min(99, autoModule + 1);
      }
    }

    const description = truncate(
      r.cue.label?.trim() ||
        `${r.department?.name ?? "Pyro"} ${r.cue.cueNoDept}`,
      80,
    );
    const comment = truncate(
      [r.cue.note?.trim(), `deptCue=${r.cue.cueNoDept}`, `ordinal=${r.cue.ordinalGlobal}`]
        .filter(Boolean)
        .join("; "),
      60,
    );
    const priorityRaw = cueFieldNumber(r.cue, "priority", 1);
    const priority = clampInt(priorityRaw, 1, 16);
    const position = truncate(
      cueFieldString(r.cue, "position", "Pos-01"),
      10,
    );
    const productId = truncate(cueFieldString(r.cue, "partNumber", ""), 12);

    body.push(
      csvRow([
        i + 1,
        launchMs,
        delayMs,
        0, // single-trigger show (Event = 0)
        module,
        pin,
        1,
        productId,
        "", // DMX Channel
        "",
        "",
        "",
        description,
        comment,
        priority,
        position,
      ]),
    );
  });

  // FireOne / Finale expect header then data only (no leading comment rows).
  const content = [csvRow(header), ...body].join("\r\n") + "\r\n";

  return [
    {
      filename: `${base}_FireOne.csv`,
      mimeType: "text/csv;charset=utf-8",
      content,
      formatId: "fireone",
      label: "FireOne CSV",
    },
  ];
}
