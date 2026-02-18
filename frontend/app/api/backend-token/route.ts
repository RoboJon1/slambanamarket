import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { SignJWT } from "jose";
import { authOptions } from "@/lib/auth";

const secret = new TextEncoder().encode(process.env.BACKEND_JWT_SECRET ?? "");

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.name) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const now = Math.floor(Date.now() / 1000);
  const token = await new SignJWT({
    discord_user_id: session.user.id,
    discord_username: session.user.name,
    discord_avatar_url: session.user.image ?? null
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 10)
    .setIssuer(process.env.BACKEND_JWT_ISSUER ?? "slambanamarket-frontend")
    .setAudience(process.env.BACKEND_JWT_AUDIENCE ?? "slambanamarket-backend")
    .sign(secret);

  return NextResponse.json({ token });
}
