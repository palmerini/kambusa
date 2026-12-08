import { useState } from "react";
import { Icon } from "./icons";
import { useStore } from "./store";
import Disclaimer from "./Disclaimer";

const STEPS = [
  {
    icon: "logo",
    title: "Inserisci ciò che hai",
    text: "Cibo e acqua, pronto soccorso, comunicazione, luce e gas, igiene e riparo. Per il cibo puoi scansionare il codice a barre.",
  },
  {
    icon: "chart",
    title: "Guarda quanto sei coperto",
    text: "Nella Home vedi una percentuale rispetto a un minimo per 72 ore, calcolato sul tuo nucleo familiare.",
  },
  {
    icon: "list",
    title: "Segui i consigli",
    text: "«Cosa manca» ti dice cosa e quanto aggiungere, e cosa sostituire perché scaduto o in scadenza.",
  },
  {
    icon: "offline",
    title: "Funziona anche offline",
    text: "I dati restano sul tuo dispositivo. Esporta l'Excel o stampa il foglio per avere una copia cartacea sempre aggiornata.",
  },
];

/** Introduzione mostrata una sola volta dopo il profilo, con la scelta del kit di esempio. */
export default function Intro() {
  const { finishIntro } = useStore();
  const [step, setStep] = useState(0);
  // dopo i passaggi c'è la nota «Prima di cominciare», poi la scelta finale
  const NOTE = STEPS.length;
  const TOTAL = STEPS.length + 1;
  const last = step === TOTAL;
  const isNote = step === NOTE;
  const s = STEPS[step];

  return (
    <div className="intro">
      <div className="intro-top">
        <div className="dots" role="img" aria-label={last ? "Ultimo passo" : `Passo ${step + 1} di ${TOTAL}`}>
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span key={i} className={i < step ? "done" : i === step ? "on" : undefined} />
          ))}
        </div>
        {step < NOTE && (
          <button className="link-btn" onClick={() => setStep(NOTE)}>
            Salta
          </button>
        )}
      </div>

      {isNote ? (
        <>
          <div className="intro-body">
            <span className="eyebrow">
              {step + 1} di {TOTAL}
            </span>
            <h1>Prima di cominciare</h1>
            <Disclaimer />
          </div>
          <div className="intro-actions">
            <button className="icon-only" aria-label="Indietro" onClick={() => setStep(step - 1)}>
              <Icon name="back" size={22} stroke={2.4} />
            </button>
            <button onClick={() => setStep(step + 1)}>
              Ho capito <Icon name="next" size={20} stroke={2.4} />
            </button>
          </div>
        </>
      ) : !last ? (
        <>
          <div className="intro-art" aria-hidden="true">
            <Icon name={s.icon} size={96} stroke={1.6} />
          </div>
          <div className="intro-body">
            <span className="eyebrow">
              {step + 1} di {TOTAL}
            </span>
            <h1>{s.title}</h1>
            <p>{s.text}</p>
          </div>
          <div className="intro-actions">
            {step > 0 && (
              <button className="icon-only" aria-label="Indietro" onClick={() => setStep(step - 1)}>
                <Icon name="back" size={22} stroke={2.4} />
              </button>
            )}
            <button onClick={() => setStep(step + 1)}>
              Avanti <Icon name="next" size={20} stroke={2.4} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="intro-art" aria-hidden="true">
            <Icon name="logo" size={96} stroke={1.6} />
          </div>
          <div className="intro-body">
            <h1>Come vuoi cominciare?</h1>
            <p>
              Puoi partire da una dotazione vuota, oppure provare l'app con un <strong>kit di esempio</strong>{" "}
              (volutamente incompleto) per vedere come funzionano valutazione e consigli. Gli articoli di esempio si
              riconoscono dal nome e li togli con un tasto dalla Home.
            </p>
          </div>
          <div className="choice" style={{ marginTop: "auto" }}>
            <button onClick={() => finishIntro(true)}>Prova con un kit di esempio</button>
            <button className="secondary" onClick={() => finishIntro(false)}>
              Parto da zero
            </button>
          </div>
        </>
      )}
    </div>
  );
}
