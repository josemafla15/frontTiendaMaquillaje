import { Pipe, PipeTransform } from '@angular/core';
import { Variant } from '../models/catalog.models';

@Pipe({
  name: 'someOnSale',
  standalone: true
})
export class SomeOnSalePipe implements PipeTransform {
  transform(variants: Variant[]): boolean {
    return variants.some(v => v.sale_price !== null);
  }
}