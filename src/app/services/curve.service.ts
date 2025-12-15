import { Injectable } from '@angular/core';
import { Curve } from '../models/curve.models';
import { Point } from '../models/point.model';

@Injectable({
  providedIn: 'root',
})
export class CurveService {
  private currentCurveId: number = 0;
  private curves: Curve[] = [];

  constructor() {}

  public save(): void {
    const data = JSON.stringify(this.curves);
    localStorage.setItem('curves', data);
  }

  public load(): void {
    const data = localStorage.getItem('curves');
    if (data) {
      const parsedCurves = JSON.parse(data);
      this.curves = parsedCurves.map((curveData: any) => {
        const curve = new Curve(curveData['id']);
        curveData['points'].forEach((pointData: any) => {
          curve.addPoint(pointData);
        });
        return curve;
      });
    }
    if (this.curves.length === 0) {
      this.addCurve();
    }
  }

  public addCurve(): Curve {
    const curve = new Curve(this.curves.length);
    this.curves.push(curve);
    this.setCurrentCurveId(curve.getId()!);
    return curve;
  }

  public getCurveById(id: number): Curve | undefined {
    return this.curves.find((curve) => curve.getId() === id);
  }

  public removeCurveById(id: number): void {
    if (this.curves.length <= 1) {
      alert('At least one curve must exist.');
      return;
    }
    this.curves = this.curves.filter((curve) => curve.getId() !== id);

    this.curves.forEach((curve, index) => {
      curve.setId(index);
    });

    if (this.currentCurveId >= this.curves.length) {
      this.currentCurveId = this.curves.length - 1;
    }
    this.save();
  }

  public getCurves(): Curve[] {
    return this.curves;
  }

  public setCurrentCurveId(id: number): void {
    const newCurrentCuvre = this.getCurveById(id);
    if (!newCurrentCuvre) return;

    this.getCurveById(this.currentCurveId)?.getPoints().forEach(point => {
      point.color = 'lightgrey';
    });

    newCurrentCuvre.getPoints().forEach(point => {
      point.color = 'red';
    });

    newCurrentCuvre.clearVisualization();
    this.currentCurveId = id;
  }

  public getCurrentCurveId(): number {
    return this.currentCurveId;
  }

  public getCurvesLength(): number {
    return this.curves.length;
  }

  public getCurveIdToPoint(point: Point): number | null {
    for (let curve of this.curves) {
      if (curve.getPoints().includes(point)) {
        return curve.getId()!;
      }
    }
    return null;
  }

  public updateCuvePoition(id: number, deltaX: number, deltaY: number): void {
    const curve = this.getCurveById(id);
    if (!curve) return;
    
    curve.getPoints().forEach((point) => {
      point.x = deltaX;
      point.y = deltaY;
    });
  }

  public getPointById(pointId: string, curveId = this.getCurrentCurveId()): Point | undefined {
    const curve = this.getCurveById(curveId);
    if (!curve) return undefined;
    return curve.getPoints().find((p) => p.id === pointId);
  }
}
