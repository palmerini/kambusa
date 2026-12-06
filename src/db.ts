import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { NewProduct, Product } from "./types";

interface KambusaDB extends DBSchema {
  products: {
    key: string;
    value: Product;
    indexes: { "by-expiry": string };
  };
  /** impostazioni: "profile", "standard" (modifiche allo standard), "docs" (checklist) */
  settings: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<KambusaDB>> | null = null;

function db() {
  dbPromise ??= openDB<KambusaDB>("kambusa", 2, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        const store = d.createObjectStore("products", { keyPath: "id" });
        store.createIndex("by-expiry", "expiryDate");
      }
      // v2: impostazioni (profilo, standard, checklist). I prodotti esistenti restano validi:
      // senza `section` sono considerati cibo.
      if (oldVersion < 2) d.createObjectStore("settings");
    },
  });
  return dbPromise;
}

export async function listProducts(): Promise<Product[]> {
  return (await db()).getAll("products");
}

export async function addProduct(p: NewProduct): Promise<Product> {
  const product: Product = { ...p, id: crypto.randomUUID(), createdAt: Date.now() };
  await (await db()).add("products", product);
  return product;
}

export async function deleteProduct(id: string): Promise<void> {
  await (await db()).delete("products", id);
}

export async function updateProduct(p: Product): Promise<void> {
  await (await db()).put("products", p);
}

export async function addProducts(list: NewProduct[]): Promise<void> {
  const d = await db();
  const tx = d.transaction("products", "readwrite");
  const now = Date.now();
  await Promise.all([
    ...list.map((p, i) => tx.store.add({ ...p, id: crypto.randomUUID(), createdAt: now + i })),
    tx.done,
  ]);
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get("settings", key)) as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await (await db()).put("settings", value, key);
}
