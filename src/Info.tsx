import { href } from "./router";
import { SOURCE_LABELS, SOURCES } from "./standard";
import { Card } from "./ui";
import Disclaimer from "./Disclaimer";

export default function Info() {
  return (
    <div className="stack">
      <Card>
        <h2 className="card-title">Prima di cominciare</h2>
        <Disclaimer links />
      </Card>

      <Card>
        <h2 className="card-title">Cos'è Kambusa</h2>
        <p>
          Kambusa ti aiuta a preparare la dotazione di emergenza della tua famiglia per almeno 72 ore: cibo e acqua,
          pronto soccorso, comunicazione, luce e gas, igiene e riparo. Confronta ciò che hai con un minimo e ti dice cosa
          manca.
        </p>
      </Card>

      <Card>
        <h2 className="card-title">Da dove viene la dotazione standard</h2>
        <p>
          Le <strong>voci</strong> (gli oggetti da avere) seguono queste fonti ufficiali. Le fonti però danno poche
          <strong> quantità</strong>: indicano numeri solo per l'acqua e per un cambio di vestiti a persona. Tutto il resto
          è una stima di Kambusa, ed è segnalato nell'app.
        </p>
        <ul className="plain">
          {SOURCES.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title}
              </a>
              <div className="muted">{s.note}</div>
            </li>
          ))}
        </ul>
        <p className="muted">Etichette usate nell'app:</p>
        <ul className="plain">
          <li>
            <strong>{SOURCE_LABELS.ufficiale}</strong>: voce e quantità indicate da una fonte ufficiale.
          </li>
          <li>
            <strong>{SOURCE_LABELS.voce}</strong>: la fonte indica l'oggetto, la quantità è una stima di Kambusa.
          </li>
          <li>
            <strong>{SOURCE_LABELS.stima}</strong>: proposta di Kambusa senza riscontro nelle fonti (per esempio cibo senza
            glutine, anziani, gas).
          </li>
        </ul>
        <p className="muted">
          Le quantità sono modificabili in <a href={href("impostazioni")}>Impostazioni</a>.
        </p>
      </Card>

      <Card>
        <h2 className="card-title">Limiti</h2>
        <ul className="plain">
          <li>La valutazione è indicativa: non sostituisce le indicazioni delle autorità né il parere di un medico.</li>
          <li>
            Le calorie sono stimate dal tipo di alimento e dal peso: non è una valutazione nutrizionale.
          </li>
          <li>I numeri di emergenza sono quelli italiani: verifica quelli della tua zona.</li>
          <li>Le linee guida possono essere aggiornate dalle autorità: controlla le fonti di tanto in tanto.</li>
        </ul>
      </Card>

      <Card>
        <h2 className="card-title">Dati e privacy</h2>
        <p>
          I dati restano <strong>solo su questo dispositivo</strong>, nel browser. Non c'è registrazione, non c'è
          tracciamento e non vengono inviati dati a nessun server. Solo la ricerca di un codice a barre contatta il
          servizio pubblico Open Food Facts, inviando il codice.
        </p>
        <p>
          Se cancelli i dati del browser o cambi dispositivo li perdi: esporta ogni tanto l'Excel dalle{" "}
          <a href={href("impostazioni")}>Impostazioni</a> come copia di sicurezza. L'app te lo ricorda dopo 30 giorni, e
          chiede al browser di non cancellare i dati in autonomia (non sempre lo concede).
        </p>
      </Card>

      <Card>
        <h2 className="card-title">Autore e codice sorgente</h2>
        <p>
          Kambusa è software libero (licenza AGPL-3.0), ideato e sviluppato da Paolo Palmerini.
          Per segnalazioni e proposte: <a href="mailto:paolo.palmerini@gmail.com">paolo.palmerini@gmail.com</a>.
        </p>
        <p>
          Il codice è pubblico su{" "}
          <a href="https://github.com/palmerini/kambusa" target="_blank" rel="noopener noreferrer">
            github.com/palmerini/kambusa
          </a>
          .
        </p>
      </Card>
    </div>
  );
}
