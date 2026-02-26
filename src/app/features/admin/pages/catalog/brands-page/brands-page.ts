import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, Brand } from '../../../../../core/services/admin.service';

interface BrandForm {
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  logo: File | null;
}

const emptyForm = (): BrandForm => ({
  name: '',
  slug: '',
  description: '',
  is_active: true,
  logo: null,
});

@Component({
  selector: 'app-brands-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './brands-page.html',
  styleUrl: './brands-page.scss'
})
export class BrandsPageComponent implements OnInit {

  private adminService = inject(AdminService);

  brands = signal<Brand[]>([]);
  loading = signal(false);
  saving = signal(false);
  error = signal('');
  showForm = signal(false);
  editingSlug = signal<string | null>(null);

  form: BrandForm = emptyForm();
  logoPreview = signal<string | null>(null);

  ngOnInit(): void {
    this.loadBrands();
  }

  loadBrands(): void {
    this.loading.set(true);
    this.adminService.getBrands().subscribe({
      next: (res) => { this.brands.set(res.results); this.loading.set(false); },
      error: () => { this.error.set('Error al cargar marcas.'); this.loading.set(false); }
    });
  }

  openCreate(): void {
    this.form = emptyForm();
    this.logoPreview.set(null);
    this.editingSlug.set(null);
    this.showForm.set(true);
  }

  openEdit(brand: Brand): void {
    this.form = {
      name: brand.name,
      slug: brand.slug,
      description: brand.description,
      is_active: brand.is_active,
      logo: null,
    };
    this.logoPreview.set(brand.logo);
    this.editingSlug.set(brand.slug);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingSlug.set(null);
    this.form = emptyForm();
    this.logoPreview.set(null);
  }

  onLogoChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.form.logo = file;
    const reader = new FileReader();
    reader.onload = () => this.logoPreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  autoSlug(): void {
    if (!this.editingSlug()) {
      this.form.slug = this.form.name
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
  }

  save(): void {
    if (!this.form.name || !this.form.slug) {
      this.error.set('Nombre y slug son obligatorios.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const fd = new FormData();
    fd.append('name', this.form.name);
    fd.append('slug', this.form.slug);
    fd.append('description', this.form.description);
    fd.append('is_active', this.form.is_active.toString());
    if (this.form.logo) fd.append('logo', this.form.logo);

    const slug = this.editingSlug();
    const request = slug
      ? this.adminService.updateBrand(slug, fd)
      : this.adminService.createBrand(fd);

    request.subscribe({
      next: () => { this.saving.set(false); this.closeForm(); this.loadBrands(); },
      error: () => { this.error.set('Error al guardar la marca.'); this.saving.set(false); }
    });
  }

  delete(brand: Brand): void {
    if (!confirm(`¿Eliminar la marca "${brand.name}"?`)) return;
    this.adminService.deleteBrand(brand.slug).subscribe({
      next: () => this.loadBrands(),
      error: () => this.error.set('Error al eliminar la marca.')
    });
  }
}