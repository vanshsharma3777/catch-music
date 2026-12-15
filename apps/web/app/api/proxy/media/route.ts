import { NextRequest } from "next/server";
import { fail, requireUser } from "../../../lib/api/http";

const HOST_OK = /(^|\.)saavncdn\.com$/i;

function parse(raw: string | null): URL | null {
  try {
    const u = new URL(raw ?? "");
    return u.protocol === "https:" && !u.username && !u.password && HOST_OK.test(u.hostname) ? u : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;

  let target = parse(new URL(request.url).searchParams.get("url"));
  if (!target) return fail(400, "URL not allowed", "BAD_URL");

  const range = request.headers.get("range");
  let upstream: Response | null = null;

  // follow redirects manually so every hop is re-validated
  for (let hop = 0; hop < 4; hop++) {
    upstream = await fetch(target, {
      headers: range ? { Range: range } : {},
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    if (!upstream) return fail(502, "Upstream unreachable", "UPSTREAM");

    if (upstream.status >= 300 && upstream.status < 400) {
      const next = parse(new URL(upstream.headers.get("location") ?? "", target).toString());
      if (!next) return fail(400, "Redirect not allowed", "BAD_REDIRECT");
      target = next;
      continue;
    }
    break;
  }
  if (!upstream || !upstream.ok) return fail(502, "Upstream error", "UPSTREAM");

  const headers = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("Cache-Control", "private, max-age=3600");
  return new Response(upstream.body, { status: upstream.status, headers });
}