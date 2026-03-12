import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RevenuePage } from './revenue-page';

describe('RevenuePage', () => {
  let component: RevenuePage;
  let fixture: ComponentFixture<RevenuePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RevenuePage]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RevenuePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
