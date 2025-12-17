import { Injectable } from '@angular/core';
import { Curve } from '../models/curve.models';
import { Point } from '../models/point.model';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root',
})
export class CurveService {
  private currentCurveId: number = 0;
  private curves: Curve[] = [];
  private connectedPoints: Set<Point> = new Set();

  constructor(private toastService: ToastService) {}

  public disconnectPoints(point: Point): void {
    const curve = this.getCurveById(this.getCurveIdToPoint(point)!);

    if (!curve) return;
    curve.changePointReference(point);
    this.connectedPoints.delete(point);
    this.updateCurves();
  }

  public setTransitionC1(point: Point): void {
    const curve = this.getCurveById(this.getCurrentCurveId())!;
    const nextCurvePoint = curve.pointIsFirst(point)
      ? curve.getPoints()[1]
      : curve.getPoints()[curve.getPoints().length - 2];

    const dx = nextCurvePoint.x - point.x;

    const isVertical = dx === 0;

    let m = 0;
    let b = 0;

    if (!isVertical) {
      m = (nextCurvePoint.y - point.y) / dx;
      b = point.y - m * point.x;
    }

    const curveToModify = this.getCurveById(
      this.getCurveIdToPoint(point, curve.getId()!)!
    )!;
    const pointToModify = curveToModify.pointIsFirst(point)
      ? curveToModify.getPoints()[1]
      : curveToModify.getPoints()[curveToModify.getPoints().length - 2];

    const currentDistance = this.getPointDistance(point, pointToModify);

    if (isVertical) {
      const dir = Math.sign(nextCurvePoint.y - point.y) || 1;
      pointToModify.x = point.x;
      pointToModify.y = point.y - dir * currentDistance;
    } else {
      const dir = Math.sign(nextCurvePoint.x - point.x) || 1;

      const newX =
        point.x - dir * (currentDistance / Math.sqrt(1 + Math.pow(m, 2)));
      const newY = m * newX + b;

      pointToModify.x = newX;
      pointToModify.y = newY;
    }

    this.updateCurves();
  }

  public setTransitionC2(point: Point): void {
    const curve = this.getCurveById(this.getCurrentCurveId())!;
    const nextCurvePoint = curve.pointIsFirst(point)
      ? curve.getPoints()[1]
      : curve.getPoints()[curve.getPoints().length - 2];

    const dx = nextCurvePoint.x - point.x;

    const isVertical = dx === 0;

    let m = 0;
    let b = 0;

    if (!isVertical) {
      m = (nextCurvePoint.y - point.y) / dx;
      b = point.y - m * point.x;
    }

    const curveToModify = this.getCurveById(
      this.getCurveIdToPoint(point, curve.getId()!)!
    )!;
    const pointToModify = curveToModify.pointIsFirst(point)
      ? curveToModify.getPoints()[1]
      : curveToModify.getPoints()[curveToModify.getPoints().length - 2];

    const currentDistance = this.getPointDistance(point, nextCurvePoint);

    if (isVertical) {
      const dir = Math.sign(nextCurvePoint.y - point.y) || 1;
      pointToModify.x = point.x;
      pointToModify.y = point.y - dir * currentDistance;
    } else {
      const dir = Math.sign(nextCurvePoint.x - point.x) || 1;

      const newX =
        point.x - dir * (currentDistance / Math.sqrt(1 + Math.pow(m, 2)));
      const newY = m * newX + b;

      pointToModify.x = newX;
      pointToModify.y = newY;
    }

    this.updateCurves();
  }

  public removePoint(point: Point, curveId: number): void {
    if (this.connectedPoints.has(point)) {
      console.log(curveId);
      const connectedCurves = this.getConnectedCurvesByCurveId(curveId);
      connectedCurves.forEach((curve, _) => {
        curve.removePoint(point);
      });
      this.getCurveById(curveId)?.removePoint(point);
      this.connectedPoints.delete(point);
    } else {
      this.getCurveById(curveId)?.removePoint(point);
    }
  }

  public getConnectedCurvesByCurveId(id: number): Map<Point, Curve> {
    const result: Map<Point, Curve> = new Map();

    const connectedPointsForCurve = this.getConnectedPointsByCurveId(id);
    connectedPointsForCurve.forEach((point) => {
      result.set(point, this.getCurveById(this.getCurveIdToPoint(point, id)!)!);
    });

    return result;
  }

  public connectPoints(point1: Point, point2: Point): void {
    this.connectedPoints.add(point2);
    this.getCurveById(this.getCurveIdToPoint(point1)!)!.connectTo(
      point1,
      point2
    );
  }

  public getConnectedPointsByCurveId(id: number): Point[] {
    const result: Point[] = [];
    const curve = this.getCurveById(id);
    if (!curve) return result;

    curve.getPoints().forEach((point) => {
      if (this.connectedPoints.has(point)) {
        result.push(point);
      }
    });

    return result;
  }

  public updateCurves(): void {
    this.updatePointHighlighting();
    this.curves.forEach((curve) => {
      curve.updateCurve();
    });
  }

  public tryConnectCurve(point: Point): void {
    const curveIdForPoint = this.getCurveIdToPoint(point);

    if (
      this.getCurveById(curveIdForPoint!)?.pointIsFirst(point) ||
      this.getCurveById(curveIdForPoint!)?.pointIsLast(point)
    ) {
      for (let i = 0; i < this.curves.length; i++) {
        if (this.curves[i].getId() === curveIdForPoint) {
          continue;
        }
        if (
          this.curves[i].getLastPoint()?.x === point.x &&
          this.curves[i].getLastPoint()?.y === point.y
        ) {
          this.connectPoints(this.curves[i].getLastPoint()!, point);
          break;
        } else if (
          this.curves[i].getFirstPoint()?.x === point.x &&
          this.curves[i].getFirstPoint()?.y === point.y
        ) {
          this.connectPoints(this.curves[i].getFirstPoint()!, point);
          break;
        }
      }
    }
  }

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
          curve.addPointByPoint(pointData);
        });
        return curve;
      });
    }
    if (this.curves.length === 0) {
      this.addCurve();
    }
    this.updatePointHighlighting();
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
      this.toastService.show(
        'Es muss mindestens eine Kurve existieren.',
        'warning',
        3000
      );
      return;
    }
    this.getCurveById(id)
      ?.getPoints()
      .forEach((point) => {
        if (this.connectedPoints.has(point)) {
          this.connectedPoints.delete(point);
        }
      });
    this.curves = this.curves.filter((curve) => curve.getId() !== id);

    this.curves.forEach((curve, index) => {
      curve.setId(index);
    });

    if (this.currentCurveId >= this.curves.length) {
      this.currentCurveId = this.curves.length - 1;
    }
    this.updatePointHighlighting();
    this.save();
    this.toastService.show('Kurve wurde gelöscht', 'success', 3000);
  }

  public getCurves(): Curve[] {
    return this.curves;
  }

  public setCurrentCurveId(id: number): void {
    const newCurrentCuvre = this.getCurveById(id);
    if (!newCurrentCuvre) return;
    this.currentCurveId = id;
    this.updatePointHighlighting();
    newCurrentCuvre.clearVisualization();
  }

  public getCurrentCurveId(): number {
    return this.currentCurveId;
  }

  public getCurvesLength(): number {
    return this.curves.length;
  }

  public getCurveIdToPoint(point: Point, ...args: number[]): number | null {
    for (let curve of this.curves) {
      if (curve.getPoints().includes(point)) {
        if (args.length > 0) {
          if (curve.getId() === args[0]) {
            continue;
          }
        }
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

  public getPointById(
    pointId: string,
    curveId = this.getCurrentCurveId()
  ): Point | undefined {
    const curve = this.getCurveById(curveId);
    if (!curve) return undefined;
    return curve.getPoints().find((p) => p.id === pointId);
  }

  private getPointDistance(p1: Point, p2: Point): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }

  private updatePointHighlighting(): void {
    this.curves.forEach((curve) => {
      const isActive = curve.getId() === this.currentCurveId;
      curve.getPoints().forEach((point) => {
        point.color = isActive ? 'red' : 'lightgrey';
      });
    });
  }
}
