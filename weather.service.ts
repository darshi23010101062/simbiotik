import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, delay, map, tap } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private apiKey = 'OPENWEATHERMAP_API_KEY'; 
  private baseUrl = 'https://api.openweathermap.org/data/2.5';

  private loadingSubject = new BehaviorSubject<boolean>(false);
  loading$ = this.loadingSubject.asObservable();

  private errorSubject = new BehaviorSubject<boolean>(false);
  error$ = this.errorSubject.asObservable();

  constructor(private http: HttpClient) {}

  getWeatherData(city: string): Observable<any> {
    this.loadingSubject.next(true);
    this.errorSubject.next(false);

    return this.http.get(`${this.baseUrl}/forecast?q=${city}&units=metric&appid=${this.apiKey}`).pipe(
      catchError(err => {
        this.errorSubject.next(true);
        this.loadingSubject.next(false);
        return throwError(() => new Error(err));
      }),
      tap(() => this.loadingSubject.next(false)),
      map((data: any) => this.transformWeatherData(data))
    );
  }

  getWeatherDataByCoords(lat: number, lon: number): Observable<any> {
    this.loadingSubject.next(true);
    this.errorSubject.next(false);

    return this.http.get(`${this.baseUrl}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${this.apiKey}`).pipe(
      catchError(err => {
        this.errorSubject.next(true);
        this.loadingSubject.next(false);
        return throwError(() => new Error(err));
      }),
      tap(() => this.loadingSubject.next(false)),
      map((data: any) => this.transformWeatherData(data))
    );
  }

  private transformWeatherData(data: any) {
    const list = data.list;
    
    const dailyData: { [key: string]: any[] } = {};
    list.forEach((item: any) => {
      const date = item.dt_txt.split(' ')[0];
      if (!dailyData[date]) dailyData[date] = [];
      dailyData[date].push(item);
    });

    const dates = Object.keys(dailyData);
    
    const current = list[0];

    const timeline = dates.map(date => {
      const dayItems = dailyData[date];
      const temps = dayItems.map(i => i.main.temp);
      return {
        date,
        temp: temps[0], 
        minTemp: Math.min(...temps),
        maxTemp: Math.max(...temps),
        weather: dayItems[0].weather[0]
      };
    });

    const upcoming4Days = dates.slice(1, 5); 
    let totalTemp = 0;
    let count = 0;
    
    upcoming4Days.forEach(date => {
      dailyData[date].forEach(item => {
        totalTemp += item.main.temp;
        count++;
      });
    });

    const fourDayAverage = count > 0 ? (totalTemp / count).toFixed(1) : 'N/A';

    return {
      city: data.city.name,
      currentTemp: current.main.temp,
      currentWeather: current.weather[0],
      humidity: current.main.humidity,
      windSpeed: current.wind.speed,
      timeline: timeline.slice(0, 7), 
    };
  }
}