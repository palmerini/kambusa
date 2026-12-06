import { useState } from "react";
import { useStore } from "./store";

const STEPS = [
  {
    icon: "🧰",
    title: "Inserisci ciò che hai",
    text: "Cibo e acqua, pronto soccorso, comunicazione, luce e gas, igiene e riparo. Per il cibo puoi scansionare il codice a barre.",
  },
  {
    icon: "📊",
    title: "Guarda quanto sei coperto",
    text: "Nella Home vedi una percentuale rispetto a un minimo per 72 ore, calcolato sul tuo nucleo familiare.",
  },
  {
    icon: "📝",
    title: "Segui i consigli",
    text: "«Cosa manca» ti dice cosa e quanto aggiungere, e cosa sostituire perché scaduto o in scadenza.",
  },
  {
    icon: "📴",
    title: "Funziona anche offline",
    text: "I dati restano sul tuo dispositivo. Esporta l'Excel o stampa il foglio per avere una copia cartacea sempre aggiornata.",
  },
];

/** Introduzione mostrata una sola volta dopo il profilo, con la scelta del kit di esempio. */
export default function Intro() {
  const { finishIntro } = useStore();
  const [step, setStep] = useState(0);
  const last = step === STEPS.length;
  const s = STEPS[step];

  return (
    <div className="app onboarding">
      <h1>⚓ Kambusa</h1>
      {!last ? (
        <div className="stack">
          <section className="card intro-card">
            <div className="intro-icon" aria-hidden>{s.icon}</div>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <p className="muted">
              {step + 1} di {STEPS.length}
            </p>
          </section>
          <div className="row">
            <button className="secondary" onClick={() => setStep(STEPS.length)}>
              Salta
            </button>
            <button onClick={() => setStep(step + 1)}>Avanti</button>
          </div>
        </div>
      ) : (
        <div className="stack">
          <section className="card">
            <h2>Come vuoi cominciare?</h2>
            <p>
              Puoi partire da una dotazione vuota, oppure provare l'app con un <strong>kit di esempio</strong>{" "}
              (volutamente incompleto) per vedere come funzionano valutazione e consigli. Gli articoli di esempio si
              riconoscono dal nome e li togli con un tasto dalla Home.
            </p>
          </section>
          <button onClick={() => finishIntro(true)}>Prova con un kit di esempio</button>
          <button className="secondary" onClick={() => finishIntro(false)}>
            Parto da zero
          </button>
        </div>
      )}
    </div>
  );
}
