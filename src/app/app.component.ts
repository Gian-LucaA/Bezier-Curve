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
import { pushIfNotExists } from './helper/arrayHelper';
import { ModeSwitcherComponent } from "./components/input/mode-switcher/mode-switcher.component";
import { ModeOption, modeOptions } from './models/modeOption.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, CommonModule, ModeSwitcherComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  @ViewChild('bg', { static: true }) bg!: ElementRef<HTMLElement>;

  private baseSpacing = 20;
  private baseDotSize = 2;

  title = 'cuv_bezier_praktikum';
  dots: Point[] = [];
  dotsOnCurve: Point[] = [];

  lines: Line[] = [];
  
  visualizationDot?: Point;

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

  showVisualisation(): void {
    this.visualizationDot = undefined;
    this.dotsOnCurve = [];
    this.showCurve();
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
    if (typeof this.save === 'function') {
      this.save();
    }
  }

  removeLastDot(confirmBefore = false): void {
    if (this.dots.length === 0) {
      return;
    }
    if (confirmBefore && !window.confirm('Letzten Punkt entfernen?')) {
      return;
    }
    this.dots.pop();
    this.lines = [];
    this.showCurve();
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

    this.bezierN(this.dots);

    this.save();
  }

  onClickPoint() {
    if(this.mode === 'remove' && this.dots.length > 0) {
      this.dots.pop();
      this.lines = [];
      this.save();
    }
  }

  private subdivide(points: Point[]): { left: Point[]; right: Point[] } {
    const layers: Point[][] = [];
    layers.push(points);

    while (layers[layers.length - 1].length > 1) {
      const prev = layers[layers.length - 1];
      const next: Point[] = [];

      for (let i = 0; i < prev.length - 1; i++) {
        next.push({
          id: '',
          x: (prev[i].x + prev[i + 1].x) / 2,
          y: (prev[i].y + prev[i + 1].y) / 2,
          depth: 0,
          color: 'blue',
        });
      }

      layers.push(next);
    }

    const left = layers.map((layer) => layer[0]);

    const right = layers.map((layer) => layer[layer.length - 1]);

    return { left, right };
  }

  private bezierN(points: Point[]): void {
    const p0 = points[0];
    const pN = points[points.length - 1];

    const newLine: Line = {
      x1: p0.x,
      y1: p0.y,
      x2: pN.x,
      y2: pN.y,
      length: Math.sqrt((pN.x - p0.x) ** 2 + (pN.y - p0.y) ** 2),
      color: 'blue',
    };

    pushIfNotExists(this.dotsOnCurve, p0);
    pushIfNotExists(this.dotsOnCurve, pN);

    if (newLine.length < 5) {
      this.lines.push(newLine);
    } else {
      const { left, right } = this.subdivide(points);

      this.bezierN(left);
      this.bezierN(right);
    }
  }
}
