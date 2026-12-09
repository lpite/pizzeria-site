export interface Pizza {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  inFuture?: boolean;
  categoryId: number;
}

export const PIZZA_CATEGORIES: { id: number; name: string }[] = [
  { id: 1, name: "М'ясні" },
  { id: 2, name: 'Вегетарианські' },
  { id: 3, name: 'Гриль' },
  { id: 4, name: 'Гострі' },
];
