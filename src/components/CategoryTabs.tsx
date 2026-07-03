import { useState } from 'preact/hooks';
import {
  categories,
  currentCategoryId,
  createCategory,
  renameCategory,
  deleteCategory,
  reorder,
  sections,
  snippets,
} from '../store';
import { useSortable } from '../lib/useSortable';
import { NamePrompt } from './NamePrompt';
import { Modal } from './Modal';
import { showToast } from '../ui';

export function CategoryTabs() {
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState<string | null>(null);

  const listRef = useSortable((ids) => reorder('categories', ids), {
    direction: 'horizontal',
    filter: '.tab-edit',
  });

  return (
    <div class="category-bar">
      <div class="category-tabs" ref={listRef as any}>
        {categories.value.map((c) => {
          const active = c.id === currentCategoryId.value;
          return (
            <div
              class={`tab ${active ? 'active' : ''}`}
              data-id={c.id}
              key={c.id}
            >
              <button
                class="tab-label"
                onClick={() => (currentCategoryId.value = c.id)}
              >
                {c.name}
              </button>
              {active && (
                <button
                  class="tab-edit icon-btn"
                  aria-label="Manage category"
                  title="Manage category"
                  onClick={() => setManaging(c.id)}
                >
                  ⋯
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        class="add-category icon-btn"
        aria-label="Add category"
        title="Add category"
        onClick={() => setAdding(true)}
      >
        +
      </button>

      {adding && (
        <NamePrompt
          title="New category"
          label="Category name"
          confirmText="Create"
          onSubmit={async (name) => {
            const id = await createCategory(name);
            currentCategoryId.value = id;
          }}
          onClose={() => setAdding(false)}
        />
      )}

      {managing && (
        <ManageCategory id={managing} onClose={() => setManaging(null)} />
      )}
    </div>
  );
}

function ManageCategory({ id, onClose }: { id: string; onClose: () => void }) {
  const cat = categories.value.find((c) => c.id === id);
  const [renaming, setRenaming] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!cat) return null;

  const secCount = sections.value.filter((s) => s.categoryId === id).length;
  const snipCount = snippets.value.filter((s) => s.categoryId === id).length;

  async function remove() {
    setBusy(true);
    try {
      await deleteCategory(id);
      showToast('Category deleted');
      onClose();
    } catch {
      showToast('Delete failed');
      setBusy(false);
    }
  }

  if (renaming) {
    return (
      <NamePrompt
        title="Rename category"
        label="Category name"
        initial={cat.name}
        onSubmit={(name) => renameCategory(id, name)}
        onClose={onClose}
      />
    );
  }

  return (
    <Modal title={`Manage “${cat.name}”`} onClose={onClose}>
      <div class="manage-list">
        <button class="btn-ghost" onClick={() => setRenaming(true)}>
          Rename
        </button>
        {confirming ? (
          <div class="confirm-delete column">
            <p>
              Delete this category and its {secCount} section
              {secCount === 1 ? '' : 's'} and {snipCount} snippet
              {snipCount === 1 ? '' : 's'}? This cannot be undone.
            </p>
            <div class="confirm-row">
              <button class="btn-danger" onClick={remove} disabled={busy}>
                Yes, delete everything
              </button>
              <button class="btn-ghost" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            class="btn-ghost danger-text"
            onClick={() => setConfirming(true)}
          >
            Delete category
          </button>
        )}
      </div>
    </Modal>
  );
}
