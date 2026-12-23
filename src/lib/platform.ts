import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { createHash, randomUUID } from "crypto";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export class PlatformError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export type Tx = Prisma.TransactionClient;
export const dayKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
export function text(value: unknown, min = 1, max = 1000) {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  )
    throw new PlatformError(`${min}~${max}자로 입력해주세요.`);
  return value.trim();
}
export function integer(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new PlatformError("숫자 범위를 확인해주세요.");
  return value;
}
export function safeLink(value: unknown) {
  if (!value) return "";
  const result = text(value, 1, 500);
  try {
    if (!["https:", "http:"].includes(new URL(result).protocol))
      throw new Error();
  } catch {
    throw new PlatformError("http 또는 https 주소를 입력해주세요.");
  }
  return result;
}
export function checkOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    origin &&
    origin !== req.nextUrl.origin &&
    origin !== process.env.NEXTAUTH_URL
  )
    throw new PlatformError(
      "다른 사이트에서 보낸 요청은 허용되지 않아요.",
      403,
    );
  if (req.headers.get("sec-fetch-site") === "cross-site")
    throw new PlatformError("다시 사이트에서 시도해주세요.", 403);
}
export async function body(req: NextRequest) {
  checkOrigin(req);
  if (Number(req.headers.get("content-length") || 0) > 24_000)
    throw new PlatformError("요청이 너무 커요.", 413);
  const raw = await req.text();
  if (Buffer.byteLength(raw) > 24_000)
    throw new PlatformError("요청이 너무 커요.", 413);
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new Error();
    return parsed as Record<string, unknown>;
  } catch {
    throw new PlatformError("요청 내용을 확인해주세요.");
  }
}
export async function currentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    throw new PlatformError("로그인 후 이용해주세요.", 401);
  return session.user;
}
export async function api(fn: () => Promise<unknown>) {
  try {
    return NextResponse.json(await fn(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof PlatformError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002")
        return NextResponse.json(
          { error: "이미 처리됐거나 사용 중인 정보예요." },
          { status: 409 },
        );
      if (["P2034", "P2028"].includes(error.code))
        return NextResponse.json(
          { error: "다른 작업이 처리 중이에요. 잠시 뒤 다시 시도해주세요." },
          { status: 409 },
        );
      if (error.code === "P2025")
        return NextResponse.json(
          { error: "대상을 찾을 수 없어요." },
          { status: 404 },
        );
    }
    console.error(
      "[platform]",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { error: "처리 중 문제가 생겼어요. 다시 시도해주세요." },
      { status: 500 },
    );
  }
}
export const transaction = <T>(fn: (tx: Tx) => Promise<T>) =>
  prisma.$transaction(fn, { maxWait: 10_000, timeout: 15_000 });
export async function changePoints(
  tx: Tx,
  userId: string,
  amount: number,
  reason: string,
  reference: string,
) {
  if (!Number.isSafeInteger(amount))
    throw new PlatformError("포인트를 확인해주세요.");
  const result = await tx.user.updateMany({
    where: { id: userId, ...(amount < 0 ? { points: { gte: -amount } } : {}) },
    data: { points: { increment: amount } },
  });
  if (result.count !== 1) throw new PlatformError("포인트가 부족해요.");
  await tx.pointLedger.create({ data: { userId, amount, reason, reference } });
}
export async function once<T>(
  tx: Tx,
  userId: string,
  key: string,
  fn: () => Promise<T>,
): Promise<T> {
  const existing = await tx.activityClaim.findUnique({
    where: { userId_key: { userId, key } },
  });
  if (existing) return JSON.parse(existing.result) as T;
  const result = await fn();
  await tx.activityClaim.create({
    data: { userId, key, result: JSON.stringify(result) },
  });
  return result;
}
export function requestKey(value: unknown) {
  return value === undefined ? randomUUID() : text(value, 8, 80);
}
export async function limit(key: string, max: number, seconds = 60) {
  const slot = Math.floor(Date.now() / (seconds * 1000));
  const id = createHash("sha256").update(`${key}:${slot}`).digest("hex");
  const bucket = await prisma.rateBucket.upsert({
    where: { key: id },
    create: {
      key: id,
      count: 1,
      expiresAt: new Date((slot + 1) * seconds * 1000),
    },
    update: { count: { increment: 1 } },
  });
  if (bucket.count > max)
    throw new PlatformError("잠시 쉬었다가 다시 시도해주세요.", 429);
}
export async function communityEvent(
  tx: Tx,
  actorId: string,
  kind: string,
  title: string,
  href: string,
  detail = "",
  visibility = "PUBLIC",
) {
  return tx.communityEvent.create({
    data: { actorId, kind, title, href, detail, visibility },
  });
}
