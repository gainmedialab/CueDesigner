# @cuedesigner/electron

Electron shell for CueDesigner (macOS + Windows). Loads the same offline web UI (`@cuedesigner/web`) for show-floor programming — no network required at runtime.

## Prerequisites

- Node.js 20+
- npm 10+
- **Packaged `.app` / DMG / zip:** a macOS machine (Apple Silicon or Intel). Linux CI can typecheck, build main-process JS, and smoke-pack with `npm run package:dir -w @cuedesigner/electron`, but DMG/zip need macOS (`npm run package:mac` refuses other platforms).
- **Packaged Windows NSIS / portable:** a Windows machine preferred. Linux/macOS can cross-compile (`npm run package:win`); NSIS needs Wine on non-Windows hosts. Layout smoke without an installer: `npm run package:win:dir`.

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
npm run build
npm run start -w @cuedesigner/electron
```

`npm run build` refreshes `packages/web/dist` **and** copies it into `packages/electron/renderer/`.  
`npm run start` re-copies the renderer again, then launches Electron.

Unpackaged Electron prefers `packages/web/dist` over any leftover `renderer/` folder so a prior `package:mac` / `package:win` cannot serve a stale UI after you rebuild. Packaged apps still load `renderer/` from inside the app bundle.

## Package a macOS app

Produces a runnable `.app` plus **DMG** and **zip** under `packages/electron/release/`:

```bash
# from repo root (builds core → web → electron, copies renderer, runs electron-builder)
npm run package:mac
```

Or from this package after a full `npm run build` at the root:

```bash
npm run package:mac -w @cuedesigner/electron
```

### Host architecture

Default targets match the Mac you build on (`arm64` or `x64`). For a universal binary on a Mac with both Electron arch downloads available:

```bash
npm run package:mac -- --universal
```

(`package:mac` already forwards electron-builder flags after `--`.)

### Unsigned vs signed / notarized

Local/show-test builds are **unsigned** (`identity: null` in `electron-builder.yml`) so operators can open the DMG after right-click → Open (or `xattr -cr` once).

When you have an Apple Developer account, set on the packaging Mac:

| Variable | Purpose |
|----------|---------|
| `CSC_LINK` / `CSC_KEY_PASSWORD` | Developer ID Application certificate (`.p12`) |
| `APPLE_ID` | Apple ID for notarization |
| `APPLE_APP_SPECIFIC_PASSWORD` | App-specific password |
| `APPLE_TEAM_ID` | Team ID |

Then remove or override `mac.identity: null` and re-run `npm run package:mac`. electron-builder will sign with hardened runtime + the entitlements in `build/entitlements.mac.plist` (mic for LTC, USB MIDI, etc.).

## Package Windows (NSIS + portable)

Produces an **NSIS setup** installer and a **portable** `.exe` under `packages/electron/release/` (x64):

```bash
# from repo root
npm run package:win
```

Or after a full root `npm run build`:

```bash
npm run package:win -w @cuedesigner/electron
```

Artifacts (unsigned by default):

| File | Use |
|------|-----|
| `CueDesigner-<ver>-win-x64-setup.exe` | NSIS installer (choose install dir, Start Menu + desktop shortcuts) |
| `CueDesigner-<ver>-win-x64-portable.exe` | Portable single-file launch (no install) |

### Cross-compile from Linux / macOS

`package:win` is allowed off Windows. On non-Windows hosts the script builds the **portable** `.exe` only (NSIS finalization needs a real Windows host / reliable Wine32). For CI layout smoke without an installer:

```bash
# Unpackaged Windows tree (release/win-unpacked) — good CI smoke
npm run package:win:dir
```

Set `CUEDESIGNER_REQUIRE_WIN_HOST=1` to force a native Windows packaging host (release checklist — required for the NSIS `-setup.exe`).

### Code signing (Authenticode)

Local/show-test builds are unsigned. Windows SmartScreen may warn until signed. When you have a cert:

| Variable | Purpose |
|----------|---------|
| `CSC_LINK` | Path or URL to `.pfx` / `.p12` |
| `CSC_KEY_PASSWORD` | Certificate password |

Then re-run `npm run package:win` on a Windows (or Wine-capable) host.

## Application menu

The native **File** menu owns New / Open… / Open Shared… / Save / Share… / Export… (⌘ on macOS, Ctrl on Windows). Delivery is `cue:file` IPC (preload `onFileAction`) plus a `cuedesigner-file` CustomEvent fallback for string actions — same dual-path idea as the bare-key shortcut bridge. **Open** / **Open Shared** use `dialog.showOpenDialog` and send file bytes; **Save** / **Share** use `dialog.showSaveDialog` via `cue:save-file` so Chromium cannot block a gesture-less `<a download>`.

The web UI hides its in-app File dropdown when `cueDesktop` is present and keeps **Edit Mode / Show Mode** + **Import audio** in the window chrome. Bare letter shortcuts (defaults **C** / **N**, remappable) still bridge to Click / cue-at-playhead so the Edit menu’s ⌘/Ctrl+C Copy is never stolen.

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
| Packaging | DMG + zip (Darwin host) | NSIS setup + portable `.exe` (Win host or cross-compile) |
| Mic / MIDI OS prompts | Entitlements + TCC | Chromium permission prompts (no separate plist) |
| About panel | Native About | Use File → Quit / app version in title; no `setAboutPanelOptions` |
| Free-place modifier | **Option** (Alt) | **Alt** |
| LTC `setSinkId` / device enum | Works with aggregate / BlackHole / Dante | Works with WASAPI devices; prefer a dedicated TC interface, never FOH |
| MTC Web MIDI | IAC / USB | USB MIDI / loopMIDI / similar virtual ports |
| Code signing | Developer ID + notarize | Authenticode (`CSC_LINK`) |
| Menu bar | Always-on application menu | Auto-hidden menu bar (Alt to show); File accelerators still work |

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
