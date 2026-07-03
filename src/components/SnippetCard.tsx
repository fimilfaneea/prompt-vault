import { useState } from 'preact/hooks';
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

  async function handleCopy() {
    const ok = await copyText(snippet.body);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 900);
      showToast('Copied');
    } else {
      showToast('Copy failed — select and copy manually');
    }
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCopy();
    }
  }

  return (
    <div
      class={`snippet-card ${copied ? 'copied' : ''}`}
      role="button"
      tabIndex={0}
      onClick={handleCopy}
      onKeyDown={handleKey}
      data-snippet-id={snippet.id}
    >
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
