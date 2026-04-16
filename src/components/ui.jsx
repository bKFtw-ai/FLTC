export function Button({ children, className = "", active, disabled, type = "button", ...props }) {
  return (
    <button
      className={`btn${active ? " btn--active" : ""}${className ? ` ${className}` : ""}`}
      disabled={disabled}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }) {
  return <section className={`card${className ? ` ${className}` : ""}`}>{children}</section>;
}

export function EmptyState({ children }) {
  return <div className="empty-state">{children}</div>;
}

export function Field({ children, label }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function StatusBadge({ tone = "neutral", children }) {
  return <span className={`status status--${tone}`}>{children}</span>;
}
