import { useState } from 'preact/hooks';
import { Modal } from './Modal';

export function NamePrompt({
  title,
  label,
  initial = '',
  confirmText = 'Save',
  onSubmit,
  onClose,
}: {
  title: string;
  label: string;
  initial?: string;
  confirmText?: string;
  onSubmit: (value: string) => unknown | Promise<unknown>;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function submit(e: Event) {
    e.preventDefault();
    const v = value.trim();
    if (!v) return;
    setBusy(true);
    try {
      await onSubmit(v);
      onClose();
    } catch {
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form class="editor-form" onSubmit={submit}>
        <label class="field">
          <span>{label}</span>
          <input
            type="text"
            value={value}
            autofocus
            onInput={(e) => setValue((e.target as HTMLInputElement).value)}
          />
        </label>
        <div class="editor-actions">
          <span class="spacer" />
          <button type="button" class="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" class="btn-primary" disabled={busy}>
            {confirmText}
          </button>
        </div>
      </form>
    </Modal>
  );
}
