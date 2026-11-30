# ShowCueDesigner — macOS alpha testing

Colleague alpha for the desktop show programmer. Build **`0.1.0-alpha.6`** from branch **`cursor/showcuedesigner-rename-e54e`** on a Mac.

Product name is **ShowCueDesigner** (GitHub repo remains `gainmedialab/CueDesigner`). Project files use **`.socd`** (legacy `.cueproj.json` still opens).

## Wrong build check (read this first)

| Signal | Meaning |
|--------|---------|
| About / title **`0.1.0`** or **`0.1.0-alpha.5`** | Stale app — rebuild from this branch |
| DMG named `CueDesigner-*-mac-*.dmg` | Pre-rename package — **discard** |
| About name **CueDesigner** (not ShowCueDesigner) | Stale package — **discard** |
| About / title / DMG **`0.1.0-alpha.6`** + **ShowCueDesigner** | Correct package |

`npm run package:mac` **refuses** to run unless `packages/electron/package.json` is `0.1.0-alpha.N`.

### appId migration

`appId` is now `com.gainmedialab.showcuedesigner` (was `com.gainmedialab.cuedesigner`). macOS treats this as a **different app** — separate preferences, a fresh Gatekeeper prompt, and no auto-replace of the old `.app`. Quit and remove `/Applications/CueDesigner.app` before installing **ShowCueDesigner.app**.

## Build the Mac package (on a Mac)

```bash
git fetch origin
git checkout cursor/showcuedesigner-rename-e54e
git pull origin cursor/showcuedesigner-rename-e54e

node -p "require('./packages/electron/package.json').version"
# → must print: 0.1.0-alpha.6

npm install

# Clean previous mounts / artifacts (hdiutil exit 16 = volume busy)
hdiutil detach /dev/disk6 -force 2>/dev/null || true
# use the diskN from your log if not disk6
rm -rf packages/electron/renderer packages/electron/release

npm run package:mac
```

If packaging prints `Refusing to package version "0.1.0"`, you are not on the PR branch (or package.json is wrong) — fix the checkout before continuing.

### Artifact filename (exact)

| Arch | DMG |
|------|-----|
| Apple Silicon | `packages/electron/release/ShowCueDesigner-0.1.0-alpha.6-mac-arm64.dmg` |
| Intel | `packages/electron/release/ShowCueDesigner-0.1.0-alpha.6-mac-x64.dmg` |

**Do not install** any `CueDesigner-*-mac-*.dmg` or plain `*-0.1.0-mac-*.dmg` (missing `-alpha.N` / old product name).

### Install / replace

```bash
# Quit CueDesigner / ShowCueDesigner completely (Cmd+Q)
rm -rf /Applications/CueDesigner.app /Applications/ShowCueDesigner.app
# Open ShowCueDesigner-0.1.0-alpha.6-mac-*.dmg → drag to Applications
# First launch: right-click → Open  (or: xattr -cr /Applications/ShowCueDesigner.app)
```

Confirm **About** application name = **ShowCueDesigner** and version / window title = **`0.1.0-alpha.6`**. Menu bar should end **… Window · Help**. Dock icon should show the **SC** + timeline mark (not a lone blue “C”).

## Gatekeeper

Alpha builds are **unsigned** and **not notarized**. Right-click → Open, or `xattr -cr` once.

## Where Help lives (0.1.0-alpha.6+)

| Path | What |
|------|------|
| Menu bar **Help → ShowCueDesigner Help…** | Full Help panel |
| Menu bar **Help → Keyboard Shortcuts…** | Shortcuts |
| Menu bar **Help → Alpha Testing…** | Alpha section |
| Topbar **Help ▾** / **?** | Same docs panel |

## Smoke

1. About name **ShowCueDesigner** + title = **0.1.0-alpha.6**
2. Top-left brand **ShowCueDesigner** (not CueDesigner)
3. Menu bar **… Window · Help**
4. **File → Save** writes `*.socd`; **Open** still accepts legacy `*.cueproj.json`
5. **File → Share** writes `*.socd.zip`; **Open Shared** still accepts `*.cueproj.zip`
6. Dock / About icon = SC + timeline (see `packages/electron/build/ICONS.md`)
7. Help / File / Window → Timecode… / Grid / Show Mode as needed

## Icons

Master PNG: `packages/electron/build/icon.png` (electron-builder generates `.icns` / `.ico` at package time). Notes: `packages/electron/build/ICONS.md`.

## Bug reports

Include exact About name + version, macOS + chip, repro, Sync/Show Mode, menu-bar screenshot.


> Canonical copy also lives at [`../ALPHA.md`](../ALPHA.md) in the repo root for easy discovery.
