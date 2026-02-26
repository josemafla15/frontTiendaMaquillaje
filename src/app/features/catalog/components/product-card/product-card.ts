import { Component, Input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ProductList } from '../../../../core/models/catalog.models';
import { WishlistService } from '../../../../core/services/wishlist.service';

const MAX_SWATCHES = 4;

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss'
})
export class ProductCardComponent {
  @Input() product!: ProductList;

  selectedColor = signal<string | null>(null);

  constructor(private wishlistService: WishlistService) {}

  isInWishlist(): boolean {
    return this.wishlistService.isInWishlist(this.product.id);
  }

  toggleWishlist(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.wishlistService.toggle(this.product);
  }

  hasDiscount(): boolean {
    return this.product.has_discount ?? false;
  }

  get visibleColors(): string[] {
    return (this.product.variant_colors ?? []).slice(0, MAX_SWATCHES);
  }

  get extraColors(): number {
    const total = this.product.variant_colors?.length ?? 0;
    return total > MAX_SWATCHES ? total - MAX_SWATCHES : 0;
  }

  get currentImage(): string | null {
    if (this.selectedColor()) {
      const variant = this.product.variant_images?.find(
        v => v.color_code === this.selectedColor()
      );
      if (variant?.image) return variant.image;
    }
    // Muestra imagen de la primera variante con imagen disponible
    const firstWithImage = this.product.variant_images?.find(v => v.image);
    if (firstWithImage?.image) return firstWithImage.image;
    return this.product.cover_image;
  }

  selectColor(color: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.selectedColor.set(color);
  }
}