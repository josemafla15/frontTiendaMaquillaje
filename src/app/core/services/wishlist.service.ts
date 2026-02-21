import { Injectable, signal, computed } from '@angular/core';
import { ProductList } from '../models/catalog.models';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {

  private readonly WISHLIST_KEY = 'makeup_wishlist';

  private wishlistItems = signal<ProductList[]>(this.loadFromStorage());

  items = this.wishlistItems.asReadonly();

  totalItems = computed(() => this.wishlistItems().length);

  isInWishlist(productId: string): boolean {
    return this.wishlistItems().some(item => item.id === productId);
  }

  toggle(product: ProductList): void {
    if (this.isInWishlist(product.id)) {
      this.remove(product.id);
    } else {
      this.add(product);
    }
  }

  add(product: ProductList): void {
    if (!this.isInWishlist(product.id)) {
      this.wishlistItems.set([...this.wishlistItems(), product]);
      this.saveToStorage();
    }
  }

  remove(productId: string): void {
    this.wishlistItems.set(
      this.wishlistItems().filter(item => item.id !== productId)
    );
    this.saveToStorage();
  }

  private saveToStorage(): void {
    localStorage.setItem(this.WISHLIST_KEY, JSON.stringify(this.wishlistItems()));
  }

  private loadFromStorage(): ProductList[] {
    const stored = localStorage.getItem(this.WISHLIST_KEY);
    return stored ? JSON.parse(stored) : [];
  }
}