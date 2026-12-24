import type { Language } from "./types";

const ui = {
  searchPlaceholder: { tr: "Tatlı, kahve, içecek ara", en: "Search desserts, coffee, drinks" },
  search: { tr: "Ara", en: "Search" },
  clearSearch: { tr: "Aramayı temizle", en: "Clear search" },
  categories: { tr: "Kategoriler", en: "Categories" },
  language: { tr: "Dil", en: "Language" },
  close: { tr: "Kapat", en: "Close" },
  loading: { tr: "Menü yükleniyor", en: "Loading the menu" },
  offline: {
    tr: "Güncel menüye ulaşılamadı. Fiyatlar değişmiş olabilir, lütfen garsona sorun.",
    en: "We couldn't load the latest menu. Prices may have changed, please ask your waiter.",
  },
  discount: { tr: "indirim", en: "off" },
  discountApplied: { tr: "Yeni yıla özel, tüm ürünlerde", en: "New Year special, on everything" },
  popular: { tr: "Popüler", en: "Popular" },
  unavailable: { tr: "Tükendi", en: "Sold out" },
  askPrice: { tr: "Fiyatı sorun", en: "Ask for price" },
  farewell: { tr: "Afiyet olsun", en: "Enjoy" },
  backToTop: { tr: "Başa dön", en: "Back to top" },
} as const;

export function tUi(key: keyof typeof ui, lang: Language): string {
  return ui[key][lang];
}

export function tNoResults(lang: Language, query: string): string {
  return lang === "tr"
    ? `“${query}” menüde yok. Daha kısa bir kelime deneyin.`
    : `“${query}” isn't on the menu. Try a shorter word.`;
}

export function tItemsCount(lang: Language, count: number): string {
  if (lang === "tr") return `${count} ürün`;
  return count === 1 ? "1 item" : `${count} items`;
}
