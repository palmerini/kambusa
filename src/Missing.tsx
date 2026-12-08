import { addLink } from "./links";
import { expiryLabel } from "./format";
import { missingText } from "./Home";
import { Icon } from "./icons";
import { href } from "./router";
import { SECTION_LABELS, DOCS_ID, DOC_ITEMS } from "./standard";
import { useStore } from "./store";
import { SourceBadge } from "./ui";
import { sectionOf } from "./types";

export default function Missing() {
  const { evaluation: ev, docs } = useStore();
  if (!ev) return null;
  const docsLeft = DOC_ITEMS.filter((d) => !docs[d.id]);

  return (
    <div className="stack">
      <p className="muted" style={{ margin: "-12px 0 0", fontSize: "0.9375rem" }}>
        Come migliorare la dotazione, in ordine di importanza.
      </p>

      <div className="counts">
        <div className="count">
          <strong>{ev.missing.length}</strong>
          <span>da aggiungere</span>
        </div>
        <div className={`count${ev.expired.length ? " bad" : ""}`}>
          <strong>{ev.expired.length}</strong>
          <span>da sostituire</span>
        </div>
        <div className={`count${docsLeft.length ? " warn" : ""}`}>
          <strong>{docsLeft.length}</strong>
          <span>documenti</span>
        </div>
      </div>

      {ev.missing.length === 0 && docsLeft.length === 0 && ev.expired.length === 0 ? (
        <p className="ok-note">
          <Icon name="check" size={18} stroke={2.4} /> La dotazione soddisfa il minimo per 72 ore. Continua a controllare le scadenze.
        </p>
      ) : null}

      {ev.missing.length > 0 && (
        <section className="stack" style={{ gap: 10 }}>
          <div className="sec-head">
            <h2>Da aggiungere</h2>
            <span className="muted">★ = essenziale</span>
          </div>
          <ol className="todo">
            {ev.missing.map((r, i) => {
              const t = missingText(r);
              return (
                <li key={r.req.id}>
                  <span className={`num${r.req.critical ? " crit" : ""}`} aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="mi-text">
                    <strong>
                      {r.req.critical && <span aria-label="essenziale">★ </span>}
                      {t.title}
                    </strong>
                    <span>{t.sub}.</span>
                    <span>
                      {SECTION_LABELS[r.req.section]} — {r.req.hint}
                      {r.expiring > 0 && " Parte di ciò che hai scade presto."}
                    </span>
                    <SourceBadge source={r.req.source} />
                  </span>
                  <a className={`add-round${r.req.critical ? "" : " soft"}`} href={addLink(r.req)} aria-label={`Aggiungi: ${r.req.label}`}>
                    <Icon name="plus" size={20} stroke={2.4} />
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {ev.expired.length > 0 && (
        <section className="card">
          <h2 className="card-title">Da sostituire: scaduti ({ev.expired.length})</h2>
          <p className="muted">Gli articoli scaduti non contano nella valutazione.</p>
          <ul className="dated">
            {ev.expired.map((p) => (
              <li key={p.id}>
                <a href={href(`modifica/${p.id}`)}>
                  {p.name}
                  <span className="sub">{SECTION_LABELS[sectionOf(p)]}</span>
                </a>
                <span className="pill expired">{expiryLabel(p.expiryDate).text.replace("Scaduto il ", "dal ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ev.expiring.length > 0 && (
        <section className="card">
          <h2 className="card-title">In scadenza entro 90 giorni ({ev.expiring.length})</h2>
          <ul className="dated">
            {ev.expiring.map((p) => (
              <li key={p.id}>
                <a href={href(`modifica/${p.id}`)}>{p.name}</a>
                <span className="pill soon">{expiryLabel(p.expiryDate).text.replace("Scade ", "")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {docsLeft.length > 0 && (
        <section className="card dark">
          <h2 className="card-title">Documenti e contatti</h2>
          <p className="muted">
            {docsLeft.length} {docsLeft.length === 1 ? "cosa da fare" : "cose da fare"} nella checklist
          </p>
          <ul className="plain" style={{ marginBottom: 16 }}>
            {docsLeft.map((d) => (
              <li key={d.id}>{d.label}</li>
            ))}
          </ul>
          <a className="btn" href={href(`dotazione/${DOCS_ID}`)} style={{ color: "var(--on-accent)" }}>
            Apri la checklist
          </a>
        </section>
      )}
    </div>
  );
}
