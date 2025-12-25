import { MenuCategory, MenuItem } from "../types/menu";

export const categories: MenuCategory[] = [
  { id: "boba", name: "Boba Teas", sortOrder: 1 },
  { id: "sandwiches", name: "Sandwiches", sortOrder: 2 },
];

export const items: MenuItem[] = [
  {
    id: "milk-tea",
    categoryId: "boba",
    name: "Classic Milk Tea",
    description: "Black tea, milk, and brown sugar.",
    priceCents: 650,
    isAvailable: true,
  },
  {
    id: "taro",
    categoryId: "boba",
    name: "Taro Milk Tea",
    description: "Creamy taro with milk.",
    priceCents: 700,
    isAvailable: true,
  },
  {
    id: "turkey",
    categoryId: "sandwiches",
    name: "Turkey Sandwich",
    description: "Turkey, lettuce, tomato, house sauce.",
    priceCents: 950,
    isAvailable: true,
  },
];
