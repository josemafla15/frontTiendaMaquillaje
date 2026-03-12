import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, Order, OrderFilters } from '../../../../core/services/admin.service';

const ORDER_STATUSES = [
  { value: '', label: 'Todos' },
  { value: 'PENDING_PAYMENT', label: 'Pendiente de pago' },
  { value: 'PAYMENT_PROCESSING', label: 'Procesando pago' },
  { value: 'PAID', label: 'Pagado' },
  { value: 'PREPARING', label: 'Preparando' },
  { value: 'SHIPPED', label: 'Enviado' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'CANCELLED', label: 'Cancelado' },
  { value: 'REFUNDED', label: 'Reembolsado' },
];

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders-page.html',
  styleUrl: './orders-page.scss'
})
export class OrdersPageComponent implements OnInit {

  private adminService = inject(AdminService);

  orders = signal<Order[]>([]);
  totalOrders = signal(0);
  loading = signal(false);
  searching = signal(false);
  error = signal('');
  updatingId = signal<string | null>(null);
  cancellingId = signal<string | null>(null);

  showStatusModal = signal(false);
  pendingStatus = signal<{ orderId: string; status: string; label: string } | null>(null);

  showSuccessModal = signal(false);
  successMessage = signal('');

  statusSuccessMsg = signal('');

  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = 24; // ← corregido

  // ← NUEVO: reflejan lo que Django devuelve
  hasNext = signal(false);
  hasPrev = signal(false);

  // Modal detalle
  selectedOrder = signal<Order | null>(null);
  loadingDetail = signal(false);
  showModal = signal(false);

  statusFilter = '';
  searchFilter = '';
  statuses = ORDER_STATUSES;

  private searchTimeout: any;

  ngOnInit(): void {
    this.loadOrders(1);
  }

  loadOrders(page: number = 1): void {
    this.loading.set(true);
    this.searching.set(false);
    this.error.set('');
    this.currentPage.set(page);

    const filters: OrderFilters = {};
    if (this.statusFilter) filters.status = this.statusFilter;
    if (this.searchFilter) filters.search = this.searchFilter;
    filters.page = page;

    this.adminService.getOrders(filters).subscribe({
      next: (res) => {
        this.orders.set(res.results);
        this.totalOrders.set(res.count);
        this.totalPages.set(Math.ceil(res.count / this.pageSize));
        this.hasNext.set(res.next !== null);     // ← NUEVO
        this.hasPrev.set(res.previous !== null); // ← NUEVO
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar los pedidos.');
        this.loading.set(false);
      }
    });
  }

  onSearchInput(): void {
    this.searching.set(true);
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.loadOrders(1);
    }, 400);
  }

  openDetail(order: Order): void {
    this.showModal.set(true);
    this.loadingDetail.set(true);
    this.selectedOrder.set(null);

    this.adminService.getOrderDetail(order.id).subscribe({
      next: (detail) => {
        this.selectedOrder.set(detail);
        this.loadingDetail.set(false);
      },
      error: () => {
        this.loadingDetail.set(false);
      }
    });
  }

  closeModal(): void {
    this.showModal.set(false);
    this.selectedOrder.set(null);
  }

  cancelOrder(orderId: string): void {
    if (!confirm('¿Cancelar este pedido?')) return;
    this.cancellingId.set(orderId);

    this.adminService.cancelOrder(orderId).subscribe({
      next: (updated) => {
        this.orders.update(orders =>
          orders.map(o => o.id === orderId ? { ...o, status: updated.status } : o)
        );
        if (this.selectedOrder()?.id === orderId) {
          this.selectedOrder.update(o => o ? { ...o, status: updated.status } : o);
        }
        this.cancellingId.set(null);
      },
      error: () => this.cancellingId.set(null)
    });
  }

  updateStatus(orderId: string, status: string): void {
    this.updatingId.set(orderId);

    this.adminService.updateOrderStatus(orderId, status).subscribe({
      next: (updated) => {
        this.orders.update(orders =>
          orders.map(o => o.id === orderId ? { ...o, status: updated.status } : o)
        );
        if (this.selectedOrder()?.id === orderId) {
          this.selectedOrder.update(o => o ? { ...o, status: updated.status } : o);
        }
        this.statusSuccessMsg.set('Estado actualizado correctamente.');
        this.updatingId.set(null);
      },
      error: () => this.updatingId.set(null)
    });
  }

  getStatusLabel(value: string): string {
    return this.statuses.find(s => s.value === value)?.label ?? value;
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      PENDING_PAYMENT: 'status--pending',
      PAYMENT_PROCESSING: 'status--processing',
      PAID: 'status--paid',
      PREPARING: 'status--preparing',
      SHIPPED: 'status--shipped',
      DELIVERED: 'status--delivered',
      CANCELLED: 'status--cancelled',
      REFUNDED: 'status--refunded',
    };
    return map[status] ?? '';
  }

  getNextStatuses(current: string): { value: string; label: string }[] {
    const flow: Record<string, string[]> = {
      PAID: ['PREPARING'],
      PREPARING: ['SHIPPED'],
      SHIPPED: ['DELIVERED'],
    };
    const next = flow[current] ?? [];
    return this.statuses.filter(s => next.includes(s.value));
  }

  canCancel(status: string): boolean {
    return ['PENDING_PAYMENT', 'PAYMENT_PROCESSING', 'PAID', 'PREPARING'].includes(status);
  }

  clearFilters(): void {
    this.statusFilter = '';
    this.searchFilter = '';
    this.loadOrders(1);
  }

  getActionLabel(status: string): string {
    const labels: Record<string, string> = {
      PREPARING: 'Iniciar preparación',
      SHIPPED: 'Marcar enviado',
      DELIVERED: 'Confirmar entrega',
    };
    return labels[status] ?? status;
  }

  requestStatusChange(orderId: string, status: string, label: string): void {
    this.pendingStatus.set({ orderId, status, label });
    this.showStatusModal.set(true);
  }

  confirmStatusChange(): void {
    const pending = this.pendingStatus();
    if (!pending) return;

    this.updatingId.set(pending.orderId);

    this.adminService.updateOrderStatus(pending.orderId, pending.status).subscribe({
      next: (updated) => {
        this.orders.update(orders =>
          orders.map(o => o.id === pending.orderId ? { ...o, status: updated.status } : o)
        );
        if (this.selectedOrder()?.id === pending.orderId) {
          this.selectedOrder.update(o => o ? { ...o, status: updated.status } : o);
        }
        this.showStatusModal.set(false);
        this.pendingStatus.set(null);
        this.successMessage.set(
          `El estado fue cambiado a "${this.getStatusLabel(updated.status)}" correctamente.`
        );
        this.showSuccessModal.set(true);
        this.updatingId.set(null);
      },
      error: () => this.updatingId.set(null)
    });
  }

  cancelStatusChange(): void {
    this.showStatusModal.set(false);
    this.pendingStatus.set(null);
  }

  closeStatusSuccess(): void {
    this.statusSuccessMsg.set('');
  }

  closeSuccessModal(): void {
    this.showSuccessModal.set(false);
    this.successMessage.set('');
  }

  getIva(order: Order): number {
    const neto = +order.subtotal - +order.discount_amount;
    return neto - (neto / 1.19);
  }

  getTotalRefunded(order: Order): number {
    return (order.refunds ?? [])
      .filter(r => r.status === 'APPROVED')
      .reduce((sum, r) => sum + +r.amount, 0);
  }
}