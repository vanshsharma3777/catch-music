import { NextRequest, NextResponse } from "next/server";

const ALLOWED = new Set(
  [
    "https://catchmusic.me",
    "http://localhost:3002", 
    "http://localhost:3001",
    process.env.JIO_SAVAAN_WORKER,
    ...(process.env.CORS_ALLOWED_ORIGINS?.split(",") ?? []),
  ]
    .map((o) => o?.trim().replace(/\/$/, ""))
    .filter((o): o is string => !!o)
);

function applyCors(res: NextResponse, origin: string, req: NextRequest) {
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Credentials", "true");
  res.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.headers.set(
    "Access-Control-Allow-Headers",
    req.headers.get("access-control-request-headers") ?? "Content-Type, Authorization"
  );
  res.headers.set("Access-Control-Expose-Headers", "X-Cache");
  res.headers.set("Access-Control-Max-Age", "86400");
  res.headers.append("Vary", "Origin");
  return res;
}

export function proxy(req: NextRequest) {
  const origin = req.headers.get("origin");
  const allowed = !!origin && ALLOWED.has(origin);

  if (req.method === "OPTIONS") {
    const res = new NextResponse(null, { status: 204 });
    return allowed ? applyCors(res, origin!, req) : res;
  }

  const res = NextResponse.next();
  return allowed ? applyCors(res, origin!, req) : res;
}

export const config = { matcher: "/api/:path*" };