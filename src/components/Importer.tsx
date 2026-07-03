import { useState } from 'preact/hooks';
import {
  categories,
  currentCategoryId,
  createCategory,
  importChunks,
  type ImportChunk,
} from '../store';
import { Modal } from './Modal';
import { showToast } from '../ui';

const NEW_CAT = '__new__';

interface Chunk {
  id: number;
  body: string;
  /** exact separator text that followed this chunk in the source */
  sep: string;
}

/**
 * Split text on blank-line gaps while preserving the exact separator text, so
 * that merging two chunks back together restores the original whitespace.
 */
function parseChunks(text: string): Chunk[] {
  const re = /(?:\r?\n)(?:[ \t]*\r?\n)+/g;
  const parts: string[] = [];
  const seps: string[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    parts.push(text.slice(lastIndex, m.index));
    seps.push(m[0]);
    lastIndex = re.lastIndex;
  }
  parts.push(text.slice(lastIndex));

  const chunks: Chunk[] = [];
  let id = 0;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].trim() === '') continue; // drop pure-whitespace boundary gaps
    chunks.push({ id: id++, body: parts[i], sep: seps[i] ?? '' });
  }
  return chunks;
}

/** If the text is a JSON array of strings, each string is one item. */
function parseJsonArray(text: string): Chunk[] | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('[')) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (
    !Array.isArray(parsed) ||
    parsed.length === 0 ||
    !parsed.every((x) => typeof x === 'string')
  ) {
    return null;
  }
  return (parsed as string[])
    .filter((s) => s.trim() !== '')
    .map((body, id) => ({ id, body, sep: '' }));
}

/** JSON array of strings takes priority; otherwise split on blank lines. */
function parseInput(text: string): Chunk[] {
  return parseJsonArray(text) ?? parseChunks(text);
}

export function Importer({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'paste' | 'preview'>('paste');
  const [raw, setRaw] = useState('');
  const [catSel, setCatSel] = useState(
    currentCategoryId.value ?? categories.value[0]?.id ?? NEW_CAT,
  );
  const [newCatName, setNewCatName] = useState('');
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [busy, setBusy] = useState(false);

  function toPreview() {
    const parsed = parseInput(raw);
    if (parsed.length === 0) {
      showToast('Nothing to import');
      return;
    }
    setChunks(parsed);
    setStep('preview');
  }

  function mergeUp(id: number) {
    setChunks((cs) => {
      const i = cs.findIndex((c) => c.id === id);
      if (i <= 0) return cs;
      const prev = cs[i - 1];
      const cur = cs[i];
      const merged: Chunk = {
        ...prev,
        body: prev.body + prev.sep + cur.body,
        sep: cur.sep,
      };
      const next = [...cs];
      next.splice(i - 1, 2, merged);
      return next;
    });
  }

  async function commit() {
    setBusy(true);
    try {
      let categoryId = catSel;
      if (catSel === NEW_CAT) {
        const name = newCatName.trim();
        if (!name) {
          showToast('Enter a category name');
          setBusy(false);
          return;
        }
        categoryId = await createCategory(name);
      }
      const payload: ImportChunk[] = chunks.map((c) => ({
        kind: 'snippet',
        body: c.body,
      }));
      await importChunks(categoryId, payload);
      currentCategoryId.value = categoryId;
      showToast(`Imported ${chunks.length} item${chunks.length === 1 ? '' : 's'}`);
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Import failed');
      setBusy(false);
    }
  }

  return (
    <Modal title="Import items" onClose={onClose} wide>
      {step === 'paste' ? (
        <div class="editor-form">
          <label class="field">
            <span>Target category</span>
            <select
              value={catSel}
              onChange={(e) => setCatSel((e.target as HTMLSelectElement).value)}
            >
              {categories.value.map((c) => (
                <option value={c.id}>{c.name}</option>
              ))}
              <option value={NEW_CAT}>+ Create new category…</option>
            </select>
          </label>
          {catSel === NEW_CAT && (
            <label class="field">
              <span>New category name</span>
              <input
                type="text"
                value={newCatName}
                onInput={(e) =>
                  setNewCatName((e.target as HTMLInputElement).value)
                }
              />
            </label>
          )}
          <label class="field">
            <span>
              Paste a JSON array of strings, or plain text (items separated by
              blank lines)
            </span>
            <textarea
              class="body-input"
              rows={12}
              value={raw}
              spellcheck={false}
              autocapitalize="off"
              autocorrect="off"
              onInput={(e) => setRaw((e.target as HTMLTextAreaElement).value)}
              placeholder="Paste here…"
            />
          </label>
          <div class="editor-actions">
            <span class="spacer" />
            <button class="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button class="btn-primary" onClick={toPreview} disabled={!raw.trim()}>
              Preview →
            </button>
          </div>
        </div>
      ) : (
        <div class="import-preview">
          <p class="import-summary">
            {chunks.length} item{chunks.length === 1 ? '' : 's'}. Merge chunks
            that belong together into one item.
          </p>
          <ol class="chunk-list">
            {chunks.map((c, i) => (
              <li key={c.id} class="chunk">
                <div class="chunk-controls">
                  <button
                    class="btn-ghost tiny"
                    disabled={i === 0}
                    title="Merge into previous item"
                    onClick={() => mergeUp(c.id)}
                  >
                    ⭡ Merge up
                  </button>
                </div>
                <pre class="chunk-body">{c.body}</pre>
              </li>
            ))}
          </ol>
          <div class="editor-actions">
            <button class="btn-ghost" onClick={() => setStep('paste')}>
              ← Back
            </button>
            <span class="spacer" />
            <button class="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button class="btn-primary" onClick={commit} disabled={busy}>
              {busy ? 'Importing…' : 'Import'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
