/**
 * Generic JSON/CSV → personal OSC library import (A7).
 *
 * Documented shapes (vendor libraries; not `.socdlib`):
 *
 * JSON (`kind: "osc-library-import"`, version 1), a bare `{ actions }`, or a
 * top-level array of actions:
 *   { "id"?, "name", "address", "args"?, "category"?, "notes"? }
 * `args` may be typed `{ type, value }` objects, primitives, or a space-separated string.
 *
 * CSV header (case-insensitive):
 *   id,name,address,args,category,notes
 * `name` and `address` are required. `args` uses the same tokens as the library editor
 * (ints, floats, quoted strings, T / F / N).
 *
 * Stable ids: `imported:<id>` when the row supplies `id`, otherwise derived from
 * name + address. Re-import updates matching imported rows in place.
 * Share / recall of a full library still uses `.socdlib`.
 */

import { normalizeOscAddress, type OscArg } from "./osc.js";
import {
  deserializeOscLibraryPack,
  importOscLibraryActions,
  normalizeOscArg,
  type OscAction,
  type OscLibrary,
} from "./oscLibrary.js";

export const OSC_LIBRARY_IMPORT_KIND = "osc-library-import" as const;
export const OSC_LIBRARY_IMPORT_VERSION = 1 as const;
export const IMPORTED_LIBRARY_ACTION_PREFIX = "imported:";
export const OSC_LIBRARY_IMPORT_CSV_COLUMNS = [
  "id",
  "name",
  "address",
  "args",
  "category",
  "notes",
] as const;

export type OscLibraryImportFormat = "socdlib" | "json" | "csv";

export type OscLibraryFileParse = {
  format: OscLibraryImportFormat;
  library: OscLibrary;
  skipped: number;
  error?: string;
};

export function isImportedLibraryAction(
  action: OscAction | undefined,
): boolean {
  return action?.source === "imported";
}

export function importedLibraryActionId(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed) return `${IMPORTED_LIBRARY_ACTION_PREFIX}action`;
  if (trimmed.startsWith(IMPORTED_LIBRARY_ACTION_PREFIX)) return trimmed;
  return `${IMPORTED_LIBRARY_ACTION_PREFIX}${trimmed}`;
}

function slugToken(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "action";
}

function derivedImportedId(name: string, address: string): string {
  return importedLibraryActionId(`${slugToken(name)}:${slugToken(address)}`);
}

function uniqueImportedId(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let n = 2;
  while (used.has(`${base}:${n}`)) n += 1;
  const id = `${base}:${n}`;
  used.add(id);
  return id;
}

/** Parse library-editor arg tokens: ints, floats, quoted strings, T/F/N. */
export function parseOscLibraryArgTokens(raw: string): OscArg[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const tokens = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
  const args: OscArg[] = [];
  for (const tok of tokens) {
    if (tok === "T") {
      args.push({ type: "T" });
      continue;
    }
    if (tok === "F") {
      args.push({ type: "F" });
      continue;
    }
    if (tok === "N") {
      args.push({ type: "N" });
      continue;
    }
    if (
      (tok.startsWith('"') && tok.endsWith('"')) ||
      (tok.startsWith("'") && tok.endsWith("'"))
    ) {
      args.push({ type: "s", value: tok.slice(1, -1) });
      continue;
    }
    if (/^[+-]?\d+$/.test(tok)) {
      args.push({ type: "i", value: Number.parseInt(tok, 10) });
      continue;
    }
    const f = Number.parseFloat(tok);
    if (Number.isFinite(f) && /[.]/.test(tok)) {
      args.push({ type: "f", value: f });
      continue;
    }
    args.push({ type: "s", value: tok });
  }
  return args;
}

function parseImportedArgs(raw: unknown): OscArg[] {
  if (raw == null || raw === "") return [];
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        return parseImportedArgs(JSON.parse(trimmed));
      } catch {
        /* fall through to tokens */
      }
    }
    return parseOscLibraryArgTokens(trimmed);
  }
  if (!Array.isArray(raw)) return [];
  const out: OscArg[] = [];
  for (const item of raw) {
    const typed = normalizeOscArg(item);
    if (typed) {
      out.push(typed);
      continue;
    }
    if (typeof item === "number" && Number.isFinite(item)) {
      out.push(
        Number.isInteger(item)
          ? { type: "i", value: item }
          : { type: "f", value: item },
      );
      continue;
    }
    if (typeof item === "boolean") {
      out.push(item ? { type: "T" } : { type: "F" });
      continue;
    }
    if (item == null) {
      out.push({ type: "N" });
      continue;
    }
    if (typeof item === "string") {
      if (item === "T" || item === "F" || item === "N") {
        out.push({ type: item });
      } else {
        out.push({ type: "s", value: item });
      }
    }
  }
  return out;
}

type ImportRow = {
  id?: string;
  name: string;
  address: string;
  args: OscArg[];
  category?: string;
  notes?: string;
};

function rowFromUnknown(raw: unknown): ImportRow | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name.trim() : "";
  const addressRaw = typeof o.address === "string" ? o.address.trim() : "";
  if (!name || !addressRaw) return null;
  const row: ImportRow = {
    name,
    address: normalizeOscAddress(addressRaw),
    args: parseImportedArgs(o.args),
  };
  if (typeof o.id === "string" && o.id.trim()) row.id = o.id.trim();
  if (typeof o.category === "string" && o.category.trim()) {
    row.category = o.category.trim();
  }
  if (typeof o.notes === "string" && o.notes !== "") row.notes = o.notes;
  return row;
}

function actionsFromRows(
  rows: ImportRow[],
  now: string,
): OscAction[] {
  const used = new Set<string>();
  const actions: OscAction[] = [];
  for (const row of rows) {
    const base = row.id
      ? importedLibraryActionId(row.id)
      : derivedImportedId(row.name, row.address);
    const id = uniqueImportedId(base, used);
    const action: OscAction = {
      id,
      name: row.name,
      address: row.address,
      args: row.args,
      updatedAt: now,
      source: "imported",
    };
    if (row.category) action.category = row.category;
    if (row.notes) action.notes = row.notes;
    actions.push(action);
  }
  return actions;
}

function libraryFromActions(
  actions: OscAction[],
  name: string,
  now: string,
  idFactory: () => string,
): OscLibrary {
  return {
    version: 1,
    id: idFactory(),
    name,
    actions,
    updatedAt: now,
  };
}

/** Parse the documented generic JSON import shape. */
export function parseOscLibraryImportJson(
  json: string,
  idFactory: () => string = () => `osclib_${Date.now().toString(36)}`,
  now: () => string = () => new Date().toISOString(),
): OscLibraryFileParse {
  const stamp = now();
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return {
      format: "json",
      library: libraryFromActions([], "Imported OSC", stamp, idFactory),
      skipped: 0,
      error: "JSON parse failed",
    };
  }

  let list: unknown[] = [];
  let libraryName = "Imported OSC";
  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (parsed && typeof parsed === "object") {
    const o = parsed as Record<string, unknown>;
    if (typeof o.name === "string" && o.name.trim()) libraryName = o.name.trim();
    if (Array.isArray(o.actions)) list = o.actions;
    else if (o.library && typeof o.library === "object") {
      const lib = o.library as Record<string, unknown>;
      if (typeof lib.name === "string" && lib.name.trim()) {
        libraryName = lib.name.trim();
      }
      if (Array.isArray(lib.actions)) list = lib.actions;
    }
  }

  const rows: ImportRow[] = [];
  let skipped = 0;
  for (const item of list) {
    const row = rowFromUnknown(item);
    if (!row) {
      skipped += 1;
      continue;
    }
    rows.push(row);
  }
  return {
    format: "json",
    library: libraryFromActions(
      actionsFromRows(rows, stamp),
      libraryName,
      stamp,
      idFactory,
    ),
    skipped,
  };
}

/** RFC-4180-ish CSV rows (quoted commas / escaped quotes). */
export function parseCsvRecords(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let i = 0;
  let inQuotes = false;
  while (i < src.length) {
    const ch = src[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ",") {
      row.push(field);
      field = "";
      i += 1;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      if (ch === "\r" && src[i + 1] === "\n") i += 2;
      else i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

function headerIndex(header: string[], name: string): number {
  return header.findIndex((h) => h.trim().toLowerCase() === name);
}

/** Parse the documented CSV import (header + name/address columns). */
export function parseOscLibraryImportCsv(
  csv: string,
  idFactory: () => string = () => `osclib_${Date.now().toString(36)}`,
  now: () => string = () => new Date().toISOString(),
): OscLibraryFileParse {
  const stamp = now();
  const records = parseCsvRecords(csv);
  if (records.length === 0) {
    return {
      format: "csv",
      library: libraryFromActions([], "Imported OSC", stamp, idFactory),
      skipped: 0,
      error: "CSV is empty",
    };
  }
  const header = records[0]!.map((h) => h.trim());
  const nameIdx = headerIndex(header, "name");
  const addressIdx = headerIndex(header, "address");
  if (nameIdx < 0 || addressIdx < 0) {
    return {
      format: "csv",
      library: libraryFromActions([], "Imported OSC", stamp, idFactory),
      skipped: 0,
      error: "CSV header must include name and address",
    };
  }
  const idIdx = headerIndex(header, "id");
  const argsIdx = headerIndex(header, "args");
  const categoryIdx = headerIndex(header, "category");
  const notesIdx = headerIndex(header, "notes");

  const rows: ImportRow[] = [];
  let skipped = 0;
  for (const rec of records.slice(1)) {
    const cell = (idx: number) =>
      idx >= 0 && idx < rec.length ? rec[idx]!.trim() : "";
    const raw: Record<string, unknown> = {
      name: cell(nameIdx),
      address: cell(addressIdx),
      args: argsIdx >= 0 ? cell(argsIdx) : "",
    };
    if (idIdx >= 0 && cell(idIdx)) raw.id = cell(idIdx);
    if (categoryIdx >= 0 && cell(categoryIdx)) raw.category = cell(categoryIdx);
    if (notesIdx >= 0 && cell(notesIdx)) raw.notes = cell(notesIdx);
    const row = rowFromUnknown(raw);
    if (!row) {
      skipped += 1;
      continue;
    }
    rows.push(row);
  }
  return {
    format: "csv",
    library: libraryFromActions(
      actionsFromRows(rows, stamp),
      "Imported OSC",
      stamp,
      idFactory,
    ),
    skipped,
  };
}

function looksLikeCsv(text: string, filename?: string): boolean {
  const lower = (filename ?? "").toLowerCase();
  if (lower.endsWith(".csv")) return true;
  if (lower.endsWith(".socdlib") || lower.endsWith(".json")) return false;
  const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const cols = first.split(",").map((c) => c.trim().toLowerCase());
  return cols.includes("name") && cols.includes("address");
}

function looksLikeSocdlib(parsed: unknown): boolean {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return false;
  }
  const o = parsed as Record<string, unknown>;
  if (o.kind === "socdlib") return true;
  if (o.kind === OSC_LIBRARY_IMPORT_KIND) return false;
  // Bare personal-library JSON (userData / legacy Import…) keeps the .socdlib path.
  if (
    typeof o.version === "number" &&
    typeof o.id === "string" &&
    Array.isArray(o.actions)
  ) {
    return true;
  }
  return false;
}

/**
 * Detect `.socdlib`, generic JSON, or CSV and parse into a library of actions.
 * Generic rows get `source: "imported"` and stable ids.
 */
export function parseOscLibraryFile(
  text: string,
  filename?: string,
  idFactory: () => string = () => `osclib_${Date.now().toString(36)}`,
  now: () => string = () => new Date().toISOString(),
): OscLibraryFileParse {
  if (looksLikeCsv(text, filename)) {
    return parseOscLibraryImportCsv(text, idFactory, now);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    if (looksLikeCsv(text)) {
      return parseOscLibraryImportCsv(text, idFactory, now);
    }
    return {
      format: "json",
      library: libraryFromActions([], "Imported OSC", now(), idFactory),
      skipped: 0,
      error: "File is not JSON or CSV",
    };
  }
  if (looksLikeSocdlib(parsed)) {
    return {
      format: "socdlib",
      library: deserializeOscLibraryPack(text, idFactory),
      skipped: 0,
    };
  }
  return parseOscLibraryImportJson(text, idFactory, now);
}

/** Merge a parsed generic / socdlib file into the personal library. */
export function importOscLibraryFile(
  dest: OscLibrary,
  text: string,
  filename: string | undefined,
  idFactory: () => string,
  now: () => string = () => new Date().toISOString(),
): OscLibraryFileParse & { imported: number; library: OscLibrary } {
  const parsed = parseOscLibraryFile(text, filename, idFactory, now);
  if (parsed.error) {
    return { ...parsed, imported: 0, library: dest };
  }
  const merged = importOscLibraryActions(dest, parsed.library, idFactory, now);
  return {
    ...parsed,
    library: merged.library,
    imported: merged.imported,
  };
}
