# ShowCueDesigner — macOS alpha testing

Colleague alpha for the desktop show programmer. Build **`0.1.0-alpha.15`** from **`main`** on a Mac.

Product name is **ShowCueDesigner** (GitHub repo remains `gainmedialab/CueDesigner`). Project files use **`.socd`** (legacy `.cueproj.json` still opens).

## Wrong build check (read this first)

| Signal | Meaning |
|--------|---------|
| About / title **`0.1.0`** or older than **`0.1.0-alpha.15`** | Stale app — rebuild from `main` |
| DMG named `CueDesigner-*-mac-*.dmg` | Pre-rename package — **discard** |
| About name **CueDesigner** (not ShowCueDesigner) | Stale package — **discard** |
| About / title / DMG **`0.1.0-alpha.15`** + **ShowCueDesigner** | Correct package |

`npm run package:mac` **refuses** to run unless `packages/electron/package.json` is `0.1.0-alpha.N`.

### appId migration

`appId` is now `com.gainmedialab.showcuedesigner` (was `com.gainmedialab.cuedesigner`). macOS treats this as a **different app** — separate preferences, a fresh Gatekeeper prompt, and no auto-replace of the old `.app`. Quit and remove `/Applications/CueDesigner.app` before installing **ShowCueDesigner.app**.

## Build the Mac package (on a Mac)

```bash
git fetch origin
git checkout main
git pull origin main

node -p "require('./packages/electron/package.json').version"
# → must print: 0.1.0-alpha.15

npm install

# Clean previous mounts / artifacts (hdiutil exit 16 = volume busy)
hdiutil detach /dev/disk6 -force 2>/dev/null || true
# use the diskN from your log if not disk6
rm -rf packages/electron/renderer packages/electron/release

npm run package:mac
```

If packaging prints `Refusing to package version "0.1.0"`, you are not on `main` (or package.json is wrong) — fix the checkout before continuing.

### Artifact filename (exact)

| Arch | DMG |
|------|-----|
| Apple Silicon | `packages/electron/release/ShowCueDesigner-0.1.0-alpha.15-mac-arm64.dmg` |
| Intel | `packages/electron/release/ShowCueDesigner-0.1.0-alpha.15-mac-x64.dmg` |

**Do not install** any `CueDesigner-*-mac-*.dmg` or plain `*-0.1.0-mac-*.dmg` (missing `-alpha.N` / old product name).

### Install / replace

```bash
# Quit CueDesigner / ShowCueDesigner completely (Cmd+Q)
rm -rf /Applications/CueDesigner.app /Applications/ShowCueDesigner.app
# Open ShowCueDesigner-0.1.0-alpha.15-mac-*.dmg → drag to Applications
# First launch: right-click → Open  (or: xattr -cr /Applications/ShowCueDesigner.app)
```

Confirm **About** application name = **ShowCueDesigner** and version / window title = **`0.1.0-alpha.15`**. Menu bar should end **… Window · Help**. Dock icon should show the **SC** + timeline mark (not a lone blue “C”).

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

1. About name **ShowCueDesigner** + title = **0.1.0-alpha.15**
2. Top-left brand **ShowCueDesigner** (not CueDesigner)
3. Menu bar **… Window · Help**
4. **File → Save** writes `*.socd`; **Open** still accepts legacy `*.cueproj.json`
5. **File → Share** writes `*.socd.zip`; **Open Shared** still accepts `*.cueproj.zip`
6. Dock / About icon = SC + timeline (see `packages/electron/build/ICONS.md`)
7. Help / File / Window → Timecode… / Grid / Show Mode as needed
8. Window → Audio I/O… — desktop slots only. Prefer one interface or a macOS Aggregate Device for sync-critical shows. Sample-rate mismatch warns; Show Mode / armed show refuse device switches. Web `setSinkId` is not desktop parity.

## Behringer Wing OSC (console cues)

Timeline cues can fire a broad Wing OSC pack (channels / DCA / buses / mains / matrices / aux / mute groups / sends / EQ / FX / USB / show) — complementary to Companion, not a full remote mixer. Prefer completeness for layout; soak critical paths on hardware.

1. Open the **OSC** drawer → **Desk = Behringer Wing**
2. Set **Wing IP** + **Wing port** (UDP **2223** is the documented OSC port)
3. Leave **Dry-run** on until you verify messages in the OSC log (or an OSC sniffer such as Protokol / `oscdump`)
4. Select a cue → Inspector **Console** → **+ Add action** (search “snap…” / “mute…”); order matters; **Advanced OSC** shows encoded paths
5. **Save to library…** stores the cue’s console actions (+ label/note/fields) in a personal device library (Window → **Cue Library…**); **Insert at playhead** / **Apply actions** recalls without rebuilding OSC
6. Play through the cue — dry-run logs each message; turn Dry-run off to send to the Wing
7. macOS **Firewall**: allow ShowCueDesigner outbound UDP when sending to a real console
8. macOS **Sequoia Local Network**: first launch / OSC drawer open should show an **Allow** prompt (UDP connect + mDNS + Bonjour `_osc._udp` browse; alpha packages are ad-hoc signed for TCC). If missing, use Help → **Request Local Network Access…** or the OSC drawer **Request Local Network** / **Open Local Network Settings** buttons. If the OSC log shows **`EHOSTUNREACH`** while Terminal `ping` works, enable **ShowCueDesigner** (ignore old **CueDesigner**) under **System Settings → Privacy & Security → Local Network**, quit/relaunch. Confirm Info.plist has `NSLocalNetworkUsageDescription` + `NSBonjourServices` (`_osc._udp`, `_showcuedesigner._udp`) and `codesign -dvv` shows the ShowCueDesigner bundle id (not Identifier=`Electron`).
9. Show-item recall (`/$ctl/lib/$actionidx` + `GO`) needs an **open Show** on the Wing — Wing Edit alone is not a guaranteed OSC target

Planning/export pyro safety copy is unchanged. No pyro arm/fire OSC paths. Wing pack catalog is unchanged by the cue library.

## Icons

Master PNG: `packages/electron/build/icon.png` (electron-builder generates `.icns` / `.ico` at package time). Notes: `packages/electron/build/ICONS.md`.

## Bug reports

Include exact About name + version, macOS + chip, repro, Sync/Show Mode, menu-bar screenshot.


> Canonical copy also lives at [`../ALPHA.md`](../ALPHA.md) in the repo root for easy discovery.
