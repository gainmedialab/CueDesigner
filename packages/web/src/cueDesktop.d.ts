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

/**
 * Native application menu → renderer (Electron).
 * Document actions come from File; `timecode` / `tempo-track` from Window;
 * Help menu actions below.
 */
type CueDesktopFileAction =
  | "new"
  | "open"
  | "open-shared"
  | "import-audio"
  | "import-tempo-midi"
  | "save"
  | "share"
  | "export"
  | "timecode"
  | "tempo-track"
  | "sections-track"
  | "osc-log"
  | "cue-library"
  | "help"
  | "shortcuts"
  | "help-alpha";

/** Sibling audio attached by desktop Open when found next to the project JSON. */
type CueDesktopSiblingMedia = {
  name: string;
  base64: string;
  mimeType: string;
};

/** Open / Open Shared with file bytes from the native dialog. */
type CueDesktopFileOpenPayload = {
  action: "open" | "open-shared" | "import-tempo-midi";
  name: string;
  base64: string;
  siblingMedia?: CueDesktopSiblingMedia;
};

type CueDesktopFilePayload = CueDesktopFileAction | CueDesktopFileOpenPayload;

type CueDesktopBridgedBinding = {
  action: string;
  code: string;
  key: string;
};

type CueDesktopOscPacket = {
  packetBase64: string;
  fromAddress: string;
  fromPort: number;
};

type CueDesktopOscStatus = {
  listening: boolean;
  port: number;
  lastError: string | null;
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
  /** Live OSC UDP status (desktop only). */
  getOscStatus?(): Promise<CueDesktopOscStatus>;
  setOscListen?(opts: {
    enabled: boolean;
    port: number;
  }): Promise<{ ok: true; port: number } | { ok: false; error: string }>;
  sendOsc?(opts: {
    host: string;
    port: number;
    packetBase64: string;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  /** Re-arm macOS Sequoia Local Network Allow triggers. */
  requestLocalNetworkAccess?(opts?: {
    force?: boolean;
  }): Promise<{ ok: true } | { ok: false; error?: string }>;
  /** Best-effort open System Settings → Local Network. */
  openLocalNetworkSettings?(): Promise<{ ok: boolean; error?: string }>;
  onOscPacket?(cb: (packet: CueDesktopOscPacket) => void): () => void;
}

interface Window {
  cueDesktop?: CueDesktopBridge;
}
