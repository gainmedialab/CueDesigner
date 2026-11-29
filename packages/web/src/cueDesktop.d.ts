/** Optional Electron preload bridge (absent in plain web). */
type CueDesktopShortcutAction =
  | "toggle-click"
  | "place-cue"
  | "place-cue-free"
  | "play"
  | "follow"
  | "zoomOut"
  | "zoomIn"
  | "snap"
  | "home"
  | "click"
  | "placeCue"
  | "placeCueFree"
  | "setLoopIn"
  | "setLoopOut"
  | "toggleLoop"
  | "help";

/** Native application File menu → renderer (Electron). */
type CueDesktopFileAction =
  | "new"
  | "open"
  | "open-shared"
  | "save"
  | "share"
  | "export";

/** Open / Open Shared with file bytes from the native dialog. */
type CueDesktopFileOpenPayload = {
  action: "open" | "open-shared";
  name: string;
  base64: string;
};

type CueDesktopFilePayload = CueDesktopFileAction | CueDesktopFileOpenPayload;

type CueDesktopBridgedBinding = {
  action: string;
  code: string;
  key: string;
};

interface CueDesktopBridge {
  /** True when running inside the Electron shell (prefer native File menu). */
  isDesktop?: boolean;
  /**
   * Electron `process.platform` (`darwin` | `win32` | `linux` | …).
   * Win/Linux keep the in-app File dropdown as a backup when the native bar
   * is missing; macOS hides it and uses the system menu bar.
   */
  platform?: string;
  onShortcut(cb: (action: CueDesktopShortcutAction) => void): () => void;
  /** Sync remapped bare-letter keys for the desktop before-input bridge. */
  setShortcutBindings?(bindings: CueDesktopBridgedBinding[]): void;
  onFileAction?(cb: (payload: CueDesktopFilePayload) => void): () => void;
  /** Native Save dialog write (Save / Share). */
  saveFile?(opts: {
    defaultPath: string;
    data: ArrayBuffer;
  }): Promise<{ ok: true; filePath: string } | { ok: false; reason?: string }>;
}

interface Window {
  cueDesktop?: CueDesktopBridge;
}
