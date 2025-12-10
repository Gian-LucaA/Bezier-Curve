import { Injectable } from '@angular/core';
import { Line } from '../models/line.model';
import { Point } from '../models/point.model';

@Injectable({
  providedIn: 'root',
})
export class CurveService {
  private points: Point[] = [];
  private lines: Line[] = [];

  private visualizationPoints: Point[] = [];
  private visualizationLines: Line[] = [];
  private visualizationT: number = 0.5;

  constructor() {}

  addPoint(point: Point): void {
    this.points.push(point);
  }

  removePoint(point: Point): void {
    this.points = this.points.filter((p) => p !== point);
  }
}
