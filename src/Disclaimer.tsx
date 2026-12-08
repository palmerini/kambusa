import { href } from "./router";

/** Le note per chi usa l'app. `links`: nelle schermate con navigazione, rimanda al foglio stampabile. */
export default function Disclaimer({ links = false }: { links?: boolean }) {
  return (
    <ol className="disclaimer-list">
      <li>
        <strong>Per aiutarti nelle emergenze.</strong> Kambusa è stata sviluppata con il solo intento di aiutare a
        gestire eventuali situazioni di crisi.
      </li>
      <li>
        <strong>Pensa anche ai vicini.</strong> Se puoi, dopo aver pensato alla tua famiglia, guarda se i tuoi vicini
        hanno bisogno di una mano.
      </li>
      <li>
        <strong>I tuoi dati sono solo tuoi.</strong> I dati che inserisci restano sul dispositivo di chi li inserisce.
        Non vengono letti né comunicati a nessuno, per nessun motivo e in nessuna circostanza. L'unica richiesta che
        esce dal dispositivo è la ricerca da codice a barre, che invia il solo numero del codice a Open Food Facts per
        trovare il nome del prodotto.
      </li>
      <li>
        <strong>Stampa ogni tanto.</strong> È buona norma stampare periodicamente il contenuto, per avere le
        informazioni anche in caso di prolungata assenza di elettricità
        {links ? (
          <>
            {" "}
            (<a href={href("stampa")}>foglio stampabile</a>).
          </>
        ) : (
          "."
        )}
      </li>
      <li>
        <strong>Sviluppata con l'AI.</strong> Kambusa è stata sviluppata con l'aiuto dell'intelligenza artificiale e può
        contenere errori: verifica sempre le indicazioni delle autorità.
      </li>
    </ol>
  );
}
