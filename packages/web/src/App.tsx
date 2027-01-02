import {
  SongTcSelector,
  autoSpaceSongStarts,
  clearSlotStartOverride,
  setSlotStartTc,
  setSongTcEnd,
  setSongTcPreRoll,
  setSongTcStart,
  setSongTcTrigger,
  setTcPrefs,
  songTcIssues,
  songTcWindows,
  type SongTcWindow,
  type TcMatchScope,
  type TcMatch,
  activeSlotIndex,
  getActiveSetlist,
  addDepartment,
  applyLibraryEntryToCue,
  addSong,
  addSongToSetlist,
  applyProjectView,
  createNamedSetlist,
  deleteSetlist,
  deleteSong,
  duplicateSetlist,
  moveSetlistItem,
  removeSetlistItem,
  renameSetlist,
  saveSetlistAs,
  setActiveSetlist,
  ensureMediaFileNames,
  getActiveSong,
  getSong,
  mediaFolderNameForProject,
  projectViewForSong,
  renameSong,
  setActiveSong,
  setlistSlots,
  songSwitcherLabel,
  captureCueToLibrary,
  clampBpm,
  clampTimelineZoom,
  copyAllCuesBetweenDepartments,
  copyCuesBetweenSections,
  copyCuesToDepartments,
  updateSection as updateProjectSection,
  countdownDeptScopeLabel,
  countdownToCueSec,
  createCue,
  createId,
  applyGenerateLatencySec,
  applyInputLatencySec,
  applyOutputLatencySec,
  AUDIO_IO_SLOTS,
  audioIoDeviceSwitchLock,
  audioIoSampleRateWarnings,
  clampAudioIoLatencyMs,
  normalizeAudioIoProjectOverrides,
  resolveAudioIo,
  type AudioIoMachinePrefs,
  type AudioIoSlotId,
  createProject,
  draftCueFromLibraryEntry,
  chaseAdvanceIsForwardJump,
  chaseJumpSkipLogLine,
  chaseJumpSlackSec,
  chaseLandingWindowSec,
  cuesInSection,
  frameRateInfo,
  planChaseCrossing,
  COUNTDOWN_DEPT_SCOPES,
  deleteCue,
  deleteDepartment,
  deleteCuesForDepartment,
  buildSharePackage,
  deserializeProject,
  duplicateCuesWithDelta,
  emptySyncStatus,
  emptyTcChaseView,
  findNextCue,
  formatAbsoluteTime,
  formatFreewheelTime,
  normalizeTcChasePrefs,
  formatCountdownAbs,
  formatMusicalPosition,
  formatTime,
  formatTimecode,
  FRAME_RATE_LABELS,
  GRID_RESOLUTIONS,
  gridLineTimes,
  gridResolutionLabel,
  importTempoMapFromMidi,
  isValidLoopRegion,
  lanePercentToTime,
  loopRegionFromPause,
  loopWrapTarget,
  moveCue,
  musicalRulerMarkTimes,
  nextDeptCueNumber,
  normalizeDeptCueNumber,
  normalizeLoopPoints,
  parseSharePackage,
  parseTime,
  parseTimecode,
  placeCue,
  placeCuesOnDepartments,
  projectDownloadBlob,
  renameDepartment,
  recolorDepartment,
  recomputeOrdinals,
  rehearsalLoopModeLabel,
  REHEARSAL_LOOP_MODES,
  resolveSharedOpenEditMode,
  rulerMarkTimes,
  setProjectMedia,
  SHOW_MODE_BANNER,
  SHOW_MODE_EXIT_CONFIRM,
  canMutateShow,
  showModeBlockedStatus,
  snapToGrid,
  SYNC_CLOCK_SOURCES,
  isChaseClockSource,
  OSC_PATHS,
  WING_OSC_DEFAULT_PORT,
  clampOscPort,
  companionRemoteBlock,
  parseCompanionRemotePacket,
  decodeOscPacket,
  deskPackForTargetKind,
  encodeOscMessage,
  formatOscMessagePreview,
  normalizeConsoleTarget,
  oscCompanionHelpText,
  planConsoleFiresForCrossing,
  encodeOscLibraryDevicePackAction,
  planLibraryOscFiresForCrossing,
  planLibraryMidiFiresForCrossing,
  listLibraryOscSkipsForCrossing,
  libraryOscSkipLogLine,
  createMidiTarget,
  resolveMidiOutputPort,
  MIDI_LIBRARY_SEND_WEB,
  updateMidiTargets,
  updateMa3Binding,
  defaultMa3Binding,
  normalizeMa3Binding,
  updateEosBinding,
  defaultEosBinding,
  normalizeEosBinding,
  bindEosCues,
  planEosCuePush,
  planEosFiresForCrossing,
  canRewriteEosDirectory,
  parseEosFollowOsc,
  matchEosFollowToBinding,
  formatEosFollowStatus,
  eosFireSkipReason,
  eosCueFireMessage,
  eosFireSkipLogLine,
  EOS_SYNC_WEB,
  EOS_SHOW_LOCK_BLOCKED,
  updateMagicqBinding,
  normalizeMagicqBinding,
  resolveMagicqDepartment,
  magicqCueRows,
  matchMagicqCue,
  magicqFeedbackRequest,
  magicqRequestBlock,
  describeMagicqSend,
  parseMagicqFollowOsc,
  applyMagicqFollow,
  formatMagicqFollow,
  type MagicqBinding,
  DESK_GO_KINDS,
  DESK_GO_PROFILES,
  deskGoRows,
  deskGoSkipText,
  describeDeskGo,
  hogGoMessage,
  normalizeDeskGoBindings,
  planDeskGoForCrossing,
  planNextDeskGo,
  resolveBoundDepartment,
  updateDeskGoBinding,
  type DeskGoBinding,
  type DeskGoKind,
  type DeskGoPlan,
  type DeskGoResult,
  type MagicqFollowState,
  type MagicqSendOutcome,
  updateNetworkIoBinding,
  defaultNetworkIoBinding,
  normalizeNetworkIoBinding,
  NETWORK_TIMECODE_WEB,
  encodeArtNetDmx,
  encodeSacnDmx,
  encodeOpenDmxFrame,
  encodeEnttecProDmx,
  dmxTriggerSlots,
  dmxOutputLabel,
  sacnMulticastAddress,
  ARTNET_UDP_PORT,
  SACN_UDP_PORT,
  DMX_SEND_WEB,
  planLibraryDmxFiresForCrossing,
  planLibraryRawFiresForCrossing,
  describeRawSend,
  updateRawTargets,
  type RawLibraryFirePlan,
  type RawSendOutcome,
  type RawTarget,
  bindMa3Cues,
  planMa3TimecodeOsc,
  canRewriteMa3Directory,
  parseMa3WatchOsc,
  applyMa3WatchEventToCue,
  ma3WatcherLuaSource,
  MA3_SYNC_WEB,
  MA3_SHOW_LOCK_BLOCKED,
  type EosBinding,
  type EosFollowMessage,
  resolveEosDepartment,
  EOS_DEPARTMENT_MISSING,
  describeOscSend,
  mergeOscSendReports,
  type OscSendReport,
  type OscSendStatus,
  type EosFirePlan,
  cueOscArmOnlyChange,
  departmentLibraryOscArmed,
  setDepartmentOscArmed,
  oscTargetHealthFromProbe,
  oscTargetHealthFromSend,
  webOscTargetHealth,
  showModeAllowsLibraryOscFire,
  canArmLibraryOsc,
  removeLibraryEntry,
  renameLibraryEntry,
  resolveOscAddress,
  summarizeCueConsole,
  tempoMapFromSettings,
  updateConsoleTarget,
  updateOscTargets,
  upsertLibraryEntry,
  TIME_DISPLAY_MODES,
  timeDisplayModeLabel,
  timeFieldLabel,
  timeInputPlaceholder,
  timeToLanePercent,
  touchProject,
  updateCue,
  updateSettings,
  type AppEditMode,
  type ApplyLibraryMode,
  type ConsoleTarget,
  type CountdownDeptScope,
  type Cue,
  type CueLibraryEntry,
  type CueLibraryStore,
  type FrameRateLabel,
  type GridResolution,
  type MidiPortInfo,
  type MidiTarget,
  type Ma3Binding,
  type Ma3CueBinding,
  type OscLibrary,
  type OscMessage,
  type OscTransportCommand,
  type OscTarget,
  type OscTargetHealth,
  type MediaRef,
  type Project,
  type ProjectView,
  type Song,
  type RehearsalLoopMode,
  type ShowModeLockedAction,
  type SyncClockSource,
  type SyncStatusSnapshot,
  type TcChasePrefs,
  type TcChaseView,
  type TimeDisplayMode,
  generateOutputRunning,
  generatePhaseLabel,
  PYRO_SAFETY_COPY,
  PYRO_SAFETY_FOOTER,
  syncLockChipLabel,
} from "@cuedesigner/core";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { flushSync } from "react-dom";
import {
  Metronome,
  drawWaveform,
  estimateDownbeatOffsetSec,
  loadAudioFile,
  loadWaveformData,
  type WaveformData,
} from "./audio";
import {
  bridgedLetterBindings,
  formatBindingLabel,
  loadShortcutBindings,
  matchTransportShortcut,
  resetShortcutBindings,
  saveShortcutBindings,
  type ShortcutAction,
  type ShortcutBindings,
} from "./shortcuts";
import type { HelpSectionId } from "./helpContent";
import {
  MEDIA_EMBED_MAX_BYTES,
  blobToDataUrl,
  dataUrlToBlob,
  MEDIA_EMBED_TOTAL_MAX_BYTES,
  deleteProjectMedia,
  deleteSongMedia,
  formatBytes,
  getSongMedia,
  putSongMedia,
} from "./mediaStore";
import {
  loadTempoTrackVisible,
  saveTempoTrackVisible,
} from "./tempoTrackPrefs";
import {
  loadSectionsTrackVisible,
  saveSectionsTrackVisible,
} from "./sectionsTrackPrefs";
import {
  loadCueLibrary,
  saveCueLibrary,
} from "./cueLibraryPrefs";
import {
  loadOscLibrary,
  loadOscLibrarySync,
  saveOscLibrary,
} from "./oscLibraryPrefs";
import { OscLibraryInspector } from "./OscLibraryInspector";
import { OscLibraryManager } from "./OscLibraryManager";

/** Deferred UI — keeps the cold-start JS chunk lean until panels open. */
type SongMediaMeta = { name: string; mimeType: string };

/** Audio bundled inside the opened file, decoded lazily per song. */
type MediaSources = {
  embedded?: Record<string, string>;
  shared?: Record<
    string,
    { bytes: Uint8Array; name: string; mimeType: string }
  >;
};

/** Older remote commands are dropped, not run late. */
const COMPANION_REMOTE_MAX_DELAY_MS = 1000;

const ShortcutSettings = lazy(() =>
  import("./ShortcutSettings").then((m) => ({ default: m.ShortcutSettings })),
);
const CueLibraryPanel = lazy(() =>
  import("./CueLibraryPanel").then((m) => ({ default: m.CueLibraryPanel })),
);
const HelpPanel = lazy(() =>
  import("./HelpPanel").then((m) => ({ default: m.HelpPanel })),
);
const ExportDialog = lazy(() =>
  import("./ExportDialog").then((m) => ({ default: m.ExportDialog })),
);
const TempoTrack = lazy(() =>
  import("./TempoTrack").then((m) => ({ default: m.TempoTrack })),
);
const SectionsTrack = lazy(() =>
  import("./SectionsTrack").then((m) => ({ default: m.SectionsTrack })),
);
import { ConsoleCueInspector } from "./ConsoleCueInspector";
import { AudioIoPanel } from "./AudioIoPanel";
import { MidiIoPanel } from "./MidiIoPanel";
import { Ma3SyncPanel } from "./Ma3SyncPanel";
import { EosIoPanel } from "./EosIoPanel";
import { MagicqFollowPanel } from "./MagicqFollowPanel";
import { DeskGoPanel, type DeskGoStatus } from "./DeskGoPanel";
import { NetworkIoPanel } from "./NetworkIoPanel";
import { RawIoPanel } from "./RawIoPanel";
import {
  CompanionRemotePanel,
  type CompanionRemoteLine,
} from "./CompanionRemotePanel";
import {
  loadCompanionRemotePrefs,
  saveCompanionRemotePrefs,
  type CompanionRemotePrefs,
} from "./companionRemotePrefs";
import {
  hasNetworkTimecodeUdp,
  hasUsbDmxSerial,
  networkSessionCid,
  uint8ToBase64,
} from "./networkIo";
import { listLibraryMidiPorts, sendLibraryMidiBytes } from "./midiSend";
import { probeResolvedAudioIoSampleRates } from "./audioIoSampleRate";
import {
  loadAudioIoPrefs,
  loadAudioIoPrefsSync,
  saveAudioIoPrefs,
} from "./audioIoPrefs";
import SetlistPanel from "./SetlistPanel";
import { TimecodeChaseSettings } from "./TimecodeChaseSettings";
import { loadTcChasePrefs, saveTcChasePrefs } from "./tcChasePrefs";
import {
  base64ToUint8Array,
  loadOscPrefs,
  saveOscPrefs,
  uint8ArrayToBase64,
  type OscPrefs,
} from "./oscPrefs";
import {
  TC_SEEK_DRIFT_SEC,
  TimecodeSync,
  type TimecodeFrameEvent,
  type LtcAudioDeviceInfo,
  type MidiInputInfo,
} from "./timecodeSync";
import {
  GENERATE_FLAVOURS,
  GenerateController,
  LtcGenerator,
  MtcGenerator,
  emptyGenerateStatus,
  type GenerateFlavour,
  type GenerateStatusSnapshot,
  type LtcOutputDeviceInfo,
  type MidiOutputInfo,
} from "./timecodeGenerate";
import { buildZipBlob, downloadBlob, readZipEntries } from "./zipDownload";
import {
  devicePickerEmptyLabel,
  hasOscUdp,
  hasOscTargetProbe,
  supportsAudioOutputSinkId,
} from "./platformCaps";

const ACCEPT_AUDIO = ".wav,.aiff,.aif,.mp3,.m4a,.ogg,audio/*";
const ACCEPT_MIDI = ".mid,.midi,audio/midi,audio/x-midi,application/x-midi";
/** Dense MIDI imports stay collapsed in Grid — Tempo Track is the primary editor. */
/** Matches `.track` label column / ruler gutter width. */
const TRACK_LABEL_W = 100;
const ZOOM_STEP = 1.25;
/** Keep playhead this fraction into the visible lane while following. */
const FOLLOW_VIEW_FRAC = 0.35;
/** Throttle waveform scroll-left React sync while following (~8 Hz). */
const FOLLOW_WAVE_SYNC_MS = 120;

/** Snap unless Alt/Option is held, or project snap is disabled. */
function applySnap(
  t: number,
  settings: ProjectView["settings"],
  bypass: boolean,
): number {
  if (bypass || !settings.snapEnabled) return Math.max(0, t);
  return snapToGrid(t, settings);
}

function sameTempoMap(
  a: ProjectView["settings"]["tempoMap"],
  b: ProjectView["settings"]["tempoMap"],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i]!;
    const right = b[i]!;
    if (Math.abs(left.tAbs - right.tAbs) > 1e-6) return false;
    if (left.bpm !== right.bpm) return false;
  }
  return true;
}

/**
 * ShowCueDesigner root UI — kept as one component on purpose.
 * Handlers close over many refs/clocks; prefer banners over risky extraction.
 *
 * Search these section markers:
 *   State · Refs · Effects (invariants / audio+sync / RAF)
 *   Timeline (zoom/follow/waveform) · Transport+shortcuts · Project I/O
 *   Cues+library · OSC/console fire · JSX chrome/workspace
 */
/** Session audio cache budget for pre-warmed (not yet opened) songs. */
const MEDIA_WARM_BUDGET_BYTES = 256 * 1024 * 1024;

type TcLiveState =
  | { kind: "idle" }
  | { kind: "in"; slot: number; name: string }
  | { kind: "preroll"; slot: number; name: string; secs: number }
  | { kind: "pending"; slot: number; name: string }
  | { kind: "gap" };

function tcStripText(
  live: TcLiveState,
  held: boolean,
  heldLabel: string,
  lock: string,
): string {
  if (held) return `Holding ${heldLabel} — incoming TC will not switch songs`;
  if (lock !== "locked" && lock !== "freewheel") return "Waiting for timecode lock";
  switch (live.kind) {
    case "in":
      return `Following TC → ${String(live.slot).padStart(2, "0")} ${live.name}`;
    case "preroll":
      return `Pre-roll ${live.secs.toFixed(1)}s → ${String(live.slot).padStart(2, "0")} ${live.name}`;
    case "pending":
      return `Switching to ${String(live.slot).padStart(2, "0")} ${live.name}…`;
    case "gap":
      return "No song at this TC — staying on current song";
    default:
      return "Following TC";
  }
}

function DeptRowEditIcon({ done }: { done: boolean }) {
  if (done) {
    return (
      <svg
        className="dept-edit-icon"
        viewBox="0 0 16 16"
        width="13"
        height="13"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M3.2 8.4 6.3 11.5 12.8 4.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      className="dept-edit-icon"
      viewBox="0 0 16 16"
      width="13"
      height="13"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M11.03 1.47a1.75 1.75 0 0 1 2.47 2.47l-.6.6-2.47-2.47.6-.6ZM9.22 3.28 2.4 10.1a1 1 0 0 0-.26.45l-.7 2.45a.5.5 0 0 0 .61.62l2.45-.7a1 1 0 0 0 .45-.26l6.82-6.82-2.55-2.56Z"
      />
    </svg>
  );
}

const NO_SEND_STATUS: DeskGoStatus = { last: null, failure: null };

const NO_DESK_GO_STATUS: Record<DeskGoKind, DeskGoStatus> = {
  hog: NO_SEND_STATUS,
  avolites: NO_SEND_STATUS,
};

export function App() {
  // ── State ──────────────────────────────────────────────────────────
  /**
   * Document = every song + setlists. `project` is the flat single-song view of
   * the active song (what cue/grid/export/fire code reads); `setProject` edits
   * that view and writes it back onto the active song.
   */
  const [doc, setDoc] = useState<Project>(() => createProject("Untitled Show"));
  const docRef = useRef(doc);
  docRef.current = doc;
  const project = useMemo(() => projectViewForSong(doc), [doc]);
  const setProject = useCallback(
    (next: ProjectView | ((prev: ProjectView) => ProjectView)) => {
      setDoc((d) => {
        const view = projectViewForSong(d);
        const edited = typeof next === "function" ? next(view) : next;
        const out = applyProjectView(d, edited);
        docRef.current = out;
        return out;
      });
    },
    [],
  );
  const [activeDeptId, setActiveDeptId] = useState<string>("");
  /**
   * Departments that receive Cue-at-playhead (placeCue shortcut).
   * Active department stays in the set when clicked; checkboxes add/remove others.
   */
  const [placeDeptIds, setPlaceDeptIds] = useState<string[]>([]);
  /** Multi-select: last id is the inspector primary. */
  const [selectedCueIds, setSelectedCueIds] = useState<string[]>([]);
  const selectedCueId = selectedCueIds[selectedCueIds.length - 1] ?? null;
  /** Department targets for Copy to… (other depts only). */
  const [copyTargetDeptIds, setCopyTargetDeptIds] = useState<string[]>([]);
  const [copyPanelOpen, setCopyPanelOpen] = useState(false);
  /** Copy all cues from one department track onto another (not section copy). */
  const [trackCopyPanelOpen, setTrackCopyPanelOpen] = useState(false);
  const [trackCopySourceId, setTrackCopySourceId] = useState<string>("");
  const [trackCopyTargetId, setTrackCopyTargetId] = useState<string>("");
  /** Copy cues from one section into another (relative offsets). */
  const [sectionCopySourceId, setSectionCopySourceId] = useState<string>("");
  const [sectionCopyTargetId, setSectionCopyTargetId] = useState<string>("");
  const [sectionCopyPanelOpen, setSectionCopyPanelOpen] = useState(false);
  /**
   * Opt-in: limit section copy to the current cue selection.
   * Default off so a leftover single-cue selection (common after placing on
   * Lighting / Audio / …) does not silently copy only that one cue.
   */
  const [sectionCopySelectedOnly, setSectionCopySelectedOnly] =
    useState(false);
  /** Selected Arrangement section (lane + inspector list). */
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    null,
  );
  /** Local draft while editing section name in Inspector (null = show committed). */
  const [sectionNameDraft, setSectionNameDraft] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [waveform, setWaveform] = useState<WaveformData | null>(null);
  const [status, setStatus] = useState("New project — import audio to begin.");
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptColor, setNewDeptColor] = useState("#5b8def");
  /** Progressive disclosure — add-department form (calm default). */
  const [deptAdminOpen, setDeptAdminOpen] = useState(false);
  /** Inline rename/recolor for one department row (not the add form). */
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptNameDraft, setDeptNameDraft] = useState("");
  const editingDeptIdRef = useRef<string | null>(null);
  const deptNameDraftRef = useRef("");
  editingDeptIdRef.current = editingDeptId;
  deptNameDraftRef.current = deptNameDraft;
  /** Session UI preference — storage stays absolute seconds. */
  const [timeMode, setTimeMode] = useState<TimeDisplayMode>("absolute");
  /**
   * Right column tabs — Inspector / Cues / Library share one surface
   * (stops Sections empty + inspector + list stacking).
   */
  const [rightRailTab, setRightRailTab] = useState<
    "inspector" | "cues" | "library"
  >("cues");
  /** Grid Timing ▾ — sig / downbeat / FPS / TC offset (BPM stays on default row). */
  const [gridTimingOpen, setGridTimingOpen] = useState(false);
  /** OSC log collapsed by default (progressive disclosure). */
  const [oscLogOpen, setOscLogOpen] = useState(false);
  const [inspectorTimeDraft, setInspectorTimeDraft] = useState<string | null>(
    null,
  );
  const [tcOffsetDraft, setTcOffsetDraft] = useState<string | null>(null);
  const [tcHold, setTcHold] = useState(false);
  const tcHoldRef = useRef(false);
  tcHoldRef.current = tcHold;
  const [tcLive, setTcLive] = useState<TcLiveState>({ kind: "idle" });
  const tcLiveKeyRef = useRef("");
  const tcSelectorRef = useRef(new SongTcSelector());
  const tcEntryRef = useRef<{ showSec: number } | null>(null);
  const tcWindowsCacheRef = useRef<{
    doc: Project;
    windows: SongTcWindow[];
  } | null>(null);
  const tcFrameHandlerRef = useRef<(ev: TimecodeFrameEvent) => void>(() => {});
  const [tcMapDraft, setTcMapDraft] = useState<{ key: string; value: string } | null>(null);
  /** Local BPM field text while editing — null means show committed project BPM. */
  const [bpmDraft, setBpmDraft] = useState<string | null>(null);
  /** Scrollport scrollLeft — drives viewport waveform redraw. */
  const [timelineScrollLeft, setTimelineScrollLeft] = useState(0);
  /** User Follow preference — only the checkbox toggles this (latches across play/pause). */
  const [followPlayhead, setFollowPlayhead] = useState(true);
  /** Temporary pause after manual scroll; cleared on Play or re-checking Follow. */
  const [followSuspended, setFollowSuspended] = useState(false);
  /** Export dialog open — suspends transport shortcuts while open; transport/Click unchanged. */
  const [exportOpen, setExportOpen] = useState(false);
  /** Session clock source — Internal keeps HTMLMediaElement transport untouched. */
  const [syncSource, setSyncSource] = useState<SyncClockSource>("internal");
  const [syncStatus, setSyncStatus] = useState<SyncStatusSnapshot>(() =>
    emptySyncStatus("internal"),
  );
  /** Freewheel countdown and lock-error readings for the same status. */
  const [tcChaseView, setTcChaseView] = useState<TcChaseView>(emptyTcChaseView);
  /** Freewheel length and correction — this computer only, never in the project. */
  const [tcChasePrefs, setTcChasePrefs] = useState(loadTcChasePrefs);
  /** LTC input route — session only (devices are ephemeral). */
  const [ltcDevices, setLtcDevices] = useState<LtcAudioDeviceInfo[]>([]);
  const [ltcDeviceId, setLtcDeviceId] = useState<string>("");
  const [ltcChannelIndex, setLtcChannelIndex] = useState(0);
  const [ltcDevicesLoading, setLtcDevicesLoading] = useState(false);
  /** MTC MIDI input — session only. */
  const [midiInputs, setMidiInputs] = useState<MidiInputInfo[]>([]);
  const [midiInputId, setMidiInputId] = useState<string>("");
  const [midiInputsLoading, setMidiInputsLoading] = useState(false);
  /** Outgoing TC generate — independent of Sync chase; session only. */
  const [generateFlavour, setGenerateFlavour] =
    useState<GenerateFlavour>("ltc");
  const [generateArmed, setGenerateArmed] = useState(false);
  const [generateStatus, setGenerateStatus] = useState<GenerateStatusSnapshot>(
    () => emptyGenerateStatus("ltc"),
  );
  const [ltcOutDevices, setLtcOutDevices] = useState<LtcOutputDeviceInfo[]>([]);
  const [ltcOutDeviceId, setLtcOutDeviceId] = useState<string>("");
  const [ltcOutChannelIndex, setLtcOutChannelIndex] = useState(0);
  const [ltcOutDevicesLoading, setLtcOutDevicesLoading] = useState(false);
  /** MTC MIDI output — session only (ports are ephemeral). */
  const [midiOutputs, setMidiOutputs] = useState<MidiOutputInfo[]>([]);
  const [midiOutputId, setMidiOutputId] = useState<string>("");
  const [midiOutputsLoading, setMidiOutputsLoading] = useState(false);
  /** Operator-facing reasons when Sync/Gen device pickers are empty / blocked. */
  const [ltcDevicesIssue, setLtcDevicesIssue] = useState<string | null>(null);
  const [audioIoInputsReady, setAudioIoInputsReady] = useState(false);
  const [audioIoOutputsReady, setAudioIoOutputsReady] = useState(false);
  const [midiInputsIssue, setMidiInputsIssue] = useState<string | null>(null);
  const [ltcOutDevicesIssue, setLtcOutDevicesIssue] = useState<string | null>(
    null,
  );
  const [midiOutputsIssue, setMidiOutputsIssue] = useState<string | null>(null);
  /** UDP OSC is Electron-only; prefs still apply on web. */
  const oscUdpAvailable = hasOscUdp();
  const oscTargetProbeAvailable = hasOscTargetProbe();
  const [oscTargetHealth, setOscTargetHealth] = useState<
    Record<string, OscTargetHealth>
  >({});
  /** Session rehearsal loop — not persisted in the project file. */
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [loopMode, setLoopMode] = useState<RehearsalLoopMode>("ab");
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  /** Next-cue countdown department filter (All / Active / Place on). */
  const [countdownScope, setCountdownScope] =
    useState<CountdownDeptScope>("all");
  /**
   * Session Show Mode — locks destructive edits (cues/depts/BPM/grid/import).
   * Open shared enters Show Mode by default (honor preferShowMode flag).
   */
  const [editMode, setEditMode] = useState<AppEditMode>("edit");
  const editsLocked = editMode === "show";
  /**
   * Shell drawers — Loop / Grid / OSC Wing / Companion collapse by default so
   * the transport + Next countdown stay primary. Exclusive: one open at a time.
   * Sync / Gen live in the Timecode panel (Window → Timecode…).
   */
  const [shellDrawer, setShellDrawer] = useState<
    null | "loop" | "grid" | "osc" | "companion"
  >(null);
  /** Floating Timecode panel — Sync chase + Gen out (not a chrome drawer). */
  const [timecodePanelOpen, setTimecodePanelOpen] = useState(false);
  /** Which Timecode section to emphasize when opened from a chip. */
  const [timecodeFocus, setTimecodeFocus] = useState<"sync" | "generate">(
    "sync",
  );
  /** Window → Audio I/O… — four-slot desktop routing. */
  const [audioIoPanelOpen, setAudioIoPanelOpen] = useState(false);
  /** Window → MIDI I/O… — library MIDI / MSC ports and targets. */
  const [midiIoPanelOpen, setMidiIoPanelOpen] = useState(false);
  /** Window → grandMA3 Sync… — Timecode-event bind / push / show-lock. */
  const [ma3SyncPanelOpen, setMa3SyncPanelOpen] = useState(false);
  /** Window → Eos I/O… — OSC fire / follow + limited cue push. */
  const [eosIoPanelOpen, setEosIoPanelOpen] = useState(false);
  /** Window → MagicQ Follow… — display-only desk reports. */
  const [magicqPanelOpen, setMagicqPanelOpen] = useState(false);
  /** Window → Hog Go… / Avolites Go… — which desk's panel is open. */
  const [deskGoPanel, setDeskGoPanel] = useState<DeskGoKind | null>(null);
  /** Window → Art-Net / sACN… — network timecode destinations + thin DMX. */
  const [networkIoPanelOpen, setNetworkIoPanelOpen] = useState(false);
  /** Window → Raw UDP / TCP… — targets for library raw actions. */
  const [rawIoPanelOpen, setRawIoPanelOpen] = useState(false);
  const [rawSendStatus, setRawSendStatus] =
    useState<DeskGoStatus>(NO_SEND_STATUS);
  /** Window → Companion Remote… — settings are per machine, never the project. */
  const [companionRemoteOpen, setCompanionRemoteOpen] = useState(false);
  const [companionRemotePrefs, setCompanionRemotePrefs] = useState(
    loadCompanionRemotePrefs,
  );
  const [companionRemoteListening, setCompanionRemoteListening] =
    useState(false);
  const [companionRemoteError, setCompanionRemoteError] = useState<
    string | null
  >(null);
  const [companionRemoteLast, setCompanionRemoteLast] =
    useState<CompanionRemoteLine | null>(null);
  const [companionRemoteIgnored, setCompanionRemoteIgnored] =
    useState<CompanionRemoteLine | null>(null);
  const companionRemoteEventRef = useRef<
    (event: CueDesktopCompanionRemoteEvent) => void
  >(() => undefined);
  const [networkDmxStatus, setNetworkDmxStatus] = useState<string | null>(null);
  const networkDmxSeqRef = useRef(0);
  const [usbDmxPorts, setUsbDmxPorts] = useState<
    { path: string; label: string }[]
  >([]);
  const [usbDmxPortsIssue, setUsbDmxPortsIssue] = useState<string | null>(null);
  /** C4 — armed show refuses live directory rewrite until unlocked. */
  const [ma3ShowLocked, setMa3ShowLocked] = useState(false);
  const ma3ShowLockedRef = useRef(ma3ShowLocked);
  ma3ShowLockedRef.current = ma3ShowLocked;
  const [ma3LastPush, setMa3LastPush] = useState<OscSendStatus | null>(null);
  const [ma3WatcherStatus, setMa3WatcherStatus] = useState<string | null>(null);
  /** C5 — armed show refuses Eos label/notes push until unlocked. */
  const [eosShowLocked, setEosShowLocked] = useState(false);
  const eosShowLockedRef = useRef(eosShowLocked);
  eosShowLockedRef.current = eosShowLocked;
  const [eosLastPush, setEosLastPush] = useState<OscSendStatus | null>(null);
  const [eosLastFire, setEosLastFire] = useState<OscSendStatus | null>(null);
  const [eosDeskCue, setEosDeskCue] = useState<EosFollowMessage | null>(null);
  const [deskGoStatus, setDeskGoStatus] = useState<
    Record<DeskGoKind, DeskGoStatus>
  >(NO_DESK_GO_STATUS);
  const [magicqFollow, setMagicqFollow] = useState<MagicqFollowState>({});
  const magicqFollowRef = useRef<MagicqFollowState>(magicqFollow);
  const magicqFlushRef = useRef<number | null>(null);
  const [magicqLastRequest, setMagicqLastRequest] = useState<{
    kind: MagicqSendOutcome["kind"];
    text: string;
    at: number;
  } | null>(null);
  const ma3LastBindingsRef = useRef<Ma3CueBinding[]>([]);
  const [libraryMidiInputs, setLibraryMidiInputs] = useState<MidiPortInfo[]>(
    [],
  );
  const [libraryMidiOutputs, setLibraryMidiOutputs] = useState<MidiPortInfo[]>(
    [],
  );
  const [libraryMidiPortsLoading, setLibraryMidiPortsLoading] = useState(false);
  const [libraryMidiPortsIssue, setLibraryMidiPortsIssue] = useState<
    string | null
  >(null);
  const libraryMidiOutputsRef = useRef(libraryMidiOutputs);
  libraryMidiOutputsRef.current = libraryMidiOutputs;
  const [audioIoMachine, setAudioIoMachine] = useState<AudioIoMachinePrefs>(
    () => loadAudioIoPrefsSync(),
  );
  const audioIoMachineRef = useRef(audioIoMachine);
  audioIoMachineRef.current = audioIoMachine;
  const audioIoLatencyRef = useRef({
    ltcInMs: 0,
    ltcOutMs: 0,
    playOutMs: 0,
    playInMs: 0,
  });
  const playInStreamRef = useRef<MediaStream | null>(null);
  const playOutBoundRef = useRef<string>("");
  const [audioIoSampleRates, setAudioIoSampleRates] = useState<
    Partial<Record<AudioIoSlotId, number | null>>
  >({});
  const [audioIoSampleRateBusy, setAudioIoSampleRateBusy] = useState(false);
  const audioIoSwitchStateRef = useRef({
    showMode: false,
    playing: false,
    generateArmed: false,
    chaseActive: false,
  });
  /** Live OSC desk GO / record — prefs persist; UDP listen is desktop-only. */
  const [oscPrefs, setOscPrefs] = useState<OscPrefs>(() => loadOscPrefs());
  const [oscListening, setOscListening] = useState(false);
  const [oscListenError, setOscListenError] = useState<string | null>(null);
  const [oscLastEvent, setOscLastEvent] = useState<string | null>(null);
  /** Outbound Wing / desk dry-run + send log (newest first). */
  const [oscDryRunLog, setOscDryRunLog] = useState<string[]>([]);
  /** Advanced visual tempo lane — hidden by default; persisted per device. */
  const [tempoTrackVisible, setTempoTrackVisible] = useState<boolean>(() =>
    loadTempoTrackVisible(),
  );
  /** Arrangement-style Sections lane — hidden by default; persisted per device. */
  const [sectionsTrackVisible, setSectionsTrackVisible] = useState<boolean>(
    () => loadSectionsTrackVisible(),
  );
  /** Keyboard shortcut popover (? / Help → Keyboard Shortcuts…). */
  const [helpOpen, setHelpOpen] = useState(false);
  /** Customize shortcuts panel (progressive disclosure from shortcuts popover). */
  const [shortcutSettingsOpen, setShortcutSettingsOpen] = useState(false);
  /** Personal cue template library (project-agnostic localStorage). */
  const [cueLibrary, setCueLibrary] = useState<CueLibraryStore>(() =>
    loadCueLibrary(),
  );
  const [cueLibraryOpen, setCueLibraryOpen] = useState(false);
  /** Personal OSC action library (userData on desktop; localStorage on web). */
  const [oscLibrary, setOscLibrary] = useState<OscLibrary>(() =>
    loadOscLibrarySync(),
  );
  const [oscLibrarySource, setOscLibrarySource] = useState<
    "userdata" | "localStorage"
  >("localStorage");
  const oscLibraryRef = useRef(oscLibrary);
  oscLibraryRef.current = oscLibrary;
  /** Inline save-name draft when capturing the selected cue. */
  const [librarySaveDraft, setLibrarySaveDraft] = useState<string | null>(null);
  /** Full operator Help panel (Help → ShowCueDesigner Help…). */
  const [docsHelpOpen, setDocsHelpOpen] = useState(false);
  const [helpSectionId, setHelpSectionId] =
    useState<HelpSectionId>("overview");
  /** Durable app prefs — remapped keys survive reopen (localStorage). */
  const [shortcutBindings, setShortcutBindings] = useState<ShortcutBindings>(
    () => loadShortcutBindings(),
  );
  // ── Refs / session helpers (menus, drawers, desktop shell) ─────────
  const helpPopoverRef = useRef<HTMLDivElement | null>(null);
  const shortcutBindingsRef = useRef(shortcutBindings);
  shortcutBindingsRef.current = shortcutBindings;
  /** In-app File menu — web always; Windows/Linux desktop as backup; hide on macOS. */
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement | null>(null);
  /** In-app Window menu — web / Win-Linux backup; Timecode… lives here (not File). */
  const [windowMenuOpen, setWindowMenuOpen] = useState(false);
  const windowMenuRef = useRef<HTMLDivElement | null>(null);
  const songMenuRef = useRef<HTMLDivElement | null>(null);
  const [songMenuOpen, setSongMenuOpen] = useState(false);
  /** Left column tabs — Departments / Setlist (mirrors the right rail pattern). */
  const [leftRailTab, setLeftRailTab] = useState<"departments" | "setlist">(
    "departments",
  );
  const [songRenameDraft, setSongRenameDraft] = useState<string | null>(null);
  /** In-app Help menu — web / Win-Linux backup; native Help on macOS Electron. */
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const helpMenuRef = useRef<HTMLDivElement | null>(null);
  const isDesktopShell = Boolean(
    window.cueDesktop?.isDesktop ?? window.cueDesktop,
  );
  const desktopPlatform = window.cueDesktop?.platform;
  /** macOS Electron: system menu bar only. Web + Win/Linux: show topbar File. */
  const showInAppFileMenu = desktopPlatform !== "darwin";
  /** Accelerator glyph for the in-app File menu (native macOS menu is separate). */
  const fileAccelIsMeta =
    desktopPlatform === "darwin" ||
    (desktopPlatform == null &&
      /Mac|iPhone|iPad/i.test(
        `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`,
      ));
  const fileAccel = (key: string, shift = false) =>
    fileAccelIsMeta
      ? shift
        ? `⇧⌘${key}`
        : `⌘${key}`
      : shift
        ? `Ctrl+Shift+${key}`
        : `Ctrl+${key}`;
  const shellDrawerRef = useRef(shellDrawer);
  shellDrawerRef.current = shellDrawer;
  const helpOpenRef = useRef(helpOpen);
  helpOpenRef.current = helpOpen;
  const docsHelpOpenRef = useRef(docsHelpOpen);
  docsHelpOpenRef.current = docsHelpOpen;
  const shortcutSettingsOpenRef = useRef(shortcutSettingsOpen);
  shortcutSettingsOpenRef.current = shortcutSettingsOpen;
  const cueLibraryOpenRef = useRef(cueLibraryOpen);
  cueLibraryOpenRef.current = cueLibraryOpen;
  const fileMenuOpenRef = useRef(fileMenuOpen);
  fileMenuOpenRef.current = fileMenuOpen;
  const windowMenuOpenRef = useRef(windowMenuOpen);
  windowMenuOpenRef.current = windowMenuOpen;
  const helpMenuOpenRef = useRef(helpMenuOpen);
  helpMenuOpenRef.current = helpMenuOpen;
  const timecodePanelOpenRef = useRef(timecodePanelOpen);
  timecodePanelOpenRef.current = timecodePanelOpen;
  const audioIoPanelOpenRef = useRef(audioIoPanelOpen);
  audioIoPanelOpenRef.current = audioIoPanelOpen;
  const midiIoPanelOpenRef = useRef(midiIoPanelOpen);
  midiIoPanelOpenRef.current = midiIoPanelOpen;
  const ma3SyncPanelOpenRef = useRef(ma3SyncPanelOpen);
  ma3SyncPanelOpenRef.current = ma3SyncPanelOpen;
  const eosIoPanelOpenRef = useRef(eosIoPanelOpen);
  eosIoPanelOpenRef.current = eosIoPanelOpen;
  const magicqPanelOpenRef = useRef(magicqPanelOpen);
  magicqPanelOpenRef.current = magicqPanelOpen;
  const deskGoPanelRef = useRef(deskGoPanel);
  deskGoPanelRef.current = deskGoPanel;
  const networkIoPanelOpenRef = useRef(networkIoPanelOpen);
  networkIoPanelOpenRef.current = networkIoPanelOpen;
  const rawIoPanelOpenRef = useRef(rawIoPanelOpen);
  rawIoPanelOpenRef.current = rawIoPanelOpen;
  const companionRemoteOpenRef = useRef(companionRemoteOpen);
  companionRemoteOpenRef.current = companionRemoteOpen;
  /** Same visibility rule as File — native Window menu on macOS Electron. */
  const showInAppWindowMenu = showInAppFileMenu;
  /**
   * Always show in-app Help (including macOS desktop). System Help can fail to
   * appear in packaged Electron builds; topbar Help is the reliable fallback.
   */
  const showInAppHelpMenu = true;

  const openTimecodePanel = useCallback((focus: "sync" | "generate" = "sync") => {
    setTimecodeFocus(focus);
    setTimecodePanelOpen(true);
    setMidiIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setEosIoPanelOpen(false);
    setMagicqPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Audio I/O… — LTC / playback device slots (desktop). */
  const openAudioIoFromMenu = useCallback(() => {
    setAudioIoPanelOpen(true);
    setMidiIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setEosIoPanelOpen(false);
    setMagicqPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → MIDI I/O… — library MIDI ports (desktop send). */
  const openMidiIoFromMenu = useCallback(() => {
    setMidiIoPanelOpen(true);
    setAudioIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setEosIoPanelOpen(false);
    setMagicqPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Art-Net / sACN… — network timecode + thin DMX. */
  const openNetworkIoFromMenu = useCallback(() => {
    setNetworkIoPanelOpen(true);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    void refreshUsbDmxPorts();
    setMa3SyncPanelOpen(false);
    setEosIoPanelOpen(false);
    setMagicqPanelOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → grandMA3 Sync… — Timecode-event bind / push. */
  const openMa3SyncFromMenu = useCallback(() => {
    setMa3SyncPanelOpen(true);
    setEosIoPanelOpen(false);
    setMagicqPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → MagicQ Follow… — display-only desk reports. */
  const openMagicqFromMenu = useCallback(() => {
    setMagicqPanelOpen(true);
    setEosIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Eos I/O… — fire / follow / limited cue push. */
  const openEosIoFromMenu = useCallback(() => {
    setEosIoPanelOpen(true);
    setMagicqPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setDeskGoPanel(null);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Hog Go… / Avolites Go… — live Go for one department. */
  const openDeskGoFromMenu = useCallback((kind: DeskGoKind) => {
    setDeskGoPanel(kind);
    setRawIoPanelOpen(false);
    setCompanionRemoteOpen(false);
    setMagicqPanelOpen(false);
    setEosIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Raw UDP / TCP… — targets for library raw actions. */
  const openRawIoFromMenu = useCallback(() => {
    setRawIoPanelOpen(true);
    setCompanionRemoteOpen(false);
    setDeskGoPanel(null);
    setMagicqPanelOpen(false);
    setEosIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Companion Remote… — transport-only OSC listener. */
  const openCompanionRemoteFromMenu = useCallback(() => {
    setCompanionRemoteOpen(true);
    setRawIoPanelOpen(false);
    setDeskGoPanel(null);
    setMagicqPanelOpen(false);
    setEosIoPanelOpen(false);
    setMa3SyncPanelOpen(false);
    setNetworkIoPanelOpen(false);
    setMidiIoPanelOpen(false);
    setAudioIoPanelOpen(false);
    setTimecodePanelOpen(false);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Tempo Track — show + focus the lane (toggle off when already open). */
  const openTempoTrackFromMenu = useCallback(() => {
    setTempoTrackVisible((prev) => {
      const next = !prev;
      saveTempoTrackVisible(next);
      setStatus(
        next
          ? "Tempo track shown — edit Jump/Ramp points under the ruler."
          : "Tempo track hidden.",
      );
      if (next) {
        queueMicrotask(() => {
          document
            .querySelector<HTMLElement>('[data-testid="tempo-track"]')
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      }
      return next;
    });
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setCueLibraryOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Cue Library… — personal templates (device-local). */
  const openCueLibraryFromMenu = useCallback(() => {
    setCueLibraryOpen(true);
    setRightRailTab("library");
    setLibrarySaveDraft(null);
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setShortcutSettingsOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → Setlist… — selects the Setlist tab in the left column. */
  const openSetlistFromMenu = useCallback(() => {
    setLeftRailTab("setlist");
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
    setSongMenuOpen(false);
  }, []);

  /** Window → Sections Track — same toggle pattern as Tempo Track. */
  const openSectionsTrackFromMenu = useCallback(() => {
    setSectionsTrackVisible((prev) => {
      const next = !prev;
      saveSectionsTrackVisible(next);
      setStatus(
        next
          ? "Sections track shown — draw named song ranges under the ruler."
          : "Sections track hidden.",
      );
      if (next) {
        queueMicrotask(() => {
          document
            .querySelector<HTMLElement>('[data-testid="sections-track"]')
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      }
      return next;
    });
    setShellDrawer(null);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setCueLibraryOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  /** Window → OSC Log… — open OSC Wing drawer with log expanded. */
  const openOscLogFromMenu = useCallback(() => {
    setShellDrawer("osc");
    setOscLogOpen(true);
    setHelpOpen(false);
    setDocsHelpOpen(false);
    setCueLibraryOpen(false);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  const openDocsHelp = useCallback((section: HelpSectionId = "overview") => {
    setHelpSectionId(section);
    setDocsHelpOpen(true);
    setHelpOpen(false);
    setShortcutSettingsOpen(false);
    setShellDrawer(null);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  const openShortcutsHelp = useCallback(() => {
    setHelpOpen(true);
    setShortcutSettingsOpen(false);
    setDocsHelpOpen(false);
    setShellDrawer(null);
    setFileMenuOpen(false);
    setWindowMenuOpen(false);
    setHelpMenuOpen(false);
  }, []);

  const shortcutLabel = useCallback(
    (action: ShortcutAction) => formatBindingLabel(shortcutBindings[action]),
    [shortcutBindings],
  );

  const applyShortcutBindings = useCallback((next: ShortcutBindings) => {
    setShortcutBindings(next);
    saveShortcutBindings(next);
    setStatus(
      `Shortcuts updated — ${formatBindingLabel(next.click)} Click · ${formatBindingLabel(next.placeCue)} cue`,
    );
  }, []);

  const resetShortcutsToDefaults = useCallback(() => {
    const next = resetShortcutBindings();
    setShortcutBindings(next);
    saveShortcutBindings(next);
    setStatus("Shortcuts reset to defaults.");
  }, []);

  // Persist remapped bare letters to Electron so macOS menu path claims them.
  useEffect(() => {
    window.cueDesktop?.setShortcutBindings?.(
      bridgedLetterBindings(shortcutBindings),
    );
  }, [shortcutBindings]);
  /** Filled after New/Open/Save handlers are defined; used by keydown + desktop IPC. */
  const runFileActionRef = useRef<(payload: CueDesktopFilePayload) => void>(
    () => undefined,
  );

  // ── Playback / sync / generate refs (RAF + device routes) ──────────
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const syncRef = useRef<TimecodeSync | null>(null);
  const generateRef = useRef<GenerateController | null>(null);
  /** Last show-clock running flag pushed to generate, so status ticks do not restart it. */
  const generateRunningRef = useRef(false);
  const playingRef = useRef(false);
  /** File-relative time generate should emit: chase clock when following, else the file. */
  const followedGenerateMediaSecRef = useRef((): number => 0);
  followedGenerateMediaSecRef.current = () => {
    const chase = syncRef.current?.sampleChase();
    if (chase) {
      return applyInputLatencySec(
        chase.tAbs,
        audioIoLatencyRef.current.ltcInMs,
      );
    }
    return audioRef.current?.currentTime ?? 0;
  };
  const syncGenerateOutputRef = useRef((): void => undefined);
  syncGenerateOutputRef.current = () => {
    const sync = syncRef.current;
    const running = generateOutputRunning(
      sync?.getSource() ?? "internal",
      playingRef.current,
      sync?.getStatus().lock ?? "unlocked",
    );
    if (generateRunningRef.current === running) return;
    generateRunningRef.current = running;
    generateRef.current?.setPlaying(running);
  };
  const projectClockRef = useRef({
    fps: project.settings.fps,
    showTcOffsetSec: project.settings.showTcOffsetSec,
  });
  projectClockRef.current = {
    fps: project.settings.fps,
    showTcOffsetSec: project.settings.showTcOffsetSec,
  };
  const ltcRouteRef = useRef({ deviceId: "", channelIndex: 0 });
  ltcRouteRef.current = { deviceId: ltcDeviceId, channelIndex: ltcChannelIndex };
  const effectiveTcChasePrefs = useMemo(
    () =>
      isDesktopShell
        ? tcChasePrefs
        : { ...tcChasePrefs, correctionEnabled: false },
    [isDesktopShell, tcChasePrefs],
  );
  const tcChasePrefsRef = useRef(effectiveTcChasePrefs);
  tcChasePrefsRef.current = effectiveTcChasePrefs;
  const patchTcChasePrefs = useCallback((patch: Partial<TcChasePrefs>) => {
    setTcChasePrefs((prev) => normalizeTcChasePrefs({ ...prev, ...patch }));
  }, []);
  useEffect(() => {
    saveTcChasePrefs(tcChasePrefs);
    syncRef.current?.refreshChasePrefs();
  }, [tcChasePrefs]);
  const midiRouteRef = useRef({ inputId: "" });
  midiRouteRef.current = { inputId: midiInputId };
  const ltcOutRouteRef = useRef({ deviceId: "", channelIndex: 0 });
  ltcOutRouteRef.current = {
    deviceId: ltcOutDeviceId,
    channelIndex: ltcOutChannelIndex,
  };
  const midiOutRouteRef = useRef({ outputId: "" });
  midiOutRouteRef.current = {
    outputId: midiOutputId,
  };
  const networkIoBindingRef = useRef(defaultNetworkIoBinding());
  const eosBindingRef = useRef(defaultEosBinding());
  const audioInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const sharePackageInputRef = useRef<HTMLInputElement>(null);
  const tempoMidiInputRef = useRef<HTMLInputElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  /** Mirrors timelineZoom for RAF follow / programmatic scroll (updated each render). */
  const zoomRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const dragCueIdRef = useRef<string | null>(null);
  const metronomeRef = useRef<Metronome | null>(null);
  /** After zoom, restore scroll so this time stays under cursorX in the scrollport. */
  const pendingZoomAnchorRef = useRef<{ t: number; cursorX: number } | null>(
    null,
  );
  /** Ignore programmatic scrollLeft when deciding to suspend follow. */
  const suppressScrollFollowPauseRef = useRef(false);
  const followPlayheadRef = useRef(followPlayhead);
  followPlayheadRef.current = followPlayhead;
  /** Latest media/chase time — RAF follow + zoom-around-playhead read this. */
  const currentTimeRef = useRef(0);
  currentTimeRef.current = currentTime;
  playingRef.current = playing;
  const durationRef = useRef(0);
  /** Where the current Internal play take started (for Pause → loop). */
  const playStartSecRef = useRef(0);
  const loopEnabledRef = useRef(loopEnabled);
  loopEnabledRef.current = loopEnabled;
  const loopARef = useRef(loopA);
  loopARef.current = loopA;
  const loopBRef = useRef(loopB);
  loopBRef.current = loopB;
  const editModeRef = useRef(editMode);
  editModeRef.current = editMode;
  const loopModeRef = useRef(loopMode);
  loopModeRef.current = loopMode;
  const lastWaveScrollSyncMsRef = useRef(0);
  /** Current session media bytes (for save embed + IndexedDB). */
  const mediaBlobRef = useRef<Blob | null>(null);
  const mediaMetaRef = useRef<{ name: string; mimeType: string } | null>(null);
  const mediaUrlRef = useRef<string | null>(null);
  /** Decoded audio per song media id for this session (switching is instant). */
  const mediaCacheRef = useRef(
    new Map<string, { blob: Blob; meta: SongMediaMeta }>(),
  );
  /** Embedded / packaged audio of the opened file, decoded lazily per song. */
  const mediaSourcesRef = useRef<MediaSources>({});
  /** Media ids known to exist in the project's Media folder (desktop). */
  const onDiskMediaRef = useRef(new Set<string>());
  const mediaLoadSeqRef = useRef(0);
  const [scrollPortW, setScrollPortW] = useState(0);

  const followActive = followPlayhead && !followSuspended;
  const followActiveRef = useRef(followActive);
  followActiveRef.current = followActive;
  /** True while the RAF clock is actively chasing scroll (play / TC lock). */
  const followTransportActiveRef = useRef(false);

  const setScrollLeftProgrammatic = useCallback((left: number) => {
    const el = timelineScrollRef.current;
    if (!el) return;
    suppressScrollFollowPauseRef.current = true;
    el.scrollLeft = left;
    setTimelineScrollLeft(el.scrollLeft);
    // While RAF follow owns the scrollport, keep suppress latched so deferred
    // scroll events cannot suspend follow. Otherwise clear after a double-rAF
    // (some engines fire scroll async after assignment).
    if (followTransportActiveRef.current) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!followTransportActiveRef.current) {
          suppressScrollFollowPauseRef.current = false;
        }
      });
    });
  }, []);

  /** Direct scrollLeft follow — no React state per frame (avoids waveform thrash). */
  const applyFollowScroll = useCallback((t: number, dur: number) => {
    if (!followActiveRef.current) return;
    const zoomNow = zoomRef.current;
    if (!(zoomNow > 1) || !(dur > 0)) return;
    const el = timelineScrollRef.current;
    if (!el) return;
    const laneW = Math.max(1, el.scrollWidth - TRACK_LABEL_W);
    const playheadLaneX = (timeToLanePercent(t, dur) / 100) * laneW;
    const viewLaneW = Math.max(1, el.clientWidth - TRACK_LABEL_W);
    const targetViewX = viewLaneW * FOLLOW_VIEW_FRAC;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const next = Math.max(
      0,
      Math.min(maxScroll, playheadLaneX - targetViewX),
    );
    if (Math.abs(el.scrollLeft - next) < 0.5) return;
    suppressScrollFollowPauseRef.current = true;
    el.scrollLeft = next;
    const now = performance.now();
    if (now - lastWaveScrollSyncMsRef.current > FOLLOW_WAVE_SYNC_MS) {
      lastWaveScrollSyncMsRef.current = now;
      setTimelineScrollLeft(el.scrollLeft);
    }
  }, []);

  // ── Effects: project invariants ────────────────────────────────────
  // Keep active department valid
  useEffect(() => {
    if (!project.departments.find((d) => d.id === activeDeptId)) {
      setActiveDeptId(project.departments[0]?.id ?? "");
    }
  }, [project.departments, activeDeptId]);

  // Place-at-playhead targets: prune deleted depts; seed from active when empty
  useEffect(() => {
    const valid = new Set(project.departments.map((d) => d.id));
    setPlaceDeptIds((prev) => {
      const pruned = prev.filter((id) => valid.has(id));
      if (pruned.length > 0) {
        return pruned.length === prev.length ? prev : pruned;
      }
      return activeDeptId && valid.has(activeDeptId) ? [activeDeptId] : [];
    });
  }, [project.departments, activeDeptId]);

  // Drop stale cue selection when cues are deleted
  useEffect(() => {
    const valid = new Set(project.cues.map((c) => c.id));
    setSelectedCueIds((prev) => {
      const next = prev.filter((id) => valid.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [project.cues]);

  // Close / prune Copy to… when selection or departments change
  useEffect(() => {
    const valid = new Set(project.departments.map((d) => d.id));
    setCopyTargetDeptIds((prev) => {
      const next = prev.filter((id) => valid.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [project.departments]);

  useEffect(() => {
    setCopyPanelOpen(false);
    setCopyTargetDeptIds([]);
  }, [selectedCueIds]);

  // Drop in-progress time drafts when the target or mode changes
  useEffect(() => {
    setInspectorTimeDraft(null);
  }, [selectedCueId, timeMode]);

  useEffect(() => {
    setTcOffsetDraft(null);
  }, [project.settings.fps, project.settings.showTcOffsetSec]);

  // ── Effects: audio element, metronome, LTC/MTC sync + generate ─────
  // Audio element + click metronome. Media uses native HTMLMediaElement (no MES).
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    const metronome = new Metronome();
    metronomeRef.current = metronome;
    metronome.setMediaTimeGetter(() => audioRef.current?.currentTime ?? 0);
    metronome.attachMediaElement(audio);
    const onEnded = () => {
      // A–B wrap prefers RAF; if media ends with loop armed, restart at A.
      if (
        loopEnabledRef.current &&
        isValidLoopRegion(loopARef.current, loopBRef.current)
      ) {
        const a = loopARef.current!;
        audio.currentTime = a;
        currentTimeRef.current = a;
        setCurrentTime(a);
        metronomeRef.current?.resync();
        generateRef.current?.resync();
        void audio.play().then(
          () => setPlaying(true),
          () => setPlaying(false),
        );
        return;
      }
      setPlaying(false);
    };
    const onSeeked = () => {
      metronomeRef.current?.resync();
      generateRef.current?.resync();
    };
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("seeked", onSeeked);

    const sync = new TimecodeSync({
      getProjectFps: () => projectClockRef.current.fps,
      getShowTcOffsetSec: () => projectClockRef.current.showTcOffsetSec,
      getMidiInputId: () => midiRouteRef.current.inputId || null,
      getLtcDeviceId: () => ltcRouteRef.current.deviceId || null,
      getLtcChannelIndex: () => ltcRouteRef.current.channelIndex,
      getNetworkBinding: () => networkIoBindingRef.current,
      getChasePrefs: () => tcChasePrefsRef.current,
      liveLock: isDesktopShell,
    });
    syncRef.current = sync;
    sync.onStatus((s, view) => {
      setSyncStatus(s);
      setTcChaseView(view);
      syncGenerateOutputRef.current();
    });
    sync.onFrame((ev) => tcFrameHandlerRef.current(ev));

    const generate = new GenerateController({
      ltc: {
        getProjectFps: () => projectClockRef.current.fps,
        getShowTcOffsetSec: () => projectClockRef.current.showTcOffsetSec,
        getMediaTime: () =>
          applyGenerateLatencySec(
            followedGenerateMediaSecRef.current(),
            audioIoLatencyRef.current.ltcOutMs,
          ),
        getOutputDeviceId: () => ltcOutRouteRef.current.deviceId || null,
        getOutputChannelIndex: () => ltcOutRouteRef.current.channelIndex,
      },
      mtc: {
        getProjectFps: () => projectClockRef.current.fps,
        getShowTcOffsetSec: () => projectClockRef.current.showTcOffsetSec,
        getMediaTime: () => followedGenerateMediaSecRef.current(),
        getMidiOutputId: () => midiOutRouteRef.current.outputId || null,
      },
      network: {
        getProjectFps: () => projectClockRef.current.fps,
        getShowTcOffsetSec: () => projectClockRef.current.showTcOffsetSec,
        getMediaTime: () => followedGenerateMediaSecRef.current(),
        getBinding: () => networkIoBindingRef.current,
      },
    });
    generateRef.current = generate;
    generate.onStatus((s) => setGenerateStatus(s));

    return () => {
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("seeked", onSeeked);
      audioRef.current = null;
      metronome.dispose();
      metronomeRef.current = null;
      sync.dispose();
      syncRef.current = null;
      generate.dispose();
      generateRef.current = null;
    };
  }, []);

  const refreshLtcDevices = useCallback(async () => {
    setLtcDevicesLoading(true);
    try {
      const { devices, issue } =
        await TimecodeSync.listLtcAudioDevicesDetailed();
      setLtcDevices(devices);
      setLtcDevicesIssue(issue);
      if (issue && devices.length === 0) setStatus(issue);
      const prevId = ltcRouteRef.current.deviceId;
      const resolvedIn = resolveAudioIo(
        audioIoMachineRef.current,
        docRef.current.audioIo,
        {
          inputs: devices.map((d) => d.deviceId),
          outputs: [],
        },
      ).ltcIn;
      const preferredId = resolvedIn.deviceId;
      const nextId =
        preferredId && devices.some((d) => d.deviceId === preferredId)
          ? preferredId
          : prevId && devices.some((d) => d.deviceId === prevId)
            ? prevId
            : (devices[0]?.deviceId ?? "");
      const selected =
        devices.find((d) => d.deviceId === nextId) ?? devices[0];
      const max = Math.max(1, selected?.channelCount ?? 1);
      const nextCh = Math.min(ltcRouteRef.current.channelIndex, max - 1);
      // Sync ref before any setSource / applyLtcRoute so getters see the route.
      ltcRouteRef.current = { deviceId: nextId, channelIndex: nextCh };
      setLtcDeviceId(nextId);
      setLtcChannelIndex(nextCh);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLtcDevicesIssue(msg);
      setStatus(`LTC device list failed: ${msg}`);
    } finally {
      setLtcDevicesLoading(false);
      setAudioIoInputsReady(true);
    }
  }, []);

  const refreshMidiInputs = useCallback(async () => {
    setMidiInputsLoading(true);
    try {
      const { devices: inputs, issue } =
        await TimecodeSync.listMidiInputsDetailed();
      setMidiInputs(inputs);
      setMidiInputsIssue(issue);
      if (issue && inputs.length === 0) setStatus(issue);
      const prevId = midiRouteRef.current.inputId;
      const nextId =
        prevId && inputs.some((i) => i.id === prevId)
          ? prevId
          : (inputs[0]?.id ?? "");
      midiRouteRef.current = { inputId: nextId };
      setMidiInputId(nextId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMidiInputsIssue(msg);
      setStatus(`MIDI input list failed: ${msg}`);
    } finally {
      setMidiInputsLoading(false);
    }
  }, []);

  const refreshLtcOutDevices = useCallback(async () => {
    setLtcOutDevicesLoading(true);
    try {
      const { devices, issue } =
        await LtcGenerator.listLtcOutputDevicesDetailed();
      setLtcOutDevices(devices);
      setLtcOutDevicesIssue(issue);
      if (issue && devices.length === 0) setStatus(issue);
      const prevId = ltcOutRouteRef.current.deviceId;
      const resolvedOut = resolveAudioIo(
        audioIoMachineRef.current,
        docRef.current.audioIo,
        {
          inputs: [],
          outputs: devices.map((d) => d.deviceId),
        },
      ).ltcOut;
      const preferredId = resolvedOut.deviceId;
      const nextId =
        preferredId && devices.some((d) => d.deviceId === preferredId)
          ? preferredId
          : prevId && devices.some((d) => d.deviceId === prevId)
            ? prevId
            : LtcGenerator.pickDefaultOutputId(devices);
      const selected =
        devices.find((d) => d.deviceId === nextId) ?? devices[0];
      const max = Math.max(1, selected?.channelCount ?? 1);
      const nextCh = Math.min(ltcOutRouteRef.current.channelIndex, max - 1);
      ltcOutRouteRef.current = { deviceId: nextId, channelIndex: nextCh };
      setLtcOutDeviceId(nextId);
      setLtcOutChannelIndex(nextCh);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLtcOutDevicesIssue(msg);
      setStatus(`LTC output list failed: ${msg}`);
    } finally {
      setLtcOutDevicesLoading(false);
      setAudioIoOutputsReady(true);
    }
  }, []);

  const refreshMidiOutputs = useCallback(async () => {
    setMidiOutputsLoading(true);
    try {
      const { devices: outputs, issue } =
        await MtcGenerator.listMidiOutputsDetailed();
      setMidiOutputs(outputs);
      setMidiOutputsIssue(issue);
      if (issue && outputs.length === 0) setStatus(issue);
      const prevId = midiOutRouteRef.current.outputId;
      const nextId =
        prevId && outputs.some((o) => o.id === prevId)
          ? prevId
          : MtcGenerator.pickDefaultOutputId(outputs);
      midiOutRouteRef.current = { outputId: nextId };
      setMidiOutputId(nextId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMidiOutputsIssue(msg);
      setStatus(`MIDI output list failed: ${msg}`);
    } finally {
      setMidiOutputsLoading(false);
    }
  }, []);

  // Defer Gen device enum until Timecode opens (avoids surprise mic/MIDI
  // prompts on plain web page load). Electron auto-grants; web asks then.
  useEffect(() => {
    if (!timecodePanelOpen) return;
    if (generateFlavour === "ltc") void refreshLtcOutDevices();
    else if (generateFlavour === "mtc") void refreshMidiOutputs();
  }, [
    timecodePanelOpen,
    generateFlavour,
    refreshLtcOutDevices,
    refreshMidiOutputs,
  ]);

  const audioIoResolved = useMemo(
    () =>
      resolveAudioIo(audioIoMachine, doc.audioIo, {
        inputs: audioIoInputsReady
          ? ltcDevices.map((d) => d.deviceId)
          : [
              ...ltcDevices.map((d) => d.deviceId),
              audioIoMachine.slots.ltcIn.deviceId,
              audioIoMachine.slots.playIn.deviceId,
              doc.audioIo?.slots?.ltcIn?.deviceId ?? "",
              doc.audioIo?.slots?.playIn?.deviceId ?? "",
            ].filter(Boolean),
        outputs: audioIoOutputsReady
          ? ltcOutDevices.map((d) => d.deviceId)
          : [
              ...ltcOutDevices.map((d) => d.deviceId),
              audioIoMachine.slots.ltcOut.deviceId,
              audioIoMachine.slots.playOut.deviceId,
              doc.audioIo?.slots?.ltcOut?.deviceId ?? "",
              doc.audioIo?.slots?.playOut?.deviceId ?? "",
            ].filter(Boolean),
      }),
    [
      audioIoMachine,
      doc.audioIo,
      ltcDevices,
      ltcOutDevices,
      audioIoInputsReady,
      audioIoOutputsReady,
    ],
  );

  useEffect(() => {
    audioIoLatencyRef.current = {
      ltcInMs: audioIoResolved.ltcIn.latencyMs,
      ltcOutMs: audioIoResolved.ltcOut.latencyMs,
      playOutMs: audioIoResolved.playOut.latencyMs,
      playInMs: audioIoResolved.playIn.latencyMs,
    };
  }, [audioIoResolved]);

  useEffect(() => {
    if (!audioIoPanelOpen) return;
    void refreshLtcDevices();
    void refreshLtcOutDevices();
  }, [audioIoPanelOpen, refreshLtcDevices, refreshLtcOutDevices]);

  // Desktop: enumerate when saved slots need a device, even if the panel is closed.
  useEffect(() => {
    if (!isDesktopShell) return;
    const slots = [
      audioIoMachine.slots.ltcIn.deviceId,
      audioIoMachine.slots.playIn.deviceId,
      doc.audioIo?.slots?.ltcIn?.deviceId,
      doc.audioIo?.slots?.playIn?.deviceId,
    ];
    const outs = [
      audioIoMachine.slots.ltcOut.deviceId,
      audioIoMachine.slots.playOut.deviceId,
      doc.audioIo?.slots?.ltcOut?.deviceId,
      doc.audioIo?.slots?.playOut?.deviceId,
    ];
    if (slots.some(Boolean)) void refreshLtcDevices();
    if (outs.some(Boolean)) void refreshLtcOutDevices();
  }, [
    isDesktopShell,
    audioIoMachine,
    doc.audioIo,
    refreshLtcDevices,
    refreshLtcOutDevices,
  ]);

  // Bind Play out on the show media element when a slot is set (desktop).
  useEffect(() => {
    const audio = audioRef.current as
      | (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> })
      | null;
    if (!audio || typeof audio.setSinkId !== "function") return;
    if (!isDesktopShell) return;
    const want = audioIoResolved.playOut.deviceId || "";
    if (playOutBoundRef.current === want) return;
    void audio
      .setSinkId(want)
      .then(() => {
        playOutBoundRef.current = want;
      })
      .catch((err: unknown) => {
        setStatus(
          `Play out device failed: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      });
  }, [audioIoResolved.playOut.deviceId, isDesktopShell, mediaUrl]);

  // Optional Play in — open the selected input without monitoring to speakers.
  useEffect(() => {
    const stop = () => {
      playInStreamRef.current?.getTracks().forEach((t) => t.stop());
      playInStreamRef.current = null;
    };
    if (!isDesktopShell) {
      stop();
      return;
    }
    const deviceId = audioIoResolved.playIn.deviceId;
    if (!deviceId) {
      stop();
      return;
    }
    let cancelled = false;
    void navigator.mediaDevices
      ?.getUserMedia({
        audio: { deviceId: { exact: deviceId } },
        video: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stop();
        playInStreamRef.current = stream;
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setStatus(
            `Play in device failed: ${
              err instanceof Error ? err.message : String(err)
            }`,
          );
        }
      });
    return () => {
      cancelled = true;
      stop();
    };
  }, [audioIoResolved.playIn.deviceId, isDesktopShell]);

  useEffect(() => {
    const inId = audioIoResolved.ltcIn.deviceId;
    if (inId && ltcDevices.some((d) => d.deviceId === inId)) {
      if (ltcRouteRef.current.deviceId !== inId) {
        ltcRouteRef.current = {
          deviceId: inId,
          channelIndex: ltcRouteRef.current.channelIndex,
        };
        setLtcDeviceId(inId);
        void syncRef.current?.applyLtcRoute();
      }
    }
    const outId = audioIoResolved.ltcOut.deviceId;
    if (outId && ltcOutDevices.some((d) => d.deviceId === outId)) {
      if (ltcOutRouteRef.current.deviceId !== outId) {
        ltcOutRouteRef.current = {
          deviceId: outId,
          channelIndex: ltcOutRouteRef.current.channelIndex,
        };
        setLtcOutDeviceId(outId);
        void generateRef.current?.applyRoute?.();
      }
    }
  }, [
    audioIoResolved.ltcIn.deviceId,
    audioIoResolved.ltcOut.deviceId,
    ltcDevices,
    ltcOutDevices,
  ]);

  audioIoSwitchStateRef.current = {
    showMode: editsLocked,
    playing,
    generateArmed,
    chaseActive: isChaseClockSource(syncSource),
  };

  const refuseAudioIoDeviceSwitch = useCallback((): boolean => {
    const lock = audioIoDeviceSwitchLock(audioIoSwitchStateRef.current);
    if (!lock.locked) return false;
    setStatus(lock.message ?? "Audio device switches are locked.");
    return true;
  }, []);

  const audioIoSwitchLock = useMemo(
    () =>
      audioIoDeviceSwitchLock({
        showMode: editsLocked,
        playing,
        generateArmed,
        chaseActive: isChaseClockSource(syncSource),
      }),
    [editsLocked, playing, generateArmed, syncSource],
  );

  const audioIoRateReadings = useMemo(
    () =>
      AUDIO_IO_SLOTS.map((slot) => ({
        slot,
        deviceId: audioIoResolved[slot].deviceId,
        sampleRateHz: audioIoSampleRates[slot] ?? null,
      })),
    [audioIoResolved, audioIoSampleRates],
  );

  const audioIoRateWarnings = useMemo(
    () => audioIoSampleRateWarnings(audioIoRateReadings),
    [audioIoRateReadings],
  );

  useEffect(() => {
    if (!audioIoPanelOpen || !isDesktopShell) return;
    if (audioIoSwitchLock.locked) return;
    let cancelled = false;
    setAudioIoSampleRateBusy(true);
    void probeResolvedAudioIoSampleRates(
      audioIoResolved,
      playInStreamRef.current,
    )
      .then((readings) => {
        if (cancelled) return;
        const next: Partial<Record<AudioIoSlotId, number | null>> = {};
        for (const reading of readings) next[reading.slot] = reading.sampleRateHz;
        setAudioIoSampleRates(next);
      })
      .finally(() => {
        if (!cancelled) setAudioIoSampleRateBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    audioIoPanelOpen,
    isDesktopShell,
    audioIoSwitchLock.locked,
    audioIoResolved,
    ltcDevices,
    ltcOutDevices,
  ]);

  const persistAudioIoMachine = useCallback((next: AudioIoMachinePrefs) => {
    setAudioIoMachine(next);
    void saveAudioIoPrefs(next);
  }, []);

  const onAudioIoMachineSlot = useCallback(
    (
      slot: AudioIoSlotId,
      patch: { deviceId?: string; label?: string; latencyMs?: number },
    ) => {
      const prev = audioIoMachineRef.current;
      const current = prev.slots[slot];
      if (
        patch.deviceId != null &&
        patch.deviceId !== current.deviceId &&
        refuseAudioIoDeviceSwitch()
      ) {
        return;
      }
      const nextSlot = {
        ...current,
        ...(patch.deviceId != null ? { deviceId: patch.deviceId } : {}),
        ...(patch.label != null
          ? patch.label
            ? { label: patch.label }
            : {}
          : {}),
        ...(patch.latencyMs != null
          ? { latencyMs: clampAudioIoLatencyMs(patch.latencyMs) }
          : {}),
      };
      if (patch.label === "") {
        delete nextSlot.label;
      }
      persistAudioIoMachine({
        ...prev,
        slots: { ...prev.slots, [slot]: nextSlot },
      });
    },
    [persistAudioIoMachine, refuseAudioIoDeviceSwitch],
  );

  const onAudioIoProjectOverride = useCallback(
    (
      slot: AudioIoSlotId,
      enabled: boolean,
      deviceId?: string,
      label?: string,
    ) => {
      if (refuseAudioIoDeviceSwitch()) return;
      setDoc((d) => {
        const slots = { ...(d.audioIo?.slots ?? {}) };
        if (!enabled) {
          delete slots[slot];
        } else {
          slots[slot] = {
            ...(slots[slot] ?? {}),
            deviceId: deviceId ?? "",
            ...(label ? { label } : {}),
          };
        }
        const audioIo = normalizeAudioIoProjectOverrides({ slots });
        const next = { ...d, updatedAt: new Date().toISOString() };
        if (audioIo) next.audioIo = audioIo;
        else delete next.audioIo;
        return next;
      });
    },
    [refuseAudioIoDeviceSwitch],
  );

  const onAudioIoProjectLatency = useCallback(
    (slot: AudioIoSlotId, latencyMs: number | null) => {
      setDoc((d) => {
        const slots = { ...(d.audioIo?.slots ?? {}) };
        const current = { ...(slots[slot] ?? {}) };
        if (latencyMs == null) delete current.latencyMs;
        else current.latencyMs = clampAudioIoLatencyMs(latencyMs);
        if (current.deviceId || current.latencyMs != null) slots[slot] = current;
        else delete slots[slot];
        const audioIo = normalizeAudioIoProjectOverrides({ slots });
        const next = { ...d, updatedAt: new Date().toISOString() };
        if (audioIo) next.audioIo = audioIo;
        else delete next.audioIo;
        return next;
      });
    },
    [],
  );

  // Switch LTC / MTC / Internal (permission prompts happen here).
  // External sync is chase-only: pause file transport immediately on leave Internal.
  // Generate stays independent — arm/disarm does not tear down chase I/O.
  useEffect(() => {
    const sync = syncRef.current;
    if (!sync) return;
    if (isChaseClockSource(syncSource)) {
      const audio = audioRef.current;
      if (audio) audio.pause();
      setPlaying(false);
      metronomeRef.current?.setPlaying(false);
      // setSource is async; stop Internal output until the chase clock locks.
      if (generateRunningRef.current) {
        generateRunningRef.current = false;
        generateRef.current?.setPlaying(false);
      }
    } else {
      syncGenerateOutputRef.current();
    }
    let cancelled = false;
    void (async () => {
      if (syncSource === "ltc") {
        await refreshLtcDevices();
        if (cancelled) return;
      } else if (syncSource === "mtc") {
        await refreshMidiInputs();
        if (cancelled) return;
      }
      if (cancelled) return;
      await sync.setSource(syncSource);
      if (!cancelled) syncGenerateOutputRef.current();
    })();
    return () => {
      cancelled = true;
    };
  }, [syncSource, refreshLtcDevices, refreshMidiInputs]);

  // After a TC-driven song change has rendered (new cues + Start TC are live),
  // anchor the console crossing baseline at the entry point so joining
  // mid-song never burst-fires the cues before it.
  const settleTcEntry = useCallback(() => {
    const entry = tcEntryRef.current;
    if (!entry) return;
    const sample = syncRef.current?.sampleChase();
    const showSec = sample?.showSec ?? entry.showSec;
    consoleFirePrevTRef.current = Math.max(
      0,
      showSec - projectClockRef.current.showTcOffsetSec,
    );
    tcEntryRef.current = null;
  }, []);
  useEffect(() => {
    settleTcEntry();
  }, [doc.activeSongId, doc.activeItemId, settleTcEntry]);

  useEffect(() => {
    tcSelectorRef.current.reset();
    tcEntryRef.current = null;
    if (syncSource === "internal") {
      setTcHold(false);
      tcLiveKeyRef.current = "";
      setTcLive({ kind: "idle" });
    }
  }, [syncSource]);

  // Keep FPS-match badge in sync when project FPS / offset changes.
  useEffect(() => {
    syncRef.current?.refreshProjectClock();
  }, [project.settings.fps, project.settings.showTcOffsetSec]);

  // Keep generate FPS / offset in sync (re-lock scheduled frames on change).
  useEffect(() => {
    generateRef.current?.resync();
  }, [project.settings.fps, project.settings.showTcOffsetSec]);

  // Keep metronome grid / enable / volume in sync with project settings
  useEffect(() => {
    const m = metronomeRef.current;
    if (!m) return;
    m.setGrid({
      bpm: project.settings.bpm,
      timeSignature: project.settings.timeSignature,
      downbeatOffsetSec: project.settings.downbeatOffsetSec,
      tempoMap: tempoMapFromSettings(project.settings),
    });
    m.setEnabled(project.settings.metronomeEnabled);
    m.setVolume(project.settings.metronomeVolume);
  }, [
    project.settings.bpm,
    project.settings.tempoMap,
    project.settings.timeSignature,
    project.settings.downbeatOffsetSec,
    project.settings.metronomeEnabled,
    project.settings.metronomeVolume,
  ]);

  // Auto-Downbeat from first strong onset when still at 0 (pickup files).
  useEffect(() => {
    if (!waveform) return;
    if (project.settings.downbeatOffsetSec > 0) return;
    const est = estimateDownbeatOffsetSec(waveform, {
      bpm: project.settings.bpm,
    });
    if (!(est > 0)) return;
    setProject((p) => {
      if (p.settings.downbeatOffsetSec > 0) return p;
      return updateSettings(p, { downbeatOffsetSec: est });
    });
  }, [waveform, project.settings.bpm, project.settings.downbeatOffsetSec]);

  useEffect(() => {
    metronomeRef.current?.setPlaying(playing);
    syncGenerateOutputRef.current();
  }, [playing]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (mediaUrl) {
      audio.src = mediaUrl;
      audio.load();
    } else {
      audio.removeAttribute("src");
      audio.load();
    }
  }, [mediaUrl]);

  // Keep project duration locked to the HTMLMediaElement playback clock so
  // playhead % / grid / heard audio share one timebase.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !mediaUrl) return;
    const syncDuration = () => {
      const d = audio.duration;
      if (!Number.isFinite(d) || !(d > 0)) return;
      setProject((p) => {
        if (!p.media) return p;
        if (Math.abs(p.media.durationSec - d) < 0.0005) return p;
        return setProjectMedia(p, { ...p.media, durationSec: d });
      });
    };
    audio.addEventListener("loadedmetadata", syncDuration);
    if (audio.readyState >= 1) syncDuration();
    return () => audio.removeEventListener("loadedmetadata", syncDuration);
  }, [mediaUrl]);

  // ── Effects: RAF playhead clock (+ console cue crossings) ──────────
  // RAF clock: Internal follows HTMLMediaElement while playing; LTC/MTC is
  // chase-only (file stays paused) — playhead follows TC when locked/freewheel.
  // Soft-seek paused media on drift so returning to Internal resumes at chase pos.
  // Follow auto-scroll uses direct scrollLeft here (not a currentTime layout
  // effect) so we do not re-render the waveform every frame.
  useEffect(() => {
    const external = isChaseClockSource(syncSource);
    const stopFollowTransport = () => {
      followTransportActiveRef.current = false;
      suppressScrollFollowPauseRef.current = false;
    };
    const noteConsoleCrossing = (t: number, chaseElapsedSec?: number) => {
      if (tcEntryRef.current) return;
      const prev = consoleFirePrevTRef.current;
      consoleFirePrevTRef.current = t;
      if (prev == null || !(t > prev)) return;
      if (chaseElapsedSec != null) {
        const fps = frameRateInfo(projectRef.current.settings.fps).fps;
        const prefs = tcChasePrefsRef.current;
        const slack = chaseJumpSlackSec(
          fps,
          prefs.correctionLimitMs,
          prefs.correctionEnabled,
        );
        if (chaseAdvanceIsForwardJump(prev, t, chaseElapsedSec, slack)) {
          const plan = planChaseCrossing(
            projectRef.current.cues,
            prev,
            t,
            true,
            chaseLandingWindowSec(fps),
          );
          const line = chaseJumpSkipLogLine(
            prev,
            t,
            plan.skipped,
            formatAbsoluteTime,
          );
          appendOscLog(line);
          setStatus(line.replace(/^\[skip\] /, ""));
          fireConsoleCuesCrossingRef.current(plan.firePrevT, plan.fireNextT);
          return;
        }
      }
      fireConsoleCuesCrossingRef.current(prev, t);
    };
    const tick = () => {
      const sync = syncRef.current;
      const chase = external ? sync?.sampleChase() : null;
      if (chase) {
        const nowMs = performance.now();
        const lastWall = chaseJumpWallRef.current;
        const chaseElapsedSec =
          lastWall == null ? 0 : Math.max(0, (nowMs - lastWall) / 1000);
        chaseJumpWallRef.current = nowMs;
        const t = applyInputLatencySec(
          chase.tAbs,
          audioIoLatencyRef.current.ltcInMs,
        );
        currentTimeRef.current = t;
        setCurrentTime(t);
        noteConsoleCrossing(t, chaseElapsedSec);
        followTransportActiveRef.current = true;
        applyFollowScroll(t, durationRef.current || 0);
        const audio = audioRef.current;
        if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
          const mediaTarget = applyGenerateLatencySec(
            t,
            audioIoLatencyRef.current.playOutMs,
          );
          const clamped = Math.min(Math.max(0, mediaTarget), audio.duration);
          if (Math.abs(audio.currentTime - clamped) > TC_SEEK_DRIFT_SEC) {
            audio.currentTime = clamped;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const audio = audioRef.current;
      if (audio && playing && !external) {
        let t = audio.currentTime;
        const wrapTo = loopWrapTarget(t, loopARef.current, loopBRef.current, {
          enabled: loopEnabledRef.current,
        });
        if (wrapTo != null) {
          // Loop wrap — reset crossing baseline without firing the jump.
          audio.currentTime = wrapTo;
          t = wrapTo;
          consoleFirePrevTRef.current = wrapTo;
          metronomeRef.current?.resync();
          generateRef.current?.resync();
        }
        t = applyOutputLatencySec(t, audioIoLatencyRef.current.playOutMs);
        currentTimeRef.current = t;
        setCurrentTime(t);
        if (wrapTo == null) noteConsoleCrossing(t);
        followTransportActiveRef.current = true;
        applyFollowScroll(t, durationRef.current || audio.duration || 0);
        rafRef.current = requestAnimationFrame(tick);
      } else if (external) {
        // Waiting for lock — keep RAF alive without advancing from file clock.
        // Next lock measures the step from the held playhead, not from wall time.
        chaseJumpWallRef.current = null;
        stopFollowTransport();
        rafRef.current = requestAnimationFrame(tick);
      } else {
        stopFollowTransport();
      }
    };
    if ((!external && playing) || external) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      chaseJumpWallRef.current = null;
      stopFollowTransport();
    }
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      followTransportActiveRef.current = false;
      chaseJumpWallRef.current = null;
    };
  }, [playing, syncSource, applyFollowScroll]);

  // ── Timeline: scrollport, viewport waveform, zoom / follow ─────────
  // Measure timeline scrollport for denser ruler marks + track scroll for waveform.
  // Manual scroll suspends follow (checkbox stays on); programmatic scrolls are ignored.
  useEffect(() => {
    const el = timelineScrollRef.current;
    if (!el) return;
    const measure = () => {
      setScrollPortW(el.clientWidth);
      setTimelineScrollLeft(el.scrollLeft);
    };
    measure();
    const onScroll = () => {
      setTimelineScrollLeft(el.scrollLeft);
      if (
        !suppressScrollFollowPauseRef.current &&
        followPlayheadRef.current
      ) {
        setFollowSuspended(true);
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);

  const [sigNum, sigDen] = project.settings.timeSignature;
  const timelineTempoEvents = tempoMapFromSettings(project.settings);
  const lastCueTime = project.cues.reduce(
    (max, cue) => Math.max(max, cue.tAbs),
    0,
  );
  const lastTempo = timelineTempoEvents[timelineTempoEvents.length - 1] ?? null;
  const lastTempoBeatSec =
    lastTempo != null
      ? (60 / Math.max(1, lastTempo.bpm)) * (4 / Math.max(1, sigDen))
      : 0;
  const tempoTailSec = Math.max(2, lastTempoBeatSec * Math.max(1, sigNum));
  const duration = Math.max(
    project.media?.durationSec ?? 0,
    lastCueTime,
    lastTempo != null ? lastTempo.tAbs + tempoTailSec : 0,
  );
  durationRef.current = duration;
  const zoom = clampTimelineZoom(project.settings.timelineZoom);
  zoomRef.current = zoom;

  // Viewport waveform: peaks keyed to the same tAbs % as cues/grid/playhead.
  // Canvas covers only the visible lane slice so zoom keeps ~1 peak per device pixel.
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    const scrollEl = timelineScrollRef.current;
    if (!canvas || !waveform || !scrollEl || !(duration > 0)) return;

    const laneW = Math.max(1, scrollEl.scrollWidth - TRACK_LABEL_W);
    // Lane scrolls under the sticky 100px label; only the uncovered slice is visible.
    const viewStartPx = Math.max(0, Math.min(laneW, timelineScrollLeft));
    const viewEndPx = Math.max(
      viewStartPx,
      Math.min(
        laneW,
        timelineScrollLeft + scrollEl.clientWidth - TRACK_LABEL_W,
      ),
    );
    const viewW = Math.max(1, viewEndPx - viewStartPx);
    canvas.style.left = `${viewStartPx}px`;
    canvas.style.width = `${viewW}px`;
    canvas.style.right = "auto";

    drawWaveform(canvas, waveform, {
      timelineDurationSec: duration,
      viewStartFrac: viewStartPx / laneW,
      viewEndFrac: viewEndPx / laneW,
      color: "#7aa2d4",
    });
  }, [
    waveform,
    duration,
    zoom,
    timelineScrollLeft,
    scrollPortW,
    project.departments.length,
  ]);

  // Keep zoom-to-cursor / zoom-around-playhead scroll anchor after layout.
  // Re-read scrollWidth here (post-commit) so the new zoom width is used.
  // A second rAF pass covers engines that still report the pre-zoom
  // scrollWidth during the synchronous layout effect (seen under Electron).
  useLayoutEffect(() => {
    const anchor = pendingZoomAnchorRef.current;
    if (!anchor || !(duration > 0)) return;
    pendingZoomAnchorRef.current = null;
    const applyAnchor = () => {
      const el = timelineScrollRef.current;
      if (!el) return;
      const laneW = Math.max(1, el.scrollWidth - TRACK_LABEL_W);
      const laneX = (timeToLanePercent(anchor.t, duration) / 100) * laneW;
      setScrollLeftProgrammatic(
        Math.max(0, laneX + TRACK_LABEL_W - anchor.cursorX),
      );
    };
    applyAnchor();
    requestAnimationFrame(() => {
      applyAnchor();
    });
  }, [zoom, duration, setScrollLeftProgrammatic]);

  // Snap once when Follow becomes active (e.g. re-check / F / Play clears
  // suspension). Continuous follow runs inside the RAF clock. Do not depend
  // on zoom — the zoom-anchor layout effect owns that scroll restore.
  useLayoutEffect(() => {
    if (!followActive || zoomRef.current <= 1 || !(duration > 0)) return;
    applyFollowScroll(currentTimeRef.current, duration);
  }, [followActive, duration, applyFollowScroll]);

  const applyTimelineZoom = useCallback(
    (nextZoom: number, anchor: { t: number; cursorX: number } | null) => {
      const next = clampTimelineZoom(nextZoom);
      if (next === zoom) return;
      pendingZoomAnchorRef.current = anchor;
      setProject((p) => updateSettings(p, { timelineZoom: next }));
    },
    [zoom],
  );

  const zoomAroundPlayhead = useCallback(
    (nextZoom: number) => {
      const el = timelineScrollRef.current;
      const t = currentTimeRef.current;
      const dur = durationRef.current || duration;
      // Default: park playhead at the follow fraction of the visible lane so
      // off-screen zoom still anchors on the playhead (not viewport center).
      let cursorX = TRACK_LABEL_W;
      if (el) {
        const viewLaneW = Math.max(1, el.clientWidth - TRACK_LABEL_W);
        cursorX = TRACK_LABEL_W + viewLaneW * FOLLOW_VIEW_FRAC;
        if (dur > 0) {
          const laneW = Math.max(1, el.scrollWidth - TRACK_LABEL_W);
          const playheadViewX =
            TRACK_LABEL_W +
            (timeToLanePercent(t, dur) / 100) * laneW -
            el.scrollLeft;
          if (playheadViewX >= 0 && playheadViewX <= el.clientWidth) {
            cursorX = playheadViewX;
          }
        }
      }
      applyTimelineZoom(nextZoom, { t, cursorX });
    },
    [applyTimelineZoom, duration],
  );

  // Non-passive wheel so Ctrl/⌘+wheel can zoom without browser page-zoom.
  useEffect(() => {
    const el = timelineScrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) {
        if (zoom > 1 && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
          e.preventDefault();
          // Explicit user pan — suspend follow even if a programmatic scroll
          // still holds the suppress flag from the prior frame.
          if (followPlayheadRef.current) setFollowSuspended(true);
          el.scrollLeft += e.deltaY;
        }
        return;
      }
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const contentX = el.scrollLeft + cursorX;
      const laneW = Math.max(1, el.scrollWidth - TRACK_LABEL_W);
      const laneX = contentX - TRACK_LABEL_W;
      const t = lanePercentToTime((laneX / laneW) * 100, duration);
      const factor = e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      applyTimelineZoom(zoom * factor, { t, cursorX });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyTimelineZoom, duration, zoom]);

  // ── Transport: seek, rehearsal loop, play/pause ────────────────────
  const seek = useCallback((t: number) => {
    const audio = audioRef.current;
    const clamped = Math.max(0, Math.min(t, audio?.duration || duration || 0));
    if (audio) audio.currentTime = clamped;
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
    // Scrub / jump must not fire every console cue between old and new time.
    consoleFirePrevTRef.current = clamped;
    // Immediate resync (seeked also fires); keeps click + LTC out locked across scrub.
    metronomeRef.current?.resync();
    generateRef.current?.resync();
  }, [duration]);

  const chaseOnly = isChaseClockSource(syncSource);

  const setLoopInAtPlayhead = useCallback(() => {
    const t = currentTimeRef.current;
    const dur = durationRef.current || 0;
    const b = loopBRef.current;
    if (b != null && t > b) {
      const n = normalizeLoopPoints(t, b, dur);
      setLoopA(n.loopA);
      setLoopB(n.loopB);
    } else {
      setLoopA(Math.max(0, Math.min(t, dur || t)));
    }
    setStatus(`Loop In (A) @ ${formatAbsoluteTime(t)}`);
  }, []);

  const setLoopOutAtPlayhead = useCallback(() => {
    const t = currentTimeRef.current;
    const dur = durationRef.current || 0;
    const a = loopARef.current;
    if (a != null && t < a) {
      const n = normalizeLoopPoints(a, t, dur);
      setLoopA(n.loopA);
      setLoopB(n.loopB);
    } else {
      setLoopB(Math.max(0, Math.min(t, dur || t)));
    }
    setStatus(`Loop Out (B) @ ${formatAbsoluteTime(t)}`);
  }, []);

  const toggleLoopEnabled = useCallback(() => {
    setLoopEnabled((prev) => {
      const next = !prev;
      if (next && !isValidLoopRegion(loopARef.current, loopBRef.current)) {
        setStatus("Loop on — set In (I) and Out (O) first");
      } else {
        setStatus(next ? "Loop on (L)" : "Loop off (L)");
      }
      return next;
    });
  }, []);

  const setLoopInAtPlayheadRef = useRef(setLoopInAtPlayhead);
  setLoopInAtPlayheadRef.current = setLoopInAtPlayhead;
  const setLoopOutAtPlayheadRef = useRef(setLoopOutAtPlayhead);
  setLoopOutAtPlayheadRef.current = setLoopOutAtPlayhead;
  const toggleLoopEnabledRef = useRef(toggleLoopEnabled);
  toggleLoopEnabledRef.current = toggleLoopEnabled;

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !mediaUrl) return;
    // LTC/MTC are chase-only — never start file transport from Play/Space.
    if (syncSource !== "internal") return;
    // The element, not React state: a Stop right after Play must see it running.
    if (!audio.paused) {
      const pauseT = audio.currentTime;
      audio.pause();
      setPlaying(false);
      suppressScrollFollowPauseRef.current = false;
      // Pause-loop mode: capture play-start → pause as A–B and arm wrap.
      if (loopModeRef.current === "pause") {
        const region = loopRegionFromPause(
          playStartSecRef.current,
          pauseT,
          durationRef.current || audio.duration || 0,
        );
        if (region) {
          setLoopA(region.loopA);
          setLoopB(region.loopB);
          setLoopEnabled(true);
          setStatus(
            `Pause loop ${formatAbsoluteTime(region.loopA)} → ${formatAbsoluteTime(region.loopB)}`,
          );
        }
      }
    } else {
      // Clear scroll suspension; checkbox preference stays latched.
      setFollowSuspended(false);
      playStartSecRef.current = audio.currentTime;
      try {
        // Start media immediately (native element). Click AudioContext resume
        // is non-blocking — never await click priming before audio.play().
        // primeFromGesture runs inside resume() under this user gesture stack.
        void metronomeRef.current?.resume();
        generateRef.current?.primeFromGesture();
        const playP = audio.play();
        await playP;
        setPlaying(true);
      } catch (err) {
        // Paused again before playback began.
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus(`Playback failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }, [mediaUrl, syncSource]);

  const togglePlayRef = useRef(togglePlay);
  togglePlayRef.current = togglePlay;
  const zoomAroundPlayheadRef = useRef(zoomAroundPlayhead);
  zoomAroundPlayheadRef.current = zoomAroundPlayhead;
  const seekRef = useRef(seek);
  seekRef.current = seek;
  /** Remote transport, through the same Play and Return to start as the UI. */
  const runTransportCommand = useCallback((command: OscTransportCommand) => {
    const running = Boolean(audioRef.current && !audioRef.current.paused);
    if (command === "toggle" || running !== (command === "play")) {
      void togglePlayRef.current();
    }
    if (command === "stop") seekRef.current(0);
  }, []);
  const oscPrefsRef = useRef(oscPrefs);
  oscPrefsRef.current = oscPrefs;
  const projectRef = useRef(project);
  projectRef.current = project;
  /** Last playhead sample for console cue crossing (null = do not fire yet). */
  const consoleFirePrevTRef = useRef<number | null>(null);
  /** Wall time of the last chased sample; null when the clock is not followed. */
  const chaseJumpWallRef = useRef<number | null>(null);
  const fireConsoleCuesCrossingRef = useRef<(prevT: number, nextT: number) => void>(
    () => undefined,
  );
  const exportOpenRef = useRef(exportOpen);
  exportOpenRef.current = exportOpen;
  const chaseOnlyRef = useRef(chaseOnly);
  chaseOnlyRef.current = chaseOnly;
  const metronomeEnabledRef = useRef(project.settings.metronomeEnabled);
  metronomeEnabledRef.current = project.settings.metronomeEnabled;
  /** Dedupe DOM keydown + Electron IPC/CustomEvent for the same physical key. */
  const lastClickShortcutMsRef = useRef(0);
  const lastPlaceCueShortcutMsRef = useRef(0);
  const placeAtPlayheadRef = useRef<(bypassSnap?: boolean) => void>(() => undefined);

  /** Returns false when Show Mode blocks the action (and sets status). */
  // ── Show Mode gates + shortcut-driven place / click ────────────────
  const allowShowEdit = useCallback(
    (action: ShowModeLockedAction, label: string): boolean => {
      if (canMutateShow(editModeRef.current, action)) return true;
      setStatus(showModeBlockedStatus(label));
      return false;
    },
    [],
  );

  const commitDeptRename = useCallback((id: string, name: string) => {
    if (!canMutateShow(editModeRef.current, "renameDepartment")) return;
    setProject((p) => {
      const current = p.departments.find((d) => d.id === id);
      if (!current) return p;
      const nextName = name.trim();
      if (!nextName || nextName === current.name) return p;
      return touchProject({
        ...p,
        departments: renameDepartment(p.departments, id, nextName),
      });
    });
  }, []);

  const finishDeptEdit = useCallback(
    (commit: boolean) => {
      const id = editingDeptIdRef.current;
      if (commit && id) commitDeptRename(id, deptNameDraftRef.current);
      editingDeptIdRef.current = null;
      setEditingDeptId(null);
    },
    [commitDeptRename],
  );

  const beginDeptEdit = useCallback(
    (dept: { id: string; name: string }) => {
      if (!allowShowEdit("renameDepartment", "rename department")) return;
      const currentId = editingDeptIdRef.current;
      if (currentId && currentId !== dept.id) {
        commitDeptRename(currentId, deptNameDraftRef.current);
      }
      editingDeptIdRef.current = dept.id;
      deptNameDraftRef.current = dept.name;
      setEditingDeptId(dept.id);
      setDeptNameDraft(dept.name);
      setActiveDeptId(dept.id);
    },
    [allowShowEdit, commitDeptRename],
  );

  useEffect(() => {
    if (!editingDeptId) return;
    if (
      editsLocked ||
      !project.departments.some((d) => d.id === editingDeptId)
    ) {
      editingDeptIdRef.current = null;
      setEditingDeptId(null);
    }
  }, [editsLocked, editingDeptId, project.departments]);

  useEffect(() => {
    if (!editingDeptId || editsLocked) return;
    const onPointerDown = (ev: PointerEvent) => {
      const id = editingDeptIdRef.current;
      if (!id) return;
      const target = ev.target;
      if (!(target instanceof Node)) return;
      const row = document.querySelector(".dept-item.editing");
      if (row?.contains(target)) return;
      const name = deptNameDraftRef.current;
      editingDeptIdRef.current = null;
      commitDeptRename(id, name);
      setEditingDeptId(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [editingDeptId, editsLocked, commitDeptRename]);

  const enterShowMode = useCallback((reason?: string) => {
    setEditMode("show");
    setMa3ShowLocked(true);
    setEosShowLocked(true);
    setCopyPanelOpen(false);
    setStatus(
      reason
        ? `${SHOW_MODE_BANNER}. ${reason}`
        : `${SHOW_MODE_BANNER}. Transport / Follow / zoom / Sync / Generate / loop / Export still work.`,
    );
  }, []);

  const requestExitShowMode = useCallback(() => {
    if (!window.confirm(SHOW_MODE_EXIT_CONFIRM)) return;
    setEditMode("edit");
    setStatus("Edit Mode — edits unlocked.");
  }, []);

  const toggleClickFromShortcut = useCallback(() => {
    const now = performance.now();
    if (now - lastClickShortcutMsRef.current < 80) return;
    lastClickShortcutMsRef.current = now;
    const on = !metronomeEnabledRef.current;
    if (on) metronomeRef.current?.auditionSync();
    setProject((p) => updateSettings(p, { metronomeEnabled: on }));
    const clickKey = formatBindingLabel(shortcutBindingsRef.current.click);
    setStatus(on ? `Click on (${clickKey})` : `Click off (${clickKey})`);
  }, []);

  const toggleClickFromShortcutRef = useRef(toggleClickFromShortcut);
  toggleClickFromShortcutRef.current = toggleClickFromShortcut;

  const placeCueFromShortcut = useCallback((bypassSnap = false) => {
    const now = performance.now();
    if (now - lastPlaceCueShortcutMsRef.current < 80) return;
    lastPlaceCueShortcutMsRef.current = now;
    if (editModeRef.current === "show") {
      setStatus(showModeBlockedStatus("create cue"));
      return;
    }
    placeAtPlayheadRef.current(bypassSnap);
  }, []);

  const placeCueFromShortcutRef = useRef(placeCueFromShortcut);
  placeCueFromShortcutRef.current = placeCueFromShortcut;

  // ── Keyboard + desktop menu/IPC bridges ────────────────────────────
  // Space / F / G / H / S / J / C / N / I / O / L — transport / grid / Click /
  // place-cue / rehearsal loop. Does not touch MES or lockToMediaClock.
  // Electron also nudges C/N via preload IPC (macOS menu can drop bare keydown).
  useEffect(() => {
    /** Only block when the user is typing — not range/checkbox/button focus. */
    const isTextEntryTarget = (el: EventTarget | null): boolean => {
      const fromEvent = el instanceof Element ? el : null;
      const active =
        document.activeElement instanceof Element
          ? document.activeElement
          : null;
      for (const start of [fromEvent, active]) {
        if (!start) continue;
        const target = start.closest(
          "input, textarea, select, [contenteditable=true]",
        );
        if (!target) continue;
        if (target instanceof HTMLTextAreaElement) {
          if (!target.disabled && !target.readOnly) return true;
          continue;
        }
        if (target instanceof HTMLSelectElement) {
          if (!target.disabled) return true;
          continue;
        }
        if (target instanceof HTMLElement && target.isContentEditable) {
          return true;
        }
        if (target instanceof HTMLInputElement) {
          if (target.disabled || target.readOnly) continue;
          const type = (target.type || "text").toLowerCase();
          // Scrub / zoom / vol / checkboxes keep focus — still allow shortcuts.
          if (
            type === "button" ||
            type === "checkbox" ||
            type === "radio" ||
            type === "range" ||
            type === "file" ||
            type === "submit" ||
            type === "reset" ||
            type === "color" ||
            type === "hidden"
          ) {
            continue;
          }
          return true;
        }
      }
      return false;
    };

    const runShortcutAction = (
      action: ShortcutAction | "placeCueFree",
      freePlace = false,
    ) => {
      if (action === "help") {
        // ? / help binding opens the full Help docs panel (not only shortcuts).
        if (docsHelpOpenRef.current) {
          setDocsHelpOpen(false);
        } else {
          setHelpSectionId("overview");
          setDocsHelpOpen(true);
          setHelpOpen(false);
          setShortcutSettingsOpen(false);
          setShellDrawer(null);
          setFileMenuOpen(false);
          setWindowMenuOpen(false);
          setHelpMenuOpen(false);
        }
        return;
      }
      if (action === "play") {
        if (chaseOnlyRef.current) return;
        void togglePlayRef.current();
        return;
      }
      if (action === "follow") {
        setFollowPlayhead((prev) => {
          const next = !prev;
          if (next) setFollowSuspended(false);
          // Visible feedback — Follow has no effect at zoom 1× / no media.
          setStatus(
            next
              ? "Follow playhead on (zoom in with media to see timeline track)."
              : "Follow playhead off.",
          );
          return next;
        });
        return;
      }
      if (action === "zoomOut") {
        zoomAroundPlayheadRef.current(zoomRef.current / ZOOM_STEP);
        return;
      }
      if (action === "zoomIn") {
        zoomAroundPlayheadRef.current(zoomRef.current * ZOOM_STEP);
        return;
      }
      if (action === "snap") {
        if (editModeRef.current === "show") {
          setStatus(showModeBlockedStatus("snap settings"));
          return;
        }
        setProject((p) => {
          const next = !p.settings.snapEnabled;
          setStatus(next ? "Magnetic snap on." : "Magnetic snap off.");
          return updateSettings(p, { snapEnabled: next });
        });
        return;
      }
      if (action === "home") {
        if (chaseOnlyRef.current) return;
        seekRef.current(0);
        return;
      }
      if (action === "click") {
        toggleClickFromShortcutRef.current();
        return;
      }
      if (action === "setLoopIn") {
        if (chaseOnlyRef.current) return;
        setLoopInAtPlayheadRef.current();
        return;
      }
      if (action === "setLoopOut") {
        if (chaseOnlyRef.current) return;
        setLoopOutAtPlayheadRef.current();
        return;
      }
      if (action === "toggleLoop") {
        if (chaseOnlyRef.current) return;
        toggleLoopEnabledRef.current();
        return;
      }
      if (action === "placeCue" || action === "placeCueFree") {
        placeCueFromShortcutRef.current(
          action === "placeCueFree" || freePlace,
        );
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Suspend transport shortcuts while Export dialog is open (Escape closes).
      if (exportOpenRef.current) {
        if (e.code === "Escape" || e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setExportOpen(false);
        }
        return;
      }
      // Section rename / cue fields / any text input — let characters through.
      // Check both event target and activeElement (capture-phase edge cases).
      if (isTextEntryTarget(e.target) || isTextEntryTarget(document.activeElement)) {
        return;
      }

      // Escape closes Help docs / Timecode / File / drawers / shortcuts first.
      if (e.code === "Escape" || e.key === "Escape") {
        if (docsHelpOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setDocsHelpOpen(false);
          return;
        }
        if (timecodePanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setTimecodePanelOpen(false);
          return;
        }
        if (audioIoPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setAudioIoPanelOpen(false);
          return;
        }
        if (midiIoPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setMidiIoPanelOpen(false);
          return;
        }
        if (ma3SyncPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setMa3SyncPanelOpen(false);
          return;
        }
        if (eosIoPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setEosIoPanelOpen(false);
          return;
        }
        if (magicqPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setMagicqPanelOpen(false);
          return;
        }
        if (deskGoPanelRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setDeskGoPanel(null);
    setRawIoPanelOpen(false);
          return;
        }
        if (networkIoPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setNetworkIoPanelOpen(false);
          return;
        }
        if (rawIoPanelOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setRawIoPanelOpen(false);
          return;
        }
        if (companionRemoteOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setCompanionRemoteOpen(false);
          return;
        }
        if (cueLibraryOpenRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setCueLibraryOpen(false);
          setLibrarySaveDraft(null);
          setRightRailTab((tab) => (tab === "library" ? "cues" : tab));
          return;
        }
        if (
          fileMenuOpenRef.current ||
          windowMenuOpenRef.current ||
          helpMenuOpenRef.current ||
          helpOpenRef.current ||
          shortcutSettingsOpenRef.current ||
          shellDrawerRef.current
        ) {
          e.preventDefault();
          e.stopPropagation();
          setFileMenuOpen(false);
          setWindowMenuOpen(false);
          setHelpMenuOpen(false);
          setHelpOpen(false);
          setShortcutSettingsOpen(false);
          setShellDrawer(null);
        }
        return;
      }

      // Customize panel owns rebind capture — don't fire transport actions.
      if (shortcutSettingsOpenRef.current) return;
      // Cue library search/rename owns typing — skip transport shortcuts.
      if (cueLibraryOpenRef.current) return;

      // Web File accelerators (Electron uses the native File menu instead).
      // Always ⌘/Ctrl+letter — independent of remapped bare transport keys.
      if (
        !isDesktopShell &&
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        !e.repeat
      ) {
        const fileAction =
          e.code === "KeyN" && !e.shiftKey
            ? "new"
            : e.code === "KeyO" && e.shiftKey
              ? "open-shared"
              : e.code === "KeyO" && !e.shiftKey
                ? "open"
                : e.code === "KeyI" && !e.shiftKey
                  ? "import-audio"
                  : e.code === "KeyS" && e.shiftKey
                    ? "share"
                    : e.code === "KeyS" && !e.shiftKey
                      ? "save"
                      : e.code === "KeyE" && !e.shiftKey
                        ? "export"
                        : e.code === "KeyT" && !e.shiftKey
                          ? "timecode"
                          : e.code === "Slash" && !e.shiftKey
                            ? "shortcuts"
                            : null;
        if (fileAction) {
          e.preventDefault();
          e.stopPropagation();
          setFileMenuOpen(false);
          setWindowMenuOpen(false);
          setHelpMenuOpen(false);
          runFileActionRef.current(fileAction as CueDesktopFileAction);
          return;
        }
      }

      const action = matchTransportShortcut(e, shortcutBindingsRef.current);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();

      // Desktop: letter keys are owned by the Electron before-input bridge.
      // Running them here too double-toggles Follow/Snap/Loop on Windows
      // (DOM often races ahead of async IPC even after preventDefault).
      if (isDesktopShell) {
        const binding = shortcutBindingsRef.current[action];
        const letterOwnedByBridge =
          binding.code.startsWith("Key") || /^[a-z]$/i.test(binding.key);
        if (letterOwnedByBridge) return;
      }

      // preventDefault stops focused <button> from also synthesizing click
      // (double toggle → Space looks dead). Chase-only Sync ignores play.
      runShortcutAction(
        action === "placeCue" && e.altKey ? "placeCueFree" : action,
      );
    };

    /** Suppress duplicate bridge deliveries (IPC + CustomEvent). */
    const recentBridgeRef: {
      current: { action: string; at: number } | null;
    } = { current: null };

    const runDesktopAction = (action: string) => {
      if (exportOpenRef.current) return;
      // Electron before-input still nudges IPC for bare letters; suppress while
      // typing so remapped C/N/… do not steal section-rename / cue-label keys.
      if (
        isTextEntryTarget(document.activeElement) ||
        isTextEntryTarget(document.querySelector(":focus"))
      ) {
        return;
      }
      // Legacy aliases from older Electron builds.
      let normalized: ShortcutAction | "placeCueFree" = action as ShortcutAction;
      if (action === "toggle-click") normalized = "click";
      else if (action === "place-cue") normalized = "placeCue";
      else if (action === "place-cue-free" || action === "placeCueFree") {
        normalized = "placeCueFree";
      }
      const recent = recentBridgeRef.current;
      if (
        recent &&
        recent.action === normalized &&
        performance.now() - recent.at < 120
      ) {
        return;
      }
      recentBridgeRef.current = {
        action: normalized,
        at: performance.now(),
      };
      runShortcutAction(
        normalized,
        normalized === "placeCueFree",
      );
    };

    const onDesktopShortcut = (ev: Event) => {
      const detail = (ev as CustomEvent<{ action?: string }>).detail;
      if (detail?.action) runDesktopAction(detail.action);
    };

    document.addEventListener("keydown", onKeyDown, true);
    // Prefer preload IPC. CustomEvent only when onShortcut is missing (stale preload) —
    // listening to BOTH double-toggles every bare letter on Windows.
    const unsubDesktop = window.cueDesktop?.onShortcut((action) => {
      runDesktopAction(action);
    });
    const useShortcutCustomEvent = !window.cueDesktop?.onShortcut;
    if (useShortcutCustomEvent) {
      window.addEventListener("cuedesigner-shortcut", onDesktopShortcut);
    }
    // Prefer preload IPC for File/Help actions. CustomEvent:
    // - full fallback when onFileAction is missing
    // - dual-path for Timecode / Help when IPC is live (stale preloads may drop
    //   newer actions from FILE_ACTIONS while main still dual-dispatches them)
    const dualPathFileActions = new Set([
      "import-audio",
      "save-as",
      "timecode",
      "audio-io",
      "midi-io",
      "ma3-sync",
      "eos-io",
      "magicq-follow",
      "hog-go",
      "avolites-go",
      "network-io",
      "raw-io",
      "tempo-track",
      "sections-track",
      "osc-log",
      "cue-library",
      "setlist",
      "help",
      "shortcuts",
      "help-alpha",
    ]);
    // Main sends each string action over IPC *and* as a CustomEvent; toggle
    // actions (Setlist, Tempo/Sections Track) must run once per menu click.
    const recentFile: { current: { action: string; at: number } | null } = {
      current: null,
    };
    const dispatchFileAction = (payload: CueDesktopFilePayload) => {
      if (typeof payload === "string") {
        const recent = recentFile.current;
        const now = performance.now();
        if (recent && recent.action === payload && now - recent.at < 350) {
          return;
        }
        recentFile.current = { action: payload, at: now };
      }
      runFileActionRef.current(payload);
    };
    const unsubFile = window.cueDesktop?.onFileAction?.(dispatchFileAction);
    const hasFileIpc = Boolean(window.cueDesktop?.onFileAction);
    const onDesktopFile = (ev: Event) => {
      const detail = (ev as CustomEvent<CueDesktopFilePayload>).detail;
      if (detail == null) return;
      if (
        hasFileIpc &&
        (typeof detail !== "string" || !dualPathFileActions.has(detail))
      ) {
        return;
      }
      dispatchFileAction(detail);
    };
    window.addEventListener("cuedesigner-file", onDesktopFile);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (useShortcutCustomEvent) {
        window.removeEventListener("cuedesigner-shortcut", onDesktopShortcut);
      }
      window.removeEventListener("cuedesigner-file", onDesktopFile);
      unsubDesktop?.();
      unsubFile?.();
    };
  }, [isDesktopShell]);

  // Dismiss shortcut help when clicking outside the popover (HIG: light dismiss).
  useEffect(() => {
    if (!helpOpen) {
      setShortcutSettingsOpen(false);
      return;
    }
    const onPointerDown = (e: PointerEvent) => {
      const root = helpPopoverRef.current;
      if (!root) return;
      if (e.target instanceof Node && root.contains(e.target)) return;
      setHelpOpen(false);
      setShortcutSettingsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [helpOpen]);

  // Dismiss in-app File / Window menus on outside click.
  useEffect(() => {
    if (!fileMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = fileMenuRef.current;
      if (!root) return;
      if (e.target instanceof Node && root.contains(e.target)) return;
      setFileMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [fileMenuOpen]);

  useEffect(() => {
    if (!songMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = songMenuRef.current;
      if (!root) return;
      if (e.target instanceof Node && root.contains(e.target)) return;
      setSongMenuOpen(false);
      setSongRenameDraft(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [songMenuOpen]);

  useEffect(() => {
    if (!windowMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = windowMenuRef.current;
      if (!root) return;
      if (e.target instanceof Node && root.contains(e.target)) return;
      setWindowMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [windowMenuOpen]);

  useEffect(() => {
    if (!helpMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const root = helpMenuRef.current;
      if (!root) return;
      if (e.target instanceof Node && root.contains(e.target)) return;
      setHelpMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [helpMenuOpen]);

  // ── Project I/O: per-song media, save/open/share, tempo MIDI ───────
  const clearPlaybackMedia = useCallback(() => {
    if (mediaUrlRef.current) {
      URL.revokeObjectURL(mediaUrlRef.current);
      mediaUrlRef.current = null;
    }
    setMediaUrl(null);
    setWaveform(null);
    mediaBlobRef.current = null;
    mediaMetaRef.current = null;
  }, []);

  const showPlaybackBlob = useCallback((blob: Blob, meta: SongMediaMeta) => {
    if (mediaUrlRef.current) URL.revokeObjectURL(mediaUrlRef.current);
    const objectUrl = URL.createObjectURL(blob);
    mediaUrlRef.current = objectUrl;
    mediaBlobRef.current = blob;
    mediaMetaRef.current = meta;
    setMediaUrl(objectUrl);
    setWaveform(null);
    // Decode from the Blob directly — fetch(blob:) is blocked by CSP connect-src.
    loadWaveformData(blob)
      .then((w) => {
        if (mediaBlobRef.current === blob) setWaveform(w);
      })
      .catch(() => undefined);
  }, []);

  /** Where a song's audio comes from: session cache → file → Media folder → browser. */
  const resolveSongMedia = useCallback(
    async (
      d: Project,
      song: Song,
      opts?: { disk?: boolean },
    ): Promise<{ blob: Blob; meta: SongMediaMeta } | null> => {
      const ref = song.media;
      if (!ref) return null;
      const cached = mediaCacheRef.current.get(ref.id);
      if (cached) return cached;
      const fallbackMime = ref.mimeType || "application/octet-stream";
      const sources = mediaSourcesRef.current;

      const dataUrl = sources.embedded?.[ref.id];
      if (dataUrl) {
        const blob = await dataUrlToBlob(dataUrl);
        return {
          blob,
          meta: { name: ref.name, mimeType: ref.mimeType || blob.type || fallbackMime },
        };
      }
      const packaged = sources.shared?.[ref.id];
      if (packaged) {
        const src = packaged.bytes;
        const ab = src.buffer.slice(
          src.byteOffset,
          src.byteOffset + src.byteLength,
        ) as ArrayBuffer;
        const mimeType = packaged.mimeType || fallbackMime;
        return {
          blob: new Blob([ab], { type: mimeType }),
          meta: { name: packaged.name || ref.name, mimeType },
        };
      }
      const readFromFolder = window.cueDesktop?.readProjectMedia;
      if (readFromFolder && opts?.disk !== false) {
        const res = await readFromFolder({ file: ref.file, name: ref.name }).catch(
          () => null,
        );
        if (res?.ok) {
          if (res.viaMediaFolder) onDiskMediaRef.current.add(ref.id);
          const mimeType = ref.mimeType || res.mimeType || fallbackMime;
          return {
            blob: new Blob([res.data], { type: mimeType }),
            meta: { name: ref.name, mimeType },
          };
        }
      }
      const stored = await getSongMedia(d.id, ref.id, ref.name).catch(() => null);
      if (stored) {
        return {
          blob: stored.blob,
          meta: { name: stored.name, mimeType: stored.mimeType },
        };
      }
      return null;
    },
    [],
  );

  /** Load the active song's audio into the player. */
  const loadActiveSongMedia = useCallback(
    async (d: Project): Promise<"loaded" | "missing" | "none" | "stale"> => {
      const seq = ++mediaLoadSeqRef.current;
      const song = getActiveSong(d);
      if (!song.media) {
        clearPlaybackMedia();
        return "none";
      }
      const found = await resolveSongMedia(d, song).catch(() => null);
      if (seq !== mediaLoadSeqRef.current) return "stale";
      if (!found) {
        clearPlaybackMedia();
        return "missing";
      }
      mediaCacheRef.current.set(song.media.id, found);
      showPlaybackBlob(found.blob, found.meta);
      return "loaded";
    },
    [clearPlaybackMedia, resolveSongMedia, showPlaybackBlob],
  );

  /**
   * Warm the session audio cache for the songs around the active slot so the
   * next switch is instant. Reads bytes only (no decode), one at a time, and
   * stops once the session cache would pass its memory budget.
   */
  const warmKey = useMemo(() => {
    const slots = setlistSlots(doc);
    const at = activeSlotIndex(doc);
    const centre = at >= 0 ? at : 0;
    return slots
      .slice(Math.max(0, centre - 1), centre + 3)
      .filter((slot) => slot.song.id !== doc.activeSongId && slot.song.media)
      .map((slot) => slot.song.id)
      .join("|");
  }, [doc]);
  useEffect(() => {
    if (!warmKey) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      for (const songId of warmKey.split("|")) {
        if (cancelled) return;
        const d = docRef.current;
        const song = getSong(d, songId);
        if (!song?.media || mediaCacheRef.current.has(song.media.id)) continue;
        let cached = 0;
        for (const entry of mediaCacheRef.current.values()) cached += entry.blob.size;
        if (cached >= MEDIA_WARM_BUDGET_BYTES) return;
        const found = await resolveSongMedia(d, song).catch(() => null);
        if (cancelled || !found) continue;
        if (cached + found.blob.size > MEDIA_WARM_BUDGET_BYTES) return;
        const current = getSong(docRef.current, songId);
        if (current?.media?.id === song.media.id) {
          mediaCacheRef.current.set(song.media.id, found);
        }
      }
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [warmKey, resolveSongMedia]);

  /** Keep imported audio: Media folder on desktop, browser cache otherwise. */
  const persistSongMedia = async (
    d: Project,
    ref: MediaRef,
    blob: Blob,
    meta: SongMediaMeta,
  ): Promise<"folder" | "browser" | "memory"> => {
    mediaCacheRef.current.set(ref.id, { blob, meta });
    const write = window.cueDesktop?.writeProjectMedia;
    if (write && ref.file) {
      const res = await write({ file: ref.file, data: await blob.arrayBuffer() }).catch(
        () => null,
      );
      if (res?.ok) {
        onDiskMediaRef.current.add(ref.id);
        return "folder";
      }
    }
    try {
      await putSongMedia(d.id, ref.id, blob, meta);
      return "browser";
    } catch {
      return "memory";
    }
  };

  const isDesktopMediaFolder = () =>
    Boolean(window.cueDesktop?.saveFile && window.cueDesktop?.readProjectMedia);

  const onImportAudio = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!allowShowEdit("importAudio", "import audio")) return;
    try {
      setStatus(`Loading ${file.name}…`);
      const loaded = await loadAudioFile(file);
      URL.revokeObjectURL(loaded.objectUrl);
      const mimeType = loaded.mimeType;
      const meta = { name: loaded.name, mimeType };
      const mediaRef: MediaRef = {
        id: createId(),
        name: loaded.name,
        mimeType,
        durationSec: loaded.durationSec,
      };
      const base = docRef.current;
      let next = applyProjectView(
        base,
        setProjectMedia(projectViewForSong(base), mediaRef),
      );
      if (isDesktopMediaFolder()) next = ensureMediaFileNames(next);
      const previousMedia = getActiveSong(base).media;
      if (previousMedia) {
        mediaCacheRef.current.delete(previousMedia.id);
        onDiskMediaRef.current.delete(previousMedia.id);
        void deleteSongMedia(base.id, previousMedia.id).catch(() => undefined);
      }
      docRef.current = next;
      setDoc(next);
      const activeRef = getActiveSong(next).media ?? mediaRef;
      mediaLoadSeqRef.current += 1;
      showPlaybackBlob(file, meta);
      setCurrentTime(0);
      setPlaying(false);
      const where = await persistSongMedia(next, activeRef, file, meta);
      const keep =
        where === "folder"
          ? "Copied into the project Media folder."
          : isDesktopMediaFolder()
            ? "Will be copied into the project Media folder on Save."
            : where === "browser"
              ? "Media cached offline in this browser."
              : "Media kept in memory for this session.";
      setStatus(
        `Imported ${loaded.name} (${formatAbsoluteTime(loaded.durationSec)}). ${keep}`,
      );
    } catch (err) {
      setStatus(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const importTempoMidiFromFile = useCallback(
    async (file: File) => {
      if (!allowShowEdit("projectSettings", "tempo map")) return;
      try {
        setStatus(`Importing tempo MIDI ${file.name}…`);
        const bytes = new Uint8Array(await file.arrayBuffer());
        const imported = importTempoMapFromMidi(bytes, {
          anchorSec: project.settings.downbeatOffsetSec,
          fallbackBpm: project.settings.bpm,
        });
        const priorTempoMap = tempoMapFromSettings(project.settings);
        const unchanged = sameTempoMap(priorTempoMap, imported.tempoMap);
        // Tempo Track is the primary editor after MIDI import — never force-open
        // the Grid drawer (dense Logic/Cubase maps belong on the track lane).
        setTempoTrackVisible(true);
        saveTempoTrackVisible(true);
        setHelpOpen(false);
        setProject((p) =>
          updateSettings(p, {
            tempoMap: imported.tempoMap,
            bpm: imported.bpm,
            tempoGeometry: "cubase",
          }),
        );
        const geomNote = [
          imported.rampCount > 0
            ? `${imported.rampCount} ramp${imported.rampCount === 1 ? "" : "s"}`
            : null,
          imported.jumpCount > 0
            ? `${imported.jumpCount} jump${imported.jumpCount === 1 ? "" : "s"}`
            : null,
        ]
          .filter(Boolean)
          .join(", ");
        const startNote = imported.usedFallbackAtStart
          ? ` Prepended ${imported.bpm} BPM at the current downbeat because the MIDI file's first explicit tempo change starts later.`
          : "";
        const visibleNote =
          imported.tempoMap.length <= 1
            ? " This MIDI file carries only a single effective tempo point, so the track may look unchanged if the project BPM already matched it."
            : "";
        if (unchanged) {
          setStatus(
            `Imported ${file.name}, but the resulting tempo map matches the current project map.${visibleNote}`,
          );
          return;
        }
        const trackNote = " Tempo track shown.";
        setStatus(
          `Imported ${imported.sourceEventCount} MIDI tempo event${imported.sourceEventCount === 1 ? "" : "s"} from ${file.name} into ${imported.importedEventCount} ShowCueDesigner tempo point${imported.importedEventCount === 1 ? "" : "s"}${geomNote ? ` (${geomNote})` : ""}.${startNote}${visibleNote}${trackNote}`,
        );
      } catch (err) {
        setStatus(
          `Tempo MIDI import failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
    [allowShowEdit, project.settings],
  );

  const onImportTempoMidi = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await importTempoMidiFromFile(file);
  };

  /** Electron Save dialog when available; otherwise <a download>. */
  const deliverDownload = async (
    filename: string,
    fileBlob: Blob,
    extra?: {
      mediaFiles?: { file: string; data: ArrayBuffer }[];
      mediaManifest?: { file: string; name?: string }[];
      trackProjectPath?: boolean;
      saveAs?: boolean;
    },
  ): Promise<{ media?: { dir: string | null; written: number; copied: number; missing: string[] } } | null> => {
    const saveFile = window.cueDesktop?.saveFile;
    if (saveFile) {
      const data = await fileBlob.arrayBuffer();
      const result = await saveFile({ defaultPath: filename, data, ...extra });
      if (!result.ok) {
        if (result.reason === "canceled") {
          setStatus("Save canceled.");
          return null;
        }
        setStatus("Save failed (desktop dialog).");
        return null;
      }
      return { media: result.media };
    }
    downloadBlob(filename, fileBlob);
    return {};
  };

  const onSaveProject = async (opts?: { saveAs?: boolean }) => {
    const desktop = isDesktopMediaFolder();
    let touched = touchProject(docRef.current);
    if (desktop) touched = ensureMediaFileNames(touched);

    const embedded: Record<string, string> = {};
    const mediaFiles: { file: string; data: ArrayBuffer }[] = [];
    const mediaManifest: { file: string; name?: string }[] = [];
    const sentIds: string[] = [];
    const notEmbedded: string[] = [];
    let embeddedBytes = 0;
    let withMedia = 0;
    let withoutBytes = 0;

    try {
      for (const song of touched.songs) {
        const ref = song.media;
        if (!ref) continue;
        withMedia += 1;
        if (desktop) {
          if (ref.file) mediaManifest.push({ file: ref.file, name: ref.name });
          if (onDiskMediaRef.current.has(ref.id) || !ref.file) continue;
          // Not yet in the Media folder: send bytes we hold; main copies the rest.
          const found = await resolveSongMedia(touched, song, { disk: false });
          if (!found) continue;
          mediaCacheRef.current.set(ref.id, found);
          mediaFiles.push({ file: ref.file, data: await found.blob.arrayBuffer() });
          sentIds.push(ref.id);
          continue;
        }
        const found = await resolveSongMedia(touched, song);
        if (!found) {
          withoutBytes += 1;
          continue;
        }
        mediaCacheRef.current.set(ref.id, found);
        await putSongMedia(touched.id, ref.id, found.blob, found.meta).catch(
          () => undefined,
        );
        if (
          found.blob.size <= MEDIA_EMBED_MAX_BYTES &&
          embeddedBytes + found.blob.size <= MEDIA_EMBED_TOTAL_MAX_BYTES
        ) {
          embedded[ref.id] = await blobToDataUrl(found.blob);
          embeddedBytes += found.blob.size;
        } else {
          notEmbedded.push(ref.name);
        }
      }
    } catch (err) {
      setStatus(
        `Save: could not prepare media (${err instanceof Error ? err.message : String(err)}). Retry or re-import.`,
      );
      return;
    }

    const fileBlob = projectDownloadBlob(
      touched,
      Object.keys(embedded).length > 0 ? embedded : undefined,
    );
    const filename = `${touched.name.replace(/[^\w.-]+/g, "_") || "show"}.socd`;
    const saved = await deliverDownload(
      filename,
      fileBlob,
      desktop
        ? {
            mediaFiles,
            mediaManifest,
            trackProjectPath: true,
            saveAs: opts?.saveAs,
          }
        : undefined,
    );
    if (!saved) return;

    const fileById = new Map<string, string>();
    for (const song of touched.songs) {
      if (song.media?.file) fileById.set(song.media.id, song.media.file);
    }
    setDoc((d) => {
      const out: Project = {
        ...d,
        updatedAt: touched.updatedAt,
        songs: d.songs.map((song) =>
          song.media && !song.media.file && fileById.has(song.media.id)
            ? { ...song, media: { ...song.media, file: fileById.get(song.media.id) } }
            : song,
        ),
      };
      docRef.current = out;
      return out;
    });

    const songNote =
      touched.songs.length > 1 ? ` (${touched.songs.length} songs)` : "";
    if (withMedia === 0) {
      setStatus(`Project saved${songNote}. Offline — no network used.`);
      return;
    }
    if (desktop) {
      const m = saved.media;
      const missing = m?.missing ?? [];
      const missingSet = new Set(missing);
      for (const song of touched.songs) {
        const ref = song.media;
        if (ref?.file && !missingSet.has(ref.file)) {
          onDiskMediaRef.current.add(ref.id);
        }
      }
      for (const id of sentIds) onDiskMediaRef.current.add(id);
      const folder = mediaFolderNameForProject(filename);
      const moved = (m?.written ?? 0) + (m?.copied ?? 0);
      setStatus(
        missing.length > 0
          ? `Project saved${songNote}. Audio is kept in “${folder}” next to the .socd — ${missing.length} file${missing.length === 1 ? " is" : "s are"} missing (${missing.slice(0, 3).join(", ")}${missing.length > 3 ? "…" : ""}); re-import that audio.`
          : `Project saved${songNote}. Audio is kept in “${folder}” next to the .socd${moved > 0 ? ` (${moved} file${moved === 1 ? "" : "s"} updated)` : ""}. Offline — no network used.`,
      );
      return;
    }
    const embeddedCount = Object.keys(embedded).length;
    if (notEmbedded.length === 0 && withoutBytes === 0) {
      setStatus(
        `Project saved${songNote} with embedded media (${formatBytes(embeddedBytes)}). Offline — no network used.`,
      );
    } else if (embeddedCount > 0 || notEmbedded.length > 0) {
      setStatus(
        `Project saved${songNote}. ${embeddedCount} track${embeddedCount === 1 ? "" : "s"} embedded; ${notEmbedded.length + withoutBytes} kept in this browser (IndexedDB) — over the ${formatBytes(MEDIA_EMBED_MAX_BYTES)} embed limit or missing. Use Share, or the desktop app’s Media folder, for large shows.`,
      );
    } else {
      setStatus(
        "Project saved without media bytes. Re-import audio if playback is missing after reopen.",
      );
    }
  };

  /** Reset the playhead / selection / loop so a different song starts clean. */
  const resetSongTransientState = useCallback(() => {
    audioRef.current?.pause();
    setPlaying(false);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    consoleFirePrevTRef.current = 0;
    setLoopA(null);
    setLoopB(null);
    setSelectedCueIds([]);
    setSelectedSectionId(null);
    setCopyPanelOpen(false);
    setCopyTargetDeptIds([]);
  }, []);

  const songMediaStatus = (
    d: Project,
    state: "loaded" | "missing" | "none" | "stale",
  ): string => {
    const song = getActiveSong(d);
    if (state === "missing" && song.media) {
      return ` Audio missing (“${song.media.name}”): put it in the project’s Media folder (${song.media.file ?? song.media.name}) or re-import.`;
    }
    if (state === "loaded") return " Audio ready.";
    return "";
  };

  /** Make `next` the open document and load its active song’s audio. */
  const adoptDocument = async (
    next: Project,
    sources: MediaSources,
  ): Promise<"loaded" | "missing" | "none" | "stale"> => {
    mediaLoadSeqRef.current += 1;
    mediaCacheRef.current.clear();
    onDiskMediaRef.current.clear();
    mediaSourcesRef.current = sources;
    resetSongTransientState();
    setDeskGoStatus(NO_DESK_GO_STATUS);
    setRawSendStatus(NO_SEND_STATUS);
    setActiveDeptId(next.departments[0]?.id ?? "");
    setPlaceDeptIds(next.departments[0]?.id ? [next.departments[0].id] : []);
    docRef.current = next;
    setDoc(next);
    clearPlaybackMedia();
    return loadActiveSongMedia(next);
  };

  /** Switch the active song (allowed in Show Mode — it only navigates). */
  const activateSongDoc = async (next: Project) => {
    resetSongTransientState();
    docRef.current = next;
    setDoc(next);
    clearPlaybackMedia();
    return loadActiveSongMedia(next);
  };

  const switchSong = async (songId: string, itemId?: string) => {
    const d = docRef.current;
    if (!getSong(d, songId)) return;
    const next = setActiveSong(d, songId, itemId);
    if (next === d) return;
    const followingTc = chaseOnly && d.settings.tcAutoSelect;
    if (followingTc) {
      tcSelectorRef.current.reset();
      setTcHold(true);
    }
    const state = await activateSongDoc(next);
    const label = songSwitcherLabel(next);
    setStatus(
      `Song ${label.slot}/${label.total}: ${label.title}.${songMediaStatus(next, state)}${
        followingTc ? " TC auto-select held — use Resume TC Auto to follow timecode again." : ""
      }`,
    );
  };

  const holdCurrentSong = () => {
    tcSelectorRef.current.reset();
    setTcHold(true);
    const label = songSwitcherLabel(docRef.current);
    setStatus(`Holding “${label.title}” — incoming timecode will not switch songs.`);
  };

  const resumeTcAuto = () => {
    tcSelectorRef.current.reset();
    setTcHold(false);
    setStatus("TC auto-select resumed — the song follows incoming timecode.");
  };

  /** Switch songs because incoming TC entered another song's range. */
  const autoSelectSongFromTc = (match: TcMatch, showSec: number) => {
    const d = docRef.current;
    const w = match.window;
    const next = setActiveSong(
      d,
      w.songId,
      w.itemId.startsWith("song:") ? undefined : w.itemId,
    );
    if (next === d) return;
    tcEntryRef.current = { showSec };
    // Safety net: never leave the entry guard armed if no re-render settles it.
    window.setTimeout(settleTcEntry, 500);
    void activateSongDoc(next).then((state) => {
      const label = songSwitcherLabel(next);
      setStatus(
        `TC → Song ${label.slot}/${label.total}: ${label.title}${
          match.phase === "preroll"
            ? ` (pre-roll ${match.preRollRemainingSec.toFixed(1)}s)`
            : ""
        }.${songMediaStatus(next, state)}`,
      );
    });
  };

  tcFrameHandlerRef.current = (ev) => {
    const setLive = (live: TcLiveState) => {
      const key = JSON.stringify(live);
      if (key === tcLiveKeyRef.current) return;
      tcLiveKeyRef.current = key;
      setTcLive(live);
    };
    const d = docRef.current;
    if (ev.source === "internal" || !d.settings.tcAutoSelect || tcHoldRef.current) {
      tcSelectorRef.current.reset();
      return;
    }
    if (ev.lock !== "locked" && ev.lock !== "freewheel") {
      tcSelectorRef.current.reset();
      return;
    }
    let cache = tcWindowsCacheRef.current;
    if (!cache || cache.doc !== d) {
      cache = { doc: d, windows: songTcWindows(d) };
      tcWindowsCacheRef.current = cache;
    }
    const slots = setlistSlots(d);
    const at = activeSlotIndex(d);
    const currentKey = at >= 0 ? slots[at]!.item.itemId : `song:${d.activeSongId}`;
    const decision = tcSelectorRef.current.update(cache.windows, ev.showSec, currentKey);
    if (decision.kind === "none") {
      setLive({ kind: "gap" });
    } else if (decision.kind === "stay") {
      const m = decision.match;
      setLive(
        m.phase === "preroll"
          ? {
              kind: "preroll",
              slot: m.window.slot,
              name: m.window.name,
              secs: Math.round(m.preRollRemainingSec * 10) / 10,
            }
          : { kind: "in", slot: m.window.slot, name: m.window.name },
      );
    } else if (decision.kind === "pending") {
      setLive({
        kind: "pending",
        slot: decision.match.window.slot,
        name: decision.match.window.name,
      });
    } else {
      setLive({
        kind: "in",
        slot: decision.match.window.slot,
        name: decision.match.window.name,
      });
      autoSelectSongFromTc(decision.match, ev.showSec);
    }
  };

  const commitTcMapEdit = (label: string, fn: (d: Project) => Project) => {
    if (!allowShowEdit("projectSettings", label)) return;
    const d = docRef.current;
    const next = fn(d);
    if (next === d) return;
    docRef.current = next;
    setDoc(next);
  };

  const stepSong = (delta: number) => {
    const d = docRef.current;
    const slots = setlistSlots(d);
    if (slots.length === 0) return;
    const at = activeSlotIndex(d);
    const from = at >= 0 ? at : delta >= 0 ? -1 : slots.length;
    const target = slots[from + delta];
    if (target) void switchSong(target.song.id, target.item.itemId);
  };

  const onAddSong = async () => {
    if (!allowShowEdit("editSongs", "add song")) return;
    const { project: next, song } = addSong(docRef.current, {});
    await activateSongDoc(next);
    setStatus(`Added “${song.name}”. Import audio to start programming it.`);
  };

  const onRenameSong = (songId: string, name: string) => {
    if (!allowShowEdit("editSongs", "rename song")) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = renameSong(docRef.current, songId, trimmed);
    docRef.current = next;
    setDoc(next);
  };

  const onDeleteSong = async (songId: string) => {
    if (!allowShowEdit("editSongs", "delete song")) return;
    const d = docRef.current;
    const song = getSong(d, songId);
    if (!song) return;
    if (d.songs.length <= 1) {
      setStatus("A project needs at least one song — add another before deleting this one.");
      return;
    }
    // Confirmation is inline in SetlistPanel (All Songs tab).
    const next = deleteSong(d, songId);
    if (song.media) {
      mediaCacheRef.current.delete(song.media.id);
      onDiskMediaRef.current.delete(song.media.id);
      void deleteSongMedia(d.id, song.media.id).catch(() => undefined);
    }
    if (songId === d.activeSongId) {
      await activateSongDoc(next);
    } else {
      docRef.current = next;
      setDoc(next);
    }
    setStatus(`Deleted “${song.name}”.`);
  };

  /** Commit a setlist edit; reloads audio only when the active slot changed. */
  const commitSetlistEdit = async (next: Project) => {
    const d = docRef.current;
    if (next === d) return;
    if (next.activeSongId !== d.activeSongId || next.activeItemId !== d.activeItemId) {
      await activateSongDoc(next);
      return;
    }
    docRef.current = next;
    setDoc(next);
  };

  const onSetlistMoveItem = (itemId: string, toIndex: number) => {
    if (!allowShowEdit("editSongs", "reorder setlist")) return;
    void commitSetlistEdit(moveSetlistItem(docRef.current, itemId, toIndex));
  };

  const onSetlistRemoveItem = (itemId: string) => {
    if (!allowShowEdit("editSongs", "remove song from setlist")) return;
    const d = docRef.current;
    const slot = setlistSlots(d).find((s) => s.item.itemId === itemId);
    if (!slot) return;
    void commitSetlistEdit(removeSetlistItem(d, itemId));
    setStatus(`Removed “${slot.song.name}” from ${getActiveSetlist(d).name}. The song stays in the project.`);
  };

  const onSetlistAddSong = (songId: string) => {
    if (!allowShowEdit("editSongs", "add song to setlist")) return;
    const d = docRef.current;
    const song = getSong(d, songId);
    if (!song) return;
    const { project: next, item } = addSongToSetlist(d, songId);
    if (!item) return;
    void commitSetlistEdit(next);
    setStatus(`Added “${song.name}” to ${getActiveSetlist(d).name}.`);
  };

  const onSetlistRecall = (setlistId: string) => {
    const d = docRef.current;
    if (setlistId === d.activeSetlistId) return;
    const next = setActiveSetlist(d, setlistId);
    void commitSetlistEdit(next);
    setStatus(`Setlist “${getActiveSetlist(next).name}” recalled.`);
  };

  const onSetlistNew = (name: string) => {
    if (!allowShowEdit("editSongs", "create setlist")) return;
    const { project: next, setlist } = createNamedSetlist(docRef.current, name);
    void commitSetlistEdit(next);
    setStatus(`Created setlist “${setlist.name}”.`);
  };

  const onSetlistSaveAs = (name: string) => {
    if (!allowShowEdit("editSongs", "save setlist")) return;
    const { project: next, setlist } = saveSetlistAs(docRef.current, name);
    void commitSetlistEdit(next);
    setStatus(`Saved the current order as “${setlist.name}”.`);
  };

  const onSetlistDuplicate = (setlistId: string) => {
    if (!allowShowEdit("editSongs", "duplicate setlist")) return;
    const out = duplicateSetlist(docRef.current, setlistId);
    if (!out) return;
    void commitSetlistEdit(out.project);
    setStatus(`Duplicated as “${out.setlist.name}”.`);
  };

  const onSetlistRename = (setlistId: string, name: string) => {
    if (!allowShowEdit("editSongs", "rename setlist")) return;
    void commitSetlistEdit(renameSetlist(docRef.current, setlistId, name));
  };

  const onSetlistDelete = (setlistId: string) => {
    if (!allowShowEdit("editSongs", "delete setlist")) return;
    const d = docRef.current;
    const list = d.setlists.find((l) => l.id === setlistId);
    if (!list) return;
    if (d.setlists.length <= 1) {
      setStatus("A project keeps at least one setlist.");
      return;
    }
    if (
      !window.confirm(
        `Delete setlist “${list.name}”? Its songs stay in the project and in other setlists.`,
      )
    ) {
      return;
    }
    void commitSetlistEdit(deleteSetlist(d, setlistId));
    setStatus(`Deleted setlist “${list.name}”. Songs were kept.`);
  };

  const openProjectFromFile = async (
    file: File,
    opts?: { fromNativeDialog?: boolean },
  ) => {
    try {
      const text = await file.text();
      const { project: loaded, mediaDataUrls } = deserializeProject(text);
      if (!opts?.fromNativeDialog) {
        const diskPath = window.cueDesktop?.getPathForFile?.(file);
        if (diskPath) window.cueDesktop?.setProjectPath?.(diskPath);
        else window.cueDesktop?.clearProjectPath?.();
      }
      setEditMode("edit");
      const state = await adoptDocument(loaded, { embedded: mediaDataUrls });
      const cueTotal = loaded.songs.reduce((n, s) => n + s.cues.length, 0);
      const songNote =
        loaded.songs.length > 1 ? `${loaded.songs.length} songs, ` : "";
      setStatus(
        `Opened ${loaded.name} (${songNote}${cueTotal} cues).${songMediaStatus(loaded, state)}`,
      );
    } catch (err) {
      setStatus(`Open failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const onOpenProject = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await openProjectFromFile(file);
  };

  const onNewProject = () => {
    if (!allowShowEdit("newProject", "new project")) return;
    const previousId = docRef.current.id;
    mediaLoadSeqRef.current += 1;
    clearPlaybackMedia();
    mediaCacheRef.current.clear();
    onDiskMediaRef.current.clear();
    mediaSourcesRef.current = {};
    window.cueDesktop?.clearProjectPath?.();
    void deleteProjectMedia(previousId).catch(() => undefined);
    const p = createProject("Untitled Show");
    docRef.current = p;
    setDoc(p);
    setEditMode("edit");
    setActiveDeptId(p.departments[0]?.id ?? "");
    setPlaceDeptIds(p.departments[0]?.id ? [p.departments[0].id] : []);
    resetSongTransientState();
    setDeskGoStatus(NO_DESK_GO_STATUS);
    setRawSendStatus(NO_SEND_STATUS);
    setStatus("New project created.");
  };

  /** Portable team handoff: .socd.zip with project.json + media/ + README (no size cap). */
  const onShareProject = async () => {
    const touched = touchProject(docRef.current);
    setDoc((d) => {
      const out = { ...d, updatedAt: touched.updatedAt };
      docRef.current = out;
      return out;
    });
    try {
      const mediaFiles: { mediaId: string; bytes: Uint8Array; name: string; mimeType: string }[] = [];
      let missingAudio = 0;
      let mediaTotal = 0;
      for (const song of touched.songs) {
        const ref = song.media;
        if (!ref) continue;
        const found = await resolveSongMedia(touched, song);
        if (!found) {
          missingAudio += 1;
          continue;
        }
        mediaCacheRef.current.set(ref.id, found);
        if (!window.cueDesktop?.readProjectMedia) {
          await putSongMedia(touched.id, ref.id, found.blob, found.meta).catch(
            () => undefined,
          );
        }
        mediaTotal += found.blob.size;
        mediaFiles.push({
          mediaId: ref.id,
          bytes: new Uint8Array(await found.blob.arrayBuffer()),
          name: found.meta.name || ref.name,
          mimeType: found.meta.mimeType || ref.mimeType || "application/octet-stream",
        });
      }

      const packed = buildSharePackage({ project: touched, mediaFiles });
      const zipBlob = buildZipBlob(packed.entries);
      const saved = await deliverDownload(packed.filename, zipBlob);
      if (!saved) return;

      if (mediaFiles.length > 0) {
        setStatus(
          `Shared ${packed.filename} (${formatBytes(zipBlob.size)}, ${mediaFiles.length} track${mediaFiles.length === 1 ? "" : "s"} ${formatBytes(mediaTotal)})${missingAudio > 0 ? `; ${missingAudio} song${missingAudio === 1 ? " has" : "s have"} no audio on this machine` : ""}. Copy via USB / Drive / Dropbox — teammate uses Open shared.`,
        );
      } else if (missingAudio > 0) {
        setStatus(
          `Shared ${packed.filename} without media bytes. Teammate must Import audio after Open shared.`,
        );
      } else {
        setStatus(
          `Shared ${packed.filename} (cues only). Offline handoff — no network used.`,
        );
      }
    } catch (err) {
      setStatus(
        `Share failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const openSharedFromFile = async (file: File) => {
    try {
      setStatus(`Opening shared package ${file.name}…`);
      const zipEntries = await readZipEntries(file);
      const parsed = parseSharePackage(zipEntries);
      const loaded = parsed.project;
      window.cueDesktop?.clearProjectPath?.();

      const sharedMode = resolveSharedOpenEditMode(parsed.preferShowMode);
      setEditMode(sharedMode);
      const state = await adoptDocument(loaded, {
        embedded: parsed.mediaDataUrls,
        shared: parsed.mediaFiles,
      });
      const cueTotal = loaded.songs.reduce((n, s) => n + s.cues.length, 0);
      const songNote =
        loaded.songs.length > 1 ? `${loaded.songs.length} songs, ` : "";
      const modeNote =
        sharedMode === "show"
          ? ` ${SHOW_MODE_BANNER}.`
          : " Opened in Edit Mode (package preferShowMode=false).";
      setStatus(
        `Opened shared show ${loaded.name} (${songNote}${cueTotal} cues).${modeNote}${
          state === "loaded"
            ? " Audio restored from package — play/scrub ready."
            : songMediaStatus(loaded, state)
        }`,
      );
    } catch (err) {
      setStatus(
        `Open shared failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const onOpenSharedPackage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await openSharedFromFile(file);
  };

  const fileFromBase64 = (name: string, base64: string, mime: string): File => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], name, { type: mime });
  };

  // ── Cues: select/place, library, lane pointer drag ─────────────────
  const selectCue = (cueId: string, opts?: { toggle?: boolean }) => {
    setSelectedCueIds((prev) => {
      if (opts?.toggle) {
        if (prev.includes(cueId)) {
          return prev.filter((id) => id !== cueId);
        }
        return [...prev, cueId];
      }
      return [cueId];
    });
    setRightRailTab((tab) => (tab === "library" ? tab : "inspector"));
  };

  const placeAtPlayhead = (bypassSnap = false) => {
    if (!allowShowEdit("createCue", "create cue")) return;
    const targets =
      placeDeptIds.length > 0
        ? placeDeptIds
        : activeDeptId
          ? [activeDeptId]
          : [];
    if (targets.length === 0) return;
    const tAbs = applySnap(currentTime, project.settings, bypassSnap);
    // Build outside setState so Strict Mode cannot double-run idFactory.
    const { cues: nextCues, createdIds } = placeCuesOnDepartments(
      project.cues,
      {
        tAbs,
        departmentIds: targets,
        idFactory: createId,
        label: "Cue",
      },
    );
    if (createdIds.length === 0) return;
    setProject((p) => touchProject({ ...p, cues: nextCues }));
    setSelectedCueIds(createdIds);
    setRightRailTab("inspector");
    const snapNote =
      bypassSnap || !project.settings.snapEnabled ? " — free" : " — snapped";
    const deptNote =
      createdIds.length > 1
        ? ` on ${createdIds.length} departments`
        : "";
    setStatus(
      `Placed cue${createdIds.length > 1 ? "s" : ""} at ${formatTime(tAbs, timeMode, project.settings)}${deptNote}${snapNote}`,
    );
  };
  placeAtPlayheadRef.current = placeAtPlayhead;

  const persistCueLibrary = useCallback((next: CueLibraryStore) => {
    setCueLibrary(next);
    saveCueLibrary(next);
  }, []);

  const persistOscLibrary = useCallback((next: OscLibrary) => {
    setOscLibrary(next);
    void saveOscLibrary(next);
  }, []);

  // Hydrate per-machine audio I/O prefs (desktop userData / localStorage).
  useEffect(() => {
    let cancelled = false;
    void loadAudioIoPrefs().then(({ prefs }) => {
      if (cancelled) return;
      setAudioIoMachine(prefs);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate personal OSC library from Electron userData when available.
  useEffect(() => {
    let cancelled = false;
    void loadOscLibrary().then(({ library, source }) => {
      if (cancelled) return;
      setOscLibrary(library);
      setOscLibrarySource(source);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveSelectedCueToLibrary = useCallback(() => {
    const cue =
      selectedCueIds.length === 1
        ? project.cues.find((c) => c.id === selectedCueIds[0])
        : undefined;
    if (!cue) return;
    if (!allowShowEdit("updateCue", "save cue template")) return;
    const name = (librarySaveDraft ?? cue.label).trim() || cue.label;
    const entry = captureCueToLibrary(cue, name, createId);
    persistCueLibrary(upsertLibraryEntry(cueLibrary, entry));
    setLibrarySaveDraft(null);
    setCueLibraryOpen(true);
    const n = entry.console?.actions.length ?? 0;
    setStatus(
      n > 0
        ? `Saved “${entry.name}” to cue library (${n} console action${n === 1 ? "" : "s"})`
        : `Saved “${entry.name}” to cue library`,
    );
  }, [
    selectedCueIds,
    project.cues,
    librarySaveDraft,
    cueLibrary,
    persistCueLibrary,
    allowShowEdit,
  ]);

  const insertLibraryEntryAtPlayhead = useCallback(
    (entry: CueLibraryEntry) => {
      if (!allowShowEdit("createCue", "create cue")) return;
      const targets =
        placeDeptIds.length > 0
          ? placeDeptIds
          : activeDeptId
            ? [activeDeptId]
            : [];
      if (targets.length === 0) {
        setStatus("Select a Place-on department before inserting from library.");
        return;
      }
      const tAbs = applySnap(currentTime, project.settings, false);
      let nextCues = project.cues;
      const createdIds: string[] = [];
      for (const departmentId of targets) {
        const id = createId();
        const draft = draftCueFromLibraryEntry({
          entry,
          id,
          tAbs,
          departmentId,
          cueNoDept: nextDeptCueNumber(nextCues, departmentId),
          idFactory: createId,
        });
        nextCues = placeCue(nextCues, draft);
        createdIds.push(id);
      }
      if (createdIds.length === 0) return;
      setProject((p) => touchProject({ ...p, cues: nextCues }));
      setSelectedCueIds(createdIds);
      setStatus(
        `Inserted “${entry.name}” at ${formatTime(tAbs, timeMode, project.settings)}${
          createdIds.length > 1 ? ` on ${createdIds.length} departments` : ""
        }`,
      );
    },
    [
      allowShowEdit,
      placeDeptIds,
      activeDeptId,
      currentTime,
      project.settings,
      project.cues,
      timeMode,
    ],
  );

  const applyLibraryEntryToSelected = useCallback(
    (entry: CueLibraryEntry, mode: ApplyLibraryMode) => {
      if (selectedCueIds.length !== 1) {
        setStatus("Select one cue to apply a library template.");
        return;
      }
      const cueId = selectedCueIds[0]!;
      const cue = project.cues.find((c) => c.id === cueId);
      if (!cue) {
        setStatus("Select one cue to apply a library template.");
        return;
      }
      if (!allowShowEdit("updateCue", "edit cue")) return;
      const patched = applyLibraryEntryToCue(cue, entry, mode, createId);
      setProject((p) =>
        touchProject({
          ...p,
          cues: updateCue(p.cues, cue.id, {
            label: patched.label,
            note: patched.note,
            fadeSec: patched.fadeSec,
            fields: patched.fields,
            console: patched.console,
          }),
        }),
      );
      const n = patched.console?.actions.length ?? 0;
      setStatus(
        mode === "actions"
          ? `Applied console actions from “${entry.name}” (${n})`
          : `Applied template “${entry.name}” to selected cue`,
      );
    },
    [selectedCueIds, project.cues, allowShowEdit],
  );

  const onLanePointer = (e: ReactPointerEvent<HTMLDivElement>, deptId: string) => {
    const lane = e.currentTarget;
    const rect = lane.getBoundingClientRect();
    const ratio = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
    const rawT = lanePercentToTime(ratio * 100, duration || 1);
    if (e.detail === 2) {
      if (!allowShowEdit("createCue", "create cue")) return;
      // double-click places cue on that track only (Alt bypasses snap)
      const tAbs = applySnap(rawT, project.settings, e.altKey);
      const draft = createCue({
        id: createId(),
        tAbs,
        departmentId: deptId,
        cueNoDept: nextDeptCueNumber(project.cues, deptId),
      });
      setProject((p) =>
        touchProject({ ...p, cues: placeCue(p.cues, draft) }),
      );
      setSelectedCueIds([draft.id]);
      setRightRailTab("inspector");
      setActiveDeptId(deptId);
      setPlaceDeptIds((prev) =>
        prev.includes(deptId) ? prev : [...prev, deptId],
      );
      return;
    }
    seek(rawT);
    setActiveDeptId(deptId);
    setPlaceDeptIds((prev) =>
      prev.includes(deptId) ? prev : [...prev, deptId],
    );
  };

  const onCuePointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    cue: Cue,
  ) => {
    // Keep cue drag from seeking the lane or panning the zoomed timeline/waveform.
    e.stopPropagation();
    e.preventDefault();
    if (e.button !== 0) return;

    const toggleSelect = e.metaKey || e.ctrlKey;
    selectCue(cue.id, { toggle: toggleSelect });
    setActiveDeptId(cue.departmentId);
    setPlaceDeptIds((prev) =>
      prev.includes(cue.departmentId) ? prev : [...prev, cue.departmentId],
    );
    // Show Mode: select only — no drag-move / Option-drag copy
    if (editsLocked) return;
    // Option/Alt-drag at pointer-down → duplicate selection (relative offsets).
    // During a copy drag, Alt is reserved for copy (snap still applies).
    // Normal drag: Alt continues to bypass magnetic snap.
    const copyMode = e.altKey && !toggleSelect;
    dragCueIdRef.current = cue.id;

    const marker = e.currentTarget;
    marker.setPointerCapture(e.pointerId);

    // Map against the track-lane (cue % left), not .tracks (includes labels).
    const lane = marker.parentElement;
    if (!lane) return;

    const scrollEl = timelineScrollRef.current;
    const lockedScrollLeft = scrollEl?.scrollLeft ?? 0;

    const startRect = lane.getBoundingClientRect();
    const startWidth = startRect.width || 1;
    // Keep grab point relative to cue time so mousedown has zero delta.
    const pointerTAtStart = lanePercentToTime(
      ((e.clientX - startRect.left) / startWidth) * 100,
      duration || 1,
    );
    const grabOffsetT = pointerTAtStart - cue.tAbs;
    const primaryStartT = cue.tAbs;
    // Multi-select: move/copy the whole set when the grabbed cue is selected.
    // (After selectCue above, include this cue even if it wasn't yet.)
    const dragIds = (
      selectedCueIds.includes(cue.id)
        ? selectedCueIds
        : toggleSelect
          ? [...selectedCueIds, cue.id]
          : [cue.id]
    ).filter((id, i, arr) => arr.indexOf(id) === i);
    // Absolute origins so each pointermove reapplies delta from drag-start
    // (avoids stacking moveCuesByDelta on already-shifted positions).
    const originById = new Map<string, number>();
    for (const id of dragIds) {
      const src =
        id === cue.id
          ? cue
          : project.cues.find((c) => c.id === id);
      if (src) originById.set(id, src.tAbs);
    }

    const onMove = (ev: PointerEvent) => {
      if (!dragCueIdRef.current) return;
      // Reject scrollport pan that can ride along with cue drag when zoomed.
      if (scrollEl && scrollEl.scrollLeft !== lockedScrollLeft) {
        suppressScrollFollowPauseRef.current = true;
        scrollEl.scrollLeft = lockedScrollLeft;
        suppressScrollFollowPauseRef.current = false;
      }
      // Option-drag: commit on pointer-up to avoid littering intermediate copies.
      if (copyMode) return;
      const rect = lane.getBoundingClientRect();
      const width = rect.width || 1;
      const pointerT = lanePercentToTime(
        ((ev.clientX - rect.left) / width) * 100,
        duration || 1,
      );
      const raw = Math.max(0, Math.min(duration || 1, pointerT - grabOffsetT));
      setProject((p) => {
        const t = applySnap(raw, p.settings, ev.altKey);
        const delta = t - primaryStartT;
        if (dragIds.length <= 1) {
          return touchProject({
            ...p,
            cues: moveCue(p.cues, dragCueIdRef.current!, t),
          });
        }
        const next = p.cues.map((c) => {
          const origin = originById.get(c.id);
          if (origin == null) return c;
          return { ...c, tAbs: Math.max(0, origin + delta) };
        });
        return touchProject({
          ...p,
          cues: recomputeOrdinals(next),
        });
      });
    };
    const onUp = (ev: PointerEvent) => {
      if (copyMode && dragCueIdRef.current) {
        const rect = lane.getBoundingClientRect();
        const width = rect.width || 1;
        const pointerT = lanePercentToTime(
          ((ev.clientX - rect.left) / width) * 100,
          duration || 1,
        );
        const raw = Math.max(0, Math.min(duration || 1, pointerT - grabOffsetT));
        setProject((p) => {
          const t = applySnap(raw, p.settings, false);
          const delta = t - primaryStartT;
          if (Math.abs(delta) < 0.0005) {
            return p;
          }
          if (!canMutateShow(editMode, "copyCue")) {
            setStatus(showModeBlockedStatus("copy cue"));
            return p;
          }
          const { cues: nextCues, createdIds } = duplicateCuesWithDelta(p.cues, {
            sourceCueIds: dragIds,
            deltaT: delta,
            idFactory: createId,
          });
          if (createdIds.length > 0) {
            setSelectedCueIds(createdIds);
            setStatus(
              `Option-drag: copied ${createdIds.length} cue${createdIds.length === 1 ? "" : "s"} (relative positions kept).`,
            );
          }
          return touchProject({ ...p, cues: nextCues });
        });
      }
      dragCueIdRef.current = null;
      if (marker.hasPointerCapture(ev.pointerId)) {
        marker.releasePointerCapture(ev.pointerId);
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const selectedCue = project.cues.find((c) => c.id === selectedCueId) ?? null;
  /** Sections list only when the lane is on or sections already exist. */
  const showSectionsList =
    sectionsTrackVisible || project.sections.length > 0;

  const playheadPct = timeToLanePercent(currentTime, duration);

  const gridLines =
    duration > 0
      ? gridLineTimes(
          project.settings,
          duration,
          Math.min(2000, Math.ceil(500 * zoom)),
        )
      : [];

  const laneContentW = Math.max(0, scrollPortW * zoom - TRACK_LABEL_W);
  const rulerMarks =
    duration > 0
      ? timeMode === "musical"
        ? musicalRulerMarkTimes(
            project.settings,
            duration,
            laneContentW || scrollPortW,
          )
        : rulerMarkTimes(duration, laneContentW || scrollPortW)
      : [];

  const clockNow = formatTime(currentTime, timeMode, project.settings);
  const clockEnd = formatTime(duration, timeMode, project.settings);
  const tempoEvents = timelineTempoEvents;
  const tempoChip =
    tempoEvents.length > 1
      ? `${project.settings.bpm}→${tempoEvents[tempoEvents.length - 1]!.bpm}`
      : String(project.settings.bpm);
  const zoomLabel =
    zoom >= 10 ? `${Math.round(zoom)}×` : `${zoom.toFixed(1)}×`;
  const tcOffsetDisplay =
    tcOffsetDraft ??
    formatTimecode(project.settings.showTcOffsetSec, project.settings.fps);

  const countdownDeptIds =
    countdownScope === "active"
      ? activeDeptId
        ? [activeDeptId]
        : []
      : countdownScope === "placeOn"
        ? placeDeptIds
        : null;
  const nextCue = findNextCue(project.cues, currentTime, {
    departmentIds: countdownDeptIds,
  });
  const nextCueRemainSec = countdownToCueSec(nextCue, currentTime);
  const nextCueDept = nextCue
    ? project.departments.find((d) => d.id === nextCue.departmentId)
    : null;
  const loopRegionValid = isValidLoopRegion(loopA, loopB);
  const loopArmed = loopEnabled && loopRegionValid;

  // ── OSC prefs, Companion/desk GO, Wing console fire ────────────────
  const toggleShellDrawer = useCallback(
    (id: "loop" | "grid" | "osc" | "companion") => {
      setShellDrawer((prev) => (prev === id ? null : id));
      setHelpOpen(false);
      setDocsHelpOpen(false);
    },
    [],
  );

  const patchOscPrefs = useCallback((patch: Partial<OscPrefs>) => {
    setOscPrefs((prev) => {
      const next: OscPrefs = {
        ...prev,
        ...patch,
        listenPort: clampOscPort(
          patch.listenPort ?? prev.listenPort,
          prev.listenPort,
        ),
        sendPort: clampOscPort(patch.sendPort ?? prev.sendPort, prev.sendPort),
        sendHost: (patch.sendHost ?? prev.sendHost).trim() || "127.0.0.1",
      };
      saveOscPrefs(next);
      return next;
    });
  }, []);

  const appendOscLog = useCallback((line: string) => {
    setOscLastEvent(line);
    setOscDryRunLog((prev) => [line, ...prev].slice(0, 48));
  }, []);

  const patchConsoleTarget = useCallback((patch: Partial<ConsoleTarget>) => {
    setProject((p) => updateConsoleTarget(p, patch));
  }, []);

  const patchOscTargets = useCallback(
    (targets: OscTarget[], defaultTargetId?: string | null) => {
      setProject((p) => updateOscTargets(p, targets, defaultTargetId));
    },
    [],
  );

  const patchMidiTargets = useCallback(
    (targets: MidiTarget[], defaultTargetId?: string | null) => {
      setProject((p) => updateMidiTargets(p, targets, defaultTargetId));
    },
    [],
  );

  const patchRawTargets = useCallback(
    (targets: RawTarget[], defaultTargetId?: string) => {
      setProject((p) => updateRawTargets(p, targets, defaultTargetId));
    },
    [],
  );

  const ma3Binding = normalizeMa3Binding(
    project.ma3Binding ?? defaultMa3Binding(),
  );
  const ma3Rows = bindMa3Cues(project, ma3Binding);
  const ma3Plan = planMa3TimecodeOsc(
    project,
    ma3Binding,
    ma3LastBindingsRef.current,
  );

  const eosBinding = normalizeEosBinding(
    project.eosBinding ?? defaultEosBinding(),
  );
  eosBindingRef.current = eosBinding;
  const eosRows = bindEosCues(project, eosBinding);
  const eosPushPlan = planEosCuePush(project, eosBinding);
  const eosFollowMatch = eosDeskCue
    ? matchEosFollowToBinding(eosDeskCue, eosRows)
    : null;

  const magicqBinding = normalizeMagicqBinding(project.magicqBinding);
  const magicqRows = magicqCueRows(project, magicqBinding);

  const deskGoBindings = normalizeDeskGoBindings(
    project.deskGo,
    project.departments,
  );

  const networkIoBinding = normalizeNetworkIoBinding(
    project.networkIo ?? defaultNetworkIoBinding(),
  );
  networkIoBindingRef.current = networkIoBinding;

  const patchNetworkIoBinding = useCallback(
    (patch: Partial<typeof networkIoBinding>) => {
      if (editModeRef.current === "show") {
        setStatus(showModeBlockedStatus("Art-Net / sACN binding"));
        return;
      }
      setProject((p) => updateNetworkIoBinding(p, patch));
      if (syncSource === "artnet" || syncSource === "sacn") {
        void syncRef.current?.applyNetworkRoute();
      }
      void generateRef.current?.applyRoute();
    },
    [syncSource],
  );

  const refreshUsbDmxPorts = useCallback(async () => {
    const list = window.cueDesktop?.listUsbDmxPorts;
    if (!list) {
      setUsbDmxPorts([]);
      setUsbDmxPortsIssue(DMX_SEND_WEB);
      return;
    }
    try {
      const result = await list();
      if (!result.ok) {
        setUsbDmxPorts([]);
        setUsbDmxPortsIssue(result.error);
        return;
      }
      setUsbDmxPorts(result.ports);
      setUsbDmxPortsIssue(null);
    } catch (err) {
      setUsbDmxPorts([]);
      setUsbDmxPortsIssue(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const sendNetworkDmx = useCallback(
    async (
      mode: "pulse" | "hold" | "clear",
      override?: { channel?: number; value?: number },
    ) => {
      const binding = networkIoBindingRef.current;
      const channel = override?.channel ?? binding.dmxChannel;
      const value =
        mode === "clear" ? 0 : (override?.value ?? binding.dmxValue);
      const slots = dmxTriggerSlots(channel, value);
      const seq = (networkDmxSeqRef.current =
        (networkDmxSeqRef.current + 1) & 0xff);
      const label = dmxOutputLabel(binding.dmxOutput);
      const planLine = `${label} ch ${channel}=${value}`;
      const canSend =
        binding.dmxOutput === "usb"
          ? hasUsbDmxSerial()
          : hasNetworkTimecodeUdp();
      if (!canSend) {
        setNetworkDmxStatus(`Planned ${planLine} (not sent).`);
        setStatus(DMX_SEND_WEB);
        return;
      }
      if (binding.dmxDryRun) {
        setNetworkDmxStatus(`Dry-run: ${planLine}`);
        return;
      }
      if (binding.dmxOutput === "usb") {
        const send = window.cueDesktop?.sendUsbDmx;
        if (!send) {
          setNetworkDmxStatus(DMX_SEND_WEB);
          return;
        }
        const packet =
          binding.usbDmxAdapter === "open"
            ? encodeOpenDmxFrame(slots)
            : encodeEnttecProDmx(slots);
        const result = await send({
          path: binding.usbDmxPath,
          adapter: binding.usbDmxAdapter,
          packetBase64: uint8ToBase64(packet),
        });
        if (!result.ok) {
          setNetworkDmxStatus(result.error);
          return;
        }
        setNetworkDmxStatus(planLine);
      } else if (binding.dmxOutput === "sacn") {
        const send = window.cueDesktop?.sendNetworkPacket;
        if (!send) {
          setNetworkDmxStatus(NETWORK_TIMECODE_WEB);
          return;
        }
        const host =
          binding.sacnDmxHost.trim() ||
          sacnMulticastAddress(binding.sacnDmxUniverse);
        const packet = encodeSacnDmx({
          universe: binding.sacnDmxUniverse,
          slots,
          cid: networkSessionCid(),
          sequence: seq,
        });
        const result = await send({
          host,
          port: SACN_UDP_PORT,
          packetBase64: uint8ToBase64(packet),
        });
        if (!result.ok) {
          setNetworkDmxStatus(result.error);
          return;
        }
        setNetworkDmxStatus(
          `sACN DMX universe ${binding.sacnDmxUniverse} ch ${channel}=${value}`,
        );
      } else {
        const send = window.cueDesktop?.sendNetworkPacket;
        if (!send) {
          setNetworkDmxStatus(NETWORK_TIMECODE_WEB);
          return;
        }
        const packet = encodeArtNetDmx({
          universe: binding.dmxUniverse,
          slots,
          sequence: seq,
        });
        const result = await send({
          host: binding.dmxHost,
          port: ARTNET_UDP_PORT,
          packetBase64: uint8ToBase64(packet),
          broadcast: binding.dmxHost === "255.255.255.255",
        });
        if (!result.ok) {
          setNetworkDmxStatus(result.error);
          return;
        }
        setNetworkDmxStatus(
          `Art-Net DMX universe ${binding.dmxUniverse} ch ${channel}=${value}`,
        );
      }
      if (mode === "pulse") {
        window.setTimeout(() => {
          void sendNetworkDmx("clear", { channel, value: 0 });
        }, 120);
      }
    },
    [],
  );

  const patchMa3Binding = useCallback((patch: Partial<Ma3Binding>) => {
    if (editModeRef.current === "show") {
      setStatus(showModeBlockedStatus("grandMA3 binding"));
      return;
    }
    setProject((p) => updateMa3Binding(p, patch));
  }, []);

  const lockMa3Show = useCallback(() => {
    setMa3ShowLocked(true);
    setStatus("Show-lock on — live MA3 directory rewrite blocked.");
  }, []);

  const unlockMa3Show = useCallback(() => {
    if (
      !window.confirm(
        "Unlock show-lock and allow live grandMA3 directory rewrite? Timecode events and watcher edits can change cue timing.",
      )
    ) {
      return;
    }
    setMa3ShowLocked(false);
    setStatus("Show-lock unlocked — Timecode-event push allowed.");
  }, []);

  const patchEosBinding = useCallback((patch: Partial<EosBinding>) => {
    if (editModeRef.current === "show") {
      setStatus(showModeBlockedStatus("Eos binding"));
      return;
    }
    const dropBlocked = (s: OscSendStatus | null) =>
      s?.kind === "blocked" ? null : s;
    setEosLastFire(dropBlocked);
    setEosLastPush(dropBlocked);
    setProject((p) => updateEosBinding(p, patch));
  }, []);

  const patchMagicqBinding = useCallback((patch: Partial<MagicqBinding>) => {
    if (editModeRef.current === "show") {
      setStatus(showModeBlockedStatus("MagicQ binding"));
      return;
    }
    setMagicqLastRequest(null);
    setProject((p) => updateMagicqBinding(p, patch));
  }, []);

  const patchDeskGoBinding = useCallback(
    (kind: DeskGoKind, patch: Partial<DeskGoBinding>) => {
      if (editModeRef.current === "show") {
        setStatus(
          showModeBlockedStatus(`${DESK_GO_PROFILES[kind].name} Go setup`),
        );
        return;
      }
      setDeskGoStatus((prev) => ({
        ...prev,
        [kind]: { ...prev[kind], last: null },
      }));
      setProject((p) => updateDeskGoBinding(p, kind, patch));
    },
    [],
  );

  const lockEosShow = useCallback(() => {
    setEosShowLocked(true);
    setStatus("Show-lock on — Eos label push blocked.");
  }, []);

  const unlockEosShow = useCallback(() => {
    if (
      !window.confirm(
        "Unlock show-lock and allow limited Eos cue push? Labels and notes on the bound list can change. Looks stay on the desk.",
      )
    ) {
      return;
    }
    setEosShowLocked(false);
    setStatus("Show-lock unlocked — Eos label push allowed.");
  }, []);

  const downloadMa3Watcher = useCallback(() => {
    const binding = normalizeMa3Binding(
      projectRef.current.ma3Binding ?? defaultMa3Binding(),
    );
    const lua = ma3WatcherLuaSource({
      listenPort: oscPrefsRef.current.listenPort,
      dataPoolName: binding.dataPoolName,
      sequencePoolStart: binding.sequencePoolStart,
      timecodePoolSlot: binding.timecodePoolSlot,
    });
    const blob = new Blob([lua], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ShowCueDesigner_Watcher.lua";
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Downloaded optional grandMA3 watcher plugin (uncertified).");
  }, []);

  const refreshLibraryMidiPorts = useCallback(async () => {
    if (!isDesktopShell) {
      setLibraryMidiInputs([]);
      setLibraryMidiOutputs([]);
      setLibraryMidiPortsIssue(MIDI_LIBRARY_SEND_WEB);
      return;
    }
    setLibraryMidiPortsLoading(true);
    try {
      const result = await listLibraryMidiPorts();
      setLibraryMidiInputs(result.inputs);
      setLibraryMidiOutputs(result.outputs);
      setLibraryMidiPortsIssue(result.issue);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLibraryMidiPortsIssue(msg);
    } finally {
      setLibraryMidiPortsLoading(false);
    }
  }, [isDesktopShell]);

  useEffect(() => {
    if (!midiIoPanelOpen || !isDesktopShell) return;
    void refreshLibraryMidiPorts();
  }, [midiIoPanelOpen, isDesktopShell, refreshLibraryMidiPorts]);

  const probeLibraryOscTarget = useCallback(
    async (target: OscTarget) => {
      const desktop = window.cueDesktop;
      if (!oscTargetProbeAvailable || !desktop?.probeOscTarget) {
        setOscTargetHealth((prev) => ({
          ...prev,
          [target.id]: webOscTargetHealth(target.id, target.host, target.port),
        }));
        return;
      }
      setOscTargetHealth((prev) => ({
        ...prev,
        [target.id]: {
          targetId: target.id,
          host: target.host,
          port: target.port,
          state: "checking",
          lastError: null,
          lastCheckedAt: prev[target.id]?.lastCheckedAt ?? null,
          detail: "Sending UDP probe…",
        },
      }));
      try {
        const result = await desktop.probeOscTarget({
          host: target.host,
          port: target.port,
        });
        setOscTargetHealth((prev) => ({
          ...prev,
          [target.id]: oscTargetHealthFromProbe(
            target.id,
            target.host,
            target.port,
            result,
          ),
        }));
        if (result.error) {
          appendOscLog(
            `[health] ${target.name}: unreachable — ${result.error}`,
          );
        } else {
          appendOscLog(
            `[health] ${target.name}: send OK — ${result.detail}`,
          );
        }
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        setOscTargetHealth((prev) => ({
          ...prev,
          [target.id]: oscTargetHealthFromProbe(target.id, target.host, target.port, {
            sendAccepted: false,
            replyReceived: false,
            error: reason,
            detail: reason,
          }),
        }));
      }
    },
    [appendOscLog, oscTargetProbeAvailable],
  );

  /**
   * Send (or dry-run log) OSC messages to an explicit UDP target.
   * Shared by Wing console fire and personal-library OSC fire.
   * Continue + log on failure — do not abort the remainder of the list.
   * The report lists messages that were not sent, so callers can say so.
   */
  const dispatchOscMessagesToTarget = useCallback(
    async (
      messages: OscMessage[],
      context: string,
      target: {
        host: string;
        port: number;
        dryRun: boolean;
        id?: string;
      },
      failLabel = "OSC",
    ): Promise<OscSendReport> => {
      const desktop = window.cueDesktop;
      const failures: OscSendReport["failures"] = [];
      const noteHealth = (
        send: { ok: true } | { ok: false; error: string },
      ) => {
        if (!target.id) return;
        setOscTargetHealth((prev) => ({
          ...prev,
          [target.id!]: oscTargetHealthFromSend(
            prev[target.id!],
            target.id!,
            target.host,
            target.port,
            send,
          ),
        }));
      };
      for (const msg of messages) {
        const preview = formatOscMessagePreview(msg);
        if (target.dryRun) {
          appendOscLog(`[dry-run] ${context}: ${preview}`);
          continue;
        }
        if (!oscUdpAvailable || !desktop?.sendOsc) {
          appendOscLog(`[skip] ${context}: ${preview} (UDP needs desktop)`);
          failures.push({ address: msg.address, error: "UDP needs desktop" });
          if (target.id) {
            setOscTargetHealth((prev) => ({
              ...prev,
              [target.id!]: webOscTargetHealth(
                target.id!,
                target.host,
                target.port,
              ),
            }));
          }
          continue;
        }
        try {
          const packet = encodeOscMessage(msg.address, msg.args);
          const result = await desktop.sendOsc({
            host: target.host,
            port: target.port,
            packetBase64: uint8ArrayToBase64(packet),
          });
          if (!result.ok) {
            const error = result.error ?? "UDP send failed";
            failures.push({ address: msg.address, error });
            noteHealth({ ok: false, error });
            appendOscLog(`[fail] ${context}: ${preview} — ${result.error}`);
            const lnaDenied = /EHOSTUNREACH|Local Network/i.test(
              result.error ?? "",
            );
            setStatus(
              lnaDenied
                ? `${failLabel} blocked (Local Network?): ${result.error}`
                : `${failLabel} send failed: ${result.error}`,
            );
            continue;
          }
          noteHealth({ ok: true });
          appendOscLog(
            `[sent] ${context}: ${preview} → ${target.host}:${target.port}`,
          );
        } catch (err) {
          const reason = err instanceof Error ? err.message : String(err);
          failures.push({ address: msg.address, error: reason });
          noteHealth({ ok: false, error: reason });
          appendOscLog(`[fail] ${context}: ${preview} — ${reason}`);
          setStatus(`${failLabel} send failed: ${reason}`);
        }
      }
      return { attempted: messages.length, failures };
    },
    [appendOscLog, oscUdpAvailable],
  );

  const pushMa3TimecodeEvents = useCallback(async () => {
    if (!canRewriteMa3Directory(ma3ShowLockedRef.current)) {
      setStatus(MA3_SHOW_LOCK_BLOCKED);
      setMa3LastPush({ kind: "blocked", text: MA3_SHOW_LOCK_BLOCKED });
      return;
    }
    const view = projectRef.current;
    const binding = normalizeMa3Binding(view.ma3Binding ?? defaultMa3Binding());
    const { plan, messages } = planMa3TimecodeOsc(
      view,
      binding,
      ma3LastBindingsRef.current,
    );
    for (const row of plan.bindings) {
      if (row.cueNo) continue;
      appendOscLog(`[skip] MA3 TC ${row.label}: not a grandMA3 cue number`);
    }
    if (messages.length === 0) {
      const text = "No grandMA3 cues to push.";
      setStatus(text);
      setMa3LastPush({ kind: "blocked", text });
      return;
    }
    if (!isDesktopShell) {
      setStatus(MA3_SYNC_WEB);
      setMa3LastPush({
        kind: "planned",
        text: `${MA3_SYNC_WEB}. Planned ${plan.commands.length} Timecode-event commands (not sent).`,
      });
      appendOscLog(
        `[skip] MA3 sync: ${plan.commands.length} commands — ${MA3_SYNC_WEB}`,
      );
      return;
    }
    const report = await dispatchOscMessagesToTarget(
      messages,
      "MA3 TC",
      {
        host: binding.host,
        port: binding.port,
        dryRun: binding.dryRun,
      },
      "grandMA3",
    );
    const summary = describeOscSend(report, binding, {
      action: "grandMA3 push",
      planned: `Dry-run: planned ${plan.commands.length} Timecode-event commands (no Sequence reorder).`,
      sent: `Pushed ${plan.commands.length} Timecode-event commands to ${binding.host}:${binding.port}.`,
    });
    if (summary.kind !== "failed") ma3LastBindingsRef.current = plan.bindings;
    setMa3LastPush(summary);
    setStatus(summary.text);
  }, [appendOscLog, dispatchOscMessagesToTarget, isDesktopShell]);

  const pushEosCueLabels = useCallback(async () => {
    if (!canRewriteEosDirectory(eosShowLockedRef.current)) {
      setStatus(EOS_SHOW_LOCK_BLOCKED);
      setEosLastPush({ kind: "blocked", text: EOS_SHOW_LOCK_BLOCKED });
      return;
    }
    const view = projectRef.current;
    const binding = normalizeEosBinding(view.eosBinding ?? defaultEosBinding());
    if (!resolveEosDepartment(view.departments, binding)) {
      setStatus(EOS_DEPARTMENT_MISSING);
      setEosLastPush({ kind: "blocked", text: EOS_DEPARTMENT_MISSING });
      return;
    }
    const plan = planEosCuePush(view, binding);
    const messages = plan.commands.map((c) => c.message);
    if (messages.length === 0) {
      const text = "No Eos cue labels to push.";
      setStatus(text);
      setEosLastPush({ kind: "blocked", text });
      return;
    }
    if (!isDesktopShell) {
      setStatus(EOS_SYNC_WEB);
      setEosLastPush({
        kind: "planned",
        text: `${EOS_SYNC_WEB}. Planned ${messages.length} label/notes messages (not sent).`,
      });
      appendOscLog(
        `[skip] Eos push: ${messages.length} messages — ${EOS_SYNC_WEB}`,
      );
      return;
    }
    const report = await dispatchOscMessagesToTarget(
      messages,
      "Eos push",
      {
        host: binding.host,
        port: binding.port,
        dryRun: binding.dryRun,
      },
      "Eos",
    );
    const summary = describeOscSend(report, binding, {
      action: "Eos push",
      planned: `Dry-run: planned ${messages.length} Eos label/notes messages (no looks, no Record).`,
      sent: `Pushed ${messages.length} Eos label/notes messages to ${binding.host}:${binding.port}.`,
    });
    setEosLastPush(summary);
    setStatus(summary.text);
  }, [appendOscLog, dispatchOscMessagesToTarget, isDesktopShell]);

  const requestMagicqFeedback = useCallback(async () => {
    const view = projectRef.current;
    const binding = normalizeMagicqBinding(view.magicqBinding);
    const { address, args } = magicqFeedbackRequest();
    const sendOsc = window.cueDesktop?.sendOsc;
    const blocked = magicqRequestBlock(
      view.departments,
      binding,
      editModeRef.current,
    );
    let outcome: MagicqSendOutcome;
    if (blocked) {
      outcome = { kind: "blocked", reason: blocked };
    } else if (!sendOsc) {
      outcome = { kind: "web" };
    } else if (binding.dryRun) {
      outcome = { kind: "dry-run" };
    } else {
      try {
        const result = await sendOsc({
          host: binding.host,
          port: binding.port,
          packetBase64: uint8ArrayToBase64(encodeOscMessage(address, args)),
        });
        outcome = result.ok
          ? { kind: "sent" }
          : { kind: "failed", error: result.error ?? "UDP send failed" };
      } catch (err) {
        outcome = {
          kind: "failed",
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
    const text = describeMagicqSend(outcome, binding);
    setMagicqLastRequest({ kind: outcome.kind, text, at: Date.now() });
    setStatus(`MagicQ: ${text}`);
    appendOscLog(`[${outcome.kind}] MagicQ feedback: ${text}`);
  }, [appendOscLog]);

  /** Fire cues crossed together; one status, so a failure is not overwritten. */
  const fireEosCuePlans = useCallback(
    async (plans: readonly Pick<EosFirePlan, "cueLabel" | "message">[]) => {
      if (plans.length === 0) return;
      const binding = eosBindingRef.current;
      const preview = plans.map((p) => p.message.address).join(", ");
      if (!isDesktopShell) {
        setEosLastFire({
          kind: "planned",
          text: `${EOS_SYNC_WEB}. Planned ${preview} (not sent).`,
        });
        setStatus(EOS_SYNC_WEB);
        for (const plan of plans) {
          appendOscLog(
            `[skip] Eos fire ${plan.cueLabel}: ${plan.message.address} — ${EOS_SYNC_WEB}`,
          );
        }
        return;
      }
      const reports: OscSendReport[] = [];
      for (const plan of plans) {
        reports.push(
          await dispatchOscMessagesToTarget(
            [plan.message],
            `Eos fire ${plan.cueLabel}`,
            {
              host: binding.host,
              port: binding.port,
              dryRun: binding.dryRun,
            },
            "Eos",
          ),
        );
      }
      const summary = describeOscSend(mergeOscSendReports(reports), binding, {
        action: "Eos fire",
        planned: `Dry-run: ${preview}`,
        sent: `Fired ${preview} → ${binding.host}:${binding.port}`,
      });
      setEosLastFire(summary);
      setStatus(summary.text);
    },
    [appendOscLog, dispatchOscMessagesToTarget, isDesktopShell],
  );

  const fireEosNextCue = useCallback(() => {
    const block = (text: string) => {
      setEosLastFire({ kind: "blocked", text });
      setStatus(text);
    };
    const view = projectRef.current;
    const binding = normalizeEosBinding(view.eosBinding ?? defaultEosBinding());
    if (!resolveEosDepartment(view.departments, binding)) {
      block(EOS_DEPARTMENT_MISSING);
      return;
    }
    const t = currentTimeRef.current;
    const rows = bindEosCues(view, binding);
    const next = rows.find((r) => r.tAbs >= t - 1e-6) ?? rows[rows.length - 1];
    if (!next) {
      block("No bound Eos cue to fire.");
      return;
    }
    const cue = view.cues.find((c) => c.id === next.cueId);
    if (cue) {
      const reason = eosFireSkipReason(
        cue,
        { ...binding, fireEnabled: true },
        view.departments,
        editModeRef.current,
      );
      if (reason && reason !== "fire-disabled") {
        const line = eosFireSkipLogLine(next.label, reason);
        appendOscLog(line);
        block(line);
        return;
      }
    }
    const message = next.cueNo
      ? eosCueFireMessage(next.cueList, next.cueNo)
      : null;
    if (message) void fireEosCuePlans([{ cueLabel: next.label, message }]);
  }, [appendOscLog, fireEosCuePlans]);

  const noteDeskGo = useCallback(
    (kind: DeskGoKind, status: OscSendStatus) => {
      const entry = { ...status, at: Date.now() };
      setDeskGoStatus((prev) => ({
        ...prev,
        [kind]:
          status.kind === "failed"
            ? { last: null, failure: entry }
            : { ...prev[kind], last: entry },
      }));
      setStatus(status.text);
      appendOscLog(`[${status.kind}] ${status.text}`);
    },
    [appendOscLog],
  );

  /** Send Go for cues crossed together; one status, so a failure shows. */
  const sendDeskGoPlans = useCallback(
    async (
      kind: DeskGoKind,
      binding: DeskGoBinding,
      plans: readonly DeskGoPlan[],
    ) => {
      if (plans.length === 0) return;
      const { name, web } = DESK_GO_PROFILES[kind];
      if (!isDesktopShell) {
        const cues = plans.map((p) => p.cueNo).join(", ");
        noteDeskGo(kind, {
          kind: "planned",
          text: `${web}. Go for cue ${cues} was not sent.`,
        });
        return;
      }
      // Handed over together: main runs Titan Gos in order against one deadline,
      // so a slow desk drops the later cues instead of running them late.
      const send = async (plan: DeskGoPlan): Promise<DeskGoResult> => {
        let error: string | null = null;
        if (kind === "hog") {
          const report = await dispatchOscMessagesToTarget(
            [hogGoMessage(plan.cueList, plan.cueNo)],
            `Hog Go ${plan.cueLabel}`,
            binding,
            "Hog",
          );
          error = report.failures[0]?.error ?? null;
        } else if (!binding.dryRun) {
          try {
            const result = await window.cueDesktop?.titanGo?.({
              host: binding.host,
              port: binding.port,
              cueList: plan.cueList,
              cueNo: plan.cueNo,
            });
            if (!result) error = "This desktop build cannot reach Titan.";
            else if (!result.ok) error = result.error;
          } catch (err) {
            error = err instanceof Error ? err.message : String(err);
          }
          appendOscLog(
            error
              ? `[fail] ${name} Go ${plan.cueLabel}: ${error}`
              : `[sent] ${name} Go ${plan.cueLabel} → ${binding.host}:${binding.port}`,
          );
        }
        return { plan, error };
      };
      const results = await Promise.all(plans.map(send));
      noteDeskGo(kind, describeDeskGo(kind, binding, results));
    },
    [appendOscLog, dispatchOscMessagesToTarget, isDesktopShell, noteDeskGo],
  );

  const sendNextDeskGo = useCallback(
    (kind: DeskGoKind) => {
      const view = projectRef.current;
      const binding = normalizeDeskGoBindings(view.deskGo, view.departments)[
        kind
      ];
      const next = planNextDeskGo(
        kind,
        view,
        currentTimeRef.current,
        binding,
        editModeRef.current,
      );
      if (next && !("reason" in next)) {
        void sendDeskGoPlans(kind, binding, [next]);
        return;
      }
      noteDeskGo(kind, {
        kind: "blocked",
        text: next
          ? deskGoSkipText(kind, next)
          : `${DESK_GO_PROFILES[kind].name} Go not sent: no cue at or after the playhead.`,
      });
    },
    [noteDeskGo, sendDeskGoPlans],
  );

  /** Wing desk-pack path — unchanged behavior, uses shared UDP dispatch. */
  const dispatchConsoleOscMessages = useCallback(
    async (messages: OscMessage[], context: string) => {
      const target = normalizeConsoleTarget(projectRef.current.consoleTarget);
      if (target.kind !== "wing") return;
      await dispatchOscMessagesToTarget(
        messages,
        context,
        {
          host: target.host,
          port: target.port,
          dryRun: target.dryRun,
        },
        "Wing OSC",
      );
    },
    [dispatchOscMessagesToTarget],
  );

  const dispatchLibraryMidi = useCallback(
    async (
      bytes: number[],
      preview: string,
      context: string,
      target: MidiTarget,
    ) => {
      if (target.dryRun) {
        appendOscLog(`[dry-run] ${context}: ${preview}`);
        return;
      }
      if (!isDesktopShell) {
        appendOscLog(
          `[skip] ${context}: ${preview} (${MIDI_LIBRARY_SEND_WEB})`,
        );
        return;
      }
      let ports = libraryMidiOutputsRef.current;
      if (ports.length === 0) {
        const listed = await listLibraryMidiPorts();
        ports = listed.outputs;
        setLibraryMidiOutputs(listed.outputs);
        setLibraryMidiInputs(listed.inputs);
        setLibraryMidiPortsIssue(listed.issue);
      }
      const port = resolveMidiOutputPort(target, ports);
      if (!port) {
        const reason = target.portName
          ? `MIDI output missing: ${target.portName}`
          : "No MIDI output on this target";
        appendOscLog(`[fail] ${context}: ${preview} — ${reason}`);
        setStatus(`Library MIDI send failed: ${reason}`);
        return;
      }
      const result = await sendLibraryMidiBytes(port.id, bytes);
      if (!result.ok) {
        appendOscLog(`[fail] ${context}: ${preview} — ${result.error}`);
        setStatus(`Library MIDI send failed: ${result.error}`);
        return;
      }
      appendOscLog(`[sent] ${context}: ${preview} → ${port.name}`);
    },
    [appendOscLog, isDesktopShell],
  );

  const sendRawPlan = useCallback(
    async (plan: RawLibraryFirePlan) => {
      let outcome: RawSendOutcome = { kind: "web" };
      if (plan.ok && plan.target.dryRun) {
        outcome = { kind: "dry-run" };
      } else if (plan.ok && isDesktopShell) {
        const { transport, host, port } = plan.target;
        try {
          const result = await window.cueDesktop?.sendRaw?.({
            transport,
            host,
            port,
            payloadBase64: uint8ArrayToBase64(plan.bytes),
          });
          outcome = {
            kind: "done",
            error: !result
              ? "This desktop build cannot send raw UDP / TCP."
              : result.ok
                ? null
                : result.error,
          };
        } catch (err) {
          outcome = {
            kind: "done",
            error: err instanceof Error ? err.message : String(err),
          };
        }
      }
      const status = describeRawSend(plan, outcome);
      const entry = { ...status, at: Date.now() };
      setRawSendStatus((prev) =>
        status.kind === "failed"
          ? { last: null, failure: entry }
          : { ...prev, last: entry },
      );
      setStatus(status.text);
      appendOscLog(`[${status.kind}] ${status.text}`);
    },
    [appendOscLog, isDesktopShell],
  );

  const fireConsoleCuesCrossing = useCallback(
    (prevT: number, nextT: number) => {
      const cues = projectRef.current.cues;
      const wingTarget = normalizeConsoleTarget(
        projectRef.current.consoleTarget,
      );
      const pack =
        wingTarget.kind === "wing" ? deskPackForTargetKind("wing") : null;

      const wingPlans =
        pack != null
          ? planConsoleFiresForCrossing(
              cues,
              prevT,
              nextT,
              (cueConsole) =>
                cueConsole.packId === pack.id
                  ? pack
                  : deskPackForTargetKind(
                      cueConsole.packId === "wing" ? "wing" : "none",
                    ),
            )
          : [];

      const libPlans = planLibraryOscFiresForCrossing(
        cues,
        prevT,
        nextT,
        oscLibraryRef.current,
        projectRef.current.oscTargets ?? [],
        projectRef.current.defaultOscTargetId,
        encodeOscLibraryDevicePackAction,
        projectRef.current.departments,
        editModeRef.current,
      );
      const midiPlans = planLibraryMidiFiresForCrossing(
        cues,
        prevT,
        nextT,
        oscLibraryRef.current,
        projectRef.current.midiTargets ?? [],
        projectRef.current.defaultMidiTargetId,
        projectRef.current.departments,
        editModeRef.current,
      );
      const dmxPlans = planLibraryDmxFiresForCrossing(
        cues,
        prevT,
        nextT,
        oscLibraryRef.current,
        networkIoBindingRef.current,
        projectRef.current.departments,
        editModeRef.current,
      );
      const eosCrossing = planEosFiresForCrossing(
        projectRef.current,
        prevT,
        nextT,
        eosBindingRef.current,
        editModeRef.current,
      );
      // Outside the chain below, so a slow desk or library action cannot hold
      // these up, and a slow Titan cannot hold up anything else.
      const deskGo = normalizeDeskGoBindings(
        projectRef.current.deskGo,
        projectRef.current.departments,
      );
      for (const kind of DESK_GO_KINDS) {
        const crossing = planDeskGoForCrossing(
          kind,
          projectRef.current,
          prevT,
          nextT,
          deskGo[kind],
          editModeRef.current,
        );
        for (const skip of crossing.skips) {
          appendOscLog(`[skip] ${deskGoSkipText(kind, skip)}`);
        }
        void sendDeskGoPlans(kind, deskGo[kind], crossing.plans);
      }
      // Also outside the chain: a TCP device that does not answer must not hold
      // up the desks, and they must not hold up raw sends.
      for (const plan of planLibraryRawFiresForCrossing(
        cues,
        prevT,
        nextT,
        oscLibraryRef.current,
        projectRef.current.rawTargets ?? [],
        projectRef.current.defaultRawTargetId,
        projectRef.current.departments,
        editModeRef.current,
      )) {
        void sendRawPlan(plan);
      }
      const libSkips = listLibraryOscSkipsForCrossing(
        cues,
        prevT,
        nextT,
        projectRef.current.departments,
        editModeRef.current,
      );

      if (
        wingPlans.length === 0 &&
        libPlans.length === 0 &&
        midiPlans.length === 0 &&
        dmxPlans.length === 0 &&
        eosCrossing.fires.length === 0 &&
        eosCrossing.skips.length === 0 &&
        libSkips.length === 0
      ) {
        return;
      }
      void (async () => {
        if (!showModeAllowsLibraryOscFire(editModeRef.current)) {
          appendOscLog("[skip] library OSC blocked by Show Mode gate");
        }
        for (const skip of libSkips) {
          appendOscLog(libraryOscSkipLogLine(skip));
        }
        for (const plan of wingPlans) {
          for (const w of plan.warnings) {
            appendOscLog(`[warn] ${plan.cueLabel}: ${w}`);
          }
          if (plan.messages.length === 0) continue;
          await dispatchConsoleOscMessages(
            plan.messages,
            `cue ${plan.cueLabel}`,
          );
        }
        for (const plan of libPlans) {
          for (const w of plan.warnings) {
            appendOscLog(`[warn] ${plan.cueLabel}: ${w}`);
          }
          if (plan.messages.length === 0) continue;
          await dispatchOscMessagesToTarget(
            plan.messages,
            `cue ${plan.cueLabel} · ${plan.actionName}`,
            {
              host: plan.target.host,
              port: plan.target.port,
              dryRun: plan.target.dryRun,
              id: plan.target.id || undefined,
            },
            "Library OSC",
          );
        }
        for (const plan of midiPlans) {
          for (const w of plan.warnings) {
            appendOscLog(`[warn] ${plan.cueLabel}: ${w}`);
          }
          if (plan.bytes.length === 0) continue;
          await dispatchLibraryMidi(
            plan.bytes,
            plan.preview,
            `cue ${plan.cueLabel} · ${plan.actionName}`,
            plan.target,
          );
        }
        for (const plan of dmxPlans) {
          for (const w of plan.warnings) {
            appendOscLog(`[warn] ${plan.cueLabel}: ${w}`);
          }
          if (plan.warnings.length > 0 && !plan.preview) continue;
          const binding = networkIoBindingRef.current;
          const context = `cue ${plan.cueLabel} · ${plan.actionName}`;
          if (binding.dmxDryRun) {
            appendOscLog(
              `[dry-run] ${context}: ${plan.preview} ch ${plan.channel}=${plan.value}`,
            );
            continue;
          }
          const canSend =
            binding.dmxOutput === "usb"
              ? hasUsbDmxSerial()
              : hasNetworkTimecodeUdp();
          if (!canSend) {
            appendOscLog(
              `[skip] ${context}: ${plan.preview} (${DMX_SEND_WEB})`,
            );
            continue;
          }
          await sendNetworkDmx(plan.mode, {
            channel: plan.channel,
            value: plan.value,
          });
          appendOscLog(
            `[sent] ${context}: ${plan.preview} ch ${plan.channel}=${plan.value}`,
          );
        }
        for (const skip of eosCrossing.skips) {
          appendOscLog(eosFireSkipLogLine(skip.cueLabel, skip.reason));
        }
        await fireEosCuePlans(eosCrossing.fires);
      })();
    },
    [
      appendOscLog,
      dispatchConsoleOscMessages,
      dispatchOscMessagesToTarget,
      dispatchLibraryMidi,
      sendNetworkDmx,
      fireEosCuePlans,
      sendDeskGoPlans,
      sendRawPlan,
    ],
  );

  fireConsoleCuesCrossingRef.current = fireConsoleCuesCrossing;

  /** Handle one inbound OSC action (desktop UDP or web CustomEvent test). */
  const handleOscAction = useCallback(
    (address: string, sourceLabel: string, args: OscMessage["args"] = []) => {
      const magicq = parseMagicqFollowOsc(address, args);
      if (magicq) {
        magicqFollowRef.current = applyMagicqFollow(
          magicqFollowRef.current,
          magicq,
          Date.now(),
        );
        // A moving desk fader streams messages; batch them so playback stays smooth.
        magicqFlushRef.current ??= window.setTimeout(() => {
          magicqFlushRef.current = null;
          setMagicqFollow(magicqFollowRef.current);
        }, 100);
        if (magicq.kind === "cue") {
          setOscLastEvent(`${formatMagicqFollow(magicq)} (${sourceLabel})`);
        }
        return;
      }
      const eosFollow = parseEosFollowOsc(address, args);
      if (eosFollow) {
        const line = formatEosFollowStatus(eosFollow);
        if (eosFollow.source !== "pending") {
          // Eos repeats the active cue every second; keep the old object so an
          // unchanged report does not re-render the app.
          setEosDeskCue((prev) =>
            prev && formatEosFollowStatus(prev) === line ? prev : eosFollow,
          );
        }
        setOscLastEvent(`${line} (${sourceLabel})`);
        return;
      }
      const action = resolveOscAddress(address, {
        recordFromGo: oscPrefsRef.current.recordFromGo,
      });
      if (action.type === "unknown") {
        setOscLastEvent(`Ignored ${action.address} (${sourceLabel})`);
        return;
      }
      if (action.type === "ma3WatchCurrent") {
        const watch = parseMa3WatchOsc(address, args);
        if (watch?.kind === "current") {
          const line = `MA3 current: ${watch.sequence} ${watch.cueNo}${
            watch.label ? ` ${watch.label}` : ""
          }`;
          setMa3WatcherStatus(line);
          setOscLastEvent(`${line} (${sourceLabel})`);
        }
        return;
      }
      if (action.type === "ma3WatchEvent") {
        const watch = parseMa3WatchOsc(address, args);
        if (!watch || watch.kind !== "event") return;
        if (!canRewriteMa3Directory(ma3ShowLockedRef.current)) {
          setMa3WatcherStatus(MA3_SHOW_LOCK_BLOCKED);
          setStatus(MA3_SHOW_LOCK_BLOCKED);
          setOscLastEvent(`MA3 watcher edit ignored — show-lock (${sourceLabel})`);
          return;
        }
        if (editModeRef.current === "show") {
          setStatus(showModeBlockedStatus("move cue"));
          setMa3WatcherStatus("Show Mode — watcher event edit ignored");
          return;
        }
        const view = projectRef.current;
        const cue = view.cues.find((c) => c.id === watch.cueId);
        if (!cue) {
          setMa3WatcherStatus(`MA3 watcher: unknown cue ${watch.cueId}`);
          return;
        }
        const next = applyMa3WatchEventToCue(cue, watch, {
          showLocked: ma3ShowLockedRef.current,
          showTcOffsetSec: view.settings.showTcOffsetSec,
        });
        if (!next) return;
        setProject((p) =>
          touchProject({
            ...p,
            cues: p.cues.map((c) => (c.id === next.id ? next : c)),
          }),
        );
        const line = `MA3 event: ${watch.cueId} @ ${watch.eventTimeSec.toFixed(3)}s`;
        setMa3WatcherStatus(line);
        setOscLastEvent(`${line} (${sourceLabel})`);
        return;
      }
      if (action.type === "recordCue") {
        if (editModeRef.current === "show") {
          setStatus(showModeBlockedStatus("create cue"));
          setOscLastEvent(`Show Mode blocked record (${sourceLabel})`);
          return;
        }
        placeAtPlayheadRef.current(action.bypassSnap);
        setOscLastEvent(`Record @ playhead ← ${address} (${sourceLabel})`);
        return;
      }
      if (action.type === "transport") {
        if (chaseOnlyRef.current) {
          setOscLastEvent(`Transport ignored (chase) ← ${address}`);
          return;
        }
        runTransportCommand(action.command);
        setOscLastEvent(`Transport ${action.command} ← ${address}`);
        return;
      }
      if (action.type === "deskGo") {
        // Inbound deskGo is a no-op locally (outbound-only path).
        setOscLastEvent(`deskGo received (no local action)`);
      }
    },
    [runTransportCommand],
  );

  const handleOscPacketBytes = useCallback(
    (bytes: Uint8Array, sourceLabel: string) => {
      const msg = decodeOscPacket(bytes);
      if (!msg) {
        setOscLastEvent(`Bad OSC packet (${sourceLabel})`);
        return;
      }
      handleOscAction(msg.address, sourceLabel, msg.args);
    },
    [handleOscAction],
  );

  const sendDeskGo = useCallback(async () => {
    const prefs = oscPrefsRef.current;
    if (!prefs.sendEnabled) {
      setStatus("Enable OSC Send first (OSC drawer).");
      return;
    }
    const desktop = window.cueDesktop;
    if (!desktop?.sendOsc) {
      setStatus("OSC Send needs the desktop app (Electron).");
      return;
    }
    const packet = encodeOscMessage(OSC_PATHS.deskGo);
    const result = await desktop.sendOsc({
      host: prefs.sendHost,
      port: prefs.sendPort,
      packetBase64: uint8ArrayToBase64(packet),
    });
    if (!result.ok) {
      const lnaDenied = /EHOSTUNREACH|Local Network/i.test(result.error ?? "");
      setStatus(
        lnaDenied
          ? `OSC Send blocked (Local Network?): ${result.error}`
          : `OSC Send failed: ${result.error}`,
      );
      setOscLastEvent(`Send failed: ${result.error}`);
      return;
    }
    setStatus(`Sent ${OSC_PATHS.deskGo} → ${prefs.sendHost}:${prefs.sendPort}`);
    setOscLastEvent(`Sent desk GO → ${prefs.sendHost}:${prefs.sendPort}`);
  }, []);

  // Apply OSC listen enable/port to Electron main (no-op on plain web).
  useEffect(() => {
    const desktop = window.cueDesktop;
    if (!desktop?.setOscListen) {
      setOscListening(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      const result = await desktop.setOscListen!({
        enabled: oscPrefs.listenEnabled,
        port: oscPrefs.listenPort,
      });
      if (cancelled) return;
      if (result.ok) {
        setOscListening(oscPrefs.listenEnabled);
        setOscListenError(null);
        if (oscPrefs.listenEnabled) {
          setStatus(`OSC listening UDP ${result.port}`);
        }
      } else {
        setOscListening(false);
        setOscListenError(result.error);
        setStatus(`OSC listen failed: ${result.error}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [oscPrefs.listenEnabled, oscPrefs.listenPort]);

  // Sequoia: re-arm Local Network triggers when the OSC drawer opens (macOS desktop).
  useEffect(() => {
    if (shellDrawer !== "osc") return;
    if (desktopPlatform !== "darwin") return;
    void window.cueDesktop?.requestLocalNetworkAccess?.({ force: true });
  }, [shellDrawer, desktopPlatform]);

  // Desktop UDP packets + web test CustomEvent (`cuedesigner-osc`).
  useEffect(() => {
    const desktop = window.cueDesktop;
    const unsub = desktop?.onOscPacket?.((pkt) => {
      handleOscPacketBytes(
        base64ToUint8Array(pkt.packetBase64),
        `${pkt.fromAddress}:${pkt.fromPort}`,
      );
    });
    const onTest = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          address?: string;
          packetBase64?: string;
          args?: OscMessage["args"];
        }>
      ).detail;
      if (!detail) return;
      if (typeof detail.packetBase64 === "string") {
        handleOscPacketBytes(base64ToUint8Array(detail.packetBase64), "test");
        return;
      }
      if (typeof detail.address === "string") {
        handleOscAction(detail.address, "test", detail.args ?? []);
      }
    };
    window.addEventListener("cuedesigner-osc", onTest);
    return () => {
      unsub?.();
      window.removeEventListener("cuedesigner-osc", onTest);
    };
  }, [handleOscAction, handleOscPacketBytes]);

  const patchCompanionRemotePrefs = (patch: Partial<CompanionRemotePrefs>) => {
    const next = { ...companionRemotePrefs, ...patch };
    setCompanionRemotePrefs(next);
    saveCompanionRemotePrefs(next);
    setCompanionRemoteError(null);
  };

  const showCompanionRemoteStatus = useCallback(
    (status: CueDesktopCompanionRemoteStatus) => {
      setCompanionRemoteListening(status.listening);
      setCompanionRemoteError(status.error);
      if (status.listening) {
        const { scope, port, allowedIp } = status;
        setCompanionRemotePrefs({ scope, port, allowedIp });
      }
    },
    [],
  );

  companionRemoteEventRef.current = ({
    packetBase64,
    fromAddress,
    receivedAt,
  }) => {
    const ignore = (reason: string) => {
      const text = `${reason} (${fromAddress})`;
      setCompanionRemoteIgnored({ at: receivedAt, text });
      appendOscLog(`[remote] ignored: ${text}`);
    };
    if (packetBase64 == null) {
      ignore("sender is not the allowed computer");
      return;
    }
    const message = parseCompanionRemotePacket(base64ToUint8Array(packetBase64));
    if ("ignored" in message) {
      ignore(message.ignored);
      return;
    }
    const { id, label } = message.command;
    const slot = songSwitcherLabel(docRef.current);
    // A system confirm box freezes this window. Do not run what queued behind it.
    const block =
      Date.now() - receivedAt > COMPANION_REMOTE_MAX_DELAY_MS
        ? "it arrived while the app was busy"
        : companionRemoteBlock(id, {
            dialogOpen: exportOpen,
            chasing: chaseOnly,
            // The player gets its source just after the state changes.
            hasAudio: mediaUrl != null && audioRef.current?.src === mediaUrl,
            canStepBack: slot.slot > 1,
            canStepForward: slot.slot < slot.total,
          });
    if (block) {
      ignore(`${label}: ${block}`);
      return;
    }
    if (id === "previousSong") stepSong(-1);
    else if (id === "nextSong") stepSong(1);
    else if (id === "home") seek(0);
    else runTransportCommand(id);
    setCompanionRemoteLast({ at: receivedAt, text: `${label} (${fromAddress})` });
    appendOscLog(`[remote] ${label} (${fromAddress})`);
  };

  useEffect(() => {
    const desktop = window.cueDesktop;
    // The listener outlives a window reload, so ask before showing Off.
    void desktop?.getCompanionRemoteStatus?.().then(showCompanionRemoteStatus);
    return desktop?.onCompanionRemote?.(
      // Commit each command before the next one, so "next song" then "play"
      // cannot start the previous song's audio.
      (event) => flushSync(() => companionRemoteEventRef.current(event)),
      showCompanionRemoteStatus,
    );
  }, [showCompanionRemoteStatus]);

  const loopChipMeta = loopArmed
    ? "On"
    : loopA != null || loopB != null
      ? "Set"
      : null;
  /** Idle Grid stays label-only; meta for zoomed view or multi-point tempo map. */
  const gridChipMeta =
    zoom > 1.001
      ? `${tempoChip} · ${zoomLabel}`
      : tempoEvents.length > 1
        ? tempoChip
        : null;
  const consoleTarget = normalizeConsoleTarget(project.consoleTarget);
  const wingPack = deskPackForTargetKind(consoleTarget.kind);
  /** OSC Wing chip: desk target only (Companion listen meta lives on Companion). */
  const oscChipMeta =
    consoleTarget.kind === "wing"
      ? consoleTarget.dryRun
        ? "Dry-run"
        : "On"
      : null;
  /** Companion chip: UDP listen port when bound; Send when outbound armed. */
  const companionChipMeta = (() => {
    if (oscListening) return `UDP ${oscPrefs.listenPort}`;
    if (oscPrefs.sendEnabled && oscUdpAvailable) return "Send";
    return null;
  })();
  const songSlots = setlistSlots(doc);
  const songLabel = songSwitcherLabel(doc);
  const timingSummary = `${sigNum}/${sigDen} · ${project.settings.fps}`;

  runFileActionRef.current = (payload: CueDesktopFilePayload) => {
    // Native dialog already chose a file (Electron Open / Open Shared).
    if (typeof payload === "object") {
      if (payload.action === "open") {
        void openProjectFromFile(
          fileFromBase64(payload.name, payload.base64, "application/json"),
          { fromNativeDialog: true },
        );
        return;
      }
      if (payload.action === "open-shared") {
        void openSharedFromFile(
          fileFromBase64(payload.name, payload.base64, "application/zip"),
        );
        return;
      }
      if (payload.action === "import-tempo-midi") {
        void importTempoMidiFromFile(
          fileFromBase64(payload.name, payload.base64, "audio/midi"),
        );
        return;
      }
    }

    switch (payload) {
      case "new":
        onNewProject();
        break;
      case "open":
        // Web / fallback — Electron prefers native dialog + base64 payload.
        projectInputRef.current?.click();
        break;
      case "open-shared":
        sharePackageInputRef.current?.click();
        break;
      case "import-audio":
        if (!editsLocked) audioInputRef.current?.click();
        break;
      case "import-tempo-midi":
        tempoMidiInputRef.current?.click();
        break;
      case "save":
        void onSaveProject();
        break;
      case "save-as":
        void onSaveProject({ saveAs: true });
        break;
      case "share":
        void onShareProject();
        break;
      case "export":
        setExportOpen(true);
        break;
      case "timecode":
        openTimecodePanel("sync");
        break;
      case "audio-io":
        openAudioIoFromMenu();
        break;
      case "midi-io":
        openMidiIoFromMenu();
        break;
      case "ma3-sync":
        openMa3SyncFromMenu();
        break;
      case "eos-io":
        openEosIoFromMenu();
        break;
      case "magicq-follow":
        openMagicqFromMenu();
        break;
      case "hog-go":
        openDeskGoFromMenu("hog");
        break;
      case "avolites-go":
        openDeskGoFromMenu("avolites");
        break;
      case "network-io":
        openNetworkIoFromMenu();
        break;
      case "raw-io":
        openRawIoFromMenu();
        break;
      case "companion-remote":
        openCompanionRemoteFromMenu();
        break;
      case "tempo-track":
        openTempoTrackFromMenu();
        break;
      case "sections-track":
        openSectionsTrackFromMenu();
        break;
      case "osc-log":
        openOscLogFromMenu();
        break;
      case "cue-library":
        openCueLibraryFromMenu();
        break;
      case "setlist":
        openSetlistFromMenu();
        break;
      case "help":
        openDocsHelp("overview");
        break;
      case "shortcuts":
        openShortcutsHelp();
        break;
      case "help-alpha":
        openDocsHelp("alpha");
        break;
      default:
        break;
    }
  };

  const commitInspectorTime = () => {
    if (inspectorTimeDraft == null || !selectedCueId) {
      setInspectorTimeDraft(null);
      return;
    }
    if (!allowShowEdit("moveCue", "move cue")) {
      setInspectorTimeDraft(null);
      return;
    }
    const parsed = parseTime(
      inspectorTimeDraft,
      timeMode,
      project.settings,
    );
    if (parsed != null) {
      setProject((p) =>
        touchProject({
          ...p,
          cues: moveCue(p.cues, selectedCueId, Math.max(0, parsed)),
        }),
      );
    }
    setInspectorTimeDraft(null);
  };

  const commitTcOffset = () => {
    if (tcOffsetDraft == null) return;
    if (!allowShowEdit("projectSettings", "TC offset")) {
      setTcOffsetDraft(null);
      return;
    }
    const parsed = parseTimecode(tcOffsetDraft, project.settings.fps);
    if (parsed != null) {
      setProject((p) =>
        updateSettings(p, { showTcOffsetSec: Math.max(0, parsed) }),
      );
    }
    setTcOffsetDraft(null);
  };

  // ── Render ─────────────────────────────────────────────────────────
  const tcStripLine = tcStripText(
    tcLive,
    tcHold,
    `${String(songLabel.slot).padStart(2, "0")} ${songLabel.title}`,
    syncStatus.lock,
  );
  const tcStripBadge =
    tcChaseView.freewheel != null || tcChaseView.report.correction === "on";
  // The strip has no room for a badge and "Following…"; the song button shows the song.
  const tcStripTextShown =
    tcHold ||
    tcLive.kind === "gap" ||
    tcLive.kind === "pending" ||
    tcLive.kind === "preroll" ||
    !tcStripBadge;

  return (
    <div className={`app${editsLocked ? " show-mode" : ""}`}>
      {/* ── Top bar: brand, File/Window/Help ── */}
      <header className="topbar">
        <div className="brand" aria-label="ShowCueDesigner">
          ShowCue<span>Designer</span>
        </div>
        <div className="meta" title={`${tempoChip} BPM · ${sigNum}/${sigDen} · ${project.settings.fps}`}>
          {project.name}
          {project.media ? ` · ${project.media.name}` : " · no media"}
        </div>
        <div className="actions">
          {showInAppFileMenu ? (
            <div className="file-menu-wrap" ref={fileMenuRef}>
              <button
                type="button"
                className={`file-menu-trigger${fileMenuOpen ? " open" : ""}`}
                aria-haspopup="menu"
                aria-expanded={fileMenuOpen}
                aria-controls="topbar-file-menu"
                title="File menu (New, Open, Save, Share, Export)"
                onClick={() => {
                  setFileMenuOpen((prev) => !prev);
                  setWindowMenuOpen(false);
                  setHelpMenuOpen(false);
                  setHelpOpen(false);
                  setShellDrawer(null);
                }}
              >
                File
                <span className="file-menu-caret" aria-hidden>
                  ▾
                </span>
              </button>
              {fileMenuOpen ? (
                <ul
                  id="topbar-file-menu"
                  className="file-menu"
                  role="menu"
                  aria-label="File"
                >
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={editsLocked}
                      title={editsLocked ? SHOW_MODE_BANNER : fileAccel("N")}
                      onClick={() => {
                        setFileMenuOpen(false);
                        onNewProject();
                      }}
                    >
                      <span>New</span>
                      <kbd>{fileAccel("N")}</kbd>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={fileAccel("O")}
                      onClick={() => {
                        setFileMenuOpen(false);
                        projectInputRef.current?.click();
                      }}
                    >
                      <span>Open…</span>
                      <kbd>{fileAccel("O")}</kbd>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={`Open a teammate’s .socd.zip (${fileAccel("O", true)})`}
                      onClick={() => {
                        setFileMenuOpen(false);
                        sharePackageInputRef.current?.click();
                      }}
                    >
                      <span>Open Shared…</span>
                      <kbd>{fileAccel("O", true)}</kbd>
                    </button>
                  </li>
                  <li role="separator" className="file-menu-sep" />
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={editsLocked}
                      title={
                        editsLocked
                          ? SHOW_MODE_BANNER
                          : `Import show audio (${fileAccel("I")})`
                      }
                      data-testid="file-import-audio"
                      onClick={() => {
                        setFileMenuOpen(false);
                        audioInputRef.current?.click();
                      }}
                    >
                      <span>Import Audio…</span>
                      <kbd>{fileAccel("I")}</kbd>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Import a Standard MIDI File tempo track (.mid)"
                      onClick={() => {
                        setFileMenuOpen(false);
                        tempoMidiInputRef.current?.click();
                      }}
                    >
                      <span>Import Tempo MIDI…</span>
                    </button>
                  </li>
                  <li role="separator" className="file-menu-sep" />
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={fileAccel("S")}
                      onClick={() => {
                        setFileMenuOpen(false);
                        void onSaveProject();
                      }}
                    >
                      <span>Save</span>
                      <kbd>{fileAccel("S")}</kbd>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Save a copy under a new name; audio is copied to the new Media folder"
                      onClick={() => {
                        setFileMenuOpen(false);
                        void onSaveProject({ saveAs: true });
                      }}
                    >
                      <span>Save As…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={`Download portable .socd.zip (${fileAccel("S", true)})`}
                      onClick={() => {
                        setFileMenuOpen(false);
                        void onShareProject();
                      }}
                    >
                      <span>Share…</span>
                      <kbd>{fileAccel("S", true)}</kbd>
                    </button>
                  </li>
                  <li role="separator" className="file-menu-sep" />
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={fileAccel("E")}
                      onClick={() => {
                        setFileMenuOpen(false);
                        setExportOpen(true);
                      }}
                    >
                      <span>Export…</span>
                      <kbd>{fileAccel("E")}</kbd>
                    </button>
                  </li>
                </ul>
              ) : null}
            </div>
          ) : null}
          {showInAppWindowMenu ? (
            <div className="file-menu-wrap" ref={windowMenuRef}>
              <button
                type="button"
                className={`file-menu-trigger${windowMenuOpen ? " open" : ""}`}
                aria-haspopup="menu"
                aria-expanded={windowMenuOpen}
                aria-controls="topbar-window-menu"
                title="Window menu (Timecode…, Audio I/O…, MIDI I/O…, grandMA3 Sync…, Eos I/O…, MagicQ Follow…, Hog Go…, Avolites Go…, Art-Net / sACN…, Raw UDP / TCP…, Companion Remote…, Tempo / Sections tracks, Cue Library)"
                onClick={() => {
                  setWindowMenuOpen((prev) => !prev);
                  setFileMenuOpen(false);
                  setHelpMenuOpen(false);
                  setHelpOpen(false);
                  setShellDrawer(null);
                }}
              >
                Window
                <span className="file-menu-caret" aria-hidden>
                  ▾
                </span>
              </button>
              {windowMenuOpen ? (
                <ul
                  id="topbar-window-menu"
                  className="file-menu"
                  role="menu"
                  aria-label="Window"
                >
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={fileAccel("T")}
                      onClick={() => {
                        openTimecodePanel("sync");
                      }}
                    >
                      <span>Timecode…</span>
                      <kbd>{fileAccel("T")}</kbd>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="LTC in / out and playback device slots"
                      data-testid="window-audio-io"
                      onClick={() => {
                        openAudioIoFromMenu();
                      }}
                    >
                      <span>Audio I/O…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="MIDI ports and library MIDI / MSC targets"
                      data-testid="window-midi-io"
                      onClick={() => {
                        openMidiIoFromMenu();
                      }}
                    >
                      <span>MIDI I/O…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="grandMA3 Timecode-event bind and sync"
                      data-testid="window-ma3-sync"
                      onClick={() => {
                        openMa3SyncFromMenu();
                      }}
                    >
                      <span>grandMA3 Sync…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Eos OSC fire, follow, and limited cue push"
                      data-testid="window-eos-io"
                      onClick={() => {
                        openEosIoFromMenu();
                      }}
                    >
                      <span>Eos I/O…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Show what a MagicQ desk reports, display only"
                      data-testid="window-magicq-follow"
                      onClick={() => {
                        openMagicqFromMenu();
                      }}
                    >
                      <span>MagicQ Follow…</span>
                    </button>
                  </li>
                  {DESK_GO_KINDS.map((kind) => (
                    <li role="none" key={kind}>
                      <button
                        type="button"
                        role="menuitem"
                        title={`Run ${DESK_GO_PROFILES[kind].name} cues from the timeline`}
                        data-testid={`window-${kind}-go`}
                        onClick={() => {
                          openDeskGoFromMenu(kind);
                        }}
                      >
                        <span>{DESK_GO_PROFILES[kind].name} Go…</span>
                      </button>
                    </li>
                  ))}
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Art-Net and sACN timecode, thin DMX send"
                      data-testid="window-network-io"
                      onClick={() => {
                        openNetworkIoFromMenu();
                      }}
                    >
                      <span>Art-Net / sACN…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Advanced: targets for raw UDP and TCP library actions"
                      data-testid="window-raw-io"
                      onClick={() => {
                        openRawIoFromMenu();
                      }}
                    >
                      <span>Raw UDP / TCP…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Play, stop and change songs from Bitfocus Companion"
                      data-testid="window-companion-remote"
                      onClick={() => {
                        openCompanionRemoteFromMenu();
                      }}
                    >
                      <span>Companion Remote…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      aria-checked={tempoTrackVisible}
                      title="Show or hide the Tempo track under the ruler"
                      onClick={() => {
                        openTempoTrackFromMenu();
                      }}
                    >
                      <span>
                        {tempoTrackVisible ? "✓ Tempo Track" : "Tempo Track"}
                      </span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      aria-checked={sectionsTrackVisible}
                      title="Show or hide the Sections track under the ruler"
                      data-testid="window-sections-track"
                      onClick={() => {
                        openSectionsTrackFromMenu();
                      }}
                    >
                      <span>
                        {sectionsTrackVisible
                          ? "✓ Sections Track"
                          : "Sections Track"}
                      </span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Show the Setlist tab in the left column — reorder songs, named setlists, project song pool"
                      data-testid="window-setlist"
                      onClick={() => {
                        openSetlistFromMenu();
                      }}
                    >
                      <span>
                        {leftRailTab === "setlist" ? "✓ Setlist…" : "Setlist…"}
                      </span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Personal cue templates on this device"
                      data-testid="window-cue-library"
                      onClick={() => {
                        openCueLibraryFromMenu();
                      }}
                    >
                      <span>Cue Library…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title="Open OSC drawer with dry-run / fire log expanded"
                      data-testid="window-osc-log"
                      onClick={() => {
                        openOscLogFromMenu();
                      }}
                    >
                      <span>OSC Log…</span>
                    </button>
                  </li>
                </ul>
              ) : null}
            </div>
          ) : null}
          {showInAppHelpMenu ? (
            <div className="file-menu-wrap" ref={helpMenuRef}>
              <button
                type="button"
                className={`file-menu-trigger${helpMenuOpen ? " open" : ""}`}
                aria-haspopup="menu"
                aria-expanded={helpMenuOpen}
                aria-controls="topbar-help-menu"
                title="Help menu (docs, shortcuts, alpha)"
                onClick={() => {
                  setHelpMenuOpen((prev) => !prev);
                  setFileMenuOpen(false);
                  setWindowMenuOpen(false);
                  setHelpOpen(false);
                  setShellDrawer(null);
                }}
              >
                Help
                <span className="file-menu-caret" aria-hidden>
                  ▾
                </span>
              </button>
              {helpMenuOpen ? (
                <ul
                  id="topbar-help-menu"
                  className="file-menu"
                  role="menu"
                  aria-label="Help"
                >
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => openDocsHelp("overview")}
                    >
                      <span>ShowCueDesigner Help…</span>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      title={`${fileAccel("/")} or ${shortcutLabel("help")}`}
                      onClick={() => openShortcutsHelp()}
                    >
                      <span>Keyboard Shortcuts…</span>
                      <kbd>{shortcutLabel("help")}</kbd>
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => openDocsHelp("alpha")}
                    >
                      <span>Alpha Testing…</span>
                    </button>
                  </li>
                </ul>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            className={editsLocked ? "mode-toggle show" : "mode-toggle edit"}
            aria-pressed={editsLocked}
            title={
              editsLocked
                ? "Show Mode on — click to exit and unlock edits"
                : "Enter Show Mode — lock destructive edits for SM / desk"
            }
            onClick={() => {
              if (editsLocked) {
                requestExitShowMode();
              } else {
                enterShowMode();
              }
            }}
          >
            {editsLocked ? "Show Mode" : "Edit Mode"}
          </button>
          <button
            type="button"
            className="primary"
            disabled={editsLocked}
            title={editsLocked ? SHOW_MODE_BANNER : undefined}
            onClick={() => audioInputRef.current?.click()}
          >
            Import audio
          </button>
          <input
            ref={audioInputRef}
            className="file-input"
            type="file"
            accept={ACCEPT_AUDIO}
            onChange={onImportAudio}
          />
          <input
            ref={projectInputRef}
            className="file-input"
            type="file"
            accept=".socd,.json,.cueproj.json,application/json"
            onChange={onOpenProject}
          />
          <input
            ref={sharePackageInputRef}
            className="file-input"
            type="file"
            accept=".socd.zip,.zip,.cueproj.zip,application/zip"
            onChange={onOpenSharedPackage}
          />
          <input
            ref={tempoMidiInputRef}
            className="file-input"
            type="file"
            accept={ACCEPT_MIDI}
            onChange={onImportTempoMidi}
          />
        </div>
      </header>

      {editsLocked ? (
        <div
          className="show-mode-banner"
          role="status"
          aria-live="polite"
          data-testid="show-mode-banner"
        >
          <span className="show-mode-banner-text">{SHOW_MODE_BANNER}</span>
          <span className="show-mode-banner-hint">
            Transport and panels stay available. Record-from-OSC stays locked.
          </span>
          <button
            type="button"
            className="show-mode-exit"
            onClick={requestExitShowMode}
          >
            Exit to Edit Mode
          </button>
        </div>
      ) : null}

      {/* ── Chrome: transport, shell toggles, drawers ── */}
      <div className="chrome">
      <div className="transport">
        <div className="transport-primary" aria-label="Transport and next cue">
        <div
          className="song-switcher"
          ref={songMenuRef}
          role="group"
          aria-label="Song switcher"
          onKeyDown={(e) => {
            if (e.key === "Escape" && songMenuOpen) {
              e.stopPropagation();
              setSongMenuOpen(false);
              setSongRenameDraft(null);
            }
          }}
        >
          <button
            type="button"
            className="song-step"
            aria-label="Previous song"
            title="Previous song"
            disabled={songLabel.slot <= 1}
            onClick={() => stepSong(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className={`song-pill${songMenuOpen ? " open" : ""}`}
            aria-haspopup="listbox"
            aria-expanded={songMenuOpen}
            aria-controls="song-switcher-menu"
            title={`Song ${songLabel.slot} of ${songLabel.total}: ${songLabel.title}`}
            onClick={() => {
              setSongMenuOpen((prev) => !prev);
              setSongRenameDraft(null);
            }}
          >
            <span className="song-pill-slot">
              {String(songLabel.slot).padStart(2, "0")}/{songLabel.total}
            </span>
            <span className="song-pill-title">{songLabel.title}</span>
            {chaseOnly && doc.settings.tcAutoSelect ? (
              <span
                className={`song-pill-tc${tcHold ? " held" : ""}`}
                data-testid="song-pill-tc"
                title={tcHold ? "TC auto-select held" : "Song follows incoming timecode"}
              >
                {tcHold ? "HOLD" : "TC"}
              </span>
            ) : null}
            <span className="file-menu-caret" aria-hidden>
              ▾
            </span>
          </button>
          <button
            type="button"
            className="song-step"
            aria-label="Next song"
            title="Next song"
            disabled={songLabel.slot >= songLabel.total}
            onClick={() => stepSong(1)}
          >
            ›
          </button>
          {songMenuOpen ? (
            <div id="song-switcher-menu" className="song-menu">
              <ul className="song-list" role="listbox" aria-label="Songs in setlist">
                {songSlots.map((slot) => {
                  const slotActive = slot.index === songLabel.slot - 1;
                  return (
                  <li key={slot.item.itemId} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={slotActive}
                      className={`song-option${slotActive ? " active" : ""}`}
                      data-testid="song-option"
                      onClick={() => {
                        setSongMenuOpen(false);
                        void switchSong(slot.song.id, slot.item.itemId);
                      }}
                    >
                      <span className="song-option-slot">
                        {String(slot.index + 1).padStart(2, "0")}
                      </span>
                      <span className="song-option-title">{slot.song.name}</span>
                      <span className="song-option-tc">
                        {formatTimecode(slot.tcStartSec, project.settings.fps)}
                      </span>
                    </button>
                  </li>
                  );
                })}
              </ul>
              {songRenameDraft != null ? (
                <form
                  className="song-rename"
                  onSubmit={(e) => {
                    e.preventDefault();
                    onRenameSong(doc.activeSongId, songRenameDraft);
                    setSongRenameDraft(null);
                  }}
                >
                  <input
                    autoFocus
                    aria-label="Song title"
                    value={songRenameDraft}
                    onChange={(e) => setSongRenameDraft(e.target.value)}
                  />
                  <button type="submit" className="primary">
                    OK
                  </button>
                </form>
              ) : (
                <div className="song-menu-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setSongMenuOpen(false);
                      void onAddSong();
                    }}
                  >
                    New song
                  </button>
                  <button
                    type="button"
                    onClick={() => setSongRenameDraft(songLabel.title)}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    data-testid="song-menu-open-setlist"
                    title="Reorder songs and switch setlists. To delete a song from the project, use the All Songs tab."
                    onClick={() => {
                      setSongMenuOpen(false);
                      setLeftRailTab("setlist");
                    }}
                  >
                    Open Setlist Panel…
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
        {chaseOnly ? (
          <div
            className={`tc-auto-strip${
              !doc.settings.tcAutoSelect ? " off" : tcHold ? " held" : ` live-${tcLive.kind}`
            }${tcStripBadge ? " with-badge" : ""}`}
            role="status"
            aria-live="polite"
            data-testid="tc-auto-strip"
          >
            <span className="tc-auto-badge">
              {!doc.settings.tcAutoSelect ? "TC AUTO OFF" : tcHold ? "TC HELD" : "TC AUTO"}
            </span>
            {tcChaseView.freewheel ? (
              <span className="tc-auto-badge freewheel" data-testid="tc-strip-freewheel">
                FREEWHEEL{" "}
                <span aria-hidden>
                  {formatFreewheelTime(
                    Math.ceil(
                      tcChaseView.freewheel.totalSec -
                        tcChaseView.freewheel.elapsedSec,
                    ),
                  ).replace(".0", "")}
                </span>
              </span>
            ) : tcChaseView.report.correction === "on" ? (
              <span
                className="tc-auto-badge corrected"
                data-testid="tc-strip-corrected"
                title="Incoming timecode is being corrected — Window → Timecode…"
              >
                CORRECTED
              </span>
            ) : null}
            {doc.settings.tcAutoSelect ? (
              <>
                {tcStripTextShown ? (
                  <span
                    className="tc-auto-text"
                    data-testid="tc-auto-text"
                    title={tcStripLine}
                  >
                    {tcStripLine}
                  </span>
                ) : null}
                {tcHold ? (
                  <button
                    type="button"
                    className="primary"
                    data-testid="tc-resume-auto"
                    title="Follow incoming timecode again"
                    onClick={resumeTcAuto}
                  >
                    Resume TC Auto
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="tc-hold-song"
                    title="Stay on this song even if timecode enters another song’s range"
                    onClick={holdCurrentSong}
                  >
                    Hold Current Song
                  </button>
                )}
              </>
            ) : (
              <span className="tc-auto-text">
                Song stays on manual selection — enable in Window → Timecode… → Song Timecode Map
              </span>
            )}
          </div>
        ) : null}
        <button
          type="button"
          className="primary"
          onClick={togglePlay}
          disabled={!mediaUrl || chaseOnly}
          title={
            chaseOnly
              ? "File transport disabled while Sync is chasing timecode (chase-only)"
              : undefined
          }
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={() => seek(0)} disabled={!mediaUrl || chaseOnly}>
          ⇤
        </button>
        <div
          className="mode-switch"
          role="group"
          aria-label="Time display mode"
        >
          {TIME_DISPLAY_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              className={timeMode === mode ? "mode-btn active" : "mode-btn"}
              aria-pressed={timeMode === mode}
              onClick={() => setTimeMode(mode)}
              title={timeDisplayModeLabel(mode)}
            >
              {mode === "absolute"
                ? "Abs"
                : mode === "timecode"
                  ? "TC"
                  : "Mus"}
            </button>
          ))}
        </div>
        <div className="clock-block">
          <span className="clock" title={timeDisplayModeLabel(timeMode)}>
            {clockNow}
          </span>
        </div>
        <input
          className="scrub"
          type="range"
          min={0}
          max={duration || 1}
          step={0.001}
          value={Math.min(currentTime, duration || 1)}
          disabled={!mediaUrl || chaseOnly}
          title={
            chaseOnly
              ? "Scrub disabled while Sync is chasing timecode — playhead follows TC"
              : undefined
          }
          onChange={(e) => seek(Number(e.target.value))}
        />
        <span className="clock clock-end">
          {clockEnd}
        </span>
        <div
          className="countdown-block"
          aria-label="Countdown to next cue"
          title={
            nextCue
              ? `Next #${nextCue.ordinalGlobal} · ${nextCue.cueNoDept} ${nextCue.label} at ${formatTime(nextCue.tAbs, timeMode, project.settings)}`
              : "No cue after playhead in the selected department scope"
          }
        >
          <span className="countdown-label">Next</span>
          <span className="countdown-time" aria-live="polite">
            {nextCueRemainSec != null
              ? formatCountdownAbs(nextCueRemainSec)
              : "—"}
          </span>
          <span className="countdown-meta">
            {nextCue ? (
              <span
                className="countdown-dept"
                style={{ color: nextCueDept?.color ?? "var(--text-muted)" }}
              >
                {nextCueDept?.name ?? "?"}
              </span>
            ) : (
              <span className="countdown-empty">—</span>
            )}
          </span>
          <label className="countdown-scope-field">
            <select
              value={countdownScope}
              aria-label="Next-cue department scope"
              title="Filter which departments the next-cue countdown considers"
              onChange={(e) =>
                setCountdownScope(e.target.value as CountdownDeptScope)
              }
            >
              {COUNTDOWN_DEPT_SCOPES.map((scope) => (
                <option key={scope} value={scope}>
                  {countdownDeptScopeLabel(scope)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          className="cue-at-playhead"
          onClick={(e) => placeAtPlayhead(e.altKey)}
          disabled={
            editsLocked || (placeDeptIds.length === 0 && !activeDeptId)
          }
          title={
            editsLocked
              ? SHOW_MODE_BANNER
              : placeDeptIds.length > 1
                ? `Place one cue per selected department at playhead (${placeDeptIds.length} depts). Hold Alt for free placement (Alt+${shortcutLabel("placeCue")}).`
                : `Place cue at playhead (${shortcutLabel("placeCue")}). Hold Alt for free placement (Alt+${shortcutLabel("placeCue")}). Check departments to place on several at once.`
          }
        >
          Cue
          {placeDeptIds.length > 1 ? ` ×${placeDeptIds.length}` : ""}{" "}
          <kbd>{shortcutLabel("placeCue")}</kbd>
        </button>
        </div>
        <div className="shell-toggles" aria-label="Live-ops drawers">
          <button
            type="button"
            className={`shell-toggle${shellDrawer === "loop" ? " open" : ""}${
              loopArmed ? " active-loop" : ""
            }`}
            aria-expanded={shellDrawer === "loop"}
            aria-controls="shell-drawer-loop"
            data-testid="loop-chip"
            title="Rehearsal loop (I / O / L)"
            onClick={() => toggleShellDrawer("loop")}
          >
            Loop
            {loopChipMeta ? (
              <span className="shell-toggle-meta">{loopChipMeta}</span>
            ) : null}
          </button>
          <button
            type="button"
            className={`shell-toggle${shellDrawer === "grid" ? " open" : ""}${
              tempoTrackVisible ? " active-tempo" : ""
            }`}
            aria-expanded={shellDrawer === "grid"}
            aria-controls="shell-drawer-grid"
            data-testid="grid-chip"
            title="Snap, Click, Follow, BPM / timing (Window → Tempo Track)"
            onClick={() => toggleShellDrawer("grid")}
          >
            Grid
            {gridChipMeta ? (
              <span className="shell-toggle-meta">{gridChipMeta}</span>
            ) : null}
          </button>
          <button
            type="button"
            className={`shell-toggle${shellDrawer === "osc" ? " open" : ""}${
              consoleTarget.kind === "wing" ? " active-osc" : ""
            }`}
            aria-expanded={shellDrawer === "osc"}
            aria-controls="shell-drawer-osc"
            data-testid="osc-chip"
            title="OSC Wing — desk target (IP / port / dry-run)"
            onClick={() => toggleShellDrawer("osc")}
          >
            OSC Wing
            {oscChipMeta ? (
              <span className="shell-toggle-meta">{oscChipMeta}</span>
            ) : null}
          </button>
          <button
            type="button"
            className={`shell-toggle${shellDrawer === "companion" ? " open" : ""}${
              oscListening ? " active-osc" : ""
            }`}
            aria-expanded={shellDrawer === "companion"}
            aria-controls="shell-drawer-companion"
            data-testid="companion-chip"
            title={
              oscUdpAvailable
                ? "Companion / GO — listen, record-from-GO, desk GO send"
                : "Companion prefs — UDP Listen/Send need the desktop app (Help)"
            }
            onClick={() => toggleShellDrawer("companion")}
          >
            <span
              className={`shell-toggle-led${oscListening ? " osc-listening" : ""}`}
              aria-hidden
            >
              <span className="sync-lock-dot" />
            </span>
            Companion
            {companionChipMeta ? (
              <span className="shell-toggle-meta">{companionChipMeta}</span>
            ) : null}
          </button>
          <div className="help-wrap" ref={helpPopoverRef}>
            {helpOpen ? (
              <div
                id="shell-help-popover"
                className={`help-popover${shortcutSettingsOpen ? " help-popover-wide" : ""}`}
                role="dialog"
                aria-label="Keyboard shortcuts"
              >
                {shortcutSettingsOpen ? (
                  <Suspense fallback={null}>
                    <ShortcutSettings
                      open
                      bindings={shortcutBindings}
                      onChange={applyShortcutBindings}
                      onReset={resetShortcutsToDefaults}
                      onClose={() => setShortcutSettingsOpen(false)}
                    />
                  </Suspense>
                ) : (
                  <>
                    <div className="help-popover-title">Shortcuts</div>
                    <ul className="help-list">
                      <li>
                        <kbd>{shortcutLabel("play")}</kbd> Play / pause
                        (Internal Sync)
                      </li>
                      <li>
                        <kbd>{shortcutLabel("follow")}</kbd> Follow playhead
                      </li>
                      <li>
                        <kbd>{shortcutLabel("zoomOut")}</kbd> /{" "}
                        <kbd>{shortcutLabel("zoomIn")}</kbd> Zoom out / in
                      </li>
                      <li>
                        <kbd>{shortcutLabel("snap")}</kbd> Magnetic snap
                      </li>
                      <li>
                        <kbd>{shortcutLabel("home")}</kbd> Home (start)
                      </li>
                      <li>
                        <kbd>{shortcutLabel("click")}</kbd> Click metronome
                      </li>
                      <li>
                        <kbd>{shortcutLabel("placeCue")}</kbd> Cue at playhead
                        · <kbd>Alt</kbd>+
                        <kbd>{shortcutLabel("placeCue")}</kbd> free
                      </li>
                      <li>
                        <kbd>{shortcutLabel("setLoopIn")}</kbd> /{" "}
                        <kbd>{shortcutLabel("setLoopOut")}</kbd> Loop In / Out
                        · <kbd>{shortcutLabel("toggleLoop")}</kbd> arm loop
                      </li>
                      <li>
                        <kbd>{shortcutLabel("help")}</kbd> This help ·{" "}
                        <kbd>Esc</kbd> close panels
                      </li>
                      <li>
                        File: <kbd>{fileAccel("N")}</kbd> New ·{" "}
                        <kbd>{fileAccel("O")}</kbd> Open ·{" "}
                        <kbd>{fileAccel("I")}</kbd> Import Audio… · Import Tempo
                        MIDI… · <kbd>{fileAccel("S")}</kbd> Save ·{" "}
                        <kbd>{fileAccel("E")}</kbd> Export
                        {!isDesktopShell
                          ? ` (in-app File menu; ${fileAccelIsMeta ? "⌘" : "Ctrl"} accelerators)`
                          : ""}
                      </li>
                      <li>
                        Window: <kbd>{fileAccel("T")}</kbd> Timecode… · Tempo
                        Track · Sections Track · Cue Library… · OSC Log…
                      </li>
                      <li>
                        Shortcuts: web uses page keydown; desktop claims bare
                        letters in the shell (no double-toggle)
                      </li>
                      <li>
                        Hold <kbd>Alt</kbd> while placing / dragging to bypass
                        snap
                      </li>
                      <li>
                        <kbd>Alt</kbd>/<kbd>⌥</kbd>-drag selected cues to copy
                        them (keeps relative spacing)
                      </li>
                      <li>
                        <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+wheel zooms to cursor
                      </li>
                      <li>⌘/Ctrl-click multi-select cues</li>
                      <li>
                        Window → Sections Track: draw ranges; Inspector list
                        renames inline; Copy section cues…
                      </li>
                      <li>
                        Full docs: menu bar{" "}
                        <strong>Help → ShowCueDesigner Help…</strong>
                        {isDesktopShell && desktopPlatform === "darwin"
                          ? " (macOS menu bar, top of screen — not inside the window)"
                          : ""}
                      </li>
                    </ul>
                    <button
                      type="button"
                      className="help-customize-btn"
                      data-testid="help-open-docs-from-shortcuts"
                      onClick={() => openDocsHelp("overview")}
                    >
                      ShowCueDesigner Help…
                    </button>
                    <button
                      type="button"
                      className="help-customize-btn help-customize-btn-secondary"
                      onClick={() => openDocsHelp("alpha")}
                    >
                      Alpha Testing…
                    </button>
                    <button
                      type="button"
                      className="help-customize-btn"
                      onClick={() => setShortcutSettingsOpen(true)}
                    >
                      Customize…
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {docsHelpOpen ? (
        <Suspense fallback={null}>
          <HelpPanel
            open={docsHelpOpen}
            sectionId={helpSectionId}
            onSectionChange={setHelpSectionId}
            onClose={() => setDocsHelpOpen(false)}
            onOpenShortcuts={() => openShortcutsHelp()}
          />
        </Suspense>
      ) : null}

      {/* ── Timecode panel (chase + generate) ── */}
      {timecodePanelOpen ? (
        <div
          id="timecode-panel"
          className="timecode-panel"
          role="dialog"
          aria-label="Timecode"
          aria-modal="false"
        >
          <div className="timecode-panel-header">
            <h2>Timecode</h2>
            <button
              type="button"
              className="timecode-panel-close"
              title="Close Timecode panel"
              aria-label="Close Timecode panel"
              onClick={() => setTimecodePanelOpen(false)}
            >
              ×
            </button>
          </div>
          <div
            id="timecode-sync"
            className={`timecode-section sync-block${
              timecodeFocus === "sync" ? " focused" : ""
            }`}
            aria-label="Timecode sync source"
          >
            <h3 className="timecode-section-title">Sync</h3>
          <label className="sync-source-field">
            Source
            <select
              value={syncSource}
              title="Internal = file clock. LTC / MTC / Art-Net / sACN = chase-only (Play/Space disabled)."
              aria-label="Timecode sync source"
              onChange={(e) =>
                setSyncSource(e.target.value as SyncClockSource)
              }
            >
              {SYNC_CLOCK_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src === "internal"
                    ? "Internal"
                    : src === "ltc"
                      ? "LTC"
                      : src === "mtc"
                        ? "MTC"
                        : src === "artnet"
                          ? "Art-Net"
                          : "sACN"}
                </option>
              ))}
            </select>
          </label>
          {syncSource === "ltc" ? (
            <>
              <label className="sync-source-field sync-ltc-device-field">
                Device
                <select
                  value={ltcDeviceId}
                  disabled={
                    ltcDevicesLoading ||
                    ltcDevices.length === 0 ||
                    audioIoSwitchLock.locked
                  }
                  title={
                    audioIoSwitchLock.locked && audioIoSwitchLock.message
                      ? audioIoSwitchLock.message
                      : "Audio input for LTC (includes multichannel Wing / Dante / SoundGrid)"
                  }
                  aria-label="LTC audio input device"
                  onChange={(e) => {
                    const id = e.target.value;
                    if (
                      id !== ltcDeviceId &&
                      refuseAudioIoDeviceSwitch()
                    ) {
                      return;
                    }
                    const info = ltcDevices.find((d) => d.deviceId === id);
                    const max = Math.max(1, info?.channelCount ?? 1);
                    const ch = Math.min(ltcChannelIndex, max - 1);
                    ltcRouteRef.current = { deviceId: id, channelIndex: ch };
                    setLtcDeviceId(id);
                    setLtcChannelIndex(ch);
                    void syncRef.current?.applyLtcRoute();
                  }}
                >
                  {ltcDevices.length === 0 ? (
                    <option value="">
                      {devicePickerEmptyLabel(
                        ltcDevicesLoading,
                        ltcDevicesIssue,
                        "No audio inputs",
                      )}
                    </option>
                  ) : (
                    ltcDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label} ({d.channelCount} ch)
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="sync-source-field">
                Ch
                <select
                  value={ltcChannelIndex}
                  disabled={ltcDevicesLoading || ltcDevices.length === 0}
                  title="Input channel carrying LTC (1-based in the label)"
                  aria-label="LTC input channel"
                  onChange={(e) => {
                    const ch = Number(e.target.value);
                    ltcRouteRef.current = {
                      deviceId: ltcDeviceId,
                      channelIndex: ch,
                    };
                    setLtcChannelIndex(ch);
                    void syncRef.current?.applyLtcRoute();
                  }}
                >
                  {Array.from(
                    {
                      length: Math.max(
                        1,
                        ltcDevices.find((d) => d.deviceId === ltcDeviceId)
                          ?.channelCount ?? 1,
                      ),
                    },
                    (_, i) => (
                      <option key={i} value={i}>
                        {i + 1}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <button
                type="button"
                className="sync-refresh-btn"
                disabled={ltcDevicesLoading}
                title="Re-enumerate audio inputs and channel counts"
                onClick={() => {
                  void (async () => {
                    await refreshLtcDevices();
                    void syncRef.current?.applyLtcRoute();
                  })();
                }}
              >
                {ltcDevicesLoading ? "…" : "↻"}
              </button>
            </>
          ) : null}
          {syncSource === "mtc" ? (
            <>
              <label className="sync-source-field sync-ltc-device-field">
                MIDI
                <select
                  value={midiInputId}
                  disabled={midiInputsLoading || midiInputs.length === 0}
                  title="MIDI input port for MTC (IAC, USB interface, desk)"
                  aria-label="MTC MIDI input"
                  onChange={(e) => {
                    const id = e.target.value;
                    midiRouteRef.current = { inputId: id };
                    setMidiInputId(id);
                    void syncRef.current?.applyMtcRoute();
                  }}
                >
                  {midiInputs.length === 0 ? (
                    <option value="">
                      {devicePickerEmptyLabel(
                        midiInputsLoading,
                        midiInputsIssue,
                        "No MIDI inputs",
                      )}
                    </option>
                  ) : (
                    midiInputs.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.manufacturer
                          ? `${i.name} (${i.manufacturer})`
                          : i.name}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <button
                type="button"
                className="sync-refresh-btn"
                disabled={midiInputsLoading}
                title="Re-enumerate MIDI inputs"
                onClick={() => {
                  void (async () => {
                    await refreshMidiInputs();
                    void syncRef.current?.applyMtcRoute();
                  })();
                }}
              >
                {midiInputsLoading ? "…" : "↻"}
              </button>
            </>
          ) : null}
          <span
            className={`sync-status sync-lock-${syncStatus.lock}${
              syncStatus.fpsMatch ? "" : " sync-fps-mismatch"
            }`}
            title={syncStatus.detail}
          >
            <span className="sync-lock-dot" aria-hidden />
            <span className="sync-lock-label">
              {syncLockChipLabel(syncSource, syncStatus.lock, isDesktopShell)}
            </span>
            {syncStatus.tcDisplay ? (
              <span className="sync-tc">{syncStatus.tcDisplay}</span>
            ) : null}
            {!syncStatus.fpsMatch ? (
              <span className="sync-fps-warn" title={syncStatus.detail}>
                FPS≠
              </span>
            ) : null}
          </span>
          {syncSource === "ltc" && ltcDevicesIssue ? (
            <span className="media-cap-hint" title={ltcDevicesIssue}>
              {ltcDevicesIssue}
            </span>
          ) : null}
          {syncSource === "mtc" && midiInputsIssue ? (
            <span className="media-cap-hint" title={midiInputsIssue}>
              {midiInputsIssue}
            </span>
          ) : null}
          {(syncSource === "artnet" || syncSource === "sacn") &&
          !hasNetworkTimecodeUdp() ? (
            <span
              className="media-cap-hint"
              data-testid="sync-network-web-note"
              title={NETWORK_TIMECODE_WEB}
            >
              {NETWORK_TIMECODE_WEB}
            </span>
          ) : null}
          {(syncSource === "artnet" || syncSource === "sacn") &&
          hasNetworkTimecodeUdp() ? (
            <span className="media-cap-hint" title={syncStatus.detail}>
              {syncSource === "artnet"
                ? `Art-Net UDP ${networkIoBindingRef.current.artnetPort}`
                : `sACN universe ${networkIoBindingRef.current.sacnUniverse}`}
            </span>
          ) : null}
          </div>

          <TimecodeChaseSettings
            desktop={isDesktopShell}
            chasing={chaseOnly}
            prefs={tcChasePrefs}
            view={tcChaseView}
            onChange={patchTcChasePrefs}
            onStopFreewheel={() => syncRef.current?.stopFreewheel()}
            onResetCounters={() => syncRef.current?.resetLockCounters()}
          />

          <div
            id="timecode-songs"
            className="timecode-section tc-map"
            aria-label="Song Timecode Map"
            data-testid="tc-map"
          >
            <h3 className="timecode-section-title">Song Timecode Map</h3>
            <p className="tc-map-hint">
              Each song starts at its own timecode (e.g. 02:00:00:00). End is
              derived from audio / last cue unless you set one. Incoming LTC / MTC / Art-Net / sACN
              picks the song after 3 stable frames.
            </p>
            <div className="tc-map-prefs">
              <label className="tc-map-check">
                <input
                  type="checkbox"
                  data-testid="tc-auto-select-toggle"
                  checked={doc.settings.tcAutoSelect}
                  onChange={(e) =>
                    commitTcMapEdit("TC auto-select", (d) =>
                      setTcPrefs(d, { tcAutoSelect: e.target.checked }),
                    )
                  }
                />
                Auto-select song from incoming timecode
              </label>
              <label className="tc-map-scope">
                Match
                <select
                  value={doc.settings.tcMatchScope}
                  data-testid="tc-match-scope"
                  aria-label="Timecode match scope"
                  onChange={(e) =>
                    commitTcMapEdit("TC match scope", (d) =>
                      setTcPrefs(d, { tcMatchScope: e.target.value as TcMatchScope }),
                    )
                  }
                >
                  <option value="activeSetlist">Active setlist</option>
                  <option value="allSongs">All project songs</option>
                </select>
              </label>
              <button
                type="button"
                data-testid="tc-auto-space"
                className="tc-map-auto-space"
                title="Slot 1 at 01:00:00:00, slot 2 at 02:00:00:00, … for the active setlist"
                onClick={() =>
                  commitTcMapEdit("auto-space Start TC", (d) => autoSpaceSongStarts(d))
                }
              >
                Auto-space 1 h
              </button>
            </div>
            {(() => {
              const fps = project.settings.fps;
              const windows = songTcWindows(doc, doc.settings.tcMatchScope);
              const issues = songTcIssues(windows);
              const draftFor = (key: string, fallback: string) =>
                tcMapDraft?.key === key ? tcMapDraft.value : fallback;
              const startDraft = (key: string, value: string) =>
                setTcMapDraft({ key, value });
              const commitDraft = (key: string, apply: (text: string) => void) => {
                if (tcMapDraft?.key !== key) return;
                const text = tcMapDraft.value;
                setTcMapDraft(null);
                apply(text);
              };
              return (
                <div className="tc-map-table-wrap">
                <table className="tc-map-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Song</th>
                      <th>Start TC</th>
                      <th>End TC</th>
                      <th title="Seconds before Start TC that already select the song">
                        Pre-roll s
                      </th>
                      <th title="Include in incoming-TC matching">Trigger</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {windows.map((w) => {
                      const mine = issues.filter((i) => i.itemId === w.itemId);
                      const isActive =
                        w.itemId === `song:${doc.activeSongId}` ||
                        setlistSlots(doc)[activeSlotIndex(doc)]?.item.itemId === w.itemId;
                      const kStart = `${w.itemId}:start`;
                      const kEnd = `${w.itemId}:end`;
                      const kPre = `${w.itemId}:pre`;
                      const inSet = !w.itemId.startsWith("song:");
                      return (
                        <tr
                          key={w.itemId}
                          className={`${isActive ? "active" : ""}${mine.length ? " conflict" : ""}`}
                          data-testid="tc-map-row"
                          data-item-id={w.itemId}
                        >
                          <td>{w.slot}</td>
                          <td className="tc-map-song" title={w.name}>
                            {w.name}
                            {w.reprise ? <span className="tc-map-tag">reprise</span> : null}
                            {!inSet ? <span className="tc-map-tag">pool</span> : null}
                          </td>
                          <td>
                            <input
                              className="tc-map-input"
                              data-testid="tc-map-start"
                              aria-label={`Start TC for ${w.name}`}
                              spellCheck={false}
                              value={draftFor(kStart, formatTimecode(w.startSec, fps))}
                              onChange={(e) => startDraft(kStart, e.target.value)}
                              onBlur={() =>
                                commitDraft(kStart, (text) => {
                                  const sec = parseTimecode(text, fps);
                                  if (sec == null) return;
                                  commitTcMapEdit("Start TC", (d) =>
                                    inSet
                                      ? setSlotStartTc(d, w.itemId, sec)
                                      : setSongTcStart(d, w.songId, sec),
                                  );
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                if (e.key === "Escape") setTcMapDraft(null);
                              }}
                            />
                            {w.overridden ? (
                              <button
                                type="button"
                                className="tc-map-reset"
                                title="Remove this slot’s Start TC override (use the song’s own Start TC)"
                                data-testid="tc-map-clear-override"
                                onClick={() =>
                                  commitTcMapEdit("Start TC", (d) =>
                                    clearSlotStartOverride(d, w.itemId),
                                  )
                                }
                              >
                                ↺
                              </button>
                            ) : null}
                          </td>
                          <td>
                            <input
                              className={`tc-map-input${w.endDerived ? " derived" : ""}`}
                              data-testid="tc-map-end"
                              aria-label={`End TC for ${w.name}`}
                              spellCheck={false}
                              title={
                                w.endDerived
                                  ? "Derived from audio length / last cue. Type a timecode to set it explicitly; clear to go back to derived."
                                  : "Explicit End TC. Clear the field to go back to derived."
                              }
                              value={draftFor(kEnd, formatTimecode(w.endSec, fps))}
                              onChange={(e) => startDraft(kEnd, e.target.value)}
                              onBlur={() =>
                                commitDraft(kEnd, (text) => {
                                  if (text.trim() === "") {
                                    commitTcMapEdit("End TC", (d) =>
                                      setSongTcEnd(d, w.songId, null),
                                    );
                                    return;
                                  }
                                  const sec = parseTimecode(text, fps);
                                  if (sec == null) return;
                                  commitTcMapEdit("End TC", (d) =>
                                    setSongTcEnd(d, w.songId, sec),
                                  );
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                if (e.key === "Escape") setTcMapDraft(null);
                              }}
                            />
                          </td>
                          <td>
                            <input
                              className="tc-map-input tc-map-pre"
                              data-testid="tc-map-preroll"
                              aria-label={`Pre-roll seconds for ${w.name}`}
                              inputMode="decimal"
                              value={draftFor(kPre, String(w.preRollSec))}
                              onChange={(e) => startDraft(kPre, e.target.value)}
                              onBlur={() =>
                                commitDraft(kPre, (text) => {
                                  const sec = Number(text);
                                  if (!Number.isFinite(sec) || sec < 0) return;
                                  commitTcMapEdit("pre-roll", (d) =>
                                    setSongTcPreRoll(d, w.songId, sec),
                                  );
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                if (e.key === "Escape") setTcMapDraft(null);
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              data-testid="tc-map-trigger"
                              aria-label={`Match incoming timecode to ${w.name}`}
                              checked={w.triggerEnabled}
                              onChange={(e) =>
                                commitTcMapEdit("TC trigger", (d) =>
                                  setSongTcTrigger(d, w.songId, e.target.checked),
                                )
                              }
                            />
                          </td>
                          <td
                            className={`tc-map-status${mine.length ? " warn" : ""}`}
                            data-testid="tc-map-status"
                          >
                            {!w.triggerEnabled
                              ? "ignored"
                              : mine.length
                                ? mine
                                    .map((i) =>
                                      i.kind === "overlap"
                                        ? `overlaps ${i.withSlot} ${i.withName}`
                                        : `pre-roll hits ${i.withSlot} ${i.withName}`,
                                    )
                                    .join("; ")
                                : w.overridden
                                  ? "slot override"
                                  : "ok"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              );
            })()}
          </div>

          <div
            id="timecode-generate"
            className={`timecode-section sync-block generate-block${
              timecodeFocus === "generate" ? " focused" : ""
            }`}
            aria-label="Outgoing timecode generate"
          >
            <h3 className="timecode-section-title">Generate</h3>
          <label className="sync-source-field">
            Flavour
            <select
              value={generateFlavour}
              title="Outgoing TC flavour — LTC, MTC, Art-Net, or sACN. Independent of Sync chase."
              aria-label="Outgoing timecode flavour"
              onChange={(e) => {
                const next = e.target.value as GenerateFlavour;
                setGenerateFlavour(next);
                setGenerateArmed(false);
                void (async () => {
                  try {
                    await generateRef.current?.setFlavour(next);
                    setGenerateStatus(emptyGenerateStatus(next));
                  } catch (err) {
                    setStatus(
                      `Generate flavour switch failed: ${
                        err instanceof Error ? err.message : String(err)
                      }`,
                    );
                  }
                })();
              }}
            >
              {GENERATE_FLAVOURS.map((flav) => (
                <option key={flav} value={flav}>
                  {flav === "ltc"
                    ? "LTC out"
                    : flav === "mtc"
                      ? "MTC out"
                      : flav === "artnet"
                        ? "Art-Net out"
                        : "sACN out"}
                </option>
              ))}
            </select>
          </label>
          {generateFlavour === "ltc" ? (
            <>
              <label className="sync-source-field sync-ltc-device-field">
                Out
                <select
                  value={ltcOutDeviceId}
                  disabled={
                    ltcOutDevicesLoading ||
                    ltcOutDevices.length === 0 ||
                    audioIoSwitchLock.locked
                  }
                  title={
                    audioIoSwitchLock.locked && audioIoSwitchLock.message
                      ? audioIoSwitchLock.message
                      : "Audio output for LTC — use a dedicated TC feed (BlackHole / Dante / interface), not FOH or monitors"
                  }
                  aria-label="LTC audio output device"
                  onChange={(e) => {
                    const id = e.target.value;
                    if (
                      id !== ltcOutDeviceId &&
                      refuseAudioIoDeviceSwitch()
                    ) {
                      return;
                    }
                    const info = ltcOutDevices.find((d) => d.deviceId === id);
                    const max = Math.max(1, info?.channelCount ?? 1);
                    const ch = Math.min(ltcOutChannelIndex, max - 1);
                    ltcOutRouteRef.current = { deviceId: id, channelIndex: ch };
                    setLtcOutDeviceId(id);
                    setLtcOutChannelIndex(ch);
                    void generateRef.current?.applyRoute();
                  }}
                >
                  {ltcOutDevices.length === 0 ? (
                    <option value="">
                      {devicePickerEmptyLabel(
                        ltcOutDevicesLoading,
                        ltcOutDevicesIssue,
                        "No audio outputs",
                      )}
                    </option>
                  ) : (
                    ltcOutDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label} ({d.channelCount} ch)
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="sync-source-field">
                Ch
                <select
                  value={ltcOutChannelIndex}
                  disabled={
                    ltcOutDevicesLoading || ltcOutDevices.length === 0
                  }
                  title="Output channel for LTC (other channels stay silent on this context)"
                  aria-label="LTC output channel"
                  onChange={(e) => {
                    const ch = Number(e.target.value);
                    ltcOutRouteRef.current = {
                      deviceId: ltcOutDeviceId,
                      channelIndex: ch,
                    };
                    setLtcOutChannelIndex(ch);
                    void generateRef.current?.applyRoute();
                  }}
                >
                  {Array.from(
                    {
                      length: Math.max(
                        1,
                        ltcOutDevices.find((d) => d.deviceId === ltcOutDeviceId)
                          ?.channelCount ?? 1,
                      ),
                    },
                    (_, i) => (
                      <option key={i} value={i}>
                        {i + 1}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <button
                type="button"
                className="sync-refresh-btn"
                disabled={ltcOutDevicesLoading}
                title="Re-enumerate audio outputs"
                onClick={() => {
                  void (async () => {
                    await refreshLtcOutDevices();
                    void generateRef.current?.applyRoute();
                  })();
                }}
              >
                {ltcOutDevicesLoading ? "…" : "↻"}
              </button>
              <button
                type="button"
                className={`generate-arm-btn${generateArmed ? " armed" : ""}${
                  generateStatus.emitting ? " emitting" : ""
                }`}
                disabled={ltcOutDevices.length === 0 || !ltcOutDeviceId}
                title={
                  generateArmed
                    ? "Disarm LTC out (closes audio graph). Does not affect Sync chase."
                    : "Arm LTC out. Emits while Internal plays, or while chase is locked or freewheeling. Does not affect Sync chase."
                }
                aria-pressed={generateArmed}
                onClick={() => {
                  const on = !generateArmed;
                  setGenerateArmed(on);
                  void (async () => {
                    try {
                      if (on) await refreshLtcOutDevices();
                      await generateRef.current?.setArmed(on);
                      if (on) {
                        generateRef.current?.primeFromGesture();
                        generateRunningRef.current = false;
                        syncGenerateOutputRef.current();
                      }
                    } catch (err) {
                      setGenerateArmed(false);
                      setStatus(
                        `LTC generate arm failed: ${
                          err instanceof Error ? err.message : String(err)
                        }`,
                      );
                    }
                  })();
                }}
              >
                {generateArmed ? "Disarm" : "Arm"}
              </button>
            </>
          ) : generateFlavour === "mtc" ? (
            <>
              <label className="sync-source-field sync-ltc-device-field">
                MIDI
                <select
                  value={midiOutputId}
                  disabled={midiOutputsLoading || midiOutputs.length === 0}
                  title="MIDI output for MTC — use IAC / virtual cable / desk MIDI in"
                  aria-label="MTC MIDI output port"
                  onChange={(e) => {
                    const id = e.target.value;
                    midiOutRouteRef.current = { outputId: id };
                    setMidiOutputId(id);
                    void generateRef.current?.applyRoute();
                  }}
                >
                  {midiOutputs.length === 0 ? (
                    <option value="">
                      {devicePickerEmptyLabel(
                        midiOutputsLoading,
                        midiOutputsIssue,
                        "No MIDI outputs",
                      )}
                    </option>
                  ) : (
                    midiOutputs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <button
                type="button"
                className="sync-refresh-btn"
                disabled={midiOutputsLoading}
                title="Re-enumerate MIDI outputs"
                onClick={() => {
                  void (async () => {
                    await refreshMidiOutputs();
                    void generateRef.current?.applyRoute();
                  })();
                }}
              >
                {midiOutputsLoading ? "…" : "↻"}
              </button>
              <button
                type="button"
                className={`generate-arm-btn${generateArmed ? " armed" : ""}${
                  generateStatus.emitting ? " emitting" : ""
                }`}
                disabled={midiOutputs.length === 0 || !midiOutputId}
                title={
                  generateArmed
                    ? "Disarm MTC out (stops MIDI). Does not affect Sync chase."
                    : "Arm MTC out. Emits while Internal plays, or while chase is locked or freewheeling. Does not affect Sync chase."
                }
                aria-pressed={generateArmed}
                onClick={() => {
                  const on = !generateArmed;
                  setGenerateArmed(on);
                  void (async () => {
                    try {
                      if (on) await refreshMidiOutputs();
                      await generateRef.current?.setArmed(on);
                      if (on) {
                        generateRef.current?.primeFromGesture();
                        generateRunningRef.current = false;
                        syncGenerateOutputRef.current();
                      }
                    } catch (err) {
                      setGenerateArmed(false);
                      setStatus(
                        `MTC generate arm failed: ${
                          err instanceof Error ? err.message : String(err)
                        }`,
                      );
                    }
                  })();
                }}
              >
                {generateArmed ? "Disarm" : "Arm"}
              </button>
            </>
          ) : (
            <>
              <span className="media-cap-hint" title="Destinations live in Window → Art-Net / sACN…">
                {generateFlavour === "artnet"
                  ? `Art-Net ${networkIoBinding.artnetHost}:${networkIoBinding.artnetPort}`
                  : `sACN u${networkIoBinding.sacnUniverse}`}
              </span>
              {!hasNetworkTimecodeUdp() ? (
                <span
                  className="media-cap-hint"
                  data-testid="generate-network-web-note"
                >
                  {NETWORK_TIMECODE_WEB}
                </span>
              ) : null}
              <button
                type="button"
                className={`generate-arm-btn${generateArmed ? " armed" : ""}${
                  generateStatus.emitting ? " emitting" : ""
                }`}
                disabled={!hasNetworkTimecodeUdp()}
                title={
                  generateArmed
                    ? "Disarm network timecode out. Does not affect Sync chase."
                    : "Arm network timecode out. Emits while Internal plays, or while chase is locked or freewheeling."
                }
                aria-pressed={generateArmed}
                data-testid="generate-network-arm"
                onClick={() => {
                  const on = !generateArmed;
                  setGenerateArmed(on);
                  void (async () => {
                    try {
                      await generateRef.current?.setArmed(on);
                      if (on) {
                        generateRunningRef.current = false;
                        syncGenerateOutputRef.current();
                      }
                    } catch (err) {
                      setGenerateArmed(false);
                      setStatus(
                        `Network generate arm failed: ${
                          err instanceof Error ? err.message : String(err)
                        }`,
                      );
                    }
                  })();
                }}
              >
                {generateArmed ? "Disarm" : "Arm"}
              </button>
            </>
          )}
          <span
            className={`sync-status generate-status${
              generateStatus.emitting ? " generate-emitting" : ""
            }${generateArmed ? " generate-armed" : ""}`}
            title={generateStatus.detail}
          >
            <span className="sync-lock-dot" aria-hidden />
            <span className="sync-lock-label">
              {generatePhaseLabel(generateArmed, generateStatus.emitting)}
            </span>
            {generateStatus.tcDisplay ? (
              <span className="sync-tc">{generateStatus.tcDisplay}</span>
            ) : (
              <span className="sync-tc generate-offset-hint">
                offset {formatTimecode(
                  project.settings.showTcOffsetSec,
                  project.settings.fps,
                )}
              </span>
            )}
          </span>
          {generateFlavour === "ltc" ? (
            <span
              className="generate-safety"
              title="Never route LTC into FOH or cue monitors"
            >
              LTC ≠ FOH
            </span>
          ) : generateFlavour === "mtc" ? (
            <span
              className="generate-safety"
              title="MTC goes to the selected MIDI out only — pick IAC / desk MIDI in, not a random controller"
            >
              MTC → MIDI
            </span>
          ) : (
            <span
              className="generate-safety"
              title="Art-Net / sACN timecode goes to the destinations in Window → Art-Net / sACN…"
            >
              {generateFlavour === "artnet" ? "Art-Net TC" : "sACN TC"}
            </span>
          )}
          {generateFlavour === "ltc" && ltcOutDevicesIssue ? (
            <span className="media-cap-hint" title={ltcOutDevicesIssue}>
              {ltcOutDevicesIssue}
            </span>
          ) : null}
          {generateFlavour === "mtc" && midiOutputsIssue ? (
            <span className="media-cap-hint" title={midiOutputsIssue}>
              {midiOutputsIssue}
            </span>
          ) : null}
          {generateFlavour === "ltc" && !supportsAudioOutputSinkId() ? (
            <span
              className="media-cap-hint"
              title="LTC out needs Chromium setSinkId to bind a dedicated TC feed"
            >
              LTC out needs Chromium / desktop (setSinkId)
            </span>
          ) : null}
          </div>
        </div>
      ) : null}

      <AudioIoPanel
        open={audioIoPanelOpen}
        desktop={isDesktopShell}
        focused={audioIoPanelOpen}
        machine={audioIoMachine}
        project={doc.audioIo}
        resolved={audioIoResolved}
        inputs={ltcDevices.map((d) => ({
          deviceId: d.deviceId,
          label: `${d.label} (${d.channelCount} ch)`,
        }))}
        outputs={ltcOutDevices.map((d) => ({
          deviceId: d.deviceId,
          label: `${d.label} (${d.channelCount} ch)`,
        }))}
        loading={ltcDevicesLoading || ltcOutDevicesLoading}
        devicesLocked={audioIoSwitchLock.locked}
        switchLockMessage={audioIoSwitchLock.message}
        sampleRates={audioIoSampleRates}
        sampleRateWarnings={audioIoRateWarnings}
        sampleRateBusy={audioIoSampleRateBusy}
        onClose={() => setAudioIoPanelOpen(false)}
        onRefresh={() => {
          void refreshLtcDevices();
          void refreshLtcOutDevices();
        }}
        onMachineSlot={onAudioIoMachineSlot}
        onProjectOverride={onAudioIoProjectOverride}
        onProjectLatency={onAudioIoProjectLatency}
      />

      <MidiIoPanel
        open={midiIoPanelOpen}
        desktop={isDesktopShell}
        focused={midiIoPanelOpen}
        inputs={libraryMidiInputs}
        outputs={libraryMidiOutputs}
        loading={libraryMidiPortsLoading}
        issue={libraryMidiPortsIssue}
        targets={project.midiTargets ?? []}
        defaultTargetId={project.defaultMidiTargetId}
        disabled={editsLocked}
        onClose={() => setMidiIoPanelOpen(false)}
        onRefresh={() => {
          void refreshLibraryMidiPorts();
        }}
        onTargetsChange={patchMidiTargets}
        onAddTarget={() => {
          if (editsLocked) return;
          const first = libraryMidiOutputs[0];
          const t = createMidiTarget({
            id: crypto.randomUUID(),
            name: `MIDI ${ (project.midiTargets ?? []).length + 1 }`,
            portId: first?.id ?? "",
            portName: first?.name ?? "",
            dryRun: true,
          });
          const next = [...(project.midiTargets ?? []), t];
          patchMidiTargets(next, project.defaultMidiTargetId ?? t.id);
        }}
      />

      <Ma3SyncPanel
        open={ma3SyncPanelOpen}
        desktop={isDesktopShell}
        focused={ma3SyncPanelOpen}
        binding={ma3Binding}
        rows={ma3Rows}
        showLocked={ma3ShowLocked}
        editsLocked={editsLocked}
        lastPush={ma3LastPush}
        watcherStatus={ma3WatcherStatus}
        commandCount={ma3Plan.plan.commands.length}
        onClose={() => setMa3SyncPanelOpen(false)}
        onBindingChange={patchMa3Binding}
        onPush={() => {
          void pushMa3TimecodeEvents();
        }}
        onLock={lockMa3Show}
        onUnlock={unlockMa3Show}
        onDownloadWatcher={downloadMa3Watcher}
      />

      <EosIoPanel
        open={eosIoPanelOpen}
        desktop={isDesktopShell}
        focused={eosIoPanelOpen}
        binding={eosBinding}
        departments={project.departments}
        department={resolveEosDepartment(project.departments, eosBinding)}
        rows={eosRows}
        showLocked={eosShowLocked}
        editsLocked={editsLocked}
        lastPush={eosLastPush}
        lastFire={eosLastFire}
        followStatus={eosDeskCue ? formatEosFollowStatus(eosDeskCue) : null}
        followCueId={eosFollowMatch?.cueId ?? null}
        pushCount={eosPushPlan.commands.length}
        onClose={() => setEosIoPanelOpen(false)}
        onBindingChange={patchEosBinding}
        onPush={() => {
          void pushEosCueLabels();
        }}
        onFireNext={fireEosNextCue}
        onLock={lockEosShow}
        onUnlock={unlockEosShow}
      />

      <MagicqFollowPanel
        open={magicqPanelOpen}
        desktop={isDesktopShell}
        binding={magicqBinding}
        departments={project.departments}
        department={resolveMagicqDepartment(project.departments, magicqBinding)}
        rows={magicqRows}
        follow={magicqFollow}
        match={matchMagicqCue(magicqFollow, magicqBinding, magicqRows)}
        editsLocked={editsLocked}
        listening={oscListening}
        listenPort={oscPrefs.listenPort}
        listenError={oscListenError}
        lastRequest={magicqLastRequest}
        onClose={() => setMagicqPanelOpen(false)}
        onBindingChange={patchMagicqBinding}
        onRequestFeedback={() => {
          void requestMagicqFeedback();
        }}
        onEnableListen={() => patchOscPrefs({ listenEnabled: true })}
      />

      {deskGoPanel ? (
        <DeskGoPanel
          key={deskGoPanel}
          kind={deskGoPanel}
          desktop={isDesktopShell}
          binding={deskGoBindings[deskGoPanel]}
          departments={project.departments}
          department={resolveBoundDepartment(
            project.departments,
            deskGoBindings[deskGoPanel],
          )}
          rows={deskGoRows(deskGoPanel, project, deskGoBindings[deskGoPanel])}
          editsLocked={editsLocked}
          status={deskGoStatus[deskGoPanel]}
          onClose={() => setDeskGoPanel(null)}
          onBindingChange={(patch) => patchDeskGoBinding(deskGoPanel, patch)}
          onGo={() => sendNextDeskGo(deskGoPanel)}
          onClearFailure={() =>
            setDeskGoStatus((prev) => ({
              ...prev,
              [deskGoPanel]: { ...prev[deskGoPanel], failure: null },
            }))
          }
        />
      ) : null}

      <NetworkIoPanel
        open={networkIoPanelOpen}
        desktop={isDesktopShell}
        focused={networkIoPanelOpen}
        binding={networkIoBinding}
        disabled={editsLocked}
        listenDetail={
          syncSource === "artnet" || syncSource === "sacn"
            ? syncStatus.detail
            : null
        }
        dmxStatus={networkDmxStatus}
        usbPorts={usbDmxPorts}
        usbPortsIssue={usbDmxPortsIssue}
        onClose={() => setNetworkIoPanelOpen(false)}
        onBindingChange={patchNetworkIoBinding}
        onRefreshUsbPorts={() => {
          void refreshUsbDmxPorts();
        }}
        onPulseDmx={() => {
          void sendNetworkDmx("pulse");
        }}
        onHoldDmx={() => {
          void sendNetworkDmx("hold");
        }}
        onClearDmx={() => {
          void sendNetworkDmx("clear");
        }}
      />

      {rawIoPanelOpen ? (
        <RawIoPanel
          desktop={isDesktopShell}
          targets={project.rawTargets ?? []}
          defaultTargetId={project.defaultRawTargetId}
          editsLocked={editsLocked}
          status={rawSendStatus}
          onClose={() => setRawIoPanelOpen(false)}
          onTargetsChange={patchRawTargets}
          onClearFailure={() =>
            setRawSendStatus((prev) => ({ ...prev, failure: null }))
          }
        />
      ) : null}

      {companionRemoteOpen ? (
        <CompanionRemotePanel
          desktop={isDesktopShell}
          prefs={companionRemotePrefs}
          listening={companionRemoteListening}
          error={companionRemoteError}
          lastCommand={companionRemoteLast}
          lastIgnored={companionRemoteIgnored}
          onPrefsChange={patchCompanionRemotePrefs}
          onStart={() => {
            void window.cueDesktop
              ?.startCompanionRemote?.(companionRemotePrefs)
              .then(showCompanionRemoteStatus);
          }}
          onStop={() => {
            void window.cueDesktop
              ?.stopCompanionRemote?.()
              .then(showCompanionRemoteStatus);
          }}
          onClose={() => setCompanionRemoteOpen(false)}
        />
      ) : null}

      {/* ── Shell drawers: Loop / Grid / OSC Wing / Companion ── */}
      {shellDrawer === "loop" ? (
      <div
        id="shell-drawer-loop"
        className="shell-drawer rehearsal-bar"
        aria-label="Rehearsal loop"
      >
        <span className="rehearsal-title">Loop</span>
        <div
          className="mode-switch"
          role="group"
          aria-label="Rehearsal loop mode"
        >
          {REHEARSAL_LOOP_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              className={loopMode === mode ? "mode-btn active" : "mode-btn"}
              aria-pressed={loopMode === mode}
              disabled={chaseOnly}
              title={
                mode === "ab"
                  ? "Manual A–B: set In/Out, then arm Loop"
                  : "On Pause, capture play-start → pause as A–B and arm Loop"
              }
              onClick={() => setLoopMode(mode)}
            >
              {rehearsalLoopModeLabel(mode)}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={!mediaUrl || chaseOnly}
          title={`Set loop In (A) at playhead (${shortcutLabel("setLoopIn")})`}
          onClick={setLoopInAtPlayhead}
        >
          In <kbd>{shortcutLabel("setLoopIn")}</kbd>
          {loopA != null ? (
            <span className="loop-point-val">
              {" "}
              {formatTime(loopA, timeMode, project.settings)}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          disabled={!mediaUrl || chaseOnly}
          title={`Set loop Out (B) at playhead (${shortcutLabel("setLoopOut")})`}
          onClick={setLoopOutAtPlayhead}
        >
          Out <kbd>{shortcutLabel("setLoopOut")}</kbd>
          {loopB != null ? (
            <span className="loop-point-val">
              {" "}
              {formatTime(loopB, timeMode, project.settings)}
            </span>
          ) : null}
        </button>
        <label
          className={`loop-arm${loopArmed ? " armed" : ""}${loopEnabled && !loopRegionValid ? " incomplete" : ""}`}
          title={
            chaseOnly
              ? "Loop wrap needs Internal Sync (file transport)"
              : loopRegionValid
                ? "While playing, wrap from Out (B) back to In (A)"
                : "Set In and Out (min ~50 ms span) before arming"
          }
        >
          <input
            type="checkbox"
            checked={loopEnabled}
            disabled={!mediaUrl || chaseOnly}
            aria-label="Arm rehearsal loop"
            onChange={(e) => {
              const on = e.target.checked;
              setLoopEnabled(on);
              if (on && !isValidLoopRegion(loopA, loopB)) {
                setStatus(
                  `Loop on — set In (${shortcutLabel("setLoopIn")}) and Out (${shortcutLabel("setLoopOut")}) first`,
                );
              } else {
                setStatus(on ? "Loop on" : "Loop off");
              }
            }}
          />
          Loop <kbd>{shortcutLabel("toggleLoop")}</kbd>
        </label>
        <button
          type="button"
          disabled={loopA == null && loopB == null}
          title="Clear In/Out and disarm loop"
          onClick={() => {
            setLoopA(null);
            setLoopB(null);
            setLoopEnabled(false);
            setStatus("Loop cleared");
          }}
        >
          Clear
        </button>
        <span className="rehearsal-hint" aria-live="polite">
          {chaseOnly
            ? "Internal Sync required for loop wrap"
            : loopArmed
              ? `Wrapping ${formatAbsoluteTime(loopA!)} → ${formatAbsoluteTime(loopB!)}`
              : loopMode === "pause"
                ? "Play a take, Pause to capture A–B"
                : "Set In / Out, then arm Loop"}
        </span>
      </div>
      ) : null}

      {shellDrawer === "grid" ? (
      <div
        id="shell-drawer-grid"
        className="shell-drawer grid-bar"
        aria-label="Snap, click, and timing settings"
        data-testid="grid-drawer"
      >
        <div
          className="grid-bar-row grid-bar-controls"
          role="group"
          aria-label="Snap, click, and follow"
        >
          <label className="grid-field">
            Snap
            <select
              value={project.settings.gridResolution}
              disabled={editsLocked}
              title={editsLocked ? SHOW_MODE_BANNER : undefined}
              onChange={(e) => {
                if (editsLocked) return;
                setProject((p) =>
                  updateSettings(p, {
                    gridResolution: e.target.value as GridResolution,
                  }),
                );
              }}
            >
              {GRID_RESOLUTIONS.map((res) => (
                <option key={res} value={res}>
                  {gridResolutionLabel(res)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid-field checkbox">
            <input
              type="checkbox"
              checked={project.settings.snapEnabled}
              disabled={editsLocked}
              onChange={(e) => {
                if (editsLocked) return;
                setProject((p) =>
                  updateSettings(p, { snapEnabled: e.target.checked }),
                );
              }}
            />
            Magnetic snap
          </label>
          <label className="grid-field checkbox">
            <input
              type="checkbox"
              data-testid="metronome-click"
              checked={project.settings.metronomeEnabled}
              onChange={(e) => {
                const on = e.target.checked;
                // Unlock Web Audio under this gesture + audition so Click is audible.
                if (on) metronomeRef.current?.auditionSync();
                setProject((p) =>
                  updateSettings(p, { metronomeEnabled: on }),
                );
                setStatus(on ? "Click on" : "Click off");
              }}
              title={`Click on the BPM beat grid while playing (accent on downbeat). Shortcut: ${shortcutLabel("click")}`}
            />
            Click <kbd>{shortcutLabel("click")}</kbd>
          </label>
          <label className="grid-field click-vol-field">
            Vol
            <input
              className="click-vol-slider"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={project.settings.metronomeVolume}
              disabled={!project.settings.metronomeEnabled}
              title="Metronome click volume"
              aria-label="Metronome volume"
              onChange={(e) =>
                setProject((p) =>
                  updateSettings(p, {
                    metronomeVolume: Number(e.target.value),
                  }),
                )
              }
            />
          </label>
          <label
            className={`grid-field follow-field${followSuspended && followPlayhead ? " suspended" : ""}`}
            title={
              zoom <= 1
                ? "Follow playhead (active when zoomed in)"
                : !followPlayhead
                  ? "Follow off — check to enable"
                  : followSuspended
                    ? "Follow paused by scroll — Play or re-check clears suspension"
                    : "Following playhead while playing / chasing"
            }
          >
            <input
              type="checkbox"
              checked={followPlayhead}
              disabled={zoom <= 1}
              onChange={(e) => {
                const on = e.target.checked;
                setFollowPlayhead(on);
                if (on) setFollowSuspended(false);
              }}
              aria-label="Follow playhead"
            />
            Follow
            {followSuspended && followPlayhead && zoom > 1 ? (
              <span className="follow-paused-hint" aria-live="polite">
                paused
              </span>
            ) : null}
          </label>
          <label className="grid-field bpm-field">
            BPM
            <input
              className="bpm-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              size={3}
              value={bpmDraft ?? String(project.settings.bpm)}
              readOnly={editsLocked}
              disabled={editsLocked}
              title={
                editsLocked
                  ? SHOW_MODE_BANNER
                  : "Whole BPM only (integer). Clear and type, then Enter or blur to apply."
              }
              aria-label="BPM"
              data-testid="grid-bpm"
              onChange={(e) => {
                if (editsLocked) return;
                const v = e.target.value;
                if (v !== "" && !/^\d+$/.test(v)) return;
                setBpmDraft(v);
              }}
              onBlur={() => {
                if (bpmDraft == null) return;
                const trimmed = bpmDraft.trim();
                setBpmDraft(null);
                if (editsLocked || trimmed === "") return;
                const raw = Number(trimmed);
                if (!Number.isFinite(raw)) return;
                setProject((p) => updateSettings(p, { bpm: clampBpm(raw) }));
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                (e.target as HTMLInputElement).blur();
              }}
            />
          </label>
          <button
            type="button"
            className={`grid-timing-toggle${gridTimingOpen ? " open" : ""}`}
            aria-expanded={gridTimingOpen}
            aria-controls="grid-timing-menu"
            data-testid="grid-timing-menu-toggle"
            title="Time signature, downbeat, FPS, and TC offset"
            onClick={() => setGridTimingOpen((prev) => !prev)}
          >
            Timing {gridTimingOpen ? "▴" : "▾"}
            <span className="grid-timing-summary">{timingSummary}</span>
          </button>
        </div>

        {gridTimingOpen ? (
          <div
            id="grid-timing-menu"
            className="grid-bar-row grid-bar-timing"
            role="group"
            aria-label="Time signature, downbeat, FPS, and TC offset"
            data-testid="grid-timing-menu"
          >
            <label className="grid-field">
              Time sig
              <span className="time-sig">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={2}
                  size={2}
                  value={sigNum}
                  disabled={editsLocked}
                  aria-label="Beats per bar"
                  title={
                    editsLocked
                      ? SHOW_MODE_BANNER
                      : "Beats per bar (1–32)"
                  }
                  onChange={(e) => {
                    if (editsLocked) return;
                    const raw = e.target.value;
                    if (raw !== "" && !/^\d{1,2}$/.test(raw)) return;
                    if (raw === "") return;
                    const n = Number.parseInt(raw, 10);
                    if (!Number.isFinite(n) || n <= 0 || n > 32) return;
                    setProject((p) =>
                      updateSettings(p, {
                        timeSignature: [n, p.settings.timeSignature[1]],
                      }),
                    );
                  }}
                />
                <span>/</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={2}
                  size={2}
                  value={sigDen}
                  disabled={editsLocked}
                  aria-label="Beat unit"
                  title={
                    editsLocked
                      ? SHOW_MODE_BANNER
                      : "Beat unit (1–32)"
                  }
                  onChange={(e) => {
                    if (editsLocked) return;
                    const raw = e.target.value;
                    if (raw !== "" && !/^\d{1,2}$/.test(raw)) return;
                    if (raw === "") return;
                    const d = Number.parseInt(raw, 10);
                    if (!Number.isFinite(d) || d <= 0 || d > 32) return;
                    setProject((p) =>
                      updateSettings(p, {
                        timeSignature: [p.settings.timeSignature[0], d],
                      }),
                    );
                  }}
                />
              </span>
            </label>
            <label className="grid-field">
              Downbeat
              <input
                type="number"
                min={0}
                step={0.001}
                value={project.settings.downbeatOffsetSec}
                disabled={editsLocked}
                title={
                  editsLocked
                    ? SHOW_MODE_BANNER
                    : "Downbeat offset from file start (seconds)"
                }
                onChange={(e) => {
                  if (editsLocked) return;
                  const downbeatOffsetSec = Number(e.target.value);
                  if (!Number.isFinite(downbeatOffsetSec)) return;
                  setProject((p) =>
                    updateSettings(p, {
                      downbeatOffsetSec: Math.max(0, downbeatOffsetSec),
                    }),
                  );
                }}
              />
              <span className="unit">s</span>
            </label>
            <label className="grid-field">
              FPS
              <select
                value={project.settings.fps}
                disabled={editsLocked}
                title={
                  editsLocked
                    ? SHOW_MODE_BANNER
                    : "Project frame rate for show timecode"
                }
                onChange={(e) => {
                  if (editsLocked) return;
                  setProject((p) =>
                    updateSettings(p, {
                      fps: e.target.value as FrameRateLabel,
                    }),
                  );
                }}
              >
                {FRAME_RATE_LABELS.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid-field">
              TC offset
              <input
                type="text"
                className="tc-offset-input"
                value={tcOffsetDisplay}
                spellCheck={false}
                readOnly={editsLocked}
                disabled={editsLocked}
                title={
                  editsLocked
                    ? SHOW_MODE_BANNER
                    : "Show timecode at file start (HH:MM:SS:FF)"
                }
                placeholder="HH:MM:SS:FF"
                onChange={(e) => {
                  if (editsLocked) return;
                  setTcOffsetDraft(e.target.value);
                }}
                onBlur={commitTcOffset}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    (e.target as HTMLInputElement).blur();
                  }
                }}
              />
            </label>
          </div>
        ) : null}
      </div>
      ) : null}

      {shellDrawer === "osc" ? (
        <div
          id="shell-drawer-osc"
          className="shell-drawer osc-block"
          aria-label="OSC Wing desk target"
          data-testid="osc-drawer"
        >
          <div
            className="osc-group osc-group-desk"
            data-testid="osc-desk-target"
          >
            <span className="osc-group-label">Desk</span>
            <div className="osc-group-controls">
              <label className="grid-field">
                Target
                <select
                  value={consoleTarget.kind}
                  title="Project-level audio console target (saved with the show)"
                  onChange={(e) => {
                    const kind =
                      e.target.value === "wing" ? "wing" : "none";
                    patchConsoleTarget({
                      kind,
                      port:
                        kind === "wing"
                          ? consoleTarget.port || WING_OSC_DEFAULT_PORT
                          : consoleTarget.port,
                    });
                  }}
                >
                  <option value="none">None</option>
                  <option value="wing">Behringer Wing</option>
                </select>
              </label>
              {consoleTarget.kind === "wing" ? (
                <>
                  <label className="grid-field">
                    Wing IP
                    <input
                      className="osc-host-input"
                      type="text"
                      value={consoleTarget.host}
                      spellCheck={false}
                      title="Wing console IP (UDP OSC). On macOS Sequoia+, Allow Local Network for ShowCueDesigner when prompted; Firewall must allow outbound UDP."
                      onChange={(e) =>
                        patchConsoleTarget({ host: e.target.value })
                      }
                    />
                  </label>
                  <label className="grid-field">
                    Port
                    <input
                      className="osc-port-input"
                      type="number"
                      min={1}
                      max={65535}
                      value={consoleTarget.port}
                      title={`Wing OSC UDP port (default ${WING_OSC_DEFAULT_PORT})`}
                      onChange={(e) =>
                        patchConsoleTarget({
                          port:
                            Number(e.target.value) ||
                            WING_OSC_DEFAULT_PORT,
                        })
                      }
                    />
                  </label>
                  <label
                    className="grid-field osc-arm"
                    title="Log encoded OSC without UDP send — use with a local sniffer or before a real Wing is on the network"
                  >
                    <input
                      type="checkbox"
                      checked={consoleTarget.dryRun}
                      onChange={(e) =>
                        patchConsoleTarget({ dryRun: e.target.checked })
                      }
                    />
                    Dry-run
                  </label>
                  {isDesktopShell && desktopPlatform === "darwin" ? (
                    <div
                      className="grid-field osc-lna-actions"
                      data-testid="osc-local-network-actions"
                      title="macOS Sequoia blocks Wing OSC until Local Network is Allowed for ShowCueDesigner (not the old CueDesigner row)"
                    >
                      <button
                        type="button"
                        className="osc-lna-btn"
                        onClick={() => {
                          void window.cueDesktop
                            ?.requestLocalNetworkAccess?.({ force: true })
                            .then(() => {
                              setStatus(
                                "Requested Local Network access — click Allow if macOS prompts",
                              );
                            });
                        }}
                      >
                        Request Local Network
                      </button>
                      <button
                        type="button"
                        className="osc-lna-btn"
                        onClick={() => {
                          void window.cueDesktop
                            ?.openLocalNetworkSettings?.()
                            .then((result) => {
                              setStatus(
                                result?.ok
                                  ? "Opened Local Network settings — enable ShowCueDesigner, then quit/relaunch"
                                  : `Could not open Local Network settings${
                                      result?.error ? `: ${result.error}` : ""
                                    }`,
                              );
                            });
                        }}
                      >
                        Open Local Network Settings
                      </button>
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
          <OscLibraryManager
            library={oscLibrary}
            targets={project.oscTargets ?? []}
            defaultTargetId={project.defaultOscTargetId}
            disabled={editsLocked}
            desktopUserData={oscLibrarySource === "userdata"}
            healthByTargetId={oscTargetHealth}
            probeAvailable={oscTargetProbeAvailable}
            onLibraryChange={persistOscLibrary}
            onTargetsChange={patchOscTargets}
            onProbeTarget={(t) => {
              void probeLibraryOscTarget(t);
            }}
          />
          <div className="osc-log-disclosure" data-testid="osc-dry-run-log">
            <button
              type="button"
              className={`osc-log-toggle${oscLogOpen ? " open" : ""}`}
              aria-expanded={oscLogOpen}
              data-testid="osc-log-toggle"
              onClick={() => setOscLogOpen((prev) => !prev)}
            >
              OSC log {oscLogOpen ? "▴" : "▾"}
              <span className="osc-log-summary">
                {oscDryRunLog.length} line{oscDryRunLog.length === 1 ? "" : "s"}
              </span>
            </button>
            {oscLogOpen ? (
              <div className="osc-dry-log">
                <div className="osc-dry-log-head">
                  <span>Recent fire / dry-run</span>
                  <button
                    type="button"
                    disabled={oscDryRunLog.length === 0}
                    onClick={() => setOscDryRunLog([])}
                  >
                    Clear
                  </button>
                </div>
                {oscDryRunLog.length === 0 ? (
                  <p className="osc-dry-log-empty">
                    Wing + library OSC log here on playhead cross
                    {consoleTarget.dryRun ? " (Wing dry-run)" : ""}.
                  </p>
                ) : (
                  <ul>
                    {oscDryRunLog.slice(0, 12).map((line, i) => (
                      <li key={`${i}-${line.slice(0, 24)}`} title={line}>
                        {line}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {shellDrawer === "companion" ? (
        <div
          id="shell-drawer-companion"
          className="shell-drawer osc-block"
          aria-label="Companion / GO live OSC"
          data-testid="companion-drawer"
        >
          <div
            className="osc-group osc-group-companion"
            data-testid="osc-companion-group"
            title={
              !oscUdpAvailable
                ? "UDP Listen/Send need the desktop app. Prefs + Record from GO still apply; test via cuedesigner-osc."
                : undefined
            }
          >
            <span className="osc-group-label">Companion / GO</span>
            <div className="osc-group-controls">
              <label
                className="grid-field osc-arm"
                title={
                  oscUdpAvailable
                    ? "Bind UDP listen for Companion / desk GO → record at playhead"
                    : "UDP listen needs the desktop app — prefs still save for when you open Electron"
                }
              >
                <input
                  type="checkbox"
                  checked={oscUdpAvailable ? oscPrefs.listenEnabled : false}
                  disabled={!oscUdpAvailable}
                  onChange={(e) =>
                    patchOscPrefs({ listenEnabled: e.target.checked })
                  }
                />
                Listen
              </label>
              <label className="grid-field">
                Port
                <input
                  className="osc-port-input"
                  type="number"
                  min={1}
                  max={65535}
                  value={oscPrefs.listenPort}
                  title={
                    oscUdpAvailable
                      ? "UDP listen port"
                      : "Saved for desktop — UDP bind is Electron-only"
                  }
                  onChange={(e) =>
                    patchOscPrefs({
                      listenPort: Number(e.target.value) || oscPrefs.listenPort,
                    })
                  }
                />
              </label>
              <label
                className="grid-field osc-arm"
                title={`Map desk GO / Companion button to ${OSC_PATHS.go}`}
              >
                <input
                  type="checkbox"
                  checked={oscPrefs.recordFromGo}
                  onChange={(e) =>
                    patchOscPrefs({ recordFromGo: e.target.checked })
                  }
                />
                Record from GO
              </label>
              <span
                className={`sync-status osc-status${oscListening ? " osc-listening" : ""}`}
                title={
                  oscListenError ??
                  (oscListening
                    ? "Listening"
                    : oscUdpAvailable
                      ? "Off"
                      : "UDP unavailable in the browser — see Help")
                }
              >
                <span className="sync-lock-dot" aria-hidden />
                {oscListening
                  ? `UDP ${oscPrefs.listenPort}`
                  : oscUdpAvailable
                    ? oscListenError
                      ? "Error"
                      : "Off"
                    : "Desktop only"}
              </span>
              <span className="osc-path-hint" title={oscCompanionHelpText()}>
                {OSC_PATHS.record}
              </span>
              <label
                className="grid-field osc-arm"
                title={
                  oscUdpAvailable
                    ? "Send optional desk GO to Companion / console"
                    : "UDP send needs the desktop app — prefs still save"
                }
              >
                <input
                  type="checkbox"
                  checked={oscUdpAvailable ? oscPrefs.sendEnabled : false}
                  disabled={!oscUdpAvailable}
                  onChange={(e) =>
                    patchOscPrefs({ sendEnabled: e.target.checked })
                  }
                />
                Send
              </label>
              <label className="grid-field">
                Host
                <input
                  className="osc-host-input"
                  type="text"
                  value={oscPrefs.sendHost}
                  title={
                    oscUdpAvailable
                      ? "UDP send host (Companion desk GO)"
                      : "Saved for desktop — UDP send is Electron-only"
                  }
                  spellCheck={false}
                  onChange={(e) => patchOscPrefs({ sendHost: e.target.value })}
                />
              </label>
              <label className="grid-field">
                Out
                <input
                  className="osc-port-input"
                  type="number"
                  min={1}
                  max={65535}
                  value={oscPrefs.sendPort}
                  title={
                    oscUdpAvailable
                      ? "UDP send port (Companion desk GO)"
                      : "Saved for desktop — UDP send is Electron-only"
                  }
                  onChange={(e) =>
                    patchOscPrefs({
                      sendPort: Number(e.target.value) || oscPrefs.sendPort,
                    })
                  }
                />
              </label>
              <button
                type="button"
                className="osc-send-go"
                disabled={!oscPrefs.sendEnabled || !oscUdpAvailable}
                title={
                  oscUdpAvailable
                    ? `Send ${OSC_PATHS.deskGo} (Companion maps to console GO)`
                    : "Desk GO UDP send needs the desktop app"
                }
                onClick={() => void sendDeskGo()}
              >
                Desk GO
              </button>
              {oscLastEvent ? (
                <span className="osc-last-event" title={oscLastEvent}>
                  {oscLastEvent}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      </div>

      {/* ── Workspace: departments | timeline | right rail ── */}
      <div className="workspace">
        {/* ── Left rail: Departments / Setlist ── */}
        <aside className="panel left-rail" data-testid="left-rail">
          <div className="rail-tabs" role="tablist" aria-label="Left column">
            <button
              type="button"
              role="tab"
              className={leftRailTab === "departments" ? "active" : ""}
              aria-selected={leftRailTab === "departments"}
              data-testid="left-tab-departments"
              onClick={() => setLeftRailTab("departments")}
            >
              Departments
            </button>
            <button
              type="button"
              role="tab"
              className={leftRailTab === "setlist" ? "active" : ""}
              aria-selected={leftRailTab === "setlist"}
              data-testid="left-tab-setlist"
              onClick={() => setLeftRailTab("setlist")}
            >
              Setlist
            </button>
          </div>
        {leftRailTab === "setlist" ? (
          <SetlistPanel
            doc={doc}
            fps={project.settings.fps}
            locked={editMode === "show"}
            tcFollow={chaseOnly && doc.settings.tcAutoSelect ? (tcHold ? "held" : "auto") : null}
            onSwitchSong={(songId, itemId) => void switchSong(songId, itemId)}
            onMoveItem={onSetlistMoveItem}
            onRemoveItem={onSetlistRemoveItem}
            onAddToSetlist={onSetlistAddSong}
            onNewSong={() => void onAddSong()}
            onDeleteSong={(songId) => void onDeleteSong(songId)}
            onRecallSetlist={onSetlistRecall}
            onNewSetlist={onSetlistNew}
            onSaveOrderAs={onSetlistSaveAs}
            onDuplicateSetlist={onSetlistDuplicate}
            onRenameSetlist={onSetlistRename}
            onDeleteSetlist={onSetlistDelete}
          />
        ) : (
        <div className="dept-panel" role="tabpanel" data-testid="left-panel-departments">
          <p
            className="dept-place-legend"
            title={`Checked departments receive Cue at playhead / ${shortcutLabel("placeCue")}. Double-click a track to place on that track only. Hold Alt for free placement. Select a cue → Copy to… for other departments.`}
          >
            Place on
          </p>
          <ul className="dept-list">
            {project.departments.map((d) => {
              const placeOn = placeDeptIds.includes(d.id);
              const editing = editingDeptId === d.id;
              return (
              <li
                key={d.id}
                className={`dept-item${d.id === activeDeptId ? " active" : ""}${placeOn ? " place-on" : ""}${editing ? " editing" : ""}`}
                onClick={() => {
                  setActiveDeptId(d.id);
                  setPlaceDeptIds((prev) =>
                    prev.includes(d.id) ? prev : [...prev, d.id],
                  );
                }}
              >
                <label
                  className="dept-place-check"
                  title={`Include in Cue at playhead / ${shortcutLabel("placeCue")}`}
                  onClick={(ev) => ev.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={placeOn}
                    aria-label={`Place cues on ${d.name}`}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setPlaceDeptIds((prev) => {
                        if (on) {
                          return prev.includes(d.id) ? prev : [...prev, d.id];
                        }
                        const next = prev.filter((id) => id !== d.id);
                        // Keep at least the active department when unchecking others
                        if (next.length === 0 && activeDeptId === d.id) {
                          return [d.id];
                        }
                        if (next.length === 0 && activeDeptId) {
                          return [activeDeptId];
                        }
                        return next;
                      });
                      if (on) setActiveDeptId(d.id);
                    }}
                  />
                </label>
                {editing ? (
                  <input
                    type="color"
                    className="dept-color-input"
                    data-testid="dept-color-input"
                    value={d.color}
                    disabled={editsLocked}
                    aria-label={`Color for ${d.name}`}
                    onClick={(ev) => ev.stopPropagation()}
                    onChange={(e) => {
                      if (
                        !allowShowEdit(
                          "recolorDepartment",
                          "recolor department",
                        )
                      )
                        return;
                      const color = e.target.value;
                      setProject((p) =>
                        touchProject({
                          ...p,
                          departments: recolorDepartment(
                            p.departments,
                            d.id,
                            color,
                          ),
                        }),
                      );
                    }}
                  />
                ) : (
                  <span className="dept-swatch" style={{ background: d.color }} />
                )}
                {editing ? (
                  <input
                    type="text"
                    className="dept-name-input"
                    data-testid="dept-name-input"
                    value={deptNameDraft}
                    autoFocus
                    spellCheck={false}
                    autoComplete="off"
                    disabled={editsLocked}
                    aria-label={`Rename ${d.name}`}
                    onClick={(ev) => ev.stopPropagation()}
                    onChange={(e) => {
                      deptNameDraftRef.current = e.target.value;
                      setDeptNameDraft(e.target.value);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter") {
                        ev.preventDefault();
                        finishDeptEdit(true);
                      } else if (ev.key === "Escape") {
                        ev.preventDefault();
                        ev.stopPropagation();
                        finishDeptEdit(false);
                      }
                    }}
                  />
                ) : (
                  <span className="dept-name">{d.name}</span>
                )}
                <div className="dept-item-actions">
                  <button
                    type="button"
                    className={`dept-osc-arm${
                      departmentLibraryOscArmed(d) ? " armed" : " disarmed"
                    }`}
                    data-testid="dept-osc-arm"
                    aria-pressed={departmentLibraryOscArmed(d)}
                    aria-label={
                      departmentLibraryOscArmed(d)
                        ? `Disarm library OSC / MIDI / DMX / raw for ${d.name}`
                        : `Arm library OSC / MIDI / DMX / raw for ${d.name}`
                    }
                    title={
                      departmentLibraryOscArmed(d)
                        ? "Library OSC / MIDI / DMX / raw armed for this department — click to disarm (Wing console unchanged)"
                        : "Library OSC / MIDI / DMX / raw disarmed for this department — click to arm"
                    }
                    disabled={!canArmLibraryOsc(editMode)}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (!canArmLibraryOsc(editModeRef.current)) return;
                      const nextArmed = !departmentLibraryOscArmed(d);
                      setProject((p) =>
                        touchProject({
                          ...p,
                          departments: setDepartmentOscArmed(
                            p.departments,
                            d.id,
                            nextArmed,
                          ),
                        }),
                      );
                    }}
                  >
                    {departmentLibraryOscArmed(d) ? "OSC on" : "OSC off"}
                  </button>
                  <button
                    type="button"
                    className="icon dept-edit"
                    data-testid="dept-edit"
                    aria-pressed={editing}
                    aria-label={
                      editing ? `Done editing ${d.name}` : `Edit ${d.name}`
                    }
                    title={
                      editsLocked
                        ? SHOW_MODE_BANNER
                        : editing
                          ? "Done editing name and color"
                          : "Edit name and color"
                    }
                    disabled={editsLocked}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (editing) finishDeptEdit(true);
                      else beginDeptEdit(d);
                    }}
                  >
                    <DeptRowEditIcon done={editing} />
                  </button>
                  <button
                    type="button"
                    className="icon danger"
                    title={editsLocked ? SHOW_MODE_BANNER : "Delete department"}
                    disabled={editsLocked}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (!allowShowEdit("deleteDepartment", "delete department"))
                        return;
                      setProject((p) =>
                        touchProject({
                          ...p,
                          departments: deleteDepartment(p.departments, d.id),
                          cues: deleteCuesForDepartment(p.cues, d.id),
                        }),
                      );
                      setSelectedCueIds((prev) =>
                        prev.filter((id) => {
                          const cue = project.cues.find((c) => c.id === id);
                          return cue?.departmentId !== d.id;
                        }),
                      );
                    }}
                  >
                    ×
                  </button>
                </div>
              </li>
              );
            })}
          </ul>
          <div className="dept-links">
            <button
              type="button"
              className="dept-link"
              data-testid="dept-admin-toggle"
              disabled={editsLocked}
              title={
                editsLocked
                  ? SHOW_MODE_BANNER
                  : deptAdminOpen
                    ? "Hide add department"
                    : "Add a department"
              }
              onClick={() => {
                if (editsLocked) return;
                setDeptAdminOpen((prev) => !prev);
              }}
            >
              {deptAdminOpen ? "Done" : "+ Department"}
            </button>
            {project.departments.length >= 2 && !trackCopyPanelOpen ? (
              <button
                type="button"
                className="dept-link"
                data-testid="track-copy-open"
                disabled={editsLocked}
                title={
                  editsLocked
                    ? SHOW_MODE_BANNER
                    : "Copy every cue from one department track onto another (same times, new cue numbers) — not section copy"
                }
                onClick={() => {
                  if (!allowShowEdit("copyCue", "copy cue")) return;
                  const source =
                    (activeDeptId &&
                      project.departments.find((d) => d.id === activeDeptId)) ||
                    project.departments[0]!;
                  const target =
                    project.departments.find((d) => d.id !== source.id) ??
                    project.departments[1]!;
                  setTrackCopySourceId(source.id);
                  setTrackCopyTargetId(target.id);
                  setTrackCopyPanelOpen(true);
                }}
              >
                Copy cues…
              </button>
            ) : null}
          </div>
          {deptAdminOpen ? (
            <div className="dept-form" data-testid="dept-admin-form">
              <input
                type="text"
                placeholder="New department"
                value={newDeptName}
                disabled={editsLocked}
                onChange={(e) => setNewDeptName(e.target.value)}
              />
              <input
                type="color"
                value={newDeptColor}
                disabled={editsLocked}
                onChange={(e) => setNewDeptColor(e.target.value)}
                aria-label="Department color"
              />
              <button
                type="button"
                disabled={editsLocked}
                title={editsLocked ? SHOW_MODE_BANNER : undefined}
                onClick={() => {
                  if (!allowShowEdit("addDepartment", "add department")) return;
                  if (!newDeptName.trim()) return;
                  setProject((p) => {
                    const next = addDepartment(
                      p.departments,
                      { name: newDeptName, color: newDeptColor },
                      createId,
                    );
                    setActiveDeptId(next[next.length - 1]!.id);
                    return touchProject({ ...p, departments: next });
                  });
                  setNewDeptName("");
                }}
              >
                Add department
              </button>
            </div>
          ) : null}
          {project.departments.length >= 2 ? (
            <div className="copy-to-panel track-copy-panel">
              {trackCopyPanelOpen ? (
                <>
                  <p className="copy-to-label">Copy all cues between tracks</p>
                  <p className="hint">
                    Copies every cue on the source department onto the target
                    at the same times (relative gaps kept). New per-dept
                    numbers. Not the same as Copy section cues….
                  </p>
                  <label className="section-copy-field">
                    From track
                    <select
                      data-testid="track-copy-source"
                      value={trackCopySourceId}
                      disabled={editsLocked}
                      onChange={(e) => {
                        const next = e.target.value;
                        setTrackCopySourceId(next);
                        if (next === trackCopyTargetId) {
                          const other = project.departments.find(
                            (d) => d.id !== next,
                          );
                          if (other) setTrackCopyTargetId(other.id);
                        }
                      }}
                    >
                      {project.departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="section-copy-field">
                    Onto track
                    <select
                      data-testid="track-copy-target"
                      value={trackCopyTargetId}
                      disabled={editsLocked}
                      onChange={(e) => setTrackCopyTargetId(e.target.value)}
                    >
                      {project.departments.map((d) => (
                        <option
                          key={d.id}
                          value={d.id}
                          disabled={d.id === trackCopySourceId}
                        >
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="copy-to-actions">
                    <button
                      type="button"
                      className="primary"
                      data-testid="track-copy-confirm"
                      disabled={
                        editsLocked ||
                        !trackCopySourceId ||
                        !trackCopyTargetId ||
                        trackCopySourceId === trackCopyTargetId
                      }
                      onClick={() => {
                        if (!allowShowEdit("copyCue", "copy cue")) return;
                        const sourceDept = project.departments.find(
                          (d) => d.id === trackCopySourceId,
                        );
                        const targetDept = project.departments.find(
                          (d) => d.id === trackCopyTargetId,
                        );
                        if (!sourceDept || !targetDept) return;
                        if (sourceDept.id === targetDept.id) return;
                        const sourceCount = project.cues.filter(
                          (c) => c.departmentId === sourceDept.id,
                        ).length;
                        const { cues: nextCues, createdIds } =
                          copyAllCuesBetweenDepartments(project.cues, {
                            sourceDepartmentId: sourceDept.id,
                            targetDepartmentIds: [targetDept.id],
                            idFactory: createId,
                          });
                        if (createdIds.length === 0) {
                          setStatus(
                            sourceCount === 0
                              ? `Copy track cues: ${sourceDept.name} has no cues.`
                              : "Copy track cues: nothing to copy (pick a different target track).",
                          );
                          return;
                        }
                        setProject((p) =>
                          touchProject({ ...p, cues: nextCues }),
                        );
                        setSelectedCueIds(createdIds);
                        setActiveDeptId(targetDept.id);
                        setPlaceDeptIds((prev) =>
                          prev.includes(targetDept.id)
                            ? prev
                            : [...prev, targetDept.id],
                        );
                        setTrackCopyPanelOpen(false);
                        setStatus(
                          `Copied ${createdIds.length} cue${createdIds.length === 1 ? "" : "s"} ${sourceDept.name} → ${targetDept.name} (track).`,
                        );
                      }}
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrackCopyPanelOpen(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
        )}
        </aside>

        {/* ── Timeline: ruler, tracks, cues, sections/tempo lanes ── */}
        <main className="timeline-wrap">
          <div className="timeline-scroll" ref={timelineScrollRef}>
            <div
              className="timeline-content"
              style={{ width: `${zoom * 100}%` }}
            >
              <div className="ruler-row">
                <div className="ruler-gutter" aria-hidden />
                <div className="ruler" data-mode={timeMode}>
                  {rulerMarks.map((t, i) => {
                    const pct = timeToLanePercent(t, duration);
                    return (
                      <span
                        key={`${t}-${i}`}
                        className="ruler-mark"
                        style={{ left: `${pct}%` }}
                      >
                        <span className="ruler-mark-label">
                          {formatTime(t, timeMode, project.settings)}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
              {tempoTrackVisible ? (
                <Suspense fallback={null}>
                  <TempoTrack
                    settings={project.settings}
                    durationSec={duration}
                    playheadSec={currentTime}
                    editsLocked={editsLocked}
                    showModeBanner={SHOW_MODE_BANNER}
                    allowEdit={() =>
                      allowShowEdit("projectSettings", "tempo track")
                    }
                    snapTime={(t) =>
                      applySnap(t, project.settings, false)
                    }
                    formatPlayheadTime={formatAbsoluteTime}
                    onStatus={setStatus}
                    onChangeMap={(tempoMap, bpm) => {
                      setProject((p) =>
                        updateSettings(p, { tempoMap, bpm }),
                      );
                    }}
                  />
                </Suspense>
              ) : null}
              {sectionsTrackVisible ? (
                <Suspense fallback={null}>
                  <SectionsTrack
                    sections={project.sections}
                    durationSec={duration}
                    playheadSec={currentTime}
                    editsLocked={editsLocked}
                    showModeBanner={SHOW_MODE_BANNER}
                    selectedSectionId={selectedSectionId}
                    onSelectSection={(id) => {
                      setSelectedSectionId(id);
                      setSectionNameDraft(null);
                    }}
                    allowEdit={() =>
                      allowShowEdit("projectSettings", "sections track")
                    }
                    snapTime={(t) => applySnap(t, project.settings, false)}
                    formatPlayheadTime={formatAbsoluteTime}
                    onStatus={setStatus}
                    onSeekSection={(section) => seek(section.tStart)}
                    onChangeSections={(sections) => {
                      setProject((p) =>
                        touchProject({ ...p, sections }),
                      );
                    }}
                  />
                </Suspense>
              ) : null}
              <div className="tracks">
                {project.departments.map((d, idx) => (
                  <div className="track" key={d.id}>
                    <div className="track-label">
                      <span
                        className="dept-swatch"
                        style={{ background: d.color }}
                      />
                      {d.name}
                      {departmentLibraryOscArmed(d) ? null : (
                        <span
                          className="track-osc-disarmed"
                          data-testid="track-osc-disarmed"
                          title="Library OSC disarmed for this department"
                        >
                          OSC off
                        </span>
                      )}
                    </div>
                    <div
                      className="track-lane"
                      onPointerDown={(e) => onLanePointer(e, d.id)}
                    >
                      {idx === 0 && waveform && (
                        <canvas ref={waveCanvasRef} className="waveform" />
                      )}
                      {gridLines.map((line, lineIdx) => (
                        <div
                          key={`${line.kind}-${lineIdx}-${line.t}`}
                          className={`grid-line grid-line--${line.kind}`}
                          style={{
                            left: `${timeToLanePercent(line.t, duration)}%`,
                          }}
                        />
                      ))}
                      {project.cues
                        .filter((c) => c.departmentId === d.id)
                        .map((c) => {
                          const left = `${timeToLanePercent(c.tAbs, duration)}%`;
                          const libDisarmed =
                            Boolean(c.osc) &&
                            (c.osc?.armed === false ||
                              !departmentLibraryOscArmed(d));
                          return (
                            <div
                              key={c.id}
                              className={`cue-marker${selectedCueIds.includes(c.id) ? " selected" : ""}${libDisarmed ? " osc-disarmed" : ""}`}
                              style={{ left, background: d.color }}
                              title={`#${c.ordinalGlobal} · ${c.cueNoDept} ${c.label} · ${formatTime(c.tAbs, timeMode, project.settings)}${
                                libDisarmed ? " · library OSC disarmed" : ""
                              }`}
                              onPointerDown={(e) => onCuePointerDown(e, c)}
                            >
                              <span className="cue-marker-label" aria-hidden>
                                {c.cueNoDept}
                              </span>
                            </div>
                          );
                        })}
                      {loopRegionValid && loopA != null && loopB != null ? (
                        <div
                          className={`loop-region${loopArmed ? " armed" : ""}`}
                          style={{
                            left: `${timeToLanePercent(loopA, duration)}%`,
                            width: `${Math.max(0, timeToLanePercent(loopB, duration) - timeToLanePercent(loopA, duration))}%`,
                          }}
                          title={`Loop ${formatAbsoluteTime(loopA)} → ${formatAbsoluteTime(loopB)}`}
                        />
                      ) : null}
                      {loopA != null ? (
                        <div
                          className="loop-marker loop-marker-a"
                          style={{
                            left: `${timeToLanePercent(loopA, duration)}%`,
                          }}
                          title={`Loop In (A) ${formatTime(loopA, timeMode, project.settings)}`}
                        />
                      ) : null}
                      {loopB != null ? (
                        <div
                          className="loop-marker loop-marker-b"
                          style={{
                            left: `${timeToLanePercent(loopB, duration)}%`,
                          }}
                          title={`Loop Out (B) ${formatTime(loopB, timeMode, project.settings)}`}
                        />
                      ) : null}
                      <div
                        className="playhead"
                        style={{ left: `${playheadPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div
            className="timeline-zoom"
            role="group"
            aria-label="Timeline zoom"
            data-testid="timeline-zoom"
          >
            <button
              type="button"
              className="zoom-btn"
              title="Zoom out (around playhead)"
              disabled={zoom <= 1}
              onClick={() => zoomAroundPlayhead(zoom / ZOOM_STEP)}
            >
              −
            </button>
            <input
              className="zoom-slider"
              type="range"
              min={1}
              max={32}
              step={0.1}
              value={Math.min(32, zoom)}
              title="Timeline zoom"
              aria-label="Timeline zoom"
              onChange={(e) => zoomAroundPlayhead(Number(e.target.value))}
            />
            <button
              type="button"
              className="zoom-btn"
              title="Zoom in (around playhead)"
              disabled={zoom >= 64}
              onClick={() => zoomAroundPlayhead(zoom * ZOOM_STEP)}
            >
              +
            </button>
          </div>
        </main>

        {/* ── Right rail: Inspector / Cues / Library ── */}
        <aside className="panel right-rail" data-testid="right-rail">
          <div className="rail-tabs" role="tablist" aria-label="Right column">
            <button
              type="button"
              role="tab"
              className={rightRailTab === "inspector" ? "active" : ""}
              aria-selected={rightRailTab === "inspector"}
              data-testid="rail-tab-inspector"
              onClick={() => {
                setRightRailTab("inspector");
                setCueLibraryOpen(false);
              }}
            >
              Inspector
            </button>
            <button
              type="button"
              role="tab"
              className={rightRailTab === "cues" ? "active" : ""}
              aria-selected={rightRailTab === "cues"}
              data-testid="rail-tab-cues"
              onClick={() => {
                setRightRailTab("cues");
                setCueLibraryOpen(false);
              }}
            >
              Cues
            </button>
            <button
              type="button"
              role="tab"
              className={rightRailTab === "library" ? "active" : ""}
              aria-selected={rightRailTab === "library"}
              data-testid="rail-tab-library"
              onClick={() => {
                setRightRailTab("library");
                setCueLibraryOpen(true);
                setLibrarySaveDraft(null);
              }}
            >
              Library
            </button>
          </div>
          {rightRailTab === "inspector" ? (
            <div className="rail-panel" role="tabpanel" data-testid="rail-panel-inspector">
              {showSectionsList ? (
                <div className="rail-sections">
          <h2>Sections</h2>
          {project.sections.length > 0 ? (
            <ul className="cue-list section-list" data-testid="section-list">
              {[...project.sections]
                .sort((a, b) => a.tStart - b.tStart)
                .map((s) => {
                  const cueCount = cuesInSection(project.cues, s).length;
                  const editingName =
                    selectedSectionId === s.id && sectionNameDraft != null;
                  return (
                    <li
                      key={s.id}
                      className={`cue-row${selectedSectionId === s.id ? " selected" : ""}`}
                      title={`${s.name} · ${formatTime(s.tStart, timeMode, project.settings)} → ${formatTime(s.tEnd, timeMode, project.settings)} · ${cueCount} cue${cueCount === 1 ? "" : "s"} · click name to rename`}
                      onClick={() => {
                        setSelectedSectionId(s.id);
                        seek(s.tStart);
                        if (!sectionsTrackVisible) {
                          setSectionsTrackVisible(true);
                          saveSectionsTrackVisible(true);
                        }
                      }}
                    >
                      <span
                        className="section-swatch"
                        style={{ background: s.color }}
                        title="Section color"
                        aria-hidden
                      />
                      <span className="t">
                        {formatTime(s.tStart, timeMode, project.settings)}
                      </span>
                      <span className="label section-name-cell">
                        <input
                          type="text"
                          className="section-name-input"
                          data-testid="section-rename-input"
                          value={editingName ? sectionNameDraft : s.name}
                          disabled={editsLocked}
                          readOnly={editsLocked}
                          spellCheck={false}
                          aria-label={`Rename ${s.name}`}
                          title={
                            editsLocked
                              ? SHOW_MODE_BANNER
                              : "Click to rename section"
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSectionId(s.id);
                            seek(s.tStart);
                          }}
                          onFocus={() => {
                            setSelectedSectionId(s.id);
                            setSectionNameDraft(s.name);
                            if (!sectionsTrackVisible) {
                              setSectionsTrackVisible(true);
                              saveSectionsTrackVisible(true);
                            }
                          }}
                          onChange={(e) => {
                            if (editsLocked) return;
                            setSectionNameDraft(e.target.value);
                          }}
                          onBlur={() => {
                            if (editsLocked) {
                              setSectionNameDraft(null);
                              return;
                            }
                            const raw = sectionNameDraft ?? s.name;
                            const name = raw.trim() || "Section";
                            setSectionNameDraft(null);
                            if (name === s.name) return;
                            if (
                              !allowShowEdit(
                                "projectSettings",
                                "sections track",
                              )
                            ) {
                              return;
                            }
                            setProject((p) =>
                              touchProject({
                                ...p,
                                sections: updateProjectSection(
                                  p.sections,
                                  s.id,
                                  { name },
                                ),
                              }),
                            );
                            setStatus(`Section renamed · ${name}`);
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter") {
                              (e.target as HTMLInputElement).blur();
                            }
                            if (e.key === "Escape") {
                              setSectionNameDraft(null);
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                        />
                        <span className="section-cue-count">
                          · {cueCount}
                        </span>
                      </span>
                      <input
                        type="color"
                        className="section-color-input"
                        value={s.color}
                        disabled={editsLocked}
                        title={
                          editsLocked
                            ? SHOW_MODE_BANNER
                            : `Color for ${s.name}`
                        }
                        aria-label={`Color for ${s.name}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          e.stopPropagation();
                          if (
                            !allowShowEdit("projectSettings", "sections track")
                          ) {
                            return;
                          }
                          const color = e.target.value;
                          setProject((p) =>
                            touchProject({
                              ...p,
                              sections: updateProjectSection(
                                p.sections,
                                s.id,
                                { color },
                              ),
                            }),
                          );
                          setSelectedSectionId(s.id);
                        }}
                      />
                    </li>
                  );
                })}
            </ul>
          ) : null}
          {project.sections.length >= 2 ? (
            <div className="copy-to-panel section-copy-panel">
              {!sectionCopyPanelOpen ? (
                <button
                  type="button"
                  data-testid="section-copy-open"
                  disabled={editsLocked}
                  title={
                    editsLocked
                      ? SHOW_MODE_BANNER
                      : "Copy Place-on department cues from one section into another (relative offsets)"
                  }
                  onClick={() => {
                    if (!allowShowEdit("copyCue", "copy cue")) return;
                    const sorted = [...project.sections].sort(
                      (a, b) => a.tStart - b.tStart,
                    );
                    const source =
                      (selectedSectionId &&
                        sorted.find((s) => s.id === selectedSectionId)) ||
                      sorted[0]!;
                    const target =
                      sorted.find((s) => s.id !== source.id) ?? sorted[1]!;
                    setSectionCopySourceId(source.id);
                    setSectionCopyTargetId(target.id);
                    // Opt-in selection filter — leftover single-cue selection
                    // after placing must not silently copy only that one cue.
                    // Department scope = current Place on checkboxes (same as Cue).
                    setSectionCopySelectedOnly(false);
                    setSectionCopyPanelOpen(true);
                  }}
                >
                  Copy section cues…
                </button>
              ) : (
                <>
                  <p className="copy-to-label">Copy cues between sections</p>
                  <label className="section-copy-field">
                    From
                    <select
                      value={sectionCopySourceId}
                      disabled={editsLocked}
                      onChange={(e) => setSectionCopySourceId(e.target.value)}
                    >
                      {project.sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="section-copy-field">
                    Into
                    <select
                      value={sectionCopyTargetId}
                      disabled={editsLocked}
                      onChange={(e) => setSectionCopyTargetId(e.target.value)}
                    >
                      {project.sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="hint">
                    Copies only departments with{" "}
                    <strong>Place on</strong> checked
                    {placeDeptIds.length > 0
                      ? ` (${placeDeptIds
                          .map(
                            (id) =>
                              project.departments.find((d) => d.id === id)
                                ?.name ?? "?",
                          )
                          .join(", ")})`
                      : activeDeptId
                        ? ` (${project.departments.find((d) => d.id === activeDeptId)?.name ?? "active"})`
                        : ""}
                    . Preserves each cue’s offset from the source section start;
                    new per-dept numbers follow place / Copy to….
                  </p>
                  {selectedCueIds.length > 0 ? (
                    <label
                      className="export-check section-copy-selected-only"
                      title="When off, all Place-on cues in the source section are copied. When on, only the current selection that also falls in the source (and Place-on depts) is copied."
                    >
                      <input
                        type="checkbox"
                        data-testid="section-copy-selected-only"
                        checked={sectionCopySelectedOnly}
                        disabled={editsLocked}
                        onChange={(e) =>
                          setSectionCopySelectedOnly(e.target.checked)
                        }
                      />
                      <span>
                        Selected cues only ({selectedCueIds.length})
                      </span>
                    </label>
                  ) : null}
                  <div className="copy-to-actions">
                    <button
                      type="button"
                      className="primary"
                      data-testid="section-copy-confirm"
                      disabled={
                        editsLocked ||
                        !sectionCopySourceId ||
                        !sectionCopyTargetId ||
                        sectionCopySourceId === sectionCopyTargetId ||
                        (placeDeptIds.length === 0 && !activeDeptId)
                      }
                      onClick={() => {
                        if (!allowShowEdit("copyCue", "copy cue")) return;
                        const source = project.sections.find(
                          (s) => s.id === sectionCopySourceId,
                        );
                        const target = project.sections.find(
                          (s) => s.id === sectionCopyTargetId,
                        );
                        if (!source || !target) return;
                        // Same Place-on scope as Cue at playhead — never all tracks.
                        const departmentIds =
                          placeDeptIds.length > 0
                            ? placeDeptIds
                            : activeDeptId
                              ? [activeDeptId]
                              : [];
                        if (departmentIds.length === 0) {
                          setStatus(
                            "Copy section cues: enable Place on for at least one department.",
                          );
                          return;
                        }
                        const { cues: nextCues, createdIds } =
                          copyCuesBetweenSections(project.cues, {
                            sourceSection: source,
                            targetSection: target,
                            idFactory: createId,
                            departmentIds,
                            sourceCueIds:
                              sectionCopySelectedOnly &&
                              selectedCueIds.length > 0
                                ? selectedCueIds
                                : undefined,
                          });
                        if (createdIds.length === 0) {
                          const placeNames = departmentIds
                            .map(
                              (id) =>
                                project.departments.find((d) => d.id === id)
                                  ?.name ?? "?",
                            )
                            .join(", ");
                          setStatus(
                            sectionCopySelectedOnly
                              ? `Copy section cues: nothing to copy (selection empty/outside source, or not on Place on: ${placeNames}).`
                              : `Copy section cues: nothing to copy (no cues in source on Place on: ${placeNames}).`,
                          );
                          return;
                        }
                        setProject((p) =>
                          touchProject({ ...p, cues: nextCues }),
                        );
                        setSelectedCueIds(createdIds);
                        setSelectedSectionId(target.id);
                        setSectionCopyPanelOpen(false);
                        setSectionCopySelectedOnly(false);
                        setStatus(
                          `Copied ${createdIds.length} cue${createdIds.length === 1 ? "" : "s"} ${source.name} → ${target.name} (Place on).`,
                        );
                      }}
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSectionCopyPanelOpen(false);
                        setSectionCopySelectedOnly(false);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : null}
                </div>
              ) : null}
          {selectedCueIds.length === 0 ? (
            <p className="cue-list-empty">Select a cue to inspect</p>
          ) : null}
          {selectedCueIds.length > 0 && (
            <div className="inspector">
              <h2>
                Inspector
                {selectedCueIds.length > 1
                  ? ` · ${selectedCueIds.length} selected`
                  : ""}
              </h2>
              {selectedCue && selectedCueIds.length === 1 && (
                <>
              <label>
                Label
                <input
                  type="text"
                  value={selectedCue.label}
                  disabled={editsLocked}
                  readOnly={editsLocked}
                  onChange={(e) => {
                    if (!allowShowEdit("updateCue", "edit cue")) return;
                    setProject((p) =>
                      touchProject({
                        ...p,
                        cues: updateCue(p.cues, selectedCue.id, {
                          label: e.target.value,
                        }),
                      }),
                    );
                  }}
                />
              </label>
              <label>
                Department cue #
                <input
                  type="text"
                  inputMode="decimal"
                  spellCheck={false}
                  value={selectedCue.cueNoDept}
                  disabled={editsLocked}
                  readOnly={editsLocked}
                  title="Per-department cue number (decimals allowed, e.g. 5.1)"
                  onChange={(e) => {
                    if (!allowShowEdit("updateCue", "edit cue")) return;
                    setProject((p) =>
                      touchProject({
                        ...p,
                        cues: updateCue(p.cues, selectedCue.id, {
                          cueNoDept: e.target.value,
                        }),
                      }),
                    );
                  }}
                  onBlur={(e) => {
                    if (editsLocked) return;
                    const normalized = normalizeDeptCueNumber(e.target.value);
                    if (!normalized || normalized === selectedCue.cueNoDept) return;
                    if (!allowShowEdit("updateCue", "edit cue")) return;
                    setProject((p) =>
                      touchProject({
                        ...p,
                        cues: updateCue(p.cues, selectedCue.id, {
                          cueNoDept: normalized,
                        }),
                      }),
                    );
                  }}
                />
              </label>
              <div
                className="inspector-ordinal"
                title="Show-order index from absolute time (auto; master list / SM)"
              >
                <span className="inspector-ordinal-label">Global ordinal</span>
                <span className="inspector-ordinal-value">
                  #{selectedCue.ordinalGlobal}
                </span>
                <span className="inspector-ordinal-hint">auto · show order</span>
              </div>
              <label>
                Note
                <input
                  type="text"
                  value={selectedCue.note ?? ""}
                  disabled={editsLocked}
                  readOnly={editsLocked}
                  onChange={(e) => {
                    if (!allowShowEdit("updateCue", "edit cue")) return;
                    setProject((p) =>
                      touchProject({
                        ...p,
                        cues: updateCue(p.cues, selectedCue.id, {
                          note: e.target.value,
                        }),
                      }),
                    );
                  }}
                />
              </label>
              <label>
                {timeFieldLabel(timeMode)}
                <input
                  type="text"
                  spellCheck={false}
                  value={
                    inspectorTimeDraft ??
                    formatTime(selectedCue.tAbs, timeMode, project.settings)
                  }
                  placeholder={timeInputPlaceholder(timeMode)}
                  disabled={editsLocked}
                  readOnly={editsLocked}
                  onChange={(e) => {
                    if (editsLocked) return;
                    setInspectorTimeDraft(e.target.value);
                  }}
                  onBlur={commitInspectorTime}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                />
              </label>
              <div className="inspector-meta">
                Abs {formatAbsoluteTime(selectedCue.tAbs)}
                {" · "}
                TC{" "}
                {formatTime(selectedCue.tAbs, "timecode", project.settings)}
                {" · "}
                {formatMusicalPosition(selectedCue.tAbs, project.settings)}
              </div>
              <button
                type="button"
                disabled={editsLocked}
                title={editsLocked ? SHOW_MODE_BANNER : undefined}
                onClick={() => {
                  if (!allowShowEdit("moveCue", "move cue")) return;
                  setProject((p) =>
                    touchProject({
                      ...p,
                      cues: moveCue(
                        p.cues,
                        selectedCue.id,
                        snapToGrid(selectedCue.tAbs, p.settings),
                      ),
                    }),
                  );
                }}
              >
                Snap to grid
              </button>
              <div
                className="cue-library-inspector"
                data-testid="cue-library-inspector"
              >
                {librarySaveDraft != null ? (
                  <form
                    className="cue-library-save-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveSelectedCueToLibrary();
                    }}
                  >
                    <label>
                      Library name
                      <input
                        type="text"
                        value={librarySaveDraft}
                        autoFocus
                        disabled={editsLocked}
                        data-testid="cue-library-save-name"
                        onChange={(e) => setLibrarySaveDraft(e.target.value)}
                      />
                    </label>
                    <div className="cue-library-save-actions">
                      <button
                        type="submit"
                        disabled={editsLocked || !librarySaveDraft.trim()}
                        data-testid="cue-library-save-confirm"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="cue-library-secondary"
                        onClick={() => setLibrarySaveDraft(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="cue-library-inspector-row">
                    <button
                      type="button"
                      disabled={editsLocked}
                      title={
                        editsLocked
                          ? SHOW_MODE_BANNER
                          : "Save this cue’s console actions and fields to your personal library"
                      }
                      data-testid="cue-library-save"
                      onClick={() => {
                        if (!allowShowEdit("updateCue", "save cue template"))
                          return;
                        setLibrarySaveDraft(selectedCue.label || "Cue");
                      }}
                    >
                      Save to library…
                    </button>
                  </div>
                )}
              </div>
              <OscLibraryInspector
                library={oscLibrary}
                targets={project.oscTargets ?? []}
                defaultTargetId={project.defaultOscTargetId}
                midiTargets={project.midiTargets ?? []}
                defaultMidiTargetId={project.defaultMidiTargetId}
                rawTargets={project.rawTargets ?? []}
                defaultRawTargetId={project.defaultRawTargetId}
                value={selectedCue.osc}
                disabled={editsLocked}
                armDisabled={!canArmLibraryOsc(editMode)}
                departmentArmed={departmentLibraryOscArmed(
                  project.departments.find(
                    (d) => d.id === selectedCue.departmentId,
                  ),
                )}
                onChange={(next) => {
                  const armOnly = cueOscArmOnlyChange(selectedCue.osc, next);
                  if (armOnly) {
                    if (!canArmLibraryOsc(editModeRef.current)) return;
                  } else if (!allowShowEdit("updateCue", "edit cue")) {
                    return;
                  }
                  setProject((p) =>
                    touchProject({
                      ...p,
                      cues: updateCue(p.cues, selectedCue.id, {
                        osc: next,
                      }),
                    }),
                  );
                }}
              />
              {wingPack ? (
                <ConsoleCueInspector
                  pack={wingPack}
                  value={selectedCue.console}
                  disabled={editsLocked}
                  onChange={(next) => {
                    if (!allowShowEdit("updateCue", "edit cue")) return;
                    setProject((p) =>
                      touchProject({
                        ...p,
                        cues: updateCue(p.cues, selectedCue.id, {
                          console: next,
                        }),
                      }),
                    );
                  }}
                />
              ) : (
                <p className="console-inspector-off hint">
                  Set OSC → Desk to Behringer Wing to attach Wing pack actions
                  to this cue. Personal library OSC works without a Wing desk.
                </p>
              )}
                </>
              )}
              {selectedCueIds.length > 1 && (
                <p className="hint">
                  Multi-select: drag moves together; Alt/⌥-drag copies with
                  relative spacing. Copy to… duplicates onto other departments.
                  Edit label/time on a single selection.
                </p>
              )}
              <div className="copy-to-panel">
                {!copyPanelOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!allowShowEdit("copyCue", "copy cue")) return;
                      const sourceDeptIds = new Set(
                        selectedCueIds
                          .map(
                            (id) =>
                              project.cues.find((c) => c.id === id)
                                ?.departmentId,
                          )
                          .filter((id): id is string => Boolean(id)),
                      );
                      // Pre-check every department that is not the sole source
                      // of the whole selection (same-dept targets are skipped).
                      const soleSource =
                        sourceDeptIds.size === 1
                          ? [...sourceDeptIds][0]!
                          : null;
                      setCopyTargetDeptIds(
                        project.departments
                          .map((d) => d.id)
                          .filter((id) => id !== soleSource),
                      );
                      setCopyPanelOpen(true);
                    }}
                    disabled={editsLocked || project.departments.length < 2}
                    title={
                      editsLocked
                        ? SHOW_MODE_BANNER
                        : "Duplicate selected cue(s) onto other departments at the same time"
                    }
                  >
                    Copy to…
                  </button>
                ) : (
                  <>
                    <p className="copy-to-label">Copy to departments</p>
                    <ul className="copy-to-list">
                      {project.departments.map((d) => {
                        const allFromThisDept = selectedCueIds.every((id) => {
                          const cue = project.cues.find((c) => c.id === id);
                          return cue?.departmentId === d.id;
                        });
                        return (
                          <li key={d.id}>
                            <label
                              className={`export-check${allFromThisDept ? " muted" : ""}`}
                              title={
                                allFromThisDept
                                  ? "Source department — skipped (same-dept copy not needed)"
                                  : `Copy onto ${d.name}`
                              }
                            >
                              <input
                                type="checkbox"
                                checked={copyTargetDeptIds.includes(d.id)}
                                disabled={allFromThisDept || editsLocked}
                                onChange={(e) => {
                                  const on = e.target.checked;
                                  setCopyTargetDeptIds((prev) =>
                                    on
                                      ? prev.includes(d.id)
                                        ? prev
                                        : [...prev, d.id]
                                      : prev.filter((id) => id !== d.id),
                                  );
                                }}
                              />
                              <span
                                className="dept-swatch"
                                style={{ background: d.color }}
                              />
                              <span>{d.name}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="copy-to-actions">
                      <button
                        type="button"
                        className="primary"
                        disabled={
                          editsLocked ||
                          copyTargetDeptIds.length === 0 ||
                          selectedCueIds.length === 0
                        }
                        onClick={() => {
                          if (!allowShowEdit("copyCue", "copy cue")) return;
                          const sourceCount = selectedCueIds.length;
                          const { cues: nextCues, createdIds } =
                            copyCuesToDepartments(project.cues, {
                              sourceCueIds: selectedCueIds,
                              targetDepartmentIds: copyTargetDeptIds,
                              idFactory: createId,
                            });
                          if (createdIds.length === 0) {
                            setStatus(
                              "Copy to…: nothing to copy (pick other departments).",
                            );
                            return;
                          }
                          setProject((p) =>
                            touchProject({ ...p, cues: nextCues }),
                          );
                          setSelectedCueIds(createdIds);
                          setCopyPanelOpen(false);
                          setCopyTargetDeptIds([]);
                          setStatus(
                            `Copied ${sourceCount} cue${sourceCount === 1 ? "" : "s"} → ${createdIds.length} new cue${createdIds.length === 1 ? "" : "s"} on other departments.`,
                          );
                        }}
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCopyPanelOpen(false);
                          setCopyTargetDeptIds([]);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                className="inspector-delete"
                disabled={editsLocked}
                title={editsLocked ? SHOW_MODE_BANNER : "Delete selected cue(s)"}
                data-testid="inspector-delete-cue"
                onClick={() => {
                  if (!allowShowEdit("deleteCue", "delete cue")) return;
                  setProject((p) => {
                    let cues = p.cues;
                    for (const id of selectedCueIds) {
                      cues = deleteCue(cues, id);
                    }
                    return touchProject({ ...p, cues });
                  });
                  setSelectedCueIds([]);
                }}
              >
                Delete cue{selectedCueIds.length > 1 ? "s" : ""}
              </button>
            </div>
          )}
            </div>
          ) : null}
          {rightRailTab === "cues" ? (
            <div className="rail-panel" role="tabpanel" data-testid="rail-panel-cues">
          <h2>Cues</h2>
          {project.cues.length === 0 ? (
            <p className="cue-list-empty">
              No cues yet — Cue ({shortcutLabel("placeCue")}) at playhead
            </p>
          ) : (
          <ul className="cue-list">
            {[...project.cues]
              .sort((a, b) => a.ordinalGlobal - b.ordinalGlobal)
              .map((c) => {
                const dept = project.departments.find((d) => d.id === c.departmentId);
                const consoleSummary = summarizeCueConsole(
                  c.console?.packId === "wing" ? wingPack : null,
                  c.console,
                  "Wing",
                );
                return (
                  <li
                    key={c.id}
                    className={`cue-row${selectedCueIds.includes(c.id) ? " selected" : ""}`}
                    title={`Dept ${c.cueNoDept} · show order #${c.ordinalGlobal} · ${dept?.name ?? "?"}${
                      consoleSummary ? ` · ${consoleSummary}` : ""
                    }`}
                    onClick={(e) => {
                      selectCue(c.id, { toggle: e.metaKey || e.ctrlKey });
                      seek(c.tAbs);
                    }}
                  >
                    <span
                      className="dept-cue-badge"
                      title="Per-department cue number (same as timeline badge)"
                    >
                      {c.cueNoDept}
                    </span>
                    <span className="t">
                      {formatTime(c.tAbs, timeMode, project.settings)}
                    </span>
                    <span className="label">
                      <span style={{ color: dept?.color }}>{dept?.name ?? "?"}</span>
                      {" "}
                      {c.label}
                      <span
                        className="show-ordinal"
                        title="Global show-order ordinal"
                      >
                        {" "}
                        · #{c.ordinalGlobal}
                      </span>
                      {consoleSummary ? (
                        <span
                          className="console-cue-chip"
                          title={consoleSummary}
                        >
                          {" "}
                          · {consoleSummary}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
          </ul>
          )}
            </div>
          ) : null}
          {rightRailTab === "library" ? (
            <div className="rail-panel" role="tabpanel" data-testid="rail-panel-library">
              <Suspense fallback={null}>
                <CueLibraryPanel
                  open
                  embedded
                  entries={cueLibrary.entries}
                  hasSelectedCue={selectedCueIds.length === 1}
                  editsLocked={editsLocked}
                  onClose={() => {
                    setCueLibraryOpen(false);
                    setLibrarySaveDraft(null);
                    setRightRailTab(
                      selectedCueIds.length > 0 ? "inspector" : "cues",
                    );
                  }}
                  onInsertAtPlayhead={insertLibraryEntryAtPlayhead}
                  onApplyToSelected={applyLibraryEntryToSelected}
                  onDelete={(id) => {
                    persistCueLibrary(removeLibraryEntry(cueLibrary, id));
                    setStatus("Removed template from cue library");
                  }}
                  onRename={(id, name) => {
                    persistCueLibrary(renameLibraryEntry(cueLibrary, id, name));
                  }}
                />
              </Suspense>
            </div>
          ) : null}
        </aside>
      </div>

      <footer className="footer">
        <span className="footer-status">{status}</span>
        {DESK_GO_KINDS.map((kind) => {
          const failure = deskGoStatus[kind].failure;
          return failure ? (
            <button
              key={kind}
              type="button"
              className="footer-desk-failure"
              title={failure.text}
              data-testid={`footer-${kind}-go-failed`}
              onClick={() => openDeskGoFromMenu(kind)}
            >
              {DESK_GO_PROFILES[kind].name} Go failed
            </button>
          ) : null;
        })}
        {rawSendStatus.failure ? (
          <button
            type="button"
            className="footer-desk-failure"
            title={rawSendStatus.failure.text}
            data-testid="footer-raw-failed"
            onClick={openRawIoFromMenu}
          >
            Raw send failed
          </button>
        ) : null}
        {companionRemoteListening ? (
          <button
            type="button"
            className="footer-remote-on"
            title="Companion Remote is listening"
            data-testid="footer-companion-remote"
            onClick={openCompanionRemoteFromMenu}
          >
            Remote on · UDP {companionRemotePrefs.port}
          </button>
        ) : null}
        <span className="footer-sep" aria-hidden>
          ·
        </span>
        <span className="safety footer-safety" title={PYRO_SAFETY_COPY}>
          {PYRO_SAFETY_FOOTER}
        </span>
      </footer>

      {exportOpen ? (
        <Suspense fallback={null}>
          <ExportDialog
            project={project}
            doc={doc}
            open={exportOpen}
            onClose={() => setExportOpen(false)}
            onStatus={setStatus}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
