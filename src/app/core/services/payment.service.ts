import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { CheckoutRequest, CheckoutResponse, TransactionStatus, RefundItem, Refund, CreateRefundRequest, CouponValidation } from '../models/checkout.models';
import { environment } from '../../../environments/environments';

declare const WidgetCheckout: new (config: WompiWidgetConfig) => { open: (cb: (result: WompiResult | null) => void) => void };

export interface WompiWidgetConfig {
  currency: string;
  amountInCents: number;
  reference: string;
  publicKey: string;
  signature: { integrity: string };
  redirectUrl?: string;
}

export interface WompiResult {
  transaction: {
    id: string;
    status: string;
    reference: string;
  };
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private http   = inject(HttpClient);
  private router = inject(Router);
  private readonly API = environment.apiUrl;

  checkout(payload: CheckoutRequest): Observable<CheckoutResponse> {
    return this.http.post<CheckoutResponse>(`${this.API}/payments/checkout/`, payload);
  }

  getTransaction(reference: string): Observable<TransactionStatus> {
    return this.http.get<TransactionStatus>(`${this.API}/payments/transaction/${reference}/`);
  }

  openWompiWidget(data: CheckoutResponse): void {
    const widget = new WidgetCheckout({
      currency:      data.currency,
      amountInCents: data.amount_in_cents,
      reference:     data.reference,
      publicKey:     data.public_key,
      signature:     { integrity: data.integrity_hash },
      // Sin redirectUrl en desarrollo — el resultado se maneja en el callback
    });

    widget.open((result: WompiResult | null) => {
      // result puede ser null si el usuario cierra el widget sin pagar
      const reference = result?.transaction?.reference || data.reference;
      sessionStorage.setItem('checkout_reference', reference);
      this.router.navigate(['/orden-confirmada'], {
        queryParams: { ref: reference }
      });
    });
  }

  getRefunds(): Observable<any> {
    return this.http.get(`${this.API}/orders/refunds/`);
  }

  createRefund(data: CreateRefundRequest): Observable<Refund> {
    return this.http.post<Refund>(`${this.API}/orders/refunds/`, data);
  }

  approveRefund(id: string): Observable<any> {
    return this.http.post(`${this.API}/orders/refunds/${id}/approve/`, {});
  }

  rejectRefund(id: string): Observable<any> {
    return this.http.post(`${this.API}/orders/refunds/${id}/reject/`, {});
  }

  validateCoupon(code: string, subtotal: number): Observable<CouponValidation> {
    return this.http.post<CouponValidation>(
      `${this.API}/promotions/coupons/validate/`,
      { code, subtotal }
    );
  }
}