/**
 * UDP Art-Net / sACN listen + send for network timecode and thin Art-Net DMX.
 * Packet encode/decode lives in @cuedesigner/core + the renderer.
 * Main only owns the sockets so web stays free of Node dgram.
 */
import * as dgram from "node:dgram";
import { BrowserWindow } from "electron";

export type NetworkListenKind = "artnet" | "sacn";

export type NetworkPacketEvent = {
  kind: NetworkListenKind;
  packetBase64: string;
  fromAddress: string;
  fromPort: number;
  /** Date.now() on arrival, so the renderer can discount its own delay. */
  receivedAtMs: number;
};

export type NetworkListenState = {
  artnet: { listening: boolean; port: number; lastError: string | null };
  sacn: {
    listening: boolean;
    port: number;
    universe: number;
    lastError: string | null;
  };
};

type ListenResult = { ok: true } | { ok: false; error: string };
type SendResult = { ok: true } | { ok: false; error: string };

const MAX_PACKET_BYTES = 2048;

let artnetSocket: dgram.Socket | null = null;
let sacnSocket: dgram.Socket | null = null;
let artnetPort = 6454;
let sacnPort = 5568;
let sacnUniverse = 63999;
let artnetError: string | null = null;
let sacnError: string | null = null;
let sacnJoined: string | null = null;

function broadcastPacket(evt: NetworkPacketEvent): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (win.isDestroyed()) continue;
    win.webContents.send("cue:network-packet", evt);
  }
}

function closeSocket(kind: NetworkListenKind): void {
  const socket = kind === "artnet" ? artnetSocket : sacnSocket;
  if (!socket) return;
  if (kind === "sacn" && sacnJoined) {
    try {
      socket.dropMembership(sacnJoined);
    } catch {
      /* ignore */
    }
    sacnJoined = null;
  }
  try {
    socket.close();
  } catch {
    /* ignore */
  }
  if (kind === "artnet") artnetSocket = null;
  else sacnSocket = null;
}

function sacnMulticastAddress(universe: number): string {
  const u = Math.max(1, Math.min(63999, Math.trunc(universe) || 1));
  return `239.255.${(u >> 8) & 0xff}.${u & 0xff}`;
}

export function getNetworkListenState(): NetworkListenState {
  return {
    artnet: {
      listening: artnetSocket != null,
      port: artnetPort,
      lastError: artnetError,
    },
    sacn: {
      listening: sacnSocket != null,
      port: sacnPort,
      universe: sacnUniverse,
      lastError: sacnError,
    },
  };
}

function bindListen(opts: {
  kind: NetworkListenKind;
  enabled: boolean;
  port: number;
  universe?: number;
}): Promise<ListenResult> {
  closeSocket(opts.kind);
  if (opts.kind === "artnet") artnetError = null;
  else sacnError = null;

  if (!opts.enabled) return Promise.resolve({ ok: true });

  const port =
    Number.isFinite(opts.port) && opts.port >= 1 && opts.port <= 65535
      ? Math.trunc(opts.port)
      : opts.kind === "artnet"
        ? 6454
        : 5568;
  if (opts.kind === "artnet") artnetPort = port;
  else {
    sacnPort = port;
    sacnUniverse = Math.max(
      1,
      Math.min(63999, Math.trunc(opts.universe ?? 63999) || 63999),
    );
  }

  return new Promise((resolve) => {
    const s = dgram.createSocket({ type: "udp4", reuseAddr: true });
    if (opts.kind === "artnet") artnetSocket = s;
    else sacnSocket = s;

    s.on("error", (err) => {
      if (opts.kind === "artnet") artnetError = err.message;
      else sacnError = err.message;
      console.warn(
        `[ShowCueDesigner] ${opts.kind} listen error:`,
        err.message,
      );
      try {
        s.close();
      } catch {
        /* ignore */
      }
      if (opts.kind === "artnet" && artnetSocket === s) artnetSocket = null;
      if (opts.kind === "sacn" && sacnSocket === s) sacnSocket = null;
      resolve({ ok: false, error: err.message });
    });

    s.on("message", (msg, rinfo) => {
      if (msg.length > MAX_PACKET_BYTES) return;
      broadcastPacket({
        kind: opts.kind,
        packetBase64: Buffer.from(msg).toString("base64"),
        fromAddress: rinfo.address,
        fromPort: rinfo.port,
        receivedAtMs: Date.now(),
      });
    });

    s.bind(port, "0.0.0.0", () => {
      if (opts.kind === "sacn") {
        const group = sacnMulticastAddress(sacnUniverse);
        try {
          s.addMembership(group);
          sacnJoined = group;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          sacnError = message;
          console.warn("[ShowCueDesigner] sACN multicast join:", message);
        }
      }
      try {
        s.setBroadcast(true);
      } catch {
        /* ignore */
      }
      console.log(
        `[ShowCueDesigner] ${opts.kind} listening UDP ${port}` +
          (opts.kind === "sacn" ? ` universe ${sacnUniverse}` : ""),
      );
      resolve({ ok: true });
    });
  });
}

export function setArtNetListen(opts: {
  enabled: boolean;
  port: number;
}): Promise<ListenResult> {
  return bindListen({ kind: "artnet", enabled: opts.enabled, port: opts.port });
}

export function setSacnListen(opts: {
  enabled: boolean;
  port: number;
  universe: number;
}): Promise<ListenResult> {
  return bindListen({
    kind: "sacn",
    enabled: opts.enabled,
    port: opts.port,
    universe: opts.universe,
  });
}

function isSafeHost(host: string): boolean {
  const h = host.trim();
  if (!h || h.length > 253) return false;
  if (h.includes("\0") || /[\s/\\?#]/.test(h)) return false;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h)) {
    return h.split(".").every((p) => {
      const n = Number(p);
      return n >= 0 && n <= 255;
    });
  }
  return /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/.test(
    h,
  );
}

export function sendNetworkPacket(opts: {
  host: string;
  port: number;
  packetBase64: string;
  broadcast?: boolean;
  multicastTtl?: number;
}): Promise<SendResult> {
  const host = (opts.host || "").trim();
  if (!isSafeHost(host)) {
    return Promise.resolve({ ok: false, error: "Invalid network host" });
  }
  const port =
    Number.isFinite(opts.port) && opts.port >= 1 && opts.port <= 65535
      ? Math.trunc(opts.port)
      : 0;
  if (!port) {
    return Promise.resolve({ ok: false, error: "Invalid network port" });
  }
  let bytes: Buffer;
  try {
    bytes = Buffer.from(opts.packetBase64, "base64");
  } catch {
    return Promise.resolve({ ok: false, error: "Invalid packet encoding" });
  }
  if (bytes.length === 0) {
    return Promise.resolve({ ok: false, error: "Empty packet" });
  }
  if (bytes.length > MAX_PACKET_BYTES) {
    return Promise.resolve({ ok: false, error: "Packet too large" });
  }

  const wantBroadcast =
    Boolean(opts.broadcast) || host === "255.255.255.255";
  const multicast = host.startsWith("239.");

  return new Promise((resolve) => {
    const s = dgram.createSocket({ type: "udp4", reuseAddr: true });
    let settled = false;
    const finish = (result: SendResult) => {
      if (settled) return;
      settled = true;
      try {
        s.close();
      } catch {
        /* ignore */
      }
      resolve(result);
    };
    s.on("error", (err) => {
      finish({ ok: false, error: err.message });
    });
    s.bind(0, "0.0.0.0", () => {
      try {
        if (wantBroadcast) s.setBroadcast(true);
        if (multicast) s.setMulticastTTL(opts.multicastTtl ?? 1);
      } catch {
        /* ignore */
      }
      s.send(bytes, port, host, (err) => {
        if (err) {
          finish({ ok: false, error: err.message });
          return;
        }
        finish({ ok: true });
      });
    });
  });
}

export function shutdownNetworkUdp(): void {
  closeSocket("artnet");
  closeSocket("sacn");
}
