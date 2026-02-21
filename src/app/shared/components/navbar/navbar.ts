import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss'
})
export class NavbarComponent {

  totalCartItems = computed(() => this.cartService.totalItems());
  totalWishlistItems = computed(() => this.wishlistService.totalItems());

  constructor(
    private cartService: CartService,
    private wishlistService: WishlistService
  ) {}
}