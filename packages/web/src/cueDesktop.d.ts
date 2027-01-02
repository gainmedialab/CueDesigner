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
  | "save-as"
  | "share"
  | "export"
  | "timecode"
  | "audio-io"
  | "midi-io"
  | "ma3-sync"
  | "eos-io"
  | "magicq-follow"
  | "hog-go"
  | "avolites-go"
  | "network-io"
  | "raw-io"
  | "companion-remote"
  | "tempo-track"
  | "sections-track"
  | "osc-log"
  | "cue-library"
  | "setlist"
  | "help"
  | "shortcuts"
  | "help-alpha";

/** Open / Open Shared with file bytes from the native dialog. */
type CueDesktopFileOpenPayload = {
  action: "open" | "open-shared" | "import-tempo-midi";
  name: string;
  base64: string;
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

type CueDesktopSaveResult =
  | {
      ok: true;
      filePath: string;
      media: {
        dir: string | null;
        written: number;
        copied: number;
        missing: string[];
      };
    }
  | { ok: false; reason?: string };

type CueDesktopMediaReadResult =
  | {
      ok: true;
      data: ArrayBuffer;
      name: string;
      mimeType: string;
      viaMediaFolder: boolean;
    }
  | { ok: false; reason?: string };

type CueDesktopCompanionRemoteOptions = {
  scope: "local" | "network";
  port: number;
  allowedIp: string;
};

type CueDesktopCompanionRemoteStatus = CueDesktopCompanionRemoteOptions & {
  listening: boolean;
  error: string | null;
};

type CueDesktopCompanionRemoteEvent = {
  /** Absent when the sender is not allowed. */
  packetBase64?: string;
  fromAddress: string;
  receivedAt: number;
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
  /**
   * Native Save dialog write (Save / Share). Project saves pass
   * `trackProjectPath` plus the song audio so it lands in the sibling
   * `<Show>_Media/` folder.
   */
  saveFile?(opts: {
    defaultPath: string;
    data: ArrayBuffer;
    mediaFiles?: { file: string; data: ArrayBuffer }[];
    mediaManifest?: { file: string; name?: string }[];
    trackProjectPath?: boolean;
    saveAs?: boolean;
  }): Promise<CueDesktopSaveResult>;
  /** Read a song's audio from the project's sibling Media folder. */
  readProjectMedia?(opts: {
    file?: string;
    name?: string;
  }): Promise<CueDesktopMediaReadResult>;
  /** Copy freshly imported audio into the project Media folder. */
  writeProjectMedia?(opts: {
    file: string;
    data: ArrayBuffer;
  }): Promise<{ ok: true; filePath: string } | { ok: false; reason?: string }>;
  /** Absolute path of a File from <input type=file> ("" when unknown). */
  getPathForFile?(file: File): string;
  /** Tell main which .socd on disk is open (in-app Open fallback). */
  setProjectPath?(projectPath: string): void;
  /** New project / shared open: forget the on-disk project path. */
  clearProjectPath?(): void;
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
  /** Run one cue in one Avolites Titan cue list (desktop only). */
  titanGo?(opts: {
    host: string;
    port: number;
    cueList: number;
    cueNo: string;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  /** Send one raw UDP datagram or TCP payload (desktop only). */
  sendRaw?(opts: {
    transport: "udp" | "tcp";
    host: string;
    port: number;
    payloadBase64: string;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  /** Companion Remote listener (desktop only, off at every launch). */
  getCompanionRemoteStatus?(): Promise<CueDesktopCompanionRemoteStatus>;
  startCompanionRemote?(
    opts: CueDesktopCompanionRemoteOptions,
  ): Promise<CueDesktopCompanionRemoteStatus>;
  stopCompanionRemote?(): Promise<CueDesktopCompanionRemoteStatus>;
  onCompanionRemote?(
    onEvent: (event: CueDesktopCompanionRemoteEvent) => void,
    onStatus: (status: CueDesktopCompanionRemoteStatus) => void,
  ): () => void;
  probeOscTarget?(opts: {
    host: string;
    port: number;
  }): Promise<{
    sendAccepted: boolean;
    replyReceived: boolean;
    error: string | null;
    detail: string;
  }>;
  /** Personal OSC library JSON from Electron userData (`null` = empty). */
  getOscLibrary?(): Promise<
    { ok: true; json: string | null } | { ok: false; error: string }
  >;
  /** Persist personal OSC library JSON into Electron userData. */
  setOscLibrary?(opts: {
    json: string;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  /** Per-machine audio I/O prefs JSON from Electron userData. */
  getAudioIoPrefs?(): Promise<
    { ok: true; json: string | null } | { ok: false; error: string }
  >;
  /** Persist per-machine audio I/O prefs into Electron userData. */
  setAudioIoPrefs?(opts: {
    json: string;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  /** Re-arm macOS Sequoia Local Network Allow triggers. */
  requestLocalNetworkAccess?(opts?: {
    force?: boolean;
  }): Promise<{ ok: true } | { ok: false; error?: string }>;
  /** Best-effort open System Settings → Local Network. */
  openLocalNetworkSettings?(): Promise<{ ok: boolean; error?: string }>;
  onOscPacket?(cb: (packet: CueDesktopOscPacket) => void): () => void;
  setArtNetListen?(opts: {
    enabled: boolean;
    port: number;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  setSacnListen?(opts: {
    enabled: boolean;
    port: number;
    universe: number;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  sendNetworkPacket?(opts: {
    host: string;
    port: number;
    packetBase64: string;
    broadcast?: boolean;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  listUsbDmxPorts?(): Promise<
    | { ok: true; ports: { path: string; label: string }[] }
    | { ok: false; error: string }
  >;
  sendUsbDmx?(opts: {
    path: string;
    adapter: "open" | "pro";
    packetBase64: string;
  }): Promise<{ ok: true } | { ok: false; error: string }>;
  onNetworkPacket?(cb: (packet: {
    kind: "artnet" | "sacn";
    packetBase64: string;
    fromAddress: string;
    fromPort: number;
    receivedAtMs?: number;
  }) => void): () => void;
}

interface Window {
  cueDesktop?: CueDesktopBridge;
}
