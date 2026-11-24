# Kambusa

PWA per tenere l'archivio delle scorte alimentari. I dati stanno in **IndexedDB** nel browser
dell'utente e l'app si precarica con un service worker: funziona anche senza connessione.

## Funzioni
- Elenco prodotti ordinabile per scadenza (default), nome o peso
- Inserimento manuale
- Inserimento da codice a barre (fotocamera, ZXing). Se online i dati si precompilano da
  [Open Food Facts](https://world.openfoodfacts.org); offline resta il codice e si compila a mano
- Eliminazione e modifica prodotto, campo quantità
- Export Excel e import dallo stesso formato (duplicati ignorati)
- Piano utilizzo scorte (bilanciamento o durata)

## Sviluppo
```bash
npm install
npm run dev      # la fotocamera richiede HTTPS o localhost
npm run build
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

## Struttura
- `src/db.ts` – storage IndexedDB (unico punto da toccare per nuovi campi/migrazioni)
- `src/lookup.ts` – ricerca da codice a barre
- `src/Scanner.tsx`, `src/ProductForm.tsx`, `src/App.tsx` – UI
