import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { NewProduct, Product } from "./types";

interface KambusaDB extends DBSchema {
  products: {
    key: string;
    value: Product;
    indexes: { "by-expiry": string };
  };
}

let dbPromise: Promise<IDBPDatabase<KambusaDB>> | null = null;

function db() {
  dbPromise ??= openDB<KambusaDB>("kambusa", 1, {
    upgrade(d) {
      const store = d.createObjectStore("products", { keyPath: "id" });
      store.createIndex("by-expiry", "expiryDate");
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
