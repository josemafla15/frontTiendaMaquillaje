import { Component, inject, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService, CartItem } from '../../../../core/services/cart.service';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, RouterLink],
  templateUrl: './cart-page.html',
  styleUrl: './cart-page.scss'
})
export class CartPageComponent {

  private cartService = inject(CartService);

  items = this.cartService.items;
  totalItems = this.cartService.totalItems;

  IVA_RATE = 0.19;

  subtotal = this.cartService.subtotal;

  iva = computed(() => {
    const neto = this.subtotal();
    return neto - (neto / 1.19);  // IVA extraído, no sumado
  });

  total = computed(() => this.subtotal());  // sin sumar IVA

  isEmpty = computed(() => this.items().length === 0);

  updateQuantity(variantId: string, quantity: number): void {
    this.cartService.updateQuantity(variantId, quantity);
  }

  removeItem(variantId: string): void {
    this.cartService.removeItem(variantId);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }

  getProductImage(item: CartItem): string {
    // Prioridad: imagen de variante > cover_image del producto
    return item.variant.image ?? item.product.cover_image ?? 'assets/placeholder.png';
  }

  getEffectivePrice(item: CartItem): number {
    return parseFloat(item.variant.effective_price);
  }

  getLineTotal(item: CartItem): number {
    return this.getEffectivePrice(item) * item.quantity;
  }

  hasDiscount(item: CartItem): boolean {
    return item.variant.sale_price !== null;
  }

  getOriginalPrice(item: CartItem): number {
    return parseFloat(item.variant.price);
  }

  trackByVariantId(index: number, item: CartItem): string {
    return item.variant.id;
  }

  quantityOptions(maxQty: number): number[] {
    return Array.from({ length: maxQty }, (_, i) => i + 1);
  }

  getMaxQuantity(item: CartItem): number {
    return Math.min(item.variant.stock.available, 20);
  }

  getCloudinaryImage(url: string | null, width = 100, height = 100): string {
    if (!url) return 'assets/placeholder.png';
    // Inserta transformaciones en la URL de Cloudinary
    return url.replace('/upload/', `/upload/w_${width},h_${height},c_fill,q_auto,f_auto/`);
  }
}