import { categoryOf } from "./categories";
import { DOC_ITEMS, DOCS_ID, DOCS_LABEL, SECTION_LABELS, SECTIONS, REQUIREMENTS, isEnabled, neededFor, type Requirement, type StandardOverrides } from "./standard";
import { KCAL100, kindOf, type Kind } from "./plan";
import { quantityOf, sectionOf, type Product, type Profile, type Section } from "./types";

export const EXPIRING_DAYS = 90; // "in scadenza": entro 90 giorni
const DEFAULT_WEIGHT = 250; // peso stimato di una confezione senza peso
/** l'olio conta al massimo per questa quota delle kcal richieste (non si vive d'olio) */
const OIL_SHARE = 0.1;
/** cibo mangiabile senza cottura */
const READY: Kind[] = ["biscotti", "dolce", "pesce", "carne", "salume", "legumi", "frutta", "fruttasecca", "pane", "formaggio", "latte", "yogurt", "verdura"];

export type Status = "ok" | "good" | "warn" | "bad";

export interface ReqResult {
  req: Requirement;
  needed: number;
  have: number;
  /** quanto di `have` scade entro EXPIRING_DAYS */
  expiring: number;
  pct: number; // 0..1
  missing: number;
}

export interface SectionResult {
  id: Section | typeof DOCS_ID;
  label: string;
  pct: number;
  reqs: ReqResult[];
}

export interface Evaluation {
  total: number; // 0..1
  status: Status;
  sections: SectionResult[];
  /** requisiti non soddisfatti, dal più importante */
  missing: ReqResult[];
  /** prodotti già scaduti */
  expired: Product[];
  /** prodotti che scadono entro EXPIRING_DAYS */
  expiring: Product[];
  /** almeno un elemento essenziale sotto il 50% */
  criticalGap: boolean;
}

export function statusOf(pct: number): Status {
  if (pct >= 0.95) return "ok";
  if (pct >= 0.75) return "good";
  if (pct >= 0.5) return "warn";
  return "bad";
}

export const STATUS_LABEL: Record<Status, string> = {
  ok: "Dotazione adeguata",
  good: "Quasi adeguata",
  warn: "Da migliorare",
  bad: "Insufficiente",
};

function daysUntil(todayIso: string, iso: string): number {
  return Math.round((Date.parse(iso + "T00:00:00Z") - Date.parse(todayIso + "T00:00:00Z")) / 86_400_000);
}

const hasExpiry = (p: Product) => !!p.expiryDate;
export const isExpired = (p: Product, todayIso: string) => hasExpiry(p) && p.expiryDate < todayIso;
export const isExpiring = (p: Product, todayIso: string) =>
  hasExpiry(p) && p.expiryDate >= todayIso && daysUntil(todayIso, p.expiryDate) <= EXPIRING_DAYS;

/** kcal stimate di una voce di cibo (peso × quantità × kcal/100 g del tipo di alimento). */
export function kcalOf(p: Product): { kcal: number; kind: Kind } {
  const kind = kindOf(p, categoryOf(p));
  const grams = (p.weightGrams ?? DEFAULT_WEIGHT) * quantityOf(p);
  return { kcal: (grams * KCAL100[kind]) / 100, kind };
}

/** Quanto c'è di un requisito, e quanto di questo scade presto. */
function measure(req: Requirement, items: Product[], needed: number, todayIso: string): { have: number; expiring: number } {
  const live = items.filter((p) => !isExpired(p, todayIso));
  const sum = (list: Product[], f: (p: Product) => number) => list.reduce((t, p) => t + f(p), 0);
  const soon = (p: Product) => isExpiring(p, todayIso);

  switch (req.measure) {
    case "acqua": {
      const water = live.filter((p) => sectionOf(p) === "cibo" && categoryOf(p) === "acqua");
      const liters = (p: Product) => ((p.weightGrams ?? 1000) * quantityOf(p)) / 1000; // 1 g ≈ 1 ml
      return { have: sum(water, liters), expiring: sum(water.filter(soon), liters) };
    }
    case "kcal":
    case "kcal_pronto":
    case "kcal_gf": {
      let food = live.filter((p) => sectionOf(p) === "cibo");
      if (req.measure === "kcal_gf") food = food.filter((p) => p.glutenFree);
      const energy = (p: Product) => {
        const { kcal, kind } = kcalOf(p);
        if (req.measure === "kcal_pronto" && !READY.includes(kind)) return 0;
        return kcal;
      };
      // l'olio conta fino a una quota delle kcal richieste
      const oil = sum(food.filter((p) => kcalOf(p).kind === "olio"), energy);
      const others = food.filter((p) => kcalOf(p).kind !== "olio");
      const cap = needed * OIL_SHARE;
      const total = sum(others, energy) + Math.min(oil, cap);
      return { have: total, expiring: sum(others.filter(soon), energy) };
    }
    default: {
      const match = live.filter((p) => {
        const sec = sectionOf(p);
        if (req.categories) return sec === "cibo" && req.categories.includes(categoryOf(p));
        return sec === req.section && !!p.itemType && !!req.types?.includes(p.itemType);
      });
      return { have: sum(match, quantityOf), expiring: sum(match.filter(soon), quantityOf) };
    }
  }
}

export function evaluate(
  products: Product[],
  profile: Profile,
  overrides: StandardOverrides,
  docs: Record<string, boolean>,
  todayIso: string,
): Evaluation {
  const results: ReqResult[] = [];
  for (const req of REQUIREMENTS) {
    if (!isEnabled(req, overrides)) continue;
    const needed = neededFor(req, profile, overrides);
    if (needed <= 0) continue;
    const { have, expiring } = measure(req, products, needed, todayIso);
    results.push({ req, needed, have, expiring, pct: Math.min(1, have / needed), missing: Math.max(0, needed - have) });
  }

  const bySection = (s: Section): SectionResult => {
    const reqs = results.filter((r) => r.req.section === s);
    const w = reqs.reduce((t, r) => t + r.req.weight, 0);
    return { id: s, label: SECTION_LABELS[s], pct: w ? reqs.reduce((t, r) => t + r.pct * r.req.weight, 0) / w : 1, reqs };
  };
  const sections: SectionResult[] = SECTIONS.map(bySection);

  // checklist documenti: ogni voce vale 1 (peso 1)
  const docPct = DOC_ITEMS.length ? DOC_ITEMS.filter((d) => docs[d.id]).length / DOC_ITEMS.length : 1;
  const docWeight = DOC_ITEMS.length;

  const totalWeight = results.reduce((t, r) => t + r.req.weight, 0) + docWeight;
  const total = (results.reduce((t, r) => t + r.pct * r.req.weight, 0) + docPct * docWeight) / totalWeight;
  sections.push({ id: DOCS_ID, label: DOCS_LABEL, pct: docPct, reqs: [] });

  const missing = results
    .filter((r) => r.pct < 1)
    .sort((a, b) => (1 - b.pct) * b.req.weight - (1 - a.pct) * a.req.weight);

  return {
    total,
    status: statusOf(total),
    sections,
    missing,
    expired: products.filter((p) => isExpired(p, todayIso)),
    expiring: products.filter((p) => isExpiring(p, todayIso)).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
    criticalGap: results.some((r) => r.req.critical && r.pct < 0.5),
  };
}

// ---------- testi ----------

const nf = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });
export const fmtNum = (n: number) => nf.format(n);

/** "4,5 L", "2 pz", "2.500 kcal" */
export function fmtQty(req: Requirement, n: number): string {
  const v = req.measure === "count" ? Math.max(0, Math.ceil(n - 1e-9)) : req.measure === "acqua" ? n : Math.round(n / 100) * 100;
  return `${fmtNum(v)} ${req.unit}`;
}

/** Frase di suggerimento per un requisito non soddisfatto. */
export function suggestion(r: ReqResult): string {
  const { req, missing } = r;
  if (req.measure === "acqua") return `Acqua: mancano ${fmtQty(req, missing)} (servono ${fmtQty(req, r.needed)}, hai ${fmtQty(req, r.have)}).`;
  if (req.measure === "count") {
    return `${req.label}: mancano ${fmtQty(req, missing)} (servono ${fmtQty(req, r.needed)}, ne hai ${fmtQty(req, r.have)}).`;
  }
  const kg = missing / 3.5 / 1000; // ~350 kcal/100 g
  return `${req.label}: mancano circa ${fmtQty(req, missing)} (≈ ${fmtNum(Math.round(kg * 10) / 10)} kg di cibo secco o scatolame).`;
}
