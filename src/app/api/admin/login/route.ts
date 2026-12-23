import { NextRequest, NextResponse } from "next/server";
import { getAdminToken, ADMIN_COOKIE } from "@/lib/admin-auth";
import { createHash, timingSafeEqual } from "crypto";
import { body, limit, PlatformError } from "@/lib/platform";

export async function POST(req: NextRequest) {
  try {
    const input = await body(req);
    await limit("admin-login", 10, 600);
    const expected = process.env.ASTRA_ADMIN_PASSWORD;
    if (!expected || expected.length < 12)
      throw new PlatformError("관리자 로그인이 설정되지 않았어요.", 503);
    const password = typeof input.password === "string" ? input.password : "";
    const valid = timingSafeEqual(
      createHash("sha256").update(password).digest(),
      createHash("sha256").update(expected).digest(),
    );

    if (
      input.username !== (process.env.ASTRA_ADMIN_USERNAME || "astra") ||
      !valid
    ) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, getAdminToken(), {
      httpOnly: true,
      sameSite: "strict",
      secure: (process.env.NEXTAUTH_URL || req.nextUrl.origin).startsWith(
        "https:",
      ),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof PlatformError
            ? error.message
            : "로그인하지 못했어요.",
      },
      { status: error instanceof PlatformError ? error.status : 500 },
    );
  }
}
