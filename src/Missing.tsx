import { addLink } from "./links";
import { suggestion } from "./evaluate";
import { expiryLabel } from "./format";
import { href } from "./router";
import { SECTION_LABELS, DOCS_ID, DOC_ITEMS } from "./standard";
import { useStore } from "./store";
import { Card, SourceBadge } from "./ui";
import { sectionOf } from "./types";

export default function Missing() {
  const { evaluation: ev, docs } = useStore();
  if (!ev) return null;
  const docsLeft = DOC_ITEMS.filter((d) => !docs[d.id]);

  return (
    <div className="stack">
      <h2>Come migliorare la dotazione</h2>

      {ev.missing.length === 0 && docsLeft.length === 0 && ev.expired.length === 0 ? (
        <Card>
          <p>✅ La dotazione soddisfa il minimo per 72 ore. Continua a controllare le scadenze.</p>
        </Card>
      ) : null}

      {ev.missing.length > 0 && (
        <Card>
          <h3>Da aggiungere ({ev.missing.length})</h3>
          <p className="muted">In ordine di importanza. ★ = essenziale.</p>
          <ul className="missing">
            {ev.missing.map((r) => (
              <li key={r.req.id}>
                <div>
                  <span>
                    {r.req.critical && "★ "}
                    {suggestion(r)}
                  </span>
                  <div className="muted">
                    {SECTION_LABELS[r.req.section]} — {r.req.hint}{" "}<SourceBadge source={r.req.source} />
                    {r.expiring > 0 && " Parte di ciò che hai scade presto."}
                  </div>
                </div>
                <a className="btn-small" href={addLink(r.req)}>
                  Aggiungi
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {ev.expired.length > 0 && (
        <Card>
          <h3>Da sostituire: scaduti ({ev.expired.length})</h3>
          <p className="muted">Gli articoli scaduti non contano nella valutazione.</p>
          <ul className="plain">
            {ev.expired.map((p) => (
              <li key={p.id}>
                <a href={href(`modifica/${p.id}`)}>{p.name}</a>{" "}
                <span className="muted">
                  · {SECTION_LABELS[sectionOf(p)]} · {expiryLabel(p.expiryDate).text}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {ev.expiring.length > 0 && (
        <Card>
          <h3>In scadenza entro 90 giorni ({ev.expiring.length})</h3>
          <ul className="plain">
            {ev.expiring.map((p) => (
              <li key={p.id}>
                <a href={href(`modifica/${p.id}`)}>{p.name}</a>{" "}
                <span className="muted">· {expiryLabel(p.expiryDate).text}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {docsLeft.length > 0 && (
        <Card>
          <h3>Documenti e contatti ({docsLeft.length} da fare)</h3>
          <ul className="plain">
            {docsLeft.map((d) => (
              <li key={d.id}>{d.label}</li>
            ))}
          </ul>
          <a className="btn-small" href={href(`dotazione/${DOCS_ID}`)}>
            Apri la checklist
          </a>
        </Card>
      )}
    </div>
  );
}
