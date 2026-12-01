/**
 * Electron main process for ShowCueDesigner.
 *
 * Owns: BrowserWindow lifecycle, native File dialogs, application menu,
 * macOS/Win shortcut bridges, UDP OSC listen/send, Sequoia Local Network probe.
 * Renderer still owns project state, encode, and timeline logic.
 *
 * Search section markers: File bridge · OSC IPC · Menu · Shortcuts · Window · App ready
 */

import {
  app,
  BrowserWindow,
  Menu,
  MenuItem,
  dialog,
  ipcMain,
  session,
  shell,
} from "electron";
import * as fs from "node:fs";
import * as fsp from "node:fs/promises";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import {
  openLocalNetworkSettings,
  probeLocalNetworkAccessOnce,
} from "./localNetworkProbe";
import {
  getOscListenState,
  sendOscPacket,
  setOscListen,
  shutdownOscUdp,
} from "./oscUdp";

const isDev = !app.isPackaged;
const DEV_URL = process.env.CUEDESIGNER_DEV_URL?.trim() || "";

/** Sibling media beside a .socd — hard cap so Open cannot IPC-base64 multi‑GB WAV. */
const SIBLING_MEDIA_MAX_BYTES = 32 * 1024 * 1024;

/** CSP for the local renderer (file:// or Vite DEV_URL). */
const RENDERER_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: data:",
  // blob: allowed so any residual fetch(blob:) (waveform historically) is not blocked;
  // waveform decode itself prefers Blob.arrayBuffer() and does not need fetch.
  "connect-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Only http(s) leave the app via openExternal — block file:, javascript:, etc. */
function isSafeExternalUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Offline show machines: keep chase / audio clocks alive when unfocused. */
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

type BridgedFileAction =
  | "new"
  | "open"
  | "open-shared"
  | "import-audio"
  | "import-tempo-midi"
  | "save"
  | "share"
  | "export"
  /** Window → Timecode… (same IPC channel as File actions). */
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
  /** Help → Keyboard Shortcuts… (deep-link to shortcuts popover). */
  | "shortcuts"
  /** Help → Alpha Testing… (Help panel → alpha section). */
  | "help-alpha";

/** Optional sibling audio found next to a .socd (desktop Open; legacy .cueproj.json still opens). */
type SiblingMediaPayload = {
  name: string;
  /** Base64 file bytes. */
  base64: string;
  mimeType: string;
};

/** Payload for Open / Open Shared (native dialog + file bytes). */
type FileOpenPayload = {
  action: "open" | "open-shared" | "import-tempo-midi";
  name: string;
  /** Base64 file bytes — structured-clone safe across contextBridge. */
  base64: string;
  /**
   * When Open finds `project.media.name` beside the chosen JSON (same folder)
   * and the project has no embedded mediaDataUrl, attach those bytes so Win/Mac
   * Open restores playback without a manual re-import.
   */
  siblingMedia?: SiblingMediaPayload;
};

type FileBridgePayload = BridgedFileAction | FileOpenPayload;

// ── Window targeting helpers ─────────────────────────────────────────
function asBrowserWindow(
  win: BrowserWindow | Electron.BaseWindow | null | undefined,
): BrowserWindow | null {
  if (!win || win.isDestroyed()) return null;
  // Menu click typings use BaseWindow; ShowCueDesigner only creates BrowserWindows.
  if (win instanceof BrowserWindow) return win;
  return null;
}

function resolveTargetWindow(
  browserWindow?: BrowserWindow | Electron.BaseWindow | null,
): BrowserWindow | null {
  const fromMenu = asBrowserWindow(browserWindow ?? null);
  if (fromMenu) return fromMenu;
  const focused = BrowserWindow.getFocusedWindow();
  if (focused && !focused.isDestroyed()) return focused;
  const [first] = BrowserWindow.getAllWindows();
  return first && !first.isDestroyed() ? first : null;
}

// ── File bridge: menu → IPC (+ CustomEvent for string actions) ───────
/**
 * Deliver File-menu payloads:
 * - Always IPC (`cue:file`) for preload listeners.
 * - String actions also get a `cuedesigner-file` CustomEvent (same dual-path
 *   as shortcut nudges) so a stale preload cannot silently drop New/Save/etc.
 * - Open payloads stay IPC-only (base64 can be large).
 */
function deliverFilePayload(
  win: BrowserWindow,
  payload: FileBridgePayload,
): void {
  win.webContents.send("cue:file", payload);
  if (typeof payload !== "string") return;
  void win.webContents
    .executeJavaScript(
      `window.dispatchEvent(new CustomEvent('cuedesigner-file',{detail:${JSON.stringify(payload)}}))`,
    )
    .catch((err) => {
      console.warn("[ShowCueDesigner] cuedesigner-file dispatch failed:", err);
    });
}

function sendFileAction(
  action: BridgedFileAction,
  browserWindow?: BrowserWindow | Electron.BaseWindow | null,
): void {
  const win = resolveTargetWindow(browserWindow);
  if (!win) {
    console.warn(`[ShowCueDesigner] File "${action}" — no BrowserWindow`);
    return;
  }
  console.log(`[ShowCueDesigner] File menu → ${action}`);
  deliverFilePayload(win, action);
}

async function openWithNativeDialog(
  action: "open" | "open-shared" | "import-tempo-midi",
  browserWindow?: BrowserWindow | Electron.BaseWindow | null,
): Promise<void> {
  const win = resolveTargetWindow(browserWindow);
  if (!win) {
    console.warn(`[ShowCueDesigner] File "${action}" — no BrowserWindow`);
    return;
  }
  const result = await dialog.showOpenDialog(win, {
    title:
      action === "open"
        ? "Open Project"
        : action === "open-shared"
          ? "Open Shared Package"
          : "Import Tempo MIDI",
    properties: ["openFile"],
    filters:
      action === "open"
        ? [
            { name: "ShowCueDesigner Project", extensions: ["socd"] },
            { name: "Legacy CueDesigner Project", extensions: ["json"] },
            { name: "All Files", extensions: ["*"] },
          ]
        : action === "open-shared"
          ? [
            { name: "ShowCueDesigner Share", extensions: ["socd.zip", "zip"] },
            { name: "All Files", extensions: ["*"] },
            ]
          : [
              { name: "Standard MIDI File", extensions: ["mid", "midi"] },
              { name: "All Files", extensions: ["*"] },
            ],
  });
  if (result.canceled || result.filePaths.length === 0) return;
  const filePath = result.filePaths[0]!;
  try {
    const buf = await fsp.readFile(filePath);
    const payload: FileOpenPayload = {
      action,
      name: path.basename(filePath),
      base64: buf.toString("base64"),
    };

    // Desktop Open: if JSON references media by name and didn't embed bytes,
    // load a same-folder sibling (common show-USB layout).
    if (action === "open") {
      try {
        const text = buf.toString("utf8");
        const parsed = JSON.parse(text) as {
          mediaDataUrl?: unknown;
          project?: { media?: { name?: unknown; mimeType?: unknown } };
          media?: { name?: unknown; mimeType?: unknown };
        };
        const hasEmbed =
          typeof parsed.mediaDataUrl === "string" &&
          parsed.mediaDataUrl.length > 0;
        const mediaMeta =
          parsed.project && typeof parsed.project === "object"
            ? parsed.project.media
            : parsed.media;
        const mediaName =
          mediaMeta && typeof mediaMeta.name === "string"
            ? mediaMeta.name.trim()
            : "";
        if (!hasEmbed && mediaName && !mediaName.includes("..") && !path.isAbsolute(mediaName)) {
          const siblingPath = path.join(path.dirname(filePath), mediaName);
          // Resolve + ensure the sibling stays under the project folder (no symlink escape).
          const projectDir = path.resolve(path.dirname(filePath));
          const resolvedSibling = path.resolve(siblingPath);
          const underProject =
            resolvedSibling === projectDir ||
            resolvedSibling.startsWith(projectDir + path.sep);
          if (
            underProject &&
            fs.existsSync(resolvedSibling) &&
            fs.statSync(resolvedSibling).isFile()
          ) {
            const mediaStat = fs.statSync(resolvedSibling);
            if (mediaStat.size > SIBLING_MEDIA_MAX_BYTES) {
              console.warn(
                `[ShowCueDesigner] Skipping sibling media ${path.basename(resolvedSibling)} — ${mediaStat.size} bytes exceeds ${SIBLING_MEDIA_MAX_BYTES} cap`,
              );
            } else {
              const mediaBuf = await fsp.readFile(resolvedSibling);
              const mimeGuess =
                (mediaMeta && typeof mediaMeta.mimeType === "string"
                  ? mediaMeta.mimeType
                  : "") ||
                (mediaName.toLowerCase().endsWith(".wav")
                  ? "audio/wav"
                  : mediaName.toLowerCase().endsWith(".mp3")
                    ? "audio/mpeg"
                    : mediaName.toLowerCase().endsWith(".aiff") ||
                        mediaName.toLowerCase().endsWith(".aif")
                      ? "audio/aiff"
                      : "application/octet-stream");
              payload.siblingMedia = {
                name: path.basename(resolvedSibling),
                base64: mediaBuf.toString("base64"),
                mimeType: mimeGuess,
              };
              console.log(
                `[ShowCueDesigner] Open sibling media ${payload.siblingMedia.name} (${mediaBuf.length} bytes)`,
              );
            }
          }
        }
      } catch {
        // Non-JSON or no sibling — still deliver the project file.
      }
    }

    console.log(
      `[ShowCueDesigner] File menu → ${action} (${payload.name}, ${buf.length} bytes` +
        `${payload.siblingMedia ? `, +sibling ${payload.siblingMedia.name}` : ""})`,
    );
    deliverFilePayload(win, payload);
  } catch (err) {
    console.error(`[ShowCueDesigner] Failed to read ${filePath}:`, err);
    dialog.showErrorBox(
      "Open failed",
      err instanceof Error ? err.message : String(err),
    );
  }
}

// ── IPC: native Save dialog ──────────────────────────────────────────
function wireFileIpc(): void {
  ipcMain.handle(
    "cue:save-file",
    async (
      event,
      opts: { defaultPath?: string; data?: ArrayBuffer | Uint8Array },
    ) => {
      const win = BrowserWindow.fromWebContents(event.sender);
      if (!opts?.data) return { ok: false as const, reason: "no-data" };
      const saveOpts: Electron.SaveDialogOptions = {
        defaultPath: opts.defaultPath || "show.socd",
        filters: [
          { name: "ShowCueDesigner Project", extensions: ["socd"] },
          { name: "All Files", extensions: ["*"] },
        ],
      };
      const result =
        win && !win.isDestroyed()
          ? await dialog.showSaveDialog(win, saveOpts)
          : await dialog.showSaveDialog(saveOpts);
      if (result.canceled || !result.filePath) {
        return { ok: false as const, reason: "canceled" };
      }
      const bytes =
        opts.data instanceof ArrayBuffer
          ? Buffer.from(new Uint8Array(opts.data))
          : Buffer.from(opts.data);
      await fsp.writeFile(result.filePath, bytes);
      return { ok: true as const, filePath: result.filePath };
    },
  );
}

// ── IPC: OSC UDP + Local Network privacy helpers ─────────────────────
/** Live OSC desk GO / record — UDP listen + send (Mac/Win; no native addons). */
function wireOscIpc(): void {
  ipcMain.handle("cue:osc-get-status", () => getOscListenState());
  ipcMain.handle(
    "cue:osc-set-listen",
    async (_event, raw: { enabled?: unknown; port?: unknown }) => {
      const enabled = Boolean(raw?.enabled);
      const port =
        typeof raw?.port === "number"
          ? raw.port
          : Number.parseInt(String(raw?.port ?? ""), 10);
      return setOscListen({
        enabled,
        port: Number.isFinite(port) ? port : 9000,
      });
    },
  );
  ipcMain.handle(
    "cue:osc-send",
    async (
      _event,
      raw: { host?: unknown; port?: unknown; packetBase64?: unknown },
    ) => {
      if (typeof raw?.packetBase64 !== "string") {
        return { ok: false as const, error: "Missing packet" };
      }
      const port =
        typeof raw.port === "number"
          ? raw.port
          : Number.parseInt(String(raw.port ?? ""), 10);
      return sendOscPacket({
        host: typeof raw.host === "string" ? raw.host : "127.0.0.1",
        port: Number.isFinite(port) ? port : 9001,
        packetBase64: raw.packetBase64,
      });
    },
  );
  // Sequoia Local Network — re-arm probe + open Privacy settings from OSC UI.
  ipcMain.handle("cue:local-network-probe", (_event, raw?: { force?: unknown }) => {
    probeLocalNetworkAccessOnce({ force: Boolean(raw?.force) });
    return { ok: true as const };
  });
  ipcMain.handle("cue:open-local-network-settings", async () =>
    openLocalNetworkSettings(),
  );
}

// ── Application / window menus (macOS menu bar + Win/Linux window menu) ─
/** Built once; applied via setApplicationMenu and per-window setMenu on Win/Linux. */
let applicationMenu: Electron.Menu | null = null;

function appVersionLabel(): string {
  return app.getVersion();
}

function menuBarHasHelp(menu: Electron.Menu | null | undefined): boolean {
  return (menu?.items ?? []).some((item) => {
    const label = typeof item.label === "string" ? item.label : "";
    const role = typeof item.role === "string" ? item.role : "";
    return /help/i.test(label) || role.toLowerCase() === "help";
  });
}

function buildHelpSubmenu(): Electron.MenuItemConstructorOptions[] {
  const isMac = process.platform === "darwin";
  return [
    {
      label: "ShowCueDesigner Help…",
      click: (_item, browserWindow) => sendFileAction("help", browserWindow),
    },
    {
      label: "Keyboard Shortcuts…",
      // Prefer Slash over "/" — some Electron/macOS builds mishandle "/" accelerators.
      accelerator: "CmdOrControl+Slash",
      click: (_item, browserWindow) =>
        sendFileAction("shortcuts", browserWindow),
    },
    {
      label: "Alpha Testing…",
      click: (_item, browserWindow) =>
        sendFileAction("help-alpha", browserWindow),
    },
    ...(isMac
      ? [
          { type: "separator" as const },
          {
            label: "Request Local Network Access…",
            click: () => {
              probeLocalNetworkAccessOnce({ force: true });
            },
          },
          {
            label: "Local Network Settings…",
            click: () => {
              void openLocalNetworkSettings();
            },
          },
        ]
      : []),
    ...(!isMac
      ? [
          { type: "separator" as const },
          { role: "about" as const },
        ]
      : []),
  ];
}

/**
 * Ensure Help is the last top-level item. If buildFromTemplate / role handling
 * dropped it, append a plain labeled Help menu (packaged-path fail-safe).
 */
function ensureHelpOnMenu(menu: Electron.Menu): Electron.Menu {
  if (menuBarHasHelp(menu)) return menu;
  console.warn(
    "[ShowCueDesigner] Help absent after buildFromTemplate — appending labeled Help menu",
  );
  menu.append(
    new MenuItem({
      label: "Help",
      submenu: Menu.buildFromTemplate(buildHelpSubmenu()),
    }),
  );
  return menu;
}

/**
 * Standard macOS/Win menu — File owns New/Open/Save/Share/Export (HIG).
 * Copy stays ⌘/Ctrl+C (never bare C).
 * Returns the Menu so Windows windows can call `win.setMenu` (setApplicationMenu
 * alone is not always enough for a visible bar under Parallels / Win11).
 *
 * Help: Electron docs recommend role:"help" with a submenu on macOS. Packaged
 * Electron 34 builds previously omitted Help when role-only/spread was used, so
 * we set label+role, then append a plain Help item if getApplicationMenu() still
 * lacks it, and re-apply after the first window is ready-to-show.
 */
function installApplicationMenu(): Electron.Menu {
  const isMac = process.platform === "darwin";
  const helpSubmenu = buildHelpSubmenu();
  // `&` → Windows/Linux Alt mnemonic underline (not shown on macOS labels the same way).
  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" as const },
              { type: "separator" as const },
              { role: "services" as const },
              { type: "separator" as const },
              { role: "hide" as const },
              { role: "hideOthers" as const },
              { role: "unhide" as const },
              { type: "separator" as const },
              { role: "quit" as const },
            ],
          },
        ]
      : []),
    {
      label: isMac ? "File" : "&File",
      submenu: [
        {
          label: "New",
          accelerator: "CmdOrControl+N",
          click: (_item, browserWindow) =>
            sendFileAction("new", browserWindow),
        },
        {
          label: "Open…",
          accelerator: "CmdOrControl+O",
          click: (_item, browserWindow) => {
            void openWithNativeDialog("open", browserWindow);
          },
        },
        {
          label: "Open Shared…",
          accelerator: "CmdOrControl+Shift+O",
          click: (_item, browserWindow) => {
            void openWithNativeDialog("open-shared", browserWindow);
          },
        },
        {
          label: "Import Audio…",
          accelerator: "CmdOrControl+I",
          click: (_item, browserWindow) =>
            sendFileAction("import-audio", browserWindow),
        },
        {
          label: "Import Tempo MIDI…",
          click: (_item, browserWindow) => {
            void openWithNativeDialog("import-tempo-midi", browserWindow);
          },
        },
        { type: "separator" },
        {
          label: "Save",
          accelerator: "CmdOrControl+S",
          click: (_item, browserWindow) =>
            sendFileAction("save", browserWindow),
        },
        {
          label: "Share…",
          accelerator: "CmdOrControl+Shift+S",
          click: (_item, browserWindow) =>
            sendFileAction("share", browserWindow),
        },
        { type: "separator" },
        {
          label: "Export…",
          accelerator: "CmdOrControl+E",
          click: (_item, browserWindow) =>
            sendFileAction("export", browserWindow),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    {
      label: isMac ? "Edit" : "&Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" }, // CommandOrControl+C — not bare C
        { role: "paste" },
        ...(isMac
          ? [
              { role: "pasteAndMatchStyle" as const },
              { role: "delete" as const },
              { role: "selectAll" as const },
            ]
          : [
              { role: "delete" as const },
              { type: "separator" as const },
              { role: "selectAll" as const },
            ]),
      ],
    },
    {
      label: isMac ? "View" : "&View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: isMac ? "Window" : "&Window",
      submenu: [
        {
          label: "Timecode…",
          accelerator: "CmdOrControl+T",
          click: (_item, browserWindow) =>
            sendFileAction("timecode", browserWindow),
        },
        {
          label: "Tempo Track",
          click: (_item, browserWindow) =>
            sendFileAction("tempo-track", browserWindow),
        },
        {
          label: "Sections Track",
          click: (_item, browserWindow) =>
            sendFileAction("sections-track", browserWindow),
        },
        {
          label: "Cue Library…",
          click: (_item, browserWindow) =>
            sendFileAction("cue-library", browserWindow),
        },
        {
          label: "OSC Log…",
          click: (_item, browserWindow) =>
            sendFileAction("osc-log", browserWindow),
        },
        { type: "separator" },
        { role: "minimize" },
        { role: "zoom" },
        ...(isMac
          ? [
              { type: "separator" as const },
              { role: "front" as const },
            ]
          : [{ role: "close" as const }]),
      ],
    },
  ];

  // macOS: Electron tutorial uses role:"help" + submenu. Always also set label
  // so inspection / fail-safe append can see it. Never rely on role-only spread.
  template.push(
    isMac
      ? { role: "help", label: "Help", submenu: helpSubmenu }
      : { label: "&Help", submenu: helpSubmenu },
  );

  const menuLabelEntries = (want: string) => {
    const item = template.find(
      (entry) =>
        entry.label === want ||
        (want === "Help" && entry.role === "help"),
    );
    return Array.isArray(item?.submenu)
      ? item.submenu
          .filter((entry) => entry.type !== "separator")
          .map(
            (entry) =>
              entry.label ??
              (typeof entry.role === "string" ? entry.role : "(unnamed)"),
          )
      : [];
  };
  const fileMenuEntries = menuLabelEntries(isMac ? "File" : "&File");
  const helpMenuEntries = menuLabelEntries(isMac ? "Help" : "&Help");

  let menu = ensureHelpOnMenu(Menu.buildFromTemplate(template));
  Menu.setApplicationMenu(menu);
  applicationMenu = menu;

  // Second pass against the live application menu (packaged macOS can diverge
  // from the Menu instance we just built).
  if (!menuBarHasHelp(Menu.getApplicationMenu())) {
    console.warn(
      "[ShowCueDesigner] Help still missing from getApplicationMenu() — rebuilding with plain labeled Help",
    );
    const fallbackTemplate = template.slice(0, -1);
    fallbackTemplate.push({
      label: "Help",
      submenu: helpSubmenu,
    });
    menu = ensureHelpOnMenu(Menu.buildFromTemplate(fallbackTemplate));
    Menu.setApplicationMenu(menu);
    applicationMenu = menu;
  }

  const liveAfter = (Menu.getApplicationMenu()?.items ?? []).map(
    (item) => item.label,
  );
  console.log(
    `[ShowCueDesigner] application menu installed (platform=${process.platform}) v${appVersionLabel()}`,
  );
  console.log(
    `[ShowCueDesigner] menu bar: ${liveAfter.join(" · ") || "(none)"}`,
  );
  console.log(`[ShowCueDesigner] File menu items: ${fileMenuEntries.join(" | ")}`);
  console.log(`[ShowCueDesigner] Help menu items: ${helpMenuEntries.join(" | ")}`);
  if (!menuBarHasHelp(Menu.getApplicationMenu())) {
    console.error(
      "[ShowCueDesigner] FATAL menu check: Help still absent after fail-safes",
    );
  }
  return menu;
}

// ── Per-window menu attach (Windows/Linux) ───────────────────────────
/** Ensure this window shows the File/Edit/View bar (Windows/Linux). */
function attachWindowMenu(win: BrowserWindow): void {
  if (process.platform === "darwin") return;
  const menu = applicationMenu ?? installApplicationMenu();
  win.setAutoHideMenuBar(false);
  win.setMenu(menu);
  win.setMenuBarVisibility(true);
  console.log(
    `[ShowCueDesigner] window menu attached (visible=${win.isMenuBarVisible()}, autoHide=${win.isMenuBarAutoHide()})`,
  );
}

/**
 * Desktop shortcut nudge ids. Legacy toggle-click / place-cue* kept so a
 * stale renderer still understands C/N; modern renderer prefers action ids
 * (click, placeCue, placeCueFree, …) that track remapped bindings.
 */
type BridgedDesktopAction = string;

type BridgedBinding = {
  action: string;
  code: string;
  key: string;
};

/** Defaults match stock Click=C / cue=N until the renderer pushes prefs. */
const DEFAULT_BRIDGED_BINDINGS: BridgedBinding[] = [
  { action: "click", code: "KeyC", key: "c" },
  { action: "placeCue", code: "KeyN", key: "n" },
];

/** Per-window remapped letter keys claimed via before-input-event. */
const bridgedByWebContents = new WeakMap<
  Electron.WebContents,
  BridgedBinding[]
>();

// ── Shortcut bridge: bare letters + File accelerators → renderer ─────
function normalizeBridgeBindings(raw: unknown): BridgedBinding[] {
  if (!Array.isArray(raw)) return DEFAULT_BRIDGED_BINDINGS.slice();
  const out: BridgedBinding[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as { action?: unknown; code?: unknown; key?: unknown };
    if (
      typeof obj.action !== "string" ||
      typeof obj.code !== "string" ||
      typeof obj.key !== "string"
    ) {
      continue;
    }
    // Only bare letter keys need the macOS menu bridge.
    if (!obj.code.startsWith("Key") && !/^[a-z]$/i.test(obj.key)) continue;
    out.push({
      action: obj.action,
      code: obj.code,
      key: obj.key.toLowerCase(),
    });
  }
  return out.length > 0 ? out : DEFAULT_BRIDGED_BINDINGS.slice();
}

/**
 * Bare letter keys must reach the page (defaults: Click = C, cue = N; user
 * remaps sync from the renderer). While ⌘/Ctrl is held, keep menu accelerators
 * (Copy etc.). IPC-nudge claimed keys so macOS menu handling cannot silently
 * drop renderer keydown.
 */
function bridgedDesktopAction(
  input: {
    code: string;
    key: string;
    control: boolean;
    meta: boolean;
    alt: boolean;
  },
  bindings: BridgedBinding[],
): BridgedDesktopAction | null {
  if (input.control || input.meta) return null;
  const code = input.code || "";
  const key = (input.key || "").toLowerCase();
  for (const binding of bindings) {
    if (code !== binding.code && key !== binding.key) continue;
    if (binding.action === "placeCue") {
      return input.alt ? "placeCueFree" : "placeCue";
    }
    if (input.alt) return null;
    return binding.action;
  }
  return null;
}

/** Ctrl/Cmd File accelerators — used as a Windows before-input fallback. */
function fileActionFromAccelerator(input: {
  code: string;
  key: string;
  control: boolean;
  meta: boolean;
  shift: boolean;
  alt: boolean;
}): BridgedFileAction | null {
  if (!(input.control || input.meta) || input.alt) return null;
  const code = input.code || "";
  const key = (input.key || "").toLowerCase();
  const is = (wantCode: string, wantKey: string) =>
    code === wantCode || key === wantKey;
  if (is("KeyN", "n") && !input.shift) return "new";
  if (is("KeyO", "o") && input.shift) return "open-shared";
  if (is("KeyO", "o") && !input.shift) return "open";
  if (is("KeyS", "s") && input.shift) return "share";
  if (is("KeyS", "s") && !input.shift) return "save";
  if (is("KeyE", "e") && !input.shift) return "export";
  if (is("KeyI", "i") && !input.shift) return "import-audio";
  if (is("KeyT", "t") && !input.shift) return "timecode";
  if (
    (code === "Slash" || key === "/" || key === "?") &&
    !input.shift
  ) {
    return "shortcuts";
  }
  return null;
}

function wireShortcutBridge(win: BrowserWindow): void {
  bridgedByWebContents.set(win.webContents, DEFAULT_BRIDGED_BINDINGS.slice());
  const isMac = process.platform === "darwin";

  win.webContents.on("before-input-event", (event, input) => {
    const cmdCtrl = Boolean(input.control || input.meta);

    // macOS: ignore menu accelerators for bare keys so C/N reach the page.
    // Windows: never call setIgnoreMenuShortcuts — it blocks Ctrl+File items.
    if (isMac) {
      win.webContents.setIgnoreMenuShortcuts(!cmdCtrl);
    }

    if (input.type !== "keyDown" || input.isAutoRepeat) return;

    // Windows/Linux: dispatch File accelerators here so Ctrl+N/O/S work even
    // when the native menu bar path is flaky. preventDefault avoids double fire.
    if (!isMac && cmdCtrl) {
      const fileAction = fileActionFromAccelerator(input);
      if (fileAction) {
        event.preventDefault();
        if (fileAction === "open" || fileAction === "open-shared") {
          void openWithNativeDialog(fileAction, win);
        } else {
          sendFileAction(fileAction, win);
        }
      }
      return;
    }

    // Bare-letter bridge on all desktops (Follow/Snap/Click/…). IPC nudges the
    // renderer; do NOT preventDefault — that would eat characters while focus
    // is in a text field (section rename, cue label, etc.). The renderer skips
    // shortcut actions when activeElement is text entry, and ignores DOM letter
    // keys on desktop (letterOwnedByBridge) so IPC stays single-fire.
    const bindings =
      bridgedByWebContents.get(win.webContents) ?? DEFAULT_BRIDGED_BINDINGS;
    const action = bridgedDesktopAction(input, bindings);
    if (!action) return;

    win.webContents.send("cue:shortcut", action);
    // Fallback for stale preloads without onShortcut — modern renderer ignores
    // this when IPC is wired (listening to both caused Win double-toggles).
    void win.webContents
      .executeJavaScript(
        `window.dispatchEvent(new CustomEvent('cuedesigner-shortcut',{detail:{action:${JSON.stringify(action)}}}))`,
      )
      .catch(() => undefined);
  });
}

function wireShortcutBindingIpc(): void {
  ipcMain.on("cue:set-shortcut-bindings", (event, raw) => {
    const bindings = normalizeBridgeBindings(raw);
    bridgedByWebContents.set(event.sender, bindings);
    console.log(
      `[ShowCueDesigner] shortcut bridge updated (${bindings
        .map((b) => `${b.key}→${b.action}`)
        .join(", ")})`,
    );
  });
}

// ── Renderer path + media / MIDI permission policy ───────────────────
function webDistIndex(): string {
  // Unpackaged (`electron .` after npm run build): ALWAYS prefer the workspace
  // web dist. A leftover packages/electron/renderer/ from package:mac /
  // prepare:renderer used to win here and silently served a stale UI — Follow
  // + zoom-to-playhead fixes looked like no-ops after rebuilding web only.
  const workspaceWeb = path.join(
    __dirname,
    "..",
    "..",
    "web",
    "dist",
    "index.html",
  );
  const packagedRenderer = path.join(__dirname, "..", "renderer", "index.html");

  if (!app.isPackaged) {
    const unpackaged = [workspaceWeb, packagedRenderer];
    for (const c of unpackaged) {
      if (fs.existsSync(c)) return c;
    }
    return workspaceWeb;
  }

  // Packaged app: renderer is copied next to main by prepare-renderer.mjs
  if (fs.existsSync(packagedRenderer)) return packagedRenderer;
  if (fs.existsSync(workspaceWeb)) return workspaceWeb;
  return packagedRenderer;
}

function allowPermission(permission: string): boolean {
  // LTC chase: getUserMedia. LTC generate: Web Audio output (setSinkId).
  // MTC chase: Web MIDI (incl. sysex full-frame). MTC generate: Web MIDI out.
  switch (permission) {
    case "media":
    case "audioCapture":
    case "midi":
    case "midiSysex":
    case "clipboard-read":
    case "clipboard-sanitized-write":
      return true;
    default:
      return false;
  }
}

// ── BrowserWindow create / load ──────────────────────────────────────
function createWindow(): void {
  const preload = path.join(__dirname, "preload.js");
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: "ShowCueDesigner",
    backgroundColor: "#0e1218",
    show: false,
    // Windows/Linux: never auto-hide — Parallels users saw zero File menu.
    // macOS ignores this (system menu bar).
    autoHideMenuBar: false,
    webPreferences: {
      preload: fs.existsSync(preload) ? preload : undefined,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  // Attach File/Edit/View to THIS window (Win/Linux). setApplicationMenu alone
  // was insufficient in Parallels smoke tests — bar stayed missing.
  attachWindowMenu(win);

  win.once("ready-to-show", () => {
    attachWindowMenu(win);
    // Packaged macOS: re-assert the application menu after the first window
    // exists — Electron can leave a partial bar if Help was only set earlier.
    if (process.platform === "darwin") {
      installApplicationMenu();
    }
    win.setTitle(`ShowCueDesigner ${appVersionLabel()}`);
    win.show();
    if (process.platform !== "darwin") {
      console.log(
        `[ShowCueDesigner] ready-to-show menuBarVisible=${win.isMenuBarVisible()}`,
      );
    } else {
      const labels = (Menu.getApplicationMenu()?.items ?? []).map(
        (item) => item.label,
      );
      console.log(
        `[ShowCueDesigner] ready-to-show menu bar: ${labels.join(" · ") || "(none)"}`,
      );
    }
  });
  win.webContents.setBackgroundThrottling(false);
  wireShortcutBridge(win);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    } else {
      console.warn(`[ShowCueDesigner] blocked openExternal: ${url}`);
    }
    return { action: "deny" };
  });

  // Stay on the local UI — no surprise navigations on a show machine.
  win.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("devtools://")) return;
    if (DEV_URL && url.startsWith(DEV_URL)) return;
    // Packaged / unpackaged file:// — only the renderer tree, not arbitrary files.
    try {
      const index = webDistIndex();
      const rendererRoot = pathToFileURL(path.dirname(index)).href.replace(
        /\/$/,
        "",
      );
      const normalized = url.split("#")[0]!.split("?")[0]!;
      if (
        normalized === pathToFileURL(index).href ||
        normalized === rendererRoot ||
        normalized.startsWith(`${rendererRoot}/`)
      ) {
        return;
      }
    } catch {
      /* fall through to block */
    }
    console.warn(`[ShowCueDesigner] blocked navigation: ${url}`);
    event.preventDefault();
  });

  if (isDev && DEV_URL) {
    console.log(`[ShowCueDesigner] loading DEV_URL ${DEV_URL}`);
    void win.loadURL(DEV_URL);
  } else {
    const index = webDistIndex();
    if (!fs.existsSync(index)) {
      void win.loadURL(
        `data:text/html;charset=utf-8,${encodeURIComponent(
          `<h1>ShowCueDesigner</h1><p>Missing renderer at <code>${index}</code>. ` +
            `Build the web UI (<code>npm run build -w @cuedesigner/web</code>) ` +
            `or set <code>CUEDESIGNER_DEV_URL</code>.</p>`,
        )}`,
      );
      return;
    }
    console.log(
      `[ShowCueDesigner] loading ${app.isPackaged ? "packaged" : "unpackaged"} UI from ${index}`,
    );
    console.log(
      "[ShowCueDesigner] shortcut bridge: remappable bare letters (default C→click, N→placeCue; ⌘C stays Copy)",
    );
    console.log(
      "[ShowCueDesigner] File menu → cue:file IPC (+ cuedesigner-file for New/Save/Share/Export)",
    );
    void win.loadFile(index);
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  // ── App ready: CSP, menu, Local Network probe, first window ──────────
app.whenReady().then(() => {
    app.setName("ShowCueDesigner");
    wireFileIpc();
    wireOscIpc();
    wireShortcutBindingIpc();
    installApplicationMenu();

    // CSP header for every renderer response (file:// + http DEV_URL).
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      const headers = { ...(details.responseHeaders ?? {}) };
      headers["Content-Security-Policy"] = [RENDERER_CSP];
      callback({ responseHeaders: headers });
    });

    if (process.platform === "darwin") {
      // About must show ShowCueDesigner + full semver (e.g. 0.1.0-alpha.13).
      // Plain "0.1.0" or name "CueDesigner" means a stale Applications copy.
      const ver = appVersionLabel();
      app.setAboutPanelOptions({
        applicationName: "ShowCueDesigner",
        applicationVersion: ver,
        version: `ShowCueDesigner · macOS alpha · ${ver}`,
        copyright: "Copyright © gainmedialab",
        credits:
          `${ver} — macOS alpha, unsigned / not notarized. Project files: .socd (legacy .cueproj.json opens). Planning and export only. This software does not arm, enable, or fire pyrotechnic or SFX hardware. Help → ShowCueDesigner Help… (or topbar Help / ?).`,
      });
    }

    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
      callback(allowPermission(permission));
    });
    session.defaultSession.setPermissionCheckHandler((_wc, permission) =>
      allowPermission(permission),
    );

    console.log(
      `[ShowCueDesigner] ready v${app.getVersion()} platform=${process.platform} ` +
        `packaged=${app.isPackaged} (win menu+shortcut fix)`,
    );
    createWindow();

    // Sequoia+: stack UDP-connect / mDNS / Bonjour browse so Local Network
    // Allow appears for ShowCueDesigner before the first Wing OSC unicast
    // (which otherwise can fail as EHOSTUNREACH without listing the app).
    // No-op off macOS. Ad-hoc afterPack signing helps TCC bind the grant.
    probeLocalNetworkAccessOnce();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on("window-all-closed", () => {
  shutdownOscUdp();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  shutdownOscUdp();
});
