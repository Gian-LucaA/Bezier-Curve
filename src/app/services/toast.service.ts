import { Injectable } from '@angular/core';
import { ToastComponent } from '../components/toast/toast.component';
import { ToastType } from '../types/toast.types';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private toast?: ToastComponent;

  register(toast: ToastComponent) {
    this.toast = toast;
  }

  show(message: string, type: ToastType = 'info', duration = 3000) {
    if (!this.toast) {
      console.warn('ToastComponent not registered yet');
      return;
    }

    this.toast.show(message, type, duration);
  }

  success(msg: string, duration = 3000) {
    this.show(msg, 'success', duration);
  }

  error(msg: string) {
    this.show(msg, 'error', 0);
  }

  warning(msg: string, duration = 4000) {
    this.show(msg, 'warning', duration);
  }

  info(msg: string, duration = 3000) {
    this.show(msg, 'info', duration);
  }
}
