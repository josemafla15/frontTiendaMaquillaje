import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentService } from '../../../../core/services/payment.service';
import { AdminService, Order, OrderItem } from '../../../../core/services/admin.service';
import { Refund } from '../../../../core/models/checkout.models';

@Component({
  selector: 'app-refunds-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './refunds-page.html',
  styleUrl: './refunds-page.scss'
})
export class RefundsPageComponent implements OnInit {
  refunds = signal<Refund[]>([]);
  loading = signal(false);
  actionMsg = signal('');

  // Modal crear reembolso
  showCreateModal = signal(false);
  loadingOrders = signal(false);
  deliveredOrders = signal<Order[]>([]);
  selectedOrder = signal<Order | null>(null);
  refundReason = '';
  selectedItems: { item: OrderItem; quantity: number; reason: string }[] = [];
  creating = signal(false);
  createError = signal('');

  constructor(
    private paymentService: PaymentService,
    private adminService: AdminService
  ) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.paymentService.getRefunds().subscribe({
      next: (res) => { this.refunds.set(res.results ?? res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openCreateModal(): void {
    this.showCreateModal.set(true);
    this.loadingOrders.set(true);
    this.selectedOrder.set(null);
    this.refundReason = '';
    this.selectedItems = [];
    this.createError.set('');

    this.adminService.getDeliveredOrders().subscribe({
      next: (res) => { this.deliveredOrders.set(res.results); this.loadingOrders.set(false); },
      error: () => this.loadingOrders.set(false)
    });
  }

  selectOrder(order: Order): void {
    this.selectedOrder.set(order);
    this.selectedItems = order.items.map(item => ({
      item,
      quantity: 0,
      reason: ''
    }));
  }

  refundTotal(): number {
    const order = this.selectedOrder();
    if (!order) return 0;
    return this.selectedItems
      .filter(si => si.quantity > 0)
      .reduce((sum, si) => sum + (parseFloat(si.item.unit_price) * si.quantity), 0);
  }

  submitRefund(): void {
    const order = this.selectedOrder();
    if (!order) return;
    if (!this.refundReason.trim()) { this.createError.set('Ingresa el motivo del reembolso.'); return; }

    const itemsWrite = this.selectedItems
      .filter(si => si.quantity > 0)
      .map(si => ({ order_item: si.item.id, quantity: si.quantity, reason: si.reason }));

    if (!itemsWrite.length) { this.createError.set('Selecciona al menos un item.'); return; }

    this.creating.set(true);
    this.createError.set('');

    this.paymentService.createRefund({
      order: order.id,
      reason: this.refundReason,
      amount: this.refundTotal(),
      items_write: itemsWrite
    }).subscribe({
      next: () => {
        this.showCreateModal.set(false);
        this.actionMsg.set('Reembolso creado correctamente.');
        this.load();
        this.creating.set(false);
      },
      error: (e) => {
        this.createError.set(e.error?.detail?.non_field_errors?.[0] || e.error?.detail || 'Error al crear el reembolso.');
        this.creating.set(false);
      }
    });
  }

  approve(id: string): void {
    if (!confirm('¿Aprobar reembolso? Esto procesará el reembolso en Wompi.')) return;
    this.paymentService.approveRefund(id).subscribe({
      next: () => { this.actionMsg.set('Reembolso aprobado.'); this.load(); },
      error: (e) => this.actionMsg.set(e.error?.detail || 'Error.')
    });
  }

  reject(id: string): void {
    if (!confirm('¿Rechazar reembolso?')) return;
    this.paymentService.rejectRefund(id).subscribe({
      next: () => { this.actionMsg.set('Reembolso rechazado.'); this.load(); },
      error: (e) => this.actionMsg.set(e.error?.detail || 'Error.')
    });
  }

  statusLabel(s: string): string {
    return { PENDING: 'Pendiente', APPROVED: 'Aprobado', REJECTED: 'Rechazado' }[s] ?? s;
  }
}