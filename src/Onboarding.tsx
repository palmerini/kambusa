import { useState } from "react";
import { useStore } from "./store";
import { NumInput } from "./ui";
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
      <label>
        Quante persone sono nel nucleo familiare?
        <NumInput value={p.persone} min={1} max={30} onChange={(n) => set("persone", n)} label="Componenti del nucleo" />
      </label>

      <button type="button" className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "▾" : "▸"} Esigenze speciali (facoltativo)
      </button>
      {open && (
        <div className="grid2">
          <label>
            Neonati
            <NumInput value={p.neonati} max={p.persone} onChange={(n) => set("neonati", n)} label="Neonati" />
          </label>
          <label>
            Anziani
            <NumInput value={p.anziani} max={p.persone} onChange={(n) => set("anziani", n)} label="Anziani" />
          </label>
          <label>
            Celiaci
            <NumInput value={p.celiaci} max={p.persone} onChange={(n) => set("celiaci", n)} label="Celiaci" />
          </label>
          <label>
            Animali domestici
            <NumInput value={p.animali} max={20} onChange={(n) => set("animali", n)} label="Animali" />
          </label>
        </div>
      )}
      <p className="muted">
        Servono a calcolare la dotazione minima per 72 ore. I dati restano solo su questo dispositivo.
      </p>
      <button type="submit">{submitLabel}</button>
    </form>
  );
}

export default function Onboarding() {
  return (
    <div className="app onboarding">
      <h1>⚓ Kambusa</h1>
      <p className="lead">
        Gestisci la dotazione di emergenza della tua famiglia per <strong>72 ore</strong>: cibo e acqua, pronto
        soccorso, comunicazione, luce e gas. Funziona anche senza internet.
      </p>
      <ProfileForm initial={{ persone: 2, neonati: 0, anziani: 0, animali: 0, celiaci: 0 }} submitLabel="Inizia" onDone={() => {}} />
    </div>
  );
}
