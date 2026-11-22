import { guessCategory } from "./categories";
import type { NewProduct } from "./types";

/** Converte stringhe tipo "500 g", "1,5 kg", "75 cl" in grammi (cl/ml ≈ g). */
export function parseWeight(q: string | undefined): number | null {
  if (!q) return null;
  // supporta anche multipack: "4 x 125 g"
  const m = q
    .toLowerCase()
    .replace(",", ".")
    .match(/(?:(\d+)\s*[x×]\s*)?([\d.]+)\s*(kg|g|l|cl|ml)\b/);
  if (!m) return null;
  const n = parseFloat(m[2]) * (m[1] ? parseInt(m[1], 10) : 1);
  if (Number.isNaN(n)) return null;
  switch (m[3]) {
    case "kg":
    case "l":
      return Math.round(n * 1000);
    case "cl":
      return Math.round(n * 10);
    default:
      return Math.round(n);
  }
}

/** Cerca il prodotto su Open Food Facts. Ritorna null se offline o non trovato. */
export async function lookupBarcode(code: string): Promise<Partial<NewProduct> | null> {
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      code,
    )}.json?fields=product_name,generic_name,brands,quantity,product_quantity,categories`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;
    const p = data.product;
    const name = [p.product_name, p.brands && `(${String(p.brands).split(",")[0]})`]
      .filter(Boolean)
      .join(" ");
    return {
      name: name || "",
      description: p.generic_name || "",
      category: guessCategory(p.product_name, p.generic_name, p.categories),
      weightGrams:
        Number(p.product_quantity) > 0
          ? Math.round(Number(p.product_quantity))
          : parseWeight(p.quantity),
    };
  } catch {
    return null;
  }
}
