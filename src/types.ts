export interface Product {
  id: string;
  name: string;
  description: string;
  /** peso in grammi */
  weightGrams: number | null;
  /** data di scadenza ISO (YYYY-MM-DD) */
  expiryDate: string;
  barcode: string | null;
  createdAt: number;
}

export type NewProduct = Omit<Product, "id" | "createdAt">;
