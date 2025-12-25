import React, { useEffect, useState } from "react";
import { Link } from "expo-router";
import { View, Text, Pressable, FlatList } from "react-native";

import { getCategories, getMenuItems, syncMenuFromCloud } from "../src/data/menuRepo";
import { formatCents } from "../src/utils/money";
import { useCart } from "../src/state/cart";

/**
 * MenuScreen
 *
 * Your previous version used useMemo([]) to read the repo ONCE.
 * That guarantees you will get stuck on "Loading menu..." if the cache populates
 * asynchronously after the first render.
 *
 * This version:
 * - loads local cache immediately
 * - kicks off a cloud sync
 * - reloads local cache after sync finishes
 * - exposes a manual Refresh button (useful for demos)
 */
export default function MenuScreen() {
  const addItem = useCart((s) => s.addItem);
  const totalQty = useCart((s) => s.totalQty());

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [syncStatus, setSyncStatus] = useState<string>("Not synced yet");

  const loadFromLocalCache = () => {
    const rawItems = getMenuItems?.();
    const safeItems = (Array.isArray(rawItems) ? rawItems : []).filter(
      (i): i is any =>
        !!i &&
        typeof i.id === "string" &&
        typeof i.categoryId === "string" &&
        typeof i.name === "string" &&
        typeof i.priceCents === "number"
    );

    const rawCats = getCategories?.();
    const safeCats = (Array.isArray(rawCats) ? rawCats : []).filter(
      (c): c is any => !!c && typeof c.id === "string" && typeof c.name === "string"
    );

    // Only show categories that actually have items.
    const catsWithItems = safeCats
      .filter((c) => safeItems.some((i) => i.categoryId === c.id))
      .sort((a, b) => {
        const aOrder = typeof a.sortOrder === "number" ? a.sortOrder : 0;
        const bOrder = typeof b.sortOrder === "number" ? b.sortOrder : 0;
        return aOrder - bOrder;
      });

    setMenuItems(
      safeItems.sort((a, b) => {
        const aOrder = typeof a.sortOrder === "number" ? a.sortOrder : 0;
        const bOrder = typeof b.sortOrder === "number" ? b.sortOrder : 0;
        return aOrder - bOrder;
      })
    );
    setCategories(catsWithItems);
  };

  const refreshFromCloud = async () => {
    try {
      setIsSyncing(true);
      setSyncStatus("Syncing…");

      await syncMenuFromCloud?.();

      setLastSyncAt(Date.now());
      setSyncStatus("Synced.");
    } catch (e) {
      // Keep going; we can still show whatever is cached locally.
      console.log("syncMenuFromCloud failed:", e);
      setSyncStatus("Sync failed.");
    } finally {
      setIsSyncing(false);
      loadFromLocalCache();
    }
  };

  useEffect(() => {
    // 1) show whatever is cached (even if empty)
    loadFromLocalCache();

    // 2) then sync cloud -> local, then reload
    refreshFromCloud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isEmpty = categories.length === 0;

  const syncLine = isSyncing
    ? "Syncing…"
    : lastSyncAt
      ? `Last sync: ${new Date(lastSyncAt).toLocaleTimeString()}`
      : syncStatus;

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {isEmpty ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: "600" }}>
            {isSyncing ? "Syncing menu…" : "Loading menu…"}
          </Text>
          <Text style={{ color: "#555", textAlign: "center" }}>
            If this stays stuck, your cloud has 0 menu records or sync isn’t writing to local cache yet.
          </Text>

          <Text style={{ color: "#555", textAlign: "center", marginTop: 6 }}>{syncLine}</Text>

          <Pressable
            onPress={refreshFromCloud}
            style={{
              padding: 14,
              backgroundColor: "black",
              borderRadius: 12,
              marginTop: 12,
              minWidth: 220,
              opacity: isSyncing ? 0.6 : 1,
            }}
            disabled={isSyncing}
          >
            <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
              {isSyncing ? "Refreshing…" : "Refresh Menu"}
            </Text>
          </Pressable>

          <Link href="/aws-test" asChild>
            <Pressable
              style={{
                padding: 14,
                backgroundColor: "black",
                borderRadius: 12,
                marginTop: 12,
                minWidth: 220,
              }}
            >
              <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
                AWS Test
              </Text>
            </Pressable>
          </Link>
        </View>
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(c) => c.id}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={() => (
            <View style={{ gap: 10, marginBottom: 8 }}>
              <Pressable
                onPress={refreshFromCloud}
                style={{
                  padding: 12,
                  backgroundColor: "black",
                  borderRadius: 12,
                  opacity: isSyncing ? 0.6 : 1,
                }}
                disabled={isSyncing}
              >
                <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
                  {isSyncing ? "Refreshing…" : "Refresh Menu"}
                </Text>
              </Pressable>

              <Link href="/aws-test" asChild>
                <Pressable style={{ padding: 12, backgroundColor: "black", borderRadius: 12 }}>
                  <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
                    AWS Test
                  </Text>
                </Pressable>
              </Link>

              <Text style={{ color: "#555", textAlign: "center" }}>{syncLine}</Text>
            </View>
          )}
          ListFooterComponent={() => (
            <View style={{ height: 90, justifyContent: "center" }}>
              {totalQty > 0 ? (
                <Link href="/cart" asChild>
                  <Pressable
                    style={{
                      padding: 14,
                      backgroundColor: "black",
                      borderRadius: 12,
                      marginTop: 12,
                    }}
                  >
                    <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
                      Go to Cart ({totalQty})
                    </Text>
                  </Pressable>
                </Link>
              ) : (
                <Pressable
                  disabled
                  style={{
                    padding: 14,
                    backgroundColor: "#999",
                    borderRadius: 12,
                    marginTop: 12,
                  }}
                >
                  <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
                    Go to Cart
                  </Text>
                </Pressable>
              )}
            </View>
          )}
          renderItem={({ item: category }) => {
            const categoryItems = menuItems.filter((i) => i.categoryId === category.id);

            return (
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 20, fontWeight: "700" }}>{category.name}</Text>

                {categoryItems.map((mi) => (
                  <Link key={mi.id} href={`/item/${mi.id}`} asChild>
                    <Pressable
                      style={{
                        padding: 12,
                        paddingBottom: 14,
                        borderWidth: 1,
                        borderColor: "#e5e5e5",
                        borderRadius: 12,
                        gap: 8,
                        opacity: mi.isAvailable ? 1 : 0.5,
                      }}
                    >
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={{ fontSize: 16, fontWeight: "600" }}>{mi.name}</Text>
                        <Text style={{ fontSize: 16, fontWeight: "600" }}>
                          {formatCents(mi.priceCents)}
                        </Text>
                      </View>

                      {!!mi.description && <Text style={{ color: "#444" }}>{mi.description}</Text>}
                      {!mi.isAvailable && <Text style={{ color: "#a00" }}>Unavailable</Text>}

                      <Pressable
                        disabled={!mi.isAvailable}
                        onPress={(e) => {
                          e.stopPropagation();
                          addItem(mi);
                        }}
                        style={{
                          paddingVertical: 10,
                          borderRadius: 10,
                          backgroundColor: mi.isAvailable ? "black" : "#999",
                        }}
                      >
                        <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
                          Add to Cart
                        </Text>
                      </Pressable>
                    </Pressable>
                  </Link>
                ))}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
