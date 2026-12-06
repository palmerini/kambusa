import { useState, type FormEvent } from "react";
import { NumInput } from "./ui";
import { typeById, typesOf, SECTION_LABELS } from "./standard";
import type { NewProduct, Product, Section } from "./types";
import { quantityOf } from "./types";

interface Props {
  section: Exclude<Section, "cibo">;
  initial?: Product;
  initialType?: string;
  onSave: (p: NewProduct) => Promise<void>;
  onCancel: () => void;
}

/** Modulo per gli oggetti non alimentari: tipo da elenco, quantità, scadenza facoltativa. */
export default function OtherItemForm({ section, initial, initialType, onSave, onCancel }: Props) {
  const types = typesOf(section);
  const [type, setType] = useState(initial?.itemType ?? initialType ?? types[0].id);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [quantity, setQuantity] = useState(initial ? quantityOf(initial) : 1);
  const [expiry, setExpiry] = useState(initial?.expiryDate ?? "");
  const t = typeById(type);

  async function submit(e: FormEvent) {
    e.preventDefault();
    await onSave({
      section,
      itemType: type,
      name: name.trim() || (t?.label ?? "Articolo"),
      description: description.trim(),
      weightGrams: null,
      quantity: Math.max(1, Math.round(quantity)),
      expiryDate: expiry,
      barcode: null,
    });
  }

  return (
    <form className="form" onSubmit={submit}>
      <h2>
        {initial ? "Modifica" : "Nuovo"} · {SECTION_LABELS[section]}
      </h2>
      <label>
        Tipo
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {types.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Nome (facoltativo)
        <input
          value={name}
          placeholder={t?.label}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Note
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <div className="grid2">
        <label>
          Quantità{t ? ` (${t.unit})` : ""}
          <NumInput value={quantity} min={1} max={9999} onChange={setQuantity} label="Quantità" />
        </label>
        <label>
          Scadenza{t?.expires ? "" : " (facoltativa)"}
          <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </label>
      </div>
      {t?.expires && !expiry && <p className="muted">Questo tipo di articolo di solito scade: inserisci la data, così ti avviso in tempo.</p>}
      <div className="row">
        <button type="button" className="secondary" onClick={onCancel}>
          Annulla
        </button>
        <button type="submit">Salva</button>
      </div>
    </form>
  );
}
