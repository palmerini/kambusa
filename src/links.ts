import { href } from "./router";
import { SECTION_LABELS, type Requirement } from "./standard";

/** Link al modulo di inserimento già impostato per un requisito mancante. */
export function addLink(req: Requirement): string {
  if (req.section === "cibo") {
    const cat = req.categories?.[0] ?? (req.measure === "acqua" ? "acqua" : undefined);
    return href("nuovo", { sezione: "cibo", categoria: cat, gf: req.measure === "kcal_gf" ? "1" : undefined });
  }
  return href("nuovo", { sezione: req.section, tipo: req.types?.[0] });
}

export { SECTION_LABELS };
