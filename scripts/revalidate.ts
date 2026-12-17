/**
 * Ask a running site to refresh its cached content from Firestore.
 *
 *   npm run revalidate                         all content, site from NEXT_PUBLIC_SITE_URL
 *   npm run revalidate -- projects profile     only these content types
 *   npm run revalidate -- --url=https://…      a different site (e.g. a preview URL)
 *
 * Needs REVALIDATE_SECRET in .env.local, matching the deployed site's value.
 */
import { args, fail } from "./lib";
import { ALL_CACHE_TAGS, isCacheTag } from "../lib/tags";

async function main() {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) fail("REVALIDATE_SECRET is not set in .env.local.");

  const urlArg = args.find((a) => a.startsWith("--url="))?.slice("--url=".length);
  const site = (urlArg || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (!site) fail("Set NEXT_PUBLIC_SITE_URL in .env.local or pass --url=https://your-site.");

  const tags = args.filter((a) => !a.startsWith("--"));
  const invalid = tags.filter((t) => !isCacheTag(t));
  if (invalid.length) fail(`Unknown content type(s): ${invalid.join(", ")}. Use: ${ALL_CACHE_TAGS.join(", ")}.`);

  const res = await fetch(`${site}/api/revalidate`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify(tags.length ? { tags } : {}),
  }).catch((error: unknown) => fail(`Could not reach ${site}: ${String(error)}`));

  const body = (await res.json().catch(() => ({}))) as { revalidated?: string[]; error?: string };
  if (!res.ok) fail(`${site} answered ${res.status}: ${body.error ?? "unknown error"}`);
  console.log(`\n✓ ${site} refreshed: ${body.revalidated?.join(", ")}\n`);
}

main().catch((error) => fail(String(error)));
