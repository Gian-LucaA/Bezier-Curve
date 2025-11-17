import {
  Component,
  ViewChild,
  ElementRef,
  Renderer2,
  OnInit,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { Dot } from './models/dot.model';
import { NgForOf } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, NgForOf],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  @ViewChild('bg', { static: true }) bg!: ElementRef<HTMLElement>;

  private baseSpacing = 20;
  private baseDotSize = 2;

  title = 'cuv_bezier_praktikum';
  dots: Dot[] = [];
  mode: 'add' | 'remove' = 'add';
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
    if (this.mode !== 'add') return;
    const p = this.svgPoint(event);

    const logicalX = p.x / this.scale;
    const logicalY = p.y / this.scale;

    const snappedX = this.snapToGrid(logicalX);
    const snappedY = this.snapToGrid(logicalY);

    const d: Dot = { id: `${this.dots.length}`, x: snappedX, y: snappedY };

    this.dots.push(d);
    this.save();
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
    if (typeof this.save === 'function') {
      this.save();
    }
  }

  showKonvexHull(): void {}
}
