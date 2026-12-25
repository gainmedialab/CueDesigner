/**
 * Desktop library MIDI send (D1).
 *
 * Uses Chromium Web MIDI in the Electron shell (same stack as MTC out).
 * MSC needs sysex. Web callers must not send — library MIDI fire is desktop-only.
 * MTC chase / generate stay on TimecodeSync / MtcGenerator.
 */

import type { MidiPortInfo } from "@cuedesigner/core";

export type MidiPortList = {
  inputs: MidiPortInfo[];
  outputs: MidiPortInfo[];
  issue: string | null;
};

let cachedAccess: MIDIAccess | null = null;

function portInfo(port: MIDIPort): MidiPortInfo {
  return { id: port.id, name: port.name || port.id };
}

async function midiAccess(): Promise<MIDIAccess> {
  if (cachedAccess) return cachedAccess;
  if (typeof window !== "undefined" && !window.isSecureContext) {
    throw new Error("Needs HTTPS or localhost (secure context) for MIDI");
  }
  if (!navigator.requestMIDIAccess) {
    throw new Error("Web MIDI unavailable — use the desktop app");
  }
  cachedAccess = await navigator.requestMIDIAccess({ sysex: true });
  return cachedAccess;
}

export async function listLibraryMidiPorts(): Promise<MidiPortList> {
  try {
    const access = await midiAccess();
    const inputs = [...access.inputs.values()].map(portInfo);
    const outputs = [...access.outputs.values()].map(portInfo);
    const issue =
      outputs.length === 0 && inputs.length === 0
        ? "No MIDI ports found"
        : outputs.length === 0
          ? "No MIDI outputs found"
          : null;
    return { inputs, outputs, issue };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const issue = /platform dependent initialization failed/i.test(msg)
      ? "MIDI unavailable on this machine"
      : msg;
    return { inputs: [], outputs: [], issue };
  }
}

export async function sendLibraryMidiBytes(
  portId: string,
  bytes: readonly number[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!portId) return { ok: false, error: "No MIDI output selected" };
  if (bytes.length === 0) return { ok: false, error: "Empty MIDI message" };
  try {
    const access = await midiAccess();
    const output = access.outputs.get(portId);
    if (!output) {
      return { ok: false, error: "MIDI output not found" };
    }
    if (output.state === "disconnected") {
      return { ok: false, error: "MIDI output disconnected" };
    }
    output.send([...bytes]);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
