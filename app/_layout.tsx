// app/_layout.tsx

import React, { useEffect } from "react";
import { Stack } from "expo-router";

// MUST be first: Amplify needs RNG + URL polyfills on React Native
import "react-native-get-random-values";
import "react-native-url-polyfill/auto";


import { Amplify } from "aws-amplify";
import outputs from "../amplify_outputs.json";

import { syncMenuFromCloud } from "../src/data/menuRepo";
// Configure Amplify once at module load
Amplify.configure(outputs);

export default function RootLayout() {
  useEffect(() => {
    // Fire-and-forget: UI uses cached data immediately, then updates after sync.
    syncMenuFromCloud();
  }, []);
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Menu" }} />
      <Stack.Screen name="item/[id]" options={{ title: "Item" }} />
      <Stack.Screen name="cart" options={{ title: "Cart" }} />
      <Stack.Screen name="aws-test" options={{ title: "AWS Test" }} />
    </Stack>
  );
}
