import type { Language, LocalizedString } from "../i18n/types";

/** Panelde boş alan yerine "-" veya "." yazılmış; bunlar müşteriye gösterilmez. */
const isBlank = (text: string) => !/[\p{L}\p{N}]/u.test(text);

const titleCase = (word: string) =>
  word.charAt(0).toLocaleUpperCase("tr") + word.slice(1).toLocaleLowerCase("tr");

function tidy(text: string): string {
  const clean = text
    // Yan yana tekrarlanan emojiyi teke indir, çevresine boşluk koy
    .replace(/(\p{Extended_Pictographic}\uFE0F?)(?:\s*\1)*/gu, " $1 ")
    .replace(/\s*\(\s*/g, " (")
    .replace(/\s+/g, " ")
    .trim();

  const allCaps = clean === clean.toLocaleUpperCase("tr");
  return clean.replace(/\p{L}+/gu, (word, index: number) => {
    if (word !== word.toLocaleUpperCase("tr")) return word;
    if (allCaps) {
      if (index > 0 && /^(VE|İLE|Mİ|MI)$/.test(word)) {
        return word.toLocaleLowerCase("tr");
      }
      return word.length > 1 ? titleCase(word) : word;
    }
    // "THY" gibi kısaltmalar kalsın, "ÇOK" düzelsin
    return word.length > 3 || /[ÇĞİÖŞÜ]/.test(word) ? titleCase(word) : word;
  });
}

/** İngilizcesi girilmemişse Türkçesine döner. */
export function displayName(text: LocalizedString, lang: Language): string {
  return tidy(isBlank(text[lang]) ? text.tr : text[lang]);
}

const normalize = (text: string) =>
  text.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, "");

/** Boş ya da ürün adının aynısı olan açıklamayı gizler. */
export function displayDescription(
  description: LocalizedString | undefined,
  name: LocalizedString,
  lang: Language
): string | null {
  if (!description) return null;
  const text = isBlank(description[lang]) ? description.tr : description[lang];
  if (isBlank(text)) return null;
  if ([name.tr, name.en].some((n) => normalize(n) === normalize(text))) {
    return null;
  }
  const trimmed = text.trim();
  if (trimmed !== trimmed.toLocaleUpperCase("tr")) return trimmed;
  const lower = trimmed.toLocaleLowerCase("tr").replace(/\s*-\s*/g, ", ");
  return lower.charAt(0).toLocaleUpperCase("tr") + lower.slice(1);
}

/** "170TL", "200" ve "200 TL" aynı görünür. Rakam yoksa null döner. */
export function displayPrice(price: string): string | null {
  if (!/\d/.test(price)) return null;
  const plain = price.trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:tl|₺)?$/i);
  return plain ? `${plain[1]} TL` : price.trim();
}

/** Aramada büyük/küçük harf ve Türkçe karakter farkını yok sayar. */
export const fold = (text: string) =>
  text
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
