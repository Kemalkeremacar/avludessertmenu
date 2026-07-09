import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "./AuthContext";
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getCategories,
  getMenuItems,
  reorderCategories,
  updateCategory,
  updateMenuItem,
  updateMenuItemAvailability,
  updateMenuItemPrice,
  type CreateCategoryInput,
  type CreateMenuItemInput,
  type UpdateCategoryInput,
  type UpdateMenuItemInput,
} from "../api/menu";
import type { MenuCategory, MenuItem } from "../data/menu-types";

type AdminTab = "products" | "categories";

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

type AddCategoryForm = {
  labelTr: string;
  labelEn: string;
  descriptionTr: string;
  descriptionEn: string;
};

const emptyProductForm = (categoryId = ""): AddProductForm => ({
  nameTr: "",
  nameEn: "",
  descriptionTr: "",
  descriptionEn: "",
  price: "",
  categoryId,
  isPopular: false,
  isAvailable: true,
});

const emptyCategoryForm = (): AddCategoryForm => ({
  labelTr: "",
  labelEn: "",
  descriptionTr: "",
  descriptionEn: "",
});

export default function AdminPanel() {
  const { user, signOut, isLoading: isAuthLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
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
  const [addForm, setAddForm] = useState<AddProductForm>(() =>
    emptyProductForm()
  );

  const [showAddCategoryForm, setShowAddCategoryForm] = useState(false);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [addCategoryForm, setAddCategoryForm] = useState<AddCategoryForm>(() =>
    emptyCategoryForm()
  );
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  );
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(
    null
  );
  const [reorderingCategoryId, setReorderingCategoryId] = useState<
    string | null
  >(null);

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
        prev.categoryId ? prev : emptyProductForm(cats[0]?.id ?? "")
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

  const productCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [items]);

  const categoryOrder = useMemo(() => {
    const order: Record<string, number> = {};
    categories.forEach((cat, index) => {
      order[cat.id] = index;
    });
    return order;
  }, [categories]);

  const sortedFilteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = items.filter((item) => {
      const matchesCategory =
        activeCategory === "all" || item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.name.tr.toLowerCase().includes(q) ||
        item.name.en.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      const orderA = categoryOrder[a.category] ?? Number.MAX_SAFE_INTEGER;
      const orderB = categoryOrder[b.category] ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.tr.localeCompare(b.name.tr, "tr");
    });
  }, [items, query, activeCategory, categoryOrder]);

  const groupedProductSections = useMemo(() => {
    if (activeCategory !== "all") return null;

    const sections = categories
      .map((category) => ({
        category,
        items: sortedFilteredItems.filter((item) => item.category === category.id),
      }))
      .filter((section) => section.items.length > 0);

    const knownCategoryIds = new Set(categories.map((cat) => cat.id));
    const orphanItems = sortedFilteredItems.filter(
      (item) => !knownCategoryIds.has(item.category)
    );

    if (orphanItems.length > 0) {
      sections.push({
        category: {
          id: "unknown",
          label: { tr: "Diğer", en: "Other" },
        },
        items: orphanItems,
      });
    }

    return sections;
  }, [activeCategory, categories, sortedFilteredItems]);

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
      setAddForm(emptyProductForm(addForm.categoryId));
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

  const handleUpdateProduct = async (
    id: string,
    input: UpdateMenuItemInput
  ) => {
    clearMessages();
    try {
      const updated = await updateMenuItem(id, input);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
      setEditingProductId(null);
      showSuccess(`"${updated.name.tr}" güncellendi.`);
    } catch (err) {
      console.error(err);
      setError("Ürün güncellenirken hata oluştu.");
    }
  };

  const handleCreateCategory = async (event: FormEvent) => {
    event.preventDefault();
    clearMessages();

    if (!addCategoryForm.labelTr.trim()) {
      setError("Türkçe kategori adı zorunludur.");
      return;
    }
    if (!addCategoryForm.labelEn.trim()) {
      setError("İngilizce kategori adı zorunludur.");
      return;
    }

    const payload: CreateCategoryInput = {
      labelTr: addCategoryForm.labelTr,
      labelEn: addCategoryForm.labelEn,
      descriptionTr: addCategoryForm.descriptionTr,
      descriptionEn: addCategoryForm.descriptionEn,
    };

    setIsCreatingCategory(true);
    try {
      const created = await createCategory(payload);
      setCategories((prev) => [...prev, created]);
      showSuccess(`"${created.label.tr}" kategorisi eklendi!`);
      setAddCategoryForm(emptyCategoryForm());
      setShowAddCategoryForm(false);
    } catch (err) {
      console.error(err);
      setError(
        "Kategori eklenirken hata oluştu. Bu isimde bir kategori zaten olabilir veya Supabase'de INSERT yetkisi ekli mi kontrol edin."
      );
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleUpdateCategory = async (
    id: string,
    input: UpdateCategoryInput
  ) => {
    clearMessages();
    try {
      const updated = await updateCategory(id, input);
      setCategories((prev) =>
        prev.map((cat) => (cat.id === id ? updated : cat))
      );
      setEditingCategoryId(null);
      showSuccess(`"${updated.label.tr}" kategorisi güncellendi.`);
    } catch (err) {
      console.error(err);
      setError("Kategori güncellenirken hata oluştu.");
    }
  };

  const handleDeleteCategory = async (category: MenuCategory) => {
    const productCount = productCountByCategory[category.id] ?? 0;
    const warning =
      productCount > 0
        ? `\n\nBu kategoride ${productCount} ürün var. Kategori silinirse bu ürünler de kalıcı olarak silinecek.`
        : "";
    const confirmed = window.confirm(
      `"${category.label.tr}" kategorisi menüden kalıcı olarak silinecek.${warning}\n\nDevam etmek istiyor musunuz?`
    );
    if (!confirmed) return;

    setDeletingCategoryId(category.id);
    clearMessages();
    try {
      await deleteCategory(category.id);
      setCategories((prev) => prev.filter((cat) => cat.id !== category.id));
      setItems((prev) => prev.filter((item) => item.category !== category.id));
      if (activeCategory === category.id) {
        setActiveCategory("all");
      }
      showSuccess(`"${category.label.tr}" kategorisi silindi.`);
    } catch (err) {
      console.error(err);
      setError(
        "Kategori silinirken hata oluştu. Supabase'de DELETE yetkisi ekli mi kontrol edin."
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const handleReorderCategory = async (
    categoryId: string,
    direction: "up" | "down"
  ) => {
    const index = categories.findIndex((cat) => cat.id === categoryId);
    if (index === -1) return;

    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= categories.length) return;

    const reordered = [...categories];
    [reordered[index], reordered[swapIndex]] = [
      reordered[swapIndex],
      reordered[index],
    ];

    setReorderingCategoryId(categoryId);
    clearMessages();
    try {
      await reorderCategories(reordered.map((cat) => cat.id));
      setCategories(reordered);
      showSuccess("Kategori sırası güncellendi.");
    } catch (err) {
      console.error(err);
      setError("Kategori sırası güncellenirken hata oluştu.");
    } finally {
      setReorderingCategoryId(null);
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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-medium text-espresso">
              Avlu Dessert Yönetim Paneli
            </h1>
            <p className="mt-1 text-sm text-espresso/50">
              {items.length} ürün &middot; {categories.length} kategori
              {user?.email && (
                <>
                  {" "}
                  &middot; {user.email}
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeTab === "products" ? (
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
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowAddCategoryForm((open) => !open);
                  setEditingCategoryId(null);
                  clearMessages();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-4 py-2.5 text-sm font-medium text-cream transition hover:bg-espresso/90"
              >
                <span className="text-base leading-none">+</span>
                {showAddCategoryForm ? "Formu Kapat" : "Yeni Kategori Ekle"}
              </button>
            )}
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-gold/20 bg-parchment px-4 py-2.5 text-sm font-medium text-espresso transition hover:bg-gold/10"
            >
              Çıkış Yap
            </button>
          </div>
        </div>

        <div className="mb-6 flex gap-2 rounded-2xl border border-gold/10 bg-parchment p-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("products");
              clearMessages();
            }}
            className={[
              "flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition",
              activeTab === "products"
                ? "bg-espresso text-cream shadow-sm"
                : "text-espresso/60 hover:bg-gold/10 hover:text-espresso",
            ].join(" ")}
          >
            Ürünler
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("categories");
              setShowAddForm(false);
              clearMessages();
            }}
            className={[
              "flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition",
              activeTab === "categories"
                ? "bg-espresso text-cream shadow-sm"
                : "text-espresso/60 hover:bg-gold/10 hover:text-espresso",
            ].join(" ")}
          >
            Kategoriler
          </button>
        </div>

        {success && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            {success}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {activeTab === "products" ? (
          <>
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
                        setAddForm((prev) => ({
                          ...prev,
                          nameTr: e.target.value,
                        }))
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
                        setAddForm((prev) => ({
                          ...prev,
                          nameEn: e.target.value,
                        }))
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
                        setAddForm((prev) => ({
                          ...prev,
                          price: e.target.value,
                        }))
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
                  const count = productCountByCategory[cat.id] ?? 0;
                  return (
                    <option key={cat.id} value={cat.id}>
                      {cat.label.tr} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="rounded-3xl border border-gold/10 bg-parchment p-4 shadow-soft sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-medium text-espresso/50">
                  {sortedFilteredItems.length === items.length
                    ? `${items.length} ürün`
                    : `${sortedFilteredItems.length} / ${items.length} ürün gösteriliyor`}
                </p>
              </div>

              <div className="mb-3 hidden grid-cols-[1fr_10rem_5rem_auto] gap-4 border-b border-gold/10 pb-2 text-xs font-semibold uppercase tracking-wide text-espresso/40 sm:grid">
                <span>Ürün Adı</span>
                <span>Fiyat</span>
                <span>Durum</span>
                <span>İşlemler</span>
              </div>

              <div className="space-y-6">
                {groupedProductSections
                  ? groupedProductSections.map((section) => (
                      <div key={section.category.id} className="space-y-2">
                        <div className="sticky top-0 z-10 rounded-lg border border-gold/15 bg-parchment/95 px-3 py-2 backdrop-blur-sm">
                          <p className="text-sm font-medium text-espresso">
                            {section.category.label.tr}
                          </p>
                          <p className="text-xs text-espresso/40">
                            {section.items.length} ürün
                          </p>
                        </div>
                        {section.items.map((item) => (
                          <AdminProductRow
                            key={item.id}
                            item={item}
                            categories={categories}
                            category={categories.find(
                              (c) => c.id === item.category
                            )}
                            isEditing={editingProductId === item.id}
                            isSaving={savingId === item.id}
                            isDeleting={deletingId === item.id}
                            onStartEdit={() => {
                              setEditingProductId(item.id);
                              setShowAddForm(false);
                              clearMessages();
                            }}
                            onCancelEdit={() => setEditingProductId(null)}
                            onSave={handleUpdateProduct}
                            onPriceChange={handlePriceChange}
                            onAvailabilityChange={handleAvailabilityChange}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    ))
                  : sortedFilteredItems.map((item) => (
                      <AdminProductRow
                        key={item.id}
                        item={item}
                        categories={categories}
                        category={categories.find((c) => c.id === item.category)}
                        isEditing={editingProductId === item.id}
                        isSaving={savingId === item.id}
                        isDeleting={deletingId === item.id}
                        onStartEdit={() => {
                          setEditingProductId(item.id);
                          setShowAddForm(false);
                          clearMessages();
                        }}
                        onCancelEdit={() => setEditingProductId(null)}
                        onSave={handleUpdateProduct}
                        onPriceChange={handlePriceChange}
                        onAvailabilityChange={handleAvailabilityChange}
                        onDelete={handleDelete}
                      />
                    ))}

                {sortedFilteredItems.length === 0 && (
                  <div className="py-12 text-center">
                    <p className="text-lg text-espresso/40">Ürün bulunamadı</p>
                    <p className="mt-1 text-sm text-espresso/30">
                      Farklı bir arama veya kategori deneyin.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            {showAddCategoryForm && (
              <form
                onSubmit={handleCreateCategory}
                className="mb-6 rounded-3xl border-2 border-gold/20 bg-parchment p-5 shadow-soft sm:p-6"
              >
                <h2 className="mb-1 text-lg font-medium text-espresso">
                  Yeni Kategori Ekle
                </h2>
                <p className="mb-5 text-xs text-espresso/50">
                  Yıldız (*) olan alanlar zorunludur. Kategori ID'si Türkçe
                  addan otomatik oluşturulur.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-espresso/80">
                      Kategori Adı (Türkçe) *
                    </span>
                    <input
                      type="text"
                      value={addCategoryForm.labelTr}
                      onChange={(e) =>
                        setAddCategoryForm((prev) => ({
                          ...prev,
                          labelTr: e.target.value,
                        }))
                      }
                      placeholder="Örn: Özel Tatlılar"
                      className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-espresso/80">
                      Kategori Adı (İngilizce) *
                    </span>
                    <input
                      type="text"
                      value={addCategoryForm.labelEn}
                      onChange={(e) =>
                        setAddCategoryForm((prev) => ({
                          ...prev,
                          labelEn: e.target.value,
                        }))
                      }
                      placeholder="Örn: Special Desserts"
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
                      value={addCategoryForm.descriptionTr}
                      onChange={(e) =>
                        setAddCategoryForm((prev) => ({
                          ...prev,
                          descriptionTr: e.target.value,
                        }))
                      }
                      placeholder="Opsiyonel"
                      className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-espresso/80">
                      Açıklama (İngilizce)
                    </span>
                    <input
                      type="text"
                      value={addCategoryForm.descriptionEn}
                      onChange={(e) =>
                        setAddCategoryForm((prev) => ({
                          ...prev,
                          descriptionEn: e.target.value,
                        }))
                      }
                      placeholder="Opsiyonel"
                      className="w-full rounded-xl border border-gold/20 bg-cream px-4 py-2.5 text-espresso outline-none transition focus:border-gold focus:ring-1 focus:ring-gold/30"
                    />
                  </label>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={isCreatingCategory}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-6 py-2.5 text-sm font-semibold text-cream transition hover:bg-espresso/90 disabled:opacity-50"
                  >
                    {isCreatingCategory ? "Ekleniyor..." : "Kategori Ekle"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddCategoryForm(false);
                      clearMessages();
                    }}
                    className="rounded-xl border border-gold/20 bg-cream px-6 py-2.5 text-sm font-medium text-espresso transition hover:bg-gold/10"
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-3xl border border-gold/10 bg-parchment p-4 shadow-soft sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-medium text-espresso/50">
                  {categories.length} kategori
                </p>
                <p className="text-xs text-espresso/40">
                  Yukarı/aşağı oklarla sıralayın
                </p>
              </div>

              <div className="mb-3 hidden grid-cols-[auto_1fr_auto] gap-4 border-b border-gold/10 pb-2 text-xs font-semibold uppercase tracking-wide text-espresso/40 sm:grid">
                <span>Sıra</span>
                <span>Kategori</span>
                <span>İşlemler</span>
              </div>

              <div className="space-y-2">
                {categories.map((category, index) => (
                  <AdminCategoryRow
                    key={category.id}
                    category={category}
                    index={index}
                    total={categories.length}
                    productCount={productCountByCategory[category.id] ?? 0}
                    isEditing={editingCategoryId === category.id}
                    isDeleting={deletingCategoryId === category.id}
                    isReordering={reorderingCategoryId === category.id}
                    onStartEdit={() => {
                      setEditingCategoryId(category.id);
                      setShowAddCategoryForm(false);
                      clearMessages();
                    }}
                    onCancelEdit={() => setEditingCategoryId(null)}
                    onSave={handleUpdateCategory}
                    onDelete={handleDeleteCategory}
                    onReorder={handleReorderCategory}
                  />
                ))}

                {categories.length === 0 && (
                  <div className="py-12 text-center">
                    <p className="text-lg text-espresso/40">
                      Henüz kategori yok
                    </p>
                    <p className="mt-1 text-sm text-espresso/30">
                      "Yeni Kategori Ekle" ile ilk kategorinizi oluşturun.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

type AdminProductRowProps = {
  item: MenuItem;
  categories: MenuCategory[];
  category: MenuCategory | undefined;
  isEditing: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSave: (id: string, input: UpdateMenuItemInput) => Promise<void>;
  onPriceChange: (id: string, price: string) => Promise<void>;
  onAvailabilityChange: (id: string, isAvailable: boolean) => Promise<void>;
  onDelete: (item: MenuItem) => Promise<void>;
};

function AdminProductRow({
  item,
  categories,
  category,
  isEditing,
  isSaving,
  isDeleting,
  onStartEdit,
  onCancelEdit,
  onSave,
  onPriceChange,
  onAvailabilityChange,
  onDelete,
}: AdminProductRowProps) {
  const [price, setPrice] = useState(item.price);
  const [nameTr, setNameTr] = useState(item.name.tr);
  const [nameEn, setNameEn] = useState(item.name.en);
  const [descriptionTr, setDescriptionTr] = useState(item.description.tr);
  const [descriptionEn, setDescriptionEn] = useState(item.description.en);
  const [categoryId, setCategoryId] = useState(item.category);
  const [isPopular, setIsPopular] = useState(item.isPopular ?? false);
  const [isAvailable, setIsAvailable] = useState(item.isAvailable ?? true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const isUnavailable = !(item.isAvailable ?? true);

  useEffect(() => {
    setPrice(item.price);
    setNameTr(item.name.tr);
    setNameEn(item.name.en);
    setDescriptionTr(item.description.tr);
    setDescriptionEn(item.description.en);
    setCategoryId(item.category);
    setIsPopular(item.isPopular ?? false);
    setIsAvailable(item.isAvailable ?? true);
  }, [item]);

  const handleSaveEdit = async () => {
    if (!nameTr.trim() || !nameEn.trim() || !price.trim() || !categoryId) return;

    setIsSavingEdit(true);
    try {
      await onSave(item.id, {
        nameTr,
        nameEn,
        descriptionTr,
        descriptionEn,
        price,
        categoryId,
        isPopular,
        isAvailable,
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  if (isEditing) {
    return (
      <div className="rounded-xl border-2 border-gold/20 bg-cream p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Ürün Adı (Türkçe)
            </span>
            <input
              type="text"
              value={nameTr}
              onChange={(e) => setNameTr(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Ürün Adı (İngilizce)
            </span>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Açıklama (Türkçe)
            </span>
            <input
              type="text"
              value={descriptionTr}
              onChange={(e) => setDescriptionTr(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Açıklama (İngilizce)
            </span>
            <input
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Fiyat
            </span>
            <input
              type="text"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Kategori
            </span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label.tr}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg bg-parchment/60 px-3 py-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={isPopular}
              onChange={(e) => setIsPopular(e.target.checked)}
              className="h-4 w-4 rounded border-gold/20 text-espresso accent-espresso"
            />
            <span className="text-xs text-espresso">Popüler</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-gold/20 text-espresso accent-espresso"
            />
            <span className="text-xs text-espresso">Satışta</span>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSaveEdit}
            disabled={
              isSavingEdit ||
              !nameTr.trim() ||
              !nameEn.trim() ||
              !price.trim() ||
              !categoryId
            }
            className="rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-cream transition hover:bg-espresso/90 disabled:opacity-40"
          >
            {isSavingEdit ? "Kaydediliyor..." : "Kaydet"}
          </button>
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-lg border border-gold/20 bg-parchment px-4 py-2 text-xs font-medium text-espresso transition hover:bg-gold/10"
          >
            Vazgeç
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={[
        "grid grid-cols-1 gap-3 rounded-xl border p-3 transition-colors sm:grid-cols-[1fr_10rem_5rem_auto] sm:items-center sm:gap-4",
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
          {item.isPopular && (
            <span className="ml-1.5 inline-block rounded bg-espresso/10 px-1.5 py-0.5 text-[10px] font-medium text-espresso/60">
              Popüler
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

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onStartEdit}
          className="rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-xs font-medium text-espresso transition hover:bg-gold/10"
        >
          Düzenle
        </button>
        <button
          type="button"
          onClick={() => onDelete(item)}
          disabled={isDeleting}
          className="rounded-lg border border-espresso/10 bg-espresso/5 px-3 py-2 text-xs font-medium text-espresso/60 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
        >
          {isDeleting ? "..." : "Sil"}
        </button>
      </div>
    </div>
  );
}

type AdminCategoryRowProps = {
  category: MenuCategory;
  index: number;
  total: number;
  productCount: number;
  isEditing: boolean;
  isDeleting: boolean;
  isReordering: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSave: (id: string, input: UpdateCategoryInput) => Promise<void>;
  onDelete: (category: MenuCategory) => Promise<void>;
  onReorder: (categoryId: string, direction: "up" | "down") => Promise<void>;
};

function AdminCategoryRow({
  category,
  index,
  total,
  productCount,
  isEditing,
  isDeleting,
  isReordering,
  onStartEdit,
  onCancelEdit,
  onSave,
  onDelete,
  onReorder,
}: AdminCategoryRowProps) {
  const [labelTr, setLabelTr] = useState(category.label.tr);
  const [labelEn, setLabelEn] = useState(category.label.en);
  const [descriptionTr, setDescriptionTr] = useState(
    category.description?.tr ?? ""
  );
  const [descriptionEn, setDescriptionEn] = useState(
    category.description?.en ?? ""
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLabelTr(category.label.tr);
    setLabelEn(category.label.en);
    setDescriptionTr(category.description?.tr ?? "");
    setDescriptionEn(category.description?.en ?? "");
  }, [category]);

  const handleSave = async () => {
    if (!labelTr.trim() || !labelEn.trim()) return;

    setIsSaving(true);
    try {
      await onSave(category.id, {
        labelTr,
        labelEn,
        descriptionTr,
        descriptionEn,
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div className="rounded-xl border-2 border-gold/20 bg-cream p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Kategori Adı (Türkçe)
            </span>
            <input
              type="text"
              value={labelTr}
              onChange={(e) => setLabelTr(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Kategori Adı (İngilizce)
            </span>
            <input
              type="text"
              value={labelEn}
              onChange={(e) => setLabelEn(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Açıklama (Türkçe)
            </span>
            <input
              type="text"
              value={descriptionTr}
              onChange={(e) => setDescriptionTr(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-espresso/60">
              Açıklama (İngilizce)
            </span>
            <input
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="w-full rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-sm text-espresso outline-none transition focus:border-gold"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !labelTr.trim() || !labelEn.trim()}
            className="rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-cream transition hover:bg-espresso/90 disabled:opacity-40"
          >
            {isSaving ? "Kaydediliyor..." : "Kaydet"}
          </button>
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-lg border border-gold/20 bg-parchment px-4 py-2 text-xs font-medium text-espresso transition hover:bg-gold/10"
          >
            Vazgeç
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-gold/10 bg-cream p-3 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-4">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onReorder(category.id, "up")}
          disabled={index === 0 || isReordering}
          aria-label={`${category.label.tr} yukarı taşı`}
          className="rounded-lg border border-gold/20 bg-parchment px-2 py-1.5 text-xs font-medium text-espresso transition hover:bg-gold/10 disabled:opacity-30"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => onReorder(category.id, "down")}
          disabled={index === total - 1 || isReordering}
          aria-label={`${category.label.tr} aşağı taşı`}
          className="rounded-lg border border-gold/20 bg-parchment px-2 py-1.5 text-xs font-medium text-espresso transition hover:bg-gold/10 disabled:opacity-30"
        >
          ↓
        </button>
        <span className="ml-1 text-xs font-medium text-espresso/40">
          {index + 1}
        </span>
      </div>

      <div className="min-w-0">
        <p className="truncate font-medium text-espresso">{category.label.tr}</p>
        <p className="truncate text-xs text-espresso/40">
          {category.label.en}
          <span className="ml-1.5 inline-block rounded bg-gold/10 px-1.5 py-0.5 text-[10px] font-medium text-espresso/50">
            {productCount} ürün
          </span>
        </p>
        {category.description?.tr && (
          <p className="mt-1 truncate text-xs text-espresso/30">
            {category.description.tr}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onStartEdit}
          className="rounded-lg border border-gold/20 bg-parchment px-3 py-2 text-xs font-medium text-espresso transition hover:bg-gold/10"
        >
          Düzenle
        </button>
        <button
          type="button"
          onClick={() => onDelete(category)}
          disabled={isDeleting}
          className="rounded-lg border border-espresso/10 bg-espresso/5 px-3 py-2 text-xs font-medium text-espresso/60 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
        >
          {isDeleting ? "..." : "Sil"}
        </button>
      </div>
    </div>
  );
}
