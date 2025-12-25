// src/data/menuRepo.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "../../amplify/data/resource";

import { categories as mockCategories, items as mockItems } from "./mockMenu";
import type { MenuCategory, MenuItem } from "../types/menu";

const client = generateClient<Schema>();

const STORAGE_KEYS = {
  categories: "menu.categories.v1",
  items: "menu.items.v1",
  updatedAt: "menu.updatedAt.v1",
};

// In-memory cache (sync getters read from these)
let categoriesCache: MenuCategory[] = mockCategories as MenuCategory[];
let itemsCache: MenuItem[] = mockItems as MenuItem[];

// Load persisted cache (if available) on startup (non-blocking)
(async () => {
  try {
    const [catsJson, itemsJson] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.categories),
      AsyncStorage.getItem(STORAGE_KEYS.items),
    ]);

    if (catsJson) categoriesCache = JSON.parse(catsJson) as MenuCategory[];
    if (itemsJson) itemsCache = JSON.parse(itemsJson) as MenuItem[];
  } catch {
    // ignore: fallback is mock data
  }
})();

/**
 * SYNC getter used by UI.
 * Returns whatever is currently cached in memory (mock -> persisted -> cloud once synced).
 */
export function getCategories(): MenuCategory[] {
  return categoriesCache;
}

/**
 * SYNC getter used by UI.
 */
export function getMenuItems(): MenuItem[] {
  return itemsCache;
}

/**
 * Call this at app start (and later before checkout) to refresh cache from AWS.
 * If AWS fails, UI still works from whatever is cached.
 */
export async function syncMenuFromCloud(): Promise<{
  ok: boolean;
  categories: number;
  items: number;
  error?: string;
}> {
  try {
    const [catsRes, itemsRes] = await Promise.all([
      client.models.MenuCategory.list(),
      client.models.MenuItem.list(),
    ]);

    const cats = (catsRes.data ?? []) as unknown as MenuCategory[];
    const items = (itemsRes.data ?? []) as unknown as MenuItem[];

    // Optional: only keep active records if your schema includes isActive
    const filteredCats = cats.filter((c: any) => c?.isActive !== false);
    const filteredItems = items.filter((i: any) => i?.isActive !== false);

    categoriesCache = filteredCats;
    itemsCache = filteredItems;

    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categoriesCache)),
      AsyncStorage.setItem(STORAGE_KEYS.items, JSON.stringify(itemsCache)),
      AsyncStorage.setItem(STORAGE_KEYS.updatedAt, new Date().toISOString()),
    ]);

    return { ok: true, categories: categoriesCache.length, items: itemsCache.length };
  } catch (e: any) {
    return { ok: false, categories: categoriesCache.length, items: itemsCache.length, error: e?.message ?? String(e) };
  }
}
