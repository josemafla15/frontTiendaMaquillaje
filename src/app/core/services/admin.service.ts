import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environments';

export interface Order {
  id: string;
  status: string;
  guest_name: string;
  guest_email: string;
  shipping_city: string;
  shipping_department: string;
  shipping_phone: string;
  subtotal: string;
  discount_amount: string;
  shipping_amount: string;
  total: string;
  wompi_reference: string;
  created_at: string;
  items: OrderItem[];
  shipping_name: string;
  shipping_address: string;
  wompi_transaction_id: string;
  refunds?: {
    id: string;
    status: string;
    amount: string;
    reason: string;
    processed_at: string | null;
  }[];
}

export interface OrderItem {
  id: string;
  product_name: string;
  variant_name: string;
  sku: string;
  unit_price: string;
  quantity: number;
  subtotal: string;
  refunded_quantity: number;
}

export interface StockAlert {
  id: string;
  variant_sku: string;
  product_name: string;
  quantity: number;
  reserved: number;
  available: number;
  is_out_of_stock: boolean;
  is_low_stock: boolean;
  low_stock_threshold: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: string;
  max_discount_amount: string | null;
  minimum_order_amount: string;
  max_uses: number | null;
  used_count: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  is_valid: boolean;
}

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
  has_discount: boolean;
}

export interface VariantRead {
  id: string;
  sku: string;
  name: string;
  price: string;
  sale_price: string | null;
  effective_price: string;
  color_code: string;
  weight_grams: number;
  is_active: boolean;
  stock: {
    quantity: number;
    reserved: number;
    available: number;
    is_out_of_stock: boolean;
    is_low_stock: boolean;
  };
  attribute_values: { attribute_name: string; value: string }[];
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  brand: Brand;
  categories: Category[];
  description: string;
  short_description: string;
  cover_image: string | null;
  gallery: { id: string; image: string; alt_text: string; order: number }[];
  variants: VariantRead[];
  is_active: boolean;
  is_featured: boolean;
  meta_title: string;
  meta_description: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ← NUEVO
export interface OrderStats {
  total: number;
  by_status: Record<string, number>;
}

export interface OrderFilters {
  status?: string;
  search?: string;
  page?: number;
}

export interface ProductFilters {
  search?: string;
  brand?: string;
  is_active?: boolean;
  page?: number;
}

export interface RevenueStats {
  summary: {
    today: number;
    prev_today: number;
    week: number;
    prev_week: number;
    month: number;
    prev_month: number;
  };
  daily: { day: string; total: number }[];
}

export interface RevenueFilters {
  department?: string;
  date_from?: string;
  date_to?: string;
  month?: string;
}

export interface ProductStat {
  product_name: string;
  variant_name: string;
  sku: string;
  units_sold: number;
  revenue: number;
  orders_count: number;
}

export interface AnalyticsData {
  period: { start: string; end: string };
  summary: {
    revenue: number;     orders: number;     avg_ticket: number;
    prev_revenue: number; prev_orders: number; prev_ticket: number;
    pct_revenue: number;  pct_orders: number;  pct_ticket: number;
  };
  daily:              { day: string; revenue: number; orders: number }[];
  top_products:       { product_name: string; units_sold: number; revenue: number }[];
  revenue_by_product: { product_name: string; revenue: number; units_sold: number }[];
  by_category:        { category: string; revenue: number; units_sold: number }[];
  by_brand:           { brand: string; revenue: number; units_sold: number }[];
  by_department:      { department: string; revenue: number; orders_count: number }[];
}

export interface AnalyticsFilters {
  preset?:     string;
  date_from?:  string;
  date_to?:    string;
  department?: string;
  brand?:      string;
  category?:   string;
  product?:    string;
}


@Injectable({ providedIn: 'root' })
export class AdminService {

  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ---- Pedidos ----
  getOrders(filters: OrderFilters = {}): Observable<PaginatedResponse<Order>> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.page)   params = params.set('page', filters.page.toString());
    return this.http.get<PaginatedResponse<Order>>(`${this.API}/orders/`, { params });
  }

  // ← NUEVO
  getOrderStats(): Observable<OrderStats> {
    return this.http.get<OrderStats>(`${this.API}/orders/stats/`);
  }

  updateOrderStatus(orderId: string, status: string): Observable<{ id: string; status: string }> {
    return this.http.patch<{ id: string; status: string }>(
      `${this.API}/orders/${orderId}/status/`, { status }
    );
  }

  getOrderDetail(orderId: string): Observable<Order> {
    return this.http.get<Order>(`${this.API}/orders/${orderId}/`);
  }

  cancelOrder(orderId: string): Observable<{ id: string; status: string }> {
    return this.http.post<{ id: string; status: string }>(
      `${this.API}/orders/${orderId}/cancel/`, {}
    );
  }

  getRevenue(filters: RevenueFilters = {}): Observable<RevenueStats> {
    let params = new HttpParams();
    if (filters.department) params = params.set('department', filters.department);
    if (filters.date_from)  params = params.set('date_from',  filters.date_from);
    if (filters.date_to)    params = params.set('date_to',    filters.date_to);
    if (filters.month)      params = params.set('month',      filters.month);
    return this.http.get<RevenueStats>(`${this.API}/orders/revenue/`, { params });
  }

  getProductsStats(filters: RevenueFilters = {}): Observable<ProductStat[]> {
    let params = new HttpParams();
    if (filters.department) params = params.set('department', filters.department);
    if (filters.date_from)  params = params.set('date_from',  filters.date_from);
    if (filters.date_to)    params = params.set('date_to',    filters.date_to);
    if (filters.month)      params = params.set('month',      filters.month);
    return this.http.get<ProductStat[]>(`${this.API}/orders/products-stats/`, { params });
  }

  // ---- Stock ----
  getLowStock(): Observable<{ count: number; results: StockAlert[] }> {
    return this.http.get<{ count: number; results: StockAlert[] }>(
      `${this.API}/inventory/stock/low-stock/`
    );
  }

  getAllStock(): Observable<{ count: number; results: StockAlert[] }> {
    return this.http.get<{ count: number; results: StockAlert[] }>(
      `${this.API}/inventory/stock/`
    );
  }

  updateStock(id: string, quantity: number): Observable<StockAlert> {
    return this.http.patch<StockAlert>(`${this.API}/inventory/stock/${id}/`, { quantity });
  }

  // ---- Cupones ----
  getCoupons(): Observable<PaginatedResponse<Coupon>> {
    return this.http.get<PaginatedResponse<Coupon>>(`${this.API}/promotions/coupons/`);
  }

  createCoupon(data: Partial<Coupon>): Observable<Coupon> {
    return this.http.post<Coupon>(`${this.API}/promotions/coupons/`, data);
  }

  updateCoupon(id: string, data: Partial<Coupon>): Observable<Coupon> {
    return this.http.patch<Coupon>(`${this.API}/promotions/coupons/${id}/`, data);
  }

  deleteCoupon(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/promotions/coupons/${id}/`);
  }

  // ---- Marcas ----
  getBrands(): Observable<PaginatedResponse<Brand>> {
    return this.http.get<PaginatedResponse<Brand>>(`${this.API}/catalog/brands/`);
  }

  createBrand(data: FormData): Observable<Brand> {
    return this.http.post<Brand>(`${this.API}/catalog/brands/`, data);
  }

  updateBrand(slug: string, data: FormData): Observable<Brand> {
    return this.http.patch<Brand>(`${this.API}/catalog/brands/${slug}/`, data);
  }

  deleteBrand(slug: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/catalog/brands/${slug}/`);
  }

  // ---- Productos ----
  getProducts(filters: ProductFilters = {}): Observable<PaginatedResponse<ProductList>> {
    let params = new HttpParams();
    if (filters.search)                    params = params.set('search', filters.search);
    if (filters.brand)                     params = params.set('brand', filters.brand);
    if (filters.is_active !== undefined)   params = params.set('is_active', filters.is_active.toString());
    if (filters.page)                      params = params.set('page', filters.page.toString());
    return this.http.get<PaginatedResponse<ProductList>>(`${this.API}/catalog/products/`, { params });
  }

  getProductDetail(slug: string): Observable<ProductDetail> {
    return this.http.get<ProductDetail>(`${this.API}/catalog/products/${slug}/`);
  }

  createProduct(data: FormData): Observable<ProductDetail> {
    return this.http.post<ProductDetail>(`${this.API}/catalog/products/`, data);
  }

  updateProduct(slug: string, data: FormData): Observable<ProductDetail> {
    return this.http.patch<ProductDetail>(`${this.API}/catalog/products/${slug}/`, data);
  }

  deleteProduct(slug: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/catalog/products/${slug}/`);
  }

  // ---- Variantes ----
  addVariant(productSlug: string, data: FormData): Observable<VariantRead> {
    return this.http.post<VariantRead>(
      `${this.API}/catalog/products/${productSlug}/add-variant/`, data
    );
  }

  updateVariant(variantId: string, data: Partial<VariantRead>): Observable<VariantRead> {
    return this.http.patch<VariantRead>(`${this.API}/catalog/variants/${variantId}/`, data);
  }

  updateVariantForm(variantId: string, data: FormData): Observable<VariantRead> {
    return this.http.patch<VariantRead>(`${this.API}/catalog/variants/${variantId}/`, data);
  }

  deleteVariant(variantId: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/catalog/variants/${variantId}/`);
  }

  // ---- Categorías ----
  getCategories(): Observable<PaginatedResponse<Category>> {
    return this.http.get<PaginatedResponse<Category>>(`${this.API}/catalog/categories/`);
  }

  // ---- Reembolsos ----
  getDeliveredOrders(): Observable<PaginatedResponse<Order>> {
    return this.http.get<PaginatedResponse<Order>>(`${this.API}/orders/refundable/`);
  }

  getAnalytics(filters: AnalyticsFilters = {}): Observable<AnalyticsData> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params = params.set(k, v); });
    return this.http.get<AnalyticsData>(`${this.API}/orders/analytics/`, { params });
  }
}