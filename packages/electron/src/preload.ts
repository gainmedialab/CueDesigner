/**
 * Desktop bridge (`window.cueDesktop`) — thin IPC only; no project logic.
 * Main nudges bare remappable letters (macOS menu can eat keydown) + File/Window
 * menu actions. Main may also dispatch CustomEvents for string File actions /
 * bare shortcuts so a stale preload cannot silently drop menu commands. Web
 * ignores this module.
 */

import { contextBridge, ipcRenderer } from "electron";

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
  | "share"
  | "export"
  /** Window → Timecode… (same cue:file channel as File actions). */
  | "timecode"
  /** Window → Tempo Track (show / hide tempo lane). */
  | "tempo-track"
  /** Window → Sections Track. */
  | "sections-track"
  /** Window → OSC Log… */
  | "osc-log"
  /** Window → Cue Library… */
  | "cue-library"
  /** Help → ShowCueDesigner Help… */
  | "help"
  /** Help → Keyboard Shortcuts… */
  | "shortcuts"
  /** Help → Alpha Testing… */
  | "help-alpha";

export type CueDesktopSiblingMedia = {
  name: string;
  base64: string;
  mimeType: string;
};

export type CueDesktopFileOpenPayload = {
  action: "open" | "open-shared" | "import-tempo-midi";
  name: string;
  base64: string;
  siblingMedia?: CueDesktopSiblingMedia;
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
  "share",
  "export",
  "timecode",
  "tempo-track",
  "sections-track",
  "osc-log",
  "cue-library",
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
    siblingMedia?: unknown;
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
  if (obj.siblingMedia != null) {
    if (typeof obj.siblingMedia !== "object") return false;
    const sib = obj.siblingMedia as {
      name?: unknown;
      base64?: unknown;
      mimeType?: unknown;
    };
    if (
      typeof sib.name !== "string" ||
      typeof sib.base64 !== "string" ||
      typeof sib.mimeType !== "string"
    ) {
      return false;
    }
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
  }): Promise<{ ok: true; filePath: string } | { ok: false; reason?: string }> {
    return ipcRenderer.invoke("cue:save-file", opts);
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
