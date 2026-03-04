import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environments';

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface JwtPayload {
  email: string;
  is_staff: boolean;
  exp: number;
  user_id: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly ACCESS_KEY  = 'access_token';
  private readonly REFRESH_KEY = 'refresh_token';
  private readonly API         = environment.apiUrl;

  private _isLoggedIn = signal<boolean>(this.hasValidToken());
  private _isStaff    = signal<boolean>(this.getPayload()?.is_staff ?? false);
  private _email      = signal<string>(this.getPayload()?.email ?? '');

  isLoggedIn = this._isLoggedIn.asReadonly();
  isStaff    = this._isStaff.asReadonly();
  email      = this._email.asReadonly();

  // Alias para checkout-page (comprueba si el usuario está autenticado)
  isAuthenticated = this.isLoggedIn;

  constructor(private http: HttpClient, private router: Router) {}

  login(username: string, password: string): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(`${this.API}/auth/token/`, { username, password }).pipe(
      tap(tokens => this.saveTokens(tokens))
    );
  }

  logout(): void {
    localStorage.removeItem(this.ACCESS_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    this._isLoggedIn.set(false);
    this._isStaff.set(false);
    this._email.set('');
    this.router.navigate(['/admin/login']);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_KEY);
  }

  private saveTokens(tokens: AuthTokens): void {
    localStorage.setItem(this.ACCESS_KEY, tokens.access);
    localStorage.setItem(this.REFRESH_KEY, tokens.refresh);
    const payload = this.decodeToken(tokens.access);
    this._isLoggedIn.set(true);
    this._isStaff.set(payload?.is_staff ?? false);
    this._email.set(payload?.email ?? '');
  }

  private hasValidToken(): boolean {
    const token = localStorage.getItem(this.ACCESS_KEY);
    if (!token) return false;
    const payload = this.decodeToken(token);
    if (!payload) return false;
    return payload.exp * 1000 > Date.now();
  }

  private getPayload(): JwtPayload | null {
    const token = localStorage.getItem(this.ACCESS_KEY);
    return token ? this.decodeToken(token) : null;
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      const base64  = token.split('.')[1];
      const decoded = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }
}