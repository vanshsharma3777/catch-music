import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { getUser } from "../../lib/getUser";
import { decodeHtml } from "../../lib/decodeHtml";
import { getRedis } from "../../lib/config/redis";

export const dynamic = "force-dynamic";

const LYRICS_TTL_SECONDS = 60 * 60 * 24 * 7;
const MISS_TTL_SECONDS = 60 * 10; 
const UPSTREAM_TIMEOUT_MS = 8_000;

const BASE = process.env.LIRIQO_BASE_URL ?? "";
const PATH = process.env.LIRIQO_LYRICS_PATH ?? "/lyrics";

export type TimedLine = {
  id: number;
  text: string;
  start: number; 
  end: number; 
  isBackground: boolean;
  isInstrumental: boolean;
  songPart?: string;
};

export type LyricsPayload = {
  found: boolean;
  songId: string;
  provider?: string;
  syncLevel?: string; 
  plain: string;
  timed: TimedLine[];
};

const cacheKey = (id: string) => `lyrics:v1:${id}`;
const inflight = new Map<string, Promise<LyricsPayload>>();

const cleanTitle = (t: string) =>
  decodeHtml(t).replace(/\s*[\(\[]\s*from\s+["'].*?["']\s*[\)\]]/i, "").trim();

/** Keep only what the UI needs, so Redis entries stay small. */
function shape(songId: string, raw: any): LyricsPayload {
  const src = raw?.primary ?? raw;
  const plain = typeof src?.plain === "string" ? src.plain : "";
 
const timed: TimedLine[] = (Array.isArray(src?.timed) ? src.timed : [])
  .filter((l: any) => typeof l?.text === "string")
  .map((l: any, i: number) => ({
          id: Number.isFinite(l.id) ? l.id : i,
          text: l.text,
          start: Number(l.start) || 0,
          end: Number(l.end) || 0,
          isBackground: !!l.isBackground,
          isInstrumental: !!l.isInstrumental,
          ...(l.songPart ? { songPart: String(l.songPart) } : {}),
        }))
  .sort((a: TimedLine, b: TimedLine) => a.start - b.start);


  if (!plain && timed.length === 0) {
    return { found: false, songId, plain: "", timed: [] };
  }
  return {
    found: true,
    songId,
    provider: src?.provider,
    syncLevel: src?.syncLevel,
    plain,
    timed,
  };
}

async function fetchUpstream(
  songId: string,
  title: string,
  artist: string,
  videoId?: string
): Promise<LyricsPayload> {
  const res = await axios.get(`${BASE}${PATH}`, {
    timeout: UPSTREAM_TIMEOUT_MS,
    params: {
      ...(videoId ? { videoId } : {}),
      title,
      artist,
      mode: "quality",
    },
    validateStatus: (s) => s < 500, 
  });
  if (res.status >= 400) return { found: false, songId, plain: "", timed: [] };
  return shape(songId, res.data);
}

export async function GET(request: NextRequest) {
    console.log("hit /lyrics")
  const session = await getUser(request);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "Unauthorized!" }, { status: 401 });
  }
  if (!BASE) {
    return NextResponse.json(
      { success: false, error: "LIRIQO_BASE_URL is not configured" },
      { status: 500 }
    );
  }

  const sp = request.nextUrl.searchParams;
  const songId = (sp.get("id") ?? "").trim().slice(0, 200);
  const title = cleanTitle((sp.get("title") ?? "").slice(0, 300));
  const artist = decodeHtml((sp.get("artist") ?? "").slice(0, 300)).trim();
  const videoId = (sp.get("videoId") ?? "").trim().slice(0, 20) || undefined;

  if (!songId || (!title && !videoId)) {
    return NextResponse.json({ success: false, error: "id and title are required" }, { status: 400 });
  }

   const key = cacheKey(songId);
let redis: ReturnType<typeof getRedis> | null = null;
try {
  redis = getRedis();
} catch (e) {
  console.error("Redis unavailable, skipping lyrics cache:", e);
}

try {
  if (redis) {
    try {
      const raw = await redis.get(key);
      if (raw) {
        return NextResponse.json(
          { success: true, source: "redis", data: JSON.parse(raw) as LyricsPayload },
          { headers: { "X-Cache": "HIT" } }
        );
      }
    } catch (e) {
      console.error("Redis lyrics read failed:", e);
    }
  }

  console.log("LiriQo configuration:", {
  baseUrl: process.env.LIRIQO_BASE_URL,
  lyricsPath: process.env.LIRIQO_LYRICS_PATH,
  deployment: process.env.DEPLOYMENT_ID,
});
  let pending = inflight.get(key);
  if (!pending) {
    pending = fetchUpstream(songId, title, artist, videoId).finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  const data = await pending;
  console.log("Lyrics result:", {
  found: data.found,
});
  if (redis) {
    await redis
      .set(key, JSON.stringify(data), "EX", data.found ? LYRICS_TTL_SECONDS : MISS_TTL_SECONDS)
      .catch((e) => console.error("Redis lyrics write failed:", e));
  }

  return NextResponse.json(
    { success: true, source: "upstream", data },
    { headers: { "X-Cache": "MISS" } }
  );
} catch (err: any) {
  console.error("[/api/lyrics]", err?.message || err);
  return NextResponse.json({ success: false, error: "Lyrics unavailable" }, { status: 502 });
}
}