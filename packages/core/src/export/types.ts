/** Supported export-only pack identifiers. */
export type ExportFormatId =
  | "magicq"
  | "grandma3"
  | "grandma2"
  | "eos"
  | "hog"
  | "avolites"
  | "sfx-finale"
  | "fireone"
  | "generic-csv"
  | "generic-tab";

/**
 * How far the adapter has been validated.
 * - certified: matches public vendor/spec docs; desk smoke still recommended
 * - best-effort: follows public docs but import path / field names may need desk tuning
 */
export type ExportCertification = "certified" | "best-effort";

export interface ExportFormatInfo {
  id: ExportFormatId;
  /** Short UI label */
  label: string;
  /** One-line description for the Export dialog */
  description: string;
  /** True when export may include pyro/SFX planning data */
  pyroSafety: boolean;
  /** Format validation status (documented in Export dialog + README). */
  certification: ExportCertification;
}

export const EXPORT_FORMATS: readonly ExportFormatInfo[] = [
  {
    id: "magicq",
    label: "MagicQ cuelist CSV",
    description:
      "Reaper-style TC markers for ChamSys MagicQ (Cue Stack → TC View → Import TC Timings).",
    pyroSafety: false,
    certification: "certified",
  },
  {
    id: "grandma3",
    label: "grandMA3 macro + TC",
    description:
      "XML macro that scaffolds sequences, empty cues, and timecode Goto events (looks stay on the desk).",
    pyroSafety: false,
    certification: "certified",
  },
  {
    id: "grandma2",
    label: "grandMA2 TC CSV (best-effort)",
    description:
      "Reaper-style TC CSV for MA2 plugin / marker import workflows. Prefer MA3 macro when available.",
    pyroSafety: false,
    certification: "best-effort",
  },
  {
    id: "eos",
    label: "Eos USITT ASCII",
    description:
      "USITT ASCII 3.0 cue list for ETC Eos (Files → Import → USITT ASCII). Empty cues + fades; TC in comments.",
    pyroSafety: false,
    certification: "certified",
  },
  {
    id: "hog",
    label: "Hog 4 Reaper CSV",
    description:
      "Reaper marker CSV for Hog 4 Cuelist Import (List → Open → Cuelist Import). Match project FPS.",
    pyroSafety: false,
    certification: "certified",
  },
  {
    id: "avolites",
    label: "Avolites Titan CSV (best-effort)",
    description:
      "Cue Number / Legend / Timecode CSV for Titan WebAPI widgets. No native Titan cue-list CSV — validate on desk.",
    pyroSafety: false,
    certification: "best-effort",
  },
  {
    id: "sfx-finale",
    label: "SFX / Finale CSV",
    description:
      "Finale-compatible firing-script CSV (event time, prefire, module/pin, label) for FireControl G3–style import.",
    pyroSafety: true,
    certification: "certified",
  },
  {
    id: "fireone",
    label: "FireOne CSV",
    description:
      "FireOne pyro CSV (Launch Time ms, Delay/prefire, Module, Cue/pin 1–32, label). Validate on FireOne / Finale path.",
    pyroSafety: true,
    certification: "certified",
  },
  {
    id: "generic-csv",
    label: "Generic CSV",
    description: "Neutral cue list: dept, cue no, times (abs / TC / musical), label, fade, note.",
    pyroSafety: false,
    certification: "certified",
  },
  {
    id: "generic-tab",
    label: "Generic TAB",
    description: "Same columns as Generic CSV, tab-separated.",
    pyroSafety: false,
    certification: "certified",
  },
] as const;

export interface ExportOptions {
  /** Limit to these department ids (omit / empty = all). */
  departmentIds?: string[];
  /** When true and the format supports it, emit one file per department. */
  perDepartment?: boolean;
  /** grandMA3: first sequence pool slot (default 1). */
  sequencePoolStart?: number;
  /** grandMA3: timecode pool slot (default 1). */
  timecodePoolSlot?: number;
  /** grandMA3: DataPool name (default CueDesigner). */
  dataPoolName?: string;
}

export interface ExportFile {
  filename: string;
  mimeType: string;
  content: string;
  formatId: ExportFormatId;
  label: string;
}

export const PYRO_SAFETY_COPY =
  "Planning and export only. This software does not arm, enable, or fire pyrotechnic or SFX hardware.";
