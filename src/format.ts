const DAY = 86_400_000;

export function daysLeft(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + "T00:00:00").getTime() - today.getTime()) / DAY);
}

export function expiryLabel(iso: string): { text: string; cls: string } {
  if (!iso) return { text: "Senza scadenza", cls: "" };
  const d = daysLeft(iso);
  const date = new Date(iso + "T00:00:00").toLocaleDateString("it-IT");
  if (d < 0) return { text: `Scaduto il ${date}`, cls: "expired" };
  if (d === 0) return { text: "Scade oggi", cls: "soon" };
  if (d <= 7) return { text: `Scade tra ${d} g (${date})`, cls: "soon" };
  if (d <= 90) return { text: `Scade il ${date}`, cls: "soon-ish" };
  return { text: `Scade il ${date}`, cls: "" };
}

export function formatWeight(g: number | null): string | null {
  if (g == null) return null;
  return g >= 1000 ? `${(g / 1000).toLocaleString("it-IT")} kg` : `${g} g`;
}

export function formatVolume(ml: number | null): string | null {
  if (ml == null) return null;
  return ml >= 1000 ? `${(ml / 1000).toLocaleString("it-IT")} L` : `${ml} ml`;
}

/** Data di scadenza per ordinare: senza scadenza in fondo. */
export const expirySortKey = (iso: string) => iso || "9999-12-31";
