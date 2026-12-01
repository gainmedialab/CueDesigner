/**
 * Behringer Wing OSC pack — broad catalog for picker / category layout.
 *
 * Addresses from public Wing OSC / remote-protocol docs (Music Tribe /
 * Patrick-Gilles Maillot community docs), UDP port 2223. Prefer completeness
 * for layout exploration over firmware soak — paths marked “uncertain” or
 * model-dependent may need adjustment after hardware validation.
 *
 * Do not copy Bitfocus Companion module source — learn from docs/behavior only.
 *
 * Strip ranges (standard Wing): ch 1..40, aux 1..8, bus 1..16, main 1..4,
 * mtx 1..8, dca 1..16, mgrp 1..8, fx 1..16. Compact/Rack may differ.
 */

import type {
  DeskPack,
  DeskPackAction,
  DeskPackCategoryNode,
  DeskPackParamDef,
  DeskPackParamOption,
} from "../deskPack.js";
import { WING_OSC_DEFAULT_PORT } from "../deskPack.js";

const muteOnOff: DeskPackParamOption[] = [
  { value: 1, label: "Mute" },
  { value: 0, label: "Unmute" },
];

const onOff: DeskPackParamOption[] = [
  { value: 1, label: "On" },
  { value: 0, label: "Off" },
];

const mgrpActiveOpen: DeskPackParamOption[] = [
  { value: 1, label: "Active" },
  { value: 0, label: "Open" },
];

const sendMode: DeskPackParamOption[] = [
  { value: "PRE", label: "Pre" },
  { value: "POST", label: "Post" },
  { value: "GRP", label: "Group" },
];

/** Common FX models (subset of documented /fx/N/mdl enum). */
const fxModels: DeskPackParamOption[] = [
  { value: "NONE", label: "None" },
  { value: "HALL", label: "Hall" },
  { value: "ROOM", label: "Room" },
  { value: "PLATE", label: "Plate" },
  { value: "CHAMBER", label: "Chamber" },
  { value: "GATED", label: "Gated" },
  { value: "REVERSE", label: "Reverse" },
  { value: "CHORUS", label: "Chorus" },
  { value: "FLANGER", label: "Flanger" },
  { value: "ST-DL", label: "Stereo delay" },
  { value: "TAP-DL", label: "Tap delay" },
  { value: "GEQ", label: "GEQ" },
  { value: "LIMITER", label: "Limiter" },
  { value: "DE-S2", label: "De-esser" },
  { value: "PIA", label: "PIA" },
];

const playActions: DeskPackParamOption[] = [
  { value: "PLAY", label: "Play" },
  { value: "STOP", label: "Stop" },
  { value: "PAUSE", label: "Pause" },
  { value: "NEXT", label: "Next" },
  { value: "PREV", label: "Prev" },
];

const recActions: DeskPackParamOption[] = [
  { value: "REC", label: "Record" },
  { value: "STOP", label: "Stop" },
  { value: "PAUSE", label: "Pause" },
  { value: "NEWFILE", label: "New file" },
];

const showLibActions: DeskPackParamOption[] = [
  { value: "GO", label: "GO" },
  { value: "GONEXT", label: "GO NEXT" },
  { value: "GOPREV", label: "GO PREV" },
  { value: "NEXT", label: "NEXT" },
  { value: "PREV", label: "PREV" },
  { value: "GOTAG", label: "GO TAG" },
  { value: "IDLE", label: "IDLE" },
];

// ── Param / action builders (keep ACTIONS rows thin) ─────────────────
function intParam(
  id: string,
  label: string,
  min: number,
  max: number,
  def: number,
): DeskPackParamDef {
  return { id, label, kind: "int", min, max, step: 1, default: def };
}

function floatParam(
  id: string,
  label: string,
  min: number,
  max: number,
  def: number,
  step = 0.5,
): DeskPackParamDef {
  return { id, label, kind: "float", min, max, step, default: def };
}

function enumParam(
  id: string,
  label: string,
  options: DeskPackParamOption[],
  def: string | number | boolean,
): DeskPackParamDef {
  return { id, label, kind: "enum", options: [...options], default: def };
}

function ch(): DeskPackParamDef {
  return intParam("ch", "Channel", 1, 40, 1);
}
function bus(): DeskPackParamDef {
  return intParam("bus", "Bus", 1, 16, 1);
}
function main(): DeskPackParamDef {
  return intParam("main", "Main", 1, 4, 1);
}
function mtx(): DeskPackParamDef {
  return intParam("mtx", "Matrix", 1, 8, 1);
}
function aux(): DeskPackParamDef {
  return intParam("aux", "Aux", 1, 8, 1);
}
function dca(): DeskPackParamDef {
  return intParam("dca", "DCA", 1, 16, 1);
}
function send(): DeskPackParamDef {
  return intParam("send", "Send", 1, 16, 1);
}
function fx(): DeskPackParamDef {
  return intParam("fx", "FX", 1, 16, 1);
}
function db(): DeskPackParamDef {
  return floatParam("db", "Level (dB)", -144, 10, 0);
}
function pan(): DeskPackParamDef {
  return floatParam("pan", "Pan", -100, 100, 0, 1);
}
function eqBand(): DeskPackParamDef {
  // STD mid bands 1..4 on channels; buses document 1..6 — clamp via param max.
  return intParam("band", "Band", 1, 6, 1);
}

function act(
  id: string,
  label: string,
  category: string,
  keywords: string[],
  params: DeskPackParamDef[],
  address: string,
  args?: DeskPackAction["messages"][0]["args"],
): DeskPackAction {
  return {
    id,
    label,
    category,
    keywords,
    params,
    messages: [{ address, args }],
  };
}

function muteAct(
  id: string,
  label: string,
  category: string,
  keywords: string[],
  indexParam: DeskPackParamDef,
  address: string,
  options: DeskPackParamOption[] = muteOnOff,
): DeskPackAction {
  return act(
    id,
    label,
    category,
    keywords,
    [indexParam, enumParam("mute", "State", options, 1)],
    address,
    [{ type: "i", from: "param", param: "mute" }],
  );
}

function levelAct(
  id: string,
  label: string,
  category: string,
  keywords: string[],
  indexParam: DeskPackParamDef,
  address: string,
): DeskPackAction {
  return act(
    id,
    label,
    category,
    keywords,
    [indexParam, db()],
    address,
    [{ type: "f", from: "param", param: "db" }],
  );
}

function panAct(
  id: string,
  label: string,
  category: string,
  keywords: string[],
  indexParam: DeskPackParamDef,
  address: string,
): DeskPackAction {
  return act(
    id,
    label,
    category,
    keywords,
    [indexParam, pan()],
    address,
    [{ type: "f", from: "param", param: "pan" }],
  );
}

function onOffAct(
  id: string,
  label: string,
  category: string,
  keywords: string[],
  params: DeskPackParamDef[],
  address: string,
  paramId = "on",
): DeskPackAction {
  return act(
    id,
    label,
    category,
    keywords,
    [...params, enumParam(paramId, "State", onOff, 1)],
    address,
    [{ type: "i", from: "param", param: paramId }],
  );
}

function soloAct(
  id: string,
  label: string,
  category: string,
  keywords: string[],
  indexParam: DeskPackParamDef,
  /** $solo is the documented write path; firmware may treat some as sticky. */
  address: string,
): DeskPackAction {
  return onOffAct(id, label, category, keywords, [indexParam], address, "solo");
}

// ── Category browse tree (chips); search remains primary ─────────────
/** Nested browse tree for the searchable action picker. */
export const WING_CATEGORY_TREE: readonly DeskPackCategoryNode[] = [
  {
    id: "show",
    label: "Show",
    children: [{ id: "snapshots", label: "Snapshots" }],
  },
  {
    id: "channels",
    label: "Channels",
    children: [
      { id: "channels.strip", label: "Strip" },
      { id: "channels.input", label: "Input" },
      { id: "channels.eq", label: "EQ" },
      { id: "channels.dyn", label: "Dynamics" },
      { id: "channels.sends", label: "Sends" },
    ],
  },
  { id: "dcas", label: "DCAs" },
  {
    id: "buses",
    label: "Buses",
    children: [
      { id: "buses.strip", label: "Strip" },
      { id: "buses.eq", label: "EQ / Dyn" },
    ],
  },
  {
    id: "mains",
    label: "Mains",
    children: [
      { id: "mains.strip", label: "Strip" },
      { id: "mains.eq", label: "EQ" },
    ],
  },
  {
    id: "matrices",
    label: "Matrices",
    children: [
      { id: "matrices.strip", label: "Strip" },
      { id: "matrices.eq", label: "EQ" },
    ],
  },
  { id: "aux", label: "Aux" },
  { id: "mute_groups", label: "Mute groups" },
  { id: "fx", label: "FX" },
  { id: "usb", label: "USB / Cards" },
  { id: "other", label: "Other" },
];

// ── Action catalog (grouped by strip/domain banners below) ───────────
const ACTIONS: DeskPackAction[] = [
  // ── Show / snapshots ──────────────────────────────────────────────
  {
    id: "snap.recall",
    label: "Recall show item",
    category: "snapshots",
    keywords: ["snapshot", "scene", "snap", "go", "library", "show"],
    params: [intParam("index", "Item #", 0, 16384, 1)],
    messages: [
      {
        address: "/$ctl/lib/$actionidx",
        args: [{ type: "i", from: "param", param: "index" }],
      },
      {
        address: "/$ctl/lib/$action",
        args: [{ type: "s", from: "const", value: "GO" }],
      },
    ],
  },
  {
    id: "snap.go_next",
    label: "Show GO NEXT",
    category: "snapshots",
    keywords: ["snapshot", "gonext", "next", "scene"],
    params: [],
    messages: [
      {
        address: "/$ctl/lib/$action",
        args: [{ type: "s", from: "const", value: "GONEXT" }],
      },
    ],
  },
  {
    id: "snap.go_prev",
    label: "Show GO PREV",
    category: "snapshots",
    keywords: ["snapshot", "goprev", "previous", "scene"],
    params: [],
    messages: [
      {
        address: "/$ctl/lib/$action",
        args: [{ type: "s", from: "const", value: "GOPREV" }],
      },
    ],
  },
  {
    id: "snap.lib_action",
    label: "Show library action",
    category: "snapshots",
    keywords: ["snapshot", "gotag", "library", "show", "idle"],
    // GOTAG may need an additional tag path on some firmwares — unvalidated.
    params: [enumParam("action", "Action", showLibActions, "GONEXT")],
    messages: [
      {
        address: "/$ctl/lib/$action",
        args: [{ type: "s", from: "param", param: "action" }],
      },
    ],
  },
  {
    id: "snap.set_index",
    label: "Set show item index",
    category: "snapshots",
    keywords: ["snapshot", "actionidx", "index", "library"],
    params: [intParam("index", "Item #", 0, 16384, 1)],
    messages: [
      {
        address: "/$ctl/lib/$actionidx",
        args: [{ type: "i", from: "param", param: "index" }],
      },
    ],
  },

  // ── Channels · strip ──────────────────────────────────────────────
  muteAct("ch.mute", "Channel mute", "channels.strip", ["ch", "mute"], ch(), "/ch/{ch}/mute"),
  levelAct("ch.level", "Channel level", "channels.strip", ["ch", "fader", "level", "db"], ch(), "/ch/{ch}/fdr"),
  panAct("ch.pan", "Channel pan", "channels.strip", ["ch", "pan"], ch(), "/ch/{ch}/pan"),
  soloAct("ch.solo", "Channel solo", "channels.strip", ["ch", "solo"], ch(), "/ch/{ch}/$solo"),
  onOffAct(
    "ch.solo_safe",
    "Channel solo safe",
    "channels.strip",
    ["ch", "solosafe", "safe"],
    [ch()],
    "/ch/{ch}/solosafe",
  ),
  act(
    "ch.width",
    "Channel width",
    "channels.strip",
    ["ch", "width", "stereo"],
    [ch(), floatParam("wid", "Width %", -150, 150, 100, 1)],
    "/ch/{ch}/wid",
    [{ type: "f", from: "param", param: "wid" }],
  ),

  // ── Channels · input ──────────────────────────────────────────────
  onOffAct(
    "ch.phase",
    "Channel phase invert",
    "channels.input",
    ["ch", "phase", "invert", "polarity"],
    [ch()],
    "/ch/{ch}/in/set/inv",
  ),
  act(
    "ch.trim",
    "Channel trim",
    "channels.input",
    ["ch", "trim", "input"],
    [ch(), floatParam("db", "Trim (dB)", -18, 18, 0, 0.5)],
    "/ch/{ch}/in/set/trim",
    [{ type: "f", from: "param", param: "db" }],
  ),
  onOffAct(
    "ch.delay_on",
    "Channel delay on",
    "channels.input",
    ["ch", "delay", "dly"],
    [ch()],
    "/ch/{ch}/in/set/dlyon",
  ),
  act(
    "ch.delay_ms",
    "Channel delay time",
    "channels.input",
    ["ch", "delay", "dly", "ms"],
    // dly unit depends on dlymode (M/FT/MS/SMP) — treat as float; verify units on desk.
    [ch(), floatParam("dly", "Delay", 0, 500, 0, 0.5)],
    "/ch/{ch}/in/set/dly",
    [{ type: "f", from: "param", param: "dly" }],
  ),
  onOffAct(
    "ch.lc",
    "Channel low cut",
    "channels.input",
    ["ch", "hpf", "lowcut", "filter"],
    [ch()],
    "/ch/{ch}/flt/lc",
  ),
  act(
    "ch.lcf",
    "Channel low-cut freq",
    "channels.input",
    ["ch", "hpf", "lcf", "filter"],
    [ch(), floatParam("hz", "Freq (Hz)", 20, 2000, 80, 1)],
    "/ch/{ch}/flt/lcf",
    [{ type: "f", from: "param", param: "hz" }],
  ),
  onOffAct(
    "ch.hc",
    "Channel high cut",
    "channels.input",
    ["ch", "lpf", "highcut", "filter"],
    [ch()],
    "/ch/{ch}/flt/hc",
  ),
  act(
    "ch.hcf",
    "Channel high-cut freq",
    "channels.input",
    ["ch", "lpf", "hcf", "filter"],
    [ch(), floatParam("hz", "Freq (Hz)", 50, 20000, 16000, 10)],
    "/ch/{ch}/flt/hcf",
    [{ type: "f", from: "param", param: "hz" }],
  ),

  // ── Channels · EQ ─────────────────────────────────────────────────
  onOffAct("ch.eq_on", "Channel EQ on", "channels.eq", ["ch", "eq"], [ch()], "/ch/{ch}/eq/on"),
  onOffAct(
    "ch.peq_on",
    "Channel PreSend EQ on",
    "channels.eq",
    ["ch", "peq", "presend"],
    [ch()],
    "/ch/{ch}/peq/on",
  ),
  act(
    "ch.eq_band_gain",
    "Channel EQ band gain",
    "channels.eq",
    ["ch", "eq", "gain", "band"],
    // Path /ch/N/eq/{band}g — STD mid bands; shelf uses lg/hg separately.
    [ch(), eqBand(), floatParam("db", "Gain (dB)", -15, 15, 0, 0.5)],
    "/ch/{ch}/eq/{band}g",
    [{ type: "f", from: "param", param: "db" }],
  ),
  act(
    "ch.eq_band_freq",
    "Channel EQ band freq",
    "channels.eq",
    ["ch", "eq", "freq", "band"],
    [ch(), eqBand(), floatParam("hz", "Freq (Hz)", 20, 20000, 1000, 1)],
    "/ch/{ch}/eq/{band}f",
    [{ type: "f", from: "param", param: "hz" }],
  ),
  act(
    "ch.eq_band_q",
    "Channel EQ band Q",
    "channels.eq",
    ["ch", "eq", "q", "band"],
    [ch(), eqBand(), floatParam("q", "Q", 0.44, 10, 2, 0.1)],
    "/ch/{ch}/eq/{band}q",
    [{ type: "f", from: "param", param: "q" }],
  ),
  act(
    "ch.eq_low_gain",
    "Channel EQ low gain",
    "channels.eq",
    ["ch", "eq", "low", "shelf"],
    [ch(), floatParam("db", "Gain (dB)", -15, 15, 0, 0.5)],
    "/ch/{ch}/eq/lg",
    [{ type: "f", from: "param", param: "db" }],
  ),
  act(
    "ch.eq_high_gain",
    "Channel EQ high gain",
    "channels.eq",
    ["ch", "eq", "high", "shelf"],
    [ch(), floatParam("db", "Gain (dB)", -15, 15, 0, 0.5)],
    "/ch/{ch}/eq/hg",
    [{ type: "f", from: "param", param: "db" }],
  ),
  act(
    "ch.eq_mix",
    "Channel EQ mix",
    "channels.eq",
    ["ch", "eq", "mix", "blend"],
    [ch(), floatParam("mix", "Mix %", 0, 125, 100, 1)],
    "/ch/{ch}/eq/mix",
    [{ type: "f", from: "param", param: "mix" }],
  ),

  // ── Channels · dynamics ───────────────────────────────────────────
  onOffAct("ch.gate_on", "Channel gate on", "channels.dyn", ["ch", "gate"], [ch()], "/ch/{ch}/gate/on"),
  act(
    "ch.gate_thr",
    "Channel gate threshold",
    "channels.dyn",
    ["ch", "gate", "threshold"],
    [ch(), floatParam("db", "Thresh (dB)", -80, 0, -40, 0.5)],
    "/ch/{ch}/gate/thr",
    [{ type: "f", from: "param", param: "db" }],
  ),
  onOffAct("ch.dyn_on", "Channel compressor on", "channels.dyn", ["ch", "comp", "dyn"], [ch()], "/ch/{ch}/dyn/on"),
  act(
    "ch.dyn_thr",
    "Channel compressor threshold",
    "channels.dyn",
    ["ch", "comp", "threshold", "dyn"],
    // Documented leaf is thr (suffix varies by FW print); unverified vs thr23 alias.
    [ch(), floatParam("db", "Thresh (dB)", -60, 0, -20, 0.5)],
    "/ch/{ch}/dyn/thr",
    [{ type: "f", from: "param", param: "db" }],
  ),
  act(
    "ch.dyn_gain",
    "Channel compressor gain",
    "channels.dyn",
    ["ch", "comp", "makeup", "dyn"],
    [ch(), floatParam("db", "Gain (dB)", -6, 12, 0, 0.5)],
    "/ch/{ch}/dyn/gain",
    [{ type: "f", from: "param", param: "db" }],
  ),
  act(
    "ch.dyn_mix",
    "Channel compressor mix",
    "channels.dyn",
    ["ch", "comp", "mix", "dyn"],
    [ch(), floatParam("mix", "Mix %", 0, 100, 100, 1)],
    "/ch/{ch}/dyn/mix",
    [{ type: "f", from: "param", param: "mix" }],
  ),
  onOffAct(
    "ch.preins_on",
    "Channel pre-insert on",
    "channels.dyn",
    ["ch", "insert", "fx", "preins"],
    [ch()],
    "/ch/{ch}/preins/on",
  ),
  onOffAct(
    "ch.postins_on",
    "Channel post-insert on",
    "channels.dyn",
    ["ch", "insert", "fx", "postins"],
    [ch()],
    "/ch/{ch}/postins/on",
  ),

  // ── Channels · sends ──────────────────────────────────────────────
  onOffAct(
    "ch.send_on",
    "Channel send on",
    "channels.sends",
    ["ch", "send", "aux", "bus"],
    [ch(), send()],
    "/ch/{ch}/send/{send}/on",
  ),
  act(
    "ch.send_lvl",
    "Channel send level",
    "channels.sends",
    ["ch", "send", "level", "aux"],
    [ch(), send(), db()],
    "/ch/{ch}/send/{send}/lvl",
    [{ type: "f", from: "param", param: "db" }],
  ),
  act(
    "ch.send_mode",
    "Channel send mode",
    "channels.sends",
    ["ch", "send", "pre", "post"],
    [ch(), send(), enumParam("mode", "Mode", sendMode, "POST")],
    "/ch/{ch}/send/{send}/mode",
    [{ type: "s", from: "param", param: "mode" }],
  ),
  act(
    "ch.send_pan",
    "Channel send pan",
    "channels.sends",
    ["ch", "send", "pan"],
    [ch(), send(), pan()],
    "/ch/{ch}/send/{send}/pan",
    [{ type: "f", from: "param", param: "pan" }],
  ),
  onOffAct(
    "ch.main_on",
    "Channel → main on",
    "channels.sends",
    ["ch", "main", "assign"],
    [ch(), main()],
    "/ch/{ch}/main/{main}/on",
  ),
  act(
    "ch.main_lvl",
    "Channel → main level",
    "channels.sends",
    ["ch", "main", "level"],
    [ch(), main(), db()],
    "/ch/{ch}/main/{main}/lvl",
    [{ type: "f", from: "param", param: "db" }],
  ),
  // Matrix send path: docs list /ch/N/send/MX with N 1..8 — use MX{mtx} form; verify on FW.
  onOffAct(
    "ch.mtx_send_on",
    "Channel → matrix send on",
    "channels.sends",
    ["ch", "matrix", "mtx", "send"],
    [ch(), mtx()],
    "/ch/{ch}/send/MX{mtx}/on",
  ),
  act(
    "ch.mtx_send_lvl",
    "Channel → matrix send level",
    "channels.sends",
    ["ch", "matrix", "mtx", "send", "level"],
    [ch(), mtx(), db()],
    "/ch/{ch}/send/MX{mtx}/lvl",
    [{ type: "f", from: "param", param: "db" }],
  ),

  // ── DCAs ──────────────────────────────────────────────────────────
  muteAct("dca.mute", "DCA mute", "dcas", ["dca", "mute", "vca"], dca(), "/dca/{dca}/mute"),
  levelAct("dca.level", "DCA level", "dcas", ["dca", "fader", "level", "vca"], dca(), "/dca/{dca}/fdr"),
  soloAct("dca.solo", "DCA solo", "dcas", ["dca", "solo", "vca"], dca(), "/dca/{dca}/$solo"),

  // ── Buses · strip ─────────────────────────────────────────────────
  muteAct("bus.mute", "Bus mute", "buses.strip", ["bus", "mute", "aux"], bus(), "/bus/{bus}/mute"),
  levelAct("bus.level", "Bus level", "buses.strip", ["bus", "fader", "level"], bus(), "/bus/{bus}/fdr"),
  panAct("bus.pan", "Bus pan", "buses.strip", ["bus", "pan"], bus(), "/bus/{bus}/pan"),
  soloAct("bus.solo", "Bus solo", "buses.strip", ["bus", "solo"], bus(), "/bus/{bus}/$solo"),
  act(
    "bus.mode",
    "Bus mode",
    "buses.strip",
    ["bus", "pre", "post", "grp"],
    [bus(), enumParam("mode", "Mode", sendMode, "POST")],
    "/bus/{bus}/busmode",
    [{ type: "s", from: "param", param: "mode" }],
  ),
  onOffAct(
    "bus.mono",
    "Bus mono",
    "buses.strip",
    ["bus", "mono"],
    [bus()],
    "/bus/{bus}/busmono",
  ),

  // ── Buses · EQ / Dyn ──────────────────────────────────────────────
  onOffAct("bus.eq_on", "Bus EQ on", "buses.eq", ["bus", "eq"], [bus()], "/bus/{bus}/eq/on"),
  act(
    "bus.eq_band_gain",
    "Bus EQ band gain",
    "buses.eq",
    ["bus", "eq", "gain"],
    [bus(), eqBand(), floatParam("db", "Gain (dB)", -15, 15, 0, 0.5)],
    "/bus/{bus}/eq/{band}g",
    [{ type: "f", from: "param", param: "db" }],
  ),
  onOffAct("bus.dyn_on", "Bus compressor on", "buses.eq", ["bus", "comp", "dyn"], [bus()], "/bus/{bus}/dyn/on"),

  // ── Mains ─────────────────────────────────────────────────────────
  muteAct("main.mute", "Main mute", "mains.strip", ["main", "lr", "master", "mute"], main(), "/main/{main}/mute"),
  levelAct("main.level", "Main level", "mains.strip", ["main", "fader", "master"], main(), "/main/{main}/fdr"),
  panAct("main.pan", "Main pan", "mains.strip", ["main", "pan"], main(), "/main/{main}/pan"),
  soloAct("main.solo", "Main solo", "mains.strip", ["main", "solo"], main(), "/main/{main}/$solo"),
  onOffAct("main.eq_on", "Main EQ on", "mains.eq", ["main", "eq"], [main()], "/main/{main}/eq/on"),
  act(
    "main.eq_band_gain",
    "Main EQ band gain",
    "mains.eq",
    ["main", "eq", "gain"],
    [main(), eqBand(), floatParam("db", "Gain (dB)", -15, 15, 0, 0.5)],
    "/main/{main}/eq/{band}g",
    [{ type: "f", from: "param", param: "db" }],
  ),

  // ── Matrices ──────────────────────────────────────────────────────
  muteAct("mtx.mute", "Matrix mute", "matrices.strip", ["mtx", "matrix", "mute"], mtx(), "/mtx/{mtx}/mute"),
  levelAct("mtx.level", "Matrix level", "matrices.strip", ["mtx", "matrix", "fader"], mtx(), "/mtx/{mtx}/fdr"),
  panAct("mtx.pan", "Matrix pan", "matrices.strip", ["mtx", "matrix", "pan"], mtx(), "/mtx/{mtx}/pan"),
  soloAct("mtx.solo", "Matrix solo", "matrices.strip", ["mtx", "matrix", "solo"], mtx(), "/mtx/{mtx}/$solo"),
  onOffAct("mtx.eq_on", "Matrix EQ on", "matrices.eq", ["mtx", "matrix", "eq"], [mtx()], "/mtx/{mtx}/eq/on"),
  onOffAct(
    "mtx.dir_on",
    "Matrix direct in on",
    "matrices.strip",
    ["mtx", "direct", "dir"],
    [mtx()],
    "/mtx/{mtx}/dir/on",
  ),
  act(
    "mtx.dir_lvl",
    "Matrix direct in level",
    "matrices.strip",
    ["mtx", "direct", "dir", "level"],
    [mtx(), db()],
    "/mtx/{mtx}/dir/lvl",
    [{ type: "f", from: "param", param: "db" }],
  ),

  // ── Aux ───────────────────────────────────────────────────────────
  muteAct("aux.mute", "Aux mute", "aux", ["aux", "mute"], aux(), "/aux/{aux}/mute"),
  levelAct("aux.level", "Aux level", "aux", ["aux", "fader", "level"], aux(), "/aux/{aux}/fdr"),
  panAct("aux.pan", "Aux pan", "aux", ["aux", "pan"], aux(), "/aux/{aux}/pan"),
  soloAct("aux.solo", "Aux solo", "aux", ["aux", "solo"], aux(), "/aux/{aux}/$solo"),
  onOffAct("aux.eq_on", "Aux EQ on", "aux", ["aux", "eq"], [aux()], "/aux/{aux}/eq/on"),

  // ── Mute groups ───────────────────────────────────────────────────
  muteAct(
    "mgrp.mute",
    "Mute group",
    "mute_groups",
    ["mgrp", "mutegroup", "group"],
    intParam("mgrp", "Group", 1, 8, 1),
    "/mgrp/{mgrp}/mute",
    mgrpActiveOpen,
  ),

  // ── FX ────────────────────────────────────────────────────────────
  act(
    "fx.model",
    "FX model",
    "fx",
    ["fx", "effect", "reverb", "delay", "model"],
    // Full mdl enum is huge and FW-dependent — curated common set.
    [fx(), enumParam("mdl", "Model", fxModels, "HALL")],
    "/fx/{fx}/mdl",
    [{ type: "s", from: "param", param: "mdl" }],
  ),
  act(
    "fx.mix",
    "FX mix",
    "fx",
    ["fx", "mix", "wet", "dry"],
    [fx(), floatParam("mix", "Mix %", 0, 100, 100, 1)],
    "/fx/{fx}/fxmix",
    [{ type: "f", from: "param", param: "mix" }],
  ),

  // ── USB player / recorder ─────────────────────────────────────────
  {
    id: "play.action",
    label: "USB player action",
    category: "usb",
    keywords: ["usb", "play", "player", "transport"],
    params: [enumParam("action", "Action", playActions, "PLAY")],
    messages: [
      {
        address: "/play/$action",
        args: [{ type: "s", from: "param", param: "action" }],
      },
    ],
  },
  {
    id: "play.repeat",
    label: "USB player repeat",
    category: "usb",
    keywords: ["usb", "play", "repeat", "loop"],
    params: [enumParam("on", "Repeat", onOff, 0)],
    messages: [
      {
        address: "/play/repeat",
        args: [{ type: "i", from: "param", param: "on" }],
      },
    ],
  },
  {
    id: "rec.action",
    label: "USB recorder action",
    category: "usb",
    keywords: ["usb", "rec", "record", "recorder"],
    params: [enumParam("action", "Action", recActions, "REC")],
    messages: [
      {
        address: "/rec/$action",
        args: [{ type: "s", from: "param", param: "action" }],
      },
    ],
  },

  // ── Other / config-ish ────────────────────────────────────────────
  {
    id: "cfg.solo_mute",
    label: "Solo bus mute",
    category: "other",
    keywords: ["solo", "mute", "cfg"],
    params: [enumParam("mute", "State", muteOnOff, 0)],
    messages: [
      {
        address: "/cfg/solo/mute",
        args: [{ type: "i", from: "param", param: "mute" }],
      },
    ],
  },
  {
    id: "cfg.osc_ronly",
    label: "OSC read-only",
    category: "other",
    keywords: ["osc", "readonly", "lock"],
    // Console-side OSC lock — use with care; may block further writes until cleared.
    params: [enumParam("on", "State", onOff, 0)],
    messages: [
      {
        address: "/$ctl/OSC/ronly",
        args: [{ type: "i", from: "param", param: "on" }],
      },
    ],
  },
];

/** Broad Wing catalog (supersedes curated ≤15 v0 set; same pack id). */
export const WING_PACK_V0: DeskPack = {
  id: "wing",
  label: "Behringer Wing",
  firmwareHint:
    "OSC UDP 2223 · broad catalog (layout) · show recall needs open Show · soak paths on hardware",
  defaultPort: WING_OSC_DEFAULT_PORT,
  categories: WING_CATEGORY_TREE,
  actions: ACTIONS,
};

/** Built-in desk packs registry (Wing catalog). */
export const BUILTIN_DESK_PACKS: readonly DeskPack[] = [WING_PACK_V0];

export function deskPackForTargetKind(
  kind: "none" | "wing",
): DeskPack | null {
  if (kind === "wing") return WING_PACK_V0;
  return null;
}

/** Action count helper for tests / PR docs. */
export function wingPackActionCount(): number {
  return WING_PACK_V0.actions.length;
}
