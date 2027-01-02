# ShowCueDesigner

User-facing product name **ShowCueDesigner** (npm scopes `@cuedesigner/*` and GitHub repo `gainmedialab/CueDesigner` unchanged). Project files use **`.socd`** (legacy `.cueproj.json` still opens).

Timecode-controlled live-show cue programmer (desktop + web). Phase 0 foundations plus Phase 1 BPM snap and absolute / show TC / musical time views: project model, audio import/transport, department tracks, cue CRUD, BPM/grid snap, offline JSON save/load with media restore.

**Planning and export only. This software does not arm, enable, or fire pyrotechnic or SFX hardware.**

## Monorepo

| Package | Role |
|---------|------|
| `@cuedesigner/core` | Shared TypeScript project schema, departments, cues, persist |
| `@cuedesigner/web` | Vite + React programmer UI |
| `@cuedesigner/electron` | macOS + Windows Electron shell loading the web UI |

## Requirements

- Node.js 20+
- npm 10+

## Setup

```bash
npm install
npm run build
```

## Web (primary Phase 0 client)

```bash
npm run dev:web
```

Open http://localhost:5173

## Electron (macOS + Windows)

Build the web UI first, then run the shell unpackaged (same commands on Mac or Windows):

```bash
npm run build
npm run start -w @cuedesigner/electron
```

Unpackaged Electron prefers `packages/web/dist` over a leftover `packages/electron/renderer/` copy so packaging cannot serve a stale UI.

Dev against the Vite server:

```bash
# terminal 1
npm run dev:web
# terminal 2
CUEDESIGNER_DEV_URL=http://localhost:5173 npm run dev:electron
```

### Package a macOS DMG / zip (alpha)

Requires a **macOS** host and up-to-date **`main`**. Version must be **`0.1.0-alpha.N`** — if About shows plain `0.1.0`, you built the wrong ref. Builds core + web, copies the renderer, then electron-builder:

```bash
git checkout main && git pull
node -p "require('./packages/electron/package.json').version"   # → 0.1.0-alpha.15
# if prior hdiutil detach failed: hdiutil detach /dev/diskN -force
rm -rf packages/electron/renderer packages/electron/release
npm run package:mac   # refuses plain 0.1.0; expects ShowCueDesigner-0.1.0-alpha.15-mac-*.dmg
```

Artifact: `packages/electron/release/ShowCueDesigner-0.1.0-alpha.15-mac-<arch>.dmg` (+ `.zip`). Discard any `CueDesigner-*-mac-*.dmg` or plain `*-0.1.0-mac-*.dmg`. Quit old apps, install `/Applications/ShowCueDesigner.app`, confirm About name **ShowCueDesigner** + title = **0.1.0-alpha.15**. Full steps: [`ALPHA.md`](ALPHA.md).

Help: menu bar **Help** (after Window) · topbar **Help ▾** · **?** docs panel.

### Package Windows (NSIS + portable)

```bash
npm run package:win
```

Builds core + web, copies the renderer, then electron-builder `--win`. Artifacts in `packages/electron/release/`:

| Host | What appears |
|------|----------------|
| **macOS / Linux** | `ShowCueDesigner-<ver>-win-x64-portable.exe` only (no Wine; no `-setup.exe`) |
| **Windows** (incl. Parallels) | portable **and** `ShowCueDesigner-<ver>-win-x64-setup.exe` (NSIS) |

`package:mac` only writes `*-mac-*.dmg` / `.zip`. Mac→Parallels: run `package:win` on the Mac, copy the portable `.exe` into the VM; run `package:win` again inside Windows if you need the NSIS installer.

```bash
npm run package:win:dir   # CI / layout smoke → release/win-unpacked/
```

Local builds are unsigned (SmartScreen may warn). Signing / Mac–Win TC gaps: [`packages/electron/README.md`](packages/electron/README.md).

## Typecheck

```bash
npm run typecheck
```

## Phase 0 capabilities

- **Project:** New / Open / Save offline `.socd` (no network)
- **Audio:** Import WAV / AIFF / MP3 (and common browser-decodable formats); play / pause / scrub
- **Departments:** Seeded defaults (Pyro/SFX, Lighting, Audio, Cameras) + add / rename / recolour / delete
- **Cues:** Place at playhead or double-click track; select, drag-move, edit, delete
- **Cue numbering:** Primary **per-department** numbers (decimals allowed, e.g. Lighting `5.1`, Pyro `12`); **global ordinal** is the auto show-order index from absolute time (master list / SM). Place / copy / multi-dept assign the next whole number per department. Timeline markers + cue list show the dept number; list and inspector show `#ordinal`. Exports (MagicQ / grandMA / SFX / generic) lead with dept numbers.
- **Multi-dept:** Check **Place on** departments then **N** / Cue at playhead creates one cue per checked dept; **Copy to…** duplicates selected cue(s) onto other departments (same time, new per-dept numbers); **Copy track cues…** (Departments panel) copies every cue from one department track onto another (same times, new numbers — not section copy)
- **Shell:** Electron loads the same web UI / schema on macOS and Windows

## Shell chrome (transport hierarchy)

The default Edit / Show Mode shell keeps **Play · clock · scrub · Next countdown · Cue at playhead** on the primary transport row. Secondary controls use progressive disclosure (macOS HIG–aligned) via trailing chips — **Sync**, **Gen**, **Loop**, **Grid**, **OSC Wing**, **Companion**. Sync/Gen open the floating **Timecode** panel (**Window → Timecode…**); Loop / Grid / OSC Wing / Companion open exclusive drawers. Armed / locked / generating / listening states stay visible on the chips when closed. **?** opens Keyboard Shortcuts (also **Help → Keyboard Shortcuts…**); **Help → ShowCueDesigner Help…** opens the operator guide. **Esc** dismisses panels and drawers. Intended for desktop / Electron at ~1280px+; not a mobile layout pass.

**File menu (HIG):** New / Open / Open Shared / **Import Tempo MIDI…** / Save / Share / Export live under **File** — native application menu in Electron (with ⌘/Ctrl accelerators), in-app **File** dropdown on web (and as a Win/Linux desktop backup). **Help** menu: ShowCueDesigner Help… / Keyboard Shortcuts… / Alpha Testing…. Topbar chrome keeps **Edit Mode / Show Mode** and primary **Import audio**.

### Desktop ↔ web parity

Same React programmer UI in both shells. Intentional Electron-only I/O:

| Feature | Web (browser) | Electron (desktop) |
|---------|---------------|--------------------|
| **File menu** | In-app **File** dropdown + ⌘/Ctrl accelerators | Native app menu; Win/Linux also keep the in-app backup |
| **Save / Share** | Browser download (`<a download>`) | Native Save dialog (`cueDesktop.saveFile`) |
| **Open + media** | File picker; IndexedDB / embedded `mediaDataUrls` | Native dialog + per-song audio read lazily from the project **Media folder** (`<Show>_Media/`) |
| **Shortcuts** | Page `keydown` (Loop / Snap / Follow / Click / …) | Bare letters via `before-input` bridge; renderer skips letter keys in DOM to avoid double-toggle |
| **Live OSC UDP** | Prefs + Record-from-GO + `cuedesigner-osc` CustomEvent test; **no** UDP bind | Node `dgram` listen/send (`setOscListen` / `sendOsc`) |
| **Library MIDI / MSC** | Program actions; **MIDI send needs the desktop app** | Enumerate ports and send (Window → MIDI I/O…) |
| **grandMA3 Timecode sync** | Bind + plan; **Live MA3 sync needs the desktop app** | OSC command send (Window → grandMA3 Sync…) |
| **Eos OSC fire / follow** | Bind + plan; **Live Eos send needs the desktop app** | OSC fire, follow, limited label push (Window → Eos I/O…) |
| **MagicQ follow** | Set up binding and cue macros; **Live MagicQ I/O needs the desktop app** | Shows desk playback and cue reports (Window → MagicQ Follow…) |
| **Hog and Avolites Go** | Set up each desk; **live Go needs the desktop app** | Runs desk cues from the timeline (Window → Hog Go… / Avolites Go…) |
| **Art-Net / sACN timecode** | Destinations editable; **Network timecode needs the desktop app** | UDP listen/send (Window → Art-Net / sACN…) |
| **Thin DMX send** | Program destinations and cue Pulse / Hold / Clear; **DMX send needs the desktop app** | Art-Net, sACN DMX start code `0x00`, or USB Enttec-class (same Window panel) |
| **Library raw UDP / TCP** | Program actions and targets; **Raw UDP / TCP send needs the desktop app** | UDP or TCP send (Window → Raw UDP / TCP…) |
| **Companion Remote** | Setup steps only; **Companion Remote needs the desktop app** | Transport from Companion buttons over OSC (Window → Companion Remote…) |
| **LTC / MTC** | Same Chromium Web Audio + Web MIDI; user permission + **HTTPS/localhost**. Followed as a **Preview**; **lock error and correction need the desktop app** | Same code; session auto-allows mic/MIDI; no background throttle |
| **Show Mode / exports / tempo MIDI / cue #** | Shared | Shared |

Gen device pickers prompt for mic/MIDI only when you open **Gen** (not on every page load). LTC out fails closed if the browser cannot bind `setSinkId` (never emit on default speakers).

## BPM + magnetic snap + tempo map

Open the **Grid** drawer from the transport trailing chips:

| Control | What it does |
|---------|----------------|
| **BPM** | Primary / first-segment tempo (whole BPM only); kept in sync with the first tempo-map event |
| **Tempo track** | Window → Tempo Track toggles the timeline Tempo lane (under the ruler). Edit Jump/Ramp points there; **+ playhead** inserts at the playhead. Grid, snap, musical position, and Click follow jump holds and linear BPM ramps |
| **Sections** | Chip toggles the Arrangement-style Sections lane (named song ranges under the ruler). Drag to draw, edges to resize, double-click to rename. Inspector lists sections (click jumps playhead); **Copy section cues…** pastes into another section keeping relative offsets |
| **Time sig** | Beats per bar / beat unit (e.g. 4/4) |
| **Downbeat** | Offset of bar 1 beat 1 from file start (seconds); shared by snap, grid, musical time, and click |
| **Snap** | Grid resolution: Bar, Beat, 1/4, 1/8, 1/16, 1/32 |
| **Magnetic snap** | When on, place/drag snaps to the grid |
| **Click** | Web Audio metronome on the beat grid while playing (downbeat accent); **Vol** sets level. Enabling Click auditions a tick and unlocks the click context (does not route media through MediaElementSource) |
| **FPS** | Project frame rate for show TC: 23.976, 24, 25, 29.97 DF, 29.97 NDF, 30 |
| **TC offset** | Show timecode at file start (`HH:MM:SS:FF` / `;FF` for DF) |
| **Zoom** | Timeline horizontal zoom (`−` / slider / `+`); denser ruler + waveform peaks when zoomed |

**Tempo track:** Cubase-style lane under the ruler — click to add a point, drag points (time + BPM; first point stays on the downbeat; live **BPM** readout while dragging), double-click or **Jump/Ramp** to set the outgoing segment. Show Mode locks edits; Abs/TC stay absolute (`tAbs`).

**Sections track:** Cubase Arrangement-style named ranges on the same lane family as Tempo. Draw on the lane (or **+ playhead**), rename via double-click, Delete removes the selection. Sections persist in `.socd` as `project.sections` (`id`, `name`, `tStart`, `tEnd`). **Copy section cues…** in the inspector copies cues from the source section into the target for departments with **Place on** checked only (same scope as Cue at playhead), preserving each cue’s offset from the source start; optional **Selected cues only**. **Alt/⌥-drag** a cue (or multi-selection) duplicates with relative spacing kept; plain multi-drag moves the selection together.

**Bypass:** hold **Alt** (Option on macOS) while placing a cue or during a normal (non-copy) drag to keep free timing. Starting a cue drag with **Alt/⌥** held copies instead. Timeline shows a visible grid. Settings persist in `.socd` under `project.settings` (`bpm`, `tempoMap` with optional `curve: "ramp"`, `timeSignature`, `downbeatOffsetSec`, `gridResolution`, `snapEnabled`, `timelineZoom`, `metronomeEnabled`, `metronomeVolume`, `fps`, `showTcOffsetSec`). Changing tempo **reinterprets** musical labels / snap; cue absolute times are unchanged.

**Keyboard shortcuts** (ignored while typing in inputs; no Ctrl/⌘/Alt chords). Open **?** in the transport row for the list, or **Customize…** to remap any binding (persisted in local app prefs; **Reset to Defaults** restores the table below). Electron keeps the bare-letter bridge in sync so remapped keys still reach the page on macOS and Windows.

| Default | Action |
|---------|--------|
| **Space** | Play / pause (same path as the transport button) |
| **F** | Toggle Follow playhead (clears scroll suspension when turning on) |
| **G** | Zoom out around playhead (same as −) |
| **H** | Zoom in around playhead (same as +) |
| **S** | Toggle Magnetic snap |
| **J** | Home — seek playhead to start (same as transport ⇤) |
| **C** | Toggle Click metronome (auditions a tick when turning on) |
| **N** | Place cue at playhead on every **Place on** department (same as **Cue at playhead**; **Alt**+binding = free / unsnapped) |
| **I** | Set rehearsal loop **In (A)** at playhead |
| **O** | Set rehearsal loop **Out (B)** at playhead |
| **L** | Toggle rehearsal loop arm (wrap B→A while playing) |
| **?** | Toggle shortcut help popover |
| **Esc** | Close shell drawers / help / customize |
| ⌘/Ctrl-click | Multi-select cues (for **Copy to…** / multi-delete / multi-drag) |
| **Alt/⌥-drag** | Copy selected cue(s), keeping relative spacing |

## Rehearsal loop + countdown (Phase 1)

**Loop** drawer from the transport trailing chips (Internal Sync only — LTC/MTC chase does not wrap file audio):

| Control | What it does |
|---------|----------------|
| **A–B** | Manual In/Out. Set **In** / **Out** at the playhead (**I** / **O**), arm **Loop** (**L**). While playing, wrap from B → A. |
| **Pause loop** | Play a take, then **Pause** / **Space** — captures play-start → pause as A–B and arms Loop automatically. |
| **Clear** | Clears In/Out and disarms Loop. |
| Timeline | Green **A** / orange **B** markers + shaded region when both points are set. |

**Countdown to next cue** sits in the transport row (Next −mm:ss.mmm + dept / cue label / hit time). Updates live while playing or scrubbing. Scope selector:

| Scope | Cues considered |
|-------|-----------------|
| **All depts** | Every cue after the playhead |
| **Active dept** | Only the highlighted department |
| **Place on** | Only departments checked under Place on |

**Timeline zoom:** **Ctrl**/⌘ + mouse wheel zooms toward the cursor; `−` / `+` / slider / **G**/**H** zoom around the playhead. When zoomed in, scroll horizontally (wheel also pans). During Internal playback or LTC/MTC chase the timeline **follows the playhead** when **Follow** is on (playhead kept ~35% into the visible lane). The checkbox latches across play/pause; manual scroll temporarily suspends follow (checkbox stays on; **Play** or re-check clears suspension). The waveform redraws for the visible span at device-pixel density, keyed to the same file-relative `tAbs` as the playhead, cues, and grid. Snap and Alt free-move keep working at every zoom. Zoom is kept for the session and optionally written into the project file as `timelineZoom` (1 = fit duration).

## Time display modes (Phase 1)

Transport **Abs / TC / Mus** switches the clock, timeline ruler, cue list, and inspector together:

| Mode | Format | Notes |
|------|--------|--------|
| **Absolute** | `mm:ss.mmm` | File-relative |
| **Show TC** | `HH:MM:SS:FF` (`;FF` when DF) | Uses project **FPS** + **TC offset** |
| **Musical** | `bar.beat` / `bar.beat.sub` | From BPM, time signature, and downbeat |

Canonical storage remains **file-relative absolute seconds** (`cue.tAbs`). Editing in any mode parses back to absolute; the inspector also shows Abs · TC · musical as a cross-check.

## Live timecode sync (LTC / MTC chase)

Open the **Sync** drawer (trailing chip shows lock state when collapsed). **Sync** selects the show clock source:

| Source | Path | Notes |
|--------|------|--------|
| **Internal** | HTMLMediaElement file clock | Default. Smooth Play/Pause/Space/scrub; Click metronome unchanged. |
| **LTC** | Web Audio `getUserMedia` / `enumerateDevices` → bi-phase LTC decode | **Chase-only.** Pick **Device** + **Ch** (probes channel counts for multichannel Wing / Dante / SoundGrid / aggregates). LTC is not monitored to speakers. |
| **MTC** | Web MIDI quarter-frame + full-frame SysEx | **Chase-only.** Pick **MIDI** input port (IAC / USB / desk); **↻** re-scans. |
| **Art-Net** | ArtTimeCode opcode `0x9700` on UDP 6454 | **Chase-only.** Desktop UDP. Destinations in **Window → Art-Net / sACN…**. |
| **sACN** | ETC timecode start code `0xD5` on UDP 5568 | **Chase-only.** Standard E1.31 has no timecode. Default universe **63999**. Desktop UDP. |

**Chase-only rules (LTC/MTC):** switching away from Internal **pauses** file audio immediately. **Play / Pause / Space** (and scrub / home) are disabled — the playhead follows decoded show TC minus **TC offset** when **Locked** (or **Freewheel** after ~8 silent frame periods, for the time you set). Freewheel keeps the Sync TC readout advancing and cues firing; signal return re-locks without a full re-lock countdown. Unlocked external sources hold the last playhead (no file transport). Soft-seek keeps paused media aligned so returning to Internal resumes at the chase position. **FPS≠** warns on stream vs project rate (including LTC DF bit vs project DF, and MTC 23.976↔24 / 29.97 NDF↔30 caveats).

**Freewheel, lock error, correction** (Timecode panel, all four chase sources; saved per computer, not in the `.socd`):

| Setting | Default | Range | What it does |
|---------|---------|-------|--------------|
| **Keep running for** | 2 s | 0–3600 s (0 = off) | How long the clock runs on after the signal is lost, counted from the last good frame. **Stop Freewheel** ends it early. |
| **Correct incoming timecode** | Off | On / Off | Follows a steady clock fitted to the last 10 s instead of each raw frame. Ignores stray frames; a real jump is followed after 3 matching frames. Freewheels at the measured speed. |
| **Limit** | 50 ms | 5–250 ms | The most correction can move a frame. Correction pauses when jitter is above it. |

**Forward jump:** if chased timecode jumps ahead inside a song (LTC, MTC, Art-Net, sACN, including a return from freewheel at a new position), cues between the old time and the new time are skipped and never fire. A cue at the landing time fires if the clock lands on it. A normal one-frame advance still fires every cue it passes. The status line and OSC log name the skipped cues.

**Lock error** shows the last frame's error, jitter (RMS), peak, drift, missing frames, dropouts, jumps, ignored frames, and the error when a signal returned. It is measured against this computer's clock, so a steady delay (cable, interface, decode) does not show up. Correction also pauses on an FPS mismatch or when the source is more than 1% off speed; the panel says why. A source that stops on purpose looks like a lost signal, so the clock runs on for the freewheel time. A source that parks and repeats one frame holds instead. **Web:** settings can be edited, but readings and correction need the desktop app, and a followed source shows **Preview** instead of **Locked**. Tests: `npm run test:timecode-chase`.

**LTC device picker:** Sync → LTC requests permission, enumerates `audioinput` devices, and probes each with `channelCount: { ideal: 64 }` plus `getCapabilities` / `getSettings` so high channel-count interfaces show as e.g. `Dante Virtual Soundcard (64 ch)`. Choose the channel that carries LTC (desk LTC out, console card, etc.). **↻** re-scans after hot-plug.

**MTC MIDI picker:** Sync → MTC requests Web MIDI access, lists input ports (`requestMIDIAccess` → `inputs`), and binds the selected port for quarter-frame / full-frame SysEx. Use an IAC loopback or a USB MIDI interface from the desk. **↻** re-scans after hot-plug.

No native Electron MIDI addon in this slice — Chromium Web MIDI + Web Audio cover macOS / Windows desktop and web. See [`packages/electron/README.md`](packages/electron/README.md) for Windows vs macOS packaging and minor platform gaps.

### Generate (outgoing TC)

Open the **Gen** drawer (chip shows Disarmed / Armed / Generating). **Generate** is independent of Sync chase (arm/disarm does not tear down LTC/MTC input).

| Flavour | Path | Notes |
|---------|------|--------|
| **LTC out** | Dedicated Web Audio `AudioContext` + `setSinkId` + `ChannelMerger` | Transport-locked: emits only while **Arm** is on and the show clock is running — **Internal** play, or chase **Locked** / **Freewheel**. Pick **Out** device + **Ch**. Uses project **FPS** + **TC offset**. |
| **MTC out** | Web MIDI `MIDIOutput.send` quarter-frames (`0xF1`) | Same transport-locked arm model. Pick **MIDI** output port (IAC / USB / desk). Switching flavour disarms the previous backend so only one outgoing clock is live. Status notes when project FPS has no exact MTC rate (23.976→24, 29.97 NDF→30). |
| **Art-Net out** | ArtTimeCode UDP to the Art-Net / sACN host | Same transport-locked arm model. Desktop only. |
| **sACN out** | ETC 0xD5 sACN timecode to the configured universe | Same transport-locked arm model. Desktop only. Empty unicast host uses multicast. |

**Arm / status:** **Window → Timecode…** (or Sync/Gen chips) opens the Timecode panel — Gen **Arm** / **Disarm** toggle (not a silent checkbox). Output stays off until **Arm**. Status chips: **Armed** / **Generating** while Internal plays, or while chase is **Locked** or **Freewheel**; pause, unlock, and the end of freewheel keep Armed without emitting. While chasing, the outgoing time is the clock the show is following, including freewheel. Sync chip mirrors **Locked** / **Freewheel** / **Locking** / **Unlocked** and appends **FPS≠** on mismatch.

**Safety:** Generate stays **disarmed** by default. LTC uses its own AudioContext (not the show-media path) — prefer a dedicated TC feed (BlackHole, Dante, interface card) and **never** route LTC into FOH or cue monitors (**LTC ≠ FOH**). MTC targets only the selected MIDI out (**MTC → MIDI**). When Sync is LTC/MTC chase, file Play stays disabled; armed generate follows the chase clock instead of the paused file.

**Mac / Windows:** Chromium Web Audio + Web MIDI cover both desktop builds. Mac is the certified TC host; Windows shares the same chase/generate code paths — see Mac/Win parity notes in the LTC/MTC polish internal doc for known gaps (`setSinkId` / MIDI device naming).

### Audio I/O (desktop device split)

**Window → Audio I/O…** sets four slots on the desktop app: **LTC in**, **LTC out**, **Play out**, and optional **Play in**. Unset slots keep the previous single-device / system-default path. Machine device IDs live in app prefs; a `.socd` may carry project overrides that fall back to this machine when a saved device is missing (the panel shows that missing-device state). Per-path **latency (ms)** compensates LTC chase and playback timing.

The panel probes assigned paths and warns when known sample rates differ. Lock every interface to the same rate before the show. Device switches are refused in **Show Mode** and while the show is playing, chasing timecode, or generate-armed.

Sync-critical shows should prefer **one interface** or a **macOS Aggregate Device**. ShowCueDesigner does not provide sample-accurate multi-device sync.

**Web:** the four-slot split needs the desktop app; the browser keeps the existing Timecode device pickers. Chromium `setSinkId` (playback or LTC out) is not a four-slot split, is not available in every browser, and is not desktop parity.

### MIDI I/O + library MIDI / MSC

**Window → MIDI I/O…** lists MIDI inputs and outputs on the desktop app and holds project MIDI targets (port + dry-run) saved in the `.socd`. Personal library actions can be OSC or MIDI (`action.kind`). MIDI recipes cover note on/off, control change, program change, generic channel messages, **MSC Go**, and **MSC Load**. Cue attach, Break link, and the same **Armed** / department **OSC on** gates as library OSC apply. Show Mode still fires armed library MIDI. MTC chase and generate stay in **Window → Timecode…**. **Web:** MIDI send needs the desktop app; the browser can still program MIDI actions.

### Art-Net / sACN timecode

**Window → Art-Net / sACN…** holds destinations for Art-Net TimeCode (UDP 6454, opcode `0x9700`) and ETC sACN timecode (UDP 5568, start code `0xD5`, default universe 63999). Standard ANSI E1.31 has no timecode of its own. Chase and generate pickers stay in **Window → Timecode…** next to LTC and MTC. Desktop sends and receives. **Web:** Network timecode needs the desktop app.

**Thin DMX send** is one universe and one trigger channel (Pulse / Hold / Clear). Output can be Art-Net OpDmx, sACN DMX (ANSI E1.31 start code `0x00`, not ETC timecode `0xD5`), or a desktop USB dongle (Open DMX or DMX USB Pro). Dry-run is the default. Cue library actions can fire the same trigger with the library OSC / MIDI arm gates. Show Mode still fires armed DMX cues. This is not a lighting programmer or fixture patch, and not a multi-universe desk. **Web:** destinations and cue actions stay editable; **DMX send needs the desktop app**.

### Raw UDP / TCP (advanced)

For devices that OSC, MIDI, and DMX do not cover. A raw library action (`action.kind` `raw`) holds the exact bytes: text with an optional CR / LF ending, or hex, up to 1400 bytes. **Window → Raw UDP / TCP…** holds the project targets (UDP or TCP, host, port) saved in the `.socd`. New targets start in Dry-run. The same **Armed** / department **OSC on** gates as library OSC apply, and Show Mode still fires armed cues.

TCP opens a connection for each send, then closes it; replies are ignored. UDP cannot confirm delivery. If a target is removed, its cues send nothing until you choose another. A send that cannot start within 2 seconds is dropped, not sent late. A failed send stays in the footer until you clear it. This is **not a certified live device link**. Do not use it to arm or fire pyro or SFX. **Web:** Raw UDP / TCP send needs the desktop app.

### grandMA3 Timecode-event sync

**Window → grandMA3 Sync…** binds the active song’s cues to grandMA3 sequences (one per department, same grouping as the macro export) and a Timecode pool. **Push Timecode events** sends create / move / label commands on the existing OSC path (`/gma3/cmd` by default). A cue number grandMA3 cannot use (anything but 0.001–9999.999, such as `5A`) is skipped and marked in the panel. It does **not** reorder Sequence cues. File → Export still writes the grandMA3 macro for first-time desk scaffold. ShowCueDesigner owns timing; the desk owns looks. This is **not a certified live desk link**.

**Show-lock** blocks live directory rewrite (push and optional watcher event edits) until the operator unlocks. Show Mode turns the lock on. The optional Lua watcher (`packages/core/fixtures/grandma3/ShowCueDesigner_Watcher.lua`) can report current cue / event edits over OSC; it is uncertified without a desk. **Web:** Live MA3 sync needs the desktop app; the browser can still edit the binding.

### Eos OSC fire / follow

**Window → Eos I/O…** binds one department of the active song to an Eos cue list. Lighting is the default. Cue numbers repeat across departments, so fire, follow and push use only the chosen one; if it is deleted, the panel asks for another and does nothing until you choose. A cue number Eos cannot use (anything but 0.001–9999.999, such as `5A`) is skipped. If two cues in the department share a number, the cue map warns that they use the same Eos cue; both still send. A failed send is shown in the panel. **Fire on playhead** sends public `/eos/cue/<list>/<cue>/fire` when the playhead crosses a bound cue, using the same cue / department arm gates as library OSC. Show Mode still fires armed cues. **Follow** reads desk `/eos/out/active/cue/…` as display only — it does not move the SCD playhead. **Push labels and notes** uses `/eos/set/cue/<list>/<cue>/label` and `/notes`. It does **not** Record looks, write channel levels, create missing cues, or set fade times. File → Export still writes the USITT ASCII scaffold. Dry-run is the default. Show-lock blocks push during an armed show. ShowCueDesigner owns timing; the desk owns looks. This is **not a certified live desk link**. **Web:** Live Eos send needs the desktop app; the browser can still edit the binding.

### MagicQ follow

**Window → MagicQ Follow…** shows what a ChamSys MagicQ desk reports, as display only. It never moves the playhead, changes cue times, or runs desk cues. File → Export MagicQ and timecode are still how cue times reach the desk.

MagicQ reports two different things:

- **Fader levels.** **Request Fader Feedback** sends MagicQ's documented `/feedback/pb`, and the desk then reports levels for playbacks 1–10. Those messages have no cue numbers.
- **Cues.** A MagicQ cue reports itself only if its Macro field sends OSC. The panel lists the macro for each cue, such as `K/cuedesigner/mq/1/5.1` for cue 5.1 on playback 1. It must be the last command in the field.

Desk cues match one department in the active song, Lighting by default, because cue numbers repeat across departments. If two cues in that department share a number, neither is highlighted.

On MagicQ, use Setup → View Settings → Network to set the OSC transmit IP to this computer and the transmit port to the ShowCueDesigner OSC listen port (default 9000). The desk's OSC receive port is usually 8000. MagicQ PC needs to be unlocked for OSC.

Dry-run is the default. With dry-run off, the panel shows whether the request was sent or failed; UDP cannot confirm that the desk received it. This is **not a certified live desk link**. **Web:** Live MagicQ I/O needs the desktop app.

### Hog and Avolites Go

File → Export writes the Hog and Avolites cue lists, as before. **Window → Hog Go…** and **Window → Avolites Go…** can then run those cues from the timeline. Each desk is set up for one department, Lighting by default, because cue numbers repeat across departments.

| Desk | What Go sends | Desk setup |
|------|---------------|------------|
| **Hog** | OSC over UDP: `/hog/playback/go/0/1.5.1` runs cue 5.1 in cuelist 1 | Setup → Network → right-click the console → Settings → Open Sound Control. Turn on OSC In and match the port (7001 here). |
| **Avolites Titan** | WebAPI over HTTP, port 4430: checks that the cue exists, sets it as the next cue, then plays the cue list | Titan 12 or later; T1 has no WebAPI. Give the cue list playback a User Number with Set Legend. |

**Go Next Cue** sends the first cue at or after the playhead. **Go on playhead** is off by default; turn it on to send Go as the playhead crosses each cue. Both skip disarmed cues, departments with OSC off, and cue numbers the desk cannot use. Show Mode locks the setup but still sends Go for armed cues. Dry-run is on by default.

A failed Go stays in the panel, with its time, until you clear it. The status bar shows it even when the panel is closed.

- **Hog:** UDP cannot confirm that the desk received the Go. Hog's CSV import numbers cues 1, 2, 3… in time order, so check that desk cue numbers match ShowCueDesigner. Exporting one file per department helps.
- **Avolites:** if the cue is missing, nothing runs. If Titan does not start the cue within 2 seconds, the Go is dropped. If the cue list is paused, Titan's Play command resumes it instead of running the cue. The Go uses three requests, so avoid pressing Go on the same cue list at the same moment.

This is **not a certified live desk link**, and it has not been tested on a Hog or Avolites desk. It does not read the desk's cue list or record looks. **Web:** live Go needs the desktop app.

## Companion Remote (transport from Companion buttons)

**Window → Companion Remote…** lets [Bitfocus Companion](https://bitfocus.io/companion) buttons run the transport. It needs no custom Companion module: use the **Generic: OSC** connection, which Companion 4 and later installs from its module store ([generic-osc](https://bitfocus.io/connections/generic-osc)).

1. In ShowCueDesigner, open **Window → Companion Remote…** and choose **Start Listening**.
2. In Companion, open **Connections**, add **Generic: OSC**, and set **Target Hostname or IP** to `127.0.0.1`, **Target Port** to `9010` and **Protocol** to UDP.
3. On a button, add the press action **Send message without arguments** and set **OSC Path** to one of these:

| Path | Same as |
|------|---------|
| `/cuedesigner/transport/play` · `pause` · `toggle` | The Play / Pause button |
| `/cuedesigner/transport/stop` | Pause, then return to start |
| `/cuedesigner/transport/home` | The ⇤ button |
| `/cuedesigner/song/previous` · `next` | The ‹ and › song buttons |

- **Off by default:** the listener is off each time the app opens. Its settings stay on this computer and are never saved in a project, so opening a project cannot start it.
- **Who can send:** by default it binds `127.0.0.1`, so only this computer can send. For Companion on another computer, choose **Another computer** and enter its IP address. The port then opens on all IPv4 interfaces and messages from other addresses are ignored. OSC has no password and a UDP address can be faked, so use a trusted show network.
- **Gates:** Play is the app's own Play. Cue **Armed**, department **OSC on**, Dry-run and Show Mode apply as they do on screen. The commands cannot place, edit, arm or disarm anything.
- **Ignored:** unknown paths, messages with arguments, and anything over 20 messages a second. While **Export** is open only Pause and Stop work. While Sync follows timecode only the song commands work. A command held up for more than a second, for example behind a confirm box, is dropped.
- **Song audio:** Play is ignored until the song's audio has loaded. If one button changes song and then plays, add a Companion **Wait** between the two.
- **No reply:** Companion cannot tell whether a message arrived. The panel shows the last command, and **Window → OSC Log…** lists them.

This is a convenience. Do not make it the only way to run a show. The **Companion** chip below is a separate listener on port 9000 that can also place cues.

## Live OSC (desk GO / record-from-console)

Open the **Companion** chip for Listen / Record-from-GO / Desk GO send; use **OSC Wing** for the Wing desk target (IP / port / dry-run) and OSC log. ShowCueDesigner places cues at the playhead from Companion-ready OSC (same path as **N** / Cue). Show Mode still blocks record (edits locked).

**Desktop:** UDP Listen/Send bind in the Electron shell (Mac + Windows). **Web:** same prefs model (Port / Host / Record from GO editable); Listen/Send stay off — UDP needs the desktop app. Path testing without UDP: `cuedesigner-osc` CustomEvent (below).

| Direction | Address | Role |
|-----------|---------|------|
| **In** | `/cuedesigner/record` | Place cue(s) at playhead (active / Place-on departments) |
| **In** | `/cuedesigner/cue/record` | Alias for record |
| **In** | `/cuedesigner/go` | Desk GO → record when **Record from GO** is on (default) |
| **In** | `/cuedesigner/record/free` | Place without snap |
| **In** | `/cuedesigner/transport/play` · `pause` · `stop` · `toggle` | Companion transport |
| **Out** | `/cuedesigner/desk/go` | Optional **Desk GO** button → Companion / console GO |

**Companion setup:** UDP target = show machine IP, port **9000** (Listen). Button press → `/cuedesigner/go` or `/cuedesigner/record`. To drive the desk from ShowCueDesigner, enable **Send**, point Host/Out at Companion (default `127.0.0.1:9001`), map `/cuedesigner/desk/go` to the console GO. No pyro arm/fire paths.

**Web test hook:** `window.dispatchEvent(new CustomEvent('cuedesigner-osc', { detail: { address: '/cuedesigner/record' } }))`.

## OSC library import (JSON / CSV)

OSC Wing drawer → **Library** → **Import…** accepts a personal `.socdlib` pack, or a generic vendor file. Generic rows land as `source: imported` with stable ids (`imported:<id>`). Re-importing the same file updates those rows in place. Share or recall a full library (personal + Wing pack + imported) with **Export .socdlib**.

**JSON** (`kind: "osc-library-import"`, version 1), a bare `{ "actions": [...] }`, or a top-level array:

| Field | Required | Notes |
|-------|----------|--------|
| `id` | no | Stable key; omitted ids are derived from name + address |
| `name` | yes | Library label |
| `address` | yes | OSC path (`/` added if missing) |
| `args` | no | Typed `{ "type": "i"\|"f"\|"s"\|"T"\|"F"\|"N", "value"? }`, primitives, or a space-separated editor string |
| `category` | no | Search / grouping |
| `notes` | no | Free text |

**CSV** header (case-insensitive): `id,name,address,args,category,notes`. `name` and `address` are required. `args` uses the same tokens as the library editor (ints, floats, quoted strings, `T` / `F` / `N`).

Tiny samples: [`packages/core/fixtures/osc-library-import.sample.json`](packages/core/fixtures/osc-library-import.sample.json) and [`packages/core/fixtures/osc-library-import.sample.csv`](packages/core/fixtures/osc-library-import.sample.csv).

## OSC arm + target health

Cue Inspector **Armed** and each department **OSC on / OSC off** skip **library** OSC, MIDI, DMX, and raw sends (`armed` / `oscArmed` absent means armed). Wing console fire is unchanged.

Show Mode still locks programming edits. Armed library OSC, MIDI, DMX, and raw still fire in Show Mode, matching Wing console operate behavior. Cue and department arm stay editable in Show Mode so an operator can disarm without exiting.

OSC Wing → **Targets** → **Probe** is a desktop UDP send check. Most OSC devices never reply, so **Send OK** means the datagram left this machine, not that the desk received it. A failed send shows **Unreachable** and the last error. Web shows that the probe needs the desktop app.

## Show exports (export-only timings)

Use the top-bar **Export** button. Downloads stay on the machine (browser download / Electron). Live desk GO uses the **Companion** chip above; exports remain one-way cue lists.

| Format | File | Status | Console / controller ingest |
|--------|------|--------|------------------------------|
| **MagicQ cuelist CSV** | `*_MagicQ.csv` | Certified | Reaper-style markers (`#,Name,Start,…`). Cue Stack → **TC View** → **Import TC Timings** → Make Cues. Match MagicQ frame type to project **FPS**. |
| **grandMA3 macro + TC** | `*_grandMA3_macro.xml` | Certified | Import into Macros pool and run once. Scaffolds DataPool sequences (one per department), empty cues, and timecode Goto events. Looks stay on the desk. Set sequence / timecode pool slots in the dialog. |
| **grandMA2 TC CSV** | `*_grandMA2_TC.csv` | Best-effort | Reaper-style TC CSV for MA2 plugin / marker workflows. Prefer the MA3 macro when available. |
| **Eos USITT ASCII** | `*_Eos.asc` | Certified | USITT ASCII 3.0 (`Ident 3:0` … `EndData`). Files → **Import** → USITT ASCII. Empty cues + fades; Show TC in `!` comments for Event List wiring. |
| **Hog 4 Reaper CSV** | `*_Hog4.csv` | Certified | Same Reaper marker CSV Hog documents for **Cuelist Import** (List → Open → Cuelist Import). Match project **FPS**. |
| **Avolites Titan CSV** | `*_Avolites.csv` | Best-effort | `Cue Number,Cue Legend,Timecode` for Titan WebAPI widgets. No native Titan cue-list CSV — validate on desk. |
| **SFX / Finale CSV** | `*_SFX_Finale.csv` | Certified | **Planning export only.** Tab-delimited Finale-compatible script CSV (event time, prefire, module/pin, label) for FireControl G3–style import. Prefire/module/pin are planning data for the firing system. Optional cue `fields`: `prefireSec`, `module`/`rail`, `pin`, `position`, `hazard`. |
| **FireOne CSV** | `*_FireOne.csv` | Certified | **Planning export only.** FireOne CSV (Launch Time ms, Delay/prefire, Module, Cue/pin 1–32). Prefire/delay are planning data for the firing system. Optional `fields`: `prefireSec`, `module`/`rail`, `pin`, `partNumber`, `position`, `priority`. |
| **Generic CSV / TAB** | `*_cues.csv` / `*_cues.tsv` | Certified | Neutral columns: dept, cue no, abs / show TC / musical, fade, note, BPM, FPS. |

Dialog options: multi-format select, department filter, optional one-file-per-department (MagicQ / Hog / Avolites / MA2). Selecting **more than one format** downloads a single `*_exports.zip` (browsers block rapid multi-file clicks); one format downloads that file alone. Selecting **SFX / Finale** or **FireOne** shows the locked safety copy; the **first** pyro/SFX export on a browser/Electron profile requires an acknowledgement checkbox (stored in localStorage). ShowCueDesigner never arms, enables, or fires pyro/SFX hardware — no live pyro arm/fire OSC.

**How to test (quick):** New project → import audio → place a few cues on Lighting + Pyro/SFX → set FPS / TC offset → **Export** → download MagicQ + Eos + Hog + FireOne + Generic → open files in a text editor; confirm TC times match Show TC mode; optional desk: MagicQ Import TC Timings, Eos USITT ASCII import, Hog Cuelist Import, FireOne/Finale CSV path. Avolites remains best-effort (WebAPI widget).

## Save / Open and media (offline-first)

ShowCueDesigner never uploads project or audio data. Everything stays on the machine.

A `.socd` is a **multi-song project** (schema v2): shared departments / console target / FPS plus a list of **songs** (each with its own audio, cues, sections, tempo map and Start TC) and a **Default Setlist** that orders them. Older v1 single-song files open unchanged and are migrated losslessly to one song in memory (re-saving writes v2).

**Song Switcher** (transport, left of Play): `‹ [ 02/N · Title ▾ ] ›`. The arrows step through the active setlist; the pill opens a list (slot, title, Start TC) plus **New song / Rename / Open Setlist Panel…**. Switching songs is allowed in Show Mode; adding / renaming / deleting songs and editing setlists is locked there like other edits. Exports, Wing fire, click and LTC/MTC generate always follow the active song.

**Setlist panel** (`Window → Setlist…`, left-docked; replaces the Departments column while open): ordered songs with slot number, title, Start TC, duration and cue count; the active slot is highlighted (so a song that appears twice — a reprise — highlights the slot you are on). Drag a row to reorder (or `Alt+↑/↓`), `×` / `Delete` removes the song **from this setlist only**, `+ Add Song` adds a project song again or creates a new one. The **All Songs** tab is the project pool (filter, which setlists use each song, `+ Add to <setlist>`); **deleting a song happens only there**, with confirmation. The header dropdown manages **named setlists**: recall, duplicate, rename, delete (the last setlist is never deleted), `+ New Setlist…` and `Save Current Order As…`. Songs are shared across setlists; recalling a setlist is allowed in Show Mode, structure edits are not. Audio of the neighbouring songs is read into the session cache in the background so the next switch is instant.

**Export / Share scope:** the Export dialog has a **Songs** section — *Active Song* (single-song files, unchanged), *Active Setlist* (every slot in order, reprises included) or *All Project Songs*. Multi-song exports are one zip with a `NN_Song_Name/` folder per song (each song uses its setlist Start TC as the Show TC offset; grandMA sequence and timecode slots count up per song) plus `SETLIST_INDEX.txt`. **Share…** already packs every song, setlist and audio file into the `.socd.zip`.

### Media folder (desktop)

Reference audio is **not** embedded in the `.socd` on desktop. Each project owns a sibling folder:

```
Shows/
  My Show.socd
  My_Show_Media/        # <ShowName>_Media — created on first Save or Import after the project has a path
    01-intro.wav
    02-ballad.wav
```

- **Import audio** copies the file into `<ShowName>_Media/` once the project has a path on disk (opened or saved). Before the first Save the audio lives in memory / the profile cache and is written on **Save**.
- **Save** writes the `.socd`, then writes any audio not yet in the folder. **Save As** to a new location copies the audio from the old folder (or the legacy location) into the new `<NewName>_Media/`.
- **Open** reads each song’s audio **lazily** (only the active song is loaded; switching songs loads the next on demand). Lookup order for a song: `MediaRef.file` then the original name in `<ShowName>_Media/`, then a plain `Media/` folder, then the project folder itself (v1 “audio next to the `.socd`”).
- Deleting a song does not delete its file from the Media folder.
- A missing file shows “Audio missing (…)” in the status line; drop the file into the Media folder (same file name) or re-import.

### Web

| Action | What happens |
|--------|----------------|
| **Import audio** | Bytes stay in memory for the session and are cached in **IndexedDB** keyed by `projectId:mediaId` (per song). |
| **Save** | Downloads a `.socd`. Per-track media ≤ **8 MiB** (≤ **24 MiB** total) is embedded as `mediaDataUrls[mediaId]` (portable reopen anywhere). Larger files stay in IndexedDB so **Open in the same browser profile** still restores playback — use **Share** or the desktop app for big shows. |
| **Open** | Restores songs from JSON, then loads the active song’s audio from embedded data, otherwise IndexedDB. If the project references media neither source has, the status line prompts to **re-import**. |
| **New** | Clears session media and drops the previous project's IndexedDB media. |

## Team file sharing (MVP — offline packages)

Sharing is **file-based** (USB / NAS / Drive / Dropbox). No accounts, no realtime multiplayer.

| Action | What happens |
|--------|----------------|
| **Share** | Downloads a portable `ShowName.socd.zip` with `project.json`, one `media/<track>` per song with audio, and `README.txt` (how to open + conflict guidance). Media is packed at full size (no 8 MiB embed cap); on desktop it is read from the Media folder. |
| **Open shared** | Picks a `.socd.zip` / `.zip` (legacy `.cueproj.zip` still works), restores cues + settings, and reloads packed media when present. If media is missing, the status line prompts **Import audio**. Enters **Show Mode** by default (honor `preferShowMode` in `project.json`). |

**Handoff rules:** prefer one show master; Share → send zip → teammate Open shared. Do not edit the same cloud-synced file from two machines at once (last writer wins). Local **Save** / **Open** (`.socd`) stay unchanged for single-operator work.

## Show Mode (edits locked)

Floor / SM / desk use: lock destructive programming while keeping operate tools.

| Mode | Behavior |
|------|----------|
| **Show Mode** | Blocks create/move/delete cues, Copy to…, department add/rename/recolour/delete, BPM/grid/FPS/TC-offset edits, New, Import audio. **N** / double-click place / cue drag blocked. Banner: **Show Mode — edits locked**. |
| **Still allowed** | Transport, Follow, zoom, time-display mode, Sync chase, Generate arm, library OSC cue/department arm, rehearsal loop / countdown, Click, Save / Share / Export, Open / Open shared. Wing console fire and armed library OSC still run. |
| **Toggle** | Top-bar **Edit Mode** / **Show Mode** button. Exit asks for confirm. Banner **Exit to Edit Mode** does the same. |
| **Open shared** | Defaults to Show Mode. Package `preferShowMode: false` opens in Edit Mode. Local **Open** (`.socd`) stays Edit Mode. |

```bash
npm run test:show-mode
```

```text
My_Show.socd.zip
  project.json     # same schema as .socd (no mediaDataUrls)
  media/track.wav  # when session media was available
  README.txt       # open steps + conflict guidance
```

## Project file sketch

```json
{
  "project": {
    "schemaVersion": 2,
    "name": "Untitled Show",
    "settings": {
      "gridResolution": "1/4",
      "snapEnabled": true,
      "metronomeEnabled": false,
      "metronomeVolume": 0.5,
      "fps": "25",
      "tcAutoSelect": false,
      "tcMatchScope": "activeSetlist",
      "audioWhileChase": "chaseOnly",
      "songEndBehavior": "stop"
    },
    "departments": [],
    "songs": [
      {
        "id": "…",
        "name": "Opening Number",
        "media": { "id": "…", "name": "track.wav", "file": "track.wav", "durationSec": 600, "mimeType": "audio/wav" },
        "timing": {
          "bpm": 120,
          "tempoMap": [
            { "tAbs": 0, "bpm": 120, "curve": "ramp" },
            { "tAbs": 32, "bpm": 140 }
          ],
          "timeSignature": [4, 4],
          "downbeatOffsetSec": 0,
          "timelineZoom": 1
        },
        "timecode": { "tcStartSec": 7200 },
        "cues": [],
        "sections": [
          { "id": "…", "name": "Verse", "tStart": 0, "tEnd": 32, "color": "#3d8bfd" }
        ]
      }
    ],
    "setlists": [
      { "id": "…", "name": "Default Setlist", "items": [{ "itemId": "…", "songId": "…" }], "updatedAt": "…" }
    ],
    "activeSetlistId": "…",
    "activeSongId": "…"
  },
  "mediaDataUrls": { "<media.id>": "data:audio/wav;base64,... (web only, optional, ≤ 8 MiB each)" }
}
```

v1 files (single `cues` / `media` / `settings.bpm` at project level, optional `mediaDataUrl`) are migrated on load; the migration keeps every field and re-keys the embedded audio under the new media id.

Canonical cue time is **file-relative absolute seconds**. Show TC and musical **bar.beat** are derived views (fps + TC offset; tempo map + downbeat).

## License

UNLICENSED — private / proprietary until published.
