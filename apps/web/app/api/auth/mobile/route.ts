
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { NextResponse } from "next/server";
import { db } from "@repo/db";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { randomUUID } from "crypto";
import { AdapterUser } from "next-auth/adapters";

const client = new OAuth2Client();
const adapter = DrizzleAdapter(db);

const AUDIENCES = [
  process.env.GOOGLE_CLIENT_ID,         
  process.env.GOOGLE_WEB_CLIENT_ID,
  process.env.GOOGLE_IOS_CLIENT_ID,
  process.env.GOOGLE_ANDROID_CLIENT_ID,
].filter(Boolean) as string[];

// Allowed frontend and worker origins
const ALLOWED_ORIGINS = [
  "http://localhost:3002",
  "http://localhost:3001",
  process.env.JIO_SAVAAN_WORKER,
].filter(Boolean) as string[];

// Generate CORS headers dynamically
function getCorsHeaders(req: Request) {
  const origin = req.headers.get("origin");

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods":
      "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req),
  });
}

export async function POST(req: Request) {
  const corsHeaders = getCorsHeaders(req);

  const secret = process.env.MOBILE_JWT_SECRET;

  if (!secret || AUDIENCES.length === 0) {
    console.error(
      "Mobile auth env missing (MOBILE_JWT_SECRET / GOOGLE_*_CLIENT_ID)"
    );

    return NextResponse.json(
      { error: "Server misconfigured" },
      { status: 500, headers: corsHeaders }
    );
  }

  try {
    const { idToken } = await req.json().catch(() => ({}));

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json(
        { error: "idToken required" },
        { status: 400, headers: corsHeaders }
      );
    }

    let payload;

    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: AUDIENCES,
      });

      payload = ticket.getPayload();
    } catch (e) {
      console.error("Google verify failed:", (e as Error).message);

      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401, headers: corsHeaders }
      );
    }

    if (
      !payload?.email ||
      !payload.sub ||
      payload.email_verified === false
    ) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401, headers: corsHeaders }
      );
    }

    let user =
      (await adapter.getUserByAccount!({
        provider: "google",
        providerAccountId: payload.sub,
      })) ??
      (await adapter.getUserByEmail!(payload.email));

    if (!user) {
      user = await adapter.createUser!({
        id: randomUUID(),
        email: payload.email,
        name: payload.name ?? null,
        image: payload.picture ?? null,
        emailVerified: new Date(),
      } as AdapterUser);
    }

    // Link Google account if not already linked
    const linked = await adapter.getUserByAccount!({
      provider: "google",
      providerAccountId: payload.sub,
    });

    if (!linked) {
      await adapter.linkAccount!({
        userId: user.id,
        type: "oidc",
        provider: "google",
        providerAccountId: payload.sub,
      });
    }

    const token = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        picture: user.image,
      },
      secret,
      {
        expiresIn: "30d",
        algorithm: "HS256",
      }
    );

    return NextResponse.json(
      {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        },
      },
      {
        headers: corsHeaders,
      }
    );
  } catch (e) {
    console.error("Mobile auth failed:", e);

    return NextResponse.json(
      { error: "Auth failed" },
      { status: 500, headers: corsHeaders }
    );
  }
}
