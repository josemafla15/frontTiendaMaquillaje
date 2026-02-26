import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss'
})
export class AdminLayoutComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = this.auth.email;
  pageTitle = signal('Dashboard');

  private readonly titleMap: Record<string, string> = {
    '/admin/dashboard':          'Dashboard',
    '/admin/pedidos':            'Pedidos',
    '/admin/inventario':         'Inventario',
    '/admin/cupones':            'Cupones',
    '/admin/catalogo/marcas':    'Marcas',
    '/admin/catalogo/productos': 'Productos',
  };

  constructor() {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => {
        const url = e.urlAfterRedirects.split('?')[0];
        // Coincidencia exacta primero, luego por prefijo para rutas con :slug
        const title =
          this.titleMap[url] ??
          Object.entries(this.titleMap).find(([k]) => url.startsWith(k))?.[1] ??
          'Admin';
        this.pageTitle.set(title);
      });
  }

  logout(): void {
    this.auth.logout();
  }
}