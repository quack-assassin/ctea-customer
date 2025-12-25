import { create } from "zustand";
import type { MenuItem } from "../types/menu";

export type CartLine = {
  itemId: string;
  name: string;
  priceCents: number;
  qty: number;
};

type CartState = {
  lines: Record<string, CartLine>;

  addItem: (item: MenuItem) => void;        // adds (or increments) using MenuItem
  incrementOne: (itemId: string) => void;   // increments existing line by 1
  removeOne: (itemId: string) => void;      // decrements by 1, deletes at 0
  removeItem: (itemId: string) => void;     // deletes line regardless of qty
  setQty: (itemId: string, qty: number) => void; // sets qty; deletes if <= 0

  clear: () => void;

  totalCents: () => number;
  totalQty: () => number;
};

export const useCart = create<CartState>((set, get) => ({
  lines: {},

  addItem: (item) =>
    set((state) => {
      const existing = state.lines[item.id];
      const nextQty = (existing?.qty ?? 0) + 1;

      return {
        lines: {
          ...state.lines,
          [item.id]: {
            itemId: item.id,
            name: item.name,
            priceCents: item.priceCents,
            qty: nextQty,
          },
        },
      };
    }),

  incrementOne: (itemId) =>
    set((state) => {
      const existing = state.lines[itemId];
      if (!existing) return state; // only increments if it already exists in cart
      return {
        lines: {
          ...state.lines,
          [itemId]: { ...existing, qty: existing.qty + 1 },
        },
      };
    }),

  removeOne: (itemId) =>
    set((state) => {
      const existing = state.lines[itemId];
      if (!existing) return state;

      const nextQty = existing.qty - 1;
      const nextLines = { ...state.lines };

      if (nextQty <= 0) delete nextLines[itemId];
      else nextLines[itemId] = { ...existing, qty: nextQty };

      return { lines: nextLines };
    }),

  removeItem: (itemId) =>
    set((state) => {
      if (!state.lines[itemId]) return state;
      const nextLines = { ...state.lines };
      delete nextLines[itemId];
      return { lines: nextLines };
    }),

  setQty: (itemId, qty) =>
    set((state) => {
      const existing = state.lines[itemId];
      if (!existing) return state;

      const cleanQty = Number.isFinite(qty) ? Math.floor(qty) : existing.qty;
      const nextLines = { ...state.lines };

      if (cleanQty <= 0) delete nextLines[itemId];
      else nextLines[itemId] = { ...existing, qty: cleanQty };

      return { lines: nextLines };
    }),

  clear: () => set({ lines: {} }),

  totalCents: () =>
    Object.values(get().lines).reduce((sum, l) => sum + l.priceCents * l.qty, 0),

  totalQty: () => Object.values(get().lines).reduce((sum, l) => sum + l.qty, 0),
}));
