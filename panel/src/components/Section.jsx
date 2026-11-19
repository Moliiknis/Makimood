import { useState } from "react";

export default function Section({ title, children, defaultOpen = true, onReset, dirty }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`section${open ? " open" : ""}`}>
      <header>
        <button className="section-toggle" onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 12 12" className="chev"><path d="M4 2.5 7.5 6 4 9.5" /></svg>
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
