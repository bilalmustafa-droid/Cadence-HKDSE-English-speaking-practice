import { NextResponse, type NextRequest } from "next/server";

/**
 * Mints a LiveKit access token server-side. If LiveKit env vars are absent,
 * returns { mock: true } so the room falls back to simulated mode.
 */
export async function POST(req: NextRequest) {
  const { room, identity, name } = await req.json().catch(() => ({}));
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.NEXT_PUBLIC_LIVEKIT_URL;

  if (!key || !secret || !url) {
    return NextResponse.json({ mock: true });
  }

  const { AccessToken } = await import("livekit-server-sdk");
  const at = new AccessToken(key, secret, { identity: identity ?? `user-${Date.now()}`, name });
  at.addGrant({ roomJoin: true, room: room ?? "cadence-room", canPublish: true, canSubscribe: true });
  const token = await at.toJwt();

  return NextResponse.json({ token, url });
}
