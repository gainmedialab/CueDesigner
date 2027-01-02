/**
 * In-app Help sections for alpha operators (match post–#32 UI).
 * Keep in sync with repo ALPHA.md / docs/alpha-testing.md for install/limits.
 */

export type HelpSectionId =
  | "overview"
  | "project"
  | "time"
  | "grid"
  | "tempo"
  | "sections"
  | "timecode"
  | "loop"
  | "osc"
  | "cues"
  | "show-mode"
  | "export"
  | "shortcuts"
  | "alpha";

export type HelpSection = {
  id: HelpSectionId;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

export const HELP_SECTIONS: HelpSection[] = [
  {
    id: "overview",
    title: "Overview",
    paragraphs: [
      "ShowCueDesigner is a timecode-controlled live-show cue programmer. Import show audio, place cues on department tracks, snap to a BPM grid, chase or generate LTC/MTC on desktop, and export cue lists to desks and firing systems.",
      "Planning and export only. This software does not arm, enable, or fire pyrotechnic or SFX hardware.",
    ],
    bullets: [
      "Primary transport: Play · clock · scrub · Next countdown · Cue at playhead",
      "File menu owns New / Open / Import Audio / Save / Save As… / Share / Export (native on Electron)",
      "Window menu: Timecode…, Audio I/O…, MIDI I/O…, grandMA3 Sync…, Eos I/O…, MagicQ Follow…, Hog Go…, Avolites Go…, Art-Net / sACN…, Raw UDP / TCP…, Companion Remote…, Tempo / Sections tracks, Cue Library…, OSC Log…",
      "Help menu: this panel, Keyboard Shortcuts…, Alpha testing notes",
      "Transport chips: Loop / Grid / OSC Wing / Companion live-ops drawers only",
      "Right column tabs: Inspector / Cues / Library",
    ],
  },
  {
    id: "project",
    title: "Project · Open / Save / Share",
    paragraphs: [
      "Everything stays on the machine — no upload. Use File (or the in-app File menu on web / Windows).",
    ],
    bullets: [
      "New — empty show; clears session media",
      "Import Audio… — File menu + primary Import audio chrome button (WAV / AIFF / MP3 and browser-decodable formats)",
      "Songs — a .socd holds many songs; the Song Switcher (‹ 02/N · Title ▾ ›, left of Play) steps through the setlist and offers New song / Rename / Open Setlist Panel…",
      "Setlist — Window → Setlist… (⌘/Ctrl+Shift+L on desktop) selects the Setlist tab in the left column (next to Departments, like Inspector / Cues / Library on the right): drag to reorder, × removes a song from the setlist only, All Songs tab is the project pool (“Delete from project…” with confirm, only there), header dropdown = named setlists (recall / duplicate / rename / delete / New / Save Current Order As…)",
      "Export — Songs scope: Active Song, Active Setlist or All Project Songs (one zip, a folder per song + SETLIST_INDEX.txt)",
      "Save — .socd; desktop keeps each song’s audio in the sibling <ShowName>_Media folder; web embeds tracks ≤ 8 MiB (others stay in IndexedDB for same-profile reopen)",
      "Open — restores songs + cues; desktop reads audio from the Media folder as you switch songs (older single-song .socd / .cueproj.json files still open)",
      "Share… — portable .socd.zip with project.json + media + README (USB / NAS / Drive; legacy .cueproj.zip still opens)",
      "Open Shared… — opens the zip; defaults to Show Mode",
      "Import Tempo MIDI… — File menu; builds / replaces the tempo map from Logic/Cubase MIDI",
      "Handoff: one show master; do not edit the same cloud-synced file from two machines at once",
    ],
  },
  {
    id: "time",
    title: "Abs · TC · Mus",
    paragraphs: [
      "Transport Abs / TC / Mus switches the clock, timeline ruler, cue list, and inspector together. Canonical storage is always file-relative absolute seconds (tAbs).",
    ],
    bullets: [
      "Absolute — mm:ss.mmm file-relative",
      "Show TC — HH:MM:SS:FF (;FF when drop-frame) from project FPS + TC offset",
      "Musical — bar.beat(.sub) from tempo map, time signature, and downbeat",
      "Editing in any mode writes back to absolute time",
    ],
  },
  {
    id: "grid",
    title: "Grid · Snap · Click · Follow",
    paragraphs: [
      "Open the Grid drawer from the transport chip. Default row: Snap / Magnetic / Click / Vol / Follow / BPM. Timing ▾ nests time signature, downbeat, FPS, and TC offset. Timeline zoom sits at the bottom-right of the arrange area.",
    ],
    bullets: [
      "Snap — Bar / Beat / 1/4 / 1/8 / 1/16 / 1/32; Magnetic snap toggles place/drag magnet (S)",
      "Click — metronome on the beat grid while playing (C); Vol sets level",
      "Follow (F) — keeps the playhead in view when zoomed in",
      "Zoom — − / slider / + at the timeline bottom-right, or G / H; Ctrl/⌘ + wheel zooms to cursor",
      "BPM stays on the Grid default row; Timing ▾ holds sig / downbeat / FPS / TC offset (Show Mode locks edits)",
      "Window → Sections Track — Arrangement-style named ranges under the ruler",
      "Window → Tempo Track — Cubase-style tempo lane (Jump/Ramp)",
      "Hold Alt / Option while placing or during a normal drag to bypass snap",
    ],
  },
  {
    id: "tempo",
    title: "Tempo track",
    paragraphs: [
      "Window → Tempo Track shows the Cubase-style tempo lane under the ruler. Different timestamps = ramp; same timestamp = jump. Edit Jump/Ramp on the lane; + playhead inserts at the playhead.",
    ],
    bullets: [
      "Grid, snap, musical position, and Click follow jump holds and linear BPM ramps",
      "While dragging a tempo point, a live BPM readout follows the point",
      "First point stays on the downbeat; Show Mode locks tempo edits",
      "Import Tempo MIDI… (File) for Logic/Cubase maps",
      "No dense Grid point list — the lane is the primary editor",
    ],
  },
  {
    id: "sections",
    title: "Sections track",
    paragraphs: [
      "Window → Sections Track toggles an Arrangement-style lane for named song ranges — same family as the Tempo track. Sections persist in the project file.",
    ],
    bullets: [
      "Drag on the lane to draw a range, or + at playhead; edge handles resize",
      "Rename inline in the Inspector tab Sections list — click/focus the name field (shortcuts like C/N are suppressed while typing)",
      "Pick a color per section in the list — blocks and list use that color",
      "Click a section row (outside the name field) to jump the playhead to that start",
      "Copy section cues… — paste cues from one section into another for departments with Place on checked only, keeping offsets from the source start; optional “Selected cues only”; new cues get the next per-department numbers (same scheme as place / Copy to…)",
      "Cue list leads with the per-department number (same as the timeline badge); show-order #ordinal is secondary",
      "Alt/⌥-drag selected cues to copy them with relative spacing; plain multi-drag moves the selection together",
      "Show Mode locks section edits",
    ],
  },
  {
    id: "timecode",
    title: "Timecode window (Sync / Gen)",
    paragraphs: [
      "Window → Timecode… (⌘/Ctrl+T) opens the floating panel. Sync chooses the show clock; Generate is independent outgoing TC.",
    ],
    bullets: [
      "Sync Internal — file clock; Play / Space / scrub work",
      "Sync LTC / MTC / Art-Net / sACN — chase-only; Play/Space disabled; Locked / Freewheel / FPS≠ on the chip",
      "Freewheel — set how many seconds the clock keeps running after incoming timecode is lost (default 2, up to 3600, 0 = off). Cues keep firing while it runs. The transport strip shows the time left, and Stop Freewheel ends it. If you stop the source on purpose, the clock runs on for this time too",
      "Forward jump — if incoming LTC, MTC, Art-Net or sACN jumps ahead inside a song, cues between the old time and the new time are skipped and never fire. The cue at the landing time fires if the clock lands on it. A normal one-frame advance still fires every cue it passes. The same skip applies when the signal returns from freewheel at a new position. The status line and OSC log name the skipped cues",
      "Lock error — the panel compares each incoming frame with a steady clock and shows error, jitter, peak, drift, missing frames, dropouts and jumps. Needs the desktop app",
      "Correct incoming timecode — off by default. Smooths jitter, ignores stray frames and freewheels at the measured speed. It never moves a frame by more than Limit (default 50 ms), and pauses with a reason when the signal is too uneven, off speed, or at the wrong FPS. Needs the desktop app. All of these are saved on this computer, not in the show file",
      "Gen LTC out / MTC out / Art-Net out / sACN out — Arm / Disarm. Output stays off until Arm. While Internal plays, or while chase is locked or freewheeling, armed output sends the show clock. When freewheel ends, output stops",
      "Prefer a dedicated TC path — never route LTC into FOH",
      "Mic / MIDI permissions required for device pickers",
      "Song Timecode Map — per song Start TC (e.g. 02:00:00:00), derived or explicit End, optional pre-roll; overlaps are flagged. Auto-space 1 h lays slots out at 01:00:00:00, 02:00:00:00…",
      "TC auto-select — with LTC/MTC locked, the song follows incoming timecode after 3 stable frames (default scope: active setlist). Joining mid-song never burst-fires earlier cues",
      "Hold Current Song stops following TC; Resume TC Auto re-enables it. A manual song switch while chasing also holds",
      "Window → Audio I/O… — desktop slots for LTC in, LTC out, Play out, and optional Play in. Unset slots keep the existing single-device path. Machine defaults live in app prefs; project overrides travel with the .socd and fall back to this machine when a saved device is missing",
      "Per-path latency (ms) compensates LTC chase and playback timing. It is not sample-accurate multi-device sync",
      "Sample-rate lock — the panel warns when assigned paths report different known rates. Lock every interface to the same sample rate before the show",
      "Device switches lock in Show Mode and while the show is playing, chasing timecode, or generate-armed. Latency trim stays available",
      "Sync-critical shows should prefer one interface or a macOS Aggregate Device. ShowCueDesigner does not provide sample-accurate multi-device sync",
      "Web: independent LTC / playback devices need the desktop app. Chromium setSinkId is not a four-slot split and is not desktop parity",
      "Window → MIDI I/O… — library MIDI / MSC ports and project targets. MTC chase and generate stay in this Timecode panel",
      "Window → Art-Net / sACN… — Art-Net TimeCode and ETC sACN 0xD5 destinations. Chase and generate pickers stay in this Timecode panel. Thin DMX send: one universe, one trigger channel, Art-Net / sACN DMX start code 0x00 / USB Enttec-class. Web: Network timecode needs the desktop app. DMX send needs the desktop app",
    ],
  },
  {
    id: "loop",
    title: "Rehearsal Loop",
    paragraphs: [
      "Loop drawer (Internal Sync only — chase does not wrap file audio).",
    ],
    bullets: [
      "I / O — set In (A) / Out (B) at the playhead",
      "L — arm loop (wrap B→A while playing)",
      "Pause loop — pause captures play-start → pause as A–B and arms",
      "Clear — clears points and disarms",
      "Countdown to next cue in the transport row; scope All depts / Active / Place on",
    ],
  },
  {
    id: "osc",
    title: "OSC (desktop)",
    paragraphs: [
      "OSC Wing and Companion are separate transport chips (not nested). Web keeps prefs for parity but Listen/Send stay off (no UDP in the browser — see Help).",
    ],
    bullets: [
      "OSC Wing → Desk: Behringer Wing Target / Wing IP / UDP port (default 2223) / Dry-run",
      "OSC drawer → Library: personal OSC and MIDI actions (desktop userData / web localStorage); Targets: project UDP destinations saved in the .socd; Export/Import .socdlib; Import… also loads generic JSON (`kind: osc-library-import`) or CSV columns id, name, address, args, category, notes (`source: imported`, stable ids); Import Wing pack loads the in-app Wing catalog into the library (recall on any project; point a Target at Wing IP:2223)",
      "Companion chip → Listen, Port, Record from GO, path, Send, Host, Out, Desk GO",
      "OSC log ▾ lives under OSC Wing (collapsed by default; Window → OSC Log… opens it)",
      "Cue Inspector → Library action: attach a personal OSC / MIDI / DMX / raw or Wing pack action + target; pack params (channel, mute, …); Armed flag (absent = armed); Break link freezes a detached snapshot. Department rows have OSC on/off for library fire",
      "Library OSC arm: cue disarmed or department OSC off skips that library fire only (OSC, MIDI, DMX, and raw). Wing console fire is unchanged. Show Mode still locks programming edits; armed library OSC still fires, and cue/department arm stays editable as a safety operate control",
      "MIDI actions: note on/off, control change, program change, generic channel message, MSC Go, MSC Load. Window → MIDI I/O… lists ports and project MIDI targets. Desktop enumerates ports and sends. Web: MIDI send needs the desktop app",
      "Window → grandMA3 Sync… — bind SCD cues to a sequence and Timecode pool, then push create/move/label Timecode events over OSC. Does not reorder Sequence cues. A cue number grandMA3 cannot use, such as 5A, is skipped. Show-lock blocks live directory rewrite until unlocked. Optional Lua watcher is uncertified. Web: Live MA3 sync needs the desktop app. File → Export still writes the grandMA3 macro. Not a certified live desk link — SCD owns timing; the desk owns looks",
      "Window → Eos I/O… — bind one department (Lighting by default) of the active song to an Eos cue list; other departments are never fired, followed or pushed. Fire /eos/cue/list/cue/fire on playhead, follow desk /eos/out/active/cue as display only, and push labels/notes via /eos/set/cue. A cue number Eos cannot use, such as 5A, is skipped. The cue map warns when two cues share one Eos cue number. A failed send is shown in the panel. Does not Record looks, set levels, create cues, or set fade times. Show-lock blocks push until unlocked. Dry-run default. Web: Live Eos send needs the desktop app. File → Export still writes Eos USITT ASCII. Not a certified live desk link",
      "Window → MagicQ Follow… — shows the MagicQ playback fader and last cue the desk reports, as display only. It never moves the playhead or changes cue times. MagicQ feedback has no cue numbers, so add the listed macro to each desk cue you want reported. Desk cues match one department (Lighting by default). Dry-run default. Web: Live MagicQ I/O needs the desktop app. Cue times still go through File → Export MagicQ and timecode. Not a certified live desk link",
      "Window → Hog Go… / Avolites Go… — runs one department’s cues (Lighting by default) on Hog by OSC, or on Avolites Titan by its WebAPI. Go on playhead is off and Dry-run is on until you change them. A failed Go stays in the panel and the status bar until you clear it. Cue numbers on the desk must match. Web: live Go needs the desktop app. Cue lists still go through File → Export. Not a certified live desk link",
      "Window → Art-Net / sACN… — Art-Net TimeCode in/out (UDP 6454) and ETC sACN timecode (UDP 5568, start code 0xD5). Standard sACN has no timecode of its own. Desktop sends and receives. Web: Network timecode needs the desktop app. Thin DMX send is one universe and one trigger channel over Art-Net, sACN DMX (start code 0x00), or USB Open DMX / DMX USB Pro. Cue library DMX actions use Pulse / Hold / Clear. Web can program destinations and cue actions. DMX send needs the desktop app",
      "OSC drawer → Targets: Probe checks desktop UDP send. OSC targets often do not reply — Send OK means the datagram left this machine. Unreachable shows the last error. Web has no UDP probe",
      "Cue Inspector → Console: Wing pack searchable multi-action list; Advanced OSC ▾ shows paths",
      "Cue library (Window → Cue Library…): save a selected cue’s console actions + fields to a personal device library; search and insert at playhead or apply actions onto the selection",
      "Raw actions (advanced): exact text or hex bytes, up to 1400, for devices that OSC, MIDI and DMX do not cover. Create one in OSC drawer → Library → New raw action…, then choose its target in the cue Inspector. Window → Raw UDP / TCP… holds the project targets (UDP or TCP, host, port, Dry-run on by default). A failed send stays in the footer until you clear it. Web: raw UDP / TCP send needs the desktop app. Not a certified live device link; do not use it to arm or fire pyro or SFX",
      "Window → Companion Remote… — Bitfocus Companion buttons play, pause, stop, return to start and change songs. Off every time the app opens; choose Start Listening. By default it accepts only this computer. For Companion on another computer, enter that computer’s IP address. In Companion, add Generic: OSC with UDP port 9010 and use “Send message without arguments”; the panel lists the paths. It cannot place, edit, arm or disarm cues. Armed cues, department OSC and Dry-run apply as with the Play button, also in Show Mode. Web: Companion Remote needs the desktop app",
      "Playhead cross fires Wing console + library OSC + library MIDI + library DMX + library raw together (multi-dept same tick); continue + log on send failure",
      "In (Companion chip): /cuedesigner/record, /cue/record, /go (when Record from GO), /record/free, transport play/pause/stop/toggle",
      "Out Companion Desk GO: /cuedesigner/desk/go when Send is enabled (separate from Wing target)",
      "macOS: allow ShowCueDesigner outbound UDP in Firewall; on Sequoia+ Allow Local Network when prompted (Help → Request Local Network Access… / OSC Wing drawer). EHOSTUNREACH while Terminal ping works = privacy deny — enable ShowCueDesigner, not CueDesigner",
      "Show Mode still blocks record/edits; Wing console fire and armed library OSC / MIDI / DMX / raw still run",
      "No pyro arm/fire OSC paths — planning/export safety copy unchanged",
    ],
  },
  {
    id: "cues",
    title: "Departments & cues",
    paragraphs: [
      "Seeded departments (Pyro/SFX, Lighting, Audio, Cameras) plus add / rename / recolour / delete. The pencil on each row renames and recolours that department inline; + Department adds a new one. Per-department cue numbers are primary; global ordinal is show-order index.",
    ],
    bullets: [
      "N / Cue at playhead — one cue per checked Place on department",
      "Double-click a track to place; drag to move (Show Mode blocks); multi-drag moves the selection together",
      "Alt/⌥-drag — copy selected cue(s), keeping relative spacing",
      "Copy to… — duplicate selected cue(s) onto other departments",
      "Copy track cues… (Departments panel) — copy every cue from one department track onto another at the same times; new per-dept numbers. Distinct from Copy section cues…",
      "Save to library… — personal cue templates (console actions + label/note/fields) on this device; browse via Library tab / Window → Cue Library…",
      "⌘/Ctrl-click multi-select",
      "Planning-only safety line stays in the footer (Export dialog carries the long pyro copy)",
    ],
  },
  {
    id: "show-mode",
    title: "Show Mode",
    paragraphs: [
      "Floor / SM / desk: lock destructive programming while transport and operate tools stay live.",
    ],
    bullets: [
      "Blocks create/move/delete cues, dept edits, BPM/grid/FPS/TC edits, New, Import audio",
      "Still allowed: transport, Follow, zoom, time mode, Timecode, Loop, Click, Save / Share / Export, Open",
      "Audio device switches stay locked in Show Mode; exit Show Mode to change LTC / playback devices",
      "Toggle Edit Mode / Show Mode in the top bar; exit asks for confirm",
      "Open Shared defaults to Show Mode",
    ],
  },
  {
    id: "export",
    title: "Export + pyro notice",
    paragraphs: [
      "File → Export… (or ⌘/Ctrl+E). One-way cue lists — live desk GO is OSC, not export.",
    ],
    bullets: [
      "MagicQ CSV, grandMA3 macro/TC, grandMA2 TC CSV, Eos ASCII, Hog 4, Avolites, SFX/Finale, FireOne, Generic CSV/TAB",
      "Live grandMA3 Timecode-event sync lives in Window → grandMA3 Sync… (not Export). Export remains the one-shot macro.",
      "Live Eos OSC fire/follow lives in Window → Eos I/O… (not Export). Export remains the one-shot USITT ASCII cue list.",
      "MagicQ desk reports live in Window → MagicQ Follow… (not Export). Export remains the MagicQ cue timing path.",
      "Live Hog and Avolites Go lives in Window → Hog Go… / Avolites Go… (not Export). Export remains the cue list path.",
      "Multi-format select downloads a zip; pyro/SFX formats require first-time acknowledgement",
      "Prefire / module / pin are planning data for the firing system",
      "Locked copy: Planning and export only — does not arm, enable, or fire hardware",
    ],
  },
  {
    id: "shortcuts",
    title: "Keyboard shortcuts",
    paragraphs: [
      "Open Help → Keyboard Shortcuts… or press ? for the live list with your remaps. Customize… persists in local prefs; Reset to Defaults restores factory bindings.",
    ],
    bullets: [
      "Space Play/pause · F Follow · G/H Zoom · S Snap · J Home · C Click · N Cue · I/O/L Loop · ? Help",
      "File: ⌘/Ctrl+N/O/S/E · Shift variants for Open Shared / Share · ⌘/Ctrl+T Timecode · ⌘/Ctrl+Shift+L Setlist (desktop)",
      "Desktop claims bare letters in the shell (no double-toggle)",
      "Ignored while typing in inputs",
    ],
  },
  {
    id: "alpha",
    title: "Alpha install & limits",
    paragraphs: [
      "macOS alpha packages are unsigned and not notarized. Build with npm run package:mac on a Mac; share the DMG or zip under packages/electron/release/.",
      "Full tester notes: ALPHA.md (repo root) and docs/alpha-testing.md.",
    ],
    bullets: [
      "Install: open DMG → drag to Applications → right-click Open (or xattr -cr once)",
      "Known limits: no auto-update; web has no UDP OSC; TC needs real/virtual devices; licensing not in alpha",
      "Audio: sync-critical shows should prefer one interface or a macOS Aggregate Device. Web setSinkId is not desktop multi-device I/O",
      "Report bugs with macOS version, app version (About), repro steps, Sync mode, Show Mode on/off",
    ],
  },
];

export function helpSectionById(id: HelpSectionId): HelpSection {
  return HELP_SECTIONS.find((s) => s.id === id) ?? HELP_SECTIONS[0]!;
}
