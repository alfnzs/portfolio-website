# QA Portfolio — Alfina Zahra Salsabila

Personal portfolio for a **Quality Assurance / Software Test Engineer**: QA case studies first, supporting web-development work second, plus a skills, experience and resume section. Content is managed in Firebase and published on Vercel. Every service it uses runs on a free tier.

> Content shown on the site is placeholder text until it is replaced in the CMS. Work done at Vidio is described at a high level only. No product details, test code, environments, accounts or defects are published.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, Cache Components) | Static pages with on-demand refresh; no server cost per visit |
| Styling | Tailwind CSS v4 with design tokens in `app/globals.css` | One source for colours, type and spacing |
| Content | Cloud Firestore (Firebase **Spark**, free) | Editable without code changes |
| Admin login | Firebase Authentication (email + password) | Free, no custom password storage |
| Images & CV | Vercel Blob | Firebase Storage would require a paid plan |
| Hosting | Vercel Hobby | Free, deploys from GitHub |

## How it works

- **Reading content.** Pages read Firestore on the server through the Admin SDK (`lib/content.ts`) and are cached indefinitely. Browsers never talk to Firestore directly; `firestore.rules` denies all client access.
- **Validating content.** Every document passes through `lib/validate.ts` before rendering. A typo in the Console (wrong type, missing field, unknown status) becomes a logged warning and a safe default instead of a broken page. Unpublished or invalid projects are hidden rather than shown half-filled.
- **Refreshing content.** After an edit, `npm run revalidate` calls `/api/revalidate`, which refreshes only the affected cache tags. The endpoint accepts a secret bearer token or a signed-in admin session.
- **Admin access.** A user is an admin only if their UID is listed in `ADMIN_UIDS` **and** their email address is verified (`lib/admin-rule.ts`). Sessions are httpOnly cookies verified on every request, and sign-in requires a recent login.
- **Fail-fast configuration.** A production build stops with a clear message if any Firebase variable is missing, partial or malformed (`lib/env.ts`), so a misconfigured deploy never ships placeholder content.

## Project structure

```
app/(site)/        public pages: home, projects, case studies, skills, about, resume, contact
app/api/           session (admin sign-in) and revalidate endpoints
components/site/   page sections and shared UI primitives
lib/               content access, validation, auth rule, env checks, formatting
scripts/           seed, content check, admin check, revalidate (run with tsx)
docs/              setup guide and the product requirements document
proxy.ts           redirects signed-out visitors away from /admin
```

## Running locally

Requires Node.js 22.

```bash
npm install
cp .env.example .env.local   # optional: without Firebase values the site uses dummy content
npm run dev                  # http://localhost:3000
```

To connect your own Firebase project, follow **[docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md)**. Every variable is described in [`.env.example`](.env.example).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js development server, production build, production server |
| `npm run typecheck` | TypeScript (`strict` + `noUncheckedIndexedAccess`) |
| `npm run lint` | ESLint |
| `npm run seed -- --dry-run` | Preview loading the starter content into Firestore; drop `--dry-run` to write. Existing documents are never overwritten without `--force` |
| `npm run content:check` | Validate every Firestore document and list problems |
| `npm run admin:check` | Confirm each admin account has a listed UID and a verified email |
| `npm run revalidate [-- tags]` | Refresh the live site after editing content |

## Quality checks

Before each phase is accepted, the site is checked for:

- TypeScript and ESLint with zero errors and zero warnings, and a clean production build
- `npm audit` with no known vulnerabilities
- Responsive layout at 320–1440 px: no horizontal overflow, 24 px minimum tap targets, one `h1` per page, ordered headings, alt text on every image
- A production smoke test of every route, the 404 behaviour, the confidential-project rules, and the auth failure paths of both API endpoints

An automated test suite running in GitHub Actions is planned.

## Documents

- [Product requirements](docs/PORTFOLIO_PRD.md)
- [Firebase setup guide](docs/FIREBASE_SETUP.md)
