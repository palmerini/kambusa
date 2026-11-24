import { CATEGORY_LABELS, categoryOf } from "./categories";
import { quantityOf, type Product } from "./types";

/** Costruisce il file .xlsx della kambusa, ordinata per scadenza. */
export async function buildExcel(products: Product[]) {
  // caricato solo quando serve
  const { default: writeExcelFile } = await import("write-excel-file/browser");

  const header = ["Prodotto", "Descrizione", "Categoria", "Peso confezione (g)", "Quantità", "Peso totale (g)", "Scadenza", "Codice a barre"].map(
    (value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#DDE7EA" }),
  );

  const sorted = [...products].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const rows = sorted.map((p) => [
    { value: p.name, type: String },
    { value: p.description || undefined, type: String },
    { value: CATEGORY_LABELS[categoryOf(p)], type: String },
    { value: p.weightGrams ?? undefined, type: Number, format: "#,##0" },
    { value: quantityOf(p), type: Number },
    { value: p.weightGrams != null ? p.weightGrams * quantityOf(p) : undefined, type: Number, format: "#,##0" },
    { value: new Date(p.expiryDate + "T00:00:00Z"), type: Date, format: "dd/mm/yyyy" },
    { value: p.barcode ?? undefined, type: String },
  ]);

  return writeExcelFile([header, ...rows] as never, {
    columns: [{ width: 32 }, { width: 36 }, { width: 24 }, { width: 20 }, { width: 10 }, { width: 16 }, { width: 12 }, { width: 18 }],
    orientation: "landscape",
    stickyRowsCount: 1,
  } as never);
}

export async function downloadExcel(products: Product[]): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  await (await buildExcel(products)).toFile(`kambusa-${today}.xlsx`);
}
