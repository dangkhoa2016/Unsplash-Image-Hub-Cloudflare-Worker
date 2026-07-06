import { defineStore } from 'pinia';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration: number;
}

let seq = 0;

export const useToastStore = defineStore('toast', {
  state: () => ({
    toasts: [] as Toast[],
  }),
  actions: {
    addToast(type: ToastType, title: string, opts?: { message?: string; duration?: number }) {
      const id = `toast_${++seq}_${Date.now()}`;
      const toast: Toast = {
        id,
        type,
        title,
        message: opts?.message,
        duration: opts?.duration ?? 4000,
      };
      this.toasts.push(toast);
      if (toast.duration > 0) {
        setTimeout(() => this.removeToast(id), toast.duration);
      }
      if (this.toasts.length > 5) {
        this.toasts.shift();
      }
    },
    removeToast(id: string) {
      const idx = this.toasts.findIndex((t) => t.id === id);
      if (idx !== -1) this.toasts.splice(idx, 1);
    },
    success(title: string, opts?: { message?: string; duration?: number }) {
      this.addToast('success', title, opts);
    },
    error(title: string, opts?: { message?: string; duration?: number }) {
      this.addToast('error', title, opts);
    },
    info(title: string, opts?: { message?: string; duration?: number }) {
      this.addToast('info', title, opts);
    },
    warning(title: string, opts?: { message?: string; duration?: number }) {
      this.addToast('warning', title, opts);
    },
  },
});
