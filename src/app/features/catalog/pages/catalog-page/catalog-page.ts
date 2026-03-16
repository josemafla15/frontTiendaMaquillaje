import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { CatalogService } from '../../../../core/services/catalog.service';
import { ProductCardComponent } from '../../components/product-card/product-card';
import { FilterPanelComponent } from '../../components/filter-panel/filter-panel';
import { ProductList, Category, ProductFilters } from '../../../../core/models/catalog.models';

@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ProductCardComponent, FilterPanelComponent],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.scss'
})
export class CatalogPageComponent implements OnInit, OnDestroy {

  products = signal<ProductList[]>([]);
  categories = signal<Category[]>([]);
  totalProducts = signal<number>(0);
  loading = signal<boolean>(false);

  filters: ProductFilters = {
    ordering: '-created_at'
  };

  searchTerm = '';

  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  orderingOptions = [
    { value: '-created_at', label: 'Más recientes' },
    { value: 'variants__price', label: 'Precio: menor a mayor' },
    { value: '-variants__price', label: 'Precio: mayor a menor' },
    { value: 'name', label: 'Alfabéticamente A-Z' },
    { value: '-name', label: 'Alfabéticamente Z-A' },
  ];

  constructor(private catalogService: CatalogService) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();

    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(term => {
      this.filters = { ...this.filters, search: term };
      this.loadProducts();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.catalogService.getProducts(this.filters).subscribe({
      next: (response) => {
        this.products.set(response.results);
        this.totalProducts.set(response.count);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  loadCategories(): void {
    this.catalogService.getCategories().subscribe({
      next: (response) => this.categories.set(response.results)
    });
  }

  onSearch(): void {
    this.searchSubject.next(this.searchTerm);
  }

  onCategoryFilter(slug: string): void {
    this.filters = { ...this.filters, category: slug };
    this.loadProducts();
  }

  onOrderingChange(ordering: string): void {
    this.filters = { ...this.filters, ordering };
    this.loadProducts();
  }

  onFiltersChanged(newFilters: ProductFilters): void {
    const ordering = this.filters.ordering;
    this.filters = { ordering, ...newFilters };
    this.loadProducts();
  }

  onClearFilters(): void {
    this.filters = { ordering: '-created_at' };
    this.searchTerm = '';
    this.loadProducts();
  }
}