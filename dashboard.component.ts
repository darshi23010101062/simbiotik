import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeatherService } from '../../services/weather.service';
import { Subject, Observable, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  private searchSubject = new Subject<string>();
  weatherData$: Observable<any> = of(null);
  
  loading$: Observable<boolean>;
  error$: Observable<boolean>;
  currentCity: string = 'Bengaluru';

  constructor(private weatherService: WeatherService) {
    this.loading$ = this.weatherService.loading$;
    this.error$ = this.weatherService.error$;
  }

  ngOnInit(): void {
    this.getUserLocation();

    this.weatherData$ = this.searchSubject.pipe(
      debounceTime(500),                 
      distinctUntilChanged(),             
      switchMap((city: string) => {
        if (!city.trim()) return of(null);
        this.currentCity = city;
        return this.weatherService.getWeatherData(city).pipe(
          catchError(() => of(null))       
        );
      })
    );
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchSubject.next(input.value);
  }

  retryFetch(): void {
    this.searchSubject.next(this.currentCity);
  }

  private getUserLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.weatherData$ = this.weatherService.getWeatherDataByCoords(
            position.coords.latitude,
            position.coords.longitude
          );
        },
        () => {
          this.loadDefaultCity();
        }
      );
    } else {
      this.loadDefaultCity();
    }
  }

  private loadDefaultCity(): void {
    this.searchSubject.next(this.currentCity);
  }
}