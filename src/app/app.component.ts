import {
  Component,
  ViewChild,
  ElementRef,
  Renderer2,
  OnInit,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { Point } from './models/point.model';
import { CommonModule } from '@angular/common';
import { Line } from './models/line.model';
import { ModeSwitcherComponent } from './components/input/mode-switcher/mode-switcher.component';
import { ModeOption, modeOptions } from './models/modeOption.model';
import { InputSliderComponent } from './components/input/input-slider/input-slider.component';
import { bezierN } from './helper/bezierHelper';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    SidebarComponent,
    CommonModule,
    ModeSwitcherComponent,
    InputSliderComponent,
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  @ViewChild('bg', { static: true }) bg!: ElementRef<HTMLElement>;

  private baseSpacing = 20;
  private baseDotSize = 2;

  title = 'Bezier Curve Drawer';
  dots: Point[] = [];
  dotsOnCurve: Point[] = [];

  lines: Line[] = [];

  visualizationDot?: Point;
  visualizationT: number = 0.5;

  visualizationLines: Line[] = [];
  visualizationPoints: Point[] = [];

  modes: ModeOption[] = modeOptions;
  mode: string = modeOptions[0].id;

  scale = 1;

  constructor(private renderer: Renderer2) {}

  ngOnInit() {
    this.setScale(1);
    const raw = localStorage.getItem('dots');
    if (raw) this.dots = JSON.parse(raw);
    if (this.dots && this.dots.length) {
      this.dots = this.dots.map((d) => ({
        ...d,
        x: this.snapToGrid(d.x),
        y: this.snapToGrid(d.y),
      }));
      this.save();
    }
  }

  setScale(scale: number) {
    const clamped = Math.max(0.1, Math.min(scale, 10));
    this.scale = clamped;

    const spacing = Math.max(1, Math.round(this.baseSpacing * this.scale));
    const dotSize = Math.max(1, Math.round(this.baseDotSize * this.scale));
    const spacingPx = `${spacing}px`;
    const dotSizePx = `${dotSize}px`;

    const bgEl = this.bg.nativeElement;
    this.renderer.setStyle(bgEl, '--dot-spacing', spacingPx);
    this.renderer.setStyle(bgEl, '--dot-size', dotSizePx);

    this.renderer.setStyle(
      bgEl,
      'background-size',
      `${spacing}px ${spacing}px`
    );
    this.renderer.setStyle(
      bgEl,
      'background-position',
      `${spacing / 2}px ${spacing / 2}px`
    );
    this.renderer.setStyle(
      bgEl,
      'background-image',
      `radial-gradient(var(--dot-color) ${dotSizePx}, transparent calc(${dotSizePx} + 1px))`
    );
  }

  save() {
    localStorage.setItem('dots', JSON.stringify(this.dots));
  }

  private svgPoint(event: MouseEvent): { x: number; y: number } {
    const svg = event.currentTarget as unknown as SVGSVGElement;
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const ctm = svg.getScreenCTM();
    const svgP = pt.matrixTransform(ctm!.inverse());
    return { x: svgP.x, y: svgP.y };
  }

  onOverlayClick(event: MouseEvent) {
    if (this.mode == 'add') this.addDotToPosition(event);
    if (this.mode == 'visualisation') this.addDotToLine(event);
  }

  private addDotToPosition(event: MouseEvent): void {
    const p = this.svgPoint(event);

    const logicalX = p.x / this.scale;
    const logicalY = p.y / this.scale;

    const snappedX = this.snapToGrid(logicalX);
    const snappedY = this.snapToGrid(logicalY);

    const d: Point = {
      id: `P${this.dots.length}`,
      x: snappedX,
      y: snappedY,
      depth: 0,
      color: 'red',
    };

    this.dots.push(d);

    if (this.lines.length > 0) {
      this.lines = [];
      this.showCurve();
    }
    if (this.visualizationLines.length > 0) {
      this.visualizationLines = [];
      this.visualizationPoints = [];
      this.visualizationDot = undefined;
    }

    this.save();
  }

  private addDotToLine(event: MouseEvent): void {
    const p = this.svgPoint(event);

    const logicalX = p.x / this.scale;
    const logicalY = p.y / this.scale;

    if (this.lines.length === 0) {
      console.warn('No lines available to add a dot to.');
      return;
    }

    let minDistance = Infinity;
    let closestDot: Point | null = null;

    for (const dot of this.dotsOnCurve) {
      const distance = Math.sqrt(
        (dot.x - logicalX) ** 2 + (dot.y - logicalY) ** 2
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestDot = dot;
      }
    }

    if (closestDot && minDistance < 10) {
      this.visualizationDot = closestDot;

      this.save();
    } else {
      console.warn('No line close enough to add a dot to.');
    }
  }

  showVisualization(): void {
    if (this.lines.length === 0) {
      this.showCurve();
    }
    this.visualizationLines = [];
    this.visualizationPoints = [];

    let pointsPerRound: Point[][] = [];

    while (
      pointsPerRound.length == 0 ||
      pointsPerRound[pointsPerRound.length - 1].length !== 1
    ) {
      let currentPoints: Point[] = [];
      if (pointsPerRound.length == 0) {
        for (let i = 0; i < this.dots.length - 1; i++) {
          let point: Point = {
            id: `V${i}`,
            x:
              (1 - this.visualizationT) * this.dots[i].x +
              this.visualizationT * this.dots[i + 1].x,
            y:
              (1 - this.visualizationT) * this.dots[i].y +
              this.visualizationT * this.dots[i + 1].y,
            depth: 0,
            color: this.colorFromDepth(pointsPerRound.length),
          };
          currentPoints.push(point);
          this.visualizationPoints.push(point);
        }
      } else {
        for (
          let i = 0;
          i < pointsPerRound[pointsPerRound.length - 1].length - 1;
          i++
        ) {
          let point: Point = {
            id: `V${i}`,
            x:
              (1 - this.visualizationT) *
                pointsPerRound[pointsPerRound.length - 1][i].x +
              this.visualizationT *
                pointsPerRound[pointsPerRound.length - 1][i + 1].x,
            y:
              (1 - this.visualizationT) *
                pointsPerRound[pointsPerRound.length - 1][i].y +
              this.visualizationT *
                pointsPerRound[pointsPerRound.length - 1][i + 1].y,
            depth: 0,
            color: this.colorFromDepth(pointsPerRound.length),
          };
          currentPoints.push(point);
          this.visualizationPoints.push(point);
        }
      }
      pointsPerRound.push(currentPoints);
    }

    console.log(pointsPerRound);
    this.connectPointsPerRound(pointsPerRound);
    this.visualizationDot = pointsPerRound[pointsPerRound.length - 1][0];
    this.save();
  }

  private connectPointsPerRound(pointsPerRound: Point[][]): void {
    let colorIndex = 0;
    for (let round of pointsPerRound) {
      colorIndex++;
      for (let i = 0; i < round.length - 1; i++) {
        const p1 = round[i];
        const p2 = round[i + 1];

        this.visualizationLines.push({
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          length: Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2),
          color: this.colorFromDepth(colorIndex),
        });
      }
    }
  }

  private snapToGrid(value: number): number {
    const n = this.baseSpacing;
    return Math.round(value / n) * n;
  }

  clearDots(confirmBefore = false): void {
    if (confirmBefore && !window.confirm('Alle Punkte löschen?')) {
      return;
    }
    this.dots = [];
    this.lines = [];
    this.dotsOnCurve = [];
    this.visualizationPoints = [];
    this.visualizationLines = [];
    this.visualizationDot = undefined;
    this.mode = 'add';
    if (typeof this.save === 'function') {
      this.save();
    }
  }

  showCurve(): void {
    this.lines = [];

    for (let i = 0; i < this.dots.length - 1; i++) {
      const p1 = this.dots[i];
      const p2 = this.dots[i + 1];

      this.lines.push({
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        length: Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2),
        color: 'black',
      });
    }

    bezierN(this.dots, this.dotsOnCurve, this.lines);

    this.save();
  }

  onClickPoint(dot: Point): void {
    if (this.mode !== 'remove') return;

    this.dots = this.dots.filter((d) => d !== dot);

    if (this.lines.length > 0) {
      this.lines = [];
      this.showCurve();
    }

    this.visualizationPoints = [];
    this.visualizationLines = [];
    this.visualizationDot = undefined;

    this.save();
  }

  private colorFromDepth(i: number): string {
    const hue = (i * 40) % 360;
    return `hsl(${hue}, 80%, 50%)`;
  }
}
