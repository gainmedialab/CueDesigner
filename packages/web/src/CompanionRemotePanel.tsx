/**
 * Window → Companion Remote… — start / stop the transport-only OSC listener,
 * its state and last command, and Companion setup steps (D5).
 */
import {
  COMPANION_REMOTE_COMMANDS,
  COMPANION_REMOTE_WEB,
} from "@cuedesigner/core";
import type { CompanionRemotePrefs } from "./companionRemotePrefs";
import { DraftInput } from "./DraftInput";

export type CompanionRemoteLine = { at: number; text: string };

export interface CompanionRemotePanelProps {
  desktop: boolean;
  prefs: CompanionRemotePrefs;
  listening: boolean;
  error: string | null;
  lastCommand: CompanionRemoteLine | null;
  lastIgnored: CompanionRemoteLine | null;
  onPrefsChange: (patch: Partial<CompanionRemotePrefs>) => void;
  onStart: () => void;
  onStop: () => void;
  onClose: () => void;
}

function line({ at, text }: CompanionRemoteLine): string {
  return `${new Date(at).toLocaleTimeString([], { hour12: false })} ${text}`;
}

export function CompanionRemotePanel({
  desktop,
  prefs,
  listening,
  error,
  lastCommand,
  lastIgnored,
  onPrefsChange,
  onStart,
  onStop,
  onClose,
}: CompanionRemotePanelProps) {
  const network = prefs.scope === "network";
  const locked = !desktop || listening;

  return (
    <div
      id="companion-remote-panel"
      className="midi-io-panel"
      role="dialog"
      aria-label="Companion Remote"
      aria-modal="false"
      data-testid="companion-remote-panel"
    >
      <div className="timecode-panel-header">
        <h2>Companion Remote</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close Companion Remote"
          aria-label="Close Companion Remote"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="midi-io-web-note" data-testid="companion-remote-web-note">
          {COMPANION_REMOTE_WEB}.
        </p>
      ) : null}

      <p className="midi-io-lead">
        Bitfocus Companion buttons play, stop and change songs here. They cannot
        place, edit, arm or disarm cues.
      </p>

      <section className="midi-io-targets">
        <div className="companion-remote-state">
          <span
            role="status"
            className={`sync-status osc-status${listening ? " osc-listening" : ""}`}
            data-testid="companion-remote-state"
          >
            <span className="sync-lock-dot" aria-hidden />
            {!desktop
              ? "Desktop only"
              : !listening
                ? "Off"
                : network
                  ? `Listening on UDP ${prefs.port}, from ${prefs.allowedIp} only`
                  : `Listening on UDP ${prefs.port}, from this computer only`}
          </span>
          <button
            type="button"
            className={listening ? undefined : "primary"}
            disabled={!desktop}
            data-testid="companion-remote-toggle"
            onClick={listening ? onStop : onStart}
          >
            {listening ? "Stop Listening" : "Start Listening"}
          </button>
        </div>
        {error ? (
          <p
            role="alert"
            className="midi-io-issue"
            data-testid="companion-remote-error"
          >
            {error}
          </p>
        ) : null}
        <div className="companion-remote-settings">
          <label className="audio-io-field">
            Companion runs on
            <select
              value={prefs.scope}
              disabled={locked}
              data-testid="companion-remote-scope"
              onChange={(e) =>
                onPrefsChange({
                  scope: e.target.value === "network" ? "network" : "local",
                })
              }
            >
              <option value="local">This computer</option>
              <option value="network">Another computer</option>
            </select>
          </label>
          {network ? (
            <label className="audio-io-field">
              Its IP address
              <DraftInput
                value={prefs.allowedIp}
                disabled={locked}
                data-testid="companion-remote-ip"
                onCommit={(v) => onPrefsChange({ allowedIp: v.trim() })}
              />
            </label>
          ) : null}
          <label className="audio-io-field companion-remote-port">
            Port
            <DraftInput
              inputMode="numeric"
              value={String(prefs.port)}
              disabled={locked}
              data-testid="companion-remote-port"
              onCommit={(v) => {
                const port = Number(v);
                if (Number.isInteger(port) && port >= 1 && port <= 65535) {
                  onPrefsChange({ port });
                }
              }}
            />
          </label>
        </div>
        {network ? (
          <p className="midi-io-lead" data-testid="companion-remote-network-note">
            Starting opens this port on every network this computer is connected
            to. Messages from other addresses are ignored, but OSC has no
            password and an address can be faked. Use a trusted show network.
          </p>
        ) : null}
        <p className="midi-io-lead">
          Saved on this computer, not in the project. Listening is always off
          when the app opens.
        </p>
        {desktop ? (
          <p className="midi-io-lead" data-testid="companion-remote-last">
            Last command: {lastCommand ? line(lastCommand) : "none yet"}
          </p>
        ) : null}
        {lastIgnored ? (
          <p className="midi-io-lead" data-testid="companion-remote-ignored">
            Last ignored: {line(lastIgnored)}
          </p>
        ) : null}
      </section>

      <section className="midi-io-targets">
        <h3>Set up Companion</h3>
        <ol className="companion-remote-steps">
          <li>
            In Companion, open Connections and add <b>Generic: OSC</b>.
          </li>
          <li>
            Set Target Hostname or IP to{" "}
            {network ? "this computer’s IP address" : <code>127.0.0.1</code>},
            Target Port to <code>{prefs.port}</code> and Protocol to UDP.
          </li>
          <li>
            On a button, add the press action{" "}
            <b>Send message without arguments</b> and set OSC Path to one of these:
          </li>
        </ol>
        <dl className="companion-remote-commands">
          {COMPANION_REMOTE_COMMANDS.map((c) => (
            <div key={c.id}>
              <dt>{c.label}</dt>
              <dd>
                <code>{c.address}</code>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="midi-io-lead">
        Play runs the same playback as the Play button, so armed cues send and
        disarmed cues, departments with OSC off and Dry-run stay as you set them.
        Commands also work in Show Mode. While Export is open, only Pause and
        Stop work. While Sync follows timecode, only the song commands work.
      </p>
      <p className="midi-io-lead">
        The Companion chip is a separate listener that can also place cues.
      </p>
    </div>
  );
}
