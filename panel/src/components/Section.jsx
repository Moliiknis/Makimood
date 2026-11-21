import { useState } from "react";

export default function Section({ title, children, defaultOpen = true, onReset, dirty }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`section${open ? " open" : ""}`}>
      <header>
        <button className="section-toggle" onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 8 8" className="chev" aria-hidden="true"><path d="M1 0l6 4-6 4z" /></svg>
          {title}
          {dirty && <span className="dot" />}
        </button>
        {onReset && dirty && (
          <button className="link" onClick={onReset}>reset</button>
        )}
      </header>
      <div className="section-body">
        <div className="section-inner">{children}</div>
      </div>
    </section>
  );
}
