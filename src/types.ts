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
  | "altro";

export interface Product {
  id: string;
  name: string;
  description: string;
  /** peso in grammi */
  weightGrams: number | null;
  /** numero di confezioni (il peso è per confezione); assente = 1 */
  quantity?: number;
  /** data di scadenza ISO (YYYY-MM-DD) */
  expiryDate: string;
  barcode: string | null;
  /** categoria alimentare; assente nei prodotti salvati prima della v0.2 */
  category?: Category;
  createdAt: number;
}

export type NewProduct = Omit<Product, "id" | "createdAt">;

/** numero di confezioni; i prodotti salvati prima della v0.3 ne hanno una */
export const quantityOf = (p: Pick<Product, "quantity">): number => p.quantity ?? 1;
