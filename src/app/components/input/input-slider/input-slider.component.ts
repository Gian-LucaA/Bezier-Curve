import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-input-slider',
  imports: [],
  templateUrl: './input-slider.component.html',
  styleUrl: './input-slider.component.css',
})
export class InputSliderComponent {
  @Input() min: number = 0;
  @Input() max: number = 1;
  @Input() step: number = 0.01;
  @Input() value: number = 0;
  @Output() valueChange: EventEmitter<number> = new EventEmitter<number>();

  // call this from the component template when the slider/input changes
  onValueChange(v: number) {
    this.value = v;
    this.valueChange.emit(this.value);
  }
}
