import { Component, Input } from '@angular/core';
import { ToastType } from '../../types/toast.types';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.css',
})
export class ToastComponent {
  @Input() message = '';
  type: ToastType = 'info';
  visible = false;

  private timer?: number;

  show(msg: string, type: ToastType = 'info', duration = 3000) {
    window.clearTimeout(this.timer);

    this.message = msg;
    this.type = type;
    this.visible = true;

    if (duration > 0) {
      this.timer = window.setTimeout(() => this.close(), duration);
    }
  }

  close() {
    this.visible = false;
  }
}
