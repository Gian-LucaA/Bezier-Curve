import { Component, Input } from '@angular/core';
import { StaticTextInputComponent } from '../input/static-text-input/static-text-input.component';
import { Point } from '../../models/point.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [StaticTextInputComponent, CommonModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
})
export class SidebarComponent {
  @Input() dots: Point[] = [];
}
