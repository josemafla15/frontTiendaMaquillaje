import {
  Component, inject, signal, computed, OnInit, OnDestroy, ChangeDetectionStrategy
} from '@angular/core';
import {
  FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  Subject, debounceTime, switchMap, takeUntil, catchError, of, combineLatest, distinctUntilChanged
} from 'rxjs';
import { map } from 'rxjs/operators';

import { CartService } from '../../../../core/services/cart.service';
import { PaymentService } from '../../../../core/services/payment.service';
import { ShippingService } from '../../../../core/services/shipping.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ShippingResult, CheckoutRequest } from '../../../../core/models/checkout.models';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout-page.html',
  styleUrl: './checkout-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutPageComponent implements OnInit, OnDestroy {
  private fb       = inject(FormBuilder);
  private router   = inject(Router);
  private cart     = inject(CartService);
  private payment  = inject(PaymentService);
  private shipping = inject(ShippingService);
  private auth     = inject(AuthService);

  private destroy$ = new Subject<void>();

  // ── Cart ────────────────────────────────────────────────────────────────────
  items      = this.cart.items;
  subtotal   = this.cart.subtotal;
  totalItems = this.cart.totalItems;

  // Expuesto para el template
  parseFloat = parseFloat;

  // ── State ────────────────────────────────────────────────────────────────────
  shippingResult  = signal<ShippingResult | null>(null);
  shippingLoading = signal(false);
  shippingError   = signal<string | null>(null);

  couponApplied  = signal(false);
  couponError    = signal<string | null>(null);
  discountAmount = signal(0);
  ivaAmount      = signal(0);   // se actualiza con la respuesta real del backend

  submitting   = signal(false);
  submitError  = signal<string | null>(null);

  isGuest = computed(() => !this.auth.isAuthenticated());

  // ── Cupón ────────────────────────────────────────────────────────────────────
  couponLoading = signal(false);


  // ── Totales calculados localmente (preview antes del backend) ────────────────
  // IVA se calcula sobre subtotal - descuento
  ivaPreview = computed(() => {
    const neto = this.subtotal() - this.discountAmount();
    return neto - (neto / 1.19);  // IVA extraído
  });

  shippingCost = computed(() => {
    const r = this.shippingResult();
    return r ? parseFloat(r.price) : 0;
  });

  // Total preview: subtotal - descuento + IVA + envío
  total = computed(() =>
    (this.subtotal() - this.discountAmount()) + this.shippingCost()
    // sin sumar ivaPreview
  );

  // ── Form ─────────────────────────────────────────────────────────────────────
  form!: FormGroup;

  readonly colombianDepartments = [
    'Amazonas','Antioquia','Arauca','Atlántico','Bolívar','Boyacá','Caldas',
    'Caquetá','Casanare','Cauca','Cesar','Chocó','Córdoba','Cundinamarca',
    'Guainía','Guaviare','Huila','La Guajira','Magdalena','Meta','Nariño',
    'Norte de Santander','Putumayo','Quindío','Risaralda','San Andrés',
    'Santander','Sucre','Tolima','Valle del Cauca','Vaupés','Vichada',
  ];

  ngOnInit(): void {
    if (this.totalItems() === 0) {
      this.router.navigate(['/carrito']);
      return;
    }

    this.form = this.fb.group({
      shipping_name:        ['', [Validators.required, Validators.minLength(3)]],
      shipping_address:     ['', [Validators.required, Validators.minLength(5)]],
      shipping_city:        ['', Validators.required],
      shipping_department:  ['', Validators.required],
      shipping_phone:       ['', [Validators.required, Validators.pattern(/^\+?[\d\s\-]{7,20}$/)]],
      shipping_postal_code: [''],
      notes:                [''],
      coupon_code:          [''],
      guest_email:          [''],
      guest_name:           [''],
    });

    if (this.isGuest()) {
      this.f('guest_email').setValidators([Validators.required, Validators.email]);
      this.f('guest_name').setValidators([Validators.required, Validators.minLength(3)]);
      this.f('guest_email').updateValueAndValidity();
      this.f('guest_name').updateValueAndValidity();
    }

    // ── Calcular envío cuando ambos campos tienen valor ────────────────────
    // Escucha los dos campos juntos — solo dispara si los dos tienen contenido
    combineLatest([
      this.f('shipping_city').valueChanges,
      this.f('shipping_department').valueChanges,
    ]).pipe(
      map(([city, dept]) => ({ city: city?.trim() ?? '', dept: dept?.trim() ?? '' })),
      distinctUntilChanged((a, b) => a.city === b.city && a.dept === b.dept),
      debounceTime(700),
      switchMap(({ city, dept }) => {
        // Solo llama si los dos campos tienen valor
        if (!city || !dept) {
          this.shippingResult.set(null);
          this.shippingError.set(null);
          return of(null);
        }

        this.shippingLoading.set(true);
        this.shippingError.set(null);

        return this.shipping.calculate({
          city,
          department: dept,
          subtotal: this.subtotal(),
        }).pipe(
          catchError(err => {
            const msg = err?.error?.detail || 'No se pudo calcular el envío para esta ubicación.';
            this.shippingError.set(msg);
            this.shippingLoading.set(false);
            return of(null);
          })
        );
      }),
      takeUntil(this.destroy$)
    ).subscribe(result => {
      this.shippingLoading.set(false);
      if (result) {
        this.shippingResult.set(result);
        this.shippingError.set(null);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  f(name: string): AbstractControl {
    return this.form.get(name)!;
  }

  isInvalid(name: string): boolean {
    const ctrl = this.f(name);
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  // ── Cupón ────────────────────────────────────────────────────────────────────
  applyCoupon(): void {
    const code = this.f('coupon_code').value?.trim();
    if (!code) {
      this.couponError.set('Ingresa un código de cupón.');
      return;
    }
  
    this.couponError.set(null);
    this.couponLoading.set(true);
  
    this.payment.validateCoupon(code, this.subtotal()).subscribe({
      next: (res) => {
        this.couponLoading.set(false);
        if (res.valid && res.discount_amount) {
          this.discountAmount.set(parseFloat(res.discount_amount));
          this.couponApplied.set(true);
        } else {
          this.couponError.set(res.message || 'Cupón no válido.');
        }
      },
      error: (err) => {
        this.couponLoading.set(false);
        this.couponError.set(
          err?.error?.message || 'No se pudo validar el cupón.'
        );
      },
    });
  }

  removeCoupon(): void {
    this.f('coupon_code').setValue('');
    this.couponApplied.set(false);
    this.couponError.set(null);
    this.discountAmount.set(0);
  }

  // ── Submit ────────────────────────────────────────────────────────────────────
  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    if (!this.shippingResult()) {
      this.submitError.set('Por favor ingresa tu ciudad y departamento para calcular el envío.');
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const fv = this.form.value;
    const payload: CheckoutRequest = {
      items: this.items().map(i => ({
        variant_id: i.variant.id,
        quantity:   i.quantity,
      })),
      shipping_name:        fv.shipping_name,
      shipping_address:     fv.shipping_address,
      shipping_city:        fv.shipping_city,
      shipping_department:  fv.shipping_department,
      shipping_phone:       fv.shipping_phone,
      shipping_postal_code: fv.shipping_postal_code || '',
      notes:                fv.notes || '',
      coupon_code:          fv.coupon_code || '',
      ...(this.isGuest() && {
        guest_email: fv.guest_email,
        guest_name:  fv.guest_name,
      }),
    };

    this.payment.checkout(payload).subscribe({
      next: (response) => {
        this.submitting.set(false);

        // Actualizar valores reales que devuelve el backend
        this.discountAmount.set(parseFloat(response.discount_amount));
        this.ivaAmount.set(parseFloat(response.iva_amount));

        sessionStorage.setItem('checkout_reference', response.reference);
        sessionStorage.setItem('checkout_response', JSON.stringify(response));

        this.payment.openWompiWidget(response);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg = err?.error?.detail
          || err?.error?.non_field_errors?.[0]
          || 'Error al procesar el pedido. Intenta de nuevo.';
        this.submitError.set(msg);
      }
    });
  }
}