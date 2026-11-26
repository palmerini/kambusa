import { categoryOf } from "./categories";
import { quantityOf, type Category, type Product } from "./types";

/**
 * Piano pasti ispirato alla dieta mediterranea.
 *
 * I pasti sono composti da piatti (primo, secondo, contorno, pane, frutta) costruiti da modelli
 * con abbinamenti sensati. Ogni modello dichiara quanto serve a persona; le quantità del piano
 * sono sempre il TOTALE per il numero di persone richiesto (e si mostra anche la dose a persona).
 * Tra i modelli si sceglie con un punteggio che tiene conto di: scadenze vicine, frequenze
 * settimanali (legumi e pesce spesso, carne e salumi poco) e varietà rispetto ai pasti recenti.
 */

export type PlanMode = "bilanciato" | "durata";
type MealName = "Colazione" | "Pranzo" | "Cena";

/** Tipo di alimento più fine della categoria, dedotto dal nome. */
export type Kind =
  | "pasta" | "cereale" | "pane" | "patate"
  | "pesce" | "uova" | "carne" | "salume" | "legumi" | "formaggio"
  | "pomodoro" | "verdura" | "frutta" | "fruttasecca"
  | "latte" | "yogurt" | "bevanda" | "biscotti" | "dolce" | "olio" | "altro";

const KCAL100: Record<Kind, number> = {
  pasta: 350, cereale: 350, pane: 270, patate: 77,
  pesce: 130, uova: 143, carne: 170, salume: 250, legumi: 110, formaggio: 300,
  pomodoro: 25, verdura: 30, frutta: 55, fruttasecca: 600,
  latte: 50, yogurt: 65, bevanda: 30, biscotti: 430, dolce: 330, olio: 880, altro: 0,
};

export function kindOf(p: Pick<Product, "name" | "description">, cat: Category): Kind {
  const t = `${p.name} ${p.description}`.toLowerCase();
  switch (cat) {
    case "carboidrati":
      if (/patat/.test(t)) return "patate";
      if (/\bpane\b|bread|pancarr/.test(t)) return "pane";
      if (/farina|flour|semola/.test(t)) return "altro"; // ingrediente, non un piatto
      if (/\briso\b|risotto|rice|farro|\borzo|couscous|cuscus|quinoa|bulgur|polenta/.test(t)) return "cereale";
      return "pasta";
    case "proteine":
      if (/tonno|sgombro|salmone|sardin|acciug|pesce|merluzz|\btuna\b|\bfish\b|mackerel/.test(t)) return "pesce";
      if (/\buov[ao]\b|\begg/.test(t)) return "uova";
      if (/prosciutt|salame|bresaola|wurstel|salsicc|mortadell|\bham\b|sausage/.test(t)) return "salume";
      return "carne";
    case "legumi": return "legumi";
    case "formaggi": return "formaggio";
    case "verdura":
      return /passata|pelati|polpa|sugo|concentrato|conserva|tomato (sauce|puree)/.test(t) ? "pomodoro" : "verdura";
    case "frutta":
      return /\bnoci\b|mandorl|nocciol|arachid|uvetta|datteri|\bnuts\b|almond|raisin/.test(t) ? "fruttasecca" : "frutta";
    case "latte":
      if (/yogurt|yoghurt|kefir/.test(t)) return "yogurt";
      return /\blatte\b|milk/.test(t) ? "latte" : "bevanda";
    case "colazione": return "biscotti";
    case "dolci": return "dolce";
    case "condimenti": return /\bolio\b|\boil\b/.test(t) ? "olio" : "altro";
    default: return "altro";
  }
}

// ---------- modelli di piatto ----------

interface Part {
  key: string;
  kinds: Kind[]; // alternative, in ordine di preferenza
  g: number; // grammi a persona
  byKind?: Partial<Record<Kind, number>>; // grammi a persona specifici per tipo
  optional?: boolean;
  fruit?: boolean; // conta nel limite giornaliero di porzioni di frutta
  unless?: string; // salta se la parte con questa chiave è già stata scelta
}

interface DishT {
  course: string;
  title: (names: Record<string, string | undefined>) => string;
  parts: Part[];
  optional?: boolean;
}

type Family = "legumi" | "pesce" | "uova" | "carne" | "salume" | "formaggio";

interface Template {
  id: string;
  family: Family | null;
  meals: MealName[];
  dishes: DishT[];
  lunchPenalty?: number; // a pranzo è meno tipico
  dinnerFallback?: boolean; // a cena solo se nulla di meglio è possibile
  onlyDurata?: boolean; // piatti senza proteine: solo in modalità "durata"
}

/** Frequenze settimanali (su 7 giorni) tipiche della dieta mediterranea. */
const FREQ: Record<Family, { min?: number; max?: number }> = {
  legumi: { min: 3, max: 4 },
  pesce: { min: 2, max: 3 },
  uova: { max: 3 },
  carne: { max: 2 },
  salume: { max: 1 },
  formaggio: { max: 2 },
};

const P = (key: string, kinds: Kind[], g: number, o: Partial<Part> = {}): Part => ({ key, kinds, g, ...o });
const CEREALI: Kind[] = ["pasta", "cereale"];
const first = (s?: string) => s ?? "";

const CONTORNO: DishT = {
  course: "Contorno",
  optional: true,
  title: (n) => first(n.v),
  parts: [P("v", ["verdura"], 150), P("o", ["olio"], 5, { optional: true })],
};
const PANE: DishT = {
  course: "Pane",
  optional: true,
  title: (n) => first(n.b),
  parts: [P("b", ["pane", "patate"], 50, { byKind: { patate: 150 } })],
};
const FRUTTA: DishT = {
  course: "Frutta",
  optional: true,
  title: (n) => first(n.fr),
  parts: [P("fr", ["frutta", "fruttasecca"], 100, { byKind: { fruttasecca: 30 }, fruit: true })],
};

const secondo = (id: string, family: Family, kind: Kind, g: number): Template => ({
  id,
  family,
  meals: ["Pranzo", "Cena"],
  lunchPenalty: 25,
  dishes: [
    { course: "Secondo", title: (n) => first(n.s), parts: [P("s", [kind], g), P("o", ["olio"], 5, { optional: true })] },
    CONTORNO,
    PANE,
    FRUTTA,
  ],
});

const primo = (id: string, family: Family | null, title: DishT["title"], parts: Part[], onlyDurata = false): Template => ({
  id,
  family,
  meals: ["Pranzo"],
  dinnerFallback: true,
  onlyDurata,
  dishes: [{ course: "Primo", title, parts }, CONTORNO, FRUTTA],
});

const TEMPLATES: Template[] = [
  {
    id: "colazione",
    family: null,
    meals: ["Colazione"],
    dishes: [
      {
        course: "Colazione",
        title: () => "",
        parts: [
          P("bev", ["latte", "yogurt", "bevanda"], 200, { optional: true }),
          P("bis", ["biscotti"], 40, { optional: true }),
          P("fr", ["frutta"], 100, { optional: true, fruit: true }),
          P("dol", ["dolce"], 15, { optional: true, unless: "fr" }),
        ],
      },
    ],
  },
  // primi (pranzo)
  primo("pasta-legumi", "legumi", (n) => `${first(n.c)} e ${first(n.l)}`, [
    P("c", CEREALI, 60), P("l", ["legumi"], 80), P("t", ["pomodoro"], 50, { optional: true }), P("o", ["olio"], 10, { optional: true }),
  ]),
  primo("pasta-pesce", "pesce", (n) => `${first(n.c)} con ${first(n.f)}`, [
    P("c", CEREALI, 80), P("f", ["pesce"], 50), P("t", ["pomodoro"], 80, { optional: true }), P("o", ["olio"], 10, { optional: true }),
  ]),
  primo("pasta-formaggio", "formaggio", (n) => `${first(n.c)}${n.t ? " al pomodoro" : ""} con ${first(n.g)}`, [
    P("c", CEREALI, 80), P("t", ["pomodoro"], 100, { optional: true }), P("g", ["formaggio"], 20), P("o", ["olio"], 10, { optional: true }),
  ]),
  primo("pasta-pomodoro", null, (n) => `${first(n.c)}${n.t ? " al pomodoro" : " in bianco"}`, [
    P("c", CEREALI, 80), P("t", ["pomodoro"], 100, { optional: true }), P("o", ["olio"], 10, { optional: true }),
  ], true),
  primo("pasta-verdure", null, (n) => `${first(n.c)} con ${first(n.v)}`, [
    P("c", CEREALI, 80), P("v", ["verdura"], 100), P("o", ["olio"], 10, { optional: true }),
  ], true),
  // secondi (cena, o pranzo se non c'è un primo)
  secondo("secondo-pesce", "pesce", "pesce", 100),
  secondo("secondo-uova", "uova", "uova", 100),
  secondo("secondo-carne", "carne", "carne", 100),
  secondo("secondo-salume", "salume", "salume", 50),
  secondo("secondo-legumi", "legumi", "legumi", 120),
  secondo("secondo-formaggio", "formaggio", "formaggio", 60),
];

// ---------- tipi del risultato ----------

export interface MealItem {
  productId: string;
  name: string;
  /** grammi totali per tutte le persone */
  grams: number;
  /** grammi a persona */
  perPerson: number;
  category: Category;
  kind: Kind;
  estimatedWeight: boolean;
}

export interface Dish {
  course: string;
  title: string;
  items: MealItem[];
}

export interface Meal {
  name: MealName;
  dishes: Dish[];
  items: MealItem[];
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
  /** quante volte compaiono i piatti "chiave" nel piano */
  stats: Record<Family, number>;
}

// ---------- utilità ----------

const DAY_MS = 86_400_000;
const DEFAULT_WEIGHT = 250; // peso stimato per confezione se manca
const MAX_DAYS = 60;

function addDays(iso: string, n: number): string {
  return new Date(Date.parse(iso + "T00:00:00Z") + n * DAY_MS).toISOString().slice(0, 10);
}
function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z")) / DAY_MS);
}
export function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

interface Stock {
  product: Product;
  category: Category;
  kind: Kind;
  remaining: number;
  estimated: boolean;
}

function makeStocks(products: Product[]): Stock[] {
  return products.map((p) => {
    const category = categoryOf(p);
    return {
      product: p,
      category,
      kind: kindOf(p, category),
      remaining: (p.weightGrams ?? DEFAULT_WEIGHT) * quantityOf(p),
      estimated: p.weightGrams == null,
    };
  });
}

const usable = (s: Stock, date: string) => s.kind !== "altro" && s.remaining > 0 && s.product.expiryDate >= date;

const ENERGIA: Kind[] = ["pasta", "cereale", "pane", "patate", "legumi", "biscotti"];
const PROTEINE: Kind[] = ["legumi", "pesce", "uova", "carne", "salume", "formaggio", "latte", "yogurt"];
const VEGETALI: Kind[] = ["pomodoro", "verdura", "frutta"];
const PROTEINE_PIATTO: Kind[] = ["legumi", "pesce", "uova", "carne", "salume", "formaggio"];

// ---------- composizione di un pasto ----------

interface Ctx {
  stocks: Stock[];
  date: string;
  people: number;
  scale: number;
  mode: PlanMode;
  fruit: { n: number }; // porzioni di frutta già usate oggi
}

interface Composed {
  dishes: Dish[];
  soonest: number; // giorni alla scadenza più vicina tra i prodotti usati
  abundance: number;
}

const FRUIT_PER_DAY = 2;

function takeKind(ctx: Ctx, kind: Kind, amount: number, items: MealItem[]): number {
  let left = amount;
  const avail = ctx.stocks
    .filter((s) => s.kind === kind && usable(s, ctx.date))
    .sort((a, b) => a.product.expiryDate.localeCompare(b.product.expiryDate));
  for (const s of avail) {
    if (left <= 0) break;
    const g = Math.min(left, s.remaining);
    s.remaining -= g;
    left -= g;
    const ex = items.find((i) => i.productId === s.product.id);
    if (ex) {
      ex.grams += g;
      ex.perPerson = ex.grams / ctx.people;
    } else {
      items.push({
        productId: s.product.id,
        name: s.product.name,
        grams: g,
        perPerson: g / ctx.people,
        category: s.category,
        kind,
        estimatedWeight: s.estimated,
      });
    }
  }
  return amount - left;
}

/** Compone un modello consumando le scorte di `ctx.stocks` (da chiamare su una copia per le prove). */
function compose(t: Template, ctx: Ctx): Composed | null {
  const dishes: Dish[] = [];
  let soonest = Infinity;
  let abundance = 0;

  for (const dt of t.dishes) {
    const snapshot = ctx.stocks.map((s) => s.remaining);
    const fruitBefore = ctx.fruit.n;
    const items: MealItem[] = [];
    const picked: Record<string, Kind> = {};
    const names: Record<string, string | undefined> = {};
    let ok = true;
    let ab = 0;

    for (const part of dt.parts) {
      if (part.unless && picked[part.unless]) continue;
      if (part.fruit && ctx.fruit.n >= FRUIT_PER_DAY) {
        if (!part.optional) ok = false;
        if (!part.optional) break;
        continue;
      }
      let best: { kind: Kind; score: number; total: number; need: number } | null = null;
      part.kinds.forEach((kind, idx) => {
        const avail = ctx.stocks.filter((s) => s.kind === kind && usable(s, ctx.date));
        if (!avail.length) return;
        const need = round5((part.byKind?.[kind] ?? part.g) * ctx.people * ctx.scale);
        const total = avail.reduce((x, s) => x + s.remaining, 0);
        if (total < (ctx.mode === "bilanciato" ? need * 0.6 : 1)) return;
        const days = Math.min(...avail.map((s) => daysBetween(ctx.date, s.product.expiryDate)));
        const score = days + idx * 3;
        if (!best || score < best.score) best = { kind, score, total, need };
      });
      if (!best) {
        if (!part.optional) {
          ok = false;
          break;
        }
        continue;
      }
      const b = best as { kind: Kind; total: number; need: number };
      const before = items.length;
      takeKind(ctx, b.kind, Math.min(b.need, b.total), items);
      picked[part.key] = b.kind;
      names[part.key] = items[before]?.name ?? items.find((i) => i.kind === b.kind)?.name;
      if (part.fruit) ctx.fruit.n++;
      if (!part.optional) ab += Math.min(b.total / b.need, 10);
    }

    if (!ok || items.length === 0) {
      ctx.stocks.forEach((s, i) => (s.remaining = snapshot[i]));
      ctx.fruit.n = fruitBefore;
      if (dt.optional) continue;
      return null;
    }
    abundance += ab;
    for (const i of items) {
      const p = ctx.stocks.find((s) => s.product.id === i.productId)!.product;
      soonest = Math.min(soonest, daysBetween(ctx.date, p.expiryDate));
      i.grams = Math.round(i.grams);
      i.perPerson = Math.round((i.grams / ctx.people) * 10) / 10;
    }
    dishes.push({ course: dt.course, title: dt.title(names).trim(), items });
  }
  return { dishes, soonest, abundance };
}

// ---------- simulazione ----------

const MIN_DAY_KCAL = 1000;
const TARGET_DAY_KCAL = 1200;
const DURATA_SCALE = 0.7;
const MEAL_SHARE: Record<MealName, number> = { Colazione: 0.25, Pranzo: 0.4, Cena: 0.35 };
const TOP_UP: Record<MealName, Kind[]> = {
  Colazione: ["biscotti", "dolce"],
  Pranzo: ["pasta", "cereale", "pane", "legumi", "patate"],
  Cena: ["pane", "legumi", "patate", "cereale", "pasta"],
};

interface HistoryEntry {
  day: number;
  meal: MealName;
  family: Family | null;
}

const kcalOf = (items: MealItem[]) => items.reduce((t, i) => t + (i.grams * KCAL100[i.kind]) / 100, 0);

function simulate(products: Product[], people: number, startIso: string, mode: PlanMode): { days: Day[]; history: HistoryEntry[] } {
  const stocks = makeStocks(products);
  const scale = mode === "durata" ? DURATA_SCALE : 1;
  const days: Day[] = [];
  const history: HistoryEntry[] = [];
  const freqW = mode === "durata" ? 0.2 : 1;

  for (let d = 0; d < MAX_DAYS; d++) {
    const date = addDays(startIso, d);
    const snapshot = stocks.map((s) => s.remaining);
    const todayHistory: HistoryEntry[] = [];
    const fruit = { n: 0 };
    const meals: Meal[] = [];

    for (const mealName of ["Colazione", "Pranzo", "Cena"] as MealName[]) {
      const recent = [...history, ...todayHistory];
      const rank = (list: Template[]) => {
        let best: { t: Template; score: number } | null = null;
        for (const t of list) {
          if (t.onlyDurata && mode !== "durata") continue;
          const trial: Ctx = {
            stocks: stocks.map((s) => ({ ...s })),
            date, people, scale, mode, fruit: { ...fruit },
          };
          const c = compose(t, trial);
          if (!c) continue;
          let score = (mealName === "Pranzo" ? t.lunchPenalty ?? 0 : 0) - Math.max(0, 30 - c.soonest);
          if (t.family) {
            const n = recent.filter((h) => h.family === t.family && h.day > d + 1 - 7).length;
            const f = FREQ[t.family];
            if (f.max !== undefined && n >= f.max) score += 60 * freqW;
            if (f.min !== undefined && n < f.min) score -= 10 * freqW;
            const last = recent[recent.length - 1];
            if (last?.family === t.family) score += 10;
            if (recent.some((h) => h.day === d && h.meal === mealName && h.family === t.family)) score += 12;
            if (recent.some((h) => h.day === d && h.meal === "Pranzo" && mealName === "Cena" && h.family === t.family)) score += 8;
          }
          if (mode === "durata") score -= c.abundance;
          if (!best || score < best.score) best = { t, score };
        }
        return best?.t ?? null;
      };

      const normal = TEMPLATES.filter((t) => t.meals.includes(mealName));
      let chosen = rank(normal);
      if (!chosen && mealName === "Cena") chosen = rank(TEMPLATES.filter((t) => t.dinnerFallback));

      let dishes: Dish[] = [];
      if (chosen) {
        const real: Ctx = { stocks, date, people, scale, mode, fruit };
        dishes = compose(chosen, real)?.dishes ?? [];
      }

      if (mode === "durata") {
        const target = TARGET_DAY_KCAL * MEAL_SHARE[mealName] * people;
        const extra: MealItem[] = [];
        for (let guard = 0; guard < 40; guard++) {
          const have = kcalOf(dishes.flatMap((x) => x.items)) + kcalOf(extra);
          if (have >= target) break;
          let pick: Kind | null = null;
          let pickKcal = 0;
          for (const k of TOP_UP[mealName]) {
            const k2 = stocks.filter((s) => s.kind === k && usable(s, date)).reduce((x, s) => x + s.remaining, 0) * KCAL100[k];
            if (k2 > pickKcal) {
              pick = k;
              pickKcal = k2;
            }
          }
          if (!pick) break;
          const missingG = ((target - have) / KCAL100[pick]) * 100;
          const got = takeKind({ stocks, date, people, scale, mode, fruit }, pick, Math.max(5, Math.ceil(missingG)), extra);
          if (got <= 0) break;
        }
        if (extra.length) {
          extra.forEach((i) => {
            i.grams = Math.round(i.grams);
            i.perPerson = Math.round((i.grams / people) * 10) / 10;
          });
          dishes.push({ course: "Integrazione calorica", title: "", items: extra });
        }
      }

      const items = dishes.flatMap((x) => x.items);
      const kinds = new Set(items.map((i) => i.kind));
      meals.push({
        name: mealName,
        dishes,
        items,
        groups: {
          energia: ENERGIA.some((k) => kinds.has(k)),
          proteine: PROTEINE.some((k) => kinds.has(k)),
          vegetali: VEGETALI.some((k) => kinds.has(k)),
        },
        kcalPerPerson: Math.round(kcalOf(items) / people),
      });
      todayHistory.push({ day: d + 1, meal: mealName, family: chosen?.family ?? null });
    }

    let ok: boolean;
    if (mode === "bilanciato") {
      const [, pranzo, cena] = meals;
      const piatto = (m: Meal) => m.items.some((i) => PROTEINE_PIATTO.includes(i.kind));
      ok =
        pranzo.groups.energia && piatto(pranzo) && pranzo.groups.vegetali &&
        piatto(cena) && cena.groups.vegetali;
    } else {
      ok = meals.reduce((t, m) => t + m.kcalPerPerson, 0) >= MIN_DAY_KCAL;
    }
    if (!ok) {
      stocks.forEach((s, i) => (s.remaining = snapshot[i])); // annulla il consumo del giorno
      break;
    }
    days.push({ index: d + 1, date, meals });
    history.push(...todayHistory);
  }
  return { days, history };
}

export function buildPlan(
  products: Product[],
  people: number,
  mode: PlanMode = "bilanciato",
  startIso = todayIso(),
): Plan {
  const warnings: string[] = [];
  const stocks = makeStocks(products);

  const expired = stocks.filter((s) => s.product.expiryDate < startIso && s.kind !== "altro");
  if (expired.length) {
    warnings.push(`${expired.length} prodott${expired.length === 1 ? "o scaduto escluso" : "i scaduti esclusi"} dal piano.`);
  }

  const kinds = new Set(stocks.filter((s) => usable(s, startIso)).map((s) => s.kind));
  const has = (...ks: Kind[]) => ks.some((k) => kinds.has(k));
  const absent: string[] = [];
  if (!has("verdura")) absent.push("verdura da contorno");
  if (!has("frutta", "fruttasecca")) absent.push("frutta");
  if (!has("pasta", "cereale", "pane")) absent.push("pasta, riso o pane");
  if (!has(...PROTEINE_PIATTO)) absent.push("proteine (legumi, pesce, uova, carne o formaggi)");
  if (!has("latte", "yogurt")) absent.push("latte o yogurt");
  if (absent.length) {
    warnings.push(
      `Nella kambusa mancano: ${absent.join(", ")}.` +
        (mode === "bilanciato" ? " Il piano sarà più corto." : " I pasti non saranno del tutto bilanciati."),
    );
  }

  const { days, history } = simulate(products, people, startIso, mode);

  if (mode === "durata" && days.length) {
    warnings.push(`Porzioni ridotte per far durare le scorte (circa ${TARGET_DAY_KCAL} kcal a persona al giorno).`);
  }
  if (days.length === 0) {
    warnings.push(
      mode === "bilanciato"
        ? 'Le scorte non bastano per un giorno completo e bilanciato: prova la modalità "durata delle scorte".'
        : "Le scorte non bastano per un giorno completo.",
    );
  } else if (days.length === MAX_DAYS) {
    warnings.push(`Piano limitato a ${MAX_DAYS} giornate.`);
  } else {
    warnings.push(`Con queste scorte il piano copre ${days.length} giorn${days.length === 1 ? "ata" : "ate"}.`);
  }

  const stats = { legumi: 0, pesce: 0, uova: 0, carne: 0, salume: 0, formaggio: 0 } as Record<Family, number>;
  for (const h of history) if (h.family) stats[h.family]++;
  return { days, warnings, stats };
}
