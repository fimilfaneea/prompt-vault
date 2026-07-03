# Prompt Vault — Firebase setup & deploy

The app is fully built and verified against the local Firebase emulator. To run
it against real Firebase (and install it on your phone) you need to create a
Firebase project once. This is the only manual step — it takes about 5 minutes.

## 1. Create the Firebase project (~2 min)

1. Go to <https://console.firebase.google.com> and sign in with your Google
   account.
2. Click **Add project** (or **Create a project**).
3. Name it e.g. `prompt-vault`. Continue.
4. **Disable Google Analytics** (not needed) → **Create project** → wait, then
   **Continue**.

## 2. Enable Email/Password auth + create your account (~1 min)

1. Left sidebar → **Build → Authentication** → **Get started**.
2. **Sign-in method** tab → **Email/Password** → toggle **Enable** → **Save**.
3. **Users** tab → **Add user** → enter the email + password you want to log in
   with → **Add user**. (This is the single account the app uses.)

## 3. Create the Firestore database (~1 min)

1. Left sidebar → **Build → Firestore Database** → **Create database**.
2. Choose a location close to you (e.g. `nam5` / your region) → **Next**.
3. Start in **production mode** (rules are deployed from this repo in step 6) →
   **Create**.

## 4. Register a web app and copy the config (~1 min)

1. **Project settings** (gear icon, top-left) → scroll to **Your apps** →
   click the **web** icon `</>`.
2. Nickname `prompt-vault-web`. **Do not** check "Firebase Hosting" here (the
   CLI does that). → **Register app**.
3. You'll see a `firebaseConfig = { ... }` snippet. Keep it open for the next
   step.

## 5. Put the config into `.env`

Edit `.env` in this folder and replace the emulator values with yours from the
snippet. **Remove the `VITE_USE_EMULATOR` line** (or set it to `false`):

```
VITE_FIREBASE_API_KEY=AIza...            # apiKey
VITE_FIREBASE_AUTH_DOMAIN=xxx.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=xxx
VITE_FIREBASE_STORAGE_BUCKET=xxx.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

Also copy `.firebaserc.example` → `.firebaserc` and set `"default"` to your real
project id. (`.firebaserc` and `.env` are gitignored so your project details are
never committed.)

## 6. Deploy (CLI)

```bash
firebase login                 # one-time, opens a browser
npm run build                  # builds dist/ with your real config
firebase deploy --only firestore:rules,hosting
```

The deploy prints a **Hosting URL** like `https://xxx.web.app`. That's your app.

## 7. Install on Android

1. Open the Hosting URL in Chrome on your phone.
2. Log in with the account from step 2.
3. Chrome menu → **Add to Home screen** (or an install prompt appears).
4. Launch from the home screen — it runs full-screen, works offline after the
   first load, and one-tap copy works (HTTPS gives the secure context the
   clipboard API needs).

## Local development

- **Against the emulator** (no cloud needed): the repo ships ready for this.
  ```bash
  firebase emulators:start --only auth,firestore   # terminal 1
  npm run dev                                       # terminal 2
  ```
  Create a test user in the emulator (once per emulator start):
  ```bash
  curl -X POST "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@vault.local","password":"test1234","returnSecureToken":true}'
  ```
- **Against real Firebase**: after step 5, just `npm run dev`.

## Notes on copy fidelity

Copy is byte-for-byte exact: the raw stored text (whitespace, tabs, quotes,
backslashes, emoji, long lines) is what lands on your clipboard — verified with
a 5,000-character round-trip. The one exception is **CRLF line endings**: HTML
`<textarea>`s normalize `\r\n` to `\n` when you type or paste, so imported/edited
text is stored and copied with `\n` line endings. For AI prompts and command
snippets this is virtually always what you want.
