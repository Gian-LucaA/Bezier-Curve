import { CurveService } from '../services/curve.service';
import { Line } from './line.model';
import { curveModeOptions } from './modeOption.model';
import { Point } from './point.model';

export class Curve {
  private id: number = 0;

  private points: Point[] = [];
  private lines: Line[] = [];

  private visualizationPoint: Point | null = null;
  private visualizationLines: Line[] = [];
  private visualizationPoints: Point[][] = [];
  private visualizationT: number = 0.5;

  public color: string = this.colorFromId(this.id);

  public curveMode: string = curveModeOptions[0].id;
  public terminationNumber: number = 5;

  constructor(id: number) {
    this.id = id;
    this.color = this.colorFromId(id);
  }

  public setTerminationNumber(terminationNumber: number): void {
    if (curveModeOptions[1].id === this.curveMode && terminationNumber > 10) {
      this.terminationNumber = 10;
    } else {
      this.terminationNumber = terminationNumber;
    }
  }

  private colorFromId(id: number): string {
    const goldenRatio = 0.618033988749895;
    const hue = (id * goldenRatio * 360) % 360;
    return `hsl(${hue}, 70%, 50%)`;
  }

  public connectTo(oldPoint: Point, newPoint: Point): void {
    for (let i = 0; i < this.points.length; i++) {
      if (this.points[i] === oldPoint) {
        this.points[i] = newPoint;
      }
    }
  }

  public pointIsFirst(point: Point): boolean {
    if (this.points.length === 0) {
      return false;
    }
    return this.points[0] === point;
  }

  public pointIsLast(point: Point): boolean {
    if (this.points.length === 0) {
      return false;
    }
    return this.points[this.points.length - 1] === point;
  }

  public getLastPoint(): Point | null {
    if (this.points.length === 0) {
      return null;
    }
    return this.points[this.points.length - 1];
  }

  public getFirstPoint(): Point | null {
    if (this.points.length === 0) {
      return null;
    }
    return this.points[0];
  }

  public generateCurve(): void {
    this.lines = [];

    for (let i = 0; i < this.points.length - 1; i++) {
      const p1 = this.points[i];
      const p2 = this.points[i + 1];

      this.lines.push({
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        length: Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2),
        color: 'black',
        stroke_dasharray: '8',
      });
    }

    this.recursiveDeCasteljau(this.points, this.terminationNumber);
  }

  public generateVisualization(): void {
    if (this.curveMode != curveModeOptions[0].id) {
      this.curveMode = curveModeOptions[0].id;
      this.updateCurve();
    }
    if (this.points.length < 2) {
      this.clearVisualization();
      return;
    }
    if (this.lines.length <= 0) {
      this.generateCurve();
    }
    this.visualizationPoints = [];
    this.visualizationLines = [];
    this.generateVisualizationPoints();

    // generate lines
    for (let i = 0; i < this.visualizationPoints.length - 1; i++) {
      const currentLevel = this.visualizationPoints[i];

      for (let j = 0; j < currentLevel.length - 1; j++) {
        const p1 = currentLevel[j];
        const p2 = currentLevel[j + 1];

        this.visualizationLines.push({
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          length: Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2),
          color: this.colorFromDepth(i),
          stroke_dasharray: '2',
        });
      }
    }

    // final point
    const lastLevel =
      this.visualizationPoints[this.visualizationPoints.length - 1];
    if (lastLevel.length === 1) {
      this.visualizationPoint = lastLevel[0];
    } else {
      this.visualizationPoint = null;
    }
  }

  public updateCurve() {
    if (this.lines.length > 0) {
      this.generateCurve();
    }
    if (this.visualizationPoints.length > 0) {
      this.generateVisualization();
    }
  }

  private generateVisualizationPoints(): void {
    let depthPoints: Point[][] = [];
    do {
      let currentLevelPoints: Point[] = [];
      for (
        let i = 0;
        i <
        (depthPoints.length === 0
          ? this.points.length
          : depthPoints[depthPoints.length - 1].length) -
          1;
        i++
      ) {
        const p1 =
          depthPoints.length === 0
            ? this.points[i]
            : depthPoints[depthPoints.length - 1][i];
        const p2 =
          depthPoints.length === 0
            ? this.points[i + 1]
            : depthPoints[depthPoints.length - 1][i + 1];

        const newPoint: Point = {
          x: (1 - this.visualizationT) * p1.x + this.visualizationT * p2.x,
          y: (1 - this.visualizationT) * p1.y + this.visualizationT * p2.y,
          id: 'v-' + depthPoints.length + '-' + i,
          color: 'green',
        };
        currentLevelPoints.push(newPoint);
      }
      depthPoints.push(currentLevelPoints);
    } while (depthPoints[depthPoints.length - 1].length > 1);
    this.visualizationPoints = depthPoints;
  }

  private recursiveDeCasteljau(
    points: Point[],
    terminationNumber: number
  ): void {
    const len = Math.sqrt(
      (points[points.length - 1].x - points[0].x) ** 2 +
        (points[points.length - 1].y - points[0].y) ** 2
    );

    // Abbruchkriterum
    switch (this.curveMode) {
      case curveModeOptions[0].id: // length
        if (len <= terminationNumber || points.length <= 2) {
          this.lines.push({
            x1: points[0].x,
            y1: points[0].y,
            x2: points[points.length - 1].x,
            y2: points[points.length - 1].y,
            length: len,
            color: this.color,
            stroke_dasharray: '0',
          });
          return;
        }
        break;
      case curveModeOptions[1].id: // depth
        if (terminationNumber == 0) {
          this.lines.push({
            x1: points[0].x,
            y1: points[0].y,
            x2: points[points.length - 1].x,
            y2: points[points.length - 1].y,
            length: len,
            color: this.color,
            stroke_dasharray: '0',
          });
          return;
        }
        break;
      default: // default termination criterion is length
        if (len <= terminationNumber || points.length <= 2) {
          this.lines.push({
            x1: points[0].x,
            y1: points[0].y,
            x2: points[points.length - 1].x,
            y2: points[points.length - 1].y,
            length: len,
            color: this.color,
            stroke_dasharray: '0',
          });
          return;
        }
        break;
    }

    // Punkte berechnen
    let depthPoints: Point[][] = [];
    depthPoints.push(points);
    do {
      let currentLevelPoints: Point[] = [];
      for (let i = 0; i < depthPoints[depthPoints.length - 1].length - 1; i++) {
        const p1 = depthPoints[depthPoints.length - 1][i];
        const p2 = depthPoints[depthPoints.length - 1][i + 1];

        const newPoint: Point = {
          x: p1.x + (p2.x - p1.x) * 0.5,
          y: p1.y + (p2.y - p1.y) * 0.5,
          id: 'v-' + depthPoints.length + '-' + i,
          color: 'green',
        };
        currentLevelPoints.push(newPoint);
      }
      depthPoints.push(currentLevelPoints);
    } while (depthPoints[depthPoints.length - 1].length > 1);

    // rekursive Aufrufe
    const { left, right } = this.subdividePoints(depthPoints);

    switch (this.curveMode) {
      case curveModeOptions[0].id: // length
        this.recursiveDeCasteljau(left, terminationNumber);
        this.recursiveDeCasteljau(right, terminationNumber);
        break;
      case curveModeOptions[1].id: // depth
        this.recursiveDeCasteljau(left, terminationNumber - 1);
        this.recursiveDeCasteljau(right, terminationNumber - 1);
        break;
      default: // default termination criterion is length
        this.recursiveDeCasteljau(left, terminationNumber);
        this.recursiveDeCasteljau(right, terminationNumber);
        break;
    }
  }

  private subdividePoints(points: Point[][]): {
    left: Point[];
    right: Point[];
  } {
    let left: Point[] = points.map((layer) => layer[0]);
    let right: Point[] = points.map((layer) => layer[layer.length - 1]);

    return { left: left, right: right };
  }

  private colorFromDepth(i: number): string {
    const hue = (i * 30 * (Math.PI / 3)) % 360;
    return `hsl(${hue}, 80%, 50%)`;
  }

  public getId(): number | undefined {
    return this.id;
  }

  public setId(index: number) {
    this.id = index;
  }

  public addPointByPoint(point: Point): void {
    this.points.push(point);
  }

  public addPointByCoordinates(
    x: number,
    y: number,
    color: string,
    curveService: CurveService
  ): void {
    if (
      curveService
        .getConnectedPointsByCurveId(this.id)
        .includes(this.getLastPoint()!) &&
      curveService
        .getConnectedPointsByCurveId(this.id)
        .includes(this.getFirstPoint()!)
    ) {
      throw new Error(
        'Punkt konnte nicht hinzugefüget werden, da die Kurve geschlossen ist.'
      );
    }

    if (
      curveService
        .getConnectedPointsByCurveId(this.id)
        .includes(this.getLastPoint()!)
    ) {
      this.points = [
        {
          x: x,
          y: y,
          id:
            'P' +
            (this.points.length > 0
              ? parseInt(this.points[0].id.slice(1)) - 1
              : 0),
          color: color,
        },
        ...this.points,
      ];
    } else {
      this.points.push({
        x: x,
        y: y,
        id:
          'P' +
          (this.points.length > 0
            ? parseInt(this.points[this.points.length - 1].id.slice(1)) + 1
            : 0),
        color: color,
      });
    }
  }

  public setPoint(index: number, point: Point): void {
    if (index >= 0 && index < this.points.length) {
      this.points[index] = point;
    }
  }

  public changePointReference(oldPoint: Point): void {
    for (let i = 0; i < this.points.length; i++) {
      if (this.points[i] === oldPoint) {
        this.points[i] = { ...oldPoint };
        if (this.pointIsLast(this.points[i])) {
          this.points[i].id =
            'P' + (parseInt(this.points[i - 1].id.slice(1)) + 1);
        } else if (this.pointIsFirst(this.points[i])) {
          this.points[i].id =
            'P' + (parseInt(this.points[i + 1].id.slice(1)) - 1);
        }
        break;
      }
    }
  }

  public removePoint(point: Point): void {
    this.points = this.points.filter((p) => p !== point);
  }

  public getPoints(): Point[] {
    return this.points;
  }

  public setPoints(points: Point[]): void {
    this.points = points;
  }

  public setVisualizationT(t: number): void {
    this.visualizationT = t;
    this.generateVisualization();
  }

  public getVisualizationT(): number {
    return this.visualizationT;
  }

  public getLines(): Line[] {
    return this.lines;
  }

  public getVisualizationLines(): Line[] {
    return this.visualizationLines;
  }

  public getVisualizationPoint(): Point | null {
    return this.visualizationPoint;
  }

  public getVisualizationPoints(): Point[] {
    let visualizationPoints: Point[] = [];
    this.visualizationPoints.forEach((level, index) => {
      level.forEach((p) => {
        p.color = this.colorFromDepth(index);
        visualizationPoints.push(p);
      });
    });
    return visualizationPoints;
  }

  public clear(): void {
    this.points = [];
    this.lines = [];
    this.visualizationPoints = [];
    this.visualizationLines = [];
    this.visualizationT = 0.5;
    this.visualizationPoint = null;
  }

  public clearCurve() {
    this.lines = [];
    this.visualizationPoints = [];
    this.visualizationLines = [];
  }

  public clearVisualization() {
    this.visualizationPoints = [];
    this.visualizationLines = [];
    this.visualizationPoint = null;
  }
}
