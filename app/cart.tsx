import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, TextInput, Alert } from "react-native";
import { Link } from "expo-router";

import { generateClient } from "aws-amplify/data";
import type { Schema } from "../amplify/data/resource";

import { useCart } from "../src/state/cart";
import { formatCents } from "../src/utils/money";

const client = generateClient<Schema>();

export default function CartScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  // stable store reads
  const linesMap = useCart((s) => s.lines);
  const removeItem = useCart((s) => s.removeItem);
  const removeOne = useCart((s) => s.removeOne);
  const incrementOne = useCart((s) => s.incrementOne);
  const setQty = useCart((s) => s.setQty);
  const clear = useCart((s) => s.clear);

  async function submitOrder() {
    if (isSubmitting) return;
    if (lines.length === 0) return;

    setIsSubmitting(true);
    setSubmitStatus("Submitting order...");

    try {
      const orderLines = lines.map((l) => ({
        itemId: l.itemId,
        name: l.name,
        qty: l.qty,
        priceCents: l.priceCents,
      }));
      // lineTotals are priceCents * qty for each cart line
        const totalCents = orderLines.reduce(
        (sum, l) => sum + l.priceCents * l.qty,
        0
        );

        const res = await client.models.Order.create({
        totalCents: totalCents,
        currency: "USD",
        status: "SUBMITTED",
        itemsJson: JSON.stringify(orderLines),
        createdAtIso: new Date().toISOString(),
        });


      if (res.errors?.length) throw new Error(res.errors[0].message);

      const orderId = res.data?.id ?? "(no id returned)";
      console.log("SUBMIT_ORDER", { orderId, totalCents, lines: orderLines });

      clear();
      setSubmitStatus(`Order submitted. Order ID: ${orderId}`);
      Alert.alert("Order submitted", `Saved to AWS. Order ID: ${orderId}`);
    } catch (e: any) {
      const msg = e?.message ?? String(e);
      setSubmitStatus("Submit failed: " + msg);
      Alert.alert("Submit failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  // derive list/totals without causing render loops
  const lines = useMemo(() => Object.values(linesMap), [linesMap]);

  const totalCents = useMemo(() => {
    return lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
  }, [lines]);

  // editable quantity text per item
  const [qtyTextById, setQtyTextById] = useState<Record<string, string>>({});

  // keep inputs synced when cart changes (adds/removes)
  useEffect(() => {
    setQtyTextById((prev) => {
      const next: Record<string, string> = { ...prev };
      // update existing and add missing
      for (const l of lines) next[l.itemId] = String(l.qty);
      // remove stale keys
      for (const key of Object.keys(next)) {
        if (!linesMap[key]) delete next[key];
      }
      return next;
    });
  }, [linesMap, lines]);

  if (lines.length === 0) {
    return (
      <View style={{ flex: 1, padding: 16, justifyContent: "center", gap: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "700" }}>Your cart is empty.</Text>

        <Link href="/" asChild>
          <Pressable style={{ padding: 14, backgroundColor: "black", borderRadius: 12 }}>
            <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
              Back to Menu
            </Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.itemId}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const qtyText = qtyTextById[item.itemId] ?? String(item.qty);

          return (
            <View
              style={{
                padding: 12,
                borderWidth: 1,
                borderColor: "#e5e5e5",
                borderRadius: 12,
                gap: 10,
              }}
            >
              {/* Top row: name + line total */}
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 16, fontWeight: "700" }}>{item.name}</Text>
                <Text style={{ fontSize: 16, fontWeight: "700" }}>
                  {formatCents(item.priceCents * item.qty)}
                </Text>
              </View>

              {/* Bottom row: Remove (left) and qty controls (right) */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                {/* Bottom-left: Remove Item (sets qty to 0, removes the card) */}
                <Pressable
                  onPress={() => removeItem(item.itemId)}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: "black",
                  }}
                >
                  <Text style={{ color: "white", fontWeight: "700" }}>Remove Item</Text>
                </Pressable>

                {/* Bottom-right: -  [qty input]  + */}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Pressable
                    onPress={() => {
                      // Requirement:
                      // - subtract 1
                      // - if it hits 0, remove the item card
                      if (item.qty <= 1) removeItem(item.itemId);
                      else removeOne(item.itemId);
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: "black",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ color: "white", fontSize: 18, fontWeight: "800" }}>−</Text>
                  </Pressable>

                  <TextInput
                    value={qtyText}
                    onChangeText={(t) => {
                      // allow empty while editing; numeric only
                      const cleaned = t.replace(/[^\d]/g, "");
                      setQtyTextById((prev) => ({ ...prev, [item.itemId]: cleaned }));
                    }}
                    onBlur={() => {
                      const raw = qtyTextById[item.itemId];
                      if (raw === undefined) return;

                      // Empty means "user bailed" — snap back to actual qty
                      if (raw === "") {
                        setQtyTextById((prev) => ({ ...prev, [item.itemId]: String(item.qty) }));
                        return;
                      }

                      const parsed = parseInt(raw, 10);
                      if (!Number.isFinite(parsed)) return;

                      // Requirement:
                      // - if user sets 0, remove the card
                      if (parsed <= 0) removeItem(item.itemId);
                      else setQty(item.itemId, parsed);
                    }}
                    keyboardType="number-pad"
                    style={{
                      minWidth: 52,
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                      borderWidth: 1,
                      borderColor: "#e5e5e5",
                      borderRadius: 10,
                      textAlign: "center",
                      fontWeight: "700",
                    }}
                  />

                  <Pressable
                    onPress={() => incrementOne(item.itemId)}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: "black",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ color: "white", fontSize: 18, fontWeight: "800" }}>+</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Totals + actions */}
      <View style={{ gap: 10 }}>
        {submitStatus ? (
          <Text style={{ color: "#444" }}>Status: {submitStatus}</Text>
        ) : null}

        <Pressable
          onPress={submitOrder}
          disabled={isSubmitting}
          style={{
            padding: 14,
            borderRadius: 12,
            backgroundColor: isSubmitting ? "#777" : "black",
          }}
        >
          <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
            {isSubmitting ? "Submitting..." : "Submit Order"}
          </Text>
        </Pressable>

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 16, fontWeight: "700" }}>Total</Text>
          <Text style={{ fontSize: 16, fontWeight: "700" }}>{formatCents(totalCents)}</Text>
        </View>

        <Pressable
          onPress={clear}
          style={{ padding: 14, borderRadius: 12, backgroundColor: "#333" }}
        >
          <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
            Clear Cart
          </Text>
        </Pressable>

        <Link href="/" asChild>
          <Pressable style={{ padding: 14, borderRadius: 12, backgroundColor: "black" }}>
            <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
              Back to Menu
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
