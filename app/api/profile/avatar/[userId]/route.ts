import { NextRequest, NextResponse } from "next/server";
import { downloadPrivateFile } from "@/backend/supabase/storage";
import { STORAGE_BUCKETS } from "@/shared/constants";

export const runtime = "nodejs";

/** GET /api/profile/avatar/[userId] — serve cropped JPEG avatar without expiring URLs. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  if (!userId || !/^[A-Za-z0-9_-]{4,64}$/.test(userId)) {
    return new NextResponse(null, { status: 404 });
  }

  const file = await downloadPrivateFile(
    STORAGE_BUCKETS.COMCARDS,
    `avatars/${userId}/avatar.jpg`
  );

  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(file, {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
