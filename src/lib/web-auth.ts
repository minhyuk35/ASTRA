import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PlatformError, body, limit, text, transaction } from "@/lib/platform";
import { grantWelcome } from "@/lib/welcome";

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}
async function verifyPassword(password: string, encoded: string) {
  const [salt, hash] = encoded.split(":");
  const actual = await derive(password, salt);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export async function webAuth(req: NextRequest, signup: boolean) {
  try {
    const input = await body(req);
    const email = text(input.email, 3, 200).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new PlatformError("이메일 형식을 확인해주세요.");
    const password = text(input.password, 10, 128);
    // Email-based throttling never trusts a client-provided forwarding header.
    await limit(`auth:${email}`, 8, 600);
    await limit("auth:global", 150, 600);
    let userId: string;
    if (signup) {
      const nickname = text(input.nickname, 2, 24);
      const passwordHash = await hashPassword(password);
      const user = await transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            nickname,
            name: nickname,
            handle: `explorer-${randomBytes(5).toString("hex")}`,
            credential: { create: { passwordHash } },
          },
        });
        await grantWelcome(tx, user.id);
        return user;
      });
      userId = user.id;
    } else {
      const user = await prisma.user.findUnique({
        where: { email },
        include: { credential: true },
      });
      // Perform scrypt even for unknown emails to reduce account enumeration.
      const valid = await verifyPassword(
        password,
        user?.credential?.passwordHash ??
          `${"0".repeat(32)}:${"0".repeat(128)}`,
      );
      if (!user?.credential || !valid)
        throw new PlatformError("이메일 또는 비밀번호가 맞지 않아요.", 401);
      userId = user.id;
    }
    const token = randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 30 * 86_400_000);
    await prisma.session.create({
      data: { userId, sessionToken: token, expires },
    });
    const secure = (process.env.NEXTAUTH_URL || req.nextUrl.origin).startsWith(
      "https:",
    );
    const response = NextResponse.json(
      { ok: true, redirect: "/station" },
      { status: signup ? 201 : 200 },
    );
    response.cookies.set(
      secure ? "__Secure-next-auth.session-token" : "next-auth.session-token",
      token,
      { httpOnly: true, sameSite: "lax", secure, path: "/", expires },
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof PlatformError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      {
        error: signup
          ? "이미 사용 중인 이메일 또는 닉네임이에요."
          : "로그인하지 못했어요. 다시 시도해주세요.",
      },
      { status: signup ? 409 : 500 },
    );
  }
}
