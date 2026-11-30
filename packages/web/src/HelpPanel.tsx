import {
  HELP_SECTIONS,
  helpSectionById,
  type HelpSectionId,
} from "./helpContent";

type Props = {
  open: boolean;
  sectionId: HelpSectionId;
  onSectionChange: (id: HelpSectionId) => void;
  onClose: () => void;
  onOpenShortcuts: () => void;
};

export function HelpPanel({
  open,
  sectionId,
  onSectionChange,
  onClose,
  onOpenShortcuts,
}: Props) {
  if (!open) return null;
  const section = helpSectionById(sectionId);

  return (
    <div
      id="help-docs-panel"
      className="help-docs-panel"
      role="dialog"
      aria-label="ShowCueDesigner Help"
      aria-modal="false"
      data-testid="help-docs-panel"
    >
      <div className="help-docs-header">
        <h2>Help</h2>
        <button
          type="button"
          className="help-docs-close"
          title="Close Help"
          aria-label="Close Help"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <div className="help-docs-body">
        <nav className="help-docs-nav" aria-label="Help topics">
          {HELP_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`help-docs-nav-item${s.id === sectionId ? " active" : ""}`}
              aria-current={s.id === sectionId ? "page" : undefined}
              data-testid={`help-nav-${s.id}`}
              onClick={() => onSectionChange(s.id)}
            >
              {s.title}
            </button>
          ))}
        </nav>
        <article className="help-docs-content" data-testid="help-docs-content">
          <h3>{section.title}</h3>
          {section.paragraphs.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}
          {section.bullets && section.bullets.length > 0 ? (
            <ul>
              {section.bullets.map((b) => (
                <li key={b.slice(0, 64)}>{b}</li>
              ))}
            </ul>
          ) : null}
          {sectionId === "shortcuts" || sectionId === "overview" ? (
            <button
              type="button"
              className="help-docs-link-btn"
              onClick={onOpenShortcuts}
            >
              Open Keyboard Shortcuts…
            </button>
          ) : null}
          {sectionId === "alpha" ? (
            <p className="help-docs-footnote">
              Repo docs: <code>ALPHA.md</code> ·{" "}
              <code>docs/alpha-testing.md</code>
            </p>
          ) : null}
        </article>
      </div>
    </div>
  );
}
