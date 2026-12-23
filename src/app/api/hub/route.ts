import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HUB_KINDS } from "@/lib/hub-catalog";
import {
  api,
  body,
  communityEvent,
  currentUser,
  limit,
  once,
  PlatformError,
  requestKey,
  safeLink,
  text,
  transaction,
} from "@/lib/platform";
export const dynamic = "force-dynamic";
export const GET = (req: NextRequest) =>
  api(async () => {
    const kind = req.nextUrl.searchParams.get("kind");
    const q = (req.nextUrl.searchParams.get("q") || "").slice(0, 80);
    const session = await getServerSession(authOptions);
    const listings = await prisma.hubListing.findMany({
      where: {
        ...(HUB_KINDS.some((k) => k.key === kind) ? { kind: kind! } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { tags: { contains: q } },
                { content: { contains: q } },
              ],
            }
          : {}),
        ...(req.nextUrl.searchParams.get("saved") === "1"
          ? { saves: { some: { userId: session?.user?.id ?? "__guest__" } } }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 120,
      include: {
        author: {
          select: { id: true, nickname: true, handle: true, image: true },
        },
        _count: { select: { replies: true, saves: true } },
        saves: {
          where: { userId: session?.user?.id ?? "__guest__" },
          select: { userId: true },
        },
      },
    });
    return {
      kinds: HUB_KINDS,
      listings: listings
        .sort(
          (a, b) =>
            Number(!!b.featuredUntil && b.featuredUntil > new Date()) -
            Number(!!a.featuredUntil && a.featuredUntil > new Date()),
        )
        .slice(0, 60)
        .map(({ saves, ...listing }) => ({
          ...listing,
          saved: !!saves.length,
          featured:
            !!listing.featuredUntil && listing.featuredUntil > new Date(),
        })),
      authenticated: !!session?.user?.id,
    };
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    await limit(`hub:${user.id}`, 8, 3600);
    const kind = text(input.kind, 1, 20);
    if (!HUB_KINDS.some((k) => k.key === kind))
      throw new PlatformError("공간을 선택해주세요.");
    const title = text(input.title, 3, 100);
    const content = text(input.content, 10, 6000);
    const tags =
      typeof input.tags === "string"
        ? input.tags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 8)
            .join(",")
            .slice(0, 160)
        : "";
    const key = `listing:${requestKey(input.requestKey)}`;
    return transaction((tx) =>
      once(tx, user.id, key, async () => {
        const listing = await tx.hubListing.create({
          data: {
            authorId: user.id,
            kind,
            title,
            content,
            tags,
            budget: input.budget ? text(input.budget, 1, 100) : "",
            schedule: input.schedule ? text(input.schedule, 1, 120) : "",
            link: safeLink(input.link),
          },
        });
        await communityEvent(
          tx,
          user.id,
          `HUB_${kind}`,
          title,
          `/hub/${listing.id}`,
          content.slice(0, 160),
        );
        return { listing, message: "새로운 신호를 보냈어요!" };
      }),
    );
  });
