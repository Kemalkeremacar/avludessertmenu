import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "./AuthContext";
import {
  createMenuItem,
  deleteMenuItem,
  getCategories,
  getMenuItems,
  updateMenuItemAvailability,
  updateMenuItemPrice,
  type CreateMenuItemInput,
} from "../api/menu";
import type { MenuCategory, MenuItem } from "../data/menu-types";

type AddProductForm = {
  nameTr: string;
  nameEn: string;
  descriptionTr: string;
  descriptionEn: string;
  price: string;
  categoryId: string;
  isPopular: boolean;
  isAvailable: boolean;
};

const emptyForm = (categoryId = ""): AddProductForm => ({
  nameTr: "",
  nameEn: "",
  descriptionTr: "",
  descriptionEn: "",
  price: "",
  categoryId,
  isPopular: false,
  isAvailable: true,
});

export default function AdminPanel() {
  const { signOut, isLoading: isAuthLoading } = useAuth();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [addForm, setAddForm] = useState<AddProductForm>(() => emptyForm());

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setError(null);
    setTimeout(() => setSuccess(null), 3000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [cats, loadedItems] = await Promise.all([
        getCategories(),
        getMenuItems(),
      ]);
      setCategories(cats);
      setItems(loadedItems);
      setAddForm((prev) =>
        prev.categoryId ? prev : emptyForm(cats[0]?.id ?? "")
      );
    } catch (err) {
      setError("Veriler yüklenirken hata oluştu.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "all" || item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.name.tr.toLowerCase().includes(q) ||
        item.name.en.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [items, query, activeCategory]);

  const handlePriceChange = async (id: string, price: string) => {
    setSavingId(id);
    clearMessages();
    try {
      await updateMenuItemPrice(id, price);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, price } : item))
      );
      const name = items.find((i) => i.id === id)?.name.tr ?? "";
      showSuccess(`"${name}" fiyatı güncellendi.`);
    } catch (err) {
      console.error(err);
      setError("Fiyat güncellenirken hata oluştu.");
    } finally {
      setSavingId(null);
    }
  };

  const handleAvailabilityChange = async (
    id: string,
    isAvailable: boolean
  ) => {
    clearMessages();
    try {
      await updateMenuItemAvailability(id, isAvailable);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isAvailable } : item))
      );
      const name = items.find((i) => i.id === id)?.name.tr ?? "";
      showSuccess(
        isAvailable
          ? `"${name}" satışa alındı.`
          : `"${name}" tükendi olarak işaretlendi.`
      );
    } catch (err) {
      console.error(err);
      setError("Durum güncellenirken hata oluştu.");
    }
  };

  const handleDelete = async (item: MenuItem) => {
    const confirmed = window.confirm(
      `"${item.name.tr}" ürünü menüden kalıcı olarak silinecek.\n\nDevam etmek istiyor musunuz?`
    );
    if (!confirmed) return;

    setDeletingId(item.id);
    clearMessages();
    try {
      await deleteMenuItem(item.id);
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      showSuccess(`"${item.name.tr}" silindi.`);
    } catch (err) {
      console.error(err);
      setError(
        "Ürün silinirken hata oluştu. Supabase'de DELETE yetkisi ekli mi kontrol edin."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();

    if (!addForm.nameTr.trim()) {
      setError("Türkçe ürün adı zorunludur.");
      return;
    }
    if (!addForm.nameEn.trim()) {
      setError("İngilizce ürün adı zorunludur.");
      return;
    }
    if (!addForm.price.trim()) {
      setError("Fiyat zorunludur. Örnek: 150");
      return;
    }
    if (!addForm.categoryId) {
      setError("Hangi kategoriye ekleneceğini seçmelisiniz.");
      return;
    }

    const payload: CreateMenuItemInput = {
      nameTr: addForm.nameTr,
      nameEn: addForm.nameEn,
      descriptionTr: addForm.descriptionTr,
      descriptionEn: addForm.descriptionEn,
      price: addForm.price,
      categoryId: addForm.categoryId,
      isPopular: addForm.isPopular,
      isAvailable: addForm.isAvailable,
    };

    setIsCreating(true);
    try {
      const created = await createMenuItem(payload);
      setItems((prev) => [...prev, created]);
      showSuccess(`"${created.name.tr}" menüye eklendi!`);
      setAddForm(emptyForm(addForm.categoryId));
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
      setError(
        "Ürün eklenirken hata oluştu. Bu isimde bir ürün zaten olabilir."
      );
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading || isAuthLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-cream">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
          <p className="type-body text-espresso/60">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-cream p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-medium text-espresso">
              Avlu Dessert Yönetim Paneli
            </h1>
            <p className="mt-1 text-sm text-espresso/50">
              {items.length} ürün &middot; {categories.length} kategori
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm((open) => !open);
                clearMessages();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-4 py-2.5 text-sm font-medium text-cream transition hover:bg-espresso/90"
            >
              <span className="text-base leading-none">+</span>
              {showAddForm ? "Formu Kapat" : "Yeni Ürün Ekle"}
            </button>
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-gold/20 bg-parchment px-4 py-2.5 text-sm font-medium text-espresso transition hover:bg-gold/10"
            >
              Çıkış Yap
            </button>
          </div>
        </div>

        {/* Success message */}
        {success && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            {success}
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Add product form */}
        {showAddForm && (
          <form
            onSubmit={handleCreate}
            className="mb-6 rounded-3xl border-2 border-gold/20 bg-parchment p-5 shadow-soft sm:p-6"
          >
            <h2 className="mb-1 text-lg font-medium text-espresso">
              Yeni Ürün Ekle
            </h2>
            <p className="mb-5 text-xs text-espresso/50">
              Yıldız (*) olan alanlar zorunludur. "TL" otomatik eklenir.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-espresso/80">
                  Ürün Adı (Türkçe) *
                </span>
                <input
                  type="text"
                  value={addForm.nameTr}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, nameTr: e.target.value }))
                  }
                  placeholder="Örn: Fıstıklı Baklava"
                  className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-espresso/80">
                  Ürün Adı (İngilizce) *
                </span>
                <input
                  type="text"
                  value={addForm.nameEn}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, nameEn: e.target.value }))
                  }
                  placeholder="Örn: Pistachio Baklava"
                  className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-espresso/80">
                  Açıklama (Türkçe)
                </span>
                <input
                  type="text"
                  value={addForm.descriptionTr}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      descriptionTr: e.target.value,
                    }))
                  }
                  placeholder="Opsiyonel — boş kalırsa ürün adı kullanılır"
                  className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-espresso/80">
                  Açıklama (İngilizce)
                </span>
                <input
                  type="text"
                  value={addForm.descriptionEn}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      descriptionEn: e.target.value,
                    }))
                  }
                  placeholder="Opsiyonel — boş kalırsa ürün adı kullanılır"
                  className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-espresso/80">
                  Fiyat *
                </span>
                <input
                  type="text"
                  value={addForm.price}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  placeholder="Sadece sayı yazın — Örn: 150"
                  className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-espresso/80">
                  Kategori *
                </span>
                <select
                  value={addForm.categoryId}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      categoryId: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label.tr}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-5 rounded-xl bg-cream/60 px-4 py-3">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={addForm.isPopular}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      isPopular: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-gold/20 text-espresso accent-espresso"
                />
                <span className="text-sm text-espresso">
                  Popüler olarak işaretle
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={addForm.isAvailable}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      isAvailable: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-gold/20 text-espresso accent-espresso"
                />
                <span className="text-sm text-espresso">
                  Hemen satışa al
                </span>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-6 py-2.5 text-sm font-semibold text-cream transition hover:bg-espresso/90 disabled:opacity-50"
              >
                {isCreating ? "Ekleniyor..." : "Menüye Ekle"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  clearMessages();
                }}
                className="rounded-xl border border-gold/20 bg-cream px-6 py-2.5 text-sm font-medium text-espresso transition hover:bg-gold/10"
              >
                Vazgeç
              </button>
            </div>
          </form>
        )}

        {/* Search & filter bar */}
        <div className="mb-5 space-y-3 sm:flex sm:items-center sm:gap-4 sm:space-y-0">
          <input
            type="text"
            placeholder="Ürün ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-gold/20 bg-parchment px-4 py-2.5 text-espresso outline-none transition focus:border-gold sm:max-w-xs"
          />

          <select
            value={activeCategory}
            onChange={(e) => setActiveCategory(e.target.value)}
            aria-label="Kategori filtrele"
            className="w-full rounded-xl border border-gold/20 bg-parchment px-4 py-2.5 text-espresso outline-none transition focus:border-gold sm:w-auto"
          >
            <option value="all">Tüm kategoriler ({items.length})</option>
            {categories.map((cat) => {
              const count = items.filter((i) => i.category === cat.id).length;
              return (
                <option key={cat.id} value={cat.id}>
                  {cat.label.tr} ({count})
                </option>
              );
            })}
          </select>
        </div>

        {/* Product list */}
        <div className="rounded-3xl border border-gold/10 bg-parchment p-4 shadow-soft sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-medium text-espresso/50">
              {filteredItems.length === items.length
                ? `${items.length} ürün`
                : `${filteredItems.length} / ${items.length} ürün gösteriliyor`}
            </p>
          </div>

          <div className="mb-3 hidden grid-cols-[1fr_10rem_5rem_4.5rem] gap-4 border-b border-gold/10 pb-2 text-xs font-semibold uppercase tracking-wide text-espresso/40 sm:grid">
            <span>Ürün Adı</span>
            <span>Fiyat</span>
            <span>Durum</span>
            <span></span>
          </div>

          <div className="space-y-2">
            {filteredItems.map((item) => (
              <AdminProductRow
                key={item.id}
                item={item}
                category={categories.find((c) => c.id === item.category)}
                isSaving={savingId === item.id}
                isDeleting={deletingId === item.id}
                onPriceChange={handlePriceChange}
                onAvailabilityChange={handleAvailabilityChange}
                onDelete={handleDelete}
              />
            ))}

            {filteredItems.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-lg text-espresso/40">Ürün bulunamadı</p>
                <p className="mt-1 text-sm text-espresso/30">
                  Farklı bir arama veya kategori deneyin.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type AdminProductRowProps = {
  item: MenuItem;
  category: MenuCategory | undefined;
  isSaving: boolean;
  isDeleting: boolean;
  onPriceChange: (id: string, price: string) => Promise<void>;
  onAvailabilityChange: (id: string, isAvailable: boolean) => Promise<void>;
  onDelete: (item: MenuItem) => Promise<void>;
};

function AdminProductRow({
  item,
  category,
  isSaving,
  isDeleting,
  onPriceChange,
  onAvailabilityChange,
  onDelete,
}: AdminProductRowProps) {
  const [price, setPrice] = useState(item.price);
  const isUnavailable = !(item.isAvailable ?? true);

  useEffect(() => {
    setPrice(item.price);
  }, [item.price]);

  return (
    <div
      className={[
        "grid grid-cols-1 gap-3 rounded-xl border p-3 transition-colors sm:grid-cols-[1fr_10rem_5rem_4.5rem] sm:items-center sm:gap-4",
        isUnavailable
          ? "border-red-100 bg-red-50/40"
          : "border-gold/10 bg-cream",
      ].join(" ")}
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-espresso">{item.name.tr}</p>
        <p className="truncate text-xs text-espresso/40">
          {item.name.en}
          {category && (
            <span className="ml-1.5 inline-block rounded bg-gold/10 px-1.5 py-0.5 text-[10px] font-medium text-espresso/50">
              {category.label.tr}
            </span>
          )}
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          aria-label={`${item.name.tr} fiyat`}
          className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
        />
        <button
          type="button"
          onClick={() => onPriceChange(item.id, price)}
          disabled={isSaving || price === item.price}
          className="shrink-0 rounded-lg bg-espresso px-3 py-2 text-xs font-semibold text-cream transition hover:bg-espresso/90 disabled:opacity-40"
        >
          {isSaving ? "..." : "Kaydet"}
        </button>
      </div>

      <button
        type="button"
        onClick={() => onAvailabilityChange(item.id, isUnavailable)}
        className={[
          "inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition",
          isUnavailable
            ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
            : "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100",
        ].join(" ")}
      >
        <span
          className={[
            "inline-block h-1.5 w-1.5 rounded-full",
            isUnavailable ? "bg-red-400" : "bg-green-500",
          ].join(" ")}
        />
        {isUnavailable ? "Tükendi" : "Satışta"}
      </button>

      <button
        type="button"
        onClick={() => onDelete(item)}
        disabled={isDeleting}
        className="rounded-lg border border-espresso/10 bg-espresso/5 px-2.5 py-2 text-xs font-medium text-espresso/60 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
      >
        {isDeleting ? "..." : "Sil"}
      </button>
    </div>
  );
}
