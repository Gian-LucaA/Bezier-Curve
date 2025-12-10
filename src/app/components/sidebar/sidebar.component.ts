import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Point } from '../../models/point.model';
import { CommonModule } from '@angular/common';
import { PointEditComponent } from '../input/point-edit/point-edit.component';
import { Curve } from '../../models/curve.models';
import { CurveService } from '../../services/curve.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, PointEditComponent],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
})
export class SidebarComponent {
  @Input() curves: Curve[] = [];
  @Output() pointsChange = new EventEmitter<Point[]>();

  constructor(protected curveService: CurveService) {}

  onPointChange($event: Point, index: number): void {
    this.curves[this.curveService.getCurrentCurveId()].setPoint(index, $event);
    this.pointsChange.emit(
      this.curves[this.curveService.getCurrentCurveId()].getPoints()
    );
  }
}
