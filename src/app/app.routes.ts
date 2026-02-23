import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'catalogo',
    pathMatch: 'full'
  },
  {
    path: 'catalogo',
    loadComponent: () =>
      import('./features/catalog/pages/catalog-page/catalog-page')
        .then(m => m.CatalogPageComponent)
  },
  {
    path: 'producto/:slug',
    loadComponent: () =>
      import('./features/catalog/pages/product-detail-page/product-detail-page')
        .then(m => m.ProductDetailPageComponent)
  },
  {
    path: 'favoritos',
    loadComponent: () =>
      import('./features/catalog/pages/wishlist-page/wishlist-page')
        .then(m => m.WishlistPageComponent)
  },
  // ✅ Sprint 4 — Carrito
  {
    path: 'carrito',
    loadComponent: () =>
      import('./features/cart/pages/cart-page/cart-page')
        .then(m => m.CartPageComponent)
  },
  {
    path: '**',
    redirectTo: 'catalogo'
  }
];