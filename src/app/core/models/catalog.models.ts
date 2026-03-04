export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  description: string;
  is_active: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parent: string | null;
  image: string | null;
  is_active: boolean;
  children: Category[];
}

export interface Stock {
  quantity: number;
  reserved: number;
  available: number;
  is_out_of_stock: boolean;
  is_low_stock: boolean;
}

export interface Variant {
  id: string;
  sku: string;
  name: string;
  price: string;
  sale_price: string | null;
  effective_price: string;
  color_code: string;
  swatch_image: string | null;
  image: string | null;
  weight_grams: number;
  is_active: boolean;
  stock: Stock;
  attribute_values: AttributeValue[];
}

export interface AttributeValue {
  attribute_name: string;
  value: string;
}

export interface ProductImage {
  id: string;
  image: string;
  alt_text: string;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: Brand;
  categories: Category[];
  description: string;
  short_description: string;
  cover_image: string | null;
  gallery: ProductImage[];
  variants: Variant[];
  is_active: boolean;
  is_featured: boolean;
  meta_title: string;
  meta_description: string;
}

export interface ProductList {
  id: string;
  name: string;
  slug: string;
  brand_name: string;
  cover_image: string | null;
  short_description: string;
  base_price: string;
  variant_count: number;
  is_active: boolean;
  is_featured: boolean;
  has_discount?: boolean;
  variant_colors?: string[];
  variant_images?: { color_code: string; image: string | null }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ProductFilters {
  search?: string;
  category?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  on_sale?: boolean;
  is_new?: boolean;
  ordering?: string;
  page?: number;
}

export interface ReviewImage {
  id: string;
  image: string;
  order: number;
}

export interface Review {
  id: string;
  product: string;
  reviewer_email: string;  // ← antes era user_email
  rating: number;
  title: string;
  body: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  images: ReviewImage[];
  created_at: string;
}