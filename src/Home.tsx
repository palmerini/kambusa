import { Bar, Card, Gauge } from "./ui";
import { fmtNum, STATUS_LABEL, suggestion } from "./evaluate";
import { addLink } from "./links";
import { href } from "./router";
import { useStore } from "./store";
import { DOCS_ID } from "./standard";

const BACKUP_DAYS = 30;
const sectionHref = (id: string) => href(`dotazione/${id}`);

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
            💾 {backup.lastBackup ? `L'ultima copia di sicurezza risale a più di ${BACKUP_DAYS} giorni fa.` : "Non hai ancora una copia di sicurezza."}{" "}
            I dati sono solo su questo dispositivo: se si cancellano, si perdono.
          </p>
          <div className="row">
            <a className="btn" href={href("impostazioni")}>
              Scarica la copia
            </a>
            <button className="secondary" onClick={snoozeBackup}>
              Più tardi
            </button>
          </div>
        </div>
      )}
      <Card className={`hero s-${ev.status}`}>
        <Gauge pct={ev.total} status={ev.status} label={STATUS_LABEL[ev.status]} />
        <div className="hero-text">
          <h2>Dotazione per 72 ore</h2>
          <p className="muted">
            Nucleo di {people}
            {profile.neonati > 0 && ` · ${profile.neonati} neonat${profile.neonati === 1 ? "o" : "i"}`}
            {profile.anziani > 0 && ` · ${profile.anziani} anzian${profile.anziani === 1 ? "o" : "i"}`}
            {profile.animali > 0 && ` · ${profile.animali} animal${profile.animali === 1 ? "e" : "i"}`}
            {profile.celiaci > 0 && ` · ${profile.celiaci} celiac${profile.celiaci === 1 ? "o" : "i"}`}{" "}
            · <a href={href("impostazioni")}>modifica</a>
          </p>
          {ev.criticalGap && <p className="alert">⚠ Mancano elementi essenziali (acqua, cibo o altro): vedi «Cosa manca».</p>}
        </div>
      </Card>

      <Card>
        <h3>Per sezione</h3>
        <ul className="rows">
          {ev.sections.map((s) => {
            const status = s.pct >= 0.95 ? "ok" : s.pct >= 0.75 ? "good" : s.pct >= 0.5 ? "warn" : "bad";
            return (
              <li key={s.id}>
                <a href={sectionHref(s.id)}>
                  <span className="row-label">{s.label}</span>
                  <span className={`row-pct s-${status}`}>{Math.round(s.pct * 100)}%</span>
                </a>
                <Bar pct={s.pct} status={status} />
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <div className="card-head">
          <h3>Cosa manca</h3>
          <a href={href("manca")}>Vedi tutto ({ev.missing.length})</a>
        </div>
        {top.length === 0 ? (
          <p>✅ Hai tutto il necessario per il minimo di 72 ore. Controlla le scadenze qui sotto.</p>
        ) : (
          <ul className="missing">
            {top.map((r) => (
              <li key={r.req.id}>
                <span>{suggestion(r)}</span>
                <a className="btn-small" href={addLink(r.req)}>
                  Aggiungi
                </a>
              </li>
            ))}
          </ul>
        )}
        {ev.sections.find((s) => s.id === DOCS_ID)!.pct < 1 && (
          <p className="muted">
            Checklist documenti e contatti: <a href={sectionHref(DOCS_ID)}>completala</a>.
          </p>
        )}
      </Card>

      {(ev.expired.length > 0 || ev.expiring.length > 0) && (
        <Card>
          <h3>Scadenze</h3>
          {ev.expired.length > 0 && (
            <p className="alert">
              ⚠ {ev.expired.length} {ev.expired.length === 1 ? "articolo scaduto non conta" : "articoli scaduti non contano"} nella
              dotazione: sostituiscili.
            </p>
          )}
          {ev.expiring.length > 0 && (
            <>
              <p className="muted">
                {ev.expiring.length} {ev.expiring.length === 1 ? "articolo scade" : "articoli scadono"} entro 90 giorni:
              </p>
              <ul className="plain">
                {ev.expiring.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    {p.name} <span className="muted">· {new Date(p.expiryDate + "T00:00:00").toLocaleDateString("it-IT")}</span>
                  </li>
                ))}
                {ev.expiring.length > 5 && <li className="muted">… e altri {fmtNum(ev.expiring.length - 5)}</li>}
              </ul>
            </>
          )}
        </Card>
      )}

      <p className="muted disclaimer">
        Valutazione indicativa rispetto a una dotazione minima per 72 ore, costruita sulle indicazioni della
        Protezione Civile e della Commissione europea: non sostituisce le indicazioni delle autorità né il parere di un
        medico. <a href={href("info")}>Fonti e limiti</a>
      </p>
    </div>
  );
}
