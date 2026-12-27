/**
 * Raw UDP / TCP send for library raw actions (D4).
 * Does not import Electron — Node tests can call this directly.
 *
 * TCP opens one connection per payload and closes it again. Replies are read
 * and dropped, so a chatty device cannot stall the socket.
 */
import * as dgram from "node:dgram";
import * as net from "node:net";
import { isIpv4Literal, isSafeOscHost } from "./oscTargetProbe";

export type RawSendResult = { ok: true } | { ok: false; error: string };

/** A payload that is not on its way by now is late, so it is dropped. */
const SEND_DEADLINE_MS = 2000;
/** How long to wait for a refusal after sending before calling it sent. */
const SETTLE_MS = 200;
const MAX_BYTES = 1400;

const fail = (error: string): RawSendResult => ({ ok: false, error });

function describe(err: NodeJS.ErrnoException): string {
  return err.code === "EHOSTUNREACH"
    ? `${err.message}. On a Mac, check Help → Request Local Network Access…`
    : err.message;
}

function sendUdp(
  host: string,
  port: number,
  payload: Buffer,
  timeoutMs: number,
  onHandedOver: () => void,
): Promise<RawSendResult> {
  return new Promise((resolve) => {
    const socket = dgram.createSocket("udp4");
    let settled = false;
    const finish = (result: RawSendResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolve(result);
    };
    let timer = setTimeout(
      () => finish(fail(`${host} was not found in time. Nothing was sent.`)),
      timeoutMs,
    );
    socket.on("error", (err) => finish(fail(describe(err))));
    socket.bind(0, () => {
      if (settled) return;
      socket.setBroadcast(true);
      // Connected, so a closed port on the device can come back as an error.
      socket.connect(port, host, () => {
        if (settled) return;
        socket.send(payload, (err) => {
          if (err) return finish(fail(describe(err)));
          onHandedOver();
          clearTimeout(timer);
          timer = setTimeout(() => finish({ ok: true }), SETTLE_MS);
        });
      });
    });
  });
}

function sendTcp(
  host: string,
  port: number,
  payload: Buffer,
  timeoutMs: number,
): Promise<RawSendResult> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port, family: 4 });
    let connected = false;
    let settled = false;
    const finish = (result: RawSendResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(result);
    };
    let timer = setTimeout(
      () => finish(fail(`No connection within ${timeoutMs} ms. Nothing was sent.`)),
      timeoutMs,
    );
    socket.on("connect", () => {
      connected = true;
      clearTimeout(timer);
      timer = setTimeout(() => finish({ ok: true }), SETTLE_MS);
      socket.resume();
      socket.end(payload);
    });
    socket.on("error", (err) =>
      finish(
        fail(
          connected
            ? `${describe(err)}. The device may have received it.`
            : `${describe(err)}. Nothing was sent.`,
        ),
      ),
    );
    socket.on("close", () => finish({ ok: true }));
  });
}

/** Last send per destination, so payloads for one device keep their order. */
const tails = new Map<string, Promise<void>>();

export async function sendRaw(opts: {
  transport: string;
  host: string;
  port: number;
  payload: Buffer;
}): Promise<RawSendResult> {
  const { transport, port, payload } = opts;
  const host = opts.host.trim();
  if (transport !== "udp" && transport !== "tcp") {
    return fail("Invalid raw transport. Nothing was sent.");
  }
  if (
    !isSafeOscHost(host) ||
    (/^[\d.]+$/.test(host) && !isIpv4Literal(host))
  ) {
    return fail("Invalid raw host. Nothing was sent.");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return fail("Invalid raw port. Nothing was sent.");
  }
  if (payload.length === 0 || payload.length > MAX_BYTES) {
    return fail(`Raw payload must be 1–${MAX_BYTES} bytes. Nothing was sent.`);
  }

  const deadline = Date.now() + SEND_DEADLINE_MS;
  const key = `${transport} ${host.toLowerCase()}:${port}`;
  const previous = tails.get(key);
  let release = () => {};
  const tail = new Promise<void>((resolve) => {
    release = resolve;
  });
  tails.set(key, tail);
  try {
    await previous;
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      return fail(
        `The device was still busy after ${SEND_DEADLINE_MS} ms. Nothing was sent.`,
      );
    }
    return transport === "udp"
      ? await sendUdp(host, port, payload, remaining, release)
      : await sendTcp(host, port, payload, remaining);
  } finally {
    release();
    if (tails.get(key) === tail) tails.delete(key);
  }
}
