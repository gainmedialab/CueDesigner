/**
 * UDP listener for Companion Remote (D5). Off until the operator starts it and
 * never restored at launch. Main owns the socket, bind address and sender
 * check; @cuedesigner/core decides what a packet means.
 */
import * as dgram from "node:dgram";
import * as net from "node:net";

/** The longest command is far shorter; anything bigger can never match. */
const MAX_FORWARD_BYTES = 256;
const MAX_MESSAGES_PER_SECOND = 20;

export type CompanionRemoteOptions = {
  /** "local" binds 127.0.0.1. "network" binds all IPv4 interfaces. */
  scope: "local" | "network";
  port: number;
  /** Required for "network": the only computer whose messages are read. */
  allowedIp: string;
};

export type CompanionRemoteStatus = CompanionRemoteOptions & {
  listening: boolean;
  error: string | null;
};

export type CompanionRemoteEvent = {
  /** Absent when the sender is not allowed; its bytes are not passed on. */
  packetBase64?: string;
  fromAddress: string;
  receivedAt: number;
};

let socket: dgram.Socket | null = null;
let status: CompanionRemoteStatus = {
  scope: "local",
  port: 0,
  allowedIp: "",
  listening: false,
  error: null,
};

export function getCompanionRemoteStatus(): CompanionRemoteStatus {
  return status;
}

export function stopCompanionRemote(): CompanionRemoteStatus {
  socket?.close();
  socket = null;
  status = { ...status, listening: false, error: null };
  return status;
}

function listenError(err: NodeJS.ErrnoException, port: number): string {
  if (err.code === "EADDRINUSE") {
    return `UDP port ${port} is already in use on this computer, by another app or by Listen in the Companion chip. Not listening.`;
  }
  if (err.code === "EACCES") {
    return `This computer does not allow UDP port ${port}. Choose a port from 1024 to 65535. Not listening.`;
  }
  return `${err.message}. Not listening.`;
}

export function startCompanionRemote(
  options: CompanionRemoteOptions,
  onEvent: (event: CompanionRemoteEvent) => void,
  onStatus: (status: CompanionRemoteStatus) => void,
): Promise<CompanionRemoteStatus> {
  stopCompanionRemote();
  const { scope, port, allowedIp } = options;
  status = { scope, port, allowedIp, listening: false, error: null };

  if (scope !== "local" && scope !== "network") {
    status.error = "Choose where Companion runs. Not listening.";
  } else if (!Number.isInteger(port) || port < 1 || port > 65535) {
    status.error = "The port must be from 1 to 65535. Not listening.";
  } else if (
    scope === "network" &&
    (!net.isIPv4(allowedIp) || allowedIp === "0.0.0.0")
  ) {
    status.error =
      "Enter the IP address of the computer that runs Companion. Not listening.";
  }
  if (status.error) return Promise.resolve(status);

  return new Promise((resolve) => {
    // No reuseAddr: sharing the port would hide that another app holds it.
    const s = dgram.createSocket("udp4");
    socket = s;
    let windowStart = 0;
    let read = 0;
    let refused = 0;

    s.on("error", (err) => {
      console.warn("[ShowCueDesigner] Companion Remote:", err.message);
      if (socket !== s) return;
      socket = null;
      status = { ...status, listening: false, error: listenError(err, port) };
      s.close();
      onStatus(status);
      resolve(status);
    });
    // Stopped, or replaced by a newer start, before the bind finished.
    s.on("close", () => resolve(status));
    s.on("listening", () => {
      if (socket !== s) return;
      status = { ...status, listening: true };
      console.log(
        `[ShowCueDesigner] Companion Remote listening on ${s.address().address}:${port}`,
      );
      resolve(status);
    });
    s.on("message", (msg, { address }) => {
      const receivedAt = Date.now();
      if (Math.abs(receivedAt - windowStart) >= 1000) {
        windowStart = receivedAt;
        read = 0;
        refused = 0;
      }
      if (scope === "network" && address !== allowedIp) {
        // One line a second is enough to diagnose a wrong address.
        refused += 1;
        if (refused === 1) onEvent({ fromAddress: address, receivedAt });
        return;
      }
      read += 1;
      if (read > MAX_MESSAGES_PER_SECOND) return;
      onEvent({
        packetBase64: msg.subarray(0, MAX_FORWARD_BYTES).toString("base64"),
        fromAddress: address,
        receivedAt,
      });
    });
    s.bind(port, scope === "local" ? "127.0.0.1" : "0.0.0.0");
  });
}
