// ── Shipping ──────────────────────────────────────────────────────────────────

export interface ShippingCalculateRequest {
  city: string;
  department: string;
  subtotal: number;
}

export interface ShippingResult {
  price: string;
  is_free: boolean;
  free_shipping_from: string | null;
  estimated_days_min: number;
  estimated_days_max: number;
  estimated_delivery: string;
  message: string;
}

// ── Checkout ──────────────────────────────────────────────────────────────────

export interface CheckoutItem {
  variant_id: string;
  quantity: number;
}

export interface CheckoutRequest {
  items: CheckoutItem[];
  shipping_name: string;
  shipping_address: string;
  shipping_city: string;
  shipping_department: string;
  shipping_phone: string;
  shipping_postal_code?: string;
  coupon_code?: string;
  guest_email?: string;
  guest_name?: string;
  notes?: string;
}

export interface CheckoutResponse {
  order_id: string;
  reference: string;
  amount_in_cents: number;
  currency: string;
  public_key: string;
  integrity_hash: string;
  acceptance_token: string;
  subtotal: string;
  discount_amount: string;
  iva_amount: string;        // ← nuevo
  shipping_amount: string;
  total: string;
}

// ── Transaction ───────────────────────────────────────────────────────────────

export interface TransactionStatus {
  order_id: string;
  reference: string;
  order_status: string;
  wompi_status: string | null;
  total: string;
}


// ── Refund ───────────────────────────────────────────────────────────────


export interface RefundItem {
  id: string;
  order_item: string;
  quantity: number;
  reason: string;
}

export interface Refund {
  id: string;
  order: string;
  order_reference: string;  // ← agrega
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason: string;
  amount: string;
  items: RefundItem[];
  processed_at: string | null;
}

export interface CreateRefundRequest {
  order: string;
  reason: string;
  amount: number;
  items_write: { order_item: string; quantity: number; reason: string }[];
}

export interface RefundItemWrite {
  order_item: string;
  quantity: number;
  reason: string;
}

export interface CreateRefundRequest {
  order: string;
  reason: string;
  amount: number;
  items_write: RefundItemWrite[];
}

// ── Coupon ────────────────────────────────────────────────────────────────────
export interface CouponValidation {
  valid: boolean;
  code?: string;
  discount_type?: 'PERCENTAGE' | 'FIXED';
  discount_value?: string;
  discount_amount?: string;  // descuento ya calculado sobre el subtotal real
  message?: string;
}