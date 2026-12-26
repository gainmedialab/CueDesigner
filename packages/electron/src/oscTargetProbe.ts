/**
 * Desktop UDP probe for project OSC targets.
 * Does not import Electron — Node tests can call this directly.
 *
 * Honesty: OSC over UDP usually gets no reply. This checks that the OS
 * accepted a datagram send, then waits briefly for a socket / ICMP error.
 */
import * as dgram from "node:dgram";
import * as os from "node:os";

export type OscTargetProbeResult = {
  sendAccepted: boolean;
  replyReceived: boolean;
  error: string | null;
  detail: string;
};

const MAX_OSC_PACKET_BYTES = 64 * 1024;
const ICMP_WAIT_MS = 350;

const UDP_NOTE =
  "UDP send accepted. Most OSC targets do not reply, so this is not proof the desk received it.";

export function isSafeOscHost(host: string): boolean {
  const h = host.trim();
  if (!h || h.length > 253) return false;
  if (h.includes("\0") || /[\s/\\?#]/.test(h)) return false;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h)) return true;
  if (
    /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/.test(
      h,
    )
  ) {
    return true;
  }
  return false;
}

export function isIpv4Literal(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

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

/** Minimal OSC 1.0 packet: `/cuedesigner/osc/probe` with no args. */
export function encodeOscProbePacket(): Buffer {
  const address = "/cuedesigner/osc/probe";
  const addr = Buffer.from(address + "\0", "ascii");
  const addrPad = (4 - (addr.length % 4)) % 4;
  const tags = Buffer.from(",\0\0\0", "ascii");
  return Buffer.concat([addr, Buffer.alloc(addrPad), tags]);
}

function formatProbeError(
  err: NodeJS.ErrnoException,
  host: string,
  port: number,
  localBind: string,
): string {
  const base = err.message || String(err);
  if (err.code === "EHOSTUNREACH" || /EHOSTUNREACH/i.test(base)) {
    return (
      `${base} (UDP ${host}:${port} via ${localBind}). ` +
      `Likely macOS Local Network deny for ShowCueDesigner.`
    );
  }
  if (err.code === "ECONNREFUSED" || /ECONNREFUSED/i.test(base)) {
    return `${base} (UDP ${host}:${port} — ICMP port unreachable or connection refused)`;
  }
  return `${base} (UDP ${host}:${port} via ${localBind})`;
}

/**
 * Send a tiny OSC probe and wait briefly for a socket error.
 * A silent success means the datagram left this machine, not that a peer replied.
 */
export function probeOscTarget(opts: {
  host: string;
  port: number;
}): Promise<OscTargetProbeResult> {
  const host = (opts.host || "").trim() || "127.0.0.1";
  if (!isSafeOscHost(host)) {
    return Promise.resolve({
      sendAccepted: false,
      replyReceived: false,
      error: "Invalid OSC host",
      detail: "Invalid OSC host",
    });
  }
  if (isIpv4Literal(host) === false && /^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    return Promise.resolve({
      sendAccepted: false,
      replyReceived: false,
      error: "Invalid OSC IPv4 host",
      detail: "Invalid OSC IPv4 host",
    });
  }
  const port =
    Number.isFinite(opts.port) && opts.port >= 1 && opts.port <= 65535
      ? Math.trunc(opts.port)
      : 9001;
  const bytes = encodeOscProbePacket();
  if (bytes.length === 0 || bytes.length > MAX_OSC_PACKET_BYTES) {
    return Promise.resolve({
      sendAccepted: false,
      replyReceived: false,
      error: "Invalid OSC probe packet",
      detail: "Invalid OSC probe packet",
    });
  }

  const localBind = preferredLocalIpv4(host) ?? "0.0.0.0";

  return new Promise((resolve) => {
    const s = dgram.createSocket({ type: "udp4", reuseAddr: true });
    let settled = false;
    let sendAccepted = false;
    let replyReceived = false;
    const finish = (result: OscTargetProbeResult) => {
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
      finish({
        sendAccepted,
        replyReceived,
        error: formatProbeError(e, host, port, localBind),
        detail: formatProbeError(e, host, port, localBind),
      });
    });

    s.on("message", () => {
      replyReceived = true;
    });

    s.bind(0, localBind, () => {
      s.connect(port, host, () => {
        s.send(bytes, (err) => {
          if (err) {
            const e = err as NodeJS.ErrnoException;
            finish({
              sendAccepted: false,
              replyReceived: false,
              error: formatProbeError(e, host, port, localBind),
              detail: formatProbeError(e, host, port, localBind),
            });
            return;
          }
          sendAccepted = true;
          setTimeout(() => {
            if (settled) return;
            finish({
              sendAccepted: true,
              replyReceived,
              error: null,
              detail: replyReceived
                ? "UDP send accepted and the target replied."
                : UDP_NOTE,
            });
          }, ICMP_WAIT_MS);
        });
      });
    });
  });
}
