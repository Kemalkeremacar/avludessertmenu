import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ArrowUp, LayoutGrid, Search } from "lucide-react";
import "@fontsource/corben/700.css";
import "@fontsource-variable/figtree/wght.css";
import "./menu.css";
import { getCafeInfo, getCategories, getMenuItems } from "../api/menu";
import type { CafeInfo, MenuCategory, MenuItem } from "../data/menu-types";
import { useLanguage } from "../i18n/LanguageContext";
import { tItemsCount, tUi } from "../i18n/translations";
import Courtyard from "./Courtyard";
import { Countdown, Lights } from "./Festive";
import Doodle from "./Doodle";
import MenuSheet from "./MenuSheet";
import { assignFlavors, type Flavor } from "./flavors";
import { displayDescription, displayName, displayPrice } from "./format";
import { useFestive } from "./season";
import { useScrollMotion } from "./useScrollMotion";

type MenuData = {
  cafe: CafeInfo;
  categories: MenuCategory[];
  items: MenuItem[];
  offline: boolean;
};

async function loadMenu(): Promise<MenuData> {
  try {
    const [categories, cafe, items] = await Promise.all([
      getCategories(),
      getCafeInfo(),
      getMenuItems(),
    ]);
    return { categories, cafe, items, offline: false };
  } catch (error) {
    console.error("Failed to load menu data:", error);
    // Yedek menü yalnızca gerektiğinde indirilir
    const backup = await import("../data/menu-data");
    return {
      categories: backup.categories,
      cafe: backup.cafeInfo,
      items: backup.menuItems,
      offline: true,
    };
  }
}

function setCategoryInUrl(id: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("cat", id);
  window.history.replaceState(null, "", url);
}

function LanguageSwitch() {
  const { lang, setLang } = useLanguage();
  return (
    <fieldset className="mn-lang">
      <legend className="mn-sr">{tUi("language", lang)}</legend>
      {(["tr", "en"] as const).map((code) => (
        <label key={code}>
          <input
            type="radio"
            name="menu-language"
            checked={lang === code}
            onChange={() => setLang(code)}
          />
          <span>{code.toUpperCase()}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Row({ item }: { item: MenuItem }) {
  const { lang } = useLanguage();
  const name = displayName(item.name, lang);
  const description = displayDescription(item.description, item.name, lang);
  const price = displayPrice(item.price);
  const soldOut = item.isAvailable === false;

  return (
    <li id={`item-${item.id}`} className="mn-row" data-soldout={soldOut || undefined}>
      <div className="mn-row-text">
        <h3>{name}</h3>
        {description && <p>{description}</p>}
        {(item.isPopular || soldOut) && (
          <p className="mn-tags">
            {soldOut && <span className="mn-soldout">{tUi("unavailable", lang)}</span>}
            {item.isPopular && !soldOut && <span>{tUi("popular", lang)}</span>}
          </p>
        )}
      </div>
      {price ? (
        <strong className="mn-price">{price}</strong>
      ) : (
        <span className="mn-ask">{tUi("askPrice", lang)}</span>
      )}
      {item.image && <img src={item.image} alt="" loading="lazy" />}
    </li>
  );
}

function Rail({
  categories,
  flavors,
  active,
  onSelect,
}: {
  categories: MenuCategory[];
  flavors: Flavor[];
  active: string;
  onSelect: (id: string) => void;
}) {
  const { lang } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<CSSProperties>({ opacity: 0 });
  const index = categories.findIndex((c) => c.id === active);

  useEffect(() => {
    const rail = ref.current!;
    const place = () => {
      const chip = rail.querySelector<HTMLElement>("[aria-current]");
      if (!chip) return setPill({ opacity: 0 });
      setPill({ width: chip.offsetWidth, transform: `translateX(${chip.offsetLeft}px)` });
      rail.scrollTo({
        left: chip.offsetLeft - (rail.clientWidth - chip.offsetWidth) / 2,
        behavior: "smooth",
      });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(rail);
    document.fonts?.ready.then(place);
    return () => observer.disconnect();
  }, [active, lang, categories]);

  return (
    <nav className="mn-rail" aria-label={tUi("categories", lang)}>
      <div ref={ref}>
        <span className="mn-pill" data-flavor={flavors[index]} style={pill} />
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            data-dark={
              (c.id === active && ["chocolate", "hibiscus"].includes(flavors[index])) || undefined
            }
            aria-current={c.id === active ? "true" : undefined}
            onClick={() => onSelect(c.id)}
          >
            {displayName(c.label, lang)}
          </button>
        ))}
      </div>
    </nav>
  );
}

export default function MenuPage() {
  const { lang } = useLanguage();
  const festive = useFestive();
  const [data, setData] = useState<MenuData | null>(null);
  const [active, setActive] = useState("");
  const [sheet, setSheet] = useState<"closed" | "categories" | "search">("closed");
  const jumping = useRef(0);

  useEffect(() => {
    let cancelled = false;
    loadMenu().then((menu) => {
      if (!cancelled) setData(menu);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Admin sayfalarının renkleri etkilenmesin diye sayfa zemini yalnızca burada koyulaşır
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const previous = meta?.content;
    root.classList.add("mn-html");
    if (meta) meta.content = "#1d0d0a";
    return () => {
      root.classList.remove("mn-html");
      if (meta && previous) meta.content = previous;
    };
  }, []);

  const layers = useMemo(() => {
    if (!data) return [];
    return data.categories
      .map((category) => ({
        category,
        items: data.items.filter((item) => item.category === category.id),
      }))
      .filter((layer) => layer.items.length > 0);
  }, [data]);

  const categories = useMemo(() => layers.map((l) => l.category), [layers]);
  const flavors = useMemo(() => assignFlavors(categories), [categories]);

  useScrollMotion(layers.length > 0);

  const goTo = useCallback((id: string, smooth = true) => {
    const section = document.getElementById(`cat-${id}`);
    if (!section) return;
    jumping.current = Date.now() + (smooth ? 900 : 100);
    setActive(id);
    setCategoryInUrl(id);
    section.scrollIntoView({ behavior: smooth ? "auto" : "instant", block: "start" });
  }, []);

  const goToItem = useCallback((item: MenuItem) => {
    const row = document.getElementById(`item-${item.id}`);
    if (!row) return;
    jumping.current = Date.now() + 900;
    setActive(item.category);
    row.scrollIntoView({ block: "center" });
    row.classList.remove("mn-found");
    void row.offsetWidth; // animasyonu yeniden başlat
    row.classList.add("mn-found");
  }, []);

  // QR bağlantısı ?cat=... taşıyorsa doğrudan o kata in
  useEffect(() => {
    if (!categories.length) return;
    const wanted = new URLSearchParams(window.location.search).get("cat");
    if (wanted && categories.some((c) => c.id === wanted)) goTo(wanted, false);
  }, [categories, goTo]);

  // Ekranda hangi kat varsa şeritte o seçili görünür
  useEffect(() => {
    if (!categories.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (Date.now() < jumping.current) return;
      const line = window.innerHeight * 0.35;
      let current = "";
      for (const c of categories) {
        const top = document.getElementById(`cat-${c.id}`)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = c.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [categories]);

  const cafe = data?.cafe;

  return (
    <div className="mn" data-festive={festive || undefined}>
      <header className="mn-hero">
        <Courtyard festive={festive} />
        {festive && <Lights />}
        <div className="mn-hero-top">
          <LanguageSwitch />
        </div>
        <div className="mn-brand">
          <h1>{cafe?.name ?? "Avlu Dessert"}</h1>
          {cafe && <p>{cafe.tagline[lang]}</p>}
          {cafe?.hours && <p className="mn-hours">{cafe.hours[lang]}</p>}
        </div>
        <div className="mn-hero-foot">
          {/* Yeni yıl indirimi de temayla birlikte 1 Ocak'ta kalkar */}
          {festive && (
            <>
              <Countdown />
              <p className="mn-cookie">
                <b>{lang === "tr" ? "%10" : "10%"}</b>
                <span>{tUi("discount", lang)}</span>
                <small>{tUi("discountApplied", lang)}</small>
              </p>
            </>
          )}
        </div>
      </header>

      {data ? (
        <>
          <Rail categories={categories} flavors={flavors} active={active} onSelect={goTo} />
          <main>
            {data.offline && (
              <p className="mn-offline" role="status">
                {tUi("offline", lang)}
              </p>
            )}
            {layers.map(({ category, items }, i) => {
              const description = displayDescription(category.description, category.label, lang);
              return (
                <section
                  key={category.id}
                  id={`cat-${category.id}`}
                  className="mn-layer"
                  data-flavor={flavors[i]}
                  aria-labelledby={`title-${category.id}`}
                >
                  <span
                    className="mn-icing"
                    data-flavor={i > 0 ? flavors[i - 1] : "cream"}
                    aria-hidden="true"
                  />
                  <div className="mn-doodles" aria-hidden="true">
                    <Doodle category={category.id} />
                    {items.length > 6 && <Doodle category={category.id} small />}
                  </div>
                  <div className="mn-layer-in">
                    <header>
                      <h2 id={`title-${category.id}`}>
                        {displayName(category.label, lang)
                          .split(" ")
                          .map((word, w) => (
                            <Fragment key={w}>
                              {w > 0 && " "}
                              <span style={{ "--w": w } as CSSProperties}>{word}</span>
                            </Fragment>
                          ))}
                      </h2>
                      <p>
                        {description && <span>{description}</span>}
                        <span>{tItemsCount(lang, items.length)}</span>
                      </p>
                    </header>
                    <ul>
                      {items.map((item) => (
                        <Row key={item.id} item={item} />
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
          </main>
          <footer className="mn-foot">
            <span
              className="mn-icing"
              data-flavor={flavors[flavors.length - 1] ?? "cream"}
              aria-hidden="true"
            />
            <p className="mn-farewell">{tUi("farewell", lang)}</p>
            {cafe?.hours && <p>{cafe.hours[lang]}</p>}
            <button type="button" onClick={() => window.scrollTo({ top: 0 })}>
              <ArrowUp aria-hidden="true" />
              {tUi("backToTop", lang)}
            </button>
          </footer>

          <div className="mn-dock">
            <button type="button" onClick={() => setSheet("categories")}>
              <LayoutGrid aria-hidden="true" />
              {tUi("categories", lang)}
            </button>
            <button type="button" onClick={() => setSheet("search")}>
              <Search aria-hidden="true" />
              {tUi("search", lang)}
            </button>
          </div>

          <MenuSheet
            mode={sheet}
            categories={categories}
            flavors={flavors}
            items={data.items}
            onClose={() => setSheet("closed")}
            onCategory={goTo}
            onItem={goToItem}
          />
        </>
      ) : (
        <div className="mn-loading" role="status">
          <span className="mn-sr">{tUi("loading", lang)}</span>
          {(["strawberry", "lemon", "vanilla", "chocolate"] as const).map((flavor) => (
            <i key={flavor} data-flavor={flavor} />
          ))}
        </div>
      )}
    </div>
  );
}
