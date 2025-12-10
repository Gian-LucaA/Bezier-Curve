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
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {}
