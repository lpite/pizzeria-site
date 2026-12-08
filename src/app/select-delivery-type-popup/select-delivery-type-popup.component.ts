import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { Observable, retry } from 'rxjs';
import { SelectOrderTypePopupService } from './select-delivery-type-popup.component.service';
import { Pizzeria } from '../types/Pizzeria';
import { HttpClient } from '@angular/common/http';
import { PopUpService } from '../select-city-popup/select-city-popup.service';
import { City } from '../types/City';

@Component({
  standalone: false,
  selector: 'app-select-delivery-type-popup',
  templateUrl: './select-delivery-type-popup.component.html',
  styleUrls: ['./select-delivery-type-popup.component.scss'],
})
export class SelectDeliveryTypePopupComponent implements OnInit {
  display$!: Observable<boolean>;
  pizzerias: Pizzeria[] = [];
  selectedPizzeria$!: Observable<Pizzeria>;
  selectedCity!: City;

  constructor(
    private popupService: SelectOrderTypePopupService,
    private selectCityPopupService: PopUpService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.display$ = this.popupService.watch();
    this.selectedPizzeria$ = this.popupService.getSelectedPizzeria();
    this.selectCityPopupService.getSelectedCity().subscribe((city) => {
      this.selectedCity = city;
      if (!city?.id) {
        this.pizzerias = [];
        this.cdr.markForCheck();
        return;
      }
      this.http
        .get<Pizzeria[]>(`/api/pizzeria/?cityId=${city.id}`)
        .subscribe({
          next: (pizzerias) => {
            this.pizzerias = pizzerias;
            this.cdr.markForCheck();
          },
        });
    });
  }

  chooseCityFirst(): void {
    this.popupService.close();
    this.selectCityPopupService.open();
  }

  setPizzeria(pizzeria: Pizzeria) {
    this.popupService.selectPizzeria(pizzeria);
  }

  closePopUp() {
    this.popupService.close();
  }
}
