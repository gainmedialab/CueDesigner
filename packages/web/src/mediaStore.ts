/**
 * Offline media blob store (IndexedDB).
 *
 * v2: one blob per song media, keyed `${projectId}:${mediaId}` in `songMedia`.
 * The v1 store (`media`, keyed by project id) is kept read-only so alpha.13
 * projects reopen with their audio.
 */

const DB_NAME = "cuedesigner";
const DB_VERSION = 2;
const LEGACY_STORE = "media";
const STORE = "songMedia";

/** Embed media bytes in `.socd` when at or under this size (web only). */
export const MEDIA_EMBED_MAX_BYTES = 8 * 1024 * 1024;
/** Total embedded audio per `.socd` (web) so multi-song files stay small. */
export const MEDIA_EMBED_TOTAL_MAX_BYTES = 24 * 1024 * 1024;

export interface StoredMedia {
  /** `${projectId}:${mediaId}` */
  key: string;
  projectId: string;
  mediaId: string;
  name: string;
  mimeType: string;
  blob: Blob;
  updatedAt: string;
}

interface LegacyStoredMedia {
  projectId: string;
  name: string;
  mimeType: string;
  blob: Blob;
  updatedAt: string;
}

export function songMediaKey(projectId: string, mediaId: string): string {
  return `${projectId}:${mediaId}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () =>
      reject(req.error ?? new Error("Failed to open media IndexedDB"));
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(LEGACY_STORE)) {
        db.createObjectStore(LEGACY_STORE, { keyPath: "projectId" });
      }
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

function idbReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("IndexedDB request failed"));
  });
}

export async function putSongMedia(
  projectId: string,
  mediaId: string,
  blob: Blob,
  meta: { name: string; mimeType: string },
): Promise<void> {
  const db = await openDb();
  try {
    const record: StoredMedia = {
      key: songMediaKey(projectId, mediaId),
      projectId,
      mediaId,
      name: meta.name,
      mimeType: meta.mimeType,
      blob,
      updatedAt: new Date().toISOString(),
    };
    const tx = db.transaction(STORE, "readwrite");
    await idbReq(tx.objectStore(STORE).put(record));
  } finally {
    db.close();
  }
}

/**
 * Look up a song's audio. Falls back to the v1 single-blob record when its
 * file name matches (alpha.13 projects keep their media id across migration).
 */
export async function getSongMedia(
  projectId: string,
  mediaId: string,
  legacyName?: string,
): Promise<StoredMedia | null> {
  const db = await openDb();
  try {
    const hit = await idbReq(
      db
        .transaction(STORE, "readonly")
        .objectStore(STORE)
        .get(songMediaKey(projectId, mediaId)) as IDBRequest<
        StoredMedia | undefined
      >,
    );
    if (hit) return hit;
    if (!legacyName) return null;
    const legacy = await idbReq(
      db
        .transaction(LEGACY_STORE, "readonly")
        .objectStore(LEGACY_STORE)
        .get(projectId) as IDBRequest<LegacyStoredMedia | undefined>,
    );
    if (!legacy || legacy.name !== legacyName) return null;
    return {
      key: songMediaKey(projectId, mediaId),
      projectId,
      mediaId,
      name: legacy.name,
      mimeType: legacy.mimeType,
      blob: legacy.blob,
      updatedAt: legacy.updatedAt,
    };
  } finally {
    db.close();
  }
}

export async function deleteSongMedia(
  projectId: string,
  mediaId: string,
): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    await idbReq(tx.objectStore(STORE).delete(songMediaKey(projectId, mediaId)));
  } finally {
    db.close();
  }
}

/** Drop every cached blob of a project (new project / replaced project). */
export async function deleteProjectMedia(projectId: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction([STORE, LEGACY_STORE], "readwrite");
    await idbReq(tx.objectStore(LEGACY_STORE).delete(projectId));
    await idbReq(
      tx
        .objectStore(STORE)
        .delete(IDBKeyRange.bound(`${projectId}:`, `${projectId}:\uffff`)),
    );
  } finally {
    db.close();
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Expected data URL string"));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error("Failed to encode media"));
    reader.readAsDataURL(blob);
  });
}

/**
 * Decode a data: URL to a Blob without `fetch`.
 * `fetch(data:…)` is unreliable under Electron `file://` (esp. Windows) and
 * can fail for large embedded media — Open then looked like "media missing".
 */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const match =
    /^data:([^;,]+)?(?:;charset=[^;,]+)?(;base64)?,([\s\S]*)$/i.exec(dataUrl);
  if (!match) {
    // Fallback for odd shapes — last resort.
    const res = await fetch(dataUrl);
    if (!res.ok) throw new Error("Failed to decode media data URL");
    return res.blob();
  }
  const mime = match[1]?.trim() || "application/octet-stream";
  const isBase64 = Boolean(match[2]);
  const data = match[3] ?? "";
  if (isBase64) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(data)], { type: mime });
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MiB`;
}
