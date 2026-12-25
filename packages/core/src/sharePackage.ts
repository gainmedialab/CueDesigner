import { deserializeProject, PersistError, serializeProject } from "./persist.js";
import {
  PROJECT_FILE_EXTENSION,
  PROJECT_FILE_EXTENSION_LEGACY,
  SHARE_PACKAGE_EXTENSION,
  SHARE_PACKAGE_EXTENSION_LEGACY,
} from "./projectFiles.js";
import { touchProject } from "./project.js";
import { getActiveSong } from "./song.js";
import type { MediaRef, Project, ProjectFile, Song } from "./types.js";

/** Canonical project JSON path inside a share package. */
export const SHARE_PROJECT_PATH = "project.json";

/** Media folder prefix inside a share package. */
export const SHARE_MEDIA_DIR = "media/";

/** Human-readable handoff notes inside every share package. */
export const SHARE_README_PATH = "README.txt";

export interface SharePackageEntry {
  filename: string;
  content: string | Uint8Array;
}

/** Audio bytes to pack for one song's media. */
export interface SharePackageMediaInput {
  /** `MediaRef.id` of the song's media. */
  mediaId: string;
  bytes: Uint8Array;
  name?: string;
  mimeType?: string;
}

export interface SharePackageMedia {
  /** Relative path inside the package, e.g. media/track.wav */
  relativePath: string;
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface BuiltSharePackage {
  /** Suggested download filename, e.g. My_Show.socd.zip */
  filename: string;
  entries: SharePackageEntry[];
  /** True when media bytes were packed under media/ */
  includedMedia: boolean;
  /** Echo of preferShowMode written into project.json when set */
  preferShowMode?: boolean;
}

export interface ParsedSharePackage {
  project: Project;
  mediaDataUrls?: Record<string, string>;
  /**
   * From project.json — Open shared uses this via resolveSharedOpenEditMode.
   * undefined/true → Show Mode; false → Edit Mode.
   */
  preferShowMode?: boolean;
  /** Active song's media bytes when present (convenience). */
  media?: SharePackageMedia;
  /** Binary media extracted from media/, keyed by `MediaRef.id`. */
  mediaFiles: Record<string, SharePackageMedia>;
  /** Paths found in the archive (for diagnostics) */
  entryNames: string[];
}

/** Sanitize a user-facing name for use as a download / zip entry basename. */
export function sanitizeShareBasename(name: string, fallback = "show"): string {
  const cleaned = name.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
  return cleaned || fallback;
}

function mediaExtension(name: string, mimeType?: string): string {
  const fromName = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
  if (fromName && /^\.[\w.+-]+$/i.test(fromName) && fromName.length <= 12) {
    return fromName.toLowerCase();
  }
  switch (mimeType) {
    case "audio/wav":
    case "audio/wave":
    case "audio/x-wav":
      return ".wav";
    case "audio/aiff":
    case "audio/x-aiff":
      return ".aiff";
    case "audio/mpeg":
    case "audio/mp3":
      return ".mp3";
    case "audio/mp4":
    case "audio/m4a":
    case "audio/x-m4a":
      return ".m4a";
    case "audio/ogg":
      return ".ogg";
    default:
      return ".bin";
  }
}

function mediaEntryName(media: MediaRef): string {
  const base = sanitizeShareBasename(
    media.name.replace(/\.[^.]+$/, "") || "track",
    "track",
  );
  return `${SHARE_MEDIA_DIR}${base}${mediaExtension(media.name, media.mimeType)}`;
}

/** Conflict / handoff guidance written into every share package. */
export function sharePackageReadme(project: Project, includedMedia: boolean): string {
  const cueCount = project.songs.reduce((n, song) => n + song.cues.length, 0);
  const mediaLine = includedMedia
    ? `- Media is under ${SHARE_MEDIA_DIR} and referenced by each song's media.relativePath.`
    : `- This package has NO media bytes. The recipient must use Import audio for “${getActiveSong(project).media?.name ?? "the show track"}”.`;

  return `ShowCueDesigner shared show package
====================================

Show: ${project.name}
Project id: ${project.id}
Songs: ${project.songs.length}
Cues: ${cueCount}
Shared: ${new Date().toISOString()}

How to open
-----------
1. In ShowCueDesigner (web or Electron), click **Open shared**.
2. Choose this ${SHARE_PACKAGE_EXTENSION} file (USB, NAS, Drive, or Dropbox download).
   Legacy ${SHARE_PACKAGE_EXTENSION_LEGACY} packages still open.
3. Cues, departments, and settings restore offline — no account or network required.
4. If media is missing, the app prompts you to Import audio.

Contents
--------
- ${SHARE_PROJECT_PATH} — full show (same schema as ${PROJECT_FILE_EXTENSION})
${mediaLine}
- ${SHARE_README_PATH} — this file

Team handoff (MVP file sharing)
-------------------------------
ShowCueDesigner MVP sharing is **file-based**, not realtime multiplayer.

- Prefer one **show master** who owns the latest package.
- Hand off via USB / NAS / Drive / Dropbox: Share → send zip → teammate Open shared.
- **Open shared** enters **Show Mode** by default (edits locked) for SM / desk.
  Exit Show Mode in the app when you need to program. Packages may set preferShowMode.
- Do **not** edit the same Dropbox/Drive copy from two machines at once.
  Last writer wins and silent overwrites are easy; instead Share a new package after your pass.
- Keep department exports (MagicQ / grandMA / Eos / Hog / Avolites / SFX / FireOne / FireControl G3) separate from the master show package.
- Local **Save** (${PROJECT_FILE_EXTENSION}) remains for single-operator work; **Share** is for portable handoff with media.
  Legacy ${PROJECT_FILE_EXTENSION_LEGACY} files still open.

Offline
-------
No internet is required after install. Never upload show files to ShowCueDesigner servers —
everything stays on the machines you copy between.
`;
}

/**
 * Build zip entries for a portable team-share package.
 * Always packs project.json + README; packs media/ when bytes are provided.
 */
export function buildSharePackage(options: {
  project: Project;
  /** Audio to pack, one entry per song media id (songs without bytes ship cues only). */
  mediaFiles?: readonly SharePackageMediaInput[];
  /** Legacy single-track shorthand — applies to the active song's media. */
  mediaBytes?: Uint8Array | null;
  mediaName?: string;
  mediaMimeType?: string;
  /**
   * Written into project.json. Open shared honors via resolveSharedOpenEditMode.
   * Default true (SM/desk view-only) when omitted.
   */
  preferShowMode?: boolean;
}): BuiltSharePackage {
  let project = touchProject(options.project);
  const entries: SharePackageEntry[] = [];
  let includedMedia = false;
  const preferShowMode =
    options.preferShowMode === undefined ? true : options.preferShowMode;

  const inputs = new Map<string, SharePackageMediaInput>();
  for (const f of options.mediaFiles ?? []) {
    if (f.bytes.byteLength > 0) inputs.set(f.mediaId, f);
  }
  const active = getActiveSong(project);
  if (
    options.mediaBytes &&
    options.mediaBytes.byteLength > 0 &&
    !inputs.has(active.media?.id ?? "media")
  ) {
    inputs.set(active.media?.id ?? "media", {
      mediaId: active.media?.id ?? "media",
      bytes: options.mediaBytes,
      name: options.mediaName,
      mimeType: options.mediaMimeType,
    });
  }

  const usedPaths = new Set<string>();
  const songs: Song[] = project.songs.map((song) => {
    if (!song.media) return song;
    const input = inputs.get(song.media.id);
    if (!input) {
      // Clear stale relativePath so recipients don't look for missing files.
      const { relativePath: _drop, ...rest } = song.media;
      void _drop;
      return { ...song, media: { ...rest } };
    }
    const mediaMeta: MediaRef = {
      id: song.media.id,
      name: input.name || song.media.name || "track",
      mimeType: input.mimeType || song.media.mimeType,
      durationSec: song.media.durationSec ?? 0,
      hash: song.media.hash,
      file: song.media.file,
    };
    let relativePath = mediaEntryName(mediaMeta);
    if (usedPaths.has(relativePath)) {
      const dot = relativePath.lastIndexOf(".");
      relativePath = `${relativePath.slice(0, dot)}-${mediaMeta.id.replace(/[^\w]/g, "").slice(0, 6)}${relativePath.slice(dot)}`;
    }
    usedPaths.add(relativePath);
    entries.push({ filename: relativePath, content: input.bytes });
    includedMedia = true;
    return { ...song, media: { ...mediaMeta, relativePath } };
  });
  project = { ...project, songs };

  // project.json uses the same ProjectFile shape as .socd (no embedded media —
  // binary lives under media/ for teammate handoff).
  entries.unshift({
    filename: SHARE_PROJECT_PATH,
    content: serializeProject(project, undefined, preferShowMode),
  });
  entries.push({
    filename: SHARE_README_PATH,
    content: sharePackageReadme(project, includedMedia),
  });

  const filename = `${sanitizeShareBasename(project.name)}${SHARE_PACKAGE_EXTENSION}`;
  return { filename, entries, includedMedia, preferShowMode };
}

function normalizeZipPath(name: string): string {
  return name.replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "");
}

function findProjectJson(
  files: Map<string, Uint8Array>,
): { path: string; text: string } {
  const preferred = [
    SHARE_PROJECT_PATH,
    "show.socd",
    "show.cueproj.json",
    "project.cueproj.json",
  ];
  for (const p of preferred) {
    const bytes = files.get(p);
    if (bytes) {
      return { path: p, text: new TextDecoder().decode(bytes) };
    }
  }
  // Any *.socd or *.cueproj.json at archive root
  for (const [path, bytes] of files) {
    if (
      !path.includes("/") &&
      (path.endsWith(".socd") || path.endsWith(".cueproj.json"))
    ) {
      return { path, text: new TextDecoder().decode(bytes) };
    }
  }
  // Bare .json at root that looks like a project
  for (const [path, bytes] of files) {
    if (!path.includes("/") && path.endsWith(".json") && path !== SHARE_README_PATH) {
      const text = new TextDecoder().decode(bytes);
      try {
        deserializeProject(text);
        return { path, text };
      } catch {
        // try next
      }
    }
  }
  throw new PersistError(
    `Share package missing ${SHARE_PROJECT_PATH} (or a .socd / .cueproj.json)`,
  );
}

function pickMediaBytes(
  song: Song,
  files: Map<string, Uint8Array>,
  fallbackAnyFile: boolean,
): SharePackageMedia | undefined {
  const media = song.media;
  if (!media) return undefined;
  const candidates: string[] = [];
  if (media.relativePath) candidates.push(normalizeZipPath(media.relativePath));
  // v1 packages: a lone song may have lost its relativePath — any media/ file.
  if (fallbackAnyFile) {
    for (const path of files.keys()) {
      if (path.startsWith(SHARE_MEDIA_DIR) && !path.endsWith("/")) {
        candidates.push(path);
      }
    }
  }
  for (const path of candidates) {
    const bytes = files.get(path);
    if (!bytes || bytes.byteLength === 0) continue;
    return {
      relativePath: path,
      name: media.name || path.slice(path.lastIndexOf("/") + 1) || "track",
      mimeType: media.mimeType || "application/octet-stream",
      bytes,
    };
  }
  return undefined;
}

/**
 * Parse a share package from already-extracted zip entries.
 * Accepts Map or list of {filename, content}.
 */
export function parseSharePackage(
  entries:
    | ReadonlyMap<string, Uint8Array>
    | readonly { filename: string; content: Uint8Array }[],
): ParsedSharePackage {
  const files = new Map<string, Uint8Array>();
  if (entries instanceof Map) {
    for (const [k, v] of entries) {
      files.set(normalizeZipPath(k), v);
    }
  } else {
    for (const e of entries as readonly { filename: string; content: Uint8Array }[]) {
      files.set(normalizeZipPath(e.filename), e.content);
    }
  }
  if (files.size === 0) {
    throw new PersistError("Share package is empty");
  }

  const { text } = findProjectJson(files);
  const file: ProjectFile = deserializeProject(text);
  const mediaFiles: Record<string, SharePackageMedia> = {};
  for (const song of file.project.songs) {
    const picked = pickMediaBytes(song, files, file.project.songs.length === 1);
    if (picked && song.media) mediaFiles[song.media.id] = picked;
  }
  const activeMediaId = getActiveSong(file.project).media?.id;

  return {
    project: file.project,
    mediaDataUrls: file.mediaDataUrls,
    preferShowMode: file.preferShowMode,
    media: activeMediaId ? mediaFiles[activeMediaId] : undefined,
    mediaFiles,
    entryNames: [...files.keys()],
  };
}

/** True when a filename looks like a ShowCueDesigner (or legacy) share archive. */
export function isSharePackageFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith(SHARE_PACKAGE_EXTENSION) ||
    lower.endsWith(SHARE_PACKAGE_EXTENSION_LEGACY) ||
    lower.endsWith(".cuedesigner.zip") ||
    (lower.endsWith(".zip") && (lower.includes("cue") || lower.includes("socd")))
  );
}
