import { supabase } from "../lib/supabase";
import type {
  CafeInfo,
  MenuCategory,
  MenuItem,
} from "../data/menu-types";

export async function getCategories(): Promise<MenuCategory[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const description =
      row.description_tr && row.description_en
        ? { tr: row.description_tr, en: row.description_en }
        : undefined;

    return {
      id: row.id,
      label: { tr: row.label_tr, en: row.label_en },
      description,
    };
  });
}

export async function getCafeInfo(): Promise<CafeInfo> {
  const { data, error } = await supabase
    .from("cafe_info")
    .select("*")
    .single();

  if (error) throw error;

  const hours =
    data.hours_tr && data.hours_en
      ? { tr: data.hours_tr, en: data.hours_en }
      : undefined;

  return {
    name: data.name,
    tagline: { tr: data.tagline_tr, en: data.tagline_en },
    hours,
  };
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const { data, error } = await supabase.from("menu_items").select("*");

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    name: { tr: row.name_tr, en: row.name_en },
    description: { tr: row.description_tr, en: row.description_en },
    price: row.price,
    category: row.category_id,
    image: row.image ?? undefined,
    tags: row.tags ?? undefined,
    isPopular: row.is_popular,
    isAvailable: row.is_available,
  }));
}

export async function updateMenuItemPrice(
  id: string,
  price: string
): Promise<void> {
  const { error } = await supabase
    .from("menu_items")
    .update({ price })
    .eq("id", id);

  if (error) throw error;
}

export async function updateMenuItemAvailability(
  id: string,
  isAvailable: boolean
): Promise<void> {
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: isAvailable })
    .eq("id", id);

  if (error) throw error;
}

export type UpdateMenuItemInput = {
  nameTr: string;
  nameEn: string;
  descriptionTr?: string;
  descriptionEn?: string;
  price: string;
  categoryId: string;
  isPopular?: boolean;
  isAvailable?: boolean;
};

export async function updateMenuItem(
  id: string,
  input: UpdateMenuItemInput
): Promise<MenuItem> {
  const nameTr = input.nameTr.trim();
  const nameEn = input.nameEn.trim();
  const descriptionTr = input.descriptionTr?.trim() || nameTr;
  const descriptionEn = input.descriptionEn?.trim() || nameEn;

  const { data, error } = await supabase
    .from("menu_items")
    .update({
      name_tr: nameTr,
      name_en: nameEn,
      description_tr: descriptionTr,
      description_en: descriptionEn,
      price: normalizePrice(input.price),
      category_id: input.categoryId,
      is_popular: input.isPopular ?? false,
      is_available: input.isAvailable ?? true,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return mapMenuItemRow(data);
}

export type CreateMenuItemInput = {
  id?: string;
  nameTr: string;
  nameEn: string;
  descriptionTr?: string;
  descriptionEn?: string;
  price: string;
  categoryId: string;
  isPopular?: boolean;
  isAvailable?: boolean;
};

function slugifyId(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || `item-${Date.now()}`
  );
}

function normalizePrice(price: string): string {
  const trimmed = price.trim();
  if (!trimmed) return trimmed;
  return /\btl\b/i.test(trimmed) ? trimmed : `${trimmed} TL`;
}

function mapMenuItemRow(row: {
  id: string;
  name_tr: string;
  name_en: string;
  description_tr: string;
  description_en: string;
  price: string;
  category_id: string;
  image: string | null;
  tags: string[] | null;
  is_popular: boolean;
  is_available: boolean;
}): MenuItem {
  return {
    id: row.id,
    name: { tr: row.name_tr, en: row.name_en },
    description: { tr: row.description_tr, en: row.description_en },
    price: row.price,
    category: row.category_id,
    image: row.image ?? undefined,
    tags: row.tags ?? undefined,
    isPopular: row.is_popular,
    isAvailable: row.is_available,
  };
}

export async function createMenuItem(
  input: CreateMenuItemInput
): Promise<MenuItem> {
  const nameTr = input.nameTr.trim();
  const nameEn = input.nameEn.trim();
  const id = input.id?.trim() || slugifyId(nameTr);
  const descriptionTr = input.descriptionTr?.trim() || nameTr;
  const descriptionEn = input.descriptionEn?.trim() || nameEn;

  const { data, error } = await supabase
    .from("menu_items")
    .insert({
      id,
      name_tr: nameTr,
      name_en: nameEn,
      description_tr: descriptionTr,
      description_en: descriptionEn,
      price: normalizePrice(input.price),
      category_id: input.categoryId,
      is_popular: input.isPopular ?? false,
      is_available: input.isAvailable ?? true,
    })
    .select()
    .single();

  if (error) throw error;

  return mapMenuItemRow(data);
}

export async function deleteMenuItem(id: string): Promise<void> {
  const { error } = await supabase.from("menu_items").delete().eq("id", id);

  if (error) throw error;
}

export type CreateCategoryInput = {
  id?: string;
  labelTr: string;
  labelEn: string;
  descriptionTr?: string;
  descriptionEn?: string;
};

export type UpdateCategoryInput = {
  labelTr: string;
  labelEn: string;
  descriptionTr?: string;
  descriptionEn?: string;
};

function mapCategoryRow(row: {
  id: string;
  label_tr: string;
  label_en: string;
  description_tr: string | null;
  description_en: string | null;
}): MenuCategory {
  const description =
    row.description_tr && row.description_en
      ? { tr: row.description_tr, en: row.description_en }
      : undefined;

  return {
    id: row.id,
    label: { tr: row.label_tr, en: row.label_en },
    description,
  };
}

export async function createCategory(
  input: CreateCategoryInput
): Promise<MenuCategory> {
  const labelTr = input.labelTr.trim();
  const labelEn = input.labelEn.trim();
  const id = input.id?.trim() || slugifyId(labelTr);
  const descriptionTr = input.descriptionTr?.trim() || null;
  const descriptionEn = input.descriptionEn?.trim() || null;

  const { data: existing } = await supabase
    .from("categories")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);

  const sortOrder = (existing?.[0]?.sort_order ?? -1) + 1;

  const { data, error } = await supabase
    .from("categories")
    .insert({
      id,
      label_tr: labelTr,
      label_en: labelEn,
      description_tr: descriptionTr,
      description_en: descriptionEn,
      sort_order: sortOrder,
    })
    .select()
    .single();

  if (error) throw error;

  return mapCategoryRow(data);
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput
): Promise<MenuCategory> {
  const labelTr = input.labelTr.trim();
  const labelEn = input.labelEn.trim();
  const descriptionTr = input.descriptionTr?.trim() || null;
  const descriptionEn = input.descriptionEn?.trim() || null;

  const { data, error } = await supabase
    .from("categories")
    .update({
      label_tr: labelTr,
      label_en: labelEn,
      description_tr: descriptionTr,
      description_en: descriptionEn,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return mapCategoryRow(data);
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from("categories").delete().eq("id", id);

  if (error) throw error;
}

export async function reorderCategories(orderedIds: string[]): Promise<void> {
  const updates = orderedIds.map((id, index) =>
    supabase.from("categories").update({ sort_order: index }).eq("id", id)
  );

  const results = await Promise.all(updates);
  const failed = results.find((result) => result.error);

  if (failed?.error) throw failed.error;
}
