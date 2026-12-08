# Kambusa

Kambusa è una PWA per preparare la **dotazione di emergenza di una famiglia per almeno 72 ore**.
Confronta ciò che hai in casa con un minimo calcolato sul tuo nucleo familiare, mostra una
valutazione ben visibile nella Home e dice sempre cosa e quanto manca.

App online: **https://kambusa.eu**

I dati stanno in **IndexedDB**, nel browser dell'utente: non c'è registrazione, né tracciamento, né
server. L'app si precarica con un service worker e funziona anche senza connessione.

## Funzioni
- **Avvio guidato**: numero di componenti e, se serve, neonati, anziani, celiaci, animali; breve
  introduzione e kit di esempio facoltativo
- **Cinque sezioni**: cibo e acqua, pronto soccorso e medicinali, comunicazione, luce e gas, igiene e
  riparo, più la checklist di documenti, contanti e contatti
- **Valutazione** rispetto alla dotazione standard (Home), con consigli («Cosa manca»), scadenze e
  articoli scaduti da sostituire
- **Dotazione standard modificabile** (requisiti attivabili, quantità cambiabili) e con la fonte di ogni voce
- **Cibo**: inserimento manuale o da codice a barre (fotocamera, ZXing; se online i dati si
  precompilano da [Open Food Facts](https://world.openfoodfacts.org)), piano pasti di ispirazione
  mediterranea
- **Copia cartacea e backup**: foglio stampabile, Excel multi-foglio (inventario, valutazione,
  mancanze, checklist), import dallo stesso formato, promemoria di backup

## La dotazione standard e le sue fonti
Le **voci** (gli oggetti da avere) seguono le indicazioni della Protezione Civile («Sai come
prepararti a un'emergenza?», vademecum «Protezione civile in famiglia») e le linee guida della
Commissione europea sulle 72 ore di autosufficienza (30 ottobre 2026). Le fonti danno pochissime
**quantità**: solo l'acqua (2-3 litri a testa) e un cambio di vestiti a persona. Tutto il resto è una
stima di Kambusa. Nell'app ogni requisito è etichettato come *fonte ufficiale*, *voce ufficiale con
quantità stimata* o *stima Kambusa*; il modello è in `src/standard.ts`.

La valutazione è indicativa: non sostituisce le indicazioni delle autorità né il parere di un medico.

## Sviluppo
```bash
npm install
npm run dev      # la fotocamera richiede HTTPS o localhost
npm run build
npx tsc --noEmit # controllo dei tipi
```

## Deploy su Cloudflare (Workers static assets)
```bash
npx wrangler login
npm run deploy
```
Oppure collega il repo GitHub in Cloudflare (Workers & Pages → Create → Import repository) con
build command `npm run build` e deploy command `npx wrangler deploy`.

## Icone PWA
Partono da `public/icon.svg`: dopo averla modificata, `npm run icons` rigenera i PNG (192/512, maskable, apple-touch).
L'immagine di anteprima per la condivisione è `public/og.png` (1200×630).

## Struttura
- `src/standard.ts` – dotazione standard, fonti, tipi di oggetto, checklist documenti
- `src/evaluate.ts` – valutazione e suggerimenti
- `src/db.ts`, `src/store.tsx` – storage IndexedDB e stato dell'app
- `src/router.ts`, `src/App.tsx` – navigazione (router a hash)
- `src/Home.tsx`, `src/Dotazione.tsx`, `src/Missing.tsx`, `src/Settings.tsx`, `src/PrintView.tsx`, `src/Info.tsx` – schermate
- `src/plan.ts`, `src/PlanView.tsx` – piano pasti
- `src/export.ts`, `src/import.ts` – Excel
- `src/lookup.ts`, `src/Scanner.tsx` – codice a barre

## Contribuire
Segnalazioni e proposte sono benvenute, in particolare su fonti e quantità della dotazione standard.

## Aspetto
Tema chiaro e scuro (segue l'impostazione del sistema), colori e caratteri in `src/styles.css`, icone in
`src/icons.tsx`. I caratteri Inter e Space Grotesk sono inclusi in `src/fonts/` (SIL Open Font License 1.1,
vedi i file `LICENSE-*.txt`): nessuna richiesta a server esterni.

## Licenza
Copyright (C) 2026 Paolo Palmerini.

Kambusa è software libero, rilasciato con licenza **GNU Affero General Public License v3.0**
(vedi [LICENSE](LICENSE)). Chi modifica l'app e la rende disponibile in rete deve rilasciare le sue
modifiche con la stessa licenza.

I dati dei prodotti arrivano da Open Food Facts, sotto licenza ODbL.

## Autore e contatti
Paolo Palmerini, <paolo.palmerini@gmail.com>. Codice sorgente: https://github.com/palmerini/kambusa
