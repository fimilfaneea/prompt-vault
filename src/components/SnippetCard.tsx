import { useState, useRef } from 'preact/hooks';
import type { Snippet } from '../types';
import { copyText } from '../lib/clipboard';
import { showToast } from '../ui';
import { Markdown } from './Markdown';

export function SnippetCard({
  snippet,
  onEdit,
}: {
  snippet: Snippet;
  onEdit: (s: Snippet) => void;
}) {
  const [copied, setCopied] = useState(false);
  const lastClickAt = useRef(0);

  async function doCopy() {
    const ok = await copyText(snippet.body);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 900);
      showToast('Copied');
    } else {
      showToast('Copy failed — select and copy manually');
    }
  }

  function handleClick() {
    // Suppress the second click of a double-click so a double-click doesn't
    // copy twice — the dblclick handler opens the editor instead.
    const now = Date.now();
    if (now - lastClickAt.current < 300) {
      lastClickAt.current = now;
      return;
    }
    lastClickAt.current = now;
    doCopy();
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      doCopy();
    }
  }

  return (
    <div
      class={`snippet-card ${copied ? 'copied' : ''}`}
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onDblClick={() => onEdit(snippet)}
      onKeyDown={handleKey}
      data-id={snippet.id}
    >
      <span
        class="drag-handle"
        aria-label="Drag to reorder"
        title="Drag to reorder"
        onClick={(e) => e.stopPropagation()}
      >
        ⠿
      </span>

      <button
        class="icon-btn edit-btn"
        title="Edit"
        aria-label="Edit item"
        onClick={(e) => {
          e.stopPropagation();
          onEdit(snippet);
        }}
      >
        ✎
      </button>

      {snippet.title && <div class="snippet-title">{snippet.title}</div>}

      {snippet.isMarkdown ? (
        <div class="snippet-preview">
          <Markdown source={snippet.body} />
        </div>
      ) : (
        <pre class="snippet-body snippet-preview">{snippet.body}</pre>
      )}

      <span class="copy-check" aria-hidden="true">
        ✓ Copied
      </span>
    </div>
  );
}
