import { Injectable, signal, computed } from '@angular/core';
import { ProductList, Variant } from '../models/catalog.models';

export interface CartItem {
  product: ProductList;
  variant: Variant;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {

  private readonly CART_KEY = 'makeup_cart';

  // Signal para reactividad en Angular 19
  private cartItems = signal<CartItem[]>(this.loadFromStorage());

  // Computed values
  items = this.cartItems.asReadonly();
  
  totalItems = computed(() =>
    this.cartItems().reduce((acc, item) => acc + item.quantity, 0)
  );

  subtotal = computed(() =>
    this.cartItems().reduce((acc, item) =>
      acc + (parseFloat(item.variant.effective_price) * item.quantity), 0
    )
  );

  addItem(product: ProductList, variant: Variant, quantity: number = 1): void {
    const current = this.cartItems();
    const existingIndex = current.findIndex(
      item => item.variant.id === variant.id
    );

    if (existingIndex >= 0) {
      // Si ya existe, suma la cantidad
      const updated = [...current];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: updated[existingIndex].quantity + quantity
      };
      this.cartItems.set(updated);
    } else {
      this.cartItems.set([...current, { product, variant, quantity }]);
    }
    this.saveToStorage();
  }

  removeItem(variantId: string): void {
    this.cartItems.set(
      this.cartItems().filter(item => item.variant.id !== variantId)
    );
    this.saveToStorage();
  }

  updateQuantity(variantId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(variantId);
      return;
    }
    const updated = this.cartItems().map(item =>
      item.variant.id === variantId ? { ...item, quantity } : item
    );
    this.cartItems.set(updated);
    this.saveToStorage();
  }

  clearCart(): void {
    this.cartItems.set([]);
    localStorage.removeItem(this.CART_KEY);
  }

  private saveToStorage(): void {
    localStorage.setItem(this.CART_KEY, JSON.stringify(this.cartItems()));
  }

  private loadFromStorage(): CartItem[] {
    const stored = localStorage.getItem(this.CART_KEY);
    return stored ? JSON.parse(stored) : [];
  }
}