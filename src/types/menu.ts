export type MoneyCents = number;

export type MenuCategory = {
  id: string;
  name: string;
  sortOrder: number;
};

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  priceCents: MoneyCents;
  imageUrl?: string;
  isAvailable: boolean;
};
