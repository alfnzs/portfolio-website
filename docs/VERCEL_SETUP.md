# Vercel setup (free Hobby plan)

This puts the site online and turns on image and CV uploads. It takes about 20 minutes. Do [FIREBASE_SETUP.md](FIREBASE_SETUP.md) first.

**Everything here is free.** The Hobby plan doesn't ask for a card, so it can't bill you. If a free limit is ever reached, the affected feature pauses until the next period instead of charging you.

---

## Step 1 — Put the code on GitHub

1. On **github.com**, click **New repository**. Name it (for example `qa-portfolio-website`), choose **Public** or **Private**, and leave README, `.gitignore` and license **unticked**.
2. In the project folder, connect and push (replace `YOUR-USERNAME`):

   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/qa-portfolio-website.git
   git push -u origin main
   ```

   When asked for a password, use a **personal access token** (GitHub → Settings → Developer settings → Personal access tokens), not your account password.

> Your keys are never pushed: `.gitignore` excludes `.env.local` and Firebase key files. Anything pushed to a public repository stays in its history, so if a key is ever committed by mistake, replace the key in Firebase. Deleting the file isn't enough.

## Step 2 — Import the project into Vercel

1. Go to **vercel.com → Sign Up → Continue with GitHub** and choose **Hobby**.
2. **Add New… → Project**, find the repository and click **Import**. If it isn't listed, click **Adjust GitHub App Permissions** and allow it.
3. Before clicking Deploy, open **Environment Variables** and add these. Copy the values from your `.env.local`; never paste them into chats or issues.

   | Name | Note |
   | --- | --- |
   | `FIREBASE_PROJECT_ID` | |
   | `FIREBASE_CLIENT_EMAIL` | |
   | `FIREBASE_PRIVATE_KEY` | Paste exactly as in your file, including the `\n` parts, **without** surrounding quotes |
   | `NEXT_PUBLIC_FIREBASE_API_KEY` | |
   | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | |
   | `NEXT_PUBLIC_FIREBASE_APP_ID` | |
   | `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Only if you use Analytics |
   | `ADMIN_UIDS` | |
   | `REVALIDATE_SECRET` | |

   **Don't add `ALLOW_SEED_CONTENT`.** If a variable is missing or wrong, the build stops and the log names it — that's intended.

   **Node.js version:** `package.json` pins Node 22 (`"engines": {"node": "22.x"}`), and Vercel uses that automatically. Don't lower it in **Settings → Build and Deployment**: on older Node versions the admin sign-in crashes (Firebase Admin needs Node 22).

4. Click **Deploy**. When it finishes you get an address like `https://qa-portfolio-website-xxxx.vercel.app`.
5. **Settings → Environment Variables:** add `NEXT_PUBLIC_SITE_URL` with that address (or your own domain later). Then **Deployments → ⋯ on the latest → Redeploy**.

## Step 3 — Turn on uploads (Vercel Blob)

1. In the Vercel project: **Storage → Create Database → Blob**, and fill in the form:
   - **Store Name:** for example `portfolio-media`.
   - **Region:** the default is fine.
   - **Access: Public**, even though Vercel recommends Private. Visitors must be able to see your images and CV without signing in, and only the admin can upload or delete. Don't upload anything confidential: anyone with a file's link can open it.
   - **Custom Environment Variable Prefix:** leave it empty (the default is `BLOB`).
   - **Tick "Add a read-write token env var to this connection".** Without it, uploads stay switched off.
2. Check **Settings → Environment Variables**: `BLOB_READ_WRITE_TOKEN` should be listed. **Redeploy** once so the site picks it up.
3. **For local testing:** open the Blob store, copy the **read-write token**, and add this line to your `.env.local` yourself:

   ```
   BLOB_READ_WRITE_TOKEN=paste-it-here
   ```

> ⚠️ Don't run `vercel env pull` into `.env.local`: it overwrites the file. If your `.env.local` is a link to a file elsewhere, it would overwrite that file.

## Step 4 — Allow admin sign-in on the new address

Firebase only accepts sign-ins from approved domains.

1. Firebase Console → **Authentication → Settings → Authorized domains → Add domain**.
2. Add your Vercel domain **without** `https://`, for example `qa-portfolio-website-xxxx.vercel.app`. Add your own domain too if you connect one later.

## Step 5 — Check it works

1. Open `https://your-address/admin`, sign in, and check the dashboard: **Setup** should show uploads and the site address as configured.
2. Under **Media**, upload a small image, add alt text, and save.
3. Under **Profile & site**, choose that image as the photo, save, and open the home page: the new photo appears.

## Day-to-day

- **Edit content** in `/admin`. Saving updates the live site immediately.
- **Edited in the Firebase Console instead?** Click **Refresh public site** on the admin dashboard, or run `npm run revalidate -- --url=https://your-address`.
- **Code changes** deploy automatically when you push to `main`.
