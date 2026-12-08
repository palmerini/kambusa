import { useEffect, useRef } from "react";
import { href, go, useRoute } from "./router";
import { StoreProvider, useStore } from "./store";
import { isFood } from "./types";
import Dotazione from "./Dotazione";
import Home from "./Home";
import Intro from "./Intro";
import Info from "./Info";
import ItemPage from "./ItemPage";
import Missing from "./Missing";
import Onboarding from "./Onboarding";
import PlanView from "./PlanView";
import PrintView from "./PrintView";
import { Icon } from "./icons";
import Settings from "./Settings";

function Shell() {
  const { loaded, profile, evaluation, products, introDone } = useStore();
  const route = useRoute();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const pageKey = route.path[0] ?? "home";
  const pageSub = pageKey === "dotazione" ? route.path[1] : undefined;
  useEffect(() => {
    // pagina nuova: il titolo cambia e il focus passa al contenuto, così i lettori di schermo lo annunciano
    const names: Record<string, string> = {
      home: "Home",
      dotazione: "Dotazione",
      manca: "Cosa manca",
      impostazioni: "Impostazioni",
      info: "Fonti e limiti",
      piano: "Piano pasti",
      nuovo: "Nuovo articolo",
      modifica: "Modifica articolo",
      stampa: "Foglio stampabile",
    };
    document.title = `${names[pageKey] ?? "Kambusa"} – Kambusa, dotazione di emergenza 72 ore`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [pageKey, pageSub]);

  if (!loaded) return null;
  if (!profile) return <Onboarding />;
  if (!introDone) return <Intro />;

  const page = route.path[0] ?? "home";
  if (page === "stampa") return <PrintView />;

  const missing = evaluation?.missing.length ?? 0;
  const tabs: { id: string; to: string; icon: string; label: string; badge?: number }[] = [
    { id: "home", to: href("home"), icon: "home", label: "Home" },
    { id: "dotazione", to: href("dotazione/cibo"), icon: "logo", label: "Dotazione" },
    { id: "manca", to: href("manca"), icon: "list", label: "Cosa manca", badge: missing },
    { id: "impostazioni", to: href("impostazioni"), icon: "settings", label: "Impostazioni" },
  ];
  const active = ["nuovo", "modifica", "piano"].includes(page) ? "dotazione" : page === "info" ? "impostazioni" : page;

  let content;
  switch (page) {
    case "dotazione":
      content = <Dotazione section={route.path[1] ?? "cibo"} />;
      break;
    case "manca":
      content = <Missing />;
      break;
    case "piano":
      content = (
        <PlanView
          products={products.filter(isFood)}
          defaultPeople={profile.persone}
          onBack={() => go("dotazione/cibo")}
        />
      );
      break;
    case "nuovo":
    case "modifica":
      content = <ItemPage route={route} />;
      break;
    case "info":
      content = <Info />;
      break;
    case "impostazioni":
      content = <Settings />;
      break;
    default:
      content = <Home />;
  }

  const titles: Record<string, string> = {
    dotazione: "Dotazione",
    manca: "Cosa manca",
    impostazioni: "Impostazioni",
    info: "Fonti e limiti",
    piano: "Piano pasti",
    nuovo: "Nuovo articolo",
    modifica: "Modifica articolo",
  };
  const title = titles[page];

  return (
    <div className={`app${page === "dotazione" && route.path[1] !== "documenti" ? " has-fab" : ""}`}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>
        Vai al contenuto
      </a>
      {title ? (
        <header className="page-head">
          <span className="eyebrow">Kambusa</span>
          <h1>{title}</h1>
        </header>
      ) : (
        <header className="topbar">
          <h1 className="sr-only">Kambusa: dotazione di emergenza per 72 ore</h1>
          <a className="brand" href={href("home")}>
            <span className="brand-mark">
              <Icon name="logo" size={26} stroke={2.2} />
            </span>
            <span className="brand-name">
              <strong>Kambusa</strong>
              <span>Emergenza 72 ore</span>
            </span>
          </a>
        </header>
      )}
      <main id="main" ref={mainRef} tabIndex={-1}>
        {content}
      </main>
      <nav className="nav no-print" aria-label="Navigazione principale">
        {tabs.map((t) => (
          <a
            key={t.id}
            href={t.to}
            className={active === t.id ? "active" : ""}
            aria-current={active === t.id ? "page" : undefined}
            aria-label={active === t.id ? undefined : t.badge ? `${t.label}, ${t.badge} voci` : t.label}
          >
            <Icon name={t.icon} size={active === t.id ? 22 : 24} stroke={active === t.id ? 2.2 : 2} />
            <span className="nav-label">{t.label}</span>
            {!!t.badge && <span className="badge" aria-hidden="true">{t.badge}</span>}
          </a>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
