import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { getAdminUser } from "@/lib/auth";
import { ALL_CACHE_TAGS, isCacheTag, type CacheTag } from "@/lib/tags";

/**
 * Expire cached content so the next visitor sees what's in Firestore now.
 *
 *   POST /api/revalidate
 *   Authorization: Bearer <REVALIDATE_SECRET>      (or a valid admin session)
 *   Body (optional): { "tags": ["projects", "profile"] }   — default: all
 *
 * Use `npm run revalidate` after editing content in the Firebase Console.
 * (Firestore-triggered webhooks need Cloud Functions → Blaze, so this is a
 * deliberate manual step on the free Spark plan.)
 */
export async function POST(request: Request) {
  if (!(await isAuthorized(request))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { tags?: unknown };
  let tags: CacheTag[] = ALL_CACHE_TAGS;
  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags) || !body.tags.every(isCacheTag)) {
      return Response.json(
        { error: `"tags" must be a list containing only: ${ALL_CACHE_TAGS.join(", ")}.` },
        { status: 400 },
      );
    }
    tags = body.tags;
  }

  // expire: 0 → the next request renders fresh content instead of serving
  // one more stale copy (the stale-while-revalidate default).
  for (const tag of tags) revalidateTag(tag, { expire: 0 });

  return Response.json({ ok: true, revalidated: tags });
}

async function isAuthorized(request: Request): Promise<boolean> {
  const secret = process.env.REVALIDATE_SECRET;
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (secret && token) return safeEqual(token, secret);
  // No bearer token: allow a signed-in admin (used by the CMS in Phase 4).
  return (await getAdminUser()) !== null;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
