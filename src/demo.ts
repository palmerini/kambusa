import type { Category, NewProduct, Profile, Section } from "./types";

const addDays = (iso: string, days: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/**
 * Kit di esempio, volutamente incompleto (circa metà del minimo): serve a vedere come
 * funzionano valutazione e suggerimenti. Gli articoli hanno "(esempio)" nel nome.
 */
export function exampleKit(profile: Profile, today: string): NewProduct[] {
  const n = Math.max(1, profile.persone);
  const food = (name: string, category: Category, weightGrams: number, quantity: number, days: number): NewProduct => ({
    section: "cibo", name: `${name} (esempio)`, description: "", category, weightGrams, quantity,
    expiryDate: addDays(today, days), barcode: null, demo: true,
  });
  const item = (section: Exclude<Section, "cibo">, itemType: string, name: string, quantity: number, days?: number): NewProduct => ({
    section, itemType, name: `${name} (esempio)`, description: "", weightGrams: null, quantity,
    expiryDate: days == null ? "" : addDays(today, days), barcode: null, demo: true,
  });
  return [
    food("Acqua minerale", "acqua", 1500, Math.ceil((n * 9 * 0.5) / 1.5), 540),
    food("Pasta", "carboidrati", 500, n * 2, 600),
    food("Legumi in scatola", "legumi", 400, n * 2, 420),
    food("Tonno in scatola", "proteine", 80, n * 3, 50),
    food("Biscotti", "colazione", 350, n, 200),
    item("pronto_soccorso", "kit_primo_soccorso", "Kit di primo soccorso", 1, 300),
    item("comunicazione", "power_bank", "Power bank", 1),
    item("luce_gas", "torcia", "Torcia", 1),
    item("luce_gas", "accendino", "Accendino", 1),
    item("igiene_riparo", "coperta_termica", "Coperta", Math.max(1, Math.floor(n / 2))),
  ];
}
