# @cuedesigner/electron

Electron shell for ShowCueDesigner (macOS + Windows). Loads the same offline web UI (`@cuedesigner/web`) for show-floor programming — no network required at runtime.

## Prerequisites

- Node.js 20+
- npm 10+
- **Packaged `.app` / DMG / zip:** a macOS machine (Apple Silicon or Intel). Linux CI can typecheck, build main-process JS, and smoke-pack with `npm run package:dir -w @cuedesigner/electron`, but DMG/zip need macOS (`npm run package:mac` refuses other platforms).
- **Packaged Windows:** prefer a Windows host for **NSIS + portable**. From macOS/Linux, `npm run package:win` cross-builds the **portable** `.exe` only (no Wine). Full `-setup.exe` needs Windows (e.g. Parallels). Layout smoke: `npm run package:win:dir`.

## Dev (Vite + Electron)

```bash
# from repo root
npm install

# terminal 1 — web UI
npm run dev:web

# terminal 2 — Electron against Vite
CUEDESIGNER_DEV_URL=http://localhost:5173 npm run dev:electron
```

## Run unpackaged (file:// offline UI)

```bash
# Preferred — rebuilds core + web dist, then Electron main, then launches
npm run start:electron
# or: npm run start -w @cuedesigner/electron

# Same rebuild-then-launch path (also used by npm run dev:electron)
npm run dev:electron
```

`dev` / `start` / `prepare:renderer` / root `dev:electron` all run `ensure-web-dist.mjs`, which builds **core then web** (never web alone). That refreshes `packages/web/dist` and avoids TS errors like missing `copyCuesBetweenSections` / `Project.sections` when core dist was stale. Web’s own `prebuild` also builds core if you run `npm run build -w @cuedesigner/web` by itself.

Full monorepo build still works:

```bash
npm run build
npm run start -w @cuedesigner/electron
```

`npm run build` refreshes `packages/web/dist` **and** copies it into `packages/electron/renderer/`.  
`npm run start` refreshes core→web again, re-copies the renderer, then launches Electron.

Unpackaged Electron prefers `packages/web/dist` over any leftover `renderer/` folder so a prior `package:mac` / `package:win` cannot serve a stale UI after you rebuild. Packaged apps still load `renderer/` from inside the app bundle.

**If the log says** `loading unpackaged UI from …/packages/web/dist/index.html` **but the UI looks old:** quit Electron, then from repo root:

```bash
npm run build:web
# same as: npm run build -w @cuedesigner/core && npm run build -w @cuedesigner/web
# confirm Sections is in the bundle:
#   rg -l "sections-track-toggle" packages/web/dist/assets/*.js
npm run start:electron
```

Hard-refresh will not help — Electron is serving `file://` dist, not Vite. Do not use the packaged alpha DMG for PR branch smoke.

## Package a macOS app (alpha)

Produces a runnable `.app` plus **DMG** and **zip** under `packages/electron/release/`. `package:mac` runs `ensure-alpha-version.mjs` (refuses plain `0.1.0`) and `package-mac.mjs` (passes `-c.extraMetadata.version` so the DMG is e.g. `ShowCueDesigner-0.1.0-alpha.15-mac-arm64.dmg`). About / window title must match — plain `0.1.0` means a stale pre–PR #33 app. If `hdiutil detach` exits 16: `hdiutil detach /dev/diskN -force`, then `rm -rf release` and re-run.

```bash
# from repo root (builds core → web → electron, copies renderer, runs electron-builder)
npm run package:mac
```

Or from this package after a full `npm run build` at the root:

```bash
npm run package:mac -w @cuedesigner/electron
```

**Must run on macOS.** Linux CI can smoke-pack with `package:dir` but cannot emit a real DMG/zip (`ensure-macos.mjs` refuses). Colleague alpha: Aleš (or any Mac) runs `npm run package:mac` and shares the DMG/zip — see repo [`ALPHA.md`](../../ALPHA.md).

### Host architecture

Default targets match the Mac you build on (`arm64` or `x64`). For a universal binary on a Mac with both Electron arch downloads available:

```bash
npm run package:mac -- --universal
```

(`package:mac` already forwards electron-builder flags after `--`.)

### Unsigned vs signed / notarized (alpha honesty)

**Alpha status:** `mac.identity: null` (no Developer ID) then **`afterPack` ad-hoc codesign** so Sequoia Local Network TCC attributes the app as `com.gainmedialab.showcuedesigner` instead of Identifier=`Electron`. Still **not notarized** — Gatekeeper blocks a normal double-click.

**Tester install:**

1. Open the DMG → drag ShowCueDesigner to Applications (or run from the image).
2. **Right-click** → **Open** → confirm Open.
3. If still blocked: `xattr -cr /Applications/ShowCueDesigner.app`, then right-click → Open again.
4. Grant Mic / MIDI when chasing or generating TC.
5. On Sequoia, expect a **Local Network → Allow** dialog (or use Help → Request Local Network Access…). Confirm `codesign -dvv /Applications/ShowCueDesigner.app` shows the ShowCueDesigner identifier (adhoc), and Info.plist includes `NSLocalNetworkUsageDescription` + `NSBonjourServices`.

When you have an Apple Developer account, set on the packaging Mac:

| Variable | Purpose |
|----------|---------|
| `CSC_LINK` / `CSC_KEY_PASSWORD` | Developer ID Application certificate (`.p12`) |
| `APPLE_ID` | Apple ID for notarization |
| `APPLE_APP_SPECIFIC_PASSWORD` | App-specific password |
| `APPLE_TEAM_ID` | Team ID |

Then remove or override `mac.identity: null` and re-run `npm run package:mac`. electron-builder will sign with hardened runtime + the entitlements in `build/entitlements.mac.plist` (mic for LTC, USB MIDI, etc.); the ad-hoc afterPack hook no-ops when CSC_* is set.

## Package Windows (NSIS + portable)

```bash
# from repo root — builds core → web → electron, then electron-builder --win
npm run package:win
```

Or after a full root `npm run build`:

```bash
npm run package:win -w @cuedesigner/electron
```

Artifacts land in `packages/electron/release/` (unsigned by default). **What you get depends on the host OS:**

| Host | Artifacts |
|------|-----------|
| **Windows** (native / Parallels) | `ShowCueDesigner-<ver>-win-x64-setup.exe` (NSIS) **and** `ShowCueDesigner-<ver>-win-x64-portable.exe` |
| **macOS / Linux** | `ShowCueDesigner-<ver>-win-x64-portable.exe` only — **no Wine, no `-setup.exe`** |

`package:mac` only produces DMG/zip. If `release/` only shows `ShowCueDesigner-*-mac-*`, run `package:win` (Mac DMGs are unrelated leftovers).

### Cross-compile from macOS (→ Parallels)

No Wine required. From the Mac checkout:

```bash
git fetch origin && git checkout cursor/windows-electron-packaging-467a && git pull
npm install
rm -rf packages/electron/renderer
npm run package:win
ls packages/electron/release/ShowCueDesigner-*-win-*-portable.exe
```

Copy that portable `.exe` into the Parallels VM and double-click. For the NSIS installer as well, run the same `npm run package:win` **inside Windows** (shared folder or clone).

CI / layout smoke without an installer:

```bash
npm run package:win:dir   # → release/win-unpacked/
```

Set `CUEDESIGNER_REQUIRE_WIN_HOST=1` to refuse packaging off Windows (release checklist when you need `-setup.exe`).

### Code signing (Authenticode)

Local/show-test builds are unsigned. Windows SmartScreen may warn until signed. When you have a cert:

| Variable | Purpose |
|----------|---------|
| `CSC_LINK` | Path or URL to `.pfx` / `.p12` |
| `CSC_KEY_PASSWORD` | Certificate password |

Then re-run `npm run package:win` on a **Windows** host.

## Desktop ↔ web

Same web UI. Electron-only: UDP OSC (`dgram`), native File Open/Save + sibling media, bare-key shortcut bridge, mic/MIDI auto-grant, `backgroundThrottling: false`. Full matrix: root [`README.md`](../../README.md) § Desktop ↔ web parity.

## Application menu

The native **File** menu owns New / Open… / Open Shared… / Import Tempo MIDI… / Save / Share… / Export… (⌘ on macOS, Ctrl on Windows). **Window → Timecode…** opens Sync/Gen; **Window → Tempo Track** shows/hides the tempo lane. **Help** owns ShowCueDesigner Help… / Keyboard Shortcuts… (⌘/Ctrl+/) / Alpha Testing… (About stays under the app menu on macOS). On **Windows/Linux** the shell calls both `Menu.setApplicationMenu` and `win.setMenu(menu)` with `autoHideMenuBar: false` (Parallels smoke showed `setApplicationMenu` alone left no bar). On **macOS** the menu lives in the system menu bar.

Delivery is `cue:file` IPC (preload `onFileAction`) plus a `cuedesigner-file` CustomEvent fallback for string actions. Preload `FILE_ACTIONS` must include every string action (including **Window → Timecode…** / `"timecode"`, **Window → Tempo Track** / `"tempo-track"`, and Help `"help"` / `"shortcuts"` / `"help-alpha"`) or the bridge drops it. **Open** / **Open Shared** use `dialog.showOpenDialog` and send file bytes; **Save** / **Share** use `dialog.showSaveDialog` via `cue:save-file`.

On Windows/Linux, Ctrl+N/O/S/E are also handled in `before-input-event`. Bare-letter transport keys (F/S/C/N/…) use the IPC bridge on **all** desktops; the renderer **does not** also run those letters from DOM keydown (that double-toggled Follow/Snap/Loop on Windows). CustomEvent shortcut fallback is only used when preload `onShortcut` is missing.

**Open + media:** embedded `mediaDataUrl` is decoded without `fetch` (reliable under `file://`). If the project only stores `media.name`, desktop **Open** also loads a same-folder sibling file when present.

On **Windows/Linux** the topbar still shows an in-app **File** dropdown as a backup (`cueDesktop.platform !== "darwin"`). macOS hides that dropdown and uses the system menu only.

After pulling File-menu or packaging fixes, wipe a stale copied renderer before rebuild:

```bash
rm -rf packages/electron/renderer
npm run build
npm run start -w @cuedesigner/electron
```

## Offline show defaults

- Bundled fonts (no Google Fonts CDN at runtime)
- Single-instance lock (second launch focuses the open window)
- Background throttling disabled so LTC/MTC chase keeps ticking when unfocused
- Mic / MIDI permission prompts allowed; external navigations blocked
- Renderer ships inside the app via `scripts/prepare-renderer.mjs` → `renderer/`

## Platform gaps (Windows vs macOS)

Same Chromium Web Audio + Web MIDI stack on both desktops. Documented differences:

| Area | macOS | Windows |
|------|-------|---------|
| Packaging | DMG + zip (Darwin host) | Portable `.exe` via Mac/Linux cross-compile; NSIS `-setup.exe` on Windows only |
| Mic / MIDI OS prompts | Entitlements + TCC | Chromium permission prompts (no separate plist) |
| About panel | Native About (includes pyro/SFX planning-only credits) | Use File → Quit / app version in title; no `setAboutPanelOptions` |
| Free-place modifier | **Option** (Alt) | **Alt** |
| LTC `setSinkId` / device enum | Works with aggregate / BlackHole / Dante. Sync-critical shows: prefer one interface or a macOS Aggregate Device | Works with WASAPI devices; prefer a dedicated TC interface, never FOH. Not sample-accurate multi-device sync |
| MTC Web MIDI | IAC / USB | USB MIDI / loopMIDI / similar virtual ports |
| Code signing | Developer ID + notarize | Authenticode (`CSC_LINK`) |
| Menu bar | System menu bar | In-window menu bar always visible (File/Edit/View) |

No Mac-only TC/MIDI APIs in the current shell — if a Windows venue cannot see a device, check OS privacy / driver / exclusive-mode audio before assuming an app gap.

## Layout

| Path | Role |
|------|------|
| `src/main.ts` | BrowserWindow + application menu + shortcut/file IPC |
| `src/preload.ts` | `cueDesktop` bridge (shortcuts + File menu actions) |
| `renderer/` | Copied web `dist` (gitignored; created before package) |
| `build/icon.png` | App icon source for electron-builder |
| `build/entitlements.mac.plist` | Hardened Runtime entitlements (macOS) |
| `electron-builder.yml` | macOS DMG/zip + Windows NSIS/portable |
| `scripts/package-win.mjs` | Windows package entry (portable cross-compile; full NSIS on win32) |
| `scripts/ensure-windows.mjs` | Optional `CUEDESIGNER_REQUIRE_WIN_HOST=1` gate |
| `release/` | Build output (gitignored) |

## CI smoke

```bash
npm run build
# Host-platform unpacked tree (linux-unpacked on Linux agents)
npm run package:dir -w @cuedesigner/electron
# Windows unpacked tree cross-compiled on any host
npm run package:win:dir -w @cuedesigner/electron
```

Produces `packages/electron/release/<platform>-unpacked/` with `renderer/` + `dist/main.js` inside `app.asar`. Host-dir smoke is a pack-layout check; `package:win:dir` verifies the Windows binary layout without building NSIS.

## Icons

Master PNG: [`build/icon.png`](build/icon.png). See [`build/ICONS.md`](build/ICONS.md).
