import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkRateLimit,
  createAdminSessionToken,
  getExpectedAdminPasscode,
  isAdminAuthenticatedRequest,
  resetRateLimit,
  verifyPasscodeConstantTime,
} from "@/lib/server-auth";

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}

export async function GET() {
  const authenticated = await isAdminAuthenticatedRequest();
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateKey = `admin-auth:${ip}`;
  const limit = checkRateLimit(rateKey, 5, 15 * 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed login attempts. Try again in ${limit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: { pin?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!getExpectedAdminPasscode()) {
    return NextResponse.json(
      { error: "Staff authentication is not configured." },
      { status: 503 }
    );
  }

  const candidate = typeof body.pin === "string" ? body.pin.trim() : "";
  if (!candidate || candidate.length > 32) {
    return NextResponse.json({ error: "Passcode is required." }, { status: 400 });
  }

  if (!verifyPasscodeConstantTime(candidate)) {
    return NextResponse.json(
      { error: "Invalid staff passcode." },
      { status: 401 }
    );
  }

  resetRateLimit(rateKey);
  const token = createAdminSessionToken();
  const res = NextResponse.json({ authenticated: true });

  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60, // 8 hours
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
