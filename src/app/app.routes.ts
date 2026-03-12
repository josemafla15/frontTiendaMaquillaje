import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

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
  {
    path: 'carrito',
    loadComponent: () =>
      import('./features/cart/pages/cart-page/cart-page')
        .then(m => m.CartPageComponent)
  },
  // ── Sprint 5: Checkout ────────────────────────────────────────────────────
  {
    path: 'checkout',
    loadComponent: () =>
      import('./features/checkout/pages/checkout-page/checkout-page')
        .then(m => m.CheckoutPageComponent)
  },
  {
    path: 'orden-confirmada',
    loadComponent: () =>
      import('./features/checkout/pages/order-confirmation-page/order-confirmation-page')
        .then(m => m.OrderConfirmationPageComponent)
  },
  // ── Admin ─────────────────────────────────────────────────────────────────
  {
    path: 'admin/login',
    loadComponent: () =>
      import('./features/admin/pages/login-page/login-page')
        .then(m => m.LoginPageComponent)
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/pages/admin-layout/admin-layout')
        .then(m => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/pages/dashboard-page/dashboard-page')
            .then(m => m.DashboardPageComponent)
      },
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./features/admin/pages/orders-page/orders-page')
            .then(m => m.OrdersPageComponent)
      },
      {
        path: 'inventario',
        loadComponent: () =>
          import('./features/admin/pages/inventory-page/inventory-page')
            .then(m => m.InventoryPageComponent)
      },
      {
        path: 'cupones',
        loadComponent: () =>
          import('./features/admin/pages/coupons-page/coupons-page')
            .then(m => m.CouponsPageComponent)
      },
      {
        path: 'catalogo/marcas',
        loadComponent: () =>
          import('./features/admin/pages/catalog/brands-page/brands-page')
            .then(m => m.BrandsPageComponent)
      },
      {
        path: 'catalogo/productos/nuevo',
        loadComponent: () =>
          import('./features/admin/pages/catalog/product-detail-page/product-detail-page')
            .then(m => m.ProductDetailPageComponent)
      },
      {
        path: 'catalogo/productos',
        loadComponent: () =>
          import('./features/admin/pages/catalog/products-page/products-page')
            .then(m => m.ProductsPageComponent)
      },
      {
        path: 'catalogo/productos/:slug',
        loadComponent: () =>
          import('./features/admin/pages/catalog/product-detail-page/product-detail-page')
            .then(m => m.ProductDetailPageComponent)
      },
      {
        path: 'reembolsos',
        loadComponent: () =>
          import('./features/admin/pages/refunds-page/refunds-page').then(m => m.RefundsPageComponent)
      },
      {
        path: 'ingresos',
        loadComponent: () =>
          import('./features/admin/pages/revenue-page/revenue-page').then(m=> m.RevenuePageComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'catalogo'
  }
];