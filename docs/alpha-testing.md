# CueDesigner — macOS alpha testing

Colleague alpha for the desktop show programmer. Build **`0.1.0-alpha.5`** from branch **`cursor/mac-alpha-installer-377e`** (PR #33) on a Mac.

## Wrong build check (read this first)

| Signal | Meaning |
|--------|---------|
| About / title **`0.1.0`** | Stale pre–PR #33 app — **no Help** |
| DMG named `CueDesigner-0.1.0-mac-*.dmg` | Built from non-alpha `package.json` — **discard** |
| About / title / DMG **`0.1.0-alpha.5`** | Correct PR #33 package |

`npm run package:mac` now **refuses** to run unless `packages/electron/package.json` is `0.1.0-alpha.N`.

## Build the Mac package (on a Mac)

```bash
git fetch origin
git checkout cursor/mac-alpha-installer-377e
git pull origin cursor/mac-alpha-installer-377e

node -p "require('./packages/electron/package.json').version"
# → must print: 0.1.0-alpha.5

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
| Apple Silicon | `packages/electron/release/CueDesigner-0.1.0-alpha.5-mac-arm64.dmg` |
| Intel | `packages/electron/release/CueDesigner-0.1.0-alpha.5-mac-x64.dmg` |

**Do not install** any `CueDesigner-0.1.0-mac-*.dmg` (missing `-alpha.N`).

### Install / replace

```bash
# Quit CueDesigner completely (Cmd+Q)
rm -rf /Applications/CueDesigner.app
# Open CueDesigner-0.1.0-alpha.5-mac-*.dmg → drag to Applications
# First launch: right-click → Open  (or: xattr -cr /Applications/CueDesigner.app)
```

Confirm **About** and window title = **`0.1.0-alpha.5`**. Menu bar should end **… Window · Help**.

## Gatekeeper

Alpha builds are **unsigned** and **not notarized**. Right-click → Open, or `xattr -cr` once.

## Where Help lives (0.1.0-alpha.5+)

| Path | What |
|------|------|
| Menu bar **Help → CueDesigner Help…** | Full Help panel |
| Menu bar **Help → Keyboard Shortcuts…** | Shortcuts |
| Menu bar **Help → Alpha Testing…** | Alpha section |
| Topbar **Help ▾** / **?** | Same docs panel |

## Smoke

1. About + title = **0.1.0-alpha.5**
2. Menu bar **… Window · Help**
3. Help / File / Window → Timecode… / Grid / Show Mode as needed

## Bug reports

Include exact About version, macOS + chip, repro, Sync/Show Mode, menu-bar screenshot.


> Canonical copy also lives at [`../ALPHA.md`](../ALPHA.md) in the repo root for easy discovery.
