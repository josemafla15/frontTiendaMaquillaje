import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService, OrderStats, StockAlert, Coupon } from '../../../../core/services/admin.service';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss'
})
export class DashboardPageComponent implements OnInit {

  private adminService = inject(AdminService);

  orderStats = signal<OrderStats | null>(null);
  stockAlerts = signal<StockAlert[]>([]);
  coupons = signal<Coupon[]>([]);
  loading = signal(true);

  totalOrders = computed(() => this.orderStats()?.total ?? 0);

  ordersByStatus = computed(() => this.orderStats()?.by_status ?? {});

  outOfStock = computed(() => this.stockAlerts().filter(s => s.is_out_of_stock).length);
  lowStock   = computed(() => this.stockAlerts().filter(s => s.is_low_stock).length);
  activeCoupons = computed(() => this.coupons().filter(c => c.is_active && c.is_valid).length);

  readonly STATUS_LABELS: Record<string, string> = {
    PENDING_PAYMENT:    'Pendiente de pago',
    PAYMENT_PROCESSING: 'Procesando pago',
    PAID:               'Pagado',
    PREPARING:          'Preparando',
    SHIPPED:            'Enviado',
    DELIVERED:          'Entregado',
    CANCELLED:          'Cancelado',
    REFUNDED:           'Reembolsado',
  };

  ngOnInit(): void {
    Promise.all([
      this.loadStats(),
      this.loadAlerts(),
      this.loadCoupons(),
    ]).finally(() => this.loading.set(false));
  }

  private loadStats(): Promise<void> {
    return new Promise(resolve => {
      this.adminService.getOrderStats().subscribe({
        next: (res) => { this.orderStats.set(res); resolve(); },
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