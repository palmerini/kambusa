import { useEffect, useState } from "react";

/** Router minimale basato sull'hash (#/percorso?x=y): il tasto "indietro" del telefono funziona. */
export interface Route {
  path: string[];
  query: URLSearchParams;
}

function parse(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [p, q = ""] = raw.split("?");
  return { path: p.split("/").filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q) };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

export function href(path: string, query?: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v) q.set(k, v);
  const qs = q.toString();
  return `#/${path.replace(/^\//, "")}${qs ? "?" + qs : ""}`;
}

export function go(path: string, query?: Record<string, string | undefined>, replace = false) {
  const h = href(path, query);
  if (replace) window.location.replace(h);
  else window.location.hash = h.slice(1);
}

export const back = () => window.history.back();
