import { useEffect, useRef, useState, type FormEvent } from "react";
import Scanner from "./Scanner";
import { lookupBarcode } from "./lookup";
import type { NewProduct } from "./types";

interface Props {
  onSave: (p: NewProduct) => Promise<void>;
  onCancel: () => void;
  startWithScan?: boolean;
}

export default function ProductForm({ onSave, onCancel, startWithScan }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [weight, setWeight] = useState("");
  const [expiry, setExpiry] = useState("");
  const [barcode, setBarcode] = useState("");
  const [scanning, setScanning] = useState(!!startWithScan);
  const expiryRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleDetected(code: string) {
    setScanning(false);
    await fillFromBarcode(code);
  }

  async function fillFromBarcode(raw: string) {
    const code = raw.replace(/\D/g, "");
    if (!code) return;
    setBarcode(code);
    setStatus("Cerco il prodotto…");
    const info = await lookupBarcode(code);
    if (info) {
      setName(info.name ?? "");
      setDescription(info.description ?? "");
      if (info.weightGrams != null) setWeight(String(info.weightGrams));
      setStatus(
        info.weightGrams != null
          ? "Dati precompilati: inserisci la scadenza."
          : "Peso non disponibile per questo prodotto: inseriscilo a mano, poi la scadenza.",
      );
    } else {
      setStatus(
        navigator.onLine
          ? "Prodotto non trovato: compila i campi a mano."
          : "Sei offline: compila i campi a mano.",
      );
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    await onSave({
      name: name.trim(),
      description: description.trim(),
      weightGrams: weight ? Number(weight) : null,
      expiryDate: expiry,
      barcode: barcode.replace(/\D/g, "") || null,
    });
  }

  useEffect(() => {
    if (!scanning && barcode) expiryRef.current?.focus();
  }, [scanning, barcode]);

  if (scanning) {
    return <Scanner onDetected={handleDetected} onClose={() => setScanning(false)} />;
  }

  return (
    <form className="form" onSubmit={submit}>
      <h2>Nuovo prodotto</h2>
      <button type="button" className="secondary" onClick={() => setScanning(true)}>
        📷 Leggi codice a barre
      </button>
      <label>
        Codice a barre
        <div className="row">
          <input
            inputMode="numeric"
            placeholder="es. 8076800195057"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                fillFromBarcode(barcode);
              }
            }}
          />
          <button
            type="button"
            className="secondary"
            disabled={!barcode.trim()}
            onClick={() => fillFromBarcode(barcode)}
          >
            Cerca
          </button>
        </div>
      </label>
      {status && <p className="status">{status}</p>}

      <label>
        Nome
        <input required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Descrizione
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        Peso (g)
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
        />
      </label>
      <label>
        Data di scadenza
        <input ref={expiryRef} required type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
      </label>

      <div className="row">
        <button type="button" className="secondary" onClick={onCancel}>
          Annulla
        </button>
        <button type="submit">Salva</button>
      </div>
    </form>
  );
}
