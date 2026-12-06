export type Category =
  | "carboidrati"
  | "colazione"
  | "legumi"
  | "proteine"
  | "latte"
  | "formaggi"
  | "verdura"
  | "frutta"
  | "dolci"
  | "condimenti"
  | "acqua"
  | "infanzia"
  | "animali"
  | "altro";

/** Sezioni della dotazione di emergenza. */
export type Section = "cibo" | "pronto_soccorso" | "comunicazione" | "luce_gas" | "igiene_riparo";

export interface Product {
  id: string;
  name: string;
  description: string;
  /** peso in grammi */
  weightGrams: number | null;
  /** numero di confezioni (il peso è per confezione); assente = 1 */
  quantity?: number;
  /** data di scadenza ISO (YYYY-MM-DD); stringa vuota = senza scadenza (solo oggetti non alimentari) */
  expiryDate: string;
  /** sezione; assente nei prodotti salvati prima della v0.4 = "cibo" */
  section?: Section;
  /** tipo di oggetto (id del catalogo in standard.ts), per le sezioni non alimentari */
  itemType?: string;
  /** alimento senza glutine */
  glutenFree?: boolean;
  barcode: string | null;
  /** articolo del kit di esempio (si rimuove dalla Home) */
  demo?: boolean;
  /** categoria alimentare; assente nei prodotti salvati prima della v0.2 */
  category?: Category;
  createdAt: number;
}

export type NewProduct = Omit<Product, "id" | "createdAt">;

/** numero di confezioni; i prodotti salvati prima della v0.3 ne hanno una */
export const quantityOf = (p: Pick<Product, "quantity">): number => p.quantity ?? 1;

export const sectionOf = (p: Pick<Product, "section">): Section => p.section ?? "cibo";
export const isFood = (p: Pick<Product, "section">): boolean => sectionOf(p) === "cibo";

/** Composizione del nucleo familiare. */
export interface Profile {
  /** componenti totali */
  persone: number;
  /** di cui neonati / bambini molto piccoli */
  neonati: number;
  /** di cui anziani */
  anziani: number;
  /** animali domestici */
  animali: number;
  /** di cui celiaci (cibo senza glutine) */
  celiaci: number;
}
