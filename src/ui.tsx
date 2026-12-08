import { useEffect, useState, type ReactNode } from "react";
import type { Status } from "./evaluate";
import { SOURCE_LABELS, type SourceKind } from "./standard";

/** Indicatore circolare della percentuale di dotazione (pensato per il riquadro scuro della Home). */
export function Gauge({ pct, status, label }: { pct: number; status: Status; label: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const shown = Math.round(pct * 100);
  return (
    <div className={`gauge h-${status}`} role="img" aria-label={`${label}: ${shown}%`}>
      <svg viewBox="0 0 120 120" width="128" height="128" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="gauge-bg" />
        <circle
          cx="60" cy="60" r={r}
          className="gauge-fg"
          strokeDasharray={`${c * Math.min(1, pct)} ${c}`} opacity={pct > 0 ? 1 : 0}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="gauge-text" aria-hidden="true">
        <strong>{shown}%</strong>
        <span>di 72 ore</span>
      </div>
    </div>
  );
}

export function Bar({ pct, status }: { pct: number; status: Status }) {
  return (
    <div className={`bar s-${status}`} aria-hidden>
      <div style={{ width: `${Math.round(Math.min(1, pct) * 100)}%` }} />
    </div>
  );
}

/**
 * Campo numerico per il telefono: il testo resta libero mentre si digita (anche vuoto),
 * il valore valido viene comunicato subito, e normalizzato quando si esce dal campo.
 */
export function NumInput({
  value, onChange, min = 0, max = 999, decimal = false, id, label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  decimal?: boolean;
  id?: string;
  label?: string;
}) {
  const [text, setText] = useState(String(value).replace(".", ","));
  useEffect(() => {
    // se il valore cambia dall'esterno (es. ripristino) si riallinea il testo
    const parsed = parseFloat(text.replace(",", "."));
    if (parsed !== value) setText(String(value).replace(".", ","));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      id={id}
      aria-label={label}
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      pattern={decimal ? "[0-9]*[.,]?[0-9]*" : "[0-9]*"}
      value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value.replace(decimal ? /[^\d.,]/g : /\D/g, "");
        setText(t);
        const n = parseFloat(t.replace(",", "."));
        if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
      }}
      onBlur={() => setText(String(value).replace(".", ","))}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

/** Piccola etichetta che dice da dove viene un requisito dello standard. */
export function SourceBadge({ source }: { source: SourceKind }) {
  return (
    <span className={`src src-${source}`} title={SOURCE_LABELS[source]}>
      {SOURCE_LABELS[source]}
    </span>
  );
}
