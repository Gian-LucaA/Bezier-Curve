import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Point } from '../../models/point.model';
import { CommonModule } from '@angular/common';
import { PointEditComponent } from '../input/point-edit/point-edit.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, PointEditComponent],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
})
export class SidebarComponent {
  @Input() points: Point[] = [];
  @Output() pointsChange = new EventEmitter<Point[]>();

  onPointChange($event: Point, index: number): void {
    this.points[index] = $event;
    this.pointsChange.emit(this.points);
  }
}
