import { fmtQty, STATUS_LABEL, suggestion } from "./evaluate";
import { Icon } from "./icons";
import { formatVolume, formatWeight } from "./format";
import { back } from "./router";
import { DOC_ITEMS, EMERGENCY_NUMBERS, SECTION_LABELS, SECTIONS, typeById } from "./standard";
import { useStore } from "./store";
import { quantityOf, sectionOf } from "./types";

/** Foglio riepilogativo da stampare (#/stampa). */
export default function PrintView() {
  const { profile, evaluation: ev, products, docs, today } = useStore();
  if (!profile || !ev) return null;
  const date = new Date(today + "T00:00:00").toLocaleDateString("it-IT");
  const fmtDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("it-IT");

  return (
    <main className="app print-page">
      <div className="row no-print">
        <button className="secondary" onClick={back}><Icon name="back" size={18} /> Indietro</button>
        <button onClick={() => window.print()}><Icon name="print" size={18} /> Stampa</button>
      </div>
      <h1>Dotazione di emergenza 72 ore</h1>
      <p>
        Aggiornata al {date} · {profile.persone} {profile.persone === 1 ? "persona" : "persone"}
        {profile.neonati > 0 && `, ${profile.neonati} neonati`}
        {profile.anziani > 0 && `, ${profile.anziani} anziani`}
        {profile.celiaci > 0 && `, ${profile.celiaci} celiaci`}
        {profile.animali > 0 && `, ${profile.animali} animali`}
      </p>
      <p>
        <strong>Valutazione: {Math.round(ev.total * 100)}% — {STATUS_LABEL[ev.status]}</strong>
      </p>

      <h2>Cosa manca</h2>
      {ev.missing.length === 0 ? <p>Niente: il minimo è coperto.</p> : (
        <ul>{ev.missing.map((r) => <li key={r.req.id}>{r.req.critical ? "★ " : ""}{suggestion(r)}</li>)}</ul>
      )}
      {ev.expired.length > 0 && (
        <>
          <h2>Scaduti da sostituire</h2>
          <ul>{ev.expired.map((p) => <li key={p.id}>{p.name} — {fmtDate(p.expiryDate)}</li>)}</ul>
        </>
      )}

      <h2>Inventario</h2>
      {SECTIONS.map((s) => {
        const items = products.filter((p) => sectionOf(p) === s);
        if (!items.length) return null;
        return (
          <section key={s} className="print-sec">
            <h3>{SECTION_LABELS[s]}</h3>
            <table>
              <thead><tr><th>Articolo</th><th>Q.tà</th><th>Formato</th><th>Scadenza</th></tr></thead>
              <tbody>
                {[...items].sort((a, b) => (a.expiryDate || "9999").localeCompare(b.expiryDate || "9999")).map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}{s !== "cibo" && typeById(p.itemType) ? <span className="muted"> ({typeById(p.itemType)!.label})</span> : null}</td>
                    <td>{quantityOf(p)}</td>
                    <td>{p.weightGrams != null ? (p.category === "acqua" ? formatVolume(p.weightGrams) : formatWeight(p.weightGrams)) : ""}</td>
                    <td>{p.expiryDate ? fmtDate(p.expiryDate) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}

      <h2>Requisiti</h2>
      <table>
        <thead><tr><th>Requisito</th><th>Servono</th><th>Hai</th></tr></thead>
        <tbody>
          {ev.sections.flatMap((s) => s.reqs).map((r) => (
            <tr key={r.req.id}><td>{r.req.label}</td><td>{fmtQty(r.req, r.needed)}</td><td>{fmtQty(r.req, r.have)}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Documenti e contanti</h2>
      <ul className="plain">{DOC_ITEMS.map((d) => <li key={d.id}>{docs[d.id] ? "☑" : "☐"} {d.label}</li>)}</ul>

      <h2>Numeri utili</h2>
      <ul className="plain">{EMERGENCY_NUMBERS.map(([n, l]) => <li key={n}><strong>{n}</strong> — {l}</li>)}</ul>

      <p className="muted">
        Valutazione indicativa. Fonti: Protezione Civile («Sai come prepararti a un'emergenza?», vademecum «Protezione civile
        in famiglia») e linee guida della Commissione europea sulle 72 ore di autosufficienza. Le quantità, tranne l'acqua,
        sono stime.
      </p>

      <h2>Contatti personali</h2>
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="write-line" />)}
    </main>
  );
}
