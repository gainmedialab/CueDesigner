/**
 * UDP OSC listen / send for Live desk GO / record-from-console.
 * Packet routing (address → action) lives in @cuedesigner/core + the renderer.
 * Main only owns the socket so web stays free of Node dgram.
 */
import * as dgram from "node:dgram";
import { BrowserWindow } from "electron";

export type OscListenState = {
  listening: boolean;
  port: number;
  lastError: string | null;
};

export type OscPacketEvent = {
  /** Base64-encoded OSC packet bytes. */
  packetBase64: string;
  fromAddress: string;
  fromPort: number;
};

type ListenResult =
  | { ok: true; port: number }
  | { ok: false; error: string };

type SendResult = { ok: true } | { ok: false; error: string };

/** Max OSC UDP datagram we accept (desk GO is tiny). */
const MAX_OSC_PACKET_BYTES = 64 * 1024;

let socket: dgram.Socket | null = null;
let listenPort = 9000;
let lastError: string | null = null;

function broadcastPacket(evt: OscPacketEvent): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (win.isDestroyed()) continue;
    win.webContents.send("cue:osc-packet", evt);
  }
}

function closeSocket(): void {
  if (!socket) return;
  try {
    socket.close();
  } catch {
    /* ignore */
  }
  socket = null;
}

export function getOscListenState(): OscListenState {
  return {
    listening: socket != null,
    port: listenPort,
    lastError,
  };
}

/**
 * Start or stop UDP listen. When enabling, binds `0.0.0.0:port`.
 * Replaces any existing socket.
 */
export function setOscListen(opts: {
  enabled: boolean;
  port: number;
}): Promise<ListenResult> {
  closeSocket();
  lastError = null;

  if (!opts.enabled) {
    return Promise.resolve({ ok: true, port: listenPort });
  }

  const port =
    Number.isFinite(opts.port) && opts.port >= 1 && opts.port <= 65535
      ? Math.trunc(opts.port)
      : 9000;
  listenPort = port;

  return new Promise((resolve) => {
    const s = dgram.createSocket({ type: "udp4", reuseAddr: true });
    socket = s;

    s.on("error", (err) => {
      lastError = err.message;
      console.warn("[ShowCueDesigner] OSC listen error:", err.message);
      try {
        s.close();
      } catch {
        /* ignore */
      }
      if (socket === s) socket = null;
      resolve({ ok: false, error: err.message });
    });

    s.on("message", (msg, rinfo) => {
      if (msg.length > MAX_OSC_PACKET_BYTES) {
        console.warn(
          `[ShowCueDesigner] OSC drop oversized packet (${msg.length} bytes) from ${rinfo.address}`,
        );
        return;
      }
      broadcastPacket({
        packetBase64: Buffer.from(msg).toString("base64"),
        fromAddress: rinfo.address,
        fromPort: rinfo.port,
      });
    });

    s.bind(port, "0.0.0.0", () => {
      lastError = null;
      console.log(`[ShowCueDesigner] OSC listening UDP ${port}`);
      resolve({ ok: true, port });
    });
  });
}

/** Hostnames / IPv4 only — reject URLs, paths, NUL, whitespace. */
function isSafeOscHost(host: string): boolean {
  const h = host.trim();
  if (!h || h.length > 253) return false;
  if (h.includes("\0") || /[\s/\\?#]/.test(h)) return false;
  // IPv4
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h)) return true;
  // Hostname / localhost (labels with letters, digits, hyphen)
  if (/^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/.test(h)) {
    return true;
  }
  return false;
}

/** Send a pre-encoded OSC packet (renderer encodes via core). */
export function sendOscPacket(opts: {
  host: string;
  port: number;
  packetBase64: string;
}): Promise<SendResult> {
  const host = (opts.host || "").trim() || "127.0.0.1";
  if (!isSafeOscHost(host)) {
    return Promise.resolve({ ok: false, error: "Invalid OSC host" });
  }
  const port =
    Number.isFinite(opts.port) && opts.port >= 1 && opts.port <= 65535
      ? Math.trunc(opts.port)
      : 9001;
  let bytes: Buffer;
  try {
    bytes = Buffer.from(opts.packetBase64, "base64");
  } catch {
    return Promise.resolve({ ok: false, error: "Invalid OSC packet encoding" });
  }
  if (bytes.length === 0) {
    return Promise.resolve({ ok: false, error: "Empty OSC packet" });
  }
  if (bytes.length > MAX_OSC_PACKET_BYTES) {
    return Promise.resolve({ ok: false, error: "OSC packet too large" });
  }

  return new Promise((resolve) => {
    const s = dgram.createSocket("udp4");
    s.send(bytes, port, host, (err) => {
      s.close();
      if (err) {
        console.warn("[ShowCueDesigner] OSC send error:", err.message);
        resolve({ ok: false, error: err.message });
        return;
      }
      resolve({ ok: true });
    });
  });
}

export function shutdownOscUdp(): void {
  closeSocket();
}
