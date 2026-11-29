import { useEffect, useRef, useState } from "react";
import {
  SHORTCUT_ACTION_LABELS,
  SHORTCUT_ACTION_ORDER,
  assignShortcutBinding,
  formatBindingLabel,
  keyBindingFromEvent,
  type ShortcutAction,
  type ShortcutBindings,
} from "./shortcuts";

export interface ShortcutSettingsProps {
  open: boolean;
  bindings: ShortcutBindings;
  onChange: (next: ShortcutBindings) => void;
  onReset: () => void;
  onClose: () => void;
}

/**
 * Progressive-disclosure Customize panel (Apple HIG): list of actions with
 * click-to-capture rebind, conflict swap, and Reset to Defaults.
 */
export function ShortcutSettings({
  open,
  bindings,
  onChange,
  onReset,
  onClose,
}: ShortcutSettingsProps) {
  const [listening, setListening] = useState<ShortcutAction | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) setListening(null);
  }, [open]);

  useEffect(() => {
    if (!open || !listening) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape" || e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setListening(null);
        return;
      }
      const binding = keyBindingFromEvent(e);
      if (!binding) return;
      e.preventDefault();
      e.stopPropagation();
      onChange(assignShortcutBinding(bindings, listening, binding));
      setListening(null);
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [open, listening, bindings, onChange]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className="shortcut-settings"
      role="dialog"
      aria-label="Customize keyboard shortcuts"
    >
      <div className="shortcut-settings-header">
        <div className="shortcut-settings-title">Customize shortcuts</div>
        <button
          type="button"
          className="shortcut-settings-close"
          title="Close"
          aria-label="Close customize shortcuts"
          onClick={onClose}
        >
          Done
        </button>
      </div>
      <p className="shortcut-settings-blurb">
        Click a key, then press a new one. Conflicting keys swap. Esc cancels
        capture. ⌘/Ctrl chords stay with the File / Edit menus.
      </p>
      <ul className="shortcut-settings-list">
        {SHORTCUT_ACTION_ORDER.map((action) => {
          const label = formatBindingLabel(bindings[action]);
          const isListening = listening === action;
          return (
            <li key={action} className="shortcut-settings-row">
              <span className="shortcut-settings-action">
                {SHORTCUT_ACTION_LABELS[action]}
                {action === "placeCue" ? (
                  <span className="shortcut-settings-note">
                    {" "}
                    · Alt+{label} free
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                className={`shortcut-settings-bind${isListening ? " listening" : ""}`}
                aria-label={`Rebind ${SHORTCUT_ACTION_LABELS[action]} (currently ${label})`}
                onClick={() =>
                  setListening((prev) => (prev === action ? null : action))
                }
              >
                {isListening ? "Press key…" : <kbd>{label}</kbd>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="shortcut-settings-footer">
        <button
          type="button"
          className="shortcut-settings-reset"
          onClick={() => {
            setListening(null);
            onReset();
          }}
        >
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}
