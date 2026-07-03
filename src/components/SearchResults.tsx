import type { Snippet } from '../types';
import { categories, snippets, search } from '../store';
import { SnippetCard } from './SnippetCard';

export function SearchResults({
  onEdit,
}: {
  onEdit: (s: Snippet) => void;
}) {
  const q = search.value.trim().toLowerCase();
  const matches = snippets.value.filter(
    (s) =>
      (s.title ?? '').toLowerCase().includes(q) ||
      s.body.toLowerCase().includes(q),
  );

  if (matches.length === 0) {
    return (
      <div class="empty-state">
        <p>No matches for “{search.value}”.</p>
      </div>
    );
  }

  // Group by category, preserving category order.
  return (
    <div class="snippet-list">
      {categories.value.map((cat) => {
        const inCat = matches.filter((s) => s.categoryId === cat.id);
        if (inCat.length === 0) return null;
        return (
          <section class="section-block" key={cat.id}>
            <div class="section-header">
              <h2 class="section-title">{cat.name}</h2>
              <span class="result-count">{inCat.length}</span>
            </div>
            <div class="snippet-group">
              {inCat.map((s) => (
                <SnippetCard key={s.id} snippet={s} onEdit={onEdit} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
