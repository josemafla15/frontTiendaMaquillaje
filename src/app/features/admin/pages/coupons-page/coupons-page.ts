import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, Coupon } from '../../../../core/services/admin.service';

interface CouponForm {
  code: string;
  description: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: string;
  max_discount_amount: string;
  minimum_order_amount: string;
  max_uses: string;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

const emptyForm = (): CouponForm => ({
  code: '',
  description: '',
  discount_type: 'PERCENTAGE',
  discount_value: '',
  max_discount_amount: '',
  minimum_order_amount: '0',
  max_uses: '',
  valid_from: '',
  valid_until: '',
  is_active: true,
});

@Component({
  selector: 'app-coupons-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './coupons-page.html',
  styleUrl: './coupons-page.scss'
})
export class CouponsPageComponent implements OnInit {

  private adminService = inject(AdminService);

  coupons = signal<Coupon[]>([]);
  loading = signal(false);
  saving = signal(false);
  error = signal('');
  showForm = signal(false);
  editingId = signal<string | null>(null);

  form: CouponForm = emptyForm();

  ngOnInit(): void {
    this.loadCoupons();
  }

  loadCoupons(): void {
    this.loading.set(true);
    this.adminService.getCoupons().subscribe({
      next: (res) => {
        this.coupons.set(res.results);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar cupones.');
        this.loading.set(false);
      }
    });
  }

  openCreate(): void {
    this.form = emptyForm();
    this.editingId.set(null);
    this.showForm.set(true);
  }

  openEdit(coupon: Coupon): void {
    this.form = {
      code: coupon.code,
      description: coupon.description,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      max_discount_amount: coupon.max_discount_amount ?? '',
      minimum_order_amount: coupon.minimum_order_amount,
      max_uses: coupon.max_uses?.toString() ?? '',
      valid_from: coupon.valid_from ? coupon.valid_from.substring(0, 10) : '',
      valid_until: coupon.valid_until ? coupon.valid_until.substring(0, 10) : '',
      is_active: coupon.is_active,
    };
    this.editingId.set(coupon.id);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
    this.form = emptyForm();
  }

  save(): void {
    if (!this.form.code || !this.form.discount_value) {
      this.error.set('Código y valor de descuento son obligatorios.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const payload: Partial<Coupon> = {
      code: this.form.code.toUpperCase(),
      description: this.form.description,
      discount_type: this.form.discount_type,
      discount_value: this.form.discount_value,
      max_discount_amount: this.form.max_discount_amount || null,
      minimum_order_amount: this.form.minimum_order_amount || '0',
      max_uses: this.form.max_uses ? +this.form.max_uses : undefined,
      valid_from: this.form.valid_from || undefined,
      valid_until: this.form.valid_until || undefined,
      is_active: this.form.is_active,
    };

    const id = this.editingId();
    const request = id
      ? this.adminService.updateCoupon(id, payload)
      : this.adminService.createCoupon(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForm();
        this.loadCoupons();
      },
      error: () => {
        this.error.set('Error al guardar el cupón.');
        this.saving.set(false);
      }
    });
  }

  toggleActive(coupon: Coupon): void {
    this.adminService.updateCoupon(coupon.id, { is_active: !coupon.is_active }).subscribe({
      next: () => this.loadCoupons()
    });
  }

  delete(coupon: Coupon): void {
    if (!confirm(`¿Eliminar el cupón "${coupon.code}"?`)) return;
    this.adminService.deleteCoupon(coupon.id).subscribe({
      next: () => this.loadCoupons()
    });
  }

  trackById(_: number, coupon: Coupon): string {
    return coupon.id;
  }

  isExpired(coupon: Coupon): boolean {
    if (!coupon.valid_until) return false;
    return new Date(coupon.valid_until) < new Date();
  }
}