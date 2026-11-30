# CueDesigner — macOS alpha testing

Colleague alpha for the desktop show programmer. Build **`0.1.0-alpha.4`** from branch **`cursor/mac-alpha-installer-377e`** (PR #33) on a Mac.

## Wrong build check (read this first)

If **CueDesigner → About CueDesigner** shows **`Version 0.1.0 (0.1.0)`**, you are **not** running the PR #33 package (that build has no Help menu). Quit the old app and replace it with a fresh `#33` DMG (steps below). About must show **`0.1.0-alpha.4`**. The window title bar should also read `CueDesigner 0.1.0-alpha.4`.

## Build the Mac package (on a Mac)

```bash
# 1) Use the PR branch (not main)
git fetch origin
git checkout cursor/mac-alpha-installer-377e
git pull origin cursor/mac-alpha-installer-377e

# 2) Confirm version before packaging
node -p "require('./packages/electron/package.json').version"
# → must print: 0.1.0-alpha.4

# 3) Clean + package
npm install
rm -rf packages/electron/renderer packages/electron/release
npm run package:mac
```

### Artifact filename (exact)

| Arch | DMG |
|------|-----|
| Apple Silicon | `packages/electron/release/CueDesigner-0.1.0-alpha.4-mac-arm64.dmg` |
| Intel | `packages/electron/release/CueDesigner-0.1.0-alpha.4-mac-x64.dmg` |

Also produced: matching `.zip`, and `mac*/CueDesigner.app`.

### Install / replace the running app

```bash
# Quit CueDesigner completely (Cmd+Q), then:
rm -rf /Applications/CueDesigner.app
# Open the NEW dmg (filename must contain 0.1.0-alpha.4), drag CueDesigner → Applications
# First launch: right-click → Open  (or: xattr -cr /Applications/CueDesigner.app)
```

Confirm **About = 0.1.0-alpha.4** (and title bar). If About is still `0.1.0`, Spotlight/Dock opened a leftover copy — search for other `CueDesigner.app` and remove them.

Linux/CI **cannot** produce a real DMG — `package:mac` refuses non-Darwin hosts.

## Gatekeeper / signing

Alpha builds are **unsigned** (`identity: null`) and **not notarized**. Right-click → Open, or `xattr -cr` once. Signing env vars: [`packages/electron/README.md`](packages/electron/README.md).

## Where Help lives (only on 0.1.0-alpha.4+)

| Path | What |
|------|------|
| Menu bar **Help → CueDesigner Help…** | Full Help panel (must appear after Window) |
| Menu bar **Help → Keyboard Shortcuts…** | Shortcut list |
| Menu bar **Help → Alpha Testing…** | Alpha section |
| Topbar **Help ▾** | Same three items (always shown) |
| In-window **?** | Opens full Help panel |
| `ALPHA.md` / `docs/alpha-testing.md` | Repo tester notes |

## Smoke (PR #33)

1. About + title bar = **0.1.0-alpha.4**
2. Menu bar ends with **… Window · Help**
3. Help → CueDesigner Help… / topbar Help / ?
4. File New/Open/Save/Share/Export
5. Window → Timecode…
6. Grid / Tempo track / Loop / OSC / Show Mode as needed

## Known alpha limits

- Unsigned / not notarized
- No auto-update — replace `.app` manually
- Web has no UDP OSC; TC needs real/virtual devices
- Licensing not in this alpha

## How to report bugs

Include macOS version + chip, **exact About version string**, repro steps, Sync mode, Show Mode on/off, screenshot of menu bar.


> Canonical copy also lives at [`../ALPHA.md`](../ALPHA.md) in the repo root for easy discovery.
