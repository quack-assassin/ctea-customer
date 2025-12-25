import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, Alert } from "react-native";
import { Link, Stack } from "expo-router";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "../amplify/data/resource";

const client = generateClient<Schema>();

export default function AwsTestScreen() {
  const [status, setStatus] = useState<string>("Idle");
  const [categories, setCategories] = useState<Array<Schema["MenuCategory"]["type"]>>([]);
  const [items, setItems] = useState<Array<Schema["MenuItem"]["type"]>>([]);
  const [orders, setOrders] = useState<Array<Schema["Order"]["type"]>>([]);

  useEffect(() => {
    setStatus("Ready");
  }, []);

  function setErr(prefix: string, err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    setStatus(`${prefix}: ${msg}`);
  }

  // ----------------------------
  // MENU: Categories / Items
  // ----------------------------
  async function refreshCategories() {
    setStatus("Listing categories...");
    try {
      const res = await client.models.MenuCategory.list();
      if (res.errors?.length) {
        setStatus("List categories failed: " + res.errors[0].message);
        return;
      }
      setCategories(res.data);
      setStatus(`Found: ${res.data.length} categories`);
    } catch (e) {
      setErr("List categories failed", e);
    }
  }

  async function refreshItems() {
    setStatus("Listing items...");
    try {
      const res = await client.models.MenuItem.list();
      if (res.errors?.length) {
        setStatus("List items failed: " + res.errors[0].message);
        return;
      }
      setItems(res.data);
      setStatus(`Found: ${res.data.length} items`);
    } catch (e) {
      setErr("List items failed", e);
    }
  }

  async function createTestCategory() {
    setStatus("Creating category...");
    try {
      const res = await client.models.MenuCategory.create({
        name: `Test Category ${Math.floor(Math.random() * 1000)}`,
        sortOrder: 999,
        isActive: true,
      });

      if (res.errors?.length) setStatus("Create category failed: " + res.errors[0].message);
      else setStatus("Created category: " + res.data?.id);

      // keep local view up to date
      await refreshCategories();
    } catch (e) {
      setErr("Create category failed", e);
    }
  }

  async function createTestItem() {
    // We need a categoryId. Prefer the first loaded category.
    // If none loaded yet, fetch categories first.
    if (categories.length === 0) {
      await refreshCategories();
    }
    const cat = categories.length ? categories[0] : undefined;
    if (!cat?.id) {
      setStatus("Create item failed: No categories exist. Create a category first.");
      return;
    }

    setStatus("Creating item...");
    try {
      const res = await client.models.MenuItem.create({
        categoryId: cat.id,
        name: `Test Item ${Math.floor(Math.random() * 1000)}`,
        description: "Created from aws-test",
        priceCents: 650,
        isAvailable: true,
        isActive: true,
        sortOrder: 999,
        imageUrl: "",
      });

      if (res.errors?.length) setStatus("Create item failed: " + res.errors[0].message);
      else setStatus("Created item: " + res.data?.id);

      await refreshItems();
    } catch (e) {
      setErr("Create item failed", e);
    }
  }

  /**
   * Seed a realistic demo dataset (2 categories, 3 items) fast.
   * This is what you want for a management demo.
   */
  async function seedDemoMenu() {
    setStatus("Seeding demo menu...");
    try {
      // Create categories
      const bobaRes = await client.models.MenuCategory.create({
        name: "Boba Teas",
        sortOrder: 1,
        isActive: true,
      });
      if (bobaRes.errors?.length) {
        setStatus("Seed failed (category): " + bobaRes.errors[0].message);
        return;
      }

      const foodRes = await client.models.MenuCategory.create({
        name: "Sandwiches",
        sortOrder: 2,
        isActive: true,
      });
      if (foodRes.errors?.length) {
        setStatus("Seed failed (category): " + foodRes.errors[0].message);
        return;
      }

      const bobaId = bobaRes.data!.id;
      const foodId = foodRes.data!.id;

      // Create items
      const creates = await Promise.all([
        client.models.MenuItem.create({
          categoryId: bobaId,
          name: "Classic Milk Tea",
          description: "Black tea, milk, and brown sugar.",
          priceCents: 650,
          isAvailable: true,
          isActive: true,
          sortOrder: 1,
          imageUrl: "",
        }),
        client.models.MenuItem.create({
          categoryId: bobaId,
          name: "Taro Milk Tea",
          description: "Creamy taro with milk.",
          priceCents: 700,
          isAvailable: true,
          isActive: true,
          sortOrder: 2,
          imageUrl: "",
        }),
        client.models.MenuItem.create({
          categoryId: foodId,
          name: "Turkey Sandwich",
          description: "Turkey, lettuce, tomato, house sauce.",
          priceCents: 950,
          isAvailable: true,
          isActive: true,
          sortOrder: 1,
          imageUrl: "",
        }),
      ]);

      const firstErr = creates.find((r) => r.errors?.length)?.errors?.[0]?.message;
      if (firstErr) {
        setStatus("Seed failed (item): " + firstErr);
        return;
      }

      setStatus("Seed complete: created 2 categories + 3 items");
      await refreshCategories();
      await refreshItems();
    } catch (e) {
      setErr("Seed failed", e);
    }
  }

  /**
   * Wipes all MenuItem + MenuCategory records (DANGEROUS, demo-only).
   * We delete items first to avoid dangling references.
   */
  async function clearAllMenu() {
    setStatus("Clearing all menu data...");
    try {
      const itemRes = await client.models.MenuItem.list();
      if (itemRes.errors?.length) {
        setStatus("Clear failed (list items): " + itemRes.errors[0].message);
        return;
      }
      for (const it of itemRes.data) {
        await client.models.MenuItem.delete({ id: it.id });
      }

      const catRes = await client.models.MenuCategory.list();
      if (catRes.errors?.length) {
        setStatus("Clear failed (list categories): " + catRes.errors[0].message);
        return;
      }
      for (const c of catRes.data) {
        await client.models.MenuCategory.delete({ id: c.id });
      }

      setCategories([]);
      setItems([]);
      setStatus("Cleared all menu data");
    } catch (e) {
      setErr("Clear failed", e);
    }
  }

  // ----------------------------
  // ORDERS
  // ----------------------------
  async function refreshOrders() {
    setStatus("Listing orders...");
    try {
      const res = await client.models.Order.list();
      if (res.errors?.length) {
        setStatus("List orders failed: " + res.errors[0].message);
        return;
      }

      // Newest first (ISO sorts lexicographically)
      const sorted = [...res.data].sort((a, b) =>
        (a.createdAtIso ?? "") < (b.createdAtIso ?? "") ? 1 : -1
      );

      setOrders(sorted);
      setStatus(`Found: ${sorted.length} orders`);
    } catch (e) {
      setErr("List orders failed", e);
    }
  }

  async function createTestOrder() {
    setStatus("Creating test order...");
    try {
      const demoLines = [
        { itemId: "turkey", name: "Turkey Sandwich", qty: 1, priceCents: 950 },
        { itemId: "milk-tea", name: "Classic Milk Tea", qty: 2, priceCents: 650 },
      ];

      const totalCents = demoLines.reduce((sum, l) => sum + l.qty * l.priceCents, 0);

      const res = await client.models.Order.create({
        totalCents,
        currency: "USD",
        status: "SUBMITTED",
        itemsJson: JSON.stringify(demoLines),
        createdAtIso: new Date().toISOString(),
      });

      if (res.errors?.length) {
        setStatus("Create order failed: " + res.errors[0].message);
        return;
      }

      setStatus("Created order: " + res.data?.id);
      await refreshOrders();
    } catch (e) {
      setErr("Create order failed", e);
    }
  }

  async function clearAllOrdersConfirmed() {
    setStatus("Clearing all orders...");
    try {
      const res = await client.models.Order.list();
      if (res.errors?.length) {
        setStatus("Clear orders failed (list): " + res.errors[0].message);
        return;
      }

      for (const o of res.data) {
        await client.models.Order.delete({ id: o.id });
      }

      setOrders([]);
      setStatus("Cleared all orders");
    } catch (e) {
      setErr("Clear orders failed", e);
    }
  }

  function clearAllOrders() {
    Alert.alert(
      "Clear ALL Orders?",
      "This deletes every order in the database (demo tooling).",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: clearAllOrdersConfirmed },
      ]
    );
  }

  const Button = ({
    label,
    onPress,
    variant = "primary",
  }: {
    label: string;
    onPress: () => void;
    variant?: "primary" | "secondary" | "danger";
  }) => {
    const bg = variant === "primary" ? "black" : variant === "danger" ? "#7a1c1c" : "#333";
    return (
      <Pressable onPress={onPress} style={{ padding: 14, backgroundColor: bg, borderRadius: 10 }}>
        <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>{label}</Text>
      </Pressable>
    );
  };

  function formatMoney(cents: number, currency: string) {
    const dollars = (cents / 100).toFixed(2);
    return currency === "USD" ? `$${dollars}` : `${dollars} ${currency}`;
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ flex: 1, padding: 16, gap: 12 }}>
        <Stack.Screen options={{ title: "AWS Test" }} />

        <Text style={{ fontSize: 18, fontWeight: "800" }}>AWS Test</Text>
        <Text>Status: {status}</Text>

        <Text style={{ opacity: 0.7 }}>
          Categories loaded: {categories.length} | Items loaded: {items.length} | Orders loaded: {orders.length}
        </Text>

        <Button label="Seed Demo Menu (2 cats + 3 items)" onPress={seedDemoMenu} />
        <Button label="Create Test Category" onPress={createTestCategory} />
        <Button label="Create Test Item (uses first category)" onPress={createTestItem} />
        <Button label="List Categories" onPress={refreshCategories} variant="secondary" />
        <Button label="List Items" onPress={refreshItems} variant="secondary" />
        <Button label="Clear ALL Menu Data" onPress={clearAllMenu} variant="danger" />

        <View style={{ height: 8 }} />

        <Button label="Create Test Order" onPress={createTestOrder} />
        <Button label="List Orders" onPress={refreshOrders} variant="secondary" />
        <Button label="Clear ALL Orders" onPress={clearAllOrders} variant="danger" />

        {orders.length > 0 ? (
          <View style={{ gap: 10, marginTop: 8 }}>
            <Text style={{ fontWeight: "800" }}>Orders (newest first)</Text>
            {orders.slice(0, 10).map((o) => (
              <View
                key={o.id}
                style={{
                  borderWidth: 1,
                  borderColor: "#e5e5e5",
                  borderRadius: 12,
                  padding: 12,
                  gap: 6,
                }}
              >
                <Text style={{ fontWeight: "800" }}>
                  {formatMoney(o.totalCents ?? 0, o.currency ?? "USD")} • {o.status}
                </Text>
                <Text style={{ opacity: 0.7 }}>{o.createdAtIso ?? "(no createdAtIso)"}</Text>
                <Text style={{ opacity: 0.65 }} numberOfLines={1}>
                  ID: {o.id}
                </Text>
              </View>
            ))}
            {orders.length > 10 ? (
              <Text style={{ opacity: 0.6 }}>Showing newest 10 of {orders.length}</Text>
            ) : null}
          </View>
        ) : null}

        <Link href="/" asChild>
          <Pressable style={{ padding: 14, backgroundColor: "#555", borderRadius: 10 }}>
            <Text style={{ color: "white", textAlign: "center", fontWeight: "700" }}>
              Back to Menu
            </Text>
          </Pressable>
        </Link>

        <Text style={{ marginTop: 10, opacity: 0.55, fontSize: 12 }}>
          Note: This is demo tooling. Later we will lock down mutations and move admin actions to a separate app.
        </Text>
      </View>
    </ScrollView>
  );
}
