import { getMenuItems } from "./menuRepo";

export function getItemByIdMap() {
  const items = getMenuItems();
  return Object.fromEntries(items.map((i) => [i.id, i]));
}
