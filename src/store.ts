import { signal, computed } from '@preact/signals';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  getDocs,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import type { Category, Section, Snippet, ExportBundle } from './types';

// ---------------------------------------------------------------------------
// Reactive state
// ---------------------------------------------------------------------------

export const user = signal<User | null>(null);
export const authReady = signal(false);

export const categories = signal<Category[]>([]);
export const sections = signal<Section[]>([]);
export const snippets = signal<Snippet[]>([]);

export const currentCategoryId = signal<string | null>(null);
export const search = signal('');

/** True when Firestore has local writes not yet acknowledged by the server. */
export const syncPending = signal(false);

export const dataLoaded = signal(false);

const byPosition = <T extends { position: number }>(a: T, b: T) =>
  a.position - b.position;

export const currentCategory = computed(() =>
  categories.value.find((c) => c.id === currentCategoryId.value) ?? null,
);

// ---------------------------------------------------------------------------
// Collection paths (all scoped under the signed-in user)
// ---------------------------------------------------------------------------

const col = (uid: string, name: string) =>
  collection(db, 'users', uid, name);

// ---------------------------------------------------------------------------
// Live subscriptions
// ---------------------------------------------------------------------------

let unsubs: Unsubscribe[] = [];
const pending = { categories: false, sections: false, snippets: false };
const loaded = { categories: false, sections: false, snippets: false };

function updatePending() {
  syncPending.value =
    pending.categories || pending.sections || pending.snippets;
}

function updateLoaded() {
  if (loaded.categories && loaded.sections && loaded.snippets) {
    dataLoaded.value = true;
  }
}

export function subscribe(uid: string) {
  unsubscribe();
  dataLoaded.value = false;
  loaded.categories = loaded.sections = loaded.snippets = false;

  unsubs.push(
    onSnapshot(
      col(uid, 'categories'),
      { includeMetadataChanges: true },
      (snap) => {
        categories.value = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
          .sort(byPosition);
        pending.categories = snap.metadata.hasPendingWrites;
        updatePending();
        loaded.categories = true;
        updateLoaded();
        ensureCurrentCategory();
      },
    ),
  );

  unsubs.push(
    onSnapshot(
      col(uid, 'sections'),
      { includeMetadataChanges: true },
      (snap) => {
        sections.value = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Section, 'id'>) }))
          .sort(byPosition);
        pending.sections = snap.metadata.hasPendingWrites;
        updatePending();
        loaded.sections = true;
        updateLoaded();
      },
    ),
  );

  unsubs.push(
    onSnapshot(
      col(uid, 'snippets'),
      { includeMetadataChanges: true },
      (snap) => {
        snippets.value = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Snippet, 'id'>) }))
          .sort(byPosition);
        pending.snippets = snap.metadata.hasPendingWrites;
        updatePending();
        loaded.snippets = true;
        updateLoaded();
      },
    ),
  );
}

export function unsubscribe() {
  unsubs.forEach((u) => u());
  unsubs = [];
  categories.value = [];
  sections.value = [];
  snippets.value = [];
  currentCategoryId.value = null;
  dataLoaded.value = false;
}

function ensureCurrentCategory() {
  const list = categories.value;
  if (list.length === 0) {
    currentCategoryId.value = null;
    return;
  }
  if (!list.some((c) => c.id === currentCategoryId.value)) {
    currentCategoryId.value = list[0].id;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uid(): string {
  const u = user.value;
  if (!u) throw new Error('Not signed in');
  return u.uid;
}

function newId(name: string): string {
  return doc(col(uid(), name)).id;
}

/** Position value that appends after every item in the list. */
function endPosition(items: { position: number }[]): number {
  return items.length ? Math.max(...items.map((i) => i.position)) + 1 : 1;
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function createCategory(name: string): Promise<string> {
  const id = newId('categories');
  const cat: Category = {
    id,
    name,
    position: endPosition(categories.value),
  };
  await setDoc(doc(col(uid(), 'categories'), id), stripId(cat));
  return id;
}

export async function renameCategory(id: string, name: string) {
  await updateDoc(doc(col(uid(), 'categories'), id), { name });
}

export async function deleteCategory(id: string) {
  const u = uid();
  const batch = writeBatch(db);
  batch.delete(doc(col(u, 'categories'), id));
  sections.value
    .filter((s) => s.categoryId === id)
    .forEach((s) => batch.delete(doc(col(u, 'sections'), s.id)));
  snippets.value
    .filter((s) => s.categoryId === id)
    .forEach((s) => batch.delete(doc(col(u, 'snippets'), s.id)));
  await batch.commit();
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

export async function createSection(
  categoryId: string,
  name: string,
): Promise<string> {
  const id = newId('sections');
  const siblings = sections.value.filter((s) => s.categoryId === categoryId);
  const section: Section = {
    id,
    categoryId,
    name,
    position: endPosition(siblings),
  };
  await setDoc(doc(col(uid(), 'sections'), id), stripId(section));
  return id;
}

export async function renameSection(id: string, name: string) {
  await updateDoc(doc(col(uid(), 'sections'), id), { name });
}

export async function deleteSection(id: string, deleteSnippets: boolean) {
  const u = uid();
  const batch = writeBatch(db);
  batch.delete(doc(col(u, 'sections'), id));
  const children = snippets.value.filter((s) => s.sectionId === id);
  if (deleteSnippets) {
    children.forEach((s) => batch.delete(doc(col(u, 'snippets'), s.id)));
  } else {
    // Detach: keep snippets, move them directly under the category.
    children.forEach((s) =>
      batch.update(doc(col(u, 'snippets'), s.id), { sectionId: null }),
    );
  }
  await batch.commit();
}

// ---------------------------------------------------------------------------
// Snippets
// ---------------------------------------------------------------------------

export interface SnippetInput {
  categoryId: string;
  sectionId: string | null;
  title: string | null;
  body: string;
  isMarkdown: boolean;
}

export async function createSnippet(input: SnippetInput): Promise<string> {
  const id = newId('snippets');
  const siblings = snippets.value.filter(
    (s) =>
      s.categoryId === input.categoryId && s.sectionId === input.sectionId,
  );
  const snippet: Snippet = {
    id,
    ...input,
    position: endPosition(siblings),
  };
  await setDoc(doc(col(uid(), 'snippets'), id), stripId(snippet));
  return id;
}

export async function updateSnippet(
  id: string,
  input: SnippetInput,
): Promise<void> {
  await updateDoc(doc(col(uid(), 'snippets'), id), { ...input });
}

export async function deleteSnippet(id: string) {
  await deleteDoc(doc(col(uid(), 'snippets'), id));
}

// ---------------------------------------------------------------------------
// Reordering (positions are floats — insert between neighbours)
// ---------------------------------------------------------------------------

/** Persist an explicit ordering by rewriting positions to 1..n. */
export async function reorder(
  name: 'categories' | 'sections' | 'snippets',
  orderedIds: string[],
) {
  const u = uid();
  const batch = writeBatch(db);
  orderedIds.forEach((id, i) => {
    batch.update(doc(col(u, name), id), { position: i + 1 });
  });
  await batch.commit();
}

/** Move a snippet to a new category/section, appended at the end. */
export async function moveSnippet(
  id: string,
  categoryId: string,
  sectionId: string | null,
) {
  const siblings = snippets.value.filter(
    (s) => s.categoryId === categoryId && s.sectionId === sectionId && s.id !== id,
  );
  await updateDoc(doc(col(uid(), 'snippets'), id), {
    categoryId,
    sectionId,
    position: endPosition(siblings),
  });
}

// ---------------------------------------------------------------------------
// Bulk import (used by the importer)
// ---------------------------------------------------------------------------

export interface ImportChunk {
  kind: 'snippet' | 'section';
  body: string;
}

/**
 * Commit imported chunks into a category in order. Section chunks create a
 * section that subsequent snippet chunks fall under, until the next section.
 */
export async function importChunks(
  categoryId: string,
  chunks: ImportChunk[],
): Promise<void> {
  const u = uid();
  const batch = writeBatch(db);

  let sectionPos = endPosition(
    sections.value.filter((s) => s.categoryId === categoryId),
  );
  let currentSectionId: string | null = null;
  // Track snippet positions per (section) bucket as we append.
  const snippetPos = new Map<string, number>();
  const bucketKey = (sec: string | null) => sec ?? '__root__';
  snippetPos.set(
    '__root__',
    endPosition(
      snippets.value.filter(
        (s) => s.categoryId === categoryId && s.sectionId === null,
      ),
    ),
  );

  for (const chunk of chunks) {
    if (chunk.kind === 'section') {
      const id = doc(col(u, 'sections')).id;
      const section: Section = {
        id,
        categoryId,
        name: chunk.body,
        position: sectionPos++,
      };
      batch.set(doc(col(u, 'sections'), id), stripId(section));
      currentSectionId = id;
      snippetPos.set(bucketKey(id), 1);
    } else {
      const id = doc(col(u, 'snippets')).id;
      const key = bucketKey(currentSectionId);
      const pos = snippetPos.get(key) ?? 1;
      snippetPos.set(key, pos + 1);
      const snippet: Snippet = {
        id,
        categoryId,
        sectionId: currentSectionId,
        title: null,
        body: chunk.body,
        isMarkdown: false,
        position: pos,
      };
      batch.set(doc(col(u, 'snippets'), id), stripId(snippet));
    }
  }

  await batch.commit();
}

// ---------------------------------------------------------------------------
// Export / restore
// ---------------------------------------------------------------------------

export function buildExport(): ExportBundle {
  return {
    format: 'prompt-vault',
    version: 1,
    exportedAt: new Date().toISOString(),
    categories: categories.value,
    sections: sections.value,
    snippets: snippets.value,
  };
}

export async function restoreExport(bundle: ExportBundle): Promise<void> {
  if (bundle.format !== 'prompt-vault') {
    throw new Error('Not a Prompt Vault export file.');
  }
  const u = uid();

  // Wipe existing data first so restore is a clean replace.
  await wipeAll(u);

  // Firestore batches cap at 500 ops — chunk the writes.
  const writes: { path: string; data: Record<string, unknown> }[] = [];
  bundle.categories.forEach((c) =>
    writes.push({ path: `categories/${c.id}`, data: stripId(c) }),
  );
  bundle.sections.forEach((s) =>
    writes.push({ path: `sections/${s.id}`, data: stripId(s) }),
  );
  bundle.snippets.forEach((s) =>
    writes.push({ path: `snippets/${s.id}`, data: stripId(s) }),
  );

  for (let i = 0; i < writes.length; i += 450) {
    const batch = writeBatch(db);
    for (const w of writes.slice(i, i + 450)) {
      const [name, id] = w.path.split('/');
      batch.set(doc(col(u, name), id), w.data);
    }
    await batch.commit();
  }
}

async function wipeAll(u: string): Promise<void> {
  for (const name of ['snippets', 'sections', 'categories']) {
    const snap = await getDocs(col(u, name));
    for (let i = 0; i < snap.docs.length; i += 450) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
}

// Remove the client-side `id` field before writing (it's the doc key, not data).
function stripId<T extends { id: string }>(obj: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = obj;
  void _id;
  return rest;
}
