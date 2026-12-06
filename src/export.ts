import { CATEGORY_LABELS, categoryOf } from "./categories";
import { fmtQty, STATUS_LABEL, suggestion, type Evaluation } from "./evaluate";
import {
  DOC_ITEMS, DOCS_LABEL, EMERGENCY_NUMBERS, SECTION_LABELS, SECTIONS, typeById,
} from "./standard";
import { quantityOf, sectionOf, type Product, type Profile } from "./types";

export interface ExportContext {
  profile: Profile;
  evaluation: Evaluation;
  docs: Record<string, boolean>;
  today: string;
}

const bold = (value: string) => ({ value, fontWeight: "bold" as const, backgroundColor: "#DDE7EA" });
const title = (value: string) => ({ value, fontWeight: "bold" as const, fontSize: 14 });
const text = (value: string | undefined) => ({ value: value || undefined, type: String });
const num = (value: number | undefined, format?: string) => ({ value, type: Number, format });

const profileText = (p: Profile) =>
  [
    `${p.persone} ${p.persone === 1 ? "persona" : "persone"}`,
    p.neonati && `${p.neonati} neonati`,
    p.anziani && `${p.anziani} anziani`,
    p.animali && `${p.animali} animali`,
    p.celiaci && `${p.celiaci} celiaci`,
  ]
    .filter(Boolean)
    .join(", ");

function inventarioSheet(products: Product[]) {
  const header = [
    "Sezione", "Tipo", "Prodotto", "Descrizione", "Categoria", "Peso/volume confezione (g/ml)", "Quantità",
    "Peso/volume totale (g/ml)", "Scadenza", "Codice a barre", "Senza glutine",
  ].map(bold);
  const order = (p: Product) => SECTIONS.indexOf(sectionOf(p));
  const sorted = [...products].sort(
    (a, b) => order(a) - order(b) || (a.expiryDate || "9999").localeCompare(b.expiryDate || "9999"),
  );
  const rows = sorted.map((p) => {
    const sec = sectionOf(p);
    const food = sec === "cibo";
    return [
      text(SECTION_LABELS[sec]),
      text(food ? undefined : typeById(p.itemType)?.label),
      text(p.name),
      text(p.description),
      text(food ? CATEGORY_LABELS[categoryOf(p)] : undefined),
      num(p.weightGrams ?? undefined, "#,##0"),
      num(quantityOf(p)),
      num(p.weightGrams != null ? p.weightGrams * quantityOf(p) : undefined, "#,##0"),
      p.expiryDate ? { value: new Date(p.expiryDate + "T00:00:00Z"), type: Date, format: "dd/mm/yyyy" } : text(undefined),
      text(p.barcode ?? undefined),
      text(p.glutenFree ? "sì" : undefined),
    ];
  });
  return {
    data: [header, ...rows],
    sheet: "Inventario",
    columns: [22, 34, 32, 30, 24, 16, 10, 16, 12, 18, 12].map((width) => ({ width })),
    orientation: "landscape",
    stickyRowsCount: 1,
  };
}

function valutazioneSheet(c: ExportContext) {
  const { evaluation: ev } = c;
  const rows: unknown[][] = [
    [title(`Dotazione di emergenza per 72 ore — ${profileText(c.profile)}`)],
    [text(`Aggiornata al ${new Date(c.today + "T00:00:00").toLocaleDateString("it-IT")}`)],
    [text(`Valutazione complessiva: ${Math.round(ev.total * 100)}% — ${STATUS_LABEL[ev.status]}`)],
    [],
    ["Sezione", "Requisito", "Servono", "Hai", "Mancano", "Copertura"].map(bold),
  ];
  for (const s of ev.sections) {
    if (!s.reqs.length) continue;
    for (const r of s.reqs) {
      rows.push([
        text(SECTION_LABELS[r.req.section]),
        text(r.req.label + (r.req.critical ? " ★" : "")),
        text(fmtQty(r.req, r.needed)),
        text(fmtQty(r.req, r.have)),
        text(r.missing > 0 ? fmtQty(r.req, r.missing) : "—"),
        num(r.pct, "0%"),
      ]);
    }
  }
  const docsDone = DOC_ITEMS.filter((d) => c.docs[d.id]).length;
  rows.push([text(DOCS_LABEL), text("Checklist completata"), text(`${DOC_ITEMS.length}`), text(`${docsDone}`), text(`${DOC_ITEMS.length - docsDone}`), num(docsDone / DOC_ITEMS.length, "0%")]);
  rows.push([], [text("★ = elemento essenziale. Valutazione indicativa, non sostituisce le indicazioni delle autorità.")]);
  return {
    data: rows,
    sheet: "Valutazione",
    columns: [28, 38, 14, 14, 14, 12].map((width) => ({ width })),
    orientation: "landscape",
  };
}

function mancanzeSheet(c: ExportContext) {
  const { evaluation: ev } = c;
  const rows: unknown[][] = [[title("Cosa comprare o sostituire")], []];
  if (ev.missing.length) {
    rows.push([bold("Da aggiungere (in ordine di importanza)")]);
    ev.missing.forEach((r) => rows.push([text((r.req.critical ? "★ " : "") + suggestion(r))]));
    rows.push([]);
  }
  if (ev.expired.length) {
    rows.push([bold("Scaduti: da sostituire")]);
    ev.expired.forEach((p) => rows.push([text(`${p.name} — scaduto il ${new Date(p.expiryDate + "T00:00:00").toLocaleDateString("it-IT")}`)]));
    rows.push([]);
  }
  if (ev.expiring.length) {
    rows.push([bold("In scadenza entro 90 giorni")]);
    ev.expiring.forEach((p) => rows.push([text(`${p.name} — ${new Date(p.expiryDate + "T00:00:00").toLocaleDateString("it-IT")}`)]));
  }
  if (!ev.missing.length && !ev.expired.length && !ev.expiring.length) rows.push([text("Niente da segnalare: la dotazione soddisfa il minimo.")]);
  return { data: rows, sheet: "Mancanze", columns: [{ width: 110 }] };
}

function checklistSheet(c: ExportContext) {
  const rows: unknown[][] = [[title("Documenti e contatti")], []];
  DOC_ITEMS.forEach((d) => rows.push([text(c.docs[d.id] ? "☑" : "☐"), text(d.label)]));
  rows.push([], [bold("Numeri utili"), bold("")]);
  EMERGENCY_NUMBERS.forEach(([n, l]) => rows.push([text(n), text(l)]));
  rows.push([], [bold("Contatti personali (da compilare a mano)"), bold("")]);
  for (let i = 0; i < 8; i++) rows.push([text(" "), text(" ")]);
  return { data: rows, sheet: "Checklist e contatti", columns: [{ width: 22 }, { width: 80 }] };
}

/** Costruisce il file .xlsx: inventario completo e, se c'è il contesto, valutazione, mancanze e checklist. */
export async function buildExcel(products: Product[], ctx?: ExportContext) {
  // caricato solo quando serve
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const sheets = [inventarioSheet(products)];
  if (ctx) sheets.push(valutazioneSheet(ctx) as never, mancanzeSheet(ctx) as never, checklistSheet(ctx) as never);
  return writeExcelFile(sheets as never);
}

export async function downloadExcel(products: Product[], ctx?: ExportContext): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  await (await buildExcel(products, ctx)).toFile(`kambusa-${today}.xlsx`);
}
