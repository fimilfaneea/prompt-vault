import { useEffect, useRef, useState } from 'preact/hooks';
import type { Snippet } from '../types';
import {
  categories,
  createSnippet,
  updateSnippet,
  deleteSnippet,
  moveSnippet,
} from '../store';
import { showToast } from '../ui';
import { Modal } from './Modal';

export function Editor({
  snippet,
  initialCategoryId,
  onClose,
}: {
  snippet: Snippet | null;
  initialCategoryId: string | null;
  onClose: () => void;
}) {
  const isNew = snippet === null;

  const [title, setTitle] = useState(snippet?.title ?? '');
  const [body, setBody] = useState(snippet?.body ?? '');
  const [isMarkdown, setIsMarkdown] = useState(snippet?.isMarkdown ?? false);
  const [categoryId, setCategoryId] = useState(
    snippet?.categoryId ?? initialCategoryId ?? categories.value[0]?.id ?? '',
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Fast capture: focus the body immediately on a new item.
    if (isNew) bodyRef.current?.focus();
  }, [isNew]);

  async function save(e: Event) {
    e.preventDefault();
    if (!categoryId) {
      showToast('Create a category first');
      return;
    }
    setBusy(true);
    try {
      const input = {
        categoryId,
        sectionId: null,
        // Optional heading — empty means no heading (defaults to none).
        title: title.trim() ? title.trim() : null,
        body,
        isMarkdown,
      };

      if (isNew) {
        await createSnippet(input);
      } else {
        const categoryChanged = snippet!.categoryId !== categoryId;
        await updateSnippet(snippet!.id, input);
        if (categoryChanged) await moveSnippet(snippet!.id, categoryId, null);
      }
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Save failed');
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteSnippet(snippet!.id);
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Delete failed');
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} title={isNew ? 'New item' : 'Edit item'}>
      <form class="editor-form" onSubmit={save}>
        <label class="field">
          <span>Heading (optional)</span>
          <input
            type="text"
            value={title}
            onInput={(e) => setTitle((e.target as HTMLInputElement).value)}
            placeholder="Short label — leave blank for none"
          />
        </label>

        <label class="field">
          <span>Content</span>
          <textarea
            ref={bodyRef}
            class="body-input"
            value={body}
            spellcheck={false}
            autocapitalize="off"
            autocorrect="off"
            onInput={(e) => setBody((e.target as HTMLTextAreaElement).value)}
            rows={10}
            placeholder="Paste your prompt or command here…"
          />
        </label>

        <label class="field">
          <span>Category</span>
          <select
            value={categoryId}
            onChange={(e) =>
              setCategoryId((e.target as HTMLSelectElement).value)
            }
          >
            {categories.value.map((c) => (
              <option value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label class="checkbox-field">
          <input
            type="checkbox"
            checked={isMarkdown}
            onChange={(e) =>
              setIsMarkdown((e.target as HTMLInputElement).checked)
            }
          />
          <span>Render as Markdown (copy still uses raw text)</span>
        </label>

        <div class="editor-actions">
          {!isNew &&
            (confirmingDelete ? (
              <span class="confirm-delete">
                <span>Delete?</span>
                <button
                  type="button"
                  class="btn-danger"
                  onClick={remove}
                  disabled={busy}
                >
                  Yes, delete
                </button>
                <button
                  type="button"
                  class="btn-ghost"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                class="btn-ghost danger-text"
                onClick={() => setConfirmingDelete(true)}
              >
                Delete
              </button>
            ))}
          <span class="spacer" />
          <button type="button" class="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            class="btn-primary"
            disabled={busy || !body.trim()}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
