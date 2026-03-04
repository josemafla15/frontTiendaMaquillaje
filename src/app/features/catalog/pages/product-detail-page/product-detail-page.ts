import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogService } from '../../../../core/services/catalog.service';
import { CartService } from '../../../../core/services/cart.service';
import { Product, Variant } from '../../../../core/models/catalog.models';
import { ProductReviewsComponent } from '../../components/product-reviews/product-reviews';

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ProductReviewsComponent],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.scss'
})
export class ProductDetailPageComponent implements OnInit {

  product = signal<Product | null>(null);
  selectedVariant = signal<Variant | null>(null);
  loading = signal<boolean>(false);
  addedToCart = signal<boolean>(false);
  quantity = 1;

  constructor(
    private route: ActivatedRoute,
    private catalogService: CatalogService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      this.loading.set(true);
      this.catalogService.getProduct(slug).subscribe({
        next: (product) => {
          this.product.set(product);
          // Selecciona la primera variante activa por defecto
          const firstActive = product.variants.find(v => v.is_active && !v.stock.is_out_of_stock);
          this.selectedVariant.set(firstActive || product.variants[0]);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
    }
  }

  selectVariant(variant: Variant): void {
    console.log('selectVariant called', variant.name);
    this.selectedVariant.set(variant);
    this.quantity = 1;
  }

  increaseQuantity(): void {
    const max = this.selectedVariant()?.stock.available ?? 1;
    if (this.quantity < max) this.quantity++;
  }

  decreaseQuantity(): void {
    if (this.quantity > 1) this.quantity--;
  }

  addToCart(): void {
    const product = this.product();
    const variant = this.selectedVariant();
    if (!product || !variant) return;

    // Convertir Product a ProductList para el carrito
    const productList = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      brand_name: product.brand.name,
      cover_image: product.cover_image,
      short_description: product.short_description,
      base_price: variant.effective_price,
      variant_count: product.variants.length,
      is_active: product.is_active,
      is_featured: product.is_featured,
    };

    this.cartService.addItem(productList, variant, this.quantity);
    this.addedToCart.set(true);
    setTimeout(() => this.addedToCart.set(false), 2000);
  }
}