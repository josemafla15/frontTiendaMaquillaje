import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService, ProductList, Brand } from '../../../../../core/services/admin.service';

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products-page.html',
  styleUrl: './products-page.scss'
})
export class ProductsPageComponent implements OnInit {

  private adminService = inject(AdminService);
  private router = inject(Router);

  products = signal<ProductList[]>([]);
  brands = signal<Brand[]>([]);
  totalProducts = signal(0);
  loading = signal(false);
  error = signal('');

  searchFilter = '';
  brandFilter = '';
  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = 10;

  successMessage = signal('');

  private searchTimeout: any;

  ngOnInit(): void {
    const nav = this.router.getCurrentNavigation();
    const msg = nav?.extras?.state?.['message'];
    if (msg) this.successMessage.set(msg);
    
    this.loadBrands();
    this.loadProducts(1);
  }

  loadBrands(): void {
    this.adminService.getBrands().subscribe({
      next: (res) => this.brands.set(res.results),
      error: () => {}
    });
  }

  loadProducts(page: number = 1): void {
    this.loading.set(true);
    this.error.set('');
    this.currentPage.set(page);

    const filters: any = { page };
    if (this.searchFilter) filters.search = this.searchFilter;
    if (this.brandFilter) filters.brand = this.brandFilter;

    this.adminService.getProducts(filters).subscribe({
      next: (res) => {
        this.products.set(res.results);
        this.totalProducts.set(res.count);
        this.totalPages.set(Math.ceil(res.count / this.pageSize));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar productos.');
        this.loading.set(false);
      }
    });
  }

  onSearchInput(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.loadProducts(1), 400);
  }

  clearFilters(): void {
    this.searchFilter = '';
    this.brandFilter = '';
    this.loadProducts(1);
  }

  goToDetail(slug: string): void {
    this.router.navigate(['/admin/catalogo/productos', slug]);
  }

  goToCreate(): void {
    this.router.navigate(['/admin/catalogo/productos/nuevo']);
  }

  delete(product: ProductList, event: Event): void {
    event.stopPropagation();
    if (!confirm(`¿Eliminar "${product.name}"?`)) return;
    this.adminService.deleteProduct(product.slug).subscribe({
      next: () => this.loadProducts(this.currentPage()),
      error: () => this.error.set('Error al eliminar el producto.')
    });
  }
}