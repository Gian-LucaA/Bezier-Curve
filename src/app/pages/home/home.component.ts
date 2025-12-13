import {
  Component,
  ElementRef,
  OnInit,
  Renderer2,
  ViewChild,
} from '@angular/core';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { CommonModule } from '@angular/common';
import { ModeSwitcherComponent } from '../../components/input/mode-switcher/mode-switcher.component';
import { InputSliderComponent } from '../../components/input/input-slider/input-slider.component';
import { Point } from '../../models/point.model';
import { ModeOption, modeOptions } from '../../models/modeOption.model';
import { CurveService } from '../../services/curve.service';
import { ViewerSettingsComponent } from '../../components/viewer-settings/viewer-settings.component';

@Component({
  selector: 'app-home',
  imports: [
    SidebarComponent,
    CommonModule,
    ModeSwitcherComponent,
    InputSliderComponent,
    ViewerSettingsComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
})
export class HomeComponent implements OnInit {
  @ViewChild('bg', { static: true }) bg!: ElementRef<HTMLElement>;

  private baseSpacing = 20;
  private basePointSize = 2;

  title = 'Bezier Curve Drawer';

  modes: ModeOption[] = modeOptions;
  mode: string = modeOptions[0].id;

  scale = 1;

  constructor(
    private renderer: Renderer2,
    protected curveService: CurveService
  ) {}

  ngOnInit() {
    this.curveService.addCurve();
    this.curveService.setCurrentCurveId(0);
    this.setScale(1);
    this.curveService.load();
    this.save();
  }

  save() {
    this.curveService.save();
  }

  onOverlayClick(event: MouseEvent) {
    if (this.mode == 'add') this.addPointToPosition(event);
  }

  onPointsUpdated(newPoints: Point[]): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.setPoints([...newPoints]);
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.updateCurve();
    this.save();
  }

  showVisualization(): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.generateVisualization();
  }

  showCurve(): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.generateCurve(5);
    this.save();
  }

  clearPoints(confirmBefore = false): void {
    if (confirmBefore && !window.confirm('Alle Punkte löschen?')) {
      return;
    }
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.clear();
    if (typeof this.save === 'function') {
      this.save();
    }
  }

  onModeChange($event: string) {
    this.mode = $event;
    if (this.mode != 'visualisation') {
      this.curveService
        .getCurveById(this.curveService.getCurrentCurveId())
        ?.clearVisualization();
    }
  }

  onClickPoint(point: Point): void {
    if (this.mode === 'remove') this.onRemovePoint(point);
    if (this.mode === 'move') this.onMovePoint(point);
  }

  onMovePoint(point: Point): void {
    if (
      this.curveService.getCurveIdToPoint(point) ==
      this.curveService.getCurrentCurveId()
    ) {
      const onMouseMove = (event: MouseEvent) => {
        const p = { x: event.clientX, y: event.clientY };

        const logicalX = this.snapToGrid(p.x / this.scale);
        const logicalY = this.snapToGrid(p.y / this.scale);

        point.x = logicalX;
        point.y = logicalY;
        this.curveService
          .getCurveById(this.curveService.getCurrentCurveId())
          ?.updateCurve();
      };

      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        this.save();
        console.log('Stopped moving point');
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }
  }

  setScale(scale: number) {
    const clamped = Math.max(0.1, Math.min(scale, 10));
    this.scale = clamped;

    const spacing = Math.max(1, Math.round(this.baseSpacing * this.scale));
    const pointSize = Math.max(1, Math.round(this.basePointSize * this.scale));
    const spacingPx = `${spacing}px`;
    const pointSizePx = `${pointSize}px`;

    const bgEl = this.bg.nativeElement;
    this.renderer.setStyle(bgEl, '--point-spacing', spacingPx);
    this.renderer.setStyle(bgEl, '--point-size', pointSizePx);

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
      `radial-gradient(var(--point-color) ${pointSizePx}, transparent calc(${pointSizePx} + 1px))`
    );
  }

  private onRemovePoint(point: Point): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.removePoint(point);
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.updateCurve();
    this.save();
  }

  private snapToGrid(value: number): number {
    const n = this.baseSpacing;
    return Math.round(value / n) * n;
  }

  private addPointToPosition(event: MouseEvent): void {
    const p = this.svgPoint(event);

    const logicalX = p.x / this.scale;
    const logicalY = p.y / this.scale;

    const snappedX = this.snapToGrid(logicalX);
    const snappedY = this.snapToGrid(logicalY);

    const d: Point = {
      id: `P${
        this.curveService
          .getCurveById(this.curveService.getCurrentCurveId())
          ?.getPoints().length
      }`,
      x: snappedX,
      y: snappedY,
      color: 'red',
    };

    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.addPoint(d);

    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.updateCurve();
    this.save();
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
}
