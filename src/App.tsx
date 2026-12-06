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
import Settings from "./Settings";

function Shell() {
  const { loaded, profile, evaluation, products, introDone } = useStore();
  const route = useRoute();

  if (!loaded) return null;
  if (!profile) return <Onboarding />;
  if (!introDone) return <Intro />;

  const page = route.path[0] ?? "home";
  if (page === "stampa") return <PrintView />;

  const missing = evaluation?.missing.length ?? 0;
  const tabs: { id: string; to: string; icon: string; label: string; badge?: number }[] = [
    { id: "home", to: href("home"), icon: "🏠", label: "Home" },
    { id: "dotazione", to: href("dotazione/cibo"), icon: "🧰", label: "Dotazione" },
    { id: "manca", to: href("manca"), icon: "📝", label: "Cosa manca", badge: missing },
    { id: "impostazioni", to: href("impostazioni"), icon: "⚙️", label: "Impostazioni" },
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

  return (
    <div className="app">
      <header>
        <h1>⚓ Kambusa</h1>
        <span className="muted">Emergenza 72 ore</span>
      </header>
      {content}
      <nav className="nav no-print" aria-label="Navigazione principale">
        {tabs.map((t) => (
          <a key={t.id} href={t.to} className={active === t.id ? "active" : ""} aria-current={active === t.id ? "page" : undefined}>
            <span className="nav-icon">
              {t.icon}
              {!!t.badge && <span className="badge">{t.badge}</span>}
            </span>
            {t.label}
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
