import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as db from "./db";
import { evaluate, type Evaluation } from "./evaluate";
import { todayIso } from "./plan";
import type { StandardOverrides } from "./standard";
import { exampleKit } from "./demo";
import type { NewProduct, Product, Profile } from "./types";

/** Promemoria di copia di sicurezza: date ISO (YYYY-MM-DD). */
export interface BackupState {
  lastBackup?: string;
  snoozeUntil?: string;
}

interface Store {
  loaded: boolean;
  products: Product[];
  /** null = non ancora impostato (si mostra l'avvio guidato) */
  profile: Profile | null;
  overrides: StandardOverrides;
  docs: Record<string, boolean>;
  evaluation: Evaluation | null;
  today: string;
  addProduct: (p: NewProduct) => Promise<void>;
  updateProduct: (p: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addProducts: (list: NewProduct[]) => Promise<void>;
  /** false = dopo il profilo va mostrata l'introduzione */
  backup: BackupState;
  markBackup: () => Promise<void>;
  snoozeBackup: () => Promise<void>;
  introDone: boolean;
  finishIntro: (withExample: boolean) => Promise<void>;
  removeExample: () => Promise<void>;
  setProfile: (p: Profile) => Promise<void>;
  setOverrides: (o: StandardOverrides) => Promise<void>;
  setDocs: (d: Record<string, boolean>) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fuori da StoreProvider");
  return s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [overrides, setOverridesState] = useState<StandardOverrides>({});
  const [docs, setDocsState] = useState<Record<string, boolean>>({});
  const [introDone, setIntroDone] = useState(true);
  const [backup, setBackup] = useState<BackupState>({});
  const today = todayIso();

  const refresh = useCallback(async () => setProducts(await db.listProducts()), []);

  useEffect(() => {
    (async () => {
      const [list, p, o, d, intro, bk] = await Promise.all([
        db.listProducts(),
        db.getSetting<Profile>("profile"),
        db.getSetting<StandardOverrides>("standard"),
        db.getSetting<Record<string, boolean>>("docs"),
        db.getSetting<boolean>("intro"),
        db.getSetting<BackupState>("backup"),
      ]);
      setBackup(bk ?? {});
      // chiede al browser di non cancellare i dati quando lo spazio scarseggia
      navigator.storage?.persist?.().catch(() => {});
      // chi usava già l'app (profilo presente, nessun flag) non rivede l'introduzione
      setIntroDone(intro ?? true);
      setProducts(list);
      setProfileState(p ?? null);
      setOverridesState(o ?? {});
      setDocsState(d ?? {});
      setLoaded(true);
    })();
  }, []);

  const evaluation = useMemo(
    () => (profile ? evaluate(products, profile, overrides, docs, today) : null),
    [products, profile, overrides, docs, today],
  );

  const value: Store = {
    loaded,
    products,
    profile,
    overrides,
    docs,
    evaluation,
    today,
    addProduct: async (p) => {
      await db.addProduct(p);
      await refresh();
    },
    updateProduct: async (p) => {
      await db.updateProduct(p);
      await refresh();
    },
    deleteProduct: async (id) => {
      await db.deleteProduct(id);
      await refresh();
    },
    addProducts: async (list) => {
      await db.addProducts(list);
      await refresh();
    },
    backup,
    markBackup: async () => {
      const b = { ...backup, lastBackup: today, snoozeUntil: undefined };
      await db.setSetting("backup", b);
      setBackup(b);
    },
    snoozeBackup: async () => {
      const d = new Date(today + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + 7);
      const b = { ...backup, snoozeUntil: d.toISOString().slice(0, 10) };
      await db.setSetting("backup", b);
      setBackup(b);
    },
    introDone,
    finishIntro: async (withExample) => {
      if (withExample && profile) await db.addProducts(exampleKit(profile, today));
      await db.setSetting("intro", true);
      setIntroDone(true);
      await refresh();
    },
    removeExample: async () => {
      for (const p of products.filter((x) => x.demo)) await db.deleteProduct(p.id);
      await refresh();
    },
    setProfile: async (p) => {
      if (!profile) {
        // primo avvio: dopo il profilo si mostra l'introduzione
        await db.setSetting("intro", false);
        setIntroDone(false);
      }
      await db.setSetting("profile", p);
      setProfileState(p);
    },
    setOverrides: async (o) => {
      await db.setSetting("standard", o);
      setOverridesState(o);
    },
    setDocs: async (d) => {
      await db.setSetting("docs", d);
      setDocsState(d);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
