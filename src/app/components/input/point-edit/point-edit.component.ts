import { Component, EventEmitter, Input, Output } from '@angular/core';
import { StaticTextInputComponent } from '../static-text-input/static-text-input.component';
import { Point } from '../../../models/point.model';

@Component({
  selector: 'app-point-edit',
  imports: [StaticTextInputComponent],
  templateUrl: './point-edit.component.html',
  styleUrl: './point-edit.component.css',
})
export class PointEditComponent {
  @Input() point?: Point;

  pointChanged: Point | undefined;
  valueChanged: boolean = false;

  @Output() pointChange = new EventEmitter<Point>();
  @Output() pointDelete = new EventEmitter<Point>();

  onChange() {
    if (!this.point || !this.pointChanged) {
      return;
    }
    this.point = { ...this.pointChanged };
    this.pointChange.emit(this.point);
    this.valueChanged = false;
  }

  onDelete() {
    this.pointDelete.emit(this.point);
  }

  onValueChangeX(newX: number) {
    if (this.point) {
      if (this.pointChanged == undefined) {
        this.pointChanged = { ...this.point };
      }
      this.pointChanged.x = Number(newX);
      if (this.pointChanged.x != this.point!.x) {
        this.valueChanged = true;
      }
    }
  }

  onValueChangeY(newY: number) {
    if (this.point) {
      if (this.pointChanged == undefined) {
        this.pointChanged = { ...this.point };
      }
      this.pointChanged.y = Number(newY);
      if (this.pointChanged.y != this.point!.y) {
        this.valueChanged = true;
      }
    }
  }
}
