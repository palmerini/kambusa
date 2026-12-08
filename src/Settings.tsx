import { useRef, useState, type ChangeEvent } from "react";
import { downloadExcel } from "./export";
import { readImportFile } from "./import";
import { ProfileForm } from "./Onboarding";
import { href } from "./router";
import { useStore } from "./store";
import {
  effectivePer, isEnabled, PER_LABELS, REQUIREMENTS, SECTION_LABELS, SECTIONS, type PerKey,
} from "./standard";
import { Card, NumInput, SourceBadge } from "./ui";
import { Icon } from "./icons";
import { getTheme, setTheme, type Theme } from "./theme";

export default function Settings() {
  const { profile, products, evaluation, docs, today, overrides, setOverrides, addProducts, backup, markBackup } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ text: string; errors: string[] } | null>(null);
  const [editing, setEditing] = useState(false);
  const [theme, setThemeState] = useState<Theme>(getTheme);
  if (!profile || !evaluation) return null;

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permette di riselezionare lo stesso file
    if (!file) return;
    const r = await readImportFile(file, products);
    const parts = [`${r.products.length} da importare`];
    if (r.duplicates) parts.push(`${r.duplicates} già presenti (ignorati)`);
    if (r.errors.length) parts.push(`${r.errors.length} non valide`);
    if (r.products.length === 0) {
      setMsg({ text: `Nessun articolo importato (${parts.slice(1).join(", ") || "file vuoto"}).`, errors: r.errors });
      return;
    }
    if (!confirm(`Importare dal file "${file.name}"?\n${parts.join(", ")}.`)) return;
    await addProducts(r.products);
    setMsg({
      text: `Importati ${r.products.length} articoli.${r.duplicates ? ` ${r.duplicates} già presenti ignorati.` : ""}`,
      errors: r.errors,
    });
  }

  const setPer = (id: string, key: PerKey, n: number) => {
    const cur = overrides[id] ?? {};
    setOverrides({ ...overrides, [id]: { ...cur, per: { ...cur.per, [key]: n } } });
  };
  const setEnabled = (id: string, enabled: boolean) =>
    setOverrides({ ...overrides, [id]: { ...overrides[id], enabled } });

  return (
    <div className="stack">
      <Card>
        <div className="card-head">
          <h2 className="card-title">Nucleo familiare</h2>
          {!editing && (
            <button className="link-btn" onClick={() => setEditing(true)}>
              Modifica
            </button>
          )}
        </div>
        {editing ? (
          <ProfileForm initial={profile} submitLabel="Salva" onDone={() => setEditing(false)} />
        ) : (
          <div className="fam">
            <div><strong>{profile.persone}</strong><span>{profile.persone === 1 ? "persona" : "persone"}</span></div>
            <div><strong>{profile.neonati}</strong><span>{profile.neonati === 1 ? "neonato" : "neonati"}</span></div>
            <div><strong>{profile.anziani}</strong><span>{profile.anziani === 1 ? "anziano" : "anziani"}</span></div>
            <div><strong>{profile.celiaci}</strong><span>{profile.celiaci === 1 ? "celiaco" : "celiaci"}</span></div>
            <div><strong>{profile.animali}</strong><span>{profile.animali === 1 ? "animale" : "animali"}</span></div>
          </div>
        )}
      </Card>

      <Card>
        <fieldset className="modes theme-pick">
          <legend>Aspetto</legend>
          {(
            [
              ["auto", "Automatico", "segue il dispositivo"],
              ["light", "Chiaro", ""],
              ["dark", "Scuro", ""],
            ] as [Theme, string, string][]
          ).map(([v, label, hint]) => (
            <label key={v} className="radio">
              <input
                type="radio"
                name="theme"
                checked={theme === v}
                onChange={() => {
                  setTheme(v);
                  setThemeState(v);
                }}
              />
              <span>
                <strong>{label}</strong>
                {hint && <span className="muted"> — {hint}</span>}
              </span>
            </label>
          ))}
        </fieldset>
      </Card>

      <Card>
        <h2 className="card-title">Copia cartacea e Excel</h2>
        <p className="muted">
          Stampa il foglio riepilogativo o scarica l'Excel e tienine una copia aggiornata: serve se l'app non è
          raggiungibile.
        </p>
        {backup.lastBackup ? (
          <p className="ok-note">
            <Icon name="check" size={18} stroke={2.4} />
            Ultima copia (Excel): {new Date(backup.lastBackup + "T00:00:00").toLocaleDateString("it-IT")}
          </p>
        ) : (
          <p className="warning" style={{ fontSize: "0.875rem" }}>
            Non hai ancora scaricato una copia: i dati sono solo in questo browser.
          </p>
        )}
        <div className="stack" style={{ gap: 10, marginTop: 14 }}>
          <a className="btn dark" href={href("stampa")}>
            <Icon name="print" size={20} /> Foglio stampabile
          </a>
          <div className="grid2">
          <button
            className="soft"
            onClick={async () => {
              await downloadExcel(products, { profile, evaluation, docs, today });
              await markBackup();
            }}
          >
            <Icon name="download" size={20} /> Excel
          </button>
          <button className="soft" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={20} /> Importa
          </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleImport}
          />
        </div>
        {msg && (
          <div className="warning">
            <p style={{ margin: 0 }}>
              {msg.text}{" "}
              <button className="link-btn" onClick={() => setMsg(null)}>
                chiudi
              </button>
            </p>
            {msg.errors.length > 0 && (
              <ul>
                {msg.errors.slice(0, 5).map((m) => (
                  <li key={m}>{m}</li>
                ))}
                {msg.errors.length > 5 && <li>… e altre {msg.errors.length - 5}</li>}
              </ul>
            )}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="card-title">Dotazione standard</h2>
        <p className="muted">
          Il minimo per 72 ore è una proposta modificabile: attiva o disattiva i requisiti e cambia le quantità.
        </p>
        {SECTIONS.map((s) => (
          <details key={s}>
            <summary>{SECTION_LABELS[s]}</summary>
            <ul className="std">
              {REQUIREMENTS.filter((r) => r.section === s).map((r) => {
                const per = effectivePer(r, overrides);
                const on = isEnabled(r, overrides);
                return (
                  <li key={r.id}>
                    <label className="std-head">
                      <span className={on ? undefined : "off"}>
                        <span>
                          {r.label} <span className="muted">({r.unit})</span>
                        </span>
                        <SourceBadge source={r.source} />
                      </span>
                      <input
                        type="checkbox"
                        role="switch"
                        className="switch"
                        checked={on}
                        onChange={(e) => setEnabled(r.id, e.target.checked)}
                        aria-label={`${r.label}: ${on ? "attivo" : "disattivato"}`}
                      />
                    </label>
                    {on && (
                      <div className="grid2">
                        {(Object.keys(per) as PerKey[]).map((k) => (
                          <label key={k}>
                            <span className="muted">{PER_LABELS[k]}</span>
                            <NumInput decimal max={100000} value={per[k] ?? 0} onChange={(n) => setPer(r.id, k, n)} label={`${r.label} ${PER_LABELS[k]}`} />
                          </label>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
        <p className="muted">
          Le voci vengono da Protezione Civile e linee guida UE; le quantità sono in gran parte stime.{" "}
          <a href={href("info")}>Fonti e limiti</a>
        </p>
        <button
          className="secondary"
          disabled={!Object.keys(overrides).length}
          onClick={() => confirm("Ripristinare la dotazione standard proposta?") && setOverrides({})}
        >
          Ripristina standard
        </button>
      </Card>
    </div>
  );
}
