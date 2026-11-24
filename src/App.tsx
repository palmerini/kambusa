import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { addProduct, addProducts, deleteProduct, listProducts, updateProduct } from "./db";
import { CATEGORY_LABELS, categoryOf } from "./categories";
import { downloadExcel } from "./export";
import { readImportFile } from "./import";
import PlanView from "./PlanView";
import ProductForm from "./ProductForm";
import { quantityOf, type NewProduct, type Product } from "./types";

type SortKey = "expiry" | "name" | "weight";
type View = { kind: "list" } | { kind: "add"; scan: boolean } | { kind: "edit"; product: Product } | { kind: "plan" };

const DAY = 86_400_000;

function daysLeft(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + "T00:00:00").getTime() - today.getTime()) / DAY);
}

function expiryLabel(iso: string) {
  const d = daysLeft(iso);
  const date = new Date(iso + "T00:00:00").toLocaleDateString("it-IT");
  if (d < 0) return { text: `Scaduto il ${date}`, cls: "expired" };
  if (d === 0) return { text: "Scade oggi", cls: "soon" };
  if (d <= 7) return { text: `Scade tra ${d} g (${date})`, cls: "soon" };
  return { text: `Scade il ${date}`, cls: "" };
}

function formatWeight(g: number | null) {
  if (g == null) return null;
  return g >= 1000 ? `${(g / 1000).toLocaleString("it-IT")} kg` : `${g} g`;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sort, setSort] = useState<SortKey>("expiry");
  const [view, setView] = useState<View>({ kind: "list" });
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    setProducts(await listProducts());
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const sorted = useMemo(() => {
    const copy = [...products];
    copy.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "it");
      if (sort === "weight") return (b.weightGrams ?? 0) * quantityOf(b) - (a.weightGrams ?? 0) * quantityOf(a);
      return a.expiryDate.localeCompare(b.expiryDate);
    });
    return copy;
  }, [products, sort]);

  async function save(p: NewProduct) {
    if (view.kind === "edit") await updateProduct({ ...view.product, ...p });
    else await addProduct(p);
    await refresh();
    setView({ kind: "list" });
  }

  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<{ text: string; errors: string[] } | null>(null);

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permette di riselezionare lo stesso file
    if (!file) return;
    const r = await readImportFile(file, products);
    const parts = [`${r.products.length} da importare`];
    if (r.duplicates) parts.push(`${r.duplicates} già presenti (ignorati)`);
    if (r.errors.length) parts.push(`${r.errors.length} non valide`);
    if (r.products.length === 0) {
      setImportMsg({ text: `Nessun prodotto importato (${parts.slice(1).join(", ") || "file vuoto"}).`, errors: r.errors });
      return;
    }
    if (!confirm(`Importare dal file "${file.name}"?\n${parts.join(", ")}.`)) return;
    await addProducts(r.products);
    await refresh();
    setImportMsg({ text: `Importati ${r.products.length} prodotti.${r.duplicates ? ` ${r.duplicates} già presenti ignorati.` : ""}`, errors: r.errors });
  }

  async function remove(p: Product) {
    if (!confirm(`Eliminare "${p.name}" dalla kambusa?`)) return;
    await deleteProduct(p.id);
    await refresh();
  }

  return (
    <div className="app">
      <header>
        <h1>⚓ Kambusa</h1>
        {view.kind === "list" && <span className="muted">{products.length} prodotti</span>}
      </header>

      {view.kind === "plan" ? (
        <PlanView products={products} onBack={() => setView({ kind: "list" })} />
      ) : view.kind === "add" || view.kind === "edit" ? (
        <ProductForm
          key={view.kind === "edit" ? view.product.id : "new"}
          initial={view.kind === "edit" ? view.product : undefined}
          startWithScan={view.kind === "add" && view.scan}
          onSave={save}
          onCancel={() => setView({ kind: "list" })}
        />
      ) : (
        <>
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
              <button className="secondary" disabled={!products.length} onClick={() => setView({ kind: "plan" })}>
                🍽 Piano utilizzo
              </button>
              <button className="secondary" disabled={!products.length} onClick={() => downloadExcel(products)}>
                ⬇ Excel
              </button>
              <button className="secondary" onClick={() => fileRef.current?.click()}>
                ⬆ Importa
              </button>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleImport}
              />
            </div>
          </div>

          {importMsg && (
            <div className="warning">
              <p style={{ margin: 0 }}>
                {importMsg.text}{" "}
                <button className="link" onClick={() => setImportMsg(null)}>
                  chiudi
                </button>
              </p>
              {importMsg.errors.length > 0 && (
                <ul>
                  {importMsg.errors.slice(0, 5).map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                  {importMsg.errors.length > 5 && <li>… e altre {importMsg.errors.length - 5}</li>}
                </ul>
              )}
            </div>
          )}

          {loaded && sorted.length === 0 && (
            <p className="empty">La kambusa è vuota. Aggiungi il primo prodotto!</p>
          )}

          <ul className="list">
            {sorted.map((p) => {
              const exp = expiryLabel(p.expiryDate);
              const q = quantityOf(p);
              const w = formatWeight(p.weightGrams);
              const size = w ? (q > 1 ? `${q} × ${w}` : w) : q > 1 ? `${q} pz` : null;
              return (
                <li key={p.id}>
                  <div className="info">
                    <strong>{p.name}</strong>
                    {p.description && <span className="muted">{p.description}</span>}
                    <span className={`exp ${exp.cls}`}>{exp.text}</span>
                    <span className="muted">
                      {[size, CATEGORY_LABELS[categoryOf(p)]].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <div className="actions">
                    <button
                      className="edit"
                      aria-label={`Modifica ${p.name}`}
                      onClick={() => setView({ kind: "edit", product: p })}
                    >
                      ✏️
                    </button>
                    <button
                      className="danger"
                      aria-label={`Elimina ${p.name}`}
                      onClick={() => remove(p)}
                    >
                      🗑
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="fab">
            <button className="secondary" onClick={() => setView({ kind: "add", scan: true })}>
              📷 Scansiona
            </button>
            <button onClick={() => setView({ kind: "add", scan: false })}>＋ Manuale</button>
          </div>
        </>
      )}
    </div>
  );
}
