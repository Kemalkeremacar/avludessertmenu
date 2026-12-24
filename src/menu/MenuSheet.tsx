import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { MenuCategory, MenuItem } from "../data/menu-types";
import { useLanguage } from "../i18n/LanguageContext";
import { tNoResults, tUi } from "../i18n/translations";
import type { Flavor } from "./flavors";
import { displayName, displayPrice, fold } from "./format";

type Props = {
  mode: "closed" | "categories" | "search";
  categories: MenuCategory[];
  flavors: Flavor[];
  items: MenuItem[];
  onClose: () => void;
  onCategory: (id: string) => void;
  onItem: (item: MenuItem) => void;
};

export default function MenuSheet({
  mode,
  categories,
  flavors,
  items,
  onClose,
  onCategory,
  onItem,
}: Props) {
  const { lang } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const el = dialog.current!;
    if (mode === "closed") return;
    setQuery("");
    if (!el.open) el.showModal();
    if (mode === "search") input.current?.focus();
    else el.focus();
    document.documentElement.classList.add("mn-locked");
    return () => document.documentElement.classList.remove("mn-locked");
  }, [mode]);

  const index = useMemo(() => {
    const labels = new Map(categories.map((c) => [c.id, c]));
    return items
      .filter((item) => labels.has(item.category))
      .map((item) => {
        const label = labels.get(item.category)!.label;
        return {
          item,
          name: fold(`${item.name.tr} ${item.name.en}`),
          rest: fold(
            `${item.description.tr} ${item.description.en} ${label.tr} ${label.en}`
          ),
        };
      });
  }, [items, categories]);

  const results = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const hits = index.filter((e) =>
      words.every((w) => e.name.includes(w) || e.rest.includes(w))
    );
    const inName = (e: (typeof index)[number]) => words.every((w) => e.name.includes(w));
    return [...hits.filter(inName), ...hits.filter((e) => !inName(e))].map((e) => e.item);
  }, [query, index]);

  const leave = (then?: () => void) => {
    dialog.current?.close();
    // Kaydırma kilidi kalktıktan sonra hedefe git
    document.documentElement.classList.remove("mn-locked");
    then?.();
  };

  return (
    <dialog
      ref={dialog}
      className="mn-sheet"
      tabIndex={-1}
      aria-label={tUi(mode === "search" ? "search" : "categories", lang)}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && leave()}
    >
      <div className="mn-sheet-in">
        <div className="mn-search">
          <Search aria-hidden="true" />
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label={tUi("searchPlaceholder", lang)}
            placeholder={tUi("searchPlaceholder", lang)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && input.current?.blur()}
          />
          <button type="button" aria-label={tUi("close", lang)} onClick={() => leave()}>
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="mn-sheet-body">
          {results === null ? (
            <ul className="mn-tiles">
              {categories.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    data-flavor={flavors[i]}
                    onClick={() => leave(() => onCategory(c.id))}
                  >
                    {displayName(c.label, lang)}
                  </button>
                </li>
              ))}
            </ul>
          ) : results.length ? (
            <ul className="mn-results">
              {results.map((item) => {
                const at = categories.findIndex((c) => c.id === item.category);
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => leave(() => onItem(item))}>
                      <i data-flavor={flavors[at]} aria-hidden="true" />
                      <span>
                        {displayName(item.name, lang)}
                        <small>
                          {item.isAvailable === false
                            ? tUi("unavailable", lang)
                            : displayName(categories[at].label, lang)}
                        </small>
                      </span>
                      <b>{displayPrice(item.price)}</b>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mn-none">{tNoResults(lang, query.trim())}</p>
          )}
        </div>
      </div>
    </dialog>
  );
}
