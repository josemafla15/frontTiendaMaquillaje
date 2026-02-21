import { Component, Output, EventEmitter, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../../../core/services/catalog.service';
import { Category, Brand, ProductFilters } from '../../../../core/models/catalog.models';

@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './filter-panel.html',
  styleUrl: './filter-panel.scss'
})
export class FilterPanelComponent implements OnInit {

  @Output() filtersChanged = new EventEmitter<ProductFilters>();
  @Output() orderingChanged = new EventEmitter<string>();

  categories = signal<Category[]>([]);
  brands = signal<Brand[]>([]);

  orderingOpen = false;
  filtersOpen = false;

  selectedOrdering = '-created_at';
  selectedCategory = '';
  selectedBrand = '';
  selectedPriceRange = '';

  orderingOptions = [
    { value: '-created_at', label: 'Más recientes' },
    { value: 'variants__price', label: 'Precio: menor a mayor' },
    { value: '-variants__price', label: 'Precio: mayor a menor' },
    { value: 'name', label: 'Alfabéticamente A-Z' },
    { value: '-name', label: 'Alfabéticamente Z-A' },
  ];

  priceRanges = [
    { label: 'Menos de $35.000',      value: '0-35000' },
    { label: '$35.000 - $50.000',     value: '35000-50000' },
    { label: '$50.000 - $100.000',    value: '50000-100000' },
    { label: 'Más de $100.000',       value: '100000-999999' },
  ];

  constructor(private catalogService: CatalogService) {}

  ngOnInit(): void {
    this.catalogService.getCategories().subscribe({
      next: (res) => this.categories.set(res.results)
    });
    this.catalogService.getBrands().subscribe({
      next: (res) => this.brands.set(res.results)
    });
  }

  toggleOrdering(): void {
    this.orderingOpen = !this.orderingOpen;
    this.filtersOpen = false;
  }

  toggleFilters(): void {
    this.filtersOpen = !this.filtersOpen;
    this.orderingOpen = false;
  }

  onOrderingChange(): void {
    this.orderingChanged.emit(this.selectedOrdering);
    this.orderingOpen = false;
  }

  onPriceChange(value: string): void {
    this.selectedPriceRange = this.selectedPriceRange === value ? '' : value;
    this.applyFilters();
  }

  applyFilters(): void {
    const filters: ProductFilters = {};
    if (this.selectedCategory) filters.category = this.selectedCategory;
    if (this.selectedBrand) filters.brand = this.selectedBrand;
    if (this.selectedPriceRange) {
      const [min, max] = this.selectedPriceRange.split('-');
      filters.min_price = Number(min);
      filters.max_price = Number(max);
    }
    this.filtersChanged.emit(filters);
  }

  clearFilters(): void {
    this.selectedCategory = '';
    this.selectedBrand = '';
    this.selectedPriceRange = '';
    this.filtersChanged.emit({});
    this.filtersOpen = false;
  }
}