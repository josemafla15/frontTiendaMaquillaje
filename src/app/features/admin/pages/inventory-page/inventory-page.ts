import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, StockAlert } from '../../../../core/services/admin.service';

@Component({
  selector: 'app-inventory-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory-page.html',
  styleUrl: './inventory-page.scss'
})
export class InventoryPageComponent implements OnInit {

  private adminService = inject(AdminService);

  alerts = signal<StockAlert[]>([]);
  allStock = signal<StockAlert[]>([]);
  loading = signal(false);
  error = signal('');
  activeTab = signal<'alerts' | 'all'>('alerts');

  // Modal ajuste stock
  showStockModal = signal(false);
  selectedStock = signal<StockAlert | null>(null);
  newQuantity = signal(0);
  updatingStock = signal(false);
  stockError = signal('');

  outOfStockCount = computed(() => this.alerts().filter(a => a.is_out_of_stock).length);
  lowStockCount = computed(() => this.alerts().filter(a => a.is_low_stock).length);

  ngOnInit(): void {
    this.loadAlerts();
    this.loadAllStock();
  }

  loadAlerts(): void {
    this.loading.set(true);
    this.adminService.getLowStock().subscribe({
      next: (res) => { this.alerts.set(res.results); this.loading.set(false); },
      error: () => { this.error.set('Error al cargar alertas.'); this.loading.set(false); }
    });
  }

  loadAllStock(): void {
    this.adminService.getAllStock().subscribe({
      next: (res) => this.allStock.set(res.results),
      error: () => {}
    });
  }

  refresh(): void {
    this.error.set('');
    this.loadAlerts();
    this.loadAllStock();
  }

  setTab(tab: 'alerts' | 'all'): void {
    this.activeTab.set(tab);
  }

  openStockModal(stock: StockAlert): void {
    this.selectedStock.set(stock);
    this.newQuantity.set(stock.quantity);
    this.stockError.set('');
    this.showStockModal.set(true);
  }

  closeStockModal(): void {
    this.showStockModal.set(false);
    this.selectedStock.set(null);
  }

  saveStock(): void {
    const stock = this.selectedStock();
    if (!stock) return;

    const qty = this.newQuantity();
    if (qty < 0) { this.stockError.set('La cantidad no puede ser negativa.'); return; }

    this.updatingStock.set(true);
    this.stockError.set('');

    this.adminService.updateStock(stock.id, qty).subscribe({
      next: (updated) => {
        // Actualiza en ambas listas
        const patch = (list: StockAlert[]) =>
          list.map(s => s.id === updated.id ? updated : s);
        this.allStock.update(patch);
        this.alerts.update(list =>
          list.map(s => s.id === updated.id ? updated : s)
              .filter(s => s.is_out_of_stock || s.is_low_stock)
        );
        this.updatingStock.set(false);
        this.closeStockModal();
      },
      error: () => {
        this.stockError.set('Error al actualizar el stock.');
        this.updatingStock.set(false);
      }
    });
  }

  getStockClass(alert: StockAlert): string {
    if (alert.is_out_of_stock) return 'stock--out';
    if (alert.is_low_stock) return 'stock--low';
    return 'stock--ok';
  }

  getStockLabel(alert: StockAlert): string {
    if (alert.is_out_of_stock) return 'Agotado';
    if (alert.is_low_stock) return 'Stock bajo';
    return 'OK';
  }
}