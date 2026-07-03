# Personal Prompt Vault — Build Plan (refined)

## Context

Replace a set of MS Notepad tabs holding reusable AI prompts and command snippets with one lightweight web app, usable in a desktop browser and as an installable PWA on Android. Core value: one click/tap copies a snippet's **exact raw body** (whitespace, quotes, backslashes, line breaks preserved) to the clipboard. Organization mirrors the current tabs: categories → optional sections → snippets. Single user; speed and low friction over features.

## Decisions (confirmed with user)

- **Firebase all-in-one**: Firestore (free Spark tier) for data, **built-in offline persistence** (local cache + queued offline writes + auto-sync — no custom sync engine), Firebase Auth (one email/password account), Firebase Hosting (free HTTPS — satisfies the PWA/clipboard secure-context requirement on Android).
- **Import**: bulk paste importer. Current format is plain Notepad text, snippets stacked with blank-line gaps, no formal markers → default rule: split on blank lines, preview screen lets the user **merge** adjacent chunks (multi-paragraph prompts) and **mark a chunk as a section heading** before anything is saved.
- **Markdown**: per-snippet "render as markdown" toggle; copy always uses the raw stored text.

## Stack

- **Vite + Preact + TypeScript** (~4 KB UI runtime), one hand-written responsive stylesheet (44 px+ tap targets), no CSS framework
- **firebase** modular SDK: `firebase/app`, `firebase/auth`, `firebase/firestore` with `persistentLocalCache` (SDK is ~200 KB gz but precached by the service worker after first load)
- **vite-plugin-pwa** (manifest + Workbox service worker precaching the app shell)
- **SortableJS** for drag reordering (works for mouse and touch — one mechanism everywhere)
- **marked + DOMPurify**, lazy-loaded only when a markdown-flagged snippet is rendered (sanitizing matters because snippets may contain raw HTML/script text)

## Data model (Firestore, subcollections under the user)

```
users/{uid}/categories/{id}   → { name, position }
users/{uid}/sections/{id}     → { categoryId, name, position }
users/{uid}/snippets/{id}     → { categoryId, sectionId (null = directly under category),
                                  title (null ok), body (verbatim text),
                                  isMarkdown, position }
```

- `position` is a float (insert between neighbors without renumbering).
- Security rules: only `request.auth.uid == uid` may read/write; everything else denied.
- No soft deletes or timestamps needed — Firestore's offline queue handles deletes/edits made offline.
- Deleting a category/section = confirm dialog, then batched delete of its children.

## Copy fidelity (critical)

- Copy always calls `navigator.clipboard.writeText(snippet.body)` with the **raw stored string** — never text read back from the DOM. Hidden-textarea `execCommand` fallback for non-secure contexts.
- Bodies display in `<pre style="white-space:pre-wrap">`; editing uses a plain `<textarea>` (no contenteditable, no auto-format); importer/exporter never trim or normalize inside bodies.
- Feedback: brief checkmark flash on the card + short toast.

## UI (single page)

- Top bar: category tabs (horizontally scrollable on mobile) + search box + "+" button.
- Body: section headers with snippet cards beneath (title + first-lines preview, clamped). **Click/tap anywhere on the card = copy.** Small ✎ icon opens the editor (body, title, markdown toggle, category/section pickers — which also lets snippets move between groups — and delete with confirm).
- Fast capture: "+" opens the editor with body focused and the current category preselected — paste, save, done.
- Search: live case-insensitive substring filter over titles + bodies across all categories, results grouped by category.
- Reorder: SortableJS drag for snippets, sections, and category tabs.
- Login screen shown only when no session; Firebase Auth persists the session locally, so it's one-time per device and works offline afterwards. (First-ever load on a device requires being online to log in and pull data — noted limitation, inherent to any sync approach.)
- Small sync indicator (Firestore `SnapshotMetadata.hasPendingWrites` → "pending" vs "synced").

## Import / export

- **Bulk paste importer**: paste one tab's content → pick/create target category → chunks split on blank lines → preview list where chunks can be merged (for prompts containing blank lines) and any chunk marked as a section heading → commit.
- **Export**: one-tap download of all data as a single JSON file (raw bodies intact); matching JSON restore. Serves as backup independent of Firebase.

## Implementation steps

1. **Firebase project setup** (manual, ~5 min, exact click-path provided): create project, enable Email/Password auth + create the single account, create Firestore DB, register a web app → paste config into the repo. Firebase CLI (`firebase init hosting`, `firebase deploy`) handles rules deploy + hosting.
2. **Scaffold** Vite + Preact + TS in `F:\Project\copy-paste`; base styles, layout shell, PWA manifest/icons via vite-plugin-pwa.
3. **Firebase wiring**: auth (login screen + session), Firestore with `persistentLocalCache`, security rules, typed data-access helpers.
4. **Core UI**: category tabs, sections, snippet cards; tap-to-copy with feedback; fast capture; edit/delete; move between category/section.
5. **Search + SortableJS reordering.**
6. **Markdown toggle** (lazy marked + DOMPurify).
7. **Importer + JSON export/restore.**
8. **Deploy** to Firebase Hosting; verify PWA install + offline + clipboard on Android.

## Verification

- **Fidelity round-trip** (dev + deployed): save → reload → copy for nasty strings — trailing spaces, tabs, leading indentation, backslash sequences, nested quotes, CRLF vs LF, emoji, a 5,000-char single line — asserting clipboard text === stored text (driven via the agent-browser skill, reading the clipboard back).
- **Functional pass in browser**: create/edit/delete/reorder across categories/sections, search, importer preview (split, merge, heading-marking), export → wipe → restore.
- **Offline**: DevTools offline — app shell loads from SW cache, data renders from Firestore cache, edits queue and flush on reconnect.
- **Real device**: after deploy, install on Android — home-screen open, offline open, tap-to-copy.

## Out of scope (per brief)

No credentials storage, no collaboration/multi-account, no AI features, no command execution.
