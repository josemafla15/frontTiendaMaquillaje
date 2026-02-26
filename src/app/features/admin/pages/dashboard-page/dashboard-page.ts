import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService, Order, StockAlert, Coupon } from '../../../../core/services/admin.service';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss'
})
export class DashboardPageComponent implements OnInit {

  private adminService = inject(AdminService);

  orders = signal<Order[]>([]);
  stockAlerts = signal<StockAlert[]>([]);
  coupons = signal<Coupon[]>([]);
  loading = signal(true);

  totalOrders = computed(() => this.orders().length);

  ordersByStatus = computed(() => {
    const map: Record<string, number> = {};
    for (const o of this.orders()) {
      map[o.status] = (map[o.status] ?? 0) + 1;
    }
    return map;
  });

  outOfStock = computed(() => this.stockAlerts().filter(s => s.is_out_of_stock).length);
  lowStock = computed(() => this.stockAlerts().filter(s => s.is_low_stock).length);
  activeCoupons = computed(() => this.coupons().filter(c => c.is_active && c.is_valid).length);

  readonly STATUS_LABELS: Record<string, string> = {
    PENDING_PAYMENT: 'Pendiente de pago',
    PAYMENT_PROCESSING: 'Procesando pago',
    PAID: 'Pagado',
    PREPARING: 'Preparando',
    SHIPPED: 'Enviado',
    DELIVERED: 'Entregado',
    CANCELLED: 'Cancelado',
    REFUNDED: 'Reembolsado',
  };

  ngOnInit(): void {
    Promise.all([
      this.loadOrders(),
      this.loadAlerts(),
      this.loadCoupons(),
    ]).finally(() => this.loading.set(false));
  }

  private loadOrders(): Promise<void> {
    return new Promise(resolve => {
      this.adminService.getOrders({ page: 1 }).subscribe({
        next: (res) => { this.orders.set(res.results); resolve(); },
        error: () => resolve()
      });
    });
  }

  private loadAlerts(): Promise<void> {
    return new Promise(resolve => {
      this.adminService.getLowStock().subscribe({
        next: (res) => { this.stockAlerts.set(res.results); resolve(); },
        error: () => resolve()
      });
    });
  }

  private loadCoupons(): Promise<void> {
    return new Promise(resolve => {
      this.adminService.getCoupons().subscribe({
        next: (res) => { this.coupons.set(res.results); resolve(); },
        error: () => resolve()
      });
    });
  }

  statusEntries() {
    return Object.entries(this.ordersByStatus());
  }
}