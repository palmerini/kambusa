import { useState } from "react";
import { useStore } from "./store";
import { NumInput } from "./ui";
import { Icon } from "./icons";
import type { Profile } from "./types";

/** Avvio guidato: chiede la composizione del nucleo. Serve anche per modificare il profilo. */
export function ProfileForm({
  initial, submitLabel, onDone,
}: {
  initial: Profile;
  submitLabel: string;
  onDone: () => void;
}) {
  const { setProfile } = useStore();
  const [p, setP] = useState<Profile>(initial);
  const [open, setOpen] = useState(initial.neonati + initial.anziani + initial.animali + initial.celiaci > 0);

  const set = (k: keyof Profile, n: number) =>
    setP((cur) => {
      const next = { ...cur, [k]: n };
      // i sottoinsiemi non possono superare i componenti
      if (k === "persone") {
        next.neonati = Math.min(next.neonati, n);
        next.anziani = Math.min(next.anziani, n);
        next.celiaci = Math.min(next.celiaci, n);
      }
      return next;
    });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const persone = Math.max(1, p.persone);
    await setProfile({
      persone,
      neonati: Math.min(p.neonati, persone),
      anziani: Math.min(p.anziani, persone),
      animali: p.animali,
      celiaci: Math.min(p.celiaci, persone),
    });
    onDone();
  }

  return (
    <form className="form" onSubmit={submit}>
      <div style={{ display: "grid", gap: 10 }}>
        <label htmlFor="persone">Quante persone sono nel nucleo familiare?</label>
        <div className="stepper">
          <button type="button" aria-label="Una persona in meno" disabled={p.persone <= 1} onClick={() => set("persone", Math.max(1, p.persone - 1))}>
            −
          </button>
          <NumInput id="persone" value={p.persone} min={1} max={30} onChange={(n) => set("persone", n)} label="Componenti del nucleo" />
          <button type="button" className="plus" aria-label="Una persona in più" disabled={p.persone >= 30} onClick={() => set("persone", Math.min(30, p.persone + 1))}>
            +
          </button>
        </div>
      </div>

      <button type="button" className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name={open ? "chevronDown" : "chevron"} size={18} stroke={2.4} /> Esigenze speciali (facoltativo)
      </button>
      {open && (
        <div className="grid2">
          <label className="mini-num">
            Neonati
            <NumInput value={p.neonati} max={p.persone} onChange={(n) => set("neonati", n)} label="Neonati" />
          </label>
          <label className="mini-num">
            Anziani
            <NumInput value={p.anziani} max={p.persone} onChange={(n) => set("anziani", n)} label="Anziani" />
          </label>
          <label className="mini-num">
            Celiaci
            <NumInput value={p.celiaci} max={p.persone} onChange={(n) => set("celiaci", n)} label="Celiaci" />
          </label>
          <label className="mini-num">
            Animali
            <NumInput value={p.animali} max={20} onChange={(n) => set("animali", n)} label="Animali domestici" />
          </label>
        </div>
      )}
      <p className="note">
        <Icon name="lock" size={18} />
        Servono a calcolare la dotazione minima per 72 ore. I dati restano solo su questo dispositivo.
      </p>
      <button type="submit" style={{ minHeight: 56, borderRadius: 18, fontSize: "1.0625rem" }}>
        {submitLabel}
        <Icon name="next" size={20} stroke={2.4} />
      </button>
    </form>
  );
}

export default function Onboarding() {
  return (
    <div className="ob">
      <div className="ob-top">
        <span className="brand-mark">
          <Icon name="logo" size={32} stroke={2.2} />
        </span>
        <h1>
          Pronti per <em>72 ore</em> senza aiuti?
        </h1>
        <p>
          Gestisci la dotazione di emergenza della tua famiglia: cibo e acqua, pronto soccorso, comunicazione, luce e
          gas. Funziona anche senza internet.
        </p>
      </div>
      <div className="ob-sheet">
        <div className="ob-sheet-in">
          <ProfileForm initial={{ persone: 2, neonati: 0, anziani: 0, animali: 0, celiaci: 0 }} submitLabel="Inizia" onDone={() => {}} />
        </div>
      </div>
    </div>
  );
}
