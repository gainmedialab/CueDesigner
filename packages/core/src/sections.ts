import { createCue, nextDeptCueNumber, placeCue, recomputeOrdinals } from "./cues.js";
import type { Cue, Section } from "./types.js";

/** Minimum section span (seconds). */
export const MIN_SECTION_DURATION_SEC = 0.05;

/** Default palette for new sections (cycles). */
export const SECTION_COLOR_PALETTE = [
  "#3d8bfd",
  "#3ecf8e",
  "#f0c14b",
  "#e85d5d",
  "#a78bfa",
  "#22d3ee",
] as const;

export function defaultSectionColor(index = 0): string {
  const i = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  return SECTION_COLOR_PALETTE[i % SECTION_COLOR_PALETTE.length]!;
}

/** Next palette color for a newly created section. */
export function nextSectionColor(sections: readonly Section[]): string {
  return defaultSectionColor(sections.length);
}

/** True when a cue falls inside a section (inclusive ends). */
export function cueInSection(cue: Cue, section: Section): boolean {
  return cue.tAbs >= section.tStart && cue.tAbs <= section.tEnd;
}

export function cuesInSection(cues: readonly Cue[], section: Section): Cue[] {
  return cues.filter((c) => cueInSection(c, section));
}

function clampNonNeg(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, t);
}

/** Normalize a raw start/end pair into a valid ordered span. */
export function normalizeSectionSpan(
  tStart: number,
  tEnd: number,
): { tStart: number; tEnd: number } {
  let a = clampNonNeg(tStart);
  let b = clampNonNeg(tEnd);
  if (b < a) {
    const tmp = a;
    a = b;
    b = tmp;
  }
  if (b - a < MIN_SECTION_DURATION_SEC) {
    b = a + MIN_SECTION_DURATION_SEC;
  }
  return { tStart: a, tEnd: b };
}

export function normalizeSectionColor(raw: unknown, fallbackIndex = 0): string {
  if (typeof raw === "string") {
    const c = raw.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(c) || /^#[0-9a-fA-F]{3}$/.test(c)) {
      return c.length === 4
        ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`
        : c;
    }
  }
  return defaultSectionColor(fallbackIndex);
}

export function normalizeSection(raw: unknown, colorIndex = 0): Section | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  if (typeof s.id !== "string" || !s.id) return null;
  if (
    typeof s.tStart !== "number" ||
    !Number.isFinite(s.tStart) ||
    typeof s.tEnd !== "number" ||
    !Number.isFinite(s.tEnd)
  ) {
    return null;
  }
  const name =
    typeof s.name === "string" && s.name.trim()
      ? s.name.trim()
      : "Section";
  const span = normalizeSectionSpan(s.tStart, s.tEnd);
  return {
    id: s.id,
    name,
    tStart: span.tStart,
    tEnd: span.tEnd,
    color: normalizeSectionColor(s.color, colorIndex),
  };
}

/** Sort by start, then end, then id. Drop invalid entries. */
export function normalizeSections(raw: unknown): Section[] {
  if (!Array.isArray(raw)) return [];
  const out: Section[] = [];
  const seen = new Set<string>();
  let colorIndex = 0;
  for (const item of raw) {
    const s = normalizeSection(item, colorIndex);
    if (!s || seen.has(s.id)) continue;
    seen.add(s.id);
    out.push(s);
    colorIndex += 1;
  }
  return out.sort((a, b) => {
    if (a.tStart !== b.tStart) return a.tStart - b.tStart;
    if (a.tEnd !== b.tEnd) return a.tEnd - b.tEnd;
    return a.id.localeCompare(b.id);
  });
}

/** Next default name: Section 1, Section 2, … */
export function nextSectionName(sections: readonly Section[]): string {
  let max = 0;
  for (const s of sections) {
    const m = /^Section\s+(\d+)$/i.exec(s.name.trim());
    if (m) max = Math.max(max, Number.parseInt(m[1]!, 10));
  }
  return `Section ${max + 1}`;
}

export function createSection(input: {
  id: string;
  name?: string;
  tStart: number;
  tEnd: number;
  color?: string;
}): Section {
  const span = normalizeSectionSpan(input.tStart, input.tEnd);
  return {
    id: input.id,
    name: input.name?.trim() || "Section",
    tStart: span.tStart,
    tEnd: span.tEnd,
    color: normalizeSectionColor(input.color),
  };
}

export function upsertSection(
  sections: readonly Section[],
  section: Section,
): Section[] {
  const normalized = createSection(section);
  const without = sections.filter((s) => s.id !== normalized.id);
  return normalizeSections([...without, normalized]);
}

export function updateSection(
  sections: readonly Section[],
  id: string,
  patch: Partial<Pick<Section, "name" | "tStart" | "tEnd" | "color">>,
): Section[] {
  const cur = sections.find((s) => s.id === id);
  if (!cur) return normalizeSections(sections);
  const next = createSection({
    id: cur.id,
    name: patch.name ?? cur.name,
    tStart: patch.tStart ?? cur.tStart,
    tEnd: patch.tEnd ?? cur.tEnd,
    color: patch.color ?? cur.color,
  });
  return upsertSection(sections, next);
}

export function deleteSection(
  sections: readonly Section[],
  id: string,
): Section[] {
  return normalizeSections(sections.filter((s) => s.id !== id));
}

export function sectionById(
  sections: readonly Section[],
  id: string,
): Section | undefined {
  return sections.find((s) => s.id === id);
}

/**
 * Copy cues that live in the source section into the target section's time
 * range, preserving each cue's offset from the source section start.
 * Optionally limit to `sourceCueIds` and/or `departmentIds` (still must fall
 * inside the source). Filters compose with AND. Per-department cue numbers
 * follow the same nextDeptCueNumber scheme as place / Copy to… (not a
 * section-local index) — every department is numbered independently so a
 * Lighting-only (or mixed-dept) copy keeps relative offsets like Pyro.
 */
export function copyCuesBetweenSections(
  cues: Cue[],
  input: {
    sourceSection: Section;
    targetSection: Section;
    idFactory: () => string;
    /** When set, only these cues (that also fall in the source) are copied. */
    sourceCueIds?: string[];
    /**
     * When set (non-empty), only cues on these departments are copied.
     * Empty / omitted = all departments in the source section.
     */
    departmentIds?: string[];
  },
): { cues: Cue[]; createdIds: string[] } {
  const { sourceSection, targetSection } = input;
  let sources = cuesInSection(cues, sourceSection);
  if (input.departmentIds && input.departmentIds.length > 0) {
    const depts = new Set(input.departmentIds.filter(Boolean));
    sources = sources.filter((c) => depts.has(c.departmentId));
  }
  if (input.sourceCueIds && input.sourceCueIds.length > 0) {
    const allow = new Set(input.sourceCueIds);
    sources = sources.filter((c) => allow.has(c.id));
  }
  if (sources.length === 0) {
    return { cues, createdIds: [] };
  }

  const ordered = [...sources].sort((a, b) => {
    if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
    return a.ordinalGlobal - b.ordinalGlobal;
  });

  let next = cues;
  const createdIds: string[] = [];
  for (const source of ordered) {
    const offset = source.tAbs - sourceSection.tStart;
    const tAbs = Math.max(0, targetSection.tStart + offset);
    const id = input.idFactory();
    const draft = createCue({
      id,
      tAbs,
      departmentId: source.departmentId,
      cueNoDept: nextDeptCueNumber(next, source.departmentId),
      label: source.label,
      note: source.note,
      fadeSec: source.fadeSec,
    });
    const withFields: Omit<Cue, "ordinalGlobal"> = source.fields
      ? { ...draft, fields: { ...source.fields } }
      : draft;
    next = placeCue(next, withFields);
    createdIds.push(id);
  }
  return { cues: next, createdIds };
}

/**
 * Duplicate cues by a time delta, preserving relative offsets between them.
 * Used for Option/Alt-drag copy of a multi-selection.
 */
export function duplicateCuesWithDelta(
  cues: Cue[],
  input: {
    sourceCueIds: string[];
    deltaT: number;
    idFactory: () => string;
  },
): { cues: Cue[]; createdIds: string[] } {
  const delta = Number.isFinite(input.deltaT) ? input.deltaT : 0;
  const sources = input.sourceCueIds
    .map((id) => cues.find((c) => c.id === id))
    .filter((c): c is Cue => Boolean(c));
  if (sources.length === 0) {
    return { cues, createdIds: [] };
  }
  const ordered = [...sources].sort((a, b) => {
    if (a.tAbs !== b.tAbs) return a.tAbs - b.tAbs;
    return a.ordinalGlobal - b.ordinalGlobal;
  });

  let next = cues;
  const createdIds: string[] = [];
  for (const source of ordered) {
    const tAbs = Math.max(0, source.tAbs + delta);
    const id = input.idFactory();
    const draft = createCue({
      id,
      tAbs,
      departmentId: source.departmentId,
      cueNoDept: nextDeptCueNumber(next, source.departmentId),
      label: source.label,
      note: source.note,
      fadeSec: source.fadeSec,
    });
    const withFields: Omit<Cue, "ordinalGlobal"> = source.fields
      ? { ...draft, fields: { ...source.fields } }
      : draft;
    next = placeCue(next, withFields);
    createdIds.push(id);
  }
  return { cues: next, createdIds };
}

/**
 * Move cues by a shared delta (relative positions preserved).
 * Snap should be applied by the caller to the primary cue's target time;
 * this applies the resulting delta to every id.
 */
export function moveCuesByDelta(
  cues: Cue[],
  input: { cueIds: string[]; deltaT: number },
): Cue[] {
  const delta = Number.isFinite(input.deltaT) ? input.deltaT : 0;
  if (delta === 0 || input.cueIds.length === 0) return cues;
  const ids = new Set(input.cueIds);
  const next = cues.map((c) => {
    if (!ids.has(c.id)) return c;
    return { ...c, tAbs: Math.max(0, c.tAbs + delta) };
  });
  return recomputeOrdinals(next);
}
