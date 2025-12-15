import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-switch',
  standalone: true,
  templateUrl: './switch.component.html',
  styleUrls: ['./switch.component.css'],
})
export class SwitchComponent {
  @Input() value = false;
  @Output() valueChange = new EventEmitter<boolean>();

  @Input() disabled = false;

  toggle(checked: boolean) {
    if (this.disabled) return;
    this.valueChange.emit(checked);
  }
  onChange(event: Event) {
    const input = event.target as HTMLInputElement;
    this.toggle(input.checked);
  }
}
