import { useMemo } from "react";
import { LOOKS, lookOnly, render } from "../engine.js";

function thumbUrl(source, state) {
  const dst = new ImageData(source.width, source.height);
  render(source, dst, state);
  const c = document.createElement("canvas");
  c.width = source.width;
  c.height = source.height;
  c.getContext("2d").putImageData(dst, 0, 0);
  return c.toDataURL("image/jpeg", 0.85);
}

export default function LookLibrary({ thumbSource, current, saved, query, onPick, onPickSaved, onSave, onDelete }) {
  const builtinThumbs = useMemo(
    () => (thumbSource ? LOOKS.map((_, i) => thumbUrl(thumbSource, lookOnly(i))) : []),
    [thumbSource],
  );
  const savedThumbs = useMemo(
    () => (thumbSource ? saved.map((s) => thumbUrl(thumbSource, s.state)) : []),
    [thumbSource, saved],
  );

  const q = query.trim().toLowerCase();
  const match = (...texts) => !q || texts.some((t) => t.toLowerCase().includes(q));

  return (
    <aside className="library">
      <div className="lib-group">Встроенные</div>
      <div className="lib-grid">
        {LOOKS.map((look, i) => match(look.name, look.mood) && (
          <button key={look.name} className={`card${current.look === i + 1 ? " active" : ""}`}
                  onClick={() => onPick(i)} style={{ animationDelay: `${i * 25}ms` }}>
            <div className="thumb">
              {builtinThumbs[i] ? <img src={builtinThumbs[i]} alt="" /> : <div className="shimmer" />}
            </div>
            <div className="card-name">{look.name}</div>
            <div className="card-mood">{look.mood}</div>
          </button>
        ))}
      </div>

      <div className="lib-group">
        Мои
        <button className="link" onClick={onSave} title="Сохранить текущие настройки как лук">+ сохранить</button>
      </div>
      <div className="lib-grid">
        {saved.length === 0 && <div className="lib-empty">Настройте кадр и нажмите «+ сохранить»</div>}
        {saved.map((s, i) => match(s.name) && (
          <button key={s.id} className="card" onClick={() => onPickSaved(s)}>
            <div className="thumb">
              {savedThumbs[i] ? <img src={savedThumbs[i]} alt="" /> : <div className="shimmer" />}
              <span className="card-del" role="button" title="Удалить"
                    onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}>×</span>
            </div>
            <div className="card-name">{s.name}</div>
          </button>
        ))}
      </div>
    </aside>
  );
}
