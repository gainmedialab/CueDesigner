/**
 * D2 Art-Net TimeCode, ETC sACN 0xD5, thin Art-Net DMX encode/decode.
 *   npm run test:network-timecode
 */
import assert from "node:assert/strict";
import dgram from "node:dgram";
import {
  ARTNET_OPCODE_TIMECODE,
  SACN_DMX_START,
  SACN_ETC_TIMECODE_START,
  SACN_TIMECODE_UNIVERSE_DEFAULT,
  createDmxAction,
  createProject,
  decodeArtNetTimecode,
  decodeEnttecProDmx,
  decodeSacnDmx,
  decodeSacnTimecode,
  defaultNetworkIoBinding,
  deserializeProject,
  dmxTriggerSlots,
  encodeArtNetDmx,
  encodeArtNetTimecode,
  encodeEnttecProDmx,
  encodeOpenDmxFrame,
  encodeSacnDmx,
  encodeSacnTimecode,
  EMPTY_OSC_LIBRARY,
  linkCueOsc,
  planLibraryDmxFiresForCrossing,
  planLibraryOscFiresForCrossing,
  setDepartmentOscArmed,
  upsertOscAction,
  isChaseClockSource,
  normalizeNetworkIoBinding,
  sacnMulticastAddress,
  serializeProject,
  updateNetworkIoBinding,
} from "../dist/index.js";

const tc = {
  hours: 1,
  minutes: 2,
  seconds: 3,
  frames: 4,
  fpsLabel: "25",
  dropFrame: false,
};

{
  const packet = encodeArtNetTimecode(tc, "25");
  assert.equal(packet.length, 19);
  assert.equal(String.fromCharCode(...packet.slice(0, 7)), "Art-Net");
  assert.equal(packet[8] | (packet[9] << 8), ARTNET_OPCODE_TIMECODE);
  assert.equal(packet[14], 4);
  assert.equal(packet[15], 3);
  assert.equal(packet[16], 2);
  assert.equal(packet[17], 1);
  assert.equal(packet[18], 1);
  const decoded = decodeArtNetTimecode(packet);
  assert.ok(decoded);
  assert.equal(decoded.hours, 1);
  assert.equal(decoded.minutes, 2);
  assert.equal(decoded.seconds, 3);
  assert.equal(decoded.frames, 4);
  assert.equal(decoded.fpsLabel, "25");
}

{
  const df = encodeArtNetTimecode({ ...tc, fpsLabel: "29.97 DF", dropFrame: true }, "29.97 DF");
  assert.equal(df[18], 2);
  assert.equal(decodeArtNetTimecode(df)?.dropFrame, true);
}

{
  assert.equal(decodeArtNetTimecode(new Uint8Array(10)), null);
  const junk = encodeArtNetDmx({ universe: 0, slots: dmxTriggerSlots(1, 255) });
  assert.equal(decodeArtNetTimecode(junk), null);
}

{
  const cid = new Uint8Array(16);
  cid[0] = 0x11;
  const packet = encodeSacnTimecode(tc, {
    universe: SACN_TIMECODE_UNIVERSE_DEFAULT,
    cid,
    sequence: 7,
    projectFps: "25",
  });
  assert.equal(packet[125], SACN_ETC_TIMECODE_START);
  assert.equal(packet[126], 1);
  assert.equal(packet[127], 2);
  assert.equal(packet[128], 3);
  assert.equal(packet[129], 4);
  const decoded = decodeSacnTimecode(packet);
  assert.ok(decoded);
  assert.equal(decoded.universe, 63999);
  assert.equal(decoded.tc.hours, 1);
  assert.equal(decoded.tc.frames, 4);
  assert.equal(sacnMulticastAddress(1), "239.255.0.1");
  assert.equal(sacnMulticastAddress(63999), "239.255.249.255");
}

{
  const slots = dmxTriggerSlots(12, 200);
  assert.equal(slots.length, 512);
  assert.equal(slots[11], 200);
  assert.equal(slots[0], 0);
  const dmx = encodeArtNetDmx({ universe: 3, slots, sequence: 9 });
  assert.equal(dmx[8] | (dmx[9] << 8), 0x5000);
  assert.equal(dmx[14], 3);
  assert.equal(dmx[18 + 11], 200);
  assert.equal(dmx.length, 530);
}

{
  const slots = dmxTriggerSlots(12, 200);
  const cid = new Uint8Array(16);
  cid[1] = 0x22;
  const packet = encodeSacnDmx({
    universe: 1,
    slots,
    cid,
    sequence: 3,
  });
  assert.equal(packet[125], SACN_DMX_START);
  assert.notEqual(packet[125], SACN_ETC_TIMECODE_START);
  assert.equal(packet[126 + 11], 200);
  assert.equal(packet.length, 638);
  const decoded = decodeSacnDmx(packet);
  assert.ok(decoded);
  assert.equal(decoded.universe, 1);
  assert.equal(decoded.startCode, 0x00);
  assert.equal(decoded.slots[11], 200);
  const tc = encodeSacnTimecode(
    {
      hours: 1,
      minutes: 2,
      seconds: 3,
      frames: 4,
      fpsLabel: "25",
      dropFrame: false,
    },
    { universe: 63999, cid, sequence: 1, projectFps: "25" },
  );
  assert.equal(decodeSacnDmx(tc), null);
  assert.equal(decodeSacnTimecode(packet), null);
}

{
  const slots = dmxTriggerSlots(1, 255);
  const open = encodeOpenDmxFrame(slots);
  assert.equal(open.length, 513);
  assert.equal(open[0], 0x00);
  assert.equal(open[1], 255);
  const pro = encodeEnttecProDmx(slots);
  assert.equal(pro[0], 0x7e);
  assert.equal(pro[1], 6);
  assert.equal(pro[pro.length - 1], 0xe7);
  const decoded = decodeEnttecProDmx(pro);
  assert.ok(decoded);
  assert.equal(decoded[0], 255);
}

{
  assert.equal(isChaseClockSource("internal"), false);
  assert.equal(isChaseClockSource("ltc"), true);
  assert.equal(isChaseClockSource("mtc"), true);
  assert.equal(isChaseClockSource("artnet"), true);
  assert.equal(isChaseClockSource("sacn"), true);
}

{
  const d = defaultNetworkIoBinding();
  assert.equal(d.dmxDryRun, true);
  assert.equal(d.dmxOutput, "artnet");
  assert.equal(d.sacnUniverse, 63999);
  assert.equal(d.sacnDmxUniverse, 1);
  const n = normalizeNetworkIoBinding({
    sacnUniverse: 0,
    dmxChannel: 999,
    dmxOutput: "sacn",
    sacnDmxUniverse: 0,
    usbDmxAdapter: "open",
  });
  assert.equal(n.sacnUniverse, 1);
  assert.equal(n.dmxChannel, 512);
  assert.equal(n.dmxOutput, "sacn");
  assert.equal(n.sacnDmxUniverse, 1);
  assert.equal(n.usbDmxAdapter, "open");
}

{
  let project = createProject("Net TC");
  assert.equal(project.networkIo?.artnetPort, 6454);
  project = updateNetworkIoBinding(project, {
    artnetHost: "10.0.0.8",
    dmxDryRun: false,
    dmxOutput: "usb",
    usbDmxPath: "/dev/ttyUSB0",
  });
  assert.equal(project.networkIo?.artnetHost, "10.0.0.8");
  const round = deserializeProject(serializeProject(project)).project;
  assert.equal(round.networkIo?.artnetHost, "10.0.0.8");
  assert.equal(round.networkIo?.dmxDryRun, false);
  assert.equal(round.networkIo?.dmxOutput, "usb");
  assert.equal(round.networkIo?.usbDmxPath, "/dev/ttyUSB0");
}

{
  const project = createProject("DMX cues");
  const lx = project.departments[0];
  let lib = EMPTY_OSC_LIBRARY(() => "lib-dmx");
  lib = upsertOscAction(
    lib,
    createDmxAction({ id: "dmx1", name: "House pulse", dmx: { mode: "pulse" } }),
  );
  const cue = {
    id: "c_dmx",
    tAbs: 5,
    departmentId: lx.id,
    cueNoDept: "1",
    ordinalGlobal: 1,
    label: "House",
    osc: linkCueOsc({ actionId: "dmx1" }),
  };
  const plans = planLibraryDmxFiresForCrossing(
    [cue],
    4.9,
    5.1,
    lib,
    project.networkIo,
    project.departments,
    "show",
  );
  assert.equal(plans.length, 1, "Show Mode still fires armed library DMX");
  assert.equal(plans[0].mode, "pulse");
  const oscPlans = planLibraryOscFiresForCrossing(
    [cue],
    4.9,
    5.1,
    lib,
    [],
    undefined,
    undefined,
    project.departments,
    "edit",
  );
  assert.equal(oscPlans.length, 0);

  const disarmedCue = { ...cue, osc: { ...cue.osc, armed: false } };
  assert.equal(
    planLibraryDmxFiresForCrossing(
      [disarmedCue],
      4.9,
      5.1,
      lib,
      project.networkIo,
      project.departments,
      "edit",
    ).length,
    0,
  );
  const deptOff = setDepartmentOscArmed(project.departments, lx.id, false);
  assert.equal(
    planLibraryDmxFiresForCrossing(
      [cue],
      4.9,
      5.1,
      lib,
      project.networkIo,
      deptOff,
      "edit",
    ).length,
    0,
  );
}

{
  const legacy = deserializeProject(
    JSON.stringify({
      project: {
        schemaVersion: 2,
        id: "p1",
        name: "Legacy",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        settings: { fps: "25" },
        departments: [],
        songs: [
          {
            id: "s1",
            name: "Song 1",
            media: null,
            timing: { bpm: 120, tempoMap: [{ tAbs: 0, bpm: 120 }], timeSignature: [4, 4], downbeatOffsetSec: 0, timelineZoom: 1 },
            timecode: { tcStartSec: 0 },
            cues: [],
            sections: [],
          },
        ],
        setlists: [{ id: "sl1", name: "Default Setlist", items: [{ itemId: "i1", songId: "s1" }], updatedAt: "2026-01-01T00:00:00.000Z" }],
        activeSetlistId: "sl1",
        activeSongId: "s1",
      },
    }),
  );
  assert.equal(legacy.project.networkIo?.sacnUniverse, 63999);
}

async function udpRoundTrip(packet, decode) {
  const port = 19000 + Math.floor(Math.random() * 2000);
  await new Promise((resolve, reject) => {
    const server = dgram.createSocket("udp4");
    const client = dgram.createSocket("udp4");
    const timer = setTimeout(() => {
      server.close();
      client.close();
      reject(new Error("UDP network timecode round-trip timed out"));
    }, 3000);
    server.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    server.on("message", (msg) => {
      try {
        decode(Uint8Array.from(msg));
        clearTimeout(timer);
        server.close();
        client.close();
        resolve(undefined);
      } catch (err) {
        clearTimeout(timer);
        server.close();
        client.close();
        reject(err);
      }
    });
    server.bind(port, "127.0.0.1", () => {
      client.send(Buffer.from(packet), port, "127.0.0.1", (err) => {
        if (err) {
          clearTimeout(timer);
          server.close();
          client.close();
          reject(err);
        }
      });
    });
  });
}

await udpRoundTrip(encodeArtNetTimecode(tc, "25"), (bytes) => {
  const decoded = decodeArtNetTimecode(bytes);
  assert.ok(decoded);
  assert.equal(decoded.hours, 1);
  assert.equal(decoded.frames, 4);
});

await udpRoundTrip(
  encodeSacnTimecode(tc, {
    universe: SACN_TIMECODE_UNIVERSE_DEFAULT,
    cid: new Uint8Array(16),
    sequence: 1,
    projectFps: "25",
  }),
  (bytes) => {
    const decoded = decodeSacnTimecode(bytes);
    assert.ok(decoded);
    assert.equal(decoded.universe, 63999);
    assert.equal(decoded.tc.seconds, 3);
  },
);

await udpRoundTrip(
  encodeArtNetDmx({ universe: 0, slots: dmxTriggerSlots(1, 255) }),
  (bytes) => {
    assert.equal(bytes.length, 530);
    assert.equal(bytes[18], 255);
  },
);

await udpRoundTrip(
  encodeSacnDmx({
    universe: 1,
    slots: dmxTriggerSlots(1, 255),
    cid: new Uint8Array(16),
    sequence: 2,
  }),
  (bytes) => {
    const decoded = decodeSacnDmx(bytes);
    assert.ok(decoded);
    assert.equal(decoded.universe, 1);
    assert.equal(decoded.slots[0], 255);
    assert.equal(bytes[125], 0x00);
  },
);

console.log("test-network-timecode: ok");
