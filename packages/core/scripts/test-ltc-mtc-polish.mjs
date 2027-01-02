/**
 * LTC/MTC polish — freewheel timing, FPS edge cases, arm/status labels, MTC caveats.
 * Run: npm run test:ltc-mtc-polish
 */
import {
  FRAME_RATE_LABELS,
  MtcAssembler,
  absoluteToSyncFrame,
  decodeLtcFrameBits,
  encodeLtcFrameBits,
  encodeMtcQuarterFrameData,
  fpsLabelsMatch,
  fpsMatchForFrame,
  fpsMismatchDetail,
  frameRateInfo,
  frameRateLabelToMtcRateBits,
  generateOutputRunning,
  generatePhaseLabel,
  mtcRateCaveat,
  syncFrameToAbsolute,
  syncFreewheelMs,
  syncLockChipLabel,
  syncUnlockMs,
  SYNC_FREEWHEEL_FRAMES,
  SYNC_UNLOCK_FRAMES,
} from "../dist/index.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function approx(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps;
}

// --- Freewheel / unlock timing (fps-aware) -----------------------------------
assert(SYNC_FREEWHEEL_FRAMES === 8, "freewheel frames");
assert(SYNC_UNLOCK_FRAMES === 40, "unlock frames");

for (const label of FRAME_RATE_LABELS) {
  const fps = frameRateInfo(label).fps;
  const fw = syncFreewheelMs(label);
  const un = syncUnlockMs(label);
  assert(approx(fw, (SYNC_FREEWHEEL_FRAMES / fps) * 1000, 1e-3), `fw ${label}`);
  assert(approx(un, (SYNC_UNLOCK_FRAMES / fps) * 1000, 1e-3), `un ${label}`);
  assert(un > fw, `unlock > freewheel @ ${label}`);
  // Venue-safe band: freewheel under ~0.5s, unlock under ~2.5s for v1 rates
  assert(fw > 200 && fw < 500, `fw band ${label}: ${fw}`);
  assert(un > 1000 && un < 2500, `un band ${label}: ${un}`);
}

// --- FPS match / DF edge cases -----------------------------------------------
assert(fpsLabelsMatch(null, "25") === true, "null stream matches");
assert(fpsLabelsMatch("25", "25") === true, "exact match");
assert(fpsLabelsMatch("24", "23.976") === false, "24 vs 23.976");
assert(fpsLabelsMatch("23.976", "24") === false, "23.976 vs 24");
assert(fpsLabelsMatch("29.97 NDF", "30") === false, "NDF vs 30");
assert(fpsLabelsMatch("29.97 DF", "29.97 NDF") === false, "DF vs NDF");
assert(fpsLabelsMatch("29.97 DF", "29.97 DF") === true, "DF match");

// LTC without fpsLabel: DF bit must still surface mismatch
assert(
  fpsMatchForFrame({ fpsLabel: null, dropFrame: true }, "25") === false,
  "LTC DF vs 25",
);
assert(
  fpsMatchForFrame({ fpsLabel: null, dropFrame: false }, "29.97 DF") === false,
  "LTC NDF vs project DF",
);
assert(
  fpsMatchForFrame({ fpsLabel: null, dropFrame: false }, "25") === true,
  "LTC NDF vs 25 ok",
);
assert(
  fpsMatchForFrame({ fpsLabel: null, dropFrame: true }, "29.97 DF") === true,
  "LTC DF vs project DF ok",
);
assert(
  fpsMatchForFrame({ fpsLabel: "24", dropFrame: false }, "23.976") === false,
  "labeled 24 vs 23.976",
);

const dfMismatch = fpsMismatchDetail(
  { fpsLabel: null, dropFrame: true },
  "25",
);
assert(dfMismatch && dfMismatch.includes("DF"), `DF detail: ${dfMismatch}`);

const rateMismatch = fpsMismatchDetail(
  { fpsLabel: "24", dropFrame: false },
  "23.976",
);
assert(
  rateMismatch && rateMismatch.includes("24") && rateMismatch.includes("23.976"),
  `rate detail: ${rateMismatch}`,
);
assert(
  fpsMismatchDetail({ fpsLabel: "25", dropFrame: false }, "25") === null,
  "no detail when matched",
);

// LTC DF bit round-trip
const dfBits = encodeLtcFrameBits({
  hours: 1,
  minutes: 0,
  seconds: 0,
  frames: 2,
  dropFrame: true,
});
const dfDecoded = decodeLtcFrameBits(dfBits);
assert(dfDecoded && dfDecoded.dropFrame === true, "LTC DF encode");
assert(dfDecoded.fpsLabel === "29.97 DF", "LTC DF label");
assert(fpsMatchForFrame(dfDecoded, "29.97 DF") === true, "DF match frame");
assert(fpsMatchForFrame(dfDecoded, "30") === false, "DF vs 30");

// --- MTC rate caveats --------------------------------------------------------
assert(
  mtcRateCaveat("23.976")?.includes("24"),
  "23.976 caveat",
);
assert(
  mtcRateCaveat("29.97 NDF")?.includes("30"),
  "29.97 NDF caveat",
);
assert(mtcRateCaveat("25") === null, "25 no caveat");
assert(mtcRateCaveat("24") === null, "24 no caveat");
assert(mtcRateCaveat("29.97 DF") === null, "DF no caveat");
assert(mtcRateCaveat("30") === null, "30 no caveat");

assert(frameRateLabelToMtcRateBits("23.976") === 0, "23.976 → rate 0");
assert(frameRateLabelToMtcRateBits("29.97 NDF") === 3, "NDF → rate 3");
assert(frameRateLabelToMtcRateBits("29.97 DF") === 2, "DF → rate 2");

// Generate encode at 23.976 reports MTC rate bits as 24 to receivers
const qf23976 = encodeMtcQuarterFrameData({
  hours: 0,
  minutes: 1,
  seconds: 2,
  frames: 3,
  fpsLabel: "23.976",
});
const asm = new MtcAssembler();
let got = null;
for (const b of qf23976) got = asm.pushQuarterFrame(b);
assert(got && got.fpsLabel === "24", "MTC 23.976 encodes as 24 to chase");

// --- Status labels -----------------------------------------------------------
assert(syncLockChipLabel("internal", "unlocked") === "Internal", "internal chip");
assert(syncLockChipLabel("ltc", "locked") === "Locked", "locked chip");
assert(syncLockChipLabel("mtc", "freewheel") === "Freewheel", "fw chip");
assert(syncLockChipLabel("ltc", "locking") === "Locking", "locking chip");
assert(syncLockChipLabel("mtc", "unlocked") === "Unlocked", "unlocked chip");

assert(generatePhaseLabel(false, false) === "Disarmed", "disarmed");
assert(generatePhaseLabel(true, false) === "Armed", "armed");
assert(generatePhaseLabel(true, true) === "Generating", "generating");
assert(generatePhaseLabel(false, true) === "Generating", "emitting wins");

assert(generateOutputRunning("internal", true, "unlocked") === true, "internal play emits");
assert(generateOutputRunning("internal", false, "locked") === false, "internal pause stops");
assert(generateOutputRunning("artnet", false, "locked") === true, "chase lock emits");
assert(generateOutputRunning("sacn", false, "freewheel") === true, "freewheel emits");
assert(generateOutputRunning("ltc", true, "unlocked") === false, "chase unlock stops");
assert(generateOutputRunning("mtc", false, "locking") === false, "locking does not emit");

// --- Absolute ↔ frame round-trip for all FPS (generate / chase) --------------
for (const label of FRAME_RATE_LABELS) {
  const tAbs = 125.16;
  const offset = 3600;
  const frame = absoluteToSyncFrame(tAbs, label, offset);
  const back = syncFrameToAbsolute(frame, label, offset);
  // Allow one frame of quantization error
  const frameSec = 1 / frameRateInfo(label).fps;
  assert(
    Math.abs(back - tAbs) < frameSec + 1e-6,
    `abs roundtrip ${label}: ${back} vs ${tAbs}`,
  );
  assert(frame.dropFrame === frameRateInfo(label).dropFrame, `DF flag ${label}`);
  assert(frame.fpsLabel === label, `fpsLabel ${label}`);
}

console.log("test-ltc-mtc-polish: ok");
