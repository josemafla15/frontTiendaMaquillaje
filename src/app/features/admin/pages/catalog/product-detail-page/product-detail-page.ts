import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService, ProductDetail, Brand, VariantRead, Category } from '../../../../../core/services/admin.service';

interface ProductForm {
  name: string;
  slug: string;
  description: string;
  short_description: string;
  meta_title: string;
  meta_description: string;
  brand: string;
  is_active: boolean;
  is_featured: boolean;
  cover_image: File | null;
}

interface VariantForm {
  sku: string;
  name: string;
  price: string;
  sale_price: string;
  color_code: string;
  weight_grams: string;
  quantity: string;
  is_active: boolean;
  image: File | null;
}

const emptyProductForm = (): ProductForm => ({
  name: '',
  slug: '',
  description: '',
  short_description: '',
  meta_title: '',
  meta_description: '',
  brand: '',
  is_active: true,
  is_featured: false,
  cover_image: null,
});

const emptyVariantForm = (): VariantForm => ({
  sku: '',
  name: '',
  price: '',
  sale_price: '',
  color_code: '',
  weight_grams: '0',
  quantity: '0',
  is_active: true,
  image: null,
});

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.scss'
})
export class ProductDetailPageComponent implements OnInit {

  private adminService = inject(AdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isNew = signal(false);
  product = signal<ProductDetail | null>(null);
  brands = signal<Brand[]>([]);
  categories = signal<Category[]>([]);
  selectedCategoryIds = signal<string[]>([]);
  loading = signal(false);
  saving = signal(false);
  error = signal('');

  productForm: ProductForm = emptyProductForm();
  coverPreview = signal<string | null>(null);

  // Modal variante
  showVariantModal = signal(false);
  editingVariantId = signal<string | null>(null);
  variantForm: VariantForm = emptyVariantForm();
  variantImagePreview = signal<string | null>(null);
  savingVariant = signal(false);
  variantError = signal('');

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    this.productForm = emptyProductForm();
    this.coverPreview.set(null);
    this.loadBrands();
    this.loadCategories();

    if (!slug || slug === 'nuevo') {
      this.isNew.set(true);
    } else {
      this.loadProduct(slug);
    }
  }

  loadBrands(): void {
    this.adminService.getBrands().subscribe({
      next: (res) => this.brands.set(res.results),
      error: () => {}
    });
  }

  loadCategories(): void {
    this.adminService.getCategories().subscribe({
      next: (res) => this.categories.set(res.results),
      error: () => {}
    });
  }

  loadProduct(slug: string): void {
    this.loading.set(true);
    this.adminService.getProductDetail(slug).subscribe({
      next: (p) => {
        this.product.set(p);
        this.selectedCategoryIds.set(p.categories.map(c => c.id));
        this.productForm = {
          name: p.name,
          slug: p.slug,
          description: p.description,
          short_description: p.short_description,
          meta_title: p.meta_title,
          meta_description: p.meta_description,
          brand: p.brand.slug,
          is_active: p.is_active,
          is_featured: p.is_featured,
          cover_image: null,
        };
        this.coverPreview.set(p.cover_image);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar el producto.');
        this.loading.set(false);
      }
    });
  }

  autoSlug(): void {
    if (this.isNew()) {
      this.productForm.slug = this.productForm.name
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
  }

  onCoverChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.productForm.cover_image = file;
    const reader = new FileReader();
    reader.onload = () => this.coverPreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  toggleCategory(id: string): void {
    const current = this.selectedCategoryIds();
    if (current.includes(id)) {
      this.selectedCategoryIds.set(current.filter(c => c !== id));
    } else {
      this.selectedCategoryIds.set([...current, id]);
    }
  }

  saveProduct(): void {
    if (!this.productForm.name || !this.productForm.slug || !this.productForm.brand) {
      this.error.set('Nombre, slug y marca son obligatorios.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const fd = new FormData();
    fd.append('name', this.productForm.name);
    fd.append('slug', this.productForm.slug);
    fd.append('description', this.productForm.description);
    fd.append('short_description', this.productForm.short_description);
    fd.append('meta_title', this.productForm.meta_title);
    fd.append('meta_description', this.productForm.meta_description);
    fd.append('is_active', this.productForm.is_active.toString());
    fd.append('is_featured', this.productForm.is_featured.toString());

    const brand = this.brands().find(b => b.slug === this.productForm.brand);
    if (brand) fd.append('brand', brand.id);

    if (this.productForm.cover_image) fd.append('cover_image', this.productForm.cover_image);

    this.selectedCategoryIds().forEach(id => fd.append('category_ids', id));

    if (this.isNew()) {
      this.adminService.createProduct(fd).subscribe({
        next: () => {
          this.saving.set(false);
          this.router.navigate(['/admin/catalogo/productos'], {
            state: { message: 'Producto creado exitosamente.' }
          });
        },
        error: () => { this.error.set('Error al crear el producto.'); this.saving.set(false); }
      });
    } else {
      const slug = this.product()!.slug;
      this.adminService.updateProduct(slug, fd).subscribe({
        next: (p) => {
          this.saving.set(false);
          this.product.set(p);
          if (p.slug !== slug) {
            this.router.navigate(['/admin/catalogo/productos', p.slug]);
          }
        },
        error: () => { this.error.set('Error al actualizar el producto.'); this.saving.set(false); }
      });
    }
  }

  // ---- Variantes ----
  openAddVariant(): void {
    this.variantForm = emptyVariantForm();
    this.variantImagePreview.set(null);
    this.editingVariantId.set(null);
    this.variantError.set('');
    this.showVariantModal.set(true);
  }

  openEditVariant(variant: VariantRead): void {
    this.variantForm = {
      sku: variant.sku,
      name: variant.name,
      price: variant.price,
      sale_price: variant.sale_price ?? '',
      color_code: variant.color_code,
      weight_grams: variant.weight_grams.toString(),
      quantity: variant.stock?.quantity.toString() ?? '0',
      is_active: variant.is_active,
      image: null,
    };
    this.variantImagePreview.set(null);
    this.editingVariantId.set(variant.id);
    this.variantError.set('');
    this.showVariantModal.set(true);
  }

  closeVariantModal(): void {
    this.showVariantModal.set(false);
    this.editingVariantId.set(null);
    this.variantForm = emptyVariantForm();
  }

  onVariantImageChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.variantForm.image = file;
    const reader = new FileReader();
    reader.onload = () => this.variantImagePreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  saveVariant(): void {
    if (!this.variantForm.sku || !this.variantForm.name || !this.variantForm.price) {
      this.variantError.set('SKU, nombre y precio son obligatorios.');
      return;
    }

    this.savingVariant.set(true);
    this.variantError.set('');

    const editingId = this.editingVariantId();

    if (editingId) {
      const fd = new FormData();
      fd.append('sku', this.variantForm.sku);
      fd.append('name', this.variantForm.name);
      fd.append('price', this.variantForm.price);
      if (this.variantForm.sale_price) fd.append('sale_price', this.variantForm.sale_price);
      if (this.variantForm.color_code) fd.append('color_code', this.variantForm.color_code);
      fd.append('weight_grams', this.variantForm.weight_grams);
      fd.append('quantity', this.variantForm.quantity);
      fd.append('is_active', this.variantForm.is_active.toString());
      if (this.variantForm.image) fd.append('image', this.variantForm.image);
        
      this.adminService.updateVariantForm(editingId, fd).subscribe({
        next: () => {
          this.savingVariant.set(false);
          this.closeVariantModal();
          this.loadProduct(this.product()!.slug);
        },
        error: () => { this.variantError.set('Error al actualizar la variante.'); this.savingVariant.set(false); }
      });

    } else {
      const fd = new FormData();
      fd.append('sku', this.variantForm.sku);
      fd.append('name', this.variantForm.name);
      fd.append('price', this.variantForm.price);
      if (this.variantForm.sale_price) fd.append('sale_price', this.variantForm.sale_price);
      fd.append('color_code', this.variantForm.color_code);
      fd.append('weight_grams', this.variantForm.weight_grams);
      fd.append('quantity', this.variantForm.quantity);
      fd.append('is_active', this.variantForm.is_active.toString());
      if (this.variantForm.image) fd.append('image', this.variantForm.image);

      this.adminService.addVariant(this.product()!.slug, fd).subscribe({
        next: () => {
          this.savingVariant.set(false);
          this.closeVariantModal();
          this.loadProduct(this.product()!.slug);
        },
        error: () => { this.variantError.set('Error al crear la variante.'); this.savingVariant.set(false); }
      });
    }
  }

  deleteVariant(variant: VariantRead): void {
    if (!confirm(`¿Eliminar la variante "${variant.name}"?`)) return;
    this.adminService.deleteVariant(variant.id).subscribe({
      next: () => this.loadProduct(this.product()!.slug),
      error: () => this.error.set('Error al eliminar la variante.')
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/catalogo/productos']);
  }
}