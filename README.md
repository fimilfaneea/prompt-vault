# Prompt Vault

A lightweight personal vault for reusable AI prompts and command snippets.
**One tap copies an item's exact raw text** to your clipboard. It runs in the
browser and installs as a PWA on Android/desktop, backed by Firebase, and works
offline.

Built for the person who keeps a pile of Notepad tabs full of prompts and
commands and just wants to *click one and paste it*.

> Single-user by design: you sign in with one account and it's your private
> vault. Deploy your own in ~10 minutes (see [SETUP.md](./SETUP.md)).

## Features

- **One-tap copy** — click/tap any card to copy its verbatim text (whitespace,
  tabs, quotes, backslashes, line breaks, emoji all preserved byte-for-byte).
- **Simple structure** — categories (tabs) hold a flat list of copyable items.
  Drag to reorder; move an item between categories from the editor.
- **Fast capture** — "+ New" opens the editor with the content box focused:
  paste, save, done.
- **Search** — live substring search across all items, grouped by category.
- **Markdown** — optional per-item "render as Markdown" toggle (copy still uses
  the raw text); rendered HTML is sanitized with DOMPurify.
- **Bulk import** — paste a **JSON array of strings** (each string becomes one
  item) or plain text (split on blank lines, with a merge step for
  multi-paragraph entries).
- **Backup** — one-tap JSON export and restore, independent of Firebase.
- **Offline** — the app shell is precached by a service worker; Firestore's
  built-in offline cache serves data and queues writes until you reconnect.

## Stack

Vite + Preact + TypeScript · Firebase (Auth + Firestore with
`persistentLocalCache`) · vite-plugin-pwa (Workbox) · SortableJS · marked +
DOMPurify (lazy-loaded only when a Markdown item is rendered).

No CSS framework — one hand-written responsive stylesheet with 44px+ tap
targets. The UI runtime is tiny; the bulk of the bundle is the Firebase SDK,
which the service worker precaches after first load.

## Quick start

```bash
git clone https://github.com/fimilfaneea/prompt-vault.git
cd prompt-vault
npm install
```

You need a Firebase project (free Spark tier is enough). Full walkthrough with
the exact console click-path is in **[SETUP.md](./SETUP.md)**. In short:

1. Create a Firebase project, enable Email/Password auth, add one user, create a
   Firestore database.
2. Copy `.env.example` → `.env` and fill in your web-app config.
3. Copy `.firebaserc.example` → `.firebaserc` and set your project id.

Then:

```bash
npm run dev        # http://localhost:5173
npm run build      # production build to dist/
firebase deploy --only firestore:rules,hosting
```

### Local development without a cloud project

The repo is wired for the Firebase Emulator Suite (requires Java):

```bash
# .env: set VITE_USE_EMULATOR=true (values can be dummy "demo-" placeholders)
firebase emulators:start --only auth,firestore   # terminal 1
npm run dev                                       # terminal 2
```

Create a local test user once per emulator start:

```bash
curl -X POST "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@vault.local","password":"test1234","returnSecureToken":true}'
```

## Data model

Firestore subcollections under the signed-in user:

```
users/{uid}/categories/{id}  → { name, position }
users/{uid}/snippets/{id}    → { categoryId, title|null, body, isMarkdown, position }
```

Security rules (`firestore.rules`) grant access only where
`request.auth.uid == uid`. Positions are floats so items reorder without
renumbering everything. (An older `sections` grouping layer was removed in favor
of a flat list; the field names above are what the app writes today.)

## Copy fidelity

Copy always calls `navigator.clipboard.writeText` with the **raw stored
string** — never text read back from the DOM — with a hidden-textarea
`execCommand` fallback for non-secure contexts. One inherent caveat: HTML
`<textarea>` normalizes CRLF to LF when you type or paste, so stored/copied text
uses `\n` line endings. Everything else round-trips exactly.

## License

[MIT](./LICENSE) — do whatever you want with it.
