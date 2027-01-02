/**
 * Desktop bridge (`window.cueDesktop`) — thin IPC only; no project logic.
 * Main nudges bare remappable letters (macOS menu can eat keydown) + File/Window
 * menu actions. Main may also dispatch CustomEvents for string File actions /
 * bare shortcuts so a stale preload cannot silently drop menu commands. Web
 * ignores this module.
 */

import { contextBridge, ipcRenderer, webUtils } from "electron";
import type {
  CompanionRemoteEvent,
  CompanionRemoteOptions,
  CompanionRemoteStatus,
} from "./companionRemote";

/** Modern action ids + legacy aliases the renderer still accepts. */
export type CueDesktopShortcut =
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

export type CueDesktopFileAction =
  | "new"
  | "open"
  | "open-shared"
  | "import-audio"
  | "import-tempo-midi"
  | "save"
  | "save-as"
  | "share"
  | "export"
  /** Window → Timecode… (same cue:file channel as File actions). */
  | "timecode"
  /** Window → Audio I/O… */
  | "audio-io"
  /** Window → MIDI I/O… */
  | "midi-io"
  /** Window → grandMA3 Sync… */
  | "ma3-sync"
  /** Window → Eos I/O… */
  | "eos-io"
  /** Window → MagicQ Follow… */
  | "magicq-follow"
  /** Window → Hog Go… / Avolites Go… */
  | "hog-go"
  | "avolites-go"
  /** Window → Art-Net / sACN… */
  | "network-io"
  /** Window → Raw UDP / TCP… */
  | "raw-io"
  /** Window → Companion Remote… */
  | "companion-remote"
  /** Window → Tempo Track (show / hide tempo lane). */
  | "tempo-track"
  /** Window → Sections Track. */
  | "sections-track"
  /** Window → OSC Log… */
  | "osc-log"
  /** Window → Cue Library… */
  | "cue-library"
  | "setlist"
  /** Help → ShowCueDesigner Help… */
  | "help"
  /** Help → Keyboard Shortcuts… */
  | "shortcuts"
  /** Help → Alpha Testing… */
  | "help-alpha";

export type CueDesktopFileOpenPayload = {
  action: "open" | "open-shared" | "import-tempo-midi";
  name: string;
  base64: string;
};

export type CueDesktopFilePayload =
  | CueDesktopFileAction
  | CueDesktopFileOpenPayload;

export type CueDesktopBridgedBinding = {
  action: string;
  code: string;
  key: string;
};

const SHORTCUT_ACTIONS = new Set<string>([
  "toggle-click",
  "place-cue",
  "place-cue-free",
  "play",
  "follow",
  "zoomOut",
  "zoomIn",
  "snap",
  "home",
  "click",
  "placeCue",
  "placeCueFree",
  "setLoopIn",
  "setLoopOut",
  "toggleLoop",
  "help",
]);

const FILE_ACTIONS = new Set<CueDesktopFileAction>([
  "new",
  "open",
  "open-shared",
  "import-audio",
  "import-tempo-midi",
  "save",
  "save-as",
  "share",
  "export",
  "timecode",
  "audio-io",
  "midi-io",
  "ma3-sync",
  "eos-io",
  "magicq-follow",
  "hog-go",
  "avolites-go",
  "network-io",
  "raw-io",
  "companion-remote",
  "tempo-track",
  "sections-track",
  "osc-log",
  "cue-library",
  "setlist",
  "help",
  "shortcuts",
  "help-alpha",
]);

function isFilePayload(value: unknown): value is CueDesktopFilePayload {
  if (typeof value === "string") {
    return FILE_ACTIONS.has(value as CueDesktopFileAction);
  }
  if (!value || typeof value !== "object") return false;
  const obj = value as {
    action?: unknown;
    name?: unknown;
    base64?: unknown;
  };
  if (
    !(
      obj.action === "open" ||
      obj.action === "open-shared" ||
      obj.action === "import-tempo-midi"
    ) ||
    typeof obj.name !== "string" ||
    typeof obj.base64 !== "string"
  ) {
    return false;
  }
  return true;
}

export type CueDesktopOscPacket = {
  packetBase64: string;
  fromAddress: string;
  fromPort: number;
};

export type CueDesktopOscStatus = {
  listening: boolean;
  port: number;
  lastError: string | null;
};

export type CueDesktopNetworkPacket = {
  kind: "artnet" | "sacn";
  packetBase64: string;
  fromAddress: string;
  fromPort: number;
  receivedAtMs?: number;
};

contextBridge.exposeInMainWorld("cueDesktop", {
  isDesktop: true,
  /** Node platform string — renderer shows in-app File on win32 when native bar fails. */
  platform: process.platform,
  onShortcut(cb: (action: CueDesktopShortcut) => void): () => void {
    const listener = (_event: unknown, action: unknown) => {
      if (typeof action === "string" && SHORTCUT_ACTIONS.has(action)) {
        cb(action as CueDesktopShortcut);
      }
    };
    ipcRenderer.on("cue:shortcut", listener);
    return () => {
      ipcRenderer.removeListener("cue:shortcut", listener);
    };
  },
  /** Push remapped bare-letter bindings so macOS menu path claims the right keys. */
  setShortcutBindings(bindings: CueDesktopBridgedBinding[]): void {
    if (!Array.isArray(bindings)) return;
    ipcRenderer.send("cue:set-shortcut-bindings", bindings);
  },
  onFileAction(cb: (payload: CueDesktopFilePayload) => void): () => void {
    const listener = (_event: unknown, payload: unknown) => {
      if (isFilePayload(payload)) cb(payload);
    };
    ipcRenderer.on("cue:file", listener);
    return () => {
      ipcRenderer.removeListener("cue:file", listener);
    };
  },
  /** Native Save dialog — avoids Chromium blocking programmatic <a download>. */
  saveFile(opts: {
    defaultPath: string;
    data: ArrayBuffer;
    mediaFiles?: { file: string; data: ArrayBuffer }[];
    mediaManifest?: { file: string; name?: string }[];
    trackProjectPath?: boolean;
    saveAs?: boolean;
  }): Promise<unknown> {
    return ipcRenderer.invoke("cue:save-file", opts);
  },
  /** Read a song's audio from the project's sibling Media folder. */
  readProjectMedia(opts: { file?: string; name?: string }): Promise<unknown> {
    return ipcRenderer.invoke("cue:media-read", opts);
  },
  /** Copy a freshly imported song audio file into the project Media folder. */
  writeProjectMedia(opts: { file: string; data: ArrayBuffer }): Promise<unknown> {
    return ipcRenderer.invoke("cue:media-write", opts);
  },
  /** Absolute path of a File picked via <input type=file> ("" when unknown). */
  getPathForFile(file: File): string {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return "";
    }
  },
  /** Tell main which .socd on disk is open (in-app Open fallback). */
  setProjectPath(projectPath: string): void {
    if (typeof projectPath === "string" && projectPath) {
      ipcRenderer.send("cue:project-path-set", projectPath);
    }
  },
  /** New project / shared open: forget the on-disk project path. */
  clearProjectPath(): void {
    ipcRenderer.send("cue:project-path-clear");
  },
  /** Live OSC — UDP listen status (desktop only). */
  getOscStatus(): Promise<CueDesktopOscStatus> {
    return ipcRenderer.invoke("cue:osc-get-status");
  },
  /** Start/stop UDP OSC listen. */
  setOscListen(opts: {
    enabled: boolean;
    port: number;
  }): Promise<{ ok: true; port: number } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:osc-set-listen", opts);
  },
  /** Send a pre-encoded OSC packet (renderer encodes via core). */
  sendOsc(opts: {
    host: string;
    port: number;
    packetBase64: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:osc-send", opts);
  },
  /** Run one cue in one Avolites Titan cue list (WebAPI, desktop only). */
  titanGo(opts: {
    host: string;
    port: number;
    cueList: number;
    cueNo: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:titan-go", opts);
  },
  /** Send one raw UDP datagram or TCP payload to a project target. */
  sendRaw(opts: {
    transport: "udp" | "tcp";
    host: string;
    port: number;
    payloadBase64: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:raw-send", opts);
  },
  /** Companion Remote listener. Off until startCompanionRemote is called. */
  getCompanionRemoteStatus(): Promise<CompanionRemoteStatus> {
    return ipcRenderer.invoke("cue:companion-remote-status");
  },
  startCompanionRemote(
    opts: CompanionRemoteOptions,
  ): Promise<CompanionRemoteStatus> {
    return ipcRenderer.invoke("cue:companion-remote-start", opts);
  },
  stopCompanionRemote(): Promise<CompanionRemoteStatus> {
    return ipcRenderer.invoke("cue:companion-remote-stop");
  },
  onCompanionRemote(
    onEvent: (event: CompanionRemoteEvent) => void,
    onStatus: (status: CompanionRemoteStatus) => void,
  ): () => void {
    const event = (_e: unknown, payload: CompanionRemoteEvent) =>
      onEvent(payload);
    const changed = (_e: unknown, payload: CompanionRemoteStatus) =>
      onStatus(payload);
    ipcRenderer.on("cue:companion-remote-event", event);
    ipcRenderer.on("cue:companion-remote-changed", changed);
    return () => {
      ipcRenderer.removeListener("cue:companion-remote-event", event);
      ipcRenderer.removeListener("cue:companion-remote-changed", changed);
    };
  },
  /** UDP health probe for a project OSC target (desktop only). */
  probeOscTarget(opts: {
    host: string;
    port: number;
  }): Promise<{
    sendAccepted: boolean;
    replyReceived: boolean;
    error: string | null;
    detail: string;
  }> {
    return ipcRenderer.invoke("cue:osc-probe-target", opts);
  },
  /** Personal OSC library from Electron userData (null json = empty). */
  getOscLibrary(): Promise<
    { ok: true; json: string | null } | { ok: false; error: string }
  > {
    return ipcRenderer.invoke("cue:osc-library-get");
  },
  /** Persist personal OSC library JSON into userData. */
  setOscLibrary(opts: {
    json: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:osc-library-set", opts);
  },
  /** Per-machine audio I/O prefs from Electron userData (null json = empty). */
  getAudioIoPrefs(): Promise<
    { ok: true; json: string | null } | { ok: false; error: string }
  > {
    return ipcRenderer.invoke("cue:audio-io-prefs-get");
  },
  /** Persist per-machine audio I/O prefs into userData. */
  setAudioIoPrefs(opts: {
    json: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:audio-io-prefs-set", opts);
  },
  /** Re-run Sequoia Local Network consent triggers (macOS). */
  requestLocalNetworkAccess(opts?: {
    force?: boolean;
  }): Promise<{ ok: true } | { ok: false; error?: string }> {
    return ipcRenderer.invoke("cue:local-network-probe", opts ?? { force: true });
  },
  /** Open System Settings → Privacy → Local Network (best-effort deep link). */
  openLocalNetworkSettings(): Promise<{ ok: boolean; error?: string }> {
    return ipcRenderer.invoke("cue:open-local-network-settings");
  },
  setArtNetListen(opts: {
    enabled: boolean;
    port: number;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:artnet-set-listen", opts);
  },
  setSacnListen(opts: {
    enabled: boolean;
    port: number;
    universe: number;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:sacn-set-listen", opts);
  },
  sendNetworkPacket(opts: {
    host: string;
    port: number;
    packetBase64: string;
    broadcast?: boolean;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:network-send", opts);
  },
  listUsbDmxPorts(): Promise<
    | { ok: true; ports: { path: string; label: string }[] }
    | { ok: false; error: string }
  > {
    return ipcRenderer.invoke("cue:usb-dmx-list");
  },
  sendUsbDmx(opts: {
    path: string;
    adapter: "open" | "pro";
    packetBase64: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> {
    return ipcRenderer.invoke("cue:usb-dmx-send", opts);
  },
  onNetworkPacket(cb: (packet: CueDesktopNetworkPacket) => void): () => void {
    const listener = (_event: unknown, payload: unknown) => {
      if (!payload || typeof payload !== "object") return;
      const obj = payload as {
        kind?: unknown;
        packetBase64?: unknown;
        fromAddress?: unknown;
        fromPort?: unknown;
        receivedAtMs?: unknown;
      };
      if (
        (obj.kind !== "artnet" && obj.kind !== "sacn") ||
        typeof obj.packetBase64 !== "string" ||
        typeof obj.fromAddress !== "string" ||
        typeof obj.fromPort !== "number"
      ) {
        return;
      }
      cb({
        kind: obj.kind,
        packetBase64: obj.packetBase64,
        fromAddress: obj.fromAddress,
        fromPort: obj.fromPort,
        receivedAtMs:
          typeof obj.receivedAtMs === "number" ? obj.receivedAtMs : undefined,
      });
    };
    ipcRenderer.on("cue:network-packet", listener);
    return () => {
      ipcRenderer.removeListener("cue:network-packet", listener);
    };
  },
  /** Inbound OSC packets from the main-process UDP socket. */
  onOscPacket(cb: (packet: CueDesktopOscPacket) => void): () => void {
    const listener = (_event: unknown, payload: unknown) => {
      if (!payload || typeof payload !== "object") return;
      const obj = payload as {
        packetBase64?: unknown;
        fromAddress?: unknown;
        fromPort?: unknown;
      };
      if (
        typeof obj.packetBase64 !== "string" ||
        typeof obj.fromAddress !== "string" ||
        typeof obj.fromPort !== "number"
      ) {
        return;
      }
      cb({
        packetBase64: obj.packetBase64,
        fromAddress: obj.fromAddress,
        fromPort: obj.fromPort,
      });
    };
    ipcRenderer.on("cue:osc-packet", listener);
    return () => {
      ipcRenderer.removeListener("cue:osc-packet", listener);
    };
  },
});
