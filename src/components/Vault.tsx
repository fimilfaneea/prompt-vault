import { useState } from 'preact/hooks';
import type { Snippet } from '../types';
import { search, dataLoaded, currentCategoryId } from '../store';
import { TopBar } from './TopBar';
import { CategoryTabs } from './CategoryTabs';
import { SnippetList } from './SnippetList';
import { SearchResults } from './SearchResults';
import { Editor } from './Editor';
import { Importer } from './Importer';

type EditorState =
  | { open: false }
  | { open: true; snippet: Snippet | null };

export function Vault() {
  const [editor, setEditor] = useState<EditorState>({ open: false });
  const [importing, setImporting] = useState(false);

  const searching = search.value.trim().length > 0;

  function openNew() {
    setEditor({ open: true, snippet: null });
  }
  function openEdit(s: Snippet) {
    setEditor({ open: true, snippet: s });
  }

  return (
    <div class="vault">
      <TopBar onImport={() => setImporting(true)} />
      {!searching && <CategoryTabs />}

      <main class="content">
        {!dataLoaded.value ? (
          <div class="center-screen">
            <div class="spinner" />
          </div>
        ) : searching ? (
          <SearchResults onEdit={openEdit} />
        ) : (
          <SnippetList onEdit={openEdit} onNew={openNew} />
        )}
      </main>

      {editor.open && (
        <Editor
          snippet={editor.snippet}
          initialCategoryId={currentCategoryId.value}
          onClose={() => setEditor({ open: false })}
        />
      )}

      {importing && <Importer onClose={() => setImporting(false)} />}
    </div>
  );
}
