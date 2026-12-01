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
      "Trailing chips: Timecode · Sections · Loop · Grid · OSC",
      "File menu owns New / Open / Save / Share / Export (native on Electron)",
      "Help menu: this panel, Keyboard Shortcuts…, Alpha testing notes",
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
      "Import audio — WAV / AIFF / MP3 (and browser-decodable formats); primary Import audio button",
      "Save — .socd; media ≤ 8 MiB embeds as mediaDataUrl; larger files stay in IndexedDB for same-profile reopen",
      "Open — restores cues + embedded or cached media (legacy .cueproj.json still opens); desktop Open also loads same-folder sibling audio when referenced by name",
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
      "Open the Grid drawer from the transport chip. Two compact rows: Snap / Magnetic / Click / Vol / Follow, then BPM / time signature / downbeat / FPS / TC offset. Timeline zoom sits at the bottom-right of the arrange area.",
    ],
    bullets: [
      "Snap — Bar / Beat / 1/4 / 1/8 / 1/16 / 1/32; Magnetic snap toggles place/drag magnet (S)",
      "Click — metronome on the beat grid while playing (C); Vol sets level",
      "Follow (F) — keeps the playhead in view when zoomed in",
      "Zoom — − / slider / + at the timeline bottom-right, or G / H; Ctrl/⌘ + wheel zooms to cursor",
      "BPM, time signature, downbeat, FPS, TC offset — always visible in the Grid drawer (Show Mode locks edits)",
      "Sections chip (transport row) — Arrangement-style named ranges under the ruler",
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
      "The Sections chip (transport row) toggles an Arrangement-style lane for named song ranges — same family as the Tempo track. Sections persist in the project file.",
    ],
    bullets: [
      "Drag on the lane to draw a range, or + at playhead; edge handles resize",
      "Rename inline in the Inspector Sections list — click/focus the name field (shortcuts like C/N are suppressed while typing)",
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
      "Window → Timecode… (⌘/Ctrl+T) or the Timecode chip opens the floating panel. Sync chooses the show clock; Generate is independent outgoing TC.",
    ],
    bullets: [
      "Sync Internal — file clock; Play / Space / scrub work",
      "Sync LTC / MTC — chase-only; Play/Space disabled; Locked / Freewheel / FPS≠ on the chip",
      "Gen LTC out / MTC out — Arm / Disarm; emits only while Internal plays and Armed",
      "Prefer a dedicated TC path — never route LTC into FOH",
      "Mic / MIDI permissions required for device pickers",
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
      "OSC drawer: Companion-ready UDP on the desktop Electron app, plus a project-level Behringer Wing desk target for timeline console cues. Web keeps prefs for parity but Listen/Send stay off (no UDP in the browser).",
    ],
    bullets: [
      "Desk → Behringer Wing: set Wing IP + UDP port (default 2223); Dry-run logs encoded OSC without sending",
      "Cue Inspector → Console: searchable multi-action list with nested category chips (channels, buses, FX, show, …); summary like Wing · Snap 12 + 2 more; Advanced shows OSC paths",
      "Cue library (Window → Cue Library…): save a selected cue’s console actions + fields to a personal device library; search and insert at playhead or apply actions onto the selection",
      "Playhead cross fires actions in order; continue + log on send failure",
      "In (Companion): /cuedesigner/record, /cue/record, /go (when Record from GO), /record/free, transport play/pause/stop/toggle",
      "Out Companion Desk GO: /cuedesigner/desk/go when Send is enabled (separate from Wing target)",
      "macOS: allow ShowCueDesigner outbound UDP in Firewall when talking to a real Wing",
      "Show Mode still blocks record/edits; console fire still runs",
      "No pyro arm/fire OSC paths — planning/export safety copy unchanged",
    ],
  },
  {
    id: "cues",
    title: "Departments & cues",
    paragraphs: [
      "Seeded departments (Pyro/SFX, Lighting, Audio, Cameras) plus add / rename / recolour / delete. Per-department cue numbers are primary; global ordinal is show-order index.",
    ],
    bullets: [
      "N / Cue at playhead — one cue per checked Place on department",
      "Double-click a track to place; drag to move (Show Mode blocks); multi-drag moves the selection together",
      "Alt/⌥-drag — copy selected cue(s), keeping relative spacing",
      "Copy to… — duplicate selected cue(s) onto other departments",
      "Copy track cues… (Departments panel) — copy every cue from one department track onto another at the same times; new per-dept numbers. Distinct from Copy section cues…",
      "Save to library… / Library… — personal cue templates (console actions + label/note/fields) stored on this device, not in the .socd file",
      "⌘/Ctrl-click multi-select",
      "Pyro/SFX department shows planning-only safety copy",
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
      "File: ⌘/Ctrl+N/O/S/E · Shift variants for Open Shared / Share · ⌘/Ctrl+T Timecode",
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
      "Report bugs with macOS version, app version (About), repro steps, Sync mode, Show Mode on/off",
    ],
  },
];

export function helpSectionById(id: HelpSectionId): HelpSection {
  return HELP_SECTIONS.find((s) => s.id === id) ?? HELP_SECTIONS[0]!;
}
