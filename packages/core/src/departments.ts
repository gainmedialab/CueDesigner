import type { Department } from "./types.js";

/** Seeded defaults for new projects (exact list still open in roadmap). */
export const SEEDED_DEPARTMENTS: ReadonlyArray<Omit<Department, "id">> = [
  { name: "Pyro/SFX", color: "#c45c26", shortcut: "1" },
  { name: "Lighting", color: "#2f6fed", shortcut: "2" },
  { name: "Audio", color: "#1a9f6e", shortcut: "3" },
  { name: "Cameras", color: "#8b5cf6", shortcut: "4" },
] as const;

export function createSeededDepartments(idFactory: () => string): Department[] {
  return SEEDED_DEPARTMENTS.map((d) => ({
    ...d,
    id: idFactory(),
  }));
}

export function addDepartment(
  departments: Department[],
  input: { name: string; color: string; shortcut?: string },
  idFactory: () => string,
): Department[] {
  return [
    ...departments,
    {
      id: idFactory(),
      name: input.name.trim() || "Untitled",
      color: input.color,
      shortcut: input.shortcut,
    },
  ];
}

export function renameDepartment(
  departments: Department[],
  id: string,
  name: string,
): Department[] {
  return departments.map((d) =>
    d.id === id ? { ...d, name: name.trim() || d.name } : d,
  );
}

export function recolorDepartment(
  departments: Department[],
  id: string,
  color: string,
): Department[] {
  return departments.map((d) => (d.id === id ? { ...d, color } : d));
}

export function deleteDepartment(
  departments: Department[],
  id: string,
): Department[] {
  return departments.filter((d) => d.id !== id);
}

/** Department a lighting-desk binding uses until the operator picks one. */
export function defaultLightingDepartment(
  departments: readonly Department[],
): Department | null {
  const active = departments.filter((d) => !d.archived);
  return (
    active.find((d) => d.name.trim().toLowerCase() === "lighting") ??
    active.find((d) => /\blight|\blx\b/i.test(d.name)) ??
    null
  );
}

/**
 * Store the default department's id in a desk binding, so deleting that
 * department later asks for a new one instead of silently moving to another
 * lighting-like department.
 */
export function pinBoundDepartment<T extends { departmentId?: string }>(
  binding: T,
  departments: readonly Department[],
): T {
  if (binding.departmentId) return binding;
  const department = defaultLightingDepartment(departments);
  return department ? { ...binding, departmentId: department.id } : binding;
}

/** Department a desk binding uses, or null when the operator must choose one. */
export function resolveBoundDepartment(
  departments: readonly Department[],
  binding: { departmentId?: string },
): Department | null {
  if (binding.departmentId) {
    return departments.find((d) => d.id === binding.departmentId) ?? null;
  }
  return defaultLightingDepartment(departments);
}

/** Absent / true → department library OSC is armed. */
export function departmentLibraryOscArmed(
  dept: Pick<Department, "oscArmed"> | undefined,
): boolean {
  return dept?.oscArmed !== false;
}

export function setDepartmentOscArmed(
  departments: Department[],
  id: string,
  armed: boolean,
): Department[] {
  return departments.map((d) => {
    if (d.id !== id) return d;
    if (armed) {
      if (d.oscArmed === undefined) return d;
      const { oscArmed: _drop, ...rest } = d;
      return rest;
    }
    return { ...d, oscArmed: false };
  });
}

/** Sanitize departments on load; keep oscArmed only when explicitly false. */
export function normalizeDepartments(raw: unknown): Department[] {
  if (!Array.isArray(raw)) return [];
  const out: Department[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const d = item as Record<string, unknown>;
    if (typeof d.id !== "string" || !d.id || seen.has(d.id)) continue;
    seen.add(d.id);
    const dept: Department = {
      id: d.id,
      name: typeof d.name === "string" && d.name.trim() ? d.name : "Untitled",
      color: typeof d.color === "string" && d.color ? d.color : "#8b8b8b",
    };
    if (typeof d.shortcut === "string" && d.shortcut) dept.shortcut = d.shortcut;
    if (d.archived === true) dept.archived = true;
    if (d.oscArmed === false) dept.oscArmed = false;
    out.push(dept);
  }
  return out;
}

/**
 * True when a department name reads as pyro / SFX (seeded "Pyro/SFX" or
 * custom names like "Pyro", "SFX Controllers"). Used for persistent safety
 * chrome — planning/export only; never implies hardware arm/fire.
 */
export function isPyroSfxDepartmentName(name: string): boolean {
  const n = name.trim().toLowerCase();
  if (!n) return false;
  if (n.includes("pyrotechnic")) return true;
  // Word-ish tokens so "Audio" does not match "SFX" substrings incorrectly.
  return /(?:^|[^a-z0-9])(?:pyro|sfx)(?:[^a-z0-9]|$)/i.test(n);
}
