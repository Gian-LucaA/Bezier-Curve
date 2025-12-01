import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ModeOption, modeOptions } from '../../../models/modeOption.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-mode-switcher',
  templateUrl: './mode-switcher.component.html',
  styleUrls: ['./mode-switcher.component.css'],
  imports: [CommonModule]
})
export class ModeSwitcherComponent {
  @Input() modes: ModeOption[] = modeOptions;
  @Input() selected?: string;
  @Output() modeChange = new EventEmitter<string>();

  select(modeId: string) {
    if (this.selected === modeId) { return; }
    this.selected = modeId;
    this.modeChange.emit(modeId);
  }

  onKey(e: KeyboardEvent, modeId: string) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.select(modeId); }
  }
}
