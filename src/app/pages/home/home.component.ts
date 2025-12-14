import {
  Component,
  effect,
  ElementRef,
  Host,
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

  viewBoxX = -window.innerWidth / 2;
  viewBoxY = -window.innerHeight / 2;
  viewBoxWidth = window.innerWidth;
  viewBoxHeight = window.innerHeight;
  scale = 1;

  private baseSpacing = 20;
  private basePointSize = 2;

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
  ) {

    window.addEventListener(
      'wheel',
      (event: WheelEvent) => {
        this.onMouseWheelChange(event);
      },
      { passive: false }
    );
  }

  ngOnInit() {
    this.curveService.addCurve();
    this.curveService.setCurrentCurveId(0);
    this.setScale(1);
    this.curveService.load();
    this.save();
  }

  @HostListener('window:resize')
  onWindowsResize() {
    this.viewBoxWidth = window.innerWidth;
    this.viewBoxHeight = window.innerHeight;
  }

  @HostListener('document:mousemove', ['$event'])
  onDocumentMouseMove(event: MouseEvent) {
    if (this.isPanning) {
      const dx = event.clientX - this.panStartX;
      const dy = event.clientY - this.panStartY;

      this.panViewBox(dx, dy);
    }
  }

  @HostListener('document:mouseup')
  onDocumentMouseUp() {
    this.isPanning = false;
  }

  @HostListener('document:mousedown', ['$event'])
  onDocumentMouseDown(event: MouseEvent) {
    const target = event.target as HTMLElement;

    if (this.mode === 'point') {
      const el = target.closest('[data-point-id]') as HTMLElement | null;
      if (!el) {
        if (event.button === 0 && target.tagName === 'svg') {
          this.addPointToPosition(event);
        } else if (event.button === 2 && this.isPanning === false && target.tagName === 'svg') {
          this.isPanning = true;
          this.panStartX = event.clientX;
          this.panStartY = event.clientY;
          this.panStartViewBoxX = this.viewBoxX;
          this.panStartViewBoxY = this.viewBoxY;
        }
        return;
      }

      const pointId = el.dataset['pointId'];
      if (!pointId) return;

      const point = this.curveService
        .getCurveById(this.curveService.getCurrentCurveId())
        ?.getPoints()
        .find(p => p.id === pointId);

      if (!point) return;

      if (event.button === 0) this.movePoint(point);
      if (event.button === 2) this.removePoint(point);
    } else if (this.mode === 'curve') {
      const el = target.closest('[data-curve-id]') as HTMLElement | null;
      if (!el && event.button === 2 && this.isPanning === false && target.tagName === 'svg') {
        this.isPanning = true;
        this.panStartX = event.clientX;
        this.panStartY = event.clientY;
        this.panStartViewBoxX = this.viewBoxX;
        this.panStartViewBoxY = this.viewBoxY;
        return;
      }

      const curveIdStr = el?.dataset['curveId'];
      if (!curveIdStr) return;

      const curveId = parseInt(curveIdStr, 10);
      this.curveService.setCurrentCurveId(curveId);

      if(event.button === 0) this.moveCurve(curveId, event);
      if (event.button === 2) this.curveService.removeCurveById(curveId);
    }
  }

  @HostListener('document:contextmenu', ['$event'])
  onDocumentContextMenu(event: MouseEvent) {
    event.preventDefault();
  }

  get viewBoxString(): string {
    const w = this.viewBoxWidth / this.scale;
    const h = this.viewBoxHeight / this.scale;
    return `${this.viewBoxX} ${this.viewBoxY} ${w} ${h}`;
  }

  onMouseWheelChange(event: WheelEvent) {
    event.preventDefault();

    const { viewBoxX, viewBoxY } = this.convertPixelToViewBoxCoordinates(event.x, event.y);

    const delta = -event.deltaY * 0.001;
    const newScale = this.scale * (1 + delta);

    this.setScale(newScale, viewBoxX, viewBoxY);
  }

  onResetClick(event: MouseEvent) {
    event.preventDefault();
    this.resetView();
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

  onModeChange($event: string) {
    this.mode = $event;
    if (this.mode != 'visualisation') {
      this.curveService
        .getCurveById(this.curveService.getCurrentCurveId())
        ?.clearVisualization();
    }
  }

  save() {
    this.curveService.save();
  }

  showVisualization(): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.generateVisualization();
  }

  onShowCurve(): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.generateCurve(5);
    this.save();
  }

  onClearPoints(confirmBefore = false): void {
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

  onZoomInClick(): void {
    this.setScale(this.scale - 0.1)
  }

  onZoomOutClick(): void {
    this.setScale(this.scale + 0.1)
  }

  private moveCurve(id: number, startEvent: MouseEvent): void {
    const curve = this.curveService.getCurveById(id);
    if (!curve) return;

    const { viewBoxX: startViewBoxX, viewBoxY: startViewBoxY } = 
      this.convertPixelToViewBoxCoordinates(startEvent.clientX, startEvent.clientY);
    
    let lastX = this.snapToGrid(startViewBoxX);
    let lastY = this.snapToGrid(startViewBoxY);

    const onMouseMove = (event: MouseEvent) => {
      const { viewBoxX, viewBoxY } = this.convertPixelToViewBoxCoordinates(event.clientX, event.clientY);

      const logicalX = this.snapToGrid(viewBoxX);
      const logicalY = this.snapToGrid(viewBoxY);

      const deltaX = logicalX - lastX;
      const deltaY = logicalY - lastY;

      lastX = logicalX;
      lastY = logicalY;

      curve.getPoints().forEach((point) => {
        point.x += deltaX;
        point.y += deltaY;
      });

      curve.updateCurve();
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      this.save();
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  private movePoint(point: Point): void {
    if (
      this.curveService.getCurveIdToPoint(point) ==
      this.curveService.getCurrentCurveId()
    ) {
      const onMouseMove = (event: MouseEvent) => {
        const { viewBoxX, viewBoxY } = this.convertPixelToViewBoxCoordinates(event.clientX, event.clientY);

        const logicalX = this.snapToGrid(viewBoxX);
        const logicalY = this.snapToGrid(viewBoxY);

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
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }
  }

  private removePoint(point: Point): void {
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.removePoint(point);
    this.curveService
      .getCurveById(this.curveService.getCurrentCurveId())
      ?.updateCurve();
    this.save();
  }

  private panViewBox(deltaX: number, deltaY: number): void {
    deltaX = this.panStartViewBoxX - deltaX * (this.viewBoxWidth / window.innerWidth / this.scale);
    deltaY = this.panStartViewBoxY - deltaY * (this.viewBoxHeight / window.innerHeight / this.scale);

    this.viewBoxX = deltaX;
    this.viewBoxY = deltaY;
    this.updateBackground();
  }

  private resetView() {
    this.viewBoxX = -this.viewBoxWidth / 2;
    this.viewBoxY = -this.viewBoxHeight / 2;
    this.scale = 1;
    this.setScale(1);
  }

  private convertPixelToViewBoxCoordinates(x: number, y: number): { viewBoxX: number; viewBoxY: number } {
    const viewBoxX = this.scalePixelValueToViewBoxScale(x) + this.viewBoxX;
    const viewBoxY = this.scalePixelValueToViewBoxScale(y) + this.viewBoxY;

    return { viewBoxX, viewBoxY };
  }

  scalePixelValueToViewBoxScale(scaleValue: number): number {
    return scaleValue * (this.viewBoxWidth / window.innerWidth / this.scale);
  }

  private setScale(scale: number, centerX = 0, centerY = 0): void {
    const oldScale = this.scale;
    const clamped = Math.max(0.1, Math.min(scale, 10));

    console.log(`Setting scale from ${oldScale} to ${clamped}`);
    console.log(`CenterX: ${centerX}, CenterY: ${centerY}`);

    this.scale = clamped;

    const newWidth = this.viewBoxWidth / this.scale;
    const newHeight = this.viewBoxHeight / this.scale;

    this.viewBoxX = - newWidth / 2;
    this.viewBoxY = - newHeight / 2;

    this.updateBackground();
  }

  private updateBackground(): void {
    const spacing = Math.max(1, Math.round(this.baseSpacing * this.scale));
    const pointSize = Math.max(1, Math.round(this.basePointSize * this.scale));

    const bgEl = this.bg.nativeElement;
    const bgX = (spacing / 2) - (this.viewBoxX * this.scale);
    const bgY = (spacing / 2) - (this.viewBoxY * this.scale);

    this.renderer.setStyle(bgEl, '--point-spacing', `${spacing}px`);
    this.renderer.setStyle(bgEl, '--point-size', `${pointSize}px`);
    this.renderer.setStyle(bgEl, 'background-size', `${spacing}px ${spacing}px`);
    this.renderer.setStyle(bgEl, 'background-position', `${bgX}px ${bgY}px`);
    this.renderer.setStyle(bgEl, 'background-image',
      `radial-gradient(var(--point-color) ${pointSize}px, transparent calc(${pointSize}px + 1px))`);
  }

  private snapToGrid(value: number): number {
    const n = this.baseSpacing;
    return Math.round(value / n) * n;
  }

  private addPointToPosition(event: MouseEvent): void {

    const svg = (event.target as HTMLElement).closest('svg') as SVGSVGElement;
    if (!svg) return;

    const p = this.svgPoint(event, svg);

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

  private svgPoint(event: MouseEvent, svg: SVGSVGElement): { x: number; y: number } {
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const ctm = svg.getScreenCTM();
    const svgP = pt.matrixTransform(ctm!.inverse());
    return { x: svgP.x, y: svgP.y };
  }
}
