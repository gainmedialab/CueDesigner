/**
 * Avolites Titan Go over the published WebAPI (HTTP GET, TCP 4430).
 * https://api.avolites.com — Playbacks.DoesCueExist (Titan 12+),
 * CueLists.SetNextCue, CueLists.Play.
 *
 * Main owns the whole sequence and builds every path itself, so the renderer
 * can ask for one cue in one cue list and nothing else on the desk.
 */
import * as http from "node:http";
import { isIpv4Literal, isSafeOscHost } from "./oscTargetProbe";

export type TitanGoResult = { ok: true } | { ok: false; error: string };

/** A Go that has not started Play by now is late, so it is dropped. */
const GO_DEADLINE_MS = 2000;
const PLAY_REPLY_MS = 2000;
const MAX_REPLY_BYTES = 16 * 1024;

type Reply =
  | { kind: "reply"; status: number; body: string }
  /** `sent` is false only when the desk cannot have received the request. */
  | { kind: "error"; sent: boolean; message: string };

function get(
  host: string,
  port: number,
  path: string,
  timeoutMs: number,
): Promise<Reply> {
  return new Promise((resolve) => {
    let connected = false;
    const req = http.get(
      { host, port, path: `/titan/script/2/${path}`, agent: false },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          body += chunk;
          if (body.length > MAX_REPLY_BYTES) {
            req.destroy(new Error("Reply too large"));
          }
        });
        res.on("end", () => {
          clearTimeout(timer);
          resolve({ kind: "reply", status: res.statusCode ?? 0, body });
        });
        res.on("error", fail);
      },
    );
    const timer = setTimeout(
      () => req.destroy(new Error(`No reply within ${timeoutMs} ms`)),
      timeoutMs,
    );
    function fail(err: NodeJS.ErrnoException): void {
      clearTimeout(timer);
      const hint =
        err.code === "EHOSTUNREACH"
          ? ". On a Mac, check Help → Request Local Network Access…"
          : "";
      resolve({
        kind: "error",
        sent: connected,
        message: `${err.message}${hint}`,
      });
    }
    req.on("socket", (socket) => {
      socket.once("connect", () => {
        connected = true;
      });
    });
    req.on("error", fail);
  });
}

/**
 * Null when Titan accepted a command that returns nothing. Titan answers those
 * with a blank page and answers a bad request with an error message, so any
 * other text is treated as a refusal.
 */
function refusal(reply: Reply): string | null {
  if (reply.kind === "error") return reply.message;
  const body = reply.body.trim();
  if (reply.status < 200 || reply.status > 299) {
    return `HTTP ${reply.status}${body ? `: ${body.slice(0, 160)}` : ""}`;
  }
  return body === "" || body === "null" || body === '""'
    ? null
    : body.slice(0, 160);
}

async function runTitanGo(
  host: string,
  port: number,
  cueList: number,
  cueNo: string,
  deadline: number,
): Promise<TitanGoResult> {
  const fail = (error: string): TitanGoResult => ({ ok: false, error });
  const handle = `handle_userNumber=${cueList}`;
  // Titan's cue number is a float; its examples write whole cues as `3.0`.
  const cue = cueNo.includes(".") ? cueNo : `${cueNo}.0`;
  const remaining = () => deadline - Date.now();
  const late = () =>
    fail(`Titan took longer than ${GO_DEADLINE_MS} ms. Go was not sent.`);

  if (remaining() <= 0) return late();
  const exists = await get(
    host,
    port,
    `Playbacks/DoesCueExist?${handle}&cueNumber=${cue}`,
    remaining(),
  );
  const answer =
    exists.kind === "reply" && exists.status >= 200 && exists.status <= 299
      ? exists.body.trim().toLowerCase()
      : null;
  if (answer === "false") {
    return fail(
      `Titan has no cue ${cueNo} in the cue list with User Number ${cueList}. Go was not sent.`,
    );
  }
  if (answer !== "true") {
    return fail(
      `Could not check cue ${cueNo} on Titan: ${refusal(exists) ?? "blank reply"}. Go was not sent.`,
    );
  }

  if (remaining() <= 0) return late();
  const next = refusal(
    await get(
      host,
      port,
      `CueLists/SetNextCue?${handle}&stepNumber=${cue}`,
      remaining(),
    ),
  );
  if (next) {
    return fail(
      `Titan did not confirm cue ${cueNo} as next: ${next}. Go was not sent, but the next cue on the desk may have changed.`,
    );
  }

  if (remaining() <= 0) {
    return fail(
      `Titan took longer than ${GO_DEADLINE_MS} ms. Go was not sent, but cue ${cueNo} is now next on the desk.`,
    );
  }
  const play = await get(host, port, `CueLists/Play?${handle}`, PLAY_REPLY_MS);
  const refused = refusal(play);
  if (!refused) return { ok: true };
  return fail(
    play.kind === "error" && play.sent
      ? `Titan did not confirm Go: ${refused}. The cue may have run, so check the desk.`
      : `Go did not run on Titan: ${refused}. Cue ${cueNo} is next on the desk.`,
  );
}

/** One Go at a time: SetNextCue and Play from two cues must not interleave. */
let queue: Promise<unknown> = Promise.resolve();

export function titanGo(opts: {
  host: string;
  port: number;
  cueList: number;
  cueNo: string;
}): Promise<TitanGoResult> {
  const fail = (error: string) =>
    Promise.resolve<TitanGoResult>({ ok: false, error });
  const host = opts.host.trim();
  if (
    !isSafeOscHost(host) ||
    (/^[\d.]+$/.test(host) && !isIpv4Literal(host))
  ) {
    return fail("Invalid Titan host. Go was not sent.");
  }
  if (!Number.isInteger(opts.port) || opts.port < 1 || opts.port > 65535) {
    return fail("Invalid Titan port. Go was not sent.");
  }
  if (
    !Number.isInteger(opts.cueList) ||
    opts.cueList < 1 ||
    !/^\d{1,4}(\.\d{1,3})?$/.test(opts.cueNo)
  ) {
    return fail("Invalid Titan cue. Go was not sent.");
  }
  const deadline = Date.now() + GO_DEADLINE_MS;
  const run = queue.then(() =>
    runTitanGo(host, opts.port, opts.cueList, opts.cueNo, deadline),
  );
  queue = run.catch(() => undefined);
  return run;
}
