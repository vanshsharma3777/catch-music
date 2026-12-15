import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { getUser } from "../../../../lib/getUser";

export async function POST(req: Request) {
  const session = await getUser(req);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id, email, name, image } = session.user;
  const token = jwt.sign({ sub: id, email, name, picture: image }, process.env.MOBILE_JWT_SECRET!, {
    expiresIn: "30d",
    algorithm: "HS256",
  });
  return NextResponse.json({ token });
}