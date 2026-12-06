import { useMemo, useState } from "react";
import { CATEGORY_LABELS, categoryOf } from "./categories";
import { statusOf, fmtQty } from "./evaluate";
import { expiryLabel, expirySortKey, formatVolume, formatWeight } from "./format";
import { addLink } from "./links";
import { href } from "./router";
import { DOC_ITEMS, DOCS_ID, DOCS_LABEL, EMERGENCY_NUMBERS, SECTION_LABELS, SECTIONS, typeById } from "./standard";
import { useStore } from "./store";
import { Bar, Card, SourceBadge } from "./ui";
import { quantityOf, sectionOf, type Product, type Section } from "./types";

type SortKey = "expiry" | "name" | "weight";

function DocsChecklist() {
  const { docs, setDocs } = useStore();
  const done = DOC_ITEMS.filter((d) => docs[d.id]).length;
  return (
    <div className="stack">
      <Card>
        <h3>
          {DOCS_LABEL} · {done}/{DOC_ITEMS.length}
        </h3>
        <ul className="checklist">
          {DOC_ITEMS.map((d) => (
            <li key={d.id}>
              <label className="check">
                <input type="checkbox" checked={!!docs[d.id]} onChange={(e) => setDocs({ ...docs, [d.id]: e.target.checked })} />
                <span>
                  {d.label}
                  {d.hint && <span className="muted"> — {d.hint}</span>}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h3>Numeri utili</h3>
        <ul className="plain">
          {EMERGENCY_NUMBERS.map(([n, l]) => (
            <li key={n}>
              <strong>{n}</strong> · {l}
            </li>
          ))}
        </ul>
        <p className="muted">Verifica i numeri validi per la tua zona e scrivi qui sotto, nella copia cartacea, quelli personali.</p>
      </Card>
    </div>
  );
}

function ItemRow({ p, onDelete }: { p: Product; onDelete: (p: Product) => void }) {
  const sec = sectionOf(p);
  const exp = expiryLabel(p.expiryDate);
  const q = quantityOf(p);
  let meta: string;
  if (sec === "cibo") {
    const cat = categoryOf(p);
    const size = cat === "acqua" ? formatVolume(p.weightGrams) : formatWeight(p.weightGrams);
    const s = size ? (q > 1 ? `${q} × ${size}` : size) : q > 1 ? `${q} pz` : null;
    meta = [s, CATEGORY_LABELS[cat], p.glutenFree ? "senza glutine" : null].filter(Boolean).join(" · ");
  } else {
    const t = typeById(p.itemType);
    meta = [`${q} ${t?.unit ?? "pz"}`, t?.label].filter(Boolean).join(" · ");
  }
  return (
    <li>
      <div className="info">
        <strong>{p.name}</strong>
        {p.description && <span className="muted">{p.description}</span>}
        <span className={`exp ${exp.cls}`}>{exp.text}</span>
        <span className="muted">{meta}</span>
      </div>
      <div className="actions">
        <a className="edit" role="button" aria-label={`Modifica ${p.name}`} href={href(`modifica/${p.id}`)}>
          ✏️
        </a>
        <button className="danger" aria-label={`Elimina ${p.name}`} onClick={() => onDelete(p)}>
          🗑
        </button>
      </div>
    </li>
  );
}

export default function Dotazione({ section }: { section: string }) {
  const { products, evaluation: ev, deleteProduct } = useStore();
  const [sort, setSort] = useState<SortKey>("expiry");
  const isDocs = section === DOCS_ID;
  const sec: Section = (SECTIONS as string[]).includes(section) ? (section as Section) : "cibo";

  const items = useMemo(() => {
    const list = products.filter((p) => sectionOf(p) === sec);
    list.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "it");
      if (sort === "weight") return (b.weightGrams ?? 0) * quantityOf(b) - (a.weightGrams ?? 0) * quantityOf(a);
      return expirySortKey(a.expiryDate).localeCompare(expirySortKey(b.expiryDate));
    });
    return list;
  }, [products, sec, sort]);

  const result = ev?.sections.find((s) => s.id === sec);

  async function remove(p: Product) {
    if (!confirm(`Eliminare "${p.name}"?`)) return;
    await deleteProduct(p.id);
  }

  return (
    <div className="stack">
      <nav className="chips" aria-label="Sezioni">
        {SECTIONS.map((s) => (
          <a key={s} href={href(`dotazione/${s}`)} className={!isDocs && s === sec ? "on" : ""}>
            {SECTION_LABELS[s]}
          </a>
        ))}
        <a href={href(`dotazione/${DOCS_ID}`)} className={isDocs ? "on" : ""}>
          {DOCS_LABEL}
        </a>
      </nav>

      {isDocs ? (
        <DocsChecklist />
      ) : (
        <>
          {result && result.reqs.length > 0 && (
            <Card>
              <h3>Rispetto al minimo per 72 h</h3>
              <ul className="rows">
                {result.reqs.map((r) => {
                  const st = statusOf(r.pct);
                  return (
                    <li key={r.req.id}>
                      <div className="row-line">
                        <span className="row-label">
                          {r.req.label}
                          {r.req.critical && <span title="Essenziale"> ★</span>} <SourceBadge source={r.req.source} />
                        </span>
                        <span className={`row-pct s-${st}`}>
                          {fmtQty(r.req, r.have)} / {fmtQty(r.req, r.needed)}
                        </span>
                      </div>
                      <Bar pct={r.pct} status={st} />
                      {r.pct < 1 && (
                        <a className="btn-small" href={addLink(r.req)}>
                          Aggiungi
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {sec === "cibo" && (
            <div className="toolbar">
              <label>
                Ordina per
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                  <option value="expiry">Scadenza</option>
                  <option value="name">Nome</option>
                  <option value="weight">Peso</option>
                </select>
              </label>
              <div className="tools">
                <a className="btn secondary" href={href("piano")}>
                  🍽 Piano pasti
                </a>
              </div>
            </div>
          )}

          {items.length === 0 && <p className="empty">Nessun articolo in «{SECTION_LABELS[sec]}».</p>}

          <ul className="list">
            {items.map((p) => (
              <ItemRow key={p.id} p={p} onDelete={remove} />
            ))}
          </ul>

          <div className="fab">
            {sec === "cibo" ? (
              <>
                <a className="btn secondary" href={href("nuovo", { sezione: "cibo", scan: "1" })}>
                  📷 Scansiona
                </a>
                <a className="btn" href={href("nuovo", { sezione: "cibo" })}>
                  ＋ Manuale
                </a>
              </>
            ) : (
              <a className="btn" href={href("nuovo", { sezione: sec })}>
                ＋ Aggiungi
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
}
