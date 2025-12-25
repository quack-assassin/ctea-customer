import React, { useMemo } from "react";
import { View, Text, Pressable } from "react-native";
import { Stack, useLocalSearchParams, Link } from "expo-router";

import { getMenuItems } from "../../src/data/menuRepo";
import { formatCents } from "../../src/utils/money";
import { useCart } from "../../src/state/cart";

export default function ItemDetailsScreen() {
  const params = useLocalSearchParams();
  const rawId = params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  const addItem = useCart((s) => s.addItem);

  const item = useMemo(() => {
    if (!id) return undefined;
    const items = getMenuItems();
    return items.find((i) => i.id === id);
  }, [id]);

  if (!item) {
    return (
      <View style={{ flex: 1, padding: 16, justifyContent: "center", gap: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "800" }}>Item not found</Text>
        <Link href="/" asChild>
          <Pressable style={{ padding: 14, backgroundColor: "black", borderRadius: 12 }}>
            <Text style={{ color: "white", textAlign: "center", fontWeight: "800" }}>
              Back to Menu
            </Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Stack.Screen options={{ title: item.name }} />

      <Text style={{ fontSize: 24, fontWeight: "900" }}>{item.name}</Text>
      {!!item.description && <Text style={{ color: "#444", fontSize: 16 }}>{item.description}</Text>}
      <Text style={{ fontSize: 18, fontWeight: "800" }}>{formatCents(item.priceCents)}</Text>

      <Pressable
        disabled={!item.isAvailable}
        onPress={() => addItem(item)}
        style={{
          marginTop: 8,
          padding: 14,
          borderRadius: 12,
          backgroundColor: item.isAvailable ? "black" : "#999",
        }}
      >
        <Text style={{ color: "white", textAlign: "center", fontWeight: "900" }}>
          Add to Cart
        </Text>
      </Pressable>

      {!item.isAvailable && <Text style={{ color: "#a00" }}>Unavailable</Text>}
    </View>
  );
}
