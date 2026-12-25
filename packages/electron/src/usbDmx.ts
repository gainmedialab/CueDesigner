/**
 * Enttec-class USB DMX (Open DMX + DMX USB Pro). Desktop serial only.
 * Packet framing lives in the renderer / @cuedesigner/core.
 * No native serial addon — keep electron-builder on JS-only files.
 */
import { execFile } from "node:child_process";
import * as fs from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type UsbDmxAdapterKind = "open" | "pro";

export type UsbDmxPortInfo = {
  path: string;
  label: string;
};

type SendResult = { ok: true } | { ok: false; error: string };

const OPEN_BAUD = 250000;
const PRO_BAUD = 115200;
const MAX_FRAME_BYTES = 600;

let openPath: string | null = null;
let openFd: number | null = null;
let openAdapter: UsbDmxAdapterKind | null = null;

function isSafeSerialPath(raw: string): boolean {
  const p = raw.trim();
  if (!p || p.length > 260) return false;
  if (p.includes("\0") || p.includes("..")) return false;
  if (process.platform === "win32") {
    return /^COM\d{1,3}$/i.test(p);
  }
  if (!p.startsWith("/dev/")) return false;
  return /^\/dev\/(cu|tty)\.[A-Za-z0-9._-]+$/.test(p) ||
    /^\/dev\/tty(USB|ACM)\d+$/.test(p);
}

function unixPortLabel(name: string): string {
  return name.replace(/^\/dev\//, "");
}

export function listUsbDmxPorts(): UsbDmxPortInfo[] {
  const out: UsbDmxPortInfo[] = [];
  const seen = new Set<string>();
  const add = (path: string) => {
    if (seen.has(path) || !isSafeSerialPath(path)) return;
    seen.add(path);
    out.push({ path, label: unixPortLabel(path) });
  };

  if (process.platform === "win32") {
    for (let i = 1; i <= 32; i++) {
      const path = `COM${i}`;
      try {
        fs.accessSync(`\\\\.\\${path}`);
        add(path);
      } catch {
        /* missing */
      }
    }
    return out;
  }

  let names: string[] = [];
  try {
    names = fs.readdirSync("/dev");
  } catch {
    return out;
  }
  for (const name of names) {
    if (process.platform === "darwin") {
      if (
        name.startsWith("cu.usb") ||
        name.startsWith("cu.usbserial") ||
        name.startsWith("cu.usbmodem") ||
        name.startsWith("tty.usb")
      ) {
        add(`/dev/${name}`);
      }
      continue;
    }
    if (/^ttyUSB\d+$/.test(name) || /^ttyACM\d+$/.test(name)) {
      add(`/dev/${name}`);
    }
  }
  return out;
}

function closeOpenPort(): void {
  if (openFd != null) {
    try {
      fs.closeSync(openFd);
    } catch {
      /* ignore */
    }
  }
  openFd = null;
  openPath = null;
  openAdapter = null;
}

async function configureUnixPort(
  path: string,
  adapter: UsbDmxAdapterKind,
): Promise<void> {
  const baud = String(adapter === "open" ? OPEN_BAUD : PRO_BAUD);
  const stop = adapter === "open" ? "cstopb" : "-cstopb";
  const args =
    process.platform === "darwin"
      ? ["-f", path, baud, "cs8", stop, "-parenb", "-echo", "raw"]
      : ["-F", path, baud, "cs8", stop, "-parenb", "-echo", "raw"];
  await execFileAsync("stty", args);
}

async function configureWinPort(
  path: string,
  adapter: UsbDmxAdapterKind,
): Promise<void> {
  const baud = adapter === "open" ? OPEN_BAUD : PRO_BAUD;
  const stop = adapter === "open" ? 2 : 1;
  await execFileAsync("mode", [
    `${path}:`,
    `BAUD=${baud}`,
    "PARITY=n",
    "DATA=8",
    `STOP=${stop}`,
  ]);
}

async function unixBreak(path: string, on: boolean): Promise<void> {
  const script = [
    "import os, fcntl, termios, sys",
    "path, flag = sys.argv[1], sys.argv[2]",
    "fd = os.open(path, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK)",
    "try:",
    "    req = termios.TIOCSBRK if flag == '1' else termios.TIOCCBRK",
    "    fcntl.ioctl(fd, req, 0)",
    "finally:",
    "    os.close(fd)",
  ].join("\n");
  await execFileAsync("python3", ["-c", script, path, on ? "1" : "0"]);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureOpen(
  path: string,
  adapter: UsbDmxAdapterKind,
): Promise<SendResult> {
  if (openFd != null && openPath === path && openAdapter === adapter) {
    return { ok: true };
  }
  closeOpenPort();
  try {
    if (process.platform === "win32") {
      await configureWinPort(path, adapter);
    } else {
      await configureUnixPort(path, adapter);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `USB DMX port setup failed: ${message}` };
  }
  try {
    const flags =
      process.platform === "win32"
        ? "r+"
        : fs.constants.O_RDWR | fs.constants.O_NOCTTY | fs.constants.O_NONBLOCK;
    const target = process.platform === "win32" ? `\\\\.\\${path}` : path;
    openFd = fs.openSync(target, flags);
    openPath = path;
    openAdapter = adapter;
    return { ok: true };
  } catch (err) {
    closeOpenPort();
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `USB DMX open failed: ${message}` };
  }
}

export async function sendUsbDmxFrame(opts: {
  path: string;
  adapter: UsbDmxAdapterKind;
  packetBase64: string;
}): Promise<SendResult> {
  const path = (opts.path || "").trim();
  if (!isSafeSerialPath(path)) {
    return { ok: false, error: "Pick a USB DMX serial port" };
  }
  const adapter: UsbDmxAdapterKind = opts.adapter === "open" ? "open" : "pro";
  let bytes: Buffer;
  try {
    bytes = Buffer.from(opts.packetBase64, "base64");
  } catch {
    return { ok: false, error: "Invalid USB DMX packet encoding" };
  }
  if (bytes.length === 0 || bytes.length > MAX_FRAME_BYTES) {
    return { ok: false, error: "Invalid USB DMX frame size" };
  }

  const opened = await ensureOpen(path, adapter);
  if (!opened.ok) return opened;
  if (openFd == null) return { ok: false, error: "USB DMX port is not open" };

  try {
    if (adapter === "open" && process.platform !== "win32") {
      await unixBreak(path, true);
      await sleep(1);
      await unixBreak(path, false);
    }
    fs.writeSync(openFd, bytes);
    return { ok: true };
  } catch (err) {
    closeOpenPort();
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `USB DMX send failed: ${message}` };
  }
}

export function shutdownUsbDmx(): void {
  closeOpenPort();
}
