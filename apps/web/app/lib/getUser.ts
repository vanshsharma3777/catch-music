import jwt, { JwtPayload } from "jsonwebtoken";
import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { authOptions } from "./config/authOptions";

export type AuthSession = {
  user: {
    id: string;
    email: string | null;
    name: string | null;
    image: string | null;
  };
};

export async function getUser(req?: Request): Promise<AuthSession | null> {

  // 1. Try existing NextAuth session (Web)
  try {
    const session = await getServerSession(authOptions);

    if (session?.user?.email) {
      return {
        user: {
          id: (session.user as any).id ?? "",
          email: session.user.email,
          name: session.user.name ?? null,
          image: session.user.image ?? null,
        },
      };
    }
  } catch (error) {
    console.error("NextAuth session lookup failed:", error);
  }

  // 2. Read Authorization header (Mobile)
  let header: string | null = null;

  if (req) {
    header = req.headers.get("authorization");
  } else {
    try {
      const h = await headers();
      header = h.get("authorization");
    } catch {
      header = null;
    }
  }

  if (!header?.startsWith("Bearer ")) {
    return null;
  }

  // 3. Verify Mobile JWT
  try {
    const secret = process.env.MOBILE_JWT_SECRET;

    if (!secret) {
      console.error("MOBILE_JWT_SECRET is missing");
      return null;
    }

    const token = header.slice(7).trim();

    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    }) as JwtPayload;

    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }

    return {
      user: {
        id: payload.sub,
        email: payload.email,
        name: typeof payload.name === "string" ? payload.name : null,
        image: typeof payload.picture === "string" ? payload.picture : null,
      },
    };

  } catch (error) {
    console.error("Mobile JWT verification failed:", error);
    return null;
  }
}