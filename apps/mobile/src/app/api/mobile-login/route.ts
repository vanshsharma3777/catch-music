import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { db, users } from "@repo/db";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

const googleClient = new OAuth2Client();

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json();

    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json(
        { error: "Google ID token required" },
        { status: 400 }
      );
    }

    const jwtSecret = process.env.MOBILE_JWT_SECRET;
    const googleClientId = process.env.GOOGLE_CLIENT_ID;

    if (!jwtSecret || !googleClientId) {
      console.error("Authentication environment variables missing");

      return NextResponse.json(
        { error: "Authentication configuration error" },
        { status: 500 }
      );
    }

    // 1. Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: googleClientId,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return NextResponse.json(
        { error: "Invalid Google account" },
        { status: 401 }
      );
    }

    // 2. Find existing database user
    const email = payload.email.toLowerCase();

    const found = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const user = found[0];

    if (!user) {
      return NextResponse.json(
        { error: "Account not found. Please register first." },
        { status: 403 }
      );
    }

    // 3. Generate your own mobile JWT
    const token = jwt.sign(
      {
        sub: user.id,
        email: email,
        name: payload.name ?? null,
        picture: payload.picture ?? null,
      },
      jwtSecret,
      {
        expiresIn: "30d",
        algorithm: "HS256",
      }
    );

    // 4. Return token to mobile app
    return NextResponse.json(
      {
        success: true,
        token,
        tokenType: "Bearer",
        expiresIn: 30 * 24 * 60 * 60,
      },
      {
        headers: {
          "Cache-Control": "no-store",
          Pragma: "no-cache",
        },
      }
    );

  } catch (error) {
    console.error("Mobile Google login failed:", error);

    return NextResponse.json(
      { error: "Google authentication failed" },
      { status: 401 }
    );
  }
}
