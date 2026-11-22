import { categoryOf } from "./categories";
import type { Category, Product } from "./types";

/** Porzione a persona (g) e kcal/100 g indicative per categoria. */
const NUTRITION: Record<Category, { portion: number; kcal100: number }> = {
  carboidrati: { portion: 80, kcal100: 350 },
  colazione: { portion: 40, kcal100: 400 },
  legumi: { portion: 100, kcal100: 110 },
  proteine: { portion: 100, kcal100: 180 },
  latte: { portion: 200, kcal100: 55 },
  formaggi: { portion: 50, kcal100: 300 },
  verdura: { portion: 150, kcal100: 30 },
  frutta: { portion: 100, kcal100: 55 },
  dolci: { portion: 20, kcal100: 350 },
  condimenti: { portion: 10, kcal100: 800 },
  altro: { portion: 0, kcal100: 0 },
};

const DEFAULT_WEIGHT = 250; // peso stimato se il prodotto non ha il peso
const MAX_DAYS = 60;
const MAIN: Category[] = ["carboidrati", "legumi", "proteine", "formaggi"];

type MealName = "Colazione" | "Pranzo" | "Cena";

/** Ogni slot elenca le categorie alternative, in ordine di preferenza. */
interface Slot {
  options: Category[];
  factor?: number; // moltiplicatore della porzione
}

const MEALS: { name: MealName; slots: Slot[] }[] = [
  { name: "Colazione", slots: [{ options: ["latte"] }, { options: ["colazione"] }, { options: ["frutta", "dolci"] }] },
  {
    name: "Pranzo",
    slots: [
      { options: ["carboidrati", "legumi"] },
      { options: ["proteine", "legumi", "formaggi"] },
      { options: ["verdura"] },
      { options: ["frutta"] },
      { options: ["condimenti"] },
    ],
  },
  {
    name: "Cena",
    slots: [
      { options: ["proteine", "legumi", "formaggi"] },
      { options: ["verdura"] },
      { options: ["carboidrati"], factor: 0.75 },
      { options: ["frutta"] },
      { options: ["condimenti"] },
    ],
  },
];

export interface MealItem {
  productId: string;
  name: string;
  grams: number;
  category: Category;
  estimatedWeight: boolean;
}

export interface Meal {
  name: MealName;
  items: MealItem[];
  /** gruppi alimentari coperti dal pasto */
  groups: { energia: boolean; proteine: boolean; vegetali: boolean };
  kcalPerPerson: number;
}

export interface Day {
  index: number;
  date: string; // ISO
  meals: Meal[];
}

export interface Plan {
  days: Day[];
  warnings: string[];
}

interface Stock {
  product: Product;
  category: Category;
  remaining: number;
  estimated: boolean;
}

const DAY_MS = 86_400_000;

function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  return new Date(d.getTime() + n * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z")) / DAY_MS);
}

export function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function buildPlan(products: Product[], people: number, startIso = todayIso()): Plan {
  const warnings: string[] = [];
  const stocks: Stock[] = products.map((p) => ({
    product: p,
    category: categoryOf(p),
    remaining: p.weightGrams ?? DEFAULT_WEIGHT,
    estimated: p.weightGrams == null,
  }));

  const expired = stocks.filter((s) => s.product.expiryDate < startIso && s.category !== "altro");
  if (expired.length) {
    warnings.push(`${expired.length} prodott${expired.length === 1 ? "o scaduto escluso" : "i scaduti esclusi"} dal piano.`);
  }

  const usable = (s: Stock, date: string) =>
    s.category !== "altro" && s.remaining > 0 && s.product.expiryDate >= date;

  // categorie del tutto assenti (non scadute)
  const present = new Set(stocks.filter((s) => usable(s, startIso)).map((s) => s.category));
  const absent = (
    [
      ["verdura", "verdura"],
      ["frutta", "frutta"],
      ["proteine", "carne, pesce o uova"],
      ["carboidrati", "pasta, riso o pane"],
      ["latte", "latte o yogurt"],
    ] as [Category, string][]
  ).filter(([c]) => !present.has(c));
  if (absent.length) {
    warnings.push(`Nella kambusa mancano: ${absent.map(([, l]) => l).join(", ")}. I pasti non saranno del tutto bilanciati.`);
  }

  const days: Day[] = [];
  const recent: Category[][] = []; // categorie usate negli ultimi pasti (per la varietà)

  for (let d = 0; d < MAX_DAYS; d++) {
    const date = addDays(startIso, d);
    const snapshot = stocks.map((s) => s.remaining);
    const meals: Meal[] = [];

    for (const def of MEALS) {
      const items: MealItem[] = [];
      const usedCats: Category[] = [];
      const lastTwo = new Set(recent.slice(-2).flat());

      for (const slot of def.slots) {
        // sceglie la categoria: scadenza più vicina, con preferenza e varietà
        let best: { cat: Category; score: number } | null = null;
        slot.options.forEach((cat, idx) => {
          if (usedCats.includes(cat)) return;
          const avail = stocks.filter((s) => s.category === cat && usable(s, date));
          if (!avail.length) return;
          const soonest = Math.min(...avail.map((s) => daysBetween(date, s.product.expiryDate)));
          const score = soonest + idx * 5 + (lastTwo.has(cat) ? 6 : 0);
          if (!best || score < best.score) best = { cat, score };
        });
        if (!best) continue;
        const cat = (best as { cat: Category }).cat;

        const need = Math.round(NUTRITION[cat].portion * (slot.factor ?? 1) * people);
        const avail = stocks
          .filter((s) => s.category === cat && usable(s, date))
          .sort((a, b) => a.product.expiryDate.localeCompare(b.product.expiryDate));
        const total = avail.reduce((t, s) => t + s.remaining, 0);
        if (total < need * 0.5) continue; // troppo poco: salta lo slot

        let left = need;
        for (const s of avail) {
          if (left <= 0) break;
          const g = Math.min(left, s.remaining);
          s.remaining -= g;
          left -= g;
          items.push({
            productId: s.product.id,
            name: s.product.name,
            grams: g,
            category: cat,
            estimatedWeight: s.estimated,
          });
        }
        usedCats.push(cat);
      }

      const cats = new Set(items.map((i) => i.category));
      const kcal = items.reduce((t, i) => t + (i.grams * NUTRITION[i.category].kcal100) / 100, 0);
      meals.push({
        name: def.name,
        items,
        groups: {
          energia: ["carboidrati", "colazione", "legumi"].some((c) => cats.has(c as Category)),
          proteine: ["proteine", "legumi", "formaggi", "latte"].some((c) => cats.has(c as Category)),
          vegetali: cats.has("verdura") || cats.has("frutta"),
        },
        kcalPerPerson: Math.round(kcal / people),
      });
      recent.push(usedCats);
    }

    // il giorno è valido solo se pranzo e cena hanno almeno un alimento principale
    const ok = meals.slice(1).every((m) => m.items.some((i) => MAIN.includes(i.category)));
    if (!ok) {
      stocks.forEach((s, i) => (s.remaining = snapshot[i])); // annulla il consumo
      break;
    }
    days.push({ index: d + 1, date, meals });
  }

  if (days.length === 0) {
    warnings.push("Le scorte non bastano per un giorno completo con pranzo e cena.");
  } else if (days.length === MAX_DAYS) {
    warnings.push(`Piano limitato a ${MAX_DAYS} giornate.`);
  } else {
    warnings.push(`Con queste scorte il piano copre ${days.length} giorn${days.length === 1 ? "ata" : "ate"}.`);
  }

  return { days, warnings };
}
