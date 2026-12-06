import { SECTIONS } from "./standard";
import { back, go, type Route } from "./router";
import { useStore } from "./store";
import OtherItemForm from "./OtherItemForm";
import ProductForm from "./ProductForm";
import { sectionOf, type Category, type NewProduct, type Section } from "./types";

/** Pagina di inserimento (`nuovo`) e modifica (`modifica/<id>`): sceglie il modulo giusto per la sezione. */
export default function ItemPage({ route }: { route: Route }) {
  const { products, addProduct, updateProduct } = useStore();
  const editing = route.path[0] === "modifica" ? products.find((p) => p.id === route.path[1]) : undefined;
  if (route.path[0] === "modifica" && !editing) {
    return (
      <p className="empty">
        Articolo non trovato. <a href="#/dotazione/cibo">Torna alla dotazione</a>
      </p>
    );
  }

  const qs = route.query.get("sezione");
  const section: Section = editing ? sectionOf(editing) : (SECTIONS as string[]).includes(qs ?? "") ? (qs as Section) : "cibo";

  async function save(p: NewProduct) {
    if (editing) await updateProduct({ ...editing, ...p });
    else await addProduct(p);
    go(`dotazione/${section}`);
  }

  if (section === "cibo") {
    return (
      <ProductForm
        key={editing?.id ?? "new"}
        initial={editing}
        startWithScan={!editing && route.query.get("scan") === "1"}
        initialCategory={(route.query.get("categoria") as Category | null) ?? undefined}
        initialGlutenFree={route.query.get("gf") === "1"}
        onSave={save}
        onCancel={back}
      />
    );
  }
  return (
    <OtherItemForm
      key={editing?.id ?? "new"}
      section={section}
      initial={editing}
      initialType={route.query.get("tipo") ?? undefined}
      onSave={save}
      onCancel={back}
    />
  );
}
