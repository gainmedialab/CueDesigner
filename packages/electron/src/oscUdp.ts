/**
 * UDP OSC listen / send for Live desk GO / record-from-console.
 * Packet routing (address → action) lives in @cuedesigner/core + the renderer.
 * Main only owns the socket so web stays free of Node dgram.
 */
import * as dgram from "node:dgram";
import * as os from "node:os";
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

// ── Socket lifecycle ─────────────────────────────────────────────────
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

// ── Outbound send helpers (host sanitize + Local Network errors) ─────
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

/** True when host is a concrete IPv4 with octets 0–255 (not a hostname). */
function isIpv4Literal(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

/**
 * Prefer binding the ephemeral send socket to a local IPv4 on the same
 * subnet as the destination (multi-homed Mac: WiFi + VPN). Falls back to
 * OS default (`0.0.0.0`) when no match.
 */
function preferredLocalIpv4(destHost: string): string | undefined {
  if (!isIpv4Literal(destHost)) return undefined;
  const dest = destHost.split(".").map((p) => Number(p)) as [
    number,
    number,
    number,
    number,
  ];
  let ifaces: NodeJS.Dict<os.NetworkInterfaceInfo[]>;
  try {
    ifaces = os.networkInterfaces();
  } catch {
    return undefined;
  }
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family !== "IPv4" || info.internal) continue;
      if (!info.netmask || !isIpv4Literal(info.address)) continue;
      const mask = info.netmask.split(".").map((p) => Number(p));
      const local = info.address.split(".").map((p) => Number(p));
      const same = [0, 1, 2, 3].every(
        (i) => (local[i]! & mask[i]!) === (dest[i]! & mask[i]!),
      );
      if (same) return info.address;
    }
  }
  return undefined;
}

function formatSendError(
  err: NodeJS.ErrnoException,
  host: string,
  port: number,
  localBind: string,
): string {
  const base = err.message || String(err);
  if (err.code === "EHOSTUNREACH" || /EHOSTUNREACH/i.test(base)) {
    return (
      `${base} (UDP ${host}:${port} via ${localBind}). ` +
      `Likely macOS Local Network deny for ShowCueDesigner ` +
      `(com.gainmedialab.showcuedesigner) — not the old CueDesigner row. ` +
      `Use Help → Request Local Network Access… (or the OSC drawer button), ` +
      `click Allow, or open System Settings → Privacy & Security → Local Network, ` +
      `enable ShowCueDesigner, quit/relaunch, and retry. Terminal ping is exempt.`
    );
  }
  return `${base} (UDP ${host}:${port} via ${localBind})`;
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
  if (isIpv4Literal(host) === false && /^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    return Promise.resolve({ ok: false, error: "Invalid OSC IPv4 host" });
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

  const localBind = preferredLocalIpv4(host) ?? "0.0.0.0";

  return new Promise((resolve) => {
    // Explicit udp4 + bind before send: avoid unbound first-send races and
    // pin the LAN interface when the Mac is multi-homed (WiFi + VPN).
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
      const e = err as NodeJS.ErrnoException;
      console.warn("[ShowCueDesigner] OSC send socket error:", e.message);
      finish({
        ok: false,
        error: formatSendError(e, host, port, localBind),
      });
    });

    s.bind(0, localBind, () => {
      // Connect so ICMP port-unreachable / ECONNREFUSED can surface.
      // OSC peers still usually stay silent; a quiet success is not a reply.
      s.connect(port, host, () => {
        s.send(bytes, (err) => {
          if (err) {
            const e = err as NodeJS.ErrnoException;
            console.warn("[ShowCueDesigner] OSC send error:", e.message);
            finish({
              ok: false,
              error: formatSendError(e, host, port, localBind),
            });
            return;
          }
          setTimeout(() => {
            finish({ ok: true });
          }, 180);
        });
      });
    });
  });
}

export function shutdownOscUdp(): void {
  closeSocket();
}
