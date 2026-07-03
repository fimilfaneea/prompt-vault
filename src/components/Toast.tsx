import { toastMessage } from '../ui';

export function Toast() {
  const msg = toastMessage.value;
  if (!msg) return null;
  return (
    <div class="toast" role="status" aria-live="polite">
      {msg}
    </div>
  );
}
