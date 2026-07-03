import { signal } from '@preact/signals';

export const toastMessage = signal<string | null>(null);

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function showToast(message: string, ms = 1600) {
  toastMessage.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage.value = null;
  }, ms);
}
