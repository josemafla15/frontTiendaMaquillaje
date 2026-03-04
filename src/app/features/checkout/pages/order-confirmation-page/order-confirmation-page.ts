import {
  Component, inject, signal, OnInit, ChangeDetectionStrategy
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { catchError, of } from 'rxjs';

import { PaymentService } from '../../../../core/services/payment.service';
import { CartService } from '../../../../core/services/cart.service';
import { TransactionStatus } from '../../../../core/models/checkout.models';

type PageState = 'loading' | 'approved' | 'pending' | 'declined' | 'error';

@Component({
  selector: 'app-order-confirmation-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order-confirmation-page.html',
  styleUrl: './order-confirmation-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderConfirmationPageComponent implements OnInit {
  private route   = inject(ActivatedRoute);
  private payment = inject(PaymentService);
  private cart    = inject(CartService);

  state       = signal<PageState>('loading');
  transaction = signal<TransactionStatus | null>(null);
  reference   = signal<string>('');

  ngOnInit(): void {
    // La referencia puede venir de query param ?ref=... o de sessionStorage
    const ref =
      this.route.snapshot.queryParamMap.get('ref') ||
      sessionStorage.getItem('checkout_reference') || '';

    this.reference.set(ref);

    if (!ref) {
      this.state.set('error');
      return;
    }

    this.payment.getTransaction(ref).pipe(
      catchError(() => of(null))
    ).subscribe(tx => {
      if (!tx) {
        this.state.set('error');
        return;
      }
      this.transaction.set(tx);

      const wompi = tx.wompi_status?.toUpperCase();
      const order = tx.order_status?.toUpperCase();

      if (wompi === 'APPROVED' || order === 'PAID') {
        this.state.set('approved');
        this.cart.clearCart();
        sessionStorage.removeItem('checkout_reference');
        sessionStorage.removeItem('checkout_response');
      } else if (wompi === 'PENDING' || order === 'PENDING_PAYMENT') {
        this.state.set('pending');
      } else {
        this.state.set('declined');
      }
    });
  }
}