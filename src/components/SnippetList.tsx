import type { Snippet } from '../types';
import { snippets, currentCategoryId, reorder } from '../store';
import { useSortable } from '../lib/useSortable';
import { SnippetCard } from './SnippetCard';

export function SnippetList({
  onEdit,
}: {
  onEdit: (s: Snippet) => void;
}) {
  const catId = currentCategoryId.value;

  const ref = useSortable((ids) => reorder('snippets', ids), {
    direction: 'vertical',
    filter: '.edit-btn',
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

  if (items.length === 0) {
    return (
      <div class="empty-state">
        <p>Nothing here yet.</p>
        <p class="muted">Use “+ New” to add an item, or import a batch.</p>
      </div>
    );
  }

  return (
    <div class="snippet-list">
      <div class="snippet-group" ref={ref as any}>
        {items.map((s) => (
          <SnippetCard key={s.id} snippet={s} onEdit={onEdit} />
        ))}
      </div>
    </div>
  );
}
