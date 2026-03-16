import { Component, inject, signal, computed, OnInit, ViewChild, ElementRef } from '@angular/core';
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

  @ViewChild('lineChart')   lineChartRef!:   ElementRef<HTMLCanvasElement>;
  @ViewChild('barProducts') barProductsRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pieCategory') pieCategoryRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pieBrand')    pieBrandRef!:    ElementRef<HTMLCanvasElement>;
  @ViewChild('barDept')     barDeptRef!:     ElementRef<HTMLCanvasElement>;

  loading    = signal(true);
  data       = signal<AnalyticsData | null>(null);

  // Switch top productos
  topView = signal<'units' | 'revenue'>('units');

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
    line: null, barProducts: null,
    pieCategory: null, pieBrand: null, barDept: null,
  };

  private PALETTE = [
    '#c0497a','#9e7a88','#a33d68','#d4537e',
    '#2e9e6f','#0a6e3f','#378ADD','#BA7517',
    '#E24B4A','#533AB7'
  ];

  // Insights automáticos
  insights = computed(() => {
    const d = this.data();
    if (!d) return [];

    const result: string[] = [];

    // Producto más vendido por unidades
    if (d.top_products.length > 0) {
      const top = d.top_products[0];
      result.push(`🔥 "${top.product_name}" es el producto más vendido con ${top.units_sold} unidades`);
    }

    // Producto que más ingresa
    if (d.revenue_by_product.length > 0) {
      const top = d.revenue_by_product[0];
      result.push(`💰 "${top.product_name}" genera los mayores ingresos: ${this.formatCOP(top.revenue)}`);
    }

    // Departamento top
    if (d.by_department.length > 0) {
      const top  = d.by_department[0];
      const total = d.by_department.reduce((s, r) => s + r.revenue, 0);
      const pct  = total > 0 ? Math.round((top.revenue / total) * 100) : 0;
      result.push(`📍 ${top.department} genera el ${pct}% de los ingresos`);
    }

    // Categoría top
    if (d.by_category.length > 0) {
      const top = d.by_category[0];
      result.push(`🏷️ La categoría más vendida es "${top.category}"`);
    }

    // Marca top
    if (d.by_brand.length > 0) {
      const top = d.by_brand[0];
      result.push(`✨ La marca líder es "${top.brand}" con ${this.formatCOP(top.revenue)} en ingresos`);
    }

    

    return result;
  });

  ngOnInit(): void {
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
        setTimeout(() => this.buildCharts(res), 300);
      },
      error: () => this.loading.set(false),
    });
  }

  clearFilters(): void {
    this.preset = 'last30';
    this.dateFrom = this.dateTo = this.department = this.brand = this.category = '';
    this.load();
  }

  switchTopView(view: 'units' | 'revenue'): void {
    if (this.topView() === view) return; // ← no hace nada si ya está activo
    this.topView.set(view);
    const d = this.data();
    if (d) this.buildBarProducts(d);
  }


  private destroyCharts(): void {
    Object.keys(this.charts).forEach(k => {
      this.charts[k]?.destroy();
      this.charts[k] = null;
    });
  }

  private buildCharts(d: AnalyticsData): void {
    this.buildLine(d);
    this.buildBarProducts(d);
    this.buildPieCategory(d);
    this.buildPieBrand(d);
    this.buildBarDept(d);
  }

  private chartOptions(yIsCOP = false): any {
    return {
      responsive: false,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#2a1a1f',
          titleColor: '#e87aaa',
          bodyColor: '#fff',
          padding: 12,
          cornerRadius: 8,
          callbacks: yIsCOP ? {
            label: (ctx: any) => ' ' + this.formatCOP(Number(ctx.raw))
          } : {},
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(192,73,122,0.06)', drawBorder: false },
          ticks: { color: '#9e7a88', font: { size: 11 } }
        },
        y: {
          grid: { color: 'rgba(192,73,122,0.06)', drawBorder: false },
          ticks: {
            color: '#9e7a88',
            font: { size: 11 },
            callback: yIsCOP
              ? (v: any) => '$' + Number(v).toLocaleString('es-CO')
              : undefined,
          }
        }
      }
    };
  }

  private getCanvas(ref: ElementRef<HTMLCanvasElement> | undefined): HTMLCanvasElement | null {
    if (!ref?.nativeElement) return null;
    const canvas = ref.nativeElement;
    canvas.style.width  = '100%';
    canvas.style.height = '100%';
    canvas.width = canvas.offsetParent?.clientWidth ?? canvas.parentElement?.clientWidth ?? 600;
    return canvas;
  }

  private buildLine(d: AnalyticsData): void {
    const container = this.lineChartRef?.nativeElement?.parentElement;
    if (!container) return;

    const canvas = this.lineChartRef.nativeElement;
    canvas.removeAttribute('width');
    canvas.removeAttribute('height');
    canvas.style.width  = '100%';
    canvas.style.height = '260px';
    canvas.width  = container.clientWidth;
    canvas.height = 260;

    if (this.charts['line']) { this.charts['line'].destroy(); this.charts['line'] = null; }

    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0,   'rgba(192, 73, 122, 0.35)');
    gradient.addColorStop(0.6, 'rgba(192, 73, 122, 0.08)');
    gradient.addColorStop(1,   'rgba(192, 73, 122, 0.00)');

    this.charts['line'] = new Chart(canvas, {
      type: 'line',
      data: {
        labels: d.daily.map(r => r.day),
        datasets: [{
          data: d.daily.map(r => r.revenue),
          borderColor: '#c0497a',
          backgroundColor: gradient,
          borderWidth: 2.5,
          pointRadius: 4,
          pointBackgroundColor: '#c0497a',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointHoverRadius: 7,
          pointHoverBackgroundColor: '#c0497a',
          pointHoverBorderColor: '#fff',
          pointHoverBorderWidth: 2,
          fill: true,
          tension: 0.4,
        }]
      },
      options: {
        ...this.chartOptions(true),
        responsive: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#2a1a1f',
            titleColor: '#e87aaa',
            bodyColor: '#fff',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              title: (items: any) => `📅 ${items[0].label}`,
              label: (ctx: any) => ` Ingresos: ${this.formatCOP(Number(ctx.raw))}`,
            }
          }
        },
      },
    });
  }

  private buildBarProducts(d: AnalyticsData): void {
    const container = this.barProductsRef?.nativeElement?.parentElement;
    if (!container) return;

    const canvas = this.barProductsRef.nativeElement;
    canvas.removeAttribute('width');
    canvas.removeAttribute('height');
    canvas.style.width  = '100%';
    canvas.style.height = '240px';
    canvas.width  = container.clientWidth;
    canvas.height = 240;

    if (this.charts['barProducts']) {
      this.charts['barProducts'].destroy();
      this.charts['barProducts'] = null;
    }

    const isUnits    = this.topView() === 'units';
    const source     = isUnits ? d.top_products : d.revenue_by_product;
    const dataValues = isUnits
      ? source.map((p: any) => p.units_sold)
      : source.map((p: any) => p.revenue);

    this.charts['barProducts'] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: source.map((p: any) => this.shortName(p.product_name)),
        datasets: [{
          data: dataValues,
          backgroundColor: '#c0497a' + 'cc',
          borderColor: '#c0497a',
          borderWidth: 1,
          borderRadius: 4,
          maxBarThickness: 50,
        }]
      },
      options: {
        ...this.chartOptions(!isUnits),
        responsive: false, // ← clave
      },
    });
  }

  private buildPieCategory(d: AnalyticsData): void {
    const el = this.pieCategoryRef?.nativeElement; if (!el) return;
    this.charts['pieCategory'] = new Chart(el, {
      type: 'doughnut',
      data: {
        labels: d.by_category.map(c => c.category),
        datasets: [{
          data: d.by_category.map(c => c.revenue),
          backgroundColor: this.PALETTE,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { font: { size: 11 }, color: '#9e7a88', boxWidth: 12 }
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => ' ' + this.formatCOP(Number(ctx.raw))
            }
          },
        },
        animation: {
          onComplete: function() {
            const chart = this as any;
            const ctx2  = chart.ctx;
            chart.data.datasets.forEach((dataset: any, i: number) => {
              const meta  = chart.getDatasetMeta(i);
              const total = dataset.data.reduce((a: number, b: number) => a + b, 0);
              meta.data.forEach((arc: any, index: number) => {
                const value = dataset.data[index];
                const pct   = total > 0 ? Math.round((value / total) * 100) : 0;
                if (pct < 5) return;
                const pos = arc.tooltipPosition();
                ctx2.save();
                ctx2.fillStyle    = '#fff';
                ctx2.font         = 'bold 12px sans-serif';
                ctx2.textAlign    = 'center';
                ctx2.textBaseline = 'middle';
                ctx2.fillText(pct + '%', pos.x, pos.y);
                ctx2.restore();
              });
            });
          }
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
        datasets: [{
          data: d.by_brand.map(b => b.revenue),
          backgroundColor: this.PALETTE,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { font: { size: 11 }, color: '#9e7a88', boxWidth: 12 }
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => ' ' + this.formatCOP(Number(ctx.raw))
            }
          },
        },
        animation: {
          onComplete: function() {
            const chart = this as any;
            const ctx2  = chart.ctx;
            chart.data.datasets.forEach((dataset: any, i: number) => {
              const meta  = chart.getDatasetMeta(i);
              const total = dataset.data.reduce((a: number, b: number) => a + b, 0);
              meta.data.forEach((arc: any, index: number) => {
                const value = dataset.data[index];
                const pct   = total > 0 ? Math.round((value / total) * 100) : 0;
                if (pct < 5) return;
                const pos = arc.tooltipPosition();
                ctx2.save();
                ctx2.fillStyle    = '#fff';
                ctx2.font         = 'bold 12px sans-serif';
                ctx2.textAlign    = 'center';
                ctx2.textBaseline = 'middle';
                ctx2.fillText(pct + '%', pos.x, pos.y);
                ctx2.restore();
              });
            });
          }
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
    return v.toLocaleString('es-CO', {
      style: 'currency', currency: 'COP', maximumFractionDigits: 0
    });
  }

  pctClass(v: number): string { return v >= 0 ? 'trend--up' : 'trend--down'; }
  pctIcon(v: number):  string { return v >= 0 ? '▲' : '▼'; }

  private shortName(name: string): string {
    return name.length > 18 ? name.slice(0, 16) + '…' : name;
  }
}