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

/** Send a pre-encoded OSC packet (renderer encodes via core). */
export function sendOscPacket(opts: {
  host: string;
  port: number;
  packetBase64: string;
}): Promise<SendResult> {
  const host = (opts.host || "").trim() || "127.0.0.1";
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
