import type { Category, Profile, Section } from "./types";

/**
 * Dotazione minima di emergenza per 72 ore.
 * I valori sono INDICATIVI, ispirati a linee guida generali di protezione civile e Croce Rossa
 * (acqua ~3 L a persona al giorno, ~2000 kcal a persona al giorno, kit di primo soccorso,
 * luce, radio, mezzi di ricarica, fornello): non sono consigli medici né una norma.
 */

export const SECTION_LABELS: Record<Section, string> = {
  cibo: "Cibo e acqua",
  pronto_soccorso: "Pronto soccorso e medicinali",
  comunicazione: "Comunicazione",
  luce_gas: "Luce e gas",
  igiene_riparo: "Igiene e riparo",
};
export const SECTIONS = Object.keys(SECTION_LABELS) as Section[];

/** Sezione fittizia per la checklist dei documenti (senza quantità). */
export const DOCS_ID = "documenti";
export const DOCS_LABEL = "Documenti e contatti";

// ---------- tipi di oggetto (sezioni non alimentari) ----------

export interface ItemType {
  id: string;
  section: Exclude<Section, "cibo">;
  label: string;
  unit: string; // come si conta: "pz", "conf.", "set", "kit"
  expires?: boolean; // di solito ha una scadenza (si suggerisce di inserirla)
}

export const ITEM_TYPES: ItemType[] = [
  // pronto soccorso
  { id: "kit_primo_soccorso", section: "pronto_soccorso", label: "Kit di primo soccorso completo", unit: "kit", expires: true },
  { id: "disinfettante", section: "pronto_soccorso", label: "Disinfettante", unit: "pz", expires: true },
  { id: "cerotti", section: "pronto_soccorso", label: "Cerotti assortiti", unit: "conf.", expires: true },
  { id: "garze_bende", section: "pronto_soccorso", label: "Garze e bende", unit: "conf.", expires: true },
  { id: "guanti", section: "pronto_soccorso", label: "Guanti monouso", unit: "conf." },
  { id: "termometro", section: "pronto_soccorso", label: "Termometro", unit: "pz" },
  { id: "mascherine", section: "pronto_soccorso", label: "Mascherine", unit: "pz" },
  { id: "farmaci_banco", section: "pronto_soccorso", label: "Antidolorifico / antifebbrile da banco", unit: "conf.", expires: true },
  { id: "medicinali_personali", section: "pronto_soccorso", label: "Medicinali personali (terapie in corso)", unit: "conf.", expires: true },
  { id: "presidi_personali", section: "pronto_soccorso", label: "Presidi personali di scorta (occhiali, batterie per protesi…)", unit: "pz" },
  { id: "altro_ps", section: "pronto_soccorso", label: "Altro (pronto soccorso)", unit: "pz" },
  // comunicazione
  { id: "radio", section: "comunicazione", label: "Radio a pile o a dinamo", unit: "pz" },
  { id: "power_bank", section: "comunicazione", label: "Power bank / caricabatterie portatile", unit: "pz" },
  { id: "fischietto", section: "comunicazione", label: "Fischietto", unit: "pz" },
  { id: "altro_com", section: "comunicazione", label: "Altro (comunicazione)", unit: "pz" },
  // luce e gas
  { id: "torcia", section: "luce_gas", label: "Torcia (a LED, pile o dinamo)", unit: "pz" },
  { id: "lanterna", section: "luce_gas", label: "Lanterna / lampada da campeggio", unit: "pz" },
  { id: "pile", section: "luce_gas", label: "Pile di ricambio", unit: "set", expires: true },
  { id: "fornello", section: "luce_gas", label: "Fornello da campeggio", unit: "pz" },
  { id: "gas", section: "luce_gas", label: "Cartuccia o bombola di gas", unit: "pz", expires: true },
  { id: "accendino", section: "luce_gas", label: "Accendino / fiammiferi", unit: "pz" },
  { id: "altro_luce", section: "luce_gas", label: "Altro (luce e gas)", unit: "pz" },
  // igiene e riparo
  { id: "coperta_termica", section: "igiene_riparo", label: "Coperta termica / coperta", unit: "pz" },
  { id: "kit_igiene", section: "igiene_riparo", label: "Kit igiene personale", unit: "kit", expires: true },
  { id: "carta_igienica", section: "igiene_riparo", label: "Carta igienica (rotoli)", unit: "pz" },
  { id: "sacchi", section: "igiene_riparo", label: "Sacchi per rifiuti", unit: "conf." },
  { id: "salviette", section: "igiene_riparo", label: "Salviette umidificate", unit: "conf.", expires: true },
  { id: "vestiti", section: "igiene_riparo", label: "Cambio di vestiti e biancheria", unit: "set" },
  { id: "pannolini", section: "igiene_riparo", label: "Pannolini", unit: "pz" },
  { id: "altro_igiene", section: "igiene_riparo", label: "Altro (igiene e riparo)", unit: "pz" },
];

export const typesOf = (section: Section): ItemType[] => ITEM_TYPES.filter((t) => t.section === section);
export const typeById = (id?: string): ItemType | undefined => ITEM_TYPES.find((t) => t.id === id);

// ---------- requisiti dello standard ----------

export type Measure =
  | "acqua" // litri
  | "kcal" // calorie di tutto il cibo
  | "kcal_pronto" // calorie del cibo mangiabile senza cottura
  | "kcal_gf" // calorie del cibo senza glutine
  | "count"; // numero di pezzi di certi tipi / categorie

/** Chi moltiplica la quantità: ogni chiave è un conteggio del profilo (o "nucleo" = 1). */
export type PerKey = "persona" | "neonato" | "anziano" | "animale" | "celiaco" | "nucleo";
export const PER_LABELS: Record<PerKey, string> = {
  persona: "a persona",
  neonato: "per neonato",
  anziano: "per anziano",
  animale: "per animale",
  celiaco: "per celiaco",
  nucleo: "per nucleo",
};

export interface Requirement {
  id: string;
  section: Section;
  label: string;
  measure: Measure;
  /** per `count`: tipi di oggetto (sezioni non alimentari) */
  types?: string[];
  /** per `count` nella sezione cibo: categorie */
  categories?: Category[];
  per: Partial<Record<PerKey, number>>;
  unit: string;
  /** importanza nella valutazione */
  weight: number;
  /** elemento essenziale */
  critical?: boolean;
  hint: string;
}

export const REQUIREMENTS: Requirement[] = [
  // cibo e acqua
  { id: "acqua", section: "cibo", label: "Acqua", measure: "acqua", per: { persona: 9, animale: 4.5 }, unit: "L", weight: 10, critical: true,
    hint: "Acqua in bottiglia: circa 3 litri a persona al giorno (bere, cucinare, igiene minima)." },
  { id: "cibo", section: "cibo", label: "Cibo a lunga conservazione", measure: "kcal", per: { persona: 6000 }, unit: "kcal", weight: 8, critical: true,
    hint: "Scatolame, legumi, pasta, riso, biscotti, frutta secca: circa 2000 kcal a persona al giorno." },
  { id: "cibo_pronto", section: "cibo", label: "Cibo pronto, senza cottura", measure: "kcal_pronto", per: { persona: 2000 }, unit: "kcal", weight: 4,
    hint: "Almeno un giorno di cibo che non richiede cottura (tonno, legumi in scatola, biscotti, frutta secca): utile se manca il gas." },
  { id: "cibo_gf", section: "cibo", label: "Cibo senza glutine", measure: "kcal_gf", per: { celiaco: 6000 }, unit: "kcal", weight: 6,
    hint: "Per i celiaci: cibo senza glutine per tutti e tre i giorni. Spunta «Senza glutine» sui prodotti." },
  { id: "infanzia", section: "cibo", label: "Alimenti per l'infanzia", measure: "count", categories: ["infanzia"], per: { neonato: 6 }, unit: "conf.", weight: 6, critical: true,
    hint: "Latte in polvere, omogeneizzati, pappe: circa 2 confezioni al giorno per neonato." },
  { id: "cibo_animali", section: "cibo", label: "Cibo per animali", measure: "count", categories: ["animali"], per: { animale: 1 }, unit: "conf.", weight: 3,
    hint: "Scorta di cibo per almeno 3 giorni per ogni animale." },
  // pronto soccorso
  { id: "kit_ps", section: "pronto_soccorso", label: "Kit di primo soccorso", measure: "count", types: ["kit_primo_soccorso"], per: { nucleo: 1 }, unit: "kit", weight: 7, critical: true,
    hint: "Un kit completo (o equivalente) per il nucleo." },
  { id: "disinfettante", section: "pronto_soccorso", label: "Disinfettante", measure: "count", types: ["disinfettante"], per: { nucleo: 1 }, unit: "pz", weight: 3, hint: "Per pulire ferite e mani." },
  { id: "cerotti", section: "pronto_soccorso", label: "Cerotti", measure: "count", types: ["cerotti"], per: { nucleo: 1 }, unit: "conf.", weight: 2, hint: "Almeno una confezione assortita." },
  { id: "garze", section: "pronto_soccorso", label: "Garze e bende", measure: "count", types: ["garze_bende"], per: { nucleo: 1 }, unit: "conf.", weight: 2, hint: "Almeno una confezione." },
  { id: "guanti", section: "pronto_soccorso", label: "Guanti monouso", measure: "count", types: ["guanti"], per: { nucleo: 1 }, unit: "conf.", weight: 1, hint: "Una confezione." },
  { id: "termometro", section: "pronto_soccorso", label: "Termometro", measure: "count", types: ["termometro"], per: { nucleo: 1 }, unit: "pz", weight: 2, hint: "Uno per il nucleo." },
  { id: "mascherine", section: "pronto_soccorso", label: "Mascherine", measure: "count", types: ["mascherine"], per: { persona: 3 }, unit: "pz", weight: 2, hint: "Circa 3 a persona." },
  { id: "farmaci_banco", section: "pronto_soccorso", label: "Antidolorifico / antifebbrile", measure: "count", types: ["farmaci_banco"], per: { nucleo: 1 }, unit: "conf.", weight: 2,
    hint: "Farmaci da banco di uso comune, secondo le indicazioni del tuo medico o farmacista." },
  { id: "medicinali", section: "pronto_soccorso", label: "Medicinali personali", measure: "count", types: ["medicinali_personali"], per: { nucleo: 1 }, unit: "conf.", weight: 5,
    hint: "Se qualcuno è in terapia: scorta per almeno 3 giorni (meglio una settimana). Se non serve, disattiva la voce in Impostazioni." },
  { id: "presidi", section: "pronto_soccorso", label: "Presidi personali di scorta", measure: "count", types: ["presidi_personali"], per: { anziano: 1 }, unit: "pz", weight: 3,
    hint: "Per gli anziani: occhiali di scorta, batterie per apparecchi acustici o protesi." },
  // comunicazione
  { id: "radio", section: "comunicazione", label: "Radio a pile o a dinamo", measure: "count", types: ["radio"], per: { nucleo: 1 }, unit: "pz", weight: 6, critical: true,
    hint: "Per ricevere le comunicazioni ufficiali anche senza corrente né rete." },
  { id: "power_bank", section: "comunicazione", label: "Power bank", measure: "count", types: ["power_bank"], per: { nucleo: 1, persona: 0.25 }, unit: "pz", weight: 5,
    hint: "Tienilo carico: per ricaricare il telefono." },
  { id: "fischietto", section: "comunicazione", label: "Fischietto", measure: "count", types: ["fischietto"], per: { persona: 1 }, unit: "pz", weight: 1, hint: "Uno a persona, per segnalare la propria posizione." },
  // luce e gas
  { id: "torcia", section: "luce_gas", label: "Torce", measure: "count", types: ["torcia"], per: { persona: 0.5 }, unit: "pz", weight: 6, critical: true, hint: "Una ogni due persone." },
  { id: "lanterna", section: "luce_gas", label: "Lanterna", measure: "count", types: ["lanterna"], per: { nucleo: 1 }, unit: "pz", weight: 2, hint: "Illuminazione per l'ambiente." },
  { id: "pile", section: "luce_gas", label: "Pile di ricambio", measure: "count", types: ["pile"], per: { nucleo: 2 }, unit: "set", weight: 4, hint: "Per torce e radio." },
  { id: "fornello", section: "luce_gas", label: "Fornello da campeggio", measure: "count", types: ["fornello"], per: { nucleo: 1 }, unit: "pz", weight: 5, hint: "Per cucinare e scaldare senza corrente." },
  { id: "gas", section: "luce_gas", label: "Cartucce di gas", measure: "count", types: ["gas"], per: { nucleo: 1, persona: 0.5 }, unit: "pz", weight: 5, hint: "Controlla che siano compatibili con il fornello." },
  { id: "accendino", section: "luce_gas", label: "Accendini / fiammiferi", measure: "count", types: ["accendino"], per: { nucleo: 2 }, unit: "pz", weight: 3, hint: "Per accendere il fornello." },
  // igiene e riparo
  { id: "coperte", section: "igiene_riparo", label: "Coperte", measure: "count", types: ["coperta_termica"], per: { persona: 1 }, unit: "pz", weight: 5, critical: true, hint: "Una a persona (anche termiche di emergenza)." },
  { id: "kit_igiene", section: "igiene_riparo", label: "Kit igiene personale", measure: "count", types: ["kit_igiene"], per: { persona: 1 }, unit: "kit", weight: 3, hint: "Sapone, spazzolino, dentifricio." },
  { id: "carta_igienica", section: "igiene_riparo", label: "Carta igienica", measure: "count", types: ["carta_igienica"], per: { persona: 1 }, unit: "pz", weight: 2, hint: "Un rotolo a persona." },
  { id: "sacchi", section: "igiene_riparo", label: "Sacchi per rifiuti", measure: "count", types: ["sacchi"], per: { nucleo: 1 }, unit: "conf.", weight: 1, hint: "Una confezione." },
  { id: "salviette", section: "igiene_riparo", label: "Salviette umidificate", measure: "count", types: ["salviette"], per: { nucleo: 1, persona: 0.5 }, unit: "conf.", weight: 2, hint: "Per l'igiene quando manca l'acqua corrente." },
  { id: "vestiti", section: "igiene_riparo", label: "Cambio di vestiti", measure: "count", types: ["vestiti"], per: { persona: 1 }, unit: "set", weight: 2, hint: "Un cambio completo a persona." },
  { id: "pannolini", section: "igiene_riparo", label: "Pannolini", measure: "count", types: ["pannolini"], per: { neonato: 24 }, unit: "pz", weight: 6, critical: true, hint: "Circa 8 al giorno per neonato." },
];

// ---------- checklist documenti e contatti ----------

export interface DocItem {
  id: string;
  label: string;
  hint?: string;
}

export const DOC_ITEMS: DocItem[] = [
  { id: "copie_documenti", label: "Copie dei documenti di identità e della tessera sanitaria", hint: "In una busta impermeabile, insieme alla dotazione." },
  { id: "contanti", label: "Contanti in piccoli tagli", hint: "Bancomat e carte possono non funzionare." },
  { id: "numeri_carta", label: "Numeri utili e contatti di familiari scritti su carta" },
  { id: "chiavi", label: "Chiavi di scorta (casa e auto)" },
  { id: "elenco_medicinali", label: "Elenco di medicinali, allergie e gruppo sanguigno di ogni componente" },
  { id: "punto_incontro", label: "Piano familiare: punto di ritrovo e vie di uscita concordati" },
  { id: "dotazione_accessibile", label: "La dotazione è in un luogo noto a tutti e facile da raggiungere" },
];

/** Numeri di emergenza per la copia cartacea (Italia): verifica quelli della tua zona. */
export const EMERGENCY_NUMBERS: [string, string][] = [
  ["112", "Numero unico di emergenza"],
  ["115", "Vigili del fuoco"],
  ["118", "Emergenza sanitaria"],
  ["113", "Polizia di Stato"],
  ["1515", "Incendi boschivi"],
];

// ---------- risoluzione con profilo e modifiche dell'utente ----------

/** Modifiche dell'utente allo standard: per ogni requisito, attivazione e moltiplicatori. */
export type StandardOverrides = Record<string, { enabled?: boolean; per?: Partial<Record<PerKey, number>> }>;

export const DEFAULT_PROFILE: Profile = { persone: 2, neonati: 0, anziani: 0, animali: 0, celiaci: 0 };

export function countFor(key: PerKey, p: Profile): number {
  switch (key) {
    case "persona": return p.persone;
    case "neonato": return p.neonati;
    case "anziano": return p.anziani;
    case "animale": return p.animali;
    case "celiaco": return p.celiaci;
    default: return 1;
  }
}

/** Valori `per` effettivi (default + modifiche). */
export function effectivePer(req: Requirement, o?: StandardOverrides): Partial<Record<PerKey, number>> {
  return { ...req.per, ...(o?.[req.id]?.per ?? {}) };
}

export function isEnabled(req: Requirement, o?: StandardOverrides): boolean {
  return o?.[req.id]?.enabled ?? true;
}

/** Quantità richiesta per il nucleo. */
export function neededFor(req: Requirement, p: Profile, o?: StandardOverrides): number {
  const per = effectivePer(req, o);
  let n = 0;
  for (const [k, v] of Object.entries(per) as [PerKey, number][]) n += v * countFor(k, p);
  if (req.measure === "count") return Math.ceil(n - 1e-9);
  if (req.measure === "acqua") return Math.round(n * 10) / 10;
  return Math.round(n / 100) * 100;
}
