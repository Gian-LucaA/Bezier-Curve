import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-static-text-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './static-text-input.component.html',
  styleUrls: ['./static-text-input.component.css'],
})
export class StaticTextInputComponent {
  @Input() label?: string;
  @Input() placeholder: string = '';
  @Input() value: number = 0;
  @Input() disabled: boolean = false;

  @Output() valueChange = new EventEmitter<number>();

  onInput(val: number | null): void {
    this.value = val ?? 0;
    this.valueChange.emit(this.value);
  }
}
