/**
 * User-facing project / share file naming for ShowCueDesigner.
 * npm scopes (@cuedesigner/*) and the GitHub repo path stay CueDesigner.
 */

/** Canonical on-disk project extension (Save writes this). */
export const PROJECT_FILE_EXTENSION = ".socd";

/** Pre–ShowCueDesigner project extension — still accepted on Open. */
export const PROJECT_FILE_EXTENSION_LEGACY = ".cueproj.json";

/** Portable team-share archive extension (Share writes this). */
export const SHARE_PACKAGE_EXTENSION = ".socd.zip";

/** Legacy share archive — still accepted on Open shared. */
export const SHARE_PACKAGE_EXTENSION_LEGACY = ".cueproj.zip";

/** Suggested Save / dialog basename when the show has no name. */
export const DEFAULT_PROJECT_BASENAME = "show";

/** True when a filename looks like a ShowCueDesigner (or legacy) project file. */
export function isProjectFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith(PROJECT_FILE_EXTENSION) ||
    lower.endsWith(PROJECT_FILE_EXTENSION_LEGACY) ||
    (lower.endsWith(".json") && !lower.endsWith(".zip"))
  );
}

/** Suggested download / save filename for a local project. */
export function projectSaveFilename(showName: string): string {
  const cleaned = showName.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
  return `${cleaned || DEFAULT_PROJECT_BASENAME}${PROJECT_FILE_EXTENSION}`;
}
