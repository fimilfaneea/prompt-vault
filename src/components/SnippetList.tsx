import type { Snippet } from '../types';
import { snippets, currentCategoryId, reorder } from '../store';
import { useSortable } from '../lib/useSortable';
import { SnippetCard } from './SnippetCard';

export function SnippetList({
  onEdit,
  onNew,
}: {
  onEdit: (s: Snippet) => void;
  onNew: () => void;
}) {
  const catId = currentCategoryId.value;

  const ref = useSortable((ids) => reorder('snippets', ids), {
    direction: 'vertical',
    handle: '.drag-handle',
    delay: 0,
  });

  if (!catId) {
    return (
      <div class="empty-state">
        <p>No categories yet.</p>
        <p class="muted">Tap “+” in the tab bar to create your first one.</p>
      </div>
    );
  }

  const items = snippets.value.filter((s) => s.categoryId === catId);

  return (
    <div class="snippet-list">
      {items.length === 0 ? (
        <div class="empty-state">
          <p>Nothing here yet.</p>
          <p class="muted">Add an item below, or import a batch.</p>
        </div>
      ) : (
        <div class="snippet-group" ref={ref as any}>
          {items.map((s) => (
            <SnippetCard key={s.id} snippet={s} onEdit={onEdit} />
          ))}
        </div>
      )}

      <button class="btn-primary add-item" onClick={onNew}>
        <span class="new-plus">+</span> Add item
      </button>
    </div>
  );
}
