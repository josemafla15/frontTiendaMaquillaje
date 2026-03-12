import { Component, inject, signal, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AnalyticsData, AnalyticsFilters, Brand, Category } from '../../../../core/services/admin.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

const PRESETS = [
  { value: 'today',      label: 'Hoy' },
  { value: 'yesterday',  label: 'Ayer' },
  { value: 'last7',      label: 'Últimos 7 días' },
  { value: 'last30',     label: 'Últimos 30 días' },
  { value: 'this_month', label: 'Este mes' },
  { value: 'this_year',  label: 'Este año' },
  { value: 'custom',     label: 'Rango personalizado' },
];

const DEPARTMENTS = [
  'Amazonas','Antioquia','Arauca','Atlántico','Bolívar','Boyacá','Caldas',
  'Caquetá','Casanare','Cauca','Cesar','Chocó','Córdoba','Cundinamarca',
  'Guainía','Guaviare','Huila','La Guajira','Magdalena','Meta','Nariño',
  'Norte de Santander','Putumayo','Quindío','Risaralda','San Andrés',
  'Santander','Sucre','Tolima','Valle del Cauca','Vaupés','Vichada',
];

@Component({
  selector: 'app-revenue-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './revenue-page.html',
  styleUrl: './revenue-page.scss'
})
export class RevenuePageComponent implements OnInit {

  private adminService = inject(AdminService);

  @ViewChild('lineChart')  lineChartRef!:  ElementRef<HTMLCanvasElement>;
  @ViewChild('barUnits')   barUnitsRef!:   ElementRef<HTMLCanvasElement>;
  @ViewChild('barRevenue') barRevenueRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pieCategory')pieCategoryRef!:ElementRef<HTMLCanvasElement>;
  @ViewChild('pieBrand')   pieBrandRef!:   ElementRef<HTMLCanvasElement>;
  @ViewChild('barDept')    barDeptRef!:    ElementRef<HTMLCanvasElement>;

  loading   = signal(true);
  data      = signal<AnalyticsData | null>(null);

  // Filtros
  presets     = PRESETS;
  departments = DEPARTMENTS;
  brands      = signal<Brand[]>([]);
  categories  = signal<Category[]>([]);

  preset     = 'last30';
  dateFrom   = '';
  dateTo     = '';
  department = '';
  brand      = '';
  category   = '';

  get isCustom() { return this.preset === 'custom'; }

  private charts: Record<string, Chart | null> = {
    line: null, barUnits: null, barRevenue: null,
    pieCategory: null, pieBrand: null, barDept: null,
  };

  private PURPLE  = '#c0497a';  // rosa principal
  private TEAL    = '#0a6e3f';  // verde éxito
  private PALETTE = [
    '#c0497a', '#9e7a88', '#a33d68', '#d4537e',
    '#2e9e6f', '#0a6e3f', '#378ADD', '#BA7517',
    '#E24B4A', '#533AB7'
  ];

  ngOnInit(): void {
    // Carga marcas y categorías para los filtros
    this.adminService.getBrands().subscribe(r => this.brands.set(r.results));
    this.adminService.getCategories().subscribe(r => this.categories.set(r.results));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.destroyCharts();

    const filters: AnalyticsFilters = {};
    if (this.preset !== 'custom') {
      filters.preset = this.preset;
    } else {
      if (this.dateFrom) filters.date_from = this.dateFrom;
      if (this.dateTo)   filters.date_to   = this.dateTo;
    }
    if (this.department) filters.department = this.department;
    if (this.brand)      filters.brand      = this.brand;
    if (this.category)   filters.category   = this.category;

    this.adminService.getAnalytics(filters).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
        setTimeout(() => this.buildCharts(res), 300); // ← era 80
      },
      error: () => this.loading.set(false),
    });
  }

  clearFilters(): void {
    this.preset = 'last30';
    this.dateFrom = this.dateTo = this.department = this.brand = this.category = '';
    this.load();
  }

  private destroyCharts(): void {
    Object.keys(this.charts).forEach(k => {
      this.charts[k]?.destroy();
      this.charts[k] = null;
    });
  }

  private getCanvas(ref: ElementRef<HTMLCanvasElement> | undefined): HTMLCanvasElement | null {
    if (!ref?.nativeElement) return null;
    const canvas = ref.nativeElement;
    // Fuerza dimensiones al contenedor padre
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.width = canvas.offsetParent?.clientWidth ?? canvas.parentElement?.clientWidth ?? 600;
    return canvas;
  }

  private buildCharts(d: AnalyticsData): void {
    this.buildLine(d);
    this.buildBarUnits(d);
    this.buildBarRevenue(d);
    this.buildPieCategory(d);
    this.buildPieBrand(d);
    this.buildBarDept(d);
  }

  private chartOptions(yIsCOP = false): any {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a1a2e',
          titleColor: '#a8a5f0',
          bodyColor: '#fff',
          padding: 12,
          callbacks: yIsCOP ? {
            label: (ctx: any) => ' ' + this.formatCOP(Number(ctx.raw))
          } : {},
        }
      },
      scales: {
        x: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#888', font: { size: 11 } } },
        y: {
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: {
            color: '#888', font: { size: 11 },
            callback: yIsCOP
              ? (v: any) => '$' + Number(v).toLocaleString('es-CO')
              : undefined,
          }
        }
      }
    };
  }

  private buildLine(d: AnalyticsData): void {
    const container = this.lineChartRef?.nativeElement?.parentElement;
    if (!container) return;

    const canvas = this.lineChartRef.nativeElement;
    
    // Resetea completamente el canvas
    canvas.removeAttribute('width');
    canvas.removeAttribute('height');
    canvas.style.width  = '100%';
    canvas.style.height = '260px';
    canvas.width  = container.clientWidth;
    canvas.height = 260;

    if (this.charts['line']) { this.charts['line'].destroy(); this.charts['line'] = null; }

    this.charts['line'] = new Chart(canvas, {
      type: 'line',
      data: {
        labels: d.daily.map(r => r.day),
        datasets: [{
          data: d.daily.map(r => r.revenue),
          borderColor: '#c0497a',
          backgroundColor: 'rgba(192,73,122,0.06)',
          borderWidth: 2, pointRadius: 3,
          pointBackgroundColor: '#c0497a',
          pointBorderColor: '#fff', pointBorderWidth: 2,
          pointHoverRadius: 6, fill: true, tension: 0.4,
        }]
      },
      options: {
        ...this.chartOptions(true),
        responsive: false, // ← desactiva responsive para usar el width exacto
      },
    });
  }

  private buildBarUnits(d: AnalyticsData): void {
    const el = this.barUnitsRef?.nativeElement; if (!el) return;
    this.charts['barUnits'] = new Chart(el, {
      type: 'bar',
      data: {
        labels: d.top_products.map(p => this.shortName(p.product_name)),
        datasets: [{
          data: d.top_products.map(p => p.units_sold),
          backgroundColor: this.PURPLE + 'cc',
          borderColor: this.PURPLE,
          borderWidth: 1, borderRadius: 4,
        }]
      },
      options: { ...this.chartOptions(false), plugins: { ...this.chartOptions(false).plugins, legend: { display: false } } },
    });
  }

  private buildBarRevenue(d: AnalyticsData): void {
    const el = this.barRevenueRef?.nativeElement; if (!el) return;
    this.charts['barRevenue'] = new Chart(el, {
      type: 'bar',
      data: {
        labels: d.revenue_by_product.map(p => this.shortName(p.product_name)),
        datasets: [{
          data: d.revenue_by_product.map(p => p.revenue),
          backgroundColor: this.TEAL + 'cc',
          borderColor: this.TEAL,
          borderWidth: 1, borderRadius: 4,
        }]
      },
      options: this.chartOptions(true),
    });
  }

  private buildPieCategory(d: AnalyticsData): void {
    const el = this.pieCategoryRef?.nativeElement; if (!el) return;
    this.charts['pieCategory'] = new Chart(el, {
      type: 'doughnut',
      data: {
        labels: d.by_category.map(c => c.category),
        datasets: [{ data: d.by_category.map(c => c.revenue), backgroundColor: this.PALETTE, borderWidth: 2 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { font: { size: 11 }, color: '#888', boxWidth: 12 } },
          tooltip: { callbacks: { label: (ctx: any) => ' ' + this.formatCOP(Number(ctx.raw)) } }
        }
      }
    });
  }

  private buildPieBrand(d: AnalyticsData): void {
    const el = this.pieBrandRef?.nativeElement; if (!el) return;
    this.charts['pieBrand'] = new Chart(el, {
      type: 'doughnut',
      data: {
        labels: d.by_brand.map(b => b.brand),
        datasets: [{ data: d.by_brand.map(b => b.revenue), backgroundColor: this.PALETTE, borderWidth: 2 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { font: { size: 11 }, color: '#888', boxWidth: 12 } },
          tooltip: { callbacks: { label: (ctx: any) => ' ' + this.formatCOP(Number(ctx.raw)) } }
        }
      }
    });
  }

  private buildBarDept(d: AnalyticsData): void {
    const container = this.barDeptRef?.nativeElement?.parentElement;
    if (!container) return;
    
    const canvas = this.barDeptRef.nativeElement;
    canvas.removeAttribute('width');
    canvas.removeAttribute('height');
    canvas.style.width  = '100%';
    canvas.style.height = '220px';
    canvas.width  = container.clientWidth;
    canvas.height = 220;
    
    if (this.charts['barDept']) { this.charts['barDept'].destroy(); this.charts['barDept'] = null; }
    
    this.charts['barDept'] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: d.by_department.map(r => r.department),
        datasets: [{
          data: d.by_department.map(r => r.revenue),
          backgroundColor: '#c0497a' + 'cc',
          borderColor: '#c0497a',
          borderWidth: 1,
          borderRadius: 4,
          maxBarThickness: 60,
        }]
      },
      options: {
        ...this.chartOptions(true),
        responsive: false,
      },
    });
  }

  formatCOP(v: number): string {
    return v.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
  }

  pctClass(v: number): string {
    return v >= 0 ? 'trend--up' : 'trend--down';
  }

  pctIcon(v: number): string {
    return v >= 0 ? '▲' : '▼';
  }

  private shortName(name: string): string {
    return name.length > 18 ? name.slice(0, 16) + '…' : name;
  }
}