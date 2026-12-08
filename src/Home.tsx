import { Bar, Gauge } from "./ui";
import { fmtNum, fmtQty, STATUS_LABEL, statusOf, type ReqResult, type Status } from "./evaluate";
import { Icon } from "./icons";
import { addLink } from "./links";
import { href } from "./router";
import { useStore } from "./store";
import { DOCS_ID } from "./standard";

const BACKUP_DAYS = 30;
const sectionHref = (id: string) => href(`dotazione/${id}`);
const SHORT: Record<Status, string> = { ok: "adeguata", good: "quasi", warn: "da migliorare", bad: "insufficiente" };
const fmtDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("it-IT");

/** Titolo e riga di dettaglio di un requisito mancante. */
function missingText(r: ReqResult): { title: string; sub: string } {
  const { req } = r;
  if (req.measure === "acqua") {
    return { title: `Acqua: mancano ${fmtQty(req, r.missing)}`, sub: `Servono ${fmtQty(req, r.needed)}, ne hai ${fmtQty(req, r.have)}` };
  }
  if (req.measure === "count") {
    return { title: `${req.label}: mancano ${fmtQty(req, r.missing)}`, sub: `Servono ${fmtQty(req, r.needed)}, ne hai ${fmtQty(req, r.have)}` };
  }
  const kg = r.missing / 3.5 / 1000; // ~350 kcal/100 g
  return {
    title: req.label,
    sub: `Mancano circa ${fmtQty(req, r.missing)} (≈ ${fmtNum(Math.round(kg * 10) / 10)} kg di cibo secco o scatolame)`,
  };
}
export { missingText };

export default function Home() {
  const { evaluation: ev, profile, products, removeExample, backup, snoozeBackup, today } = useStore();
  if (!ev || !profile) return null;
  const top = ev.missing.slice(0, 3);
  const daysSince = (iso: string) => Math.round((Date.parse(today) - Date.parse(iso)) / 86_400_000);
  const real = products.filter((p) => !p.demo).length;
  const backupDue =
    real > 0 &&
    (!backup.lastBackup || daysSince(backup.lastBackup) >= BACKUP_DAYS) &&
    (!backup.snoozeUntil || backup.snoozeUntil <= today);
  const people = `${profile.persone} ${profile.persone === 1 ? "persona" : "persone"}`;
  const critical = ev.missing.filter((r) => r.req.critical).map((r) => r.req.label.toLowerCase());

  return (
    <div className="stack">
      {products.some((p) => p.demo) && (
        <div className="warning demo-banner">
          <p style={{ margin: 0 }}>
            Stai vedendo un <strong>kit di esempio</strong>: gli articoli con «(esempio)» non sono tuoi.
          </p>
          <button
            className="secondary"
            onClick={() => confirm("Rimuovere tutti gli articoli di esempio?") && removeExample()}
          >
            Rimuovi l'esempio e inizia
          </button>
        </div>
      )}
      {backupDue && (
        <div className="warning demo-banner">
          <p style={{ margin: 0 }}>
            {backup.lastBackup ? `L'ultima copia di sicurezza risale a più di ${BACKUP_DAYS} giorni fa.` : "Non hai ancora una copia di sicurezza."}{" "}
            I dati sono solo su questo dispositivo: se si cancellano, si perdono.
          </p>
          <div className="row">
            <a className="btn" href={href("impostazioni")}>
              <Icon name="download" size={20} /> Scarica la copia
            </a>
            <button className="secondary" onClick={snoozeBackup}>
              Più tardi
            </button>
          </div>
        </div>
      )}

      <section className="hero" aria-label="Valutazione della dotazione">
        <div className="hero-top">
          <Gauge pct={ev.total} status={ev.status} label={STATUS_LABEL[ev.status]} />
          <div className="hero-text">
            <span className={`status-pill h-${ev.status}`}>{STATUS_LABEL[ev.status]}</span>
            <h2>La tua dotazione per 72 ore</h2>
            <span className="meta">
              {people}
              {profile.neonati > 0 && ` · ${profile.neonati} neonat${profile.neonati === 1 ? "o" : "i"}`}
              {profile.anziani > 0 && ` · ${profile.anziani} anzian${profile.anziani === 1 ? "o" : "i"}`}
              {profile.animali > 0 && ` · ${profile.animali} animal${profile.animali === 1 ? "e" : "i"}`}
              {profile.celiaci > 0 && ` · ${profile.celiaci} celiac${profile.celiaci === 1 ? "o" : "i"}`}
              {" · "}
              <a href={href("impostazioni")}>modifica</a>
            </span>
          </div>
        </div>
        <div className="hero-stats">
          <a className="stat" href={href("manca")}>
            <strong>{ev.missing.length}</strong>
            <span>da aggiungere</span>
          </a>
          <a className={`stat${ev.expired.length ? " bad" : ""}`} href={href("manca")}>
            <strong>{ev.expired.length}</strong>
            <span>{ev.expired.length === 1 ? "scaduto" : "scaduti"}</span>
          </a>
          <a className="stat" href={href("manca")}>
            <strong>{ev.expiring.length}</strong>
            <span>in scadenza</span>
          </a>
        </div>
        {ev.criticalGap && (
          <a className="hero-alert" href={href("manca")}>
            <Icon name="alert" size={22} stroke={2.2} />
            <span>
              Mancano elementi essenziali{critical.length ? `: ${critical.slice(0, 2).join(" e ")}` : ""}
            </span>
            <Icon name="chevron" size={20} stroke={2.2} />
          </a>
        )}
      </section>

      <section className="stack" style={{ gap: 14 }}>
        <div className="sec-head">
          <h2>Per sezione</h2>
          <a href={href("dotazione/cibo")}>Apri dotazione</a>
        </div>
        <div className="tiles">
          {ev.sections.map((s) => {
            const status = statusOf(s.pct);
            const isDocs = s.id === DOCS_ID;
            const pct = Math.round(s.pct * 100);
            return (
              <a key={s.id} className="tile" href={sectionHref(s.id)}>
                <span className={`ticon t-${s.id}`}>
                  <Icon name={s.id} />
                </span>
                <span className="tile-label">{s.label}</span>
                <span className="tile-foot">
                  <span className={`tile-pct s-${status}`}>{pct}%</span>
                  <span className="muted">{isDocs ? "checklist" : SHORT[status]}</span>
                </span>
                <Bar pct={s.pct} status={status} />
              </a>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Cosa manca</h2>
          <a href={href("manca")}>Vedi tutto ({ev.missing.length})</a>
        </div>
        {top.length === 0 ? (
          <p className="ok-note">
            <Icon name="check" size={18} stroke={2.4} /> Hai tutto il necessario per il minimo di 72 ore. Controlla le scadenze.
          </p>
        ) : (
          <ul className="missing">
            {top.map((r) => {
              const t = missingText(r);
              return (
                <li key={r.req.id}>
                  <span className="mi-text">
                    <strong>{t.title}</strong>
                    <span>
                      {t.sub}
                      {r.req.critical && " · essenziale"}
                    </span>
                  </span>
                  <a className="add-round" href={addLink(r.req)} aria-label={`Aggiungi: ${r.req.label}`}>
                    <Icon name="plus" size={20} stroke={2.4} />
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        {ev.sections.find((s) => s.id === DOCS_ID)!.pct < 1 && (
          <p className="muted" style={{ margin: "14px 0 0" }}>
            Checklist documenti e contatti: <a href={sectionHref(DOCS_ID)}>completala</a>.
          </p>
        )}
      </section>

      {(ev.expired.length > 0 || ev.expiring.length > 0) && (
        <section className="card">
          <h2 className="card-title">Scadenze</h2>
          {ev.expired.length > 0 && (
            <p className="alert" style={{ margin: "0 0 12px" }}>
              <Icon name="alert" size={20} stroke={2.2} />
              {ev.expired.length} {ev.expired.length === 1 ? "articolo scaduto non conta" : "articoli scaduti non contano"}: sostituiscili.
            </p>
          )}
          {ev.expiring.length > 0 && (
            <>
              <p className="muted" style={{ margin: "0 0 4px" }}>
                {ev.expiring.length} {ev.expiring.length === 1 ? "articolo scade" : "articoli scadono"} entro 90 giorni:
              </p>
              <ul className="dated">
                {ev.expiring.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <a href={href(`modifica/${p.id}`)}>{p.name}</a>
                    <span className="pill soon">{fmtDate(p.expiryDate)}</span>
                  </li>
                ))}
                {ev.expiring.length > 5 && <li className="muted">… e altri {fmtNum(ev.expiring.length - 5)}</li>}
              </ul>
            </>
          )}
        </section>
      )}

      <p className="muted disclaimer">
        Valutazione indicativa rispetto a una dotazione minima per 72 ore, costruita sulle indicazioni della
        Protezione Civile e della Commissione europea: non sostituisce le indicazioni delle autorità né il parere di un
        medico. <a href={href("info")}>Fonti e limiti</a>
      </p>
    </div>
  );
}
