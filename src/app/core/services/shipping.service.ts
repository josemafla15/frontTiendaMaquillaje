import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ShippingCalculateRequest, ShippingResult } from '../models/checkout.models';
import { environment } from '../../../environments/environments';

@Injectable({ providedIn: 'root' })
export class ShippingService {
  private http = inject(HttpClient);
  private readonly API = environment.apiUrl;

  calculate(payload: ShippingCalculateRequest): Observable<ShippingResult> {
    return this.http.post<ShippingResult>(`${this.API}/shipping/calculate/`, payload);
  }
}