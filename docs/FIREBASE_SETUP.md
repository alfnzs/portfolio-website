# Firebase setup (free Spark plan)

This guide connects the portfolio to your own Firebase project. It takes about 20–30 minutes.

**Everything here is free.** You'll use only **Cloud Firestore** (the content database) and **Firebase Authentication** (your admin login). Both are included in the free **Spark** plan.

> ⛔ **Never do any of these.** The site doesn't need them, and some require billing:
> - Click **Upgrade**, choose **Blaze**, or add a billing account
> - Enable **Storage**, **Functions**, **Hosting**, or **App Hosting**
> - Choose Firestore **Enterprise edition**
>
> Images and the CV are stored in Vercel Blob (free) instead — see [VERCEL_SETUP.md](VERCEL_SETUP.md).

---

## Step 1 — Create the Firebase project

1. Go to **https://console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Enter a name, for example `my-portfolio`. Firebase shows a **project ID** under the name, such as `my-portfolio-1a2b3`. You'll need it later.
4. **Google Analytics:** turn it **on** if you want CV-download and click statistics (it's free). Otherwise turn it off. If you turn it on, pick or create an Analytics account and accept the terms.
5. Click **Create project**, wait, then click **Continue**.

✅ **Check:** near the bottom of the left sidebar, the plan should say **Spark** (no-cost). If anything ever offers to upgrade, close it.

---

## Step 2 — Register a web app (for the admin login page)

1. On the project home page, click the **web icon `</>`** ("Add app" → Web).
2. App nickname: `portfolio-web`.
3. **Do not** tick "Also set up Firebase Hosting".
4. Click **Register app**.
5. You'll see a code block with `const firebaseConfig = { … }`. **Keep this tab open.** Step 7 uses these values.
6. Click **Continue to console**.

You can find these values again any time: **⚙ (gear) → Project settings → General → Your apps → SDK setup and configuration → Config**.

---

## Step 3 — Create the Firestore database

1. In the left sidebar, open **Build → Firestore Database** (or **Databases & Storage → Firestore**).
2. Click **Create database**.
3. If asked for an **edition**, choose **Standard edition**.
4. **Database ID:** leave it as `(default)`.
5. **Location:** choose **`asia-southeast2 (Jakarta)`**, the closest to Indonesia.
   ⚠ The location can't be changed later.
6. **Security rules:** choose **Start in production mode**.
7. Click **Create**.

---

## Step 4 — Set the security rules

The website reads and writes Firestore only from its own server, using a private key that bypasses these rules. So the rules can simply **block every direct request from browsers**. That's the safest possible setting.

1. In **Firestore Database**, open the **Rules** tab.
2. Delete everything in the editor.
3. Paste in the contents of [`firestore.rules`](../firestore.rules) from this project:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```

4. Click **Publish**.

✅ **Check:** the Rules tab shows `allow read, write: if false;`.

---

## Step 5 — Enable Email/Password sign-in

1. Open **Build → Authentication** (or **Security → Authentication**) and click **Get started**.
2. Open the **Sign-in method** tab.
3. Click **Email/Password**.
4. Turn on the **first** switch, **Email/Password**. Leave **Email link (passwordless sign-in)** off.
5. Click **Save**.

**Optional, recommended:** open **Authentication → Settings → User actions**. If you see **Enable create (sign-up)**, untick it and save. If you don't see that option, it's fine. Only accounts whose UID you list (Step 8) can enter the admin, so a stranger creating an account gains nothing.

---

## Step 6 — Create your admin account

1. In **Authentication**, open the **Users** tab.
2. Click **Add user**.
3. Enter **your real email address** and a **strong password** (16+ characters; a password manager helps).
4. Click **Add user**.

The new user appears with a long **User UID**. You'll copy it in Step 8. Its email isn't verified yet; Step 8 handles that too.

---

## Step 7 — Get your keys and fill in `.env.local`

### 7a. Download the service-account key (server key)

1. Click **⚙ → Project settings → Service accounts**.
2. Under **Firebase Admin SDK**, click **Generate new private key**, then **Generate key**.
3. A `.json` file downloads. **Treat it like a password:**
   - Keep it **outside** the project folder, for example in your Documents folder.
   - Never commit it, email it, or paste it into a chat.
   - If it ever leaks, delete the key on the same page and generate a new one.

### 7b. Create `.env.local`

In the project folder, run:

```bash
cp .env.example .env.local
```

Open `.env.local` in your editor and fill in each line:

| Variable in `.env.local` | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Keep `http://localhost:3000` for now |
| `FIREBASE_PROJECT_ID` | JSON file → `"project_id"` |
| `FIREBASE_CLIENT_EMAIL` | JSON file → `"client_email"` (ends in `.iam.gserviceaccount.com`) |
| `FIREBASE_PRIVATE_KEY` | JSON file → `"private_key"`, see below |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Step 2 config → `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Step 2 config → `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Step 2 config → `projectId` (same as `FIREBASE_PROJECT_ID`) |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Step 2 config → `appId` |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Step 2 config → `measurementId` (only exists if you enabled Analytics; otherwise leave empty) |
| `ADMIN_UIDS` | Leave empty for now; Step 8 fills it in |
| `REVALIDATE_SECRET` | Run `openssl rand -hex 32` in a terminal and paste the output |

**The private key, carefully:** in the JSON file, find `"private_key": "-----BEGIN PRIVATE KEY-----\nMIIE…\n-----END PRIVATE KEY-----\n"`. Copy everything **from the first `"` after the colon to the closing `"`**, quotes included. The line should look like this:

```
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n(your key, on one line)\n-----END PRIVATE KEY-----\n"
```

It stays on **one line**, with the literal `\n` sequences kept as they are.

✅ **Check:** `.env.local` must never be committed. It's already in `.gitignore`. If you use git, `git status` should **not** list `.env.local`.

---

## Step 8 — Finish the admin account (UID + verified email)

The admin area only accepts an account whose **UID is listed in `ADMIN_UIDS`** and whose **email address is verified**.

1. Run this, using the email from Step 6:

   ```bash
   npm run admin:check -- your-email@example.com
   ```

2. It prints your **UID** and a line like `ADMIN_UIDS=AbC123…`. Copy that line into `.env.local`.
3. If it says `Email verified: no`, it also prints a **verification link**. Open the link in your browser. You should see a page saying your email has been verified.
4. Run the same command again. You should see:

   ```
   ✓ This account meets the admin rule (UID listed + verified email).
   ```

Once `ADMIN_UIDS` is set, you can also run `npm run admin:check` with no email. It checks every UID in `ADMIN_UIDS`, which is handy for re-checking later.

---

## Step 9 — Load the starting content into Firestore

This copies the dummy content from `lib/seed.ts` (profile, projects, skills, experience, certification) into your database.

```bash
npm run seed -- --dry-run   # preview: lists what will be created, writes nothing
npm run seed                # actually create the documents
npm run content:check       # confirm everything in Firestore is valid
```

✅ **Check:** `content:check` ends with **✓ All content is valid.** In the Firebase Console, **Firestore Database → Data** now shows the collections `settings`, `projects`, `skillGroups`, `experience` and `certifications`.

Running `npm run seed` again is safe: it **skips** documents that already exist, so it never overwrites your edits. To reset everything back to the dummy content, run `npm run seed -- --force`. That overwrites the seeded documents.

---

## Step 10 — Run the site on Firestore

```bash
npm run dev
```

Open http://localhost:3000.

✅ **Check:** the terminal should **not** print `Firebase is not configured — serving dummy seed content`. If it doesn't, the pages are now reading from Firestore.

---

## Step 11 — Edit content

**Normally, use the admin area:** open `/admin` (for example http://localhost:3000/admin), sign in with the account from Step 6, and edit there. Saving updates the website immediately, and every change is checked before it's stored.

You can still edit directly in the Firebase Console, for example to fix something quickly. The rest of this step explains how.

### Try it

1. Open **Firestore Database → Data → `settings` → `profile`**.
2. Hover over the **`currentStatus`** field, click the **pencil** icon, change the text, and click **Update**.
3. Make the website show the change. Do this **after every Console edit**:

   ```bash
   npm run revalidate                  # all content
   npm run revalidate -- profile       # or only one type: profile, projects, skills, experience, certifications
   ```

4. Refresh http://localhost:3000. The new text appears under the photo.

> **Why the extra command?** Pages are cached so the site stays fast and uses very few free Firestore reads. On the Spark plan Firestore can't notify the website automatically (that needs Cloud Functions, which requires Blaze), so `npm run revalidate` tells the site to refresh. Saving in the admin area refreshes automatically; the admin dashboard also has a **Refresh public site** button that does the same as this command.

### Field types — get these right

| Kind of field | Firestore type | Examples |
| --- | --- | --- |
| Text | **string** | `title`, `summary`, `email`, `headline` |
| Lists (bullet points, tools, paragraphs) | **array** of **string** | `bio`, `technologies`, `scope`, `highlights`, `evidence` |
| Display order | **number** | `order` (0 shows first) |
| Yes/no | **boolean** | `featured`, `confidential`, `visible`, `sanitized` |
| Months | **string** as `YYYY-MM` | `startDate: "2025-02"`; leave `endDate` out for "Present" |
| Project status | **string**, lowercase | `draft`, `published` or `archived` |
| Project category | **string**, lowercase | `qa` or `web` |

The site validates everything it reads, so a mistake **won't break the website**. Instead it uses a safe fallback:
- A project with an unrecognised `status` (even `Published` with a capital P) becomes a **draft**, so it's hidden.
- A skill without `visible: true` stays **hidden**.
- A test artifact without `sanitized: true` stays **hidden**.
- A project without a valid `slug` and `title` is **skipped**.
- A document without `order` goes **last**.

Run `npm run content:check` at any time to list anything that was fixed up or skipped, so you can correct it.

**Tip:** for big changes, such as adding a whole new project with its test artifacts, use the admin area. The Console is best for quick text edits.

---

## Production (Vercel) — preview

Full deployment steps come in Phase 5. In short:
- Add every variable from `.env.local` in **Vercel → Project → Settings → Environment Variables**. Change `NEXT_PUBLIC_SITE_URL` to your real URL.
- For `FIREBASE_PRIVATE_KEY`, paste the value **without** the surrounding quotes, keeping the `\n` sequences.
- Add your Vercel domain in **Firebase → Authentication → Settings → Authorized domains**, so the admin login works there.
- After Console edits, refresh the live site with `npm run revalidate -- --url=https://your-domain`.

A production build **refuses to run** if any required variable is missing. It lists exactly which ones, so dummy content can never go live by accident.

---

## Troubleshooting

| Message | Fix |
| --- | --- |
| `FIREBASE_PRIVATE_KEY does not look like a private key` | Re-copy the `private_key` value **with** its quotes and the BEGIN/END lines (Step 7b). |
| `… is missing (other Firebase variables are set)` | One variable is empty or misspelled in `.env.local`. Compare it with `.env.example`. |
| `point to different projects` | `FIREBASE_PROJECT_ID` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID` must be identical. |
| `Could not read Firestore collection` | The Firestore database wasn't created (Step 3), or the service-account values are wrong (Step 7a). |
| `No account with email …` | Create the user first (Step 6) and check the spelling. |
| `npm run revalidate` → `401 Unauthorized` | `REVALIDATE_SECRET` in `.env.local` doesn't match the one the running site uses. Restart `npm run dev` after editing `.env.local`. |
| `npm run revalidate` → `Could not reach …` | The site isn't running. Start `npm run dev`, or pass `--url=` for the deployed site. |
| Change doesn't appear | Did you run `npm run revalidate`? Then run `npm run content:check`: the field may have the wrong type, or a project may not be `published`. |
| `npm run build` fails with `Firebase is not configured` | Intended. Fill in `.env.local`, or for a local dummy-content preview run `ALLOW_SEED_CONTENT=true npm run build`. |
