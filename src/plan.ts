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
  | "pasta" | "ripiena" | "cereale" | "pane" | "patate"
  | "pesce" | "uova" | "carne" | "salume" | "legumi" | "formaggio"
  | "pomodoro" | "verdura" | "zuppa" | "frutta" | "fruttasecca"
  | "latte" | "yogurt" | "bevanda" | "biscotti" | "dolce" | "olio" | "altro";

export const KCAL100: Record<Kind, number> = {
  pasta: 350, ripiena: 300, cereale: 350, pane: 270, patate: 77,
  pesce: 130, uova: 143, carne: 170, salume: 250, legumi: 110, formaggio: 300,
  pomodoro: 25, verdura: 30, zuppa: 35, frutta: 55, fruttasecca: 600,
  latte: 50, yogurt: 65, bevanda: 30, biscotti: 430, dolce: 330, olio: 880, altro: 0,
};

export function kindOf(p: Pick<Product, "name" | "description">, cat: Category): Kind {
  const t = `${p.name} ${p.description}`.toLowerCase();
  switch (cat) {
    case "carboidrati":
      if (/patat/.test(t)) return "patate";
      if (/\bpane\b|bread|pancarr/.test(t)) return "pane";
      if (/farina|flour|semola/.test(t)) return "altro"; // ingrediente, non un piatto
      if (/tortellin|ravioli|cappellett|agnolotti|tortelli|cannelloni/.test(t)) return "ripiena";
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
      if (/minestron|zuppa|vellutata|passato di verdur/.test(t)) return "zuppa";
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
  fallbackKinds?: Kind[]; // usate solo se nessuna di `kinds` è disponibile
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
  parts: [P("v", ["verdura"], 150, { fallbackKinds: ["zuppa"], byKind: { zuppa: 150 } }), P("o", ["olio"], 5, { optional: true })],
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
  primo("pasta-ripiena", null, (n) => `${first(n.r)}${n.t ? " al pomodoro" : ""}`, [
    P("r", ["ripiena"], 100), P("t", ["pomodoro"], 50, { optional: true }), P("o", ["olio"], 10, { optional: true }),
  ]),
  primo("minestra-legumi", "legumi", (n) => `${first(n.z)} con ${first(n.l)}${n.c ? " e " + n.c : ""}`, [
    P("z", ["zuppa"], 250), P("l", ["legumi"], 60), P("c", CEREALI, 40, { optional: true }), P("o", ["olio"], 10, { optional: true }),
  ]),
  primo("pasta-pomodoro", null, (n) => `${first(n.c)}${n.t ? " al pomodoro" : " in bianco"}`, [
    P("c", CEREALI, 80), P("t", ["pomodoro"], 100, { optional: true }), P("o", ["olio"], 10, { optional: true }),
  ], true),
  primo("minestra", null, (n) => `${first(n.z)}${n.c ? " con " + n.c : ""}`, [
    P("z", ["zuppa"], 300), P("c", CEREALI, 40, { optional: true }), P("o", ["olio"], 10, { optional: true }),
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

const ENERGIA: Kind[] = ["pasta", "ripiena", "cereale", "pane", "patate", "legumi", "biscotti"];
const PROTEINE: Kind[] = ["legumi", "pesce", "uova", "carne", "salume", "formaggio", "latte", "yogurt"];
const VEGETALI: Kind[] = ["pomodoro", "verdura", "zuppa", "frutta"];
const PROTEINE_PIATTO: Kind[] = ["ripiena", "legumi", "pesce", "uova", "carne", "salume", "formaggio"];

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
      const choose = (kinds: Kind[]) => {
        let found: { kind: Kind; score: number; total: number; need: number } | null = null;
        kinds.forEach((kind, idx) => {
          const avail = ctx.stocks.filter((s) => s.kind === kind && usable(s, ctx.date));
          if (!avail.length) return;
          const need = round5((part.byKind?.[kind] ?? part.g) * ctx.people * ctx.scale);
          const total = avail.reduce((x, s) => x + s.remaining, 0);
          if (total < (ctx.mode === "bilanciato" ? need * 0.6 : 1)) return;
          const days = Math.min(...avail.map((s) => daysBetween(ctx.date, s.product.expiryDate)));
          const score = days + idx * 3;
          if (!found || score < found.score) found = { kind, score, total, need };
        });
        return found as { kind: Kind; score: number; total: number; need: number } | null;
      };
      let best = choose(part.kinds);
      if (!best && part.fallbackKinds) best = choose(part.fallbackKinds);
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
/** modalità "durata": kcal minime a persona al giorno perché un piano sia considerato accettabile */
const MIN_DURATA_KCAL = 600;
/** obiettivi di kcal a persona al giorno provati in modalità "durata" (si tiene il più lungo) */
const TARGETS = [1200, 1100, 1000, 900, 800];
const DURATA_SCALE = 0.7;
const MEAL_SHARE: Record<MealName, number> = { Colazione: 0.25, Pranzo: 0.4, Cena: 0.35 };
const TOP_UP: Record<MealName, Kind[]> = {
  Colazione: ["biscotti", "dolce"],
  Pranzo: ["pasta", "cereale", "ripiena", "pane", "legumi", "patate"],
  Cena: ["pane", "legumi", "patate", "cereale", "pasta", "ripiena"],
};

interface HistoryEntry {
  day: number;
  meal: MealName;
  family: Family | null;
  id?: string; // modello usato
}

const kcalOf = (items: MealItem[]) => items.reduce((t, i) => t + (i.grams * KCAL100[i.kind]) / 100, 0);

function groupsOf(items: MealItem[]) {
  const kinds = new Set(items.map((i) => i.kind));
  return {
    energia: ENERGIA.some((k) => kinds.has(k)),
    proteine: PROTEINE.some((k) => kinds.has(k)),
    vegetali: VEGETALI.some((k) => kinds.has(k)),
  };
}
const hasPiatto = (items: MealItem[]) => items.some((i) => PROTEINE_PIATTO.includes(i.kind));

/** Pranzo e cena sono "bilanciati" se coprono energia, proteine e vegetali (la cena può non avere energia). */
function balancedDay(lunch: MealItem[], dinner: MealItem[]): boolean {
  const l = groupsOf(lunch);
  const d = groupsOf(dinner);
  return l.energia && hasPiatto(lunch) && l.vegetali && hasPiatto(dinner) && d.vegetali;
}

function simulate(products: Product[], people: number, startIso: string, mode: PlanMode, targetKcal = TARGETS[0], scaleOverride?: number): { days: Day[]; history: HistoryEntry[] } {
  const stocks = makeStocks(products);
  const scale = scaleOverride ?? (mode === "durata" ? DURATA_SCALE : 1);
  const days: Day[] = [];
  const history: HistoryEntry[] = [];
  const freqW = mode === "durata" ? 0.2 : 1;

  for (let d = 0; d < MAX_DAYS; d++) {
    const date = addDays(startIso, d);
    const snapshot = stocks.map((s) => s.remaining);
    const todayHistory: HistoryEntry[] = [];
    const fruit = { n: 0 };
    const meals: Meal[] = [];

    const trialCtx = (from: Stock[], f: { n: number }): Ctx => ({
      stocks: from.map((s) => ({ ...s })),
      date, people, scale, mode, fruit: { ...f },
    });

    /** punteggio di un modello già composto (più basso = meglio) */
    const scoreOf = (t: Template, c: Composed, mealName: MealName, recent: HistoryEntry[]): number => {
      let score = (mealName === "Pranzo" ? t.lunchPenalty ?? 0 : 0) - Math.max(0, 30 - c.soonest);
      // lo stesso piatto nello stesso pasto di ieri o dell'altro ieri
      if (recent.some((h) => h.meal === mealName && h.id === t.id && h.day === d)) score += 20;
      if (recent.some((h) => h.meal === mealName && h.id === t.id && h.day === d - 1)) score += 8;
      if (t.family) {
        const n = recent.filter((h) => h.family === t.family && h.day > d + 1 - 7).length;
        const f = FREQ[t.family];
        if (f.max !== undefined && n >= f.max) score += 60 * freqW;
        if (f.min !== undefined && n < f.min) score -= 10 * freqW;
        const last = recent[recent.length - 1];
        if (last?.family === t.family) score += 10;
        if (recent.some((h) => h.day === d + 1 && h.meal === mealName && h.family === t.family)) score += 12;
        if (mealName === "Cena" && recent.some((h) => h.day === d + 1 && h.meal === "Pranzo" && h.family === t.family)) score += 8;
      }
      if (mode === "durata") score -= c.abundance;
      return score;
    };

    const candidates = (mealName: MealName): Template[][] => {
      const normal = TEMPLATES.filter((t) => t.meals.includes(mealName) && !(t.onlyDurata && mode !== "durata"));
      const fallback =
        mealName === "Cena" ? TEMPLATES.filter((t) => t.dinnerFallback && !(t.onlyDurata && mode !== "durata")) : [];
      return [normal, fallback];
    };

    /** il modello migliore per un pasto, dato lo stato corrente */
    const bestFor = (mealName: MealName, recent: HistoryEntry[], from: Stock[], f: { n: number }) => {
      for (const list of candidates(mealName)) {
        let best: { t: Template; score: number } | null = null;
        for (const t of list) {
          const c = compose(t, trialCtx(from, f));
          if (!c) continue;
          const score = scoreOf(t, c, mealName, recent);
          if (!best || score < best.score) best = { t, score };
        }
        if (best) return best.t;
      }
      return null;
    };

    // colazione
    const breakfast = bestFor("Colazione", history, stocks, fruit);
    const breakfastDishes = breakfast ? compose(breakfast, { stocks, date, people, scale, mode, fruit })?.dishes ?? [] : [];
    todayHistory.push({ day: d + 1, meal: "Colazione", family: null });

    // pranzo e cena: in modalità bilanciata si provano le coppie e si tiene la migliore giornata valida,
    // così il pranzo non consuma tutto ciò che serve alla cena
    let lunchT: Template | null = null;
    let dinnerT: Template | null = null;
    const recentBase = [...history, ...todayHistory];
    if (mode === "bilanciato") {
      let bestPair: { l: Template; dn: Template; score: number } | null = null;
      const cenaLists = candidates("Cena");
      for (const lList of candidates("Pranzo")) {
        for (const l of lList) {
          const lctx = trialCtx(stocks, fruit);
          const lc = compose(l, lctx);
          if (!lc) continue;
          const lItems = lc.dishes.flatMap((x) => x.items);
          const lScore = scoreOf(l, lc, "Pranzo", recentBase);
          const recentL = [...recentBase, { day: d + 1, meal: "Pranzo" as MealName, family: l.family, id: l.id }];
          for (const dList of cenaLists) {
            for (const dn of dList) {
              const dctx = trialCtx(lctx.stocks, lctx.fruit);
              const dc = compose(dn, dctx);
              if (!dc) continue;
              if (!balancedDay(lItems, dc.dishes.flatMap((x) => x.items))) continue;
              const score = lScore + scoreOf(dn, dc, "Cena", recentL) + (dList === cenaLists[1] ? 30 : 0);
              if (!bestPair || score < bestPair.score) bestPair = { l, dn, score };
            }
          }
        }
      }
      if (bestPair) {
        lunchT = bestPair.l;
        dinnerT = bestPair.dn;
      }
    }

    const real: Ctx = { stocks, date, people, scale, mode, fruit };
    const build = (mealName: MealName, t: Template | null, dishes0?: Dish[]): Meal => {
      let dishes: Dish[] = dishes0 ?? (t ? compose(t, real)?.dishes ?? [] : []);
      if (mode === "durata") {
        const target = targetKcal * MEAL_SHARE[mealName] * people;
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
          if (takeKind(real, pick, Math.max(5, Math.ceil(missingG)), extra) <= 0) break;
        }
        if (extra.length) {
          extra.forEach((i) => {
            i.grams = Math.round(i.grams);
            i.perPerson = Math.round((i.grams / people) * 10) / 10;
          });
          dishes = [...dishes, { course: "Integrazione calorica", title: "", items: extra }];
        }
      }
      const items = dishes.flatMap((x) => x.items);
      return {
        name: mealName,
        dishes,
        items,
        groups: groupsOf(items),
        kcalPerPerson: Math.round(kcalOf(items) / people),
      };
    };

    meals.push(build("Colazione", null, breakfastDishes));
    for (const mealName of ["Pranzo", "Cena"] as MealName[]) {
      let t = mealName === "Pranzo" ? lunchT : dinnerT;
      if (!t) t = bestFor(mealName, [...history, ...todayHistory], stocks, fruit); // durata, o nessuna coppia valida
      meals.push(build(mealName, t));
      todayHistory.push({ day: d + 1, meal: mealName, family: t?.family ?? null, id: t?.id });
    }

    let ok: boolean;
    if (mode === "bilanciato") {
      ok = balancedDay(meals[1].items, meals[2].items);
    } else {
      ok = meals.reduce((t, m) => t + m.kcalPerPerson, 0) >= Math.min(MIN_DAY_KCAL, targetKcal);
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
  if (!has("verdura", "zuppa")) absent.push("verdura da contorno");
  if (!has("frutta", "fruttasecca")) absent.push("frutta");
  if (!has("pasta", "ripiena", "cereale", "pane")) absent.push("pasta, riso o pane");
  if (!has(...PROTEINE_PIATTO)) absent.push("proteine (legumi, pesce, uova, carne o formaggi)");
  if (!has("latte", "yogurt")) absent.push("latte o yogurt");
  if (absent.length) {
    warnings.push(
      `Nella kambusa mancano: ${absent.join(", ")}.` +
        (mode === "bilanciato" ? " Il piano sarà più corto." : " I pasti non saranno del tutto bilanciati."),
    );
  }

  const avgKcal = (ds: Day[]) =>
    ds.length ? ds.reduce((t, d) => t + d.meals.reduce((x, m) => x + m.kcalPerPerson, 0), 0) / ds.length : 0;

  let { days, history } = simulate(products, people, startIso, mode);
  if (mode === "durata") {
    // candidati: pasti bilanciati con porzioni via via ridotte, oppure giornate "piene" di kcal con integrazione.
    // Si tiene il piano più lungo (a parità, quello con più calorie), quindi mai più corto del bilanciato.
    // un piano è "accettabile" se garantisce almeno MIN_DURATA_KCAL a persona al giorno
    type Cand = { days: Day[]; history: HistoryEntry[]; note: string; avg: number };
    const cands: Cand[] = [];
    days = [];
    history = [];
    const consider = (r: { days: Day[]; history: HistoryEntry[] }, note: string) => {
      if (r.days.length) cands.push({ ...r, note, avg: avgKcal(r.days) });
    };
    for (const sc of [1, 0.9, 0.8, 0.7, 0.6, 0.5]) {
      consider(
        simulate(products, people, startIso, "bilanciato", TARGETS[0], sc),
        sc < 1 ? `Pasti bilanciati con porzioni ridotte al ${Math.round(sc * 100)}% per far durare le scorte.` : "",
      );
    }
    for (const target of TARGETS) {
      consider(
        simulate(products, people, startIso, "durata", target),
        `Porzioni ridotte e integrate con i cibi più abbondanti, per far durare le scorte (circa ${target} kcal a persona al giorno).`,
      );
    }
    const ok = cands.filter((c) => c.avg >= MIN_DURATA_KCAL);
    const best = (ok.length ? ok : cands).reduce<Cand | null>((b, c) => {
      if (!b) return c;
      if (ok.length) return c.days.length > b.days.length || (c.days.length === b.days.length && c.avg > b.avg) ? c : b;
      return c.avg > b.avg || (c.avg === b.avg && c.days.length > b.days.length) ? c : b; // nessuno basta: il più nutriente
    }, null);
    if (best) {
      ({ days, history } = best);
      if (best.note) warnings.push(best.note);
    }
  }
  if (days.length) {
    const avg = Math.round(avgKcal(days) / 10) * 10;
    if (avg < 1200) {
      warnings.push(
        `Attenzione: circa ${avg} kcal a persona al giorno, molto sotto il fabbisogno di un adulto (1800–2200). ` +
          `Le scorte sono poche per ${people} ${people === 1 ? "persona" : "persone"}: bastano per pochi giorni o per pasti ridotti.`,
      );
    }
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
