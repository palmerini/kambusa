/** Tema scelto dall'utente: "auto" segue il dispositivo. Preferenza locale, salvata nel browser. */
export type Theme = "auto" | "light" | "dark";

const KEY = "kambusa-theme";
const COLORS = { light: "#eef2f1", dark: "#071a20" };

export function getTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}

/** Applica il tema alla pagina e alla barra del browser (theme-color). */
export function applyTheme(t: Theme): void {
  const root = document.documentElement;
  if (t === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", t);

  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  const add = (content: string, media?: string) => {
    const m = document.createElement("meta");
    m.name = "theme-color";
    m.content = content;
    if (media) m.media = media;
    document.head.appendChild(m);
  };
  if (t === "auto") {
    add(COLORS.light, "(prefers-color-scheme: light)");
    add(COLORS.dark, "(prefers-color-scheme: dark)");
  } else {
    add(COLORS[t]);
  }
}

export function setTheme(t: Theme): void {
  try {
    if (t === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {
    /* archiviazione non disponibile: la scelta vale solo per questa sessione */
  }
  applyTheme(t);
}

/** La stampa è sempre in chiaro, qualunque sia il tema scelto. */
export function initTheme(): void {
  applyTheme(getTheme());
  let prev: string | null = null;
  window.addEventListener("beforeprint", () => {
    prev = document.documentElement.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", "light");
  });
  window.addEventListener("afterprint", () => {
    if (prev) document.documentElement.setAttribute("data-theme", prev);
    else document.documentElement.removeAttribute("data-theme");
  });
}
