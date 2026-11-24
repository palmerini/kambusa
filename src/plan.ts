import { categoryOf } from "./categories";
import { quantityOf, type Category, type Product } from "./types";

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

export type PlanMode = "bilanciato" | "durata";

/** Modalità "durata": obiettivo e minimo di kcal a persona al giorno, porzioni ridotte + integrazione */
const TARGET_DAY_KCAL = 1200;
const MIN_DAY_KCAL = 1000;
const DURATA_SCALE = 0.7;
const MEAL_SHARE: Record<MealName, number> = { Colazione: 0.25, Pranzo: 0.4, Cena: 0.35 };
/** alimenti con cui integrare un pasto che non raggiunge le kcal obiettivo */
const TOP_UP: Record<MealName, Category[]> = {
  Colazione: ["colazione", "dolci"],
  Pranzo: ["carboidrati", "legumi", "proteine", "formaggi"],
  Cena: ["carboidrati", "legumi", "proteine", "formaggi"],
};

function makeStocks(products: Product[]): Stock[] {
  return products.map((p) => ({
    product: p,
    category: categoryOf(p),
    remaining: (p.weightGrams ?? DEFAULT_WEIGHT) * quantityOf(p),
    estimated: p.weightGrams == null,
  }));
}

const usable = (s: Stock, date: string) =>
  s.category !== "altro" && s.remaining > 0 && s.product.expiryDate >= date;

/** Simula il piano con una data scala delle porzioni. */
function simulate(products: Product[], people: number, startIso: string, mode: PlanMode, scale: number): Day[] {
  const stocks = makeStocks(products);

  /** preleva fino a `amount` g dalla categoria (scadenza più vicina per prima), unendo le righe dello stesso prodotto */
  const take = (cat: Category, amount: number, date: string, items: MealItem[]): number => {
    let left = amount;
    const avail = stocks
      .filter((s) => s.category === cat && usable(s, date))
      .sort((a, b) => a.product.expiryDate.localeCompare(b.product.expiryDate));
    for (const s of avail) {
      if (left <= 0) break;
      const g = Math.min(left, s.remaining);
      s.remaining -= g;
      left -= g;
      const existing = items.find((i) => i.productId === s.product.id);
      if (existing) existing.grams += g;
      else
        items.push({
          productId: s.product.id,
          name: s.product.name,
          grams: g,
          category: cat,
          estimatedWeight: s.estimated,
        });
    }
    return amount - left;
  };
  const kcalOf = (items: MealItem[]) =>
    items.reduce((t, i) => t + (i.grams * NUTRITION[i.category].kcal100) / 100, 0);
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
        // sceglie la categoria
        let best: { cat: Category; score: number } | null = null;
        slot.options.forEach((cat, idx) => {
          if (usedCats.includes(cat)) return;
          const avail = stocks.filter((s) => s.category === cat && usable(s, date));
          if (!avail.length) return;
          const soonest = Math.min(...avail.map((s) => daysBetween(date, s.product.expiryDate)));
          const variety = lastTwo.has(cat) ? 6 : 0;
          let score: number;
          if (mode === "bilanciato") {
            // scadenza più vicina, poi ordine di preferenza
            score = soonest + idx * 5 + variety;
          } else {
            // durata: consuma ciò di cui c'è più scorta (in porzioni), così nulla resta inutilizzato
            const total = avail.reduce((t, s) => t + s.remaining, 0);
            const portions = total / (NUTRITION[cat].portion * people * scale || 1);
            score = soonest * 0.1 - portions + variety * 0.2;
          }
          if (!best || score < best.score) best = { cat, score };
        });
        if (!best) continue;
        const cat = (best as { cat: Category }).cat;

        const catNeed = Math.round(NUTRITION[cat].portion * (slot.factor ?? 1) * people * scale);
        const total = stocks
          .filter((s) => s.category === cat && usable(s, date))
          .reduce((t, s) => t + s.remaining, 0);
        // bilanciato: porzione quasi completa, altrimenti salta; durata: usa quel che resta
        if (mode === "bilanciato" ? total < catNeed * 0.5 : total < 1) continue;

        take(cat, Math.min(catNeed, total), date, items);
        usedCats.push(cat);
      }

      if (mode === "durata") {
        // integra col cibo di cui c'è più scorta finché il pasto raggiunge le kcal obiettivo
        const target = TARGET_DAY_KCAL * MEAL_SHARE[def.name] * people;
        for (let guard = 0; guard < 40 && kcalOf(items) < target; guard++) {
          let pick: Category | null = null;
          let pickKcal = 0;
          for (const cat of TOP_UP[def.name]) {
            const avail = stocks.filter((s) => s.category === cat && usable(s, date));
            const k = avail.reduce((t, s) => t + s.remaining, 0) * NUTRITION[cat].kcal100;
            if (k > pickKcal) {
              pick = cat;
              pickKcal = k;
            }
          }
          if (!pick) break;
          const missingG = ((target - kcalOf(items)) / NUTRITION[pick].kcal100) * 100;
          if (take(pick, Math.max(5, Math.ceil(missingG)), date, items) <= 0) break;
        }
      }

      const cats = new Set(items.map((i) => i.category));
      const kcal = kcalOf(items);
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

    let ok: boolean;
    if (mode === "bilanciato") {
      // pranzo e cena devono coprire energia, proteine e vegetali
      ok = meals.slice(1).every((m) => m.groups.energia && m.groups.proteine && m.groups.vegetali);
    } else {
      ok = meals.reduce((t, m) => t + m.kcalPerPerson, 0) >= MIN_DAY_KCAL;
    }
    if (!ok) {
      stocks.forEach((s, i) => (s.remaining = snapshot[i])); // annulla il consumo
      break;
    }
    days.push({ index: d + 1, date, meals });
  }
  return days;
}

export function buildPlan(
  products: Product[],
  people: number,
  mode: PlanMode = "bilanciato",
  startIso = todayIso(),
): Plan {
  const warnings: string[] = [];
  const stocks = makeStocks(products);

  const expired = stocks.filter((s) => s.product.expiryDate < startIso && s.category !== "altro");
  if (expired.length) {
    warnings.push(`${expired.length} prodott${expired.length === 1 ? "o scaduto escluso" : "i scaduti esclusi"} dal piano.`);
  }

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
    warnings.push(
      `Nella kambusa mancano: ${absent.map(([, l]) => l).join(", ")}.` +
        (mode === "bilanciato" ? " Il piano sarà più corto." : " I pasti non saranno del tutto bilanciati."),
    );
  }

  let days: Day[];
  if (mode === "bilanciato") {
    days = simulate(products, people, startIso, mode, 1);
  } else {
    // porzioni ridotte + integrazione con le scorte più abbondanti, per un obiettivo di kcal fisso al giorno
    days = simulate(products, people, startIso, mode, DURATA_SCALE);
    if (days.length) {
      warnings.push(`Porzioni ridotte per far durare le scorte (circa ${TARGET_DAY_KCAL} kcal a persona al giorno).`);
    }
  }

  if (days.length === 0) {
    warnings.push(
      mode === "bilanciato"
        ? "Le scorte non bastano per un giorno completo e bilanciato: prova la modalità \"durata delle scorte\"."
        : "Le scorte non bastano per un giorno completo.",
    );
  } else if (days.length === MAX_DAYS) {
    warnings.push(`Piano limitato a ${MAX_DAYS} giornate.`);
  } else {
    warnings.push(`Con queste scorte il piano copre ${days.length} giorn${days.length === 1 ? "ata" : "ate"}.`);
  }

  return { days, warnings };
}
