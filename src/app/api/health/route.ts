import { NextResponse } from "next/server";
import { getCacheBackendName } from "@/lib/cacheStore";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "AURA",
    cacheBackend: getCacheBackendName(),
    youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    upstashConfigured: Boolean(
      process.env.UPSTASH_REDIS_REST_URL?.trim() &&
        process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    ),
  });
}
