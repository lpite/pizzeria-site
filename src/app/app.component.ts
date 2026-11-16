import { Component, OnInit } from '@angular/core';
import { PopUpService } from './select-city-popup/select-city-popup.service';
import { cityValidator } from './types/City';
import { AuthService } from './auth/auth.service';

@Component({
  standalone: false,
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  constructor(
    private selectCityPopupService: PopUpService,
    private authService: AuthService
  ) {}
  ngOnInit(): void {
    try {
      const raw = localStorage.getItem('city');
      if (raw) {
        const savedCity = cityValidator.parse(JSON.parse(raw));
        if (savedCity) {
          this.selectCityPopupService.selectCity(savedCity);
        }
      }
    } catch {
      // ignore invalid stored city
    }
    void this.authService.ensureAnonymousSession();
  }
}
