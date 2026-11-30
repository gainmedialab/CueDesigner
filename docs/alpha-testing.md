# CueDesigner — macOS alpha testing

Colleague alpha for the desktop show programmer. Build **0.1.0-alpha.3** (or newer `0.1.0-alpha.*`) from branch `cursor/mac-alpha-installer-377e` (PR #33) on a Mac, share the DMG/zip, and open **Help**.

**Where Help lives (Mac Electron) — verify About = 0.1.0-alpha.3:**

| Path | What opens |
|------|------------|
| Menu bar **Help → CueDesigner Help…** | Full in-app Help panel (operator guide) — must appear after Window |
| Menu bar **Help → Keyboard Shortcuts…** (⌘/) | Shortcut list + Customize… |
| Menu bar **Help → Alpha Testing…** | Help panel → alpha install / limits |
| Topbar **Help ▾** (in-window) | Same three items (always shown, including on macOS) |
| In-window **?** chip | Opens the full Help panel |
| Repo `ALPHA.md` / `docs/alpha-testing.md` | Tester install notes (not a separate app window) |

If the system **Help** menu is still missing, use topbar **Help ▾** or **?** — both open the same docs.

**Planning and export only. This software does not arm, enable, or fire pyrotechnic or SFX hardware.**

## Build the Mac package (on a Mac)

```bash
git fetch origin && git checkout <branch-or-main>
npm install
npm run package:mac
```

Artifacts:

| Path | What |
|------|------|
| `packages/electron/release/CueDesigner-<ver>-mac-<arch>.dmg` | Drag-install disk image |
| `packages/electron/release/CueDesigner-<ver>-mac-<arch>.zip` | Zipped `.app` |
| `packages/electron/release/mac*/CueDesigner.app` | Unpacked app (same build) |

Default arch matches the packaging Mac (`arm64` or `x64`). Universal:

```bash
npm run package:mac -- --universal
```

Linux/CI **cannot** produce a real DMG — `package:mac` refuses non-Darwin hosts. Use `npm run package:dir` only for layout smoke.

## Gatekeeper / signing (honest status)

Alpha builds ship **unsigned** (`identity: null` in `electron-builder.yml`). **Notarization is not set up** for this alpha. macOS Gatekeeper will warn on first open.

### Install steps for testers

1. Open the DMG and drag **CueDesigner** to Applications (or run from the DMG).
2. First launch: **right-click** the app → **Open** → confirm **Open**. (Double-click alone often fails for unsigned apps.)
3. If macOS still blocks: Terminal once —
   ```bash
   xattr -cr /Applications/CueDesigner.app
   ```
   Then right-click → Open again.
4. Grant **Microphone** if you chase LTC; grant **MIDI** / Bluetooth MIDI if you use MTC.

When Developer ID + notarization credentials exist later, set `CSC_LINK` / `APPLE_ID` / `APPLE_APP_SPECIFIC_PASSWORD` / `APPLE_TEAM_ID`, remove `mac.identity: null`, and re-package — see [`packages/electron/README.md`](packages/electron/README.md).

## What to try (smoke) — PR #33

Confirm **CueDesigner → About CueDesigner** shows **0.1.0-alpha.3**. Then:

1. **Help** — menu bar should show **… Window · Help**. Open **Help → CueDesigner Help…**. Also try topbar **Help ▾** and **?** (both open the docs panel).
2. **File** — New → Import audio → place cues (**N**) → Save `.cueproj.json` → Open again (audio restores).
3. **Share** — Share… → teammate **Open Shared…** (enters Show Mode by default).
4. **Abs / TC / Mus** — clock + ruler + cue list stay consistent.
5. **Grid** — Snap / Click / Zoom / Follow; **Timing ▾** for BPM / sig / FPS / TC offset; **Tempo track** chip toggles the lane.
6. **Window → Timecode…** — Sync (Internal / LTC / MTC) + Gen Arm.
7. **Loop** — I / O / L; countdown scope.
8. **OSC** (desktop) — Listen UDP; Record-from-GO.
9. **Show Mode** — locks edits; Exit confirm.
10. **Export** — MagicQ / MA / pyro CSV; read pyro planning-only notice.
11. **Gatekeeper** — if first launch blocked: right-click → Open, or `xattr -cr /Applications/CueDesigner.app`.

## Known alpha limits

- Unsigned / not notarized — Gatekeeper steps above required.
- No auto-update; replace the `.app` manually for new builds.
- Web browser build has no UDP OSC listen/send (desktop only).
- LTC/MTC need real devices or virtual ports (BlackHole / IAC / loopMIDI).
- Notarized Developer ID builds and paid licensing are **not** in this alpha.
- Conflict resolution for cloud-synced project files is document-only (last writer wins).

## How to report bugs

Include:

1. macOS version + chip (Apple Silicon / Intel)
2. CueDesigner version (**CueDesigner → About CueDesigner**, or DMG filename)
3. Steps to reproduce + expected vs actual
4. Screenshot / screen recording when UI-related
5. Whether Sync was Internal / LTC / MTC; Show Mode on/off

Prefer a GitHub issue on [`gainmedialab/CueDesigner`](https://github.com/gainmedialab/CueDesigner) or your team channel — tag **alpha**.

## In-app Help

After install: **Help → CueDesigner Help…** covers the same operator topics (project files, Grid, Tempo track, Timecode, Loop, OSC, departments, Show Mode, Export, shortcuts, alpha limits). **Help → Keyboard Shortcuts…** opens the remappable shortcut list (**?**).


> Canonical copy also lives at [`../ALPHA.md`](../ALPHA.md) in the repo root for easy discovery.
