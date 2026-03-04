import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environments';
import { Review } from '../models/catalog.models';
import { PaginatedResponse } from '../models/catalog.models';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private api = `${environment.apiUrl}/reviews`;

  constructor(private http: HttpClient) {}

  getByProduct(productId: string): Observable<PaginatedResponse<Review>> {
    return this.http.get<PaginatedResponse<Review>>(`${this.api}/?product=${productId}`);
  }

  create(formData: FormData): Observable<Review> {
    return this.http.post<Review>(`${this.api}/`, formData);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}/`);
  }
  verifyEmail(productId: string, email: string): Observable<{valid: boolean, detail?: string}> {
    return this.http.post<{valid: boolean, detail?: string}>(
      `${this.api}/verify-email/`,
      { product: productId, reviewer_email: email }
    );
  }
}