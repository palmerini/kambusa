import { CATEGORIES, CATEGORY_LABELS, guessCategory } from "./categories";
import { ITEM_TYPES, SECTION_LABELS, SECTIONS } from "./standard";
import { sectionOf, type Category, type NewProduct, type Product, type Section } from "./types";

export interface ImportResult {
  products: NewProduct[];
  duplicates: number;
  errors: string[];
}

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");

const COLUMNS: Record<string, string[]> = {
  section: ["sezione"],
  itemType: ["tipo"],
  name: ["prodotto", "nome", "articolo"],
  description: ["descrizione", "note"],
  category: ["categoria"],
  weight: ["peso/volume confezione (g/ml)", "peso confezione (g)", "peso (g)", "peso"],
  quantity: ["quantità", "quantita"],
  expiry: ["scadenza", "data di scadenza"],
  barcode: ["codice a barre", "barcode"],
  glutenFree: ["senza glutine"],
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Converte una cella (Date, seriale Excel, "gg/mm/aaaa", "aaaa-mm-gg") in ISO, o null. */
function toIsoDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    // le date scritte dall'export sono mezzanotte UTC
    return `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`;
  }
  if (typeof v === "number" && v > 20000 && v < 80000) {
    return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
  }
  if (typeof v === "string") {
    const s = v.trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return valid(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (m) return valid(+m[3], +m[2], +m[1]);
  }
  return null;
}

function valid(y: number, mo: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d
    ? `${y}-${pad(mo)}-${pad(d)}`
    : null;
}

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v.trim().replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toCategory(v: unknown, name: string, description: string): Category {
  const s = norm(v);
  if (s) {
    const byLabel = CATEGORIES.find((c) => norm(CATEGORY_LABELS[c]) === s || c === s);
    if (byLabel) return byLabel;
  }
  return guessCategory(name, description);
}

function toSection(v: unknown): Section | null {
  const s = norm(v);
  if (!s) return "cibo"; // file vecchi senza colonna "Sezione"
  return SECTIONS.find((x) => norm(SECTION_LABELS[x]) === s || x === s) ?? null;
}

function toItemType(v: unknown, section: Exclude<Section, "cibo">): string {
  const s = norm(v);
  const found = ITEM_TYPES.find((t) => t.section === section && (norm(t.label) === s || t.id === s));
  return found?.id ?? ITEM_TYPES.find((t) => t.section === section && t.id.startsWith("altro_"))!.id;
}

const dupKey = (section: Section, name: string, itemType: string | undefined, expiry: string, weight: number | null) =>
  `${section}|${norm(name)}|${itemType ?? ""}|${expiry}|${weight ?? ""}`;

/** Interpreta le righe di un foglio con le colonne prodotte dall'export (anche nel formato precedente). */
export function parseRows(rows: unknown[][], existing: Product[]): ImportResult {
  const result: ImportResult = { products: [], duplicates: 0, errors: [] };
  if (!rows.length) {
    result.errors.push("Il file è vuoto.");
    return result;
  }

  const header = rows[0].map(norm);
  const col: Record<string, number> = {};
  for (const [key, aliases] of Object.entries(COLUMNS)) {
    col[key] = header.findIndex((h) => aliases.includes(h));
  }
  if (col.name < 0) {
    result.errors.push('Colonne non riconosciute: serve almeno la colonna "Prodotto" nella prima riga.');
    return result;
  }

  const seen = new Set(
    existing.map((p) => dupKey(sectionOf(p), p.name, p.itemType, p.expiryDate, p.weightGrams)),
  );
  const cell = (row: unknown[], key: string) => (col[key] >= 0 ? row[col[key]] : undefined);

  rows.slice(1).forEach((row, i) => {
    const line = i + 2;
    if (row.every((c) => c == null || String(c).trim() === "")) return;

    const name = String(cell(row, "name") ?? "").trim();
    if (!name) {
      result.errors.push(`Riga ${line}: nome mancante.`);
      return;
    }
    const section = toSection(cell(row, "section"));
    if (!section) {
      result.errors.push(`Riga ${line} (${name}): sezione "${String(cell(row, "section"))}" non riconosciuta.`);
      return;
    }

    const rawExpiry = cell(row, "expiry");
    const hasRawExpiry = rawExpiry != null && String(rawExpiry).trim() !== "";
    const expiryDate = hasRawExpiry ? toIsoDate(rawExpiry) : "";
    if (expiryDate === null || (section === "cibo" && !expiryDate)) {
      result.errors.push(`Riga ${line} (${name}): scadenza mancante o non valida.`);
      return;
    }

    const qty = toNumber(cell(row, "quantity"));
    const quantity = qty != null && qty >= 1 ? Math.round(qty) : 1;
    const description = String(cell(row, "description") ?? "").trim();

    if (section !== "cibo") {
      const itemType = toItemType(cell(row, "itemType"), section);
      const key = dupKey(section, name, itemType, expiryDate, null);
      if (seen.has(key)) {
        result.duplicates++;
        return;
      }
      seen.add(key);
      result.products.push({ section, itemType, name, description, weightGrams: null, quantity, expiryDate, barcode: null });
      return;
    }

    const weightGrams = toNumber(cell(row, "weight"));
    const w = weightGrams != null && weightGrams > 0 ? Math.round(weightGrams) : null;
    const barcode = String(cell(row, "barcode") ?? "").replace(/\D/g, "");
    const gf = norm(cell(row, "glutenFree"));
    const key = dupKey("cibo", name, undefined, expiryDate, w);
    if (seen.has(key)) {
      result.duplicates++;
      return;
    }
    seen.add(key);

    result.products.push({
      section: "cibo",
      name,
      description,
      weightGrams: w,
      quantity,
      expiryDate,
      barcode: barcode || null,
      category: toCategory(cell(row, "category"), name, description),
      glutenFree: gf === "sì" || gf === "si" || gf === "x" || gf === "true" ? true : undefined,
    });
  });

  if (!result.products.length && !result.duplicates && !result.errors.length) {
    result.errors.push("Nessuna riga da importare.");
  }
  return result;
}

/** Legge il primo foglio di un file .xlsx (l'inventario) e lo interpreta. */
export async function readImportFile(file: File, existing: Product[]): Promise<ImportResult> {
  try {
    // caricato solo quando serve
    const { readSheet } = await import("read-excel-file/browser");
    const rows = (await readSheet(file)) as unknown[][];
    return parseRows(rows, existing);
  } catch {
    return {
      products: [],
      duplicates: 0,
      errors: ["Impossibile leggere il file: usa un .xlsx generato dall'export della kambusa."],
    };
  }
}
