import type { Category, Product } from "./types";

export const CATEGORY_LABELS: Record<Category, string> = {
  carboidrati: "Pasta, riso, pane, patate",
  colazione: "Biscotti e cereali",
  legumi: "Legumi",
  proteine: "Carne, pesce, uova",
  latte: "Latte, yogurt, bevande",
  formaggi: "Formaggi",
  verdura: "Verdura e pomodoro",
  frutta: "Frutta e frutta secca",
  dolci: "Dolci e spalmabili",
  condimenti: "Olio, burro, condimenti",
  acqua: "Acqua",
  infanzia: "Alimenti per l'infanzia",
  animali: "Cibo per animali",
  altro: "Altro",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

// Il primo match vince: l'ordine conta (es. "cioccolato al latte" → dolci, non latte).
const RULES: [Category, RegExp][] = [
  ["acqua", /^\s*acqua\b|acqua (minerale|naturale|frizzante|oligominerale|potabile)|mineral water|\bbottled water\b|^\s*water\b/],
  ["infanzia", /omogeneizzat|latte in polvere|latte formulato|pappa|svezzamento|baby food|\binfant/],
  ["animali", /\bcane\b|\bgatto\b|crocchette|pet food|cibo per (cani|gatti|animali)/],
  ["dolci", /cioccolat|nutella|marmellat|confettur|miele|zucchero|crema (di )?nocciol|spread|chocolate|honey|\bjam\b|sugar|dolce|caramell/],
  ["colazione", /biscott|fette biscottate|corn ?flakes|cereali|muesli|brioche|merendin|cracker|grissin|wafer|cookie|biscuit|cereal|granola|plumcake|crostata/],
  ["condimenti", /\bolio\b|\boil\b|burro|butter|margarina|maionese|mayonn|pesto|aceto|vinegar|\bsale\b|\bsalt\b|ketchup|senape/],
  ["legumi", /fagiol|\bceci\b|lenticch|piselli|\bfave\b|legum|\bsoia\b|beans|chickpea|lentil|\bpeas\b/],
  ["proteine", /carne|manzo|pollo|tacchino|maiale|prosciutt|salame|bresaola|wurstel|salsicc|tonno|sgombro|salmone|sardin|acciug|pesce|merluzz|\buov[ao]\b|\begg|\btuna\b|chicken|\bbeef\b|\bpork\b|\bfish\b|mackerel|\bham\b|sausage/],
  ["formaggi", /formaggi|parmigiano|\bgrana\b|mozzarell|ricotta|pecorino|provol|gorgonzola|asiago|cheese|philadelphia|stracchino|sottilett/],
  ["carboidrati", /pasta|spaghett|penne|fusilli|rigaton|maccheron|tagliatell|\briso\b|risotto|farro|\borzo perlato|couscous|cuscus|polenta|farina|\bpane\b|patat|gnocchi|semola|quinoa|bulgur|noodle|\brice\b|bread|flour|tortell|ravioli|spaghetti/],
  ["latte", /\blatte\b|milk|yogurt|yoghurt|kefir|succo|juice|\btè\b|\bthe\b|\btea\b|caff[eè]|coffee|camomilla|tisana|bevanda/],
  ["verdura", /verdur|pomodor|passata|pelati|\bpolpa\b|insalata|zucchin|carot|spinaci|melanzan|peperon|cipoll|funghi|minestron|tomato|vegetable|salad|spinach|zucchini|\bmais\b/],
  ["frutta", /frutta|\bmel[ae]\b|\bper[ae]\b|banan|aranc|mandarin|pesche|albicocc|\buva\b|fragol|kiwi|\bnoci\b|mandorl|nocciol|arachid|uvetta|datteri|\bfruit|apple|orange|\bnuts\b|almond|peach/],
];

export function guessCategory(...texts: (string | undefined | null)[]): Category {
  const t = texts.filter(Boolean).join(" ").toLowerCase();
  for (const [cat, re] of RULES) if (re.test(t)) return cat;
  return "altro";
}

export function categoryOf(p: Product): Category {
  return p.category ?? guessCategory(p.name, p.description);
}
