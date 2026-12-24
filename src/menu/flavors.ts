import type { MenuCategory } from "../data/menu-types";

const FLAVORS = [
  "strawberry",
  "lemon",
  "vanilla",
  "chocolate",
  "caramel",
  "ice",
  "hibiscus",
  "matcha",
  "pistachio",
  "orange",
] as const;

export type Flavor = (typeof FLAVORS)[number];

const BY_CATEGORY: Record<string, Flavor> = {
  "yeni-urunlerimizi-denediniz-mi": "strawberry",
  "avlu-kahvalti": "lemon",
  "sahlep-mevismi": "vanilla",
  desserts: "chocolate",
  "sicak-bir-mutluluk": "caramel",
  "turkish-coffee": "chocolate",
  coffee: "vanilla",
  "flavored-coffee": "caramel",
  frappe: "ice",
  tea: "hibiscus",
  matcha: "matcha",
  milkshake: "strawberry",
  frozen: "ice",
  "saglikli-kaseler-cok-yakinda-avluda": "pistachio",
  smoothie: "strawberry",
  "fresh-juice": "orange",
  mocktail: "hibiscus",
  "lemonade-bar": "lemon",
  "soft-drinks": "ice",
  "ice-cream": "strawberry",
  toast: "caramel",
};

/** Panelden eklenen yeni kategoriler de renk alır; komşu iki kat aynı renk olmaz. */
export function assignFlavors(categories: MenuCategory[]): Flavor[] {
  const result: Flavor[] = [];
  categories.forEach((category, index) => {
    let flavor = BY_CATEGORY[category.id] ?? FLAVORS[index % FLAVORS.length];
    if (flavor === result[index - 1]) {
      flavor = FLAVORS[(FLAVORS.indexOf(flavor) + 1) % FLAVORS.length];
    }
    result.push(flavor);
  });
  return result;
}
