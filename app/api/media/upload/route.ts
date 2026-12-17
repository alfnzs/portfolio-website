import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { assertAdmin } from "@/lib/auth";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/admin/media";

/**
 * Issues short-lived Vercel Blob upload tokens to the signed-in admin, so
 * files go straight from the browser to Blob (no server body-size limit).
 * The finished upload is recorded by the registerMedia Server Action, which
 * re-checks it with Blob. No onUploadCompleted callback: it can't reach
 * localhost, and registerMedia covers it everywhere.
 */
export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json(
      { error: "Uploads aren't set up yet: add BLOB_READ_WRITE_TOKEN (see docs/VERCEL_SETUP.md)." },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) return Response.json({ error: "Invalid request." }, { status: 400 });

  try {
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        await assertAdmin();
        if (pathname.includes("..") || pathname.length > 200) throw new Error("Invalid file name.");
        return {
          allowedContentTypes: [...UPLOAD_TYPES],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload refused.";
    const status = /authorized|sign in/i.test(message) ? 401 : 400;
    return Response.json({ error: message }, { status });
  }
}
