import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../../../core/services/review.service';
import { Review } from '../../../../core/models/catalog.models';

@Component({
  selector: 'app-product-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-reviews.html',
  styleUrl: './product-reviews.scss'
})
export class ProductReviewsComponent implements OnInit {
  @Input() productId!: string;

  reviews = signal<Review[]>([]);
  loading = signal(false);
  submitting = signal(false);
  showForm = signal(false);
  successMsg = signal('');
  errorMsg = signal('');

  // Form
  rating = 0;
  hoverRating = 0;
  reviewerEmail = '';
  title = '';
  body = '';

  emailVerified = signal(false);


  constructor(private reviewService: ReviewService) {}

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.loading.set(true);
    this.reviewService.getByProduct(this.productId).subscribe({
      next: (res) => { this.reviews.set(res.results); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  setRating(value: number): void { this.rating = value; }
  setHover(value: number): void { this.hoverRating = value; }
  clearHover(): void { this.hoverRating = 0; }


  submitReview(): void {
    if (!this.rating) { this.errorMsg.set('Selecciona una calificación.'); return; }
    if (!this.reviewerEmail) { this.errorMsg.set('Ingresa tu email.'); return; }

    this.submitting.set(true);
    this.errorMsg.set('');

    const fd = new FormData();
    fd.append('product', this.productId);
    fd.append('reviewer_email', this.reviewerEmail);
    fd.append('rating', String(this.rating));
    fd.append('title', this.title);
    fd.append('body', this.body);

    this.reviewService.create(fd).subscribe({
      next: () => {
          this.successMsg.set('¡Reseña enviada! Gracias por tu opinión.');
          this.showForm.set(false);
          this.resetForm();
          this.loadReviews();
          this.submitting.set(false);
        },
      error: (err) => {
  const detail = err.error?.detail;
  let msg = 'Error al enviar la reseña.';

  if (detail?.non_field_errors?.length) {
    msg = detail.non_field_errors[0];
  } else if (typeof detail === 'string') {
    msg = detail;
  } else if (detail && typeof detail === 'object') {
    const firstKey = Object.keys(detail)[0];
    msg = Array.isArray(detail[firstKey]) ? detail[firstKey][0] : detail[firstKey];
  }

  this.errorMsg.set(msg);
  this.submitting.set(false);
}
    });
  }

  starsArray(n: number): number[] {
    return Array.from({ length: 5 }, (_, i) => i + 1);
  }

  averageRating(): string {
    const list = this.reviews();
    if (!list.length) return '0';
    return (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1);
  }


  verifyEmail(): void {
    if (!this.reviewerEmail) { this.errorMsg.set('Ingresa tu email.'); return; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.reviewerEmail)) { this.errorMsg.set('Ingresa un email válido.'); return; }
    
    this.errorMsg.set('');
    this.submitting.set(true);
    
    this.reviewService.verifyEmail(this.productId, this.reviewerEmail).subscribe({
      next: (res) => {
        this.submitting.set(false);
        if (res.valid) {
          this.emailVerified.set(true);
        } else {
          this.errorMsg.set(res.detail || 'No puedes reseñar este producto.');
        }
      },
      error: () => {
        this.submitting.set(false);
        this.errorMsg.set('Error al verificar el email.');
      }
    });
  }

  resetForm(): void {
    this.rating = 0;
    this.reviewerEmail = '';
    this.title = '';
    this.body = '';
    this.emailVerified.set(false);
    this.errorMsg.set('');
  }
}