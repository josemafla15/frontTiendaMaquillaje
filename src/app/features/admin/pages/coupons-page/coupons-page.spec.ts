import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CouponsPage } from './coupons-page';

describe('CouponsPage', () => {
  let component: CouponsPage;
  let fixture: ComponentFixture<CouponsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CouponsPage]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CouponsPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
