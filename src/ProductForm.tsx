import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "./icons";
import Scanner from "./Scanner";
import { CATEGORIES, CATEGORY_LABELS, guessCategory } from "./categories";
import { lookupBarcode } from "./lookup";
import { quantityOf, type Category, type NewProduct, type Product } from "./types";

interface Props {
  onSave: (p: NewProduct) => Promise<void>;
  onCancel: () => void;
  startWithScan?: boolean;
  /** se presente, il modulo modifica questo prodotto */
  initial?: Product;
  /** categoria e opzioni di partenza (es. da "cosa manca") */
  initialCategory?: Category;
  initialGlutenFree?: boolean;
}

export default function ProductForm({ onSave, onCancel, startWithScan, initial, initialCategory, initialGlutenFree }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [weight, setWeight] = useState(initial?.weightGrams != null ? String(initial.weightGrams) : "");
  const [quantity, setQuantity] = useState(initial ? String(quantityOf(initial)) : "1");
  const [expiry, setExpiry] = useState(initial?.expiryDate ?? "");
  const [barcode, setBarcode] = useState(initial?.barcode ?? "");
  const [scanning, setScanning] = useState(!!startWithScan);
  const [category, setCategory] = useState<Category>(initial?.category ?? initialCategory ?? "altro");
  const [categoryTouched, setCategoryTouched] = useState(!!(initial?.category ?? initialCategory));
  const [glutenFree, setGlutenFree] = useState(initial?.glutenFree ?? initialGlutenFree ?? false);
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
      if (info.category && info.category !== "altro") {
        setCategory(info.category);
        setCategoryTouched(true);
      }
      setName(info.name ?? "");
      setDescription(info.description ?? "");
      if (info.weightGrams != null) setWeight(String(info.weightGrams));
      setStatus(
        info.weightGrams != null
          ? "Dati precompilati: inserisci quantità e scadenza."
          : "Peso non disponibile per questo prodotto: inseriscilo a mano.",
      );
    } else {
      setStatus(
        navigator.onLine
          ? "Prodotto non trovato: compila i campi a mano."
          : "Sei offline: compila i campi a mano.",
      );
    }
    // il focus va dato solo a ricerca finita, mai mentre si digita il codice
    setTimeout(() => expiryRef.current?.focus(), 0);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    await onSave({
      name: name.trim(),
      description: description.trim(),
      weightGrams: weight ? Number(weight) : null,
      quantity: Math.max(1, Math.round(Number(quantity)) || 1),
      expiryDate: expiry,
      category,
      section: "cibo",
      glutenFree: glutenFree || undefined,
      barcode: barcode.replace(/\D/g, "") || null,
    });
  }

  // suggerisce la categoria finché l'utente non la sceglie a mano
  useEffect(() => {
    if (!categoryTouched) setCategory(guessCategory(name, description));
  }, [name, description, categoryTouched]);

  if (scanning) {
    return <Scanner onDetected={handleDetected} onClose={() => setScanning(false)} />;
  }

  return (
    <form className="form" onSubmit={submit}>
      <h2>{initial ? "Modifica prodotto" : "Nuovo prodotto"}</h2>
      <button type="button" className="secondary" onClick={() => setScanning(true)}>
        <Icon name="camera" size={20} /> Leggi codice a barre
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
        Categoria
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as Category);
            setCategoryTouched(true);
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <label className="grow">
          {category === "acqua" ? "Volume confezione (ml)" : "Peso confezione (g)"}
          <input
            placeholder={category === "acqua" ? "es. 1500" : undefined}
            type="number"
            inputMode="numeric"
            min={0}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </label>
        <label className="grow">
          Quantità
          <input
            required
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
      </div>
      <label>
        Data di scadenza
        <input ref={expiryRef} required type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
      </label>

      <label className="check">
        <input type="checkbox" checked={glutenFree} onChange={(e) => setGlutenFree(e.target.checked)} />
        Senza glutine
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
