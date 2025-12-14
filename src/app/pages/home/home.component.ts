import {
  Component,
  ElementRef,
  HostListener,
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

  // ViewBox properties
  viewBoxX = -window.innerWidth / 2;
  viewBoxY = -window.innerHeight / 2;
  viewBoxWidth = window.innerWidth;
  viewBoxHeight = window.innerHeight;
  scale = 1;

  // Base properties frü Scalierung des Ratsers und der Punkte diesem entsprechend
  private baseSpacing = 20;
  private basePointSize = 2;

  // Properties für die Verschiebung
  private isPanning = false;
  private panStartX = 0;
  private panStartY = 0;
  private panStartViewBoxX = 0;
  private panStartViewBoxY = 0;

  title = 'Bezier Curve Drawer';

  modes: ModeOption[] = modeOptions;
  mode: string = modeOptions[0].id;

  constructor(
    private renderer: Renderer2,
    protected curveService: CurveService
  ) { }

  ngOnInit() {
    this.curveService.addCurve();
    this.curveService.setCurrentCurveId(0);
    this.setScale(1);
    this.curveService.load();
    this.save();
  }

  @HostListener('window:resize')
  onResize() {
    this.viewBoxWidth = window.innerWidth;
    this.viewBoxHeight = window.innerHeight;
  }

  @HostListener('document:mousemove', ['$event'])
  onDocumentMouseMove(event: MouseEvent) {
    if (this.isPanning && this.mode === 'pan') {
      const dx = event.clientX - this.panStartX;
      const dy = event.clientY - this.panStartY;
      
      const scaleX = this.viewBoxWidth / window.innerWidth / this.scale;
      const scaleY = this.viewBoxHeight / window.innerHeight / this.scale;
      
      this.viewBoxX = this.panStartViewBoxX - dx * scaleX;
      this.viewBoxY = this.panStartViewBoxY - dy * scaleY;

      const spacing = Math.max(1, Math.round(this.baseSpacing * this.scale));

      const bgX = (spacing / 2) - (this.viewBoxX * this.scale);
      const bgY = (spacing / 2) - (this.viewBoxY * this.scale);
      
      this.renderer.setStyle(
        this.bg.nativeElement,
        'background-position',
        `${bgX}px ${bgY}px`
      );
    }
  }

  @HostListener('document:mouseup')
  onDocumentMouseUp() {
    this.isPanning = false;
  }

  get viewBoxString(): string {
    const w = this.viewBoxWidth / this.scale;
    const h = this.viewBoxHeight / this.scale;
    return `${this.viewBoxX} ${this.viewBoxY} ${w} ${h}`;
  }

  save() {
    this.curveService.save();
  }

  onOverlayClick(event: MouseEvent) {
    if (this.mode == 'add') this.addPointToPosition(event);
  }

  onSvgMouseDown(event: MouseEvent) {
    if (this.mode === 'pan') {
      event.preventDefault();
      this.isPanning = true;
      this.panStartX = event.clientX;
      this.panStartY = event.clientY;
      this.panStartViewBoxX = this.viewBoxX;
      this.panStartViewBoxY = this.viewBoxY;
    }
  }

  onResetClick(event: MouseEvent) {
    event.preventDefault();
    this.resetView();
  }

  resetView() {
    this.viewBoxX = -this.viewBoxWidth / 2;
    this.viewBoxY = -this.viewBoxHeight / 2;
    this.scale = 1;
    this.setScale(1);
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
        const svg = document.querySelector('svg.overlay') as unknown as SVGSVGElement;
        const pt = svg.createSVGPoint();
        pt.x = event.clientX;
        pt.y = event.clientY;
        const svgP = pt.matrixTransform(svg.getScreenCTM()!.inverse());

        const logicalX = this.snapToGrid(svgP.x);
        const logicalY = this.snapToGrid(svgP.y);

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
    
    // Aktueller Mittelpunkt
    const centerX = this.viewBoxX + (this.viewBoxWidth / this.scale) / 2;
    const centerY = this.viewBoxY + (this.viewBoxHeight / this.scale) / 2;
    
    this.scale = clamped;
    
    // ViewBox beim skalieren zentrieren
    this.viewBoxX = centerX - (this.viewBoxWidth / this.scale) / 2;
    this.viewBoxY = centerY - (this.viewBoxHeight / this.scale) / 2;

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
    // Hintergrund zentriert mit viewBox-Position
    const bgX = (spacing / 2) - (this.viewBoxX * this.scale);
    const bgY = (spacing / 2) - (this.viewBoxY * this.scale);
    this.renderer.setStyle(
      bgEl,
      'background-position',
      `${bgX}px ${bgY}px`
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

    const snappedX = this.snapToGrid(p.x);
    const snappedY = this.snapToGrid(p.y);

    const d: Point = {
      id: `P${this.curveService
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
