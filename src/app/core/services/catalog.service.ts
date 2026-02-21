import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Product,
  ProductList,
  PaginatedResponse,
  Category,
  Brand,
  ProductFilters
} from '../models/catalog.models';

@Injectable({
  providedIn: 'root'
})
export class CatalogService {

  private baseUrl = 'http://localhost:8000/api/catalog';

  constructor(private http: HttpClient) {}

  getProducts(filters: ProductFilters = {}): Observable<PaginatedResponse<ProductList>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<PaginatedResponse<ProductList>>(`${this.baseUrl}/products/`, { params });
  }

  getProduct(slug: string): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/products/${slug}/`);
  }

  getCategories(): Observable<PaginatedResponse<Category>> {
    return this.http.get<PaginatedResponse<Category>>(`${this.baseUrl}/categories/`);
  }

  getBrands(): Observable<PaginatedResponse<Brand>> {
    return this.http.get<PaginatedResponse<Brand>>(`${this.baseUrl}/brands/`);
  }

  checkStock(slug: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/products/${slug}/check-stock/`);
  }
}