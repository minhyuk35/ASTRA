import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  api,
  body,
  changePoints,
  currentUser,
  limit,
  once,
  PlatformError,
  requestKey,
  safeLink,
  text,
  transaction,
} from "@/lib/platform";
type Context = { params: { id: string } };
export const GET = (_req: NextRequest, { params }: Context) =>
  api(async () => {
    const session = await getServerSession(authOptions);
    const listing = await prisma.hubListing.findUnique({
      where: { id: params.id },
      include: {
        author: {
          select: {
            id: true,
            nickname: true,
            handle: true,
            image: true,
            bio: true,
          },
        },
        replies: {
          orderBy: { createdAt: "asc" },
          take: 100,
          include: {
            author: {
              select: { id: true, nickname: true, handle: true, image: true },
            },
          },
        },
        _count: { select: { saves: true } },
        saves: {
          where: { userId: session?.user?.id ?? "__guest__" },
          select: { userId: true },
        },
      },
    });
    if (!listing) throw new PlatformError("신호를 찾을 수 없어요.", 404);
    const { saves, ...result } = listing;
    return {
      ...result,
      saved: !!saves.length,
      isOwner: listing.authorId === session?.user?.id,
      authenticated: !!session?.user?.id,
    };
  });
export const POST = (req: NextRequest, { params }: Context) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    await limit(`hub-action:${user.id}`, 20);
    const key = `hub:${params.id}:${requestKey(input.requestKey)}`;
    return transaction((tx) =>
      once(tx, user.id, key, async () => {
        const listing = await tx.hubListing.findUnique({
          where: { id: params.id },
        });
        if (!listing) throw new PlatformError("신호를 찾을 수 없어요.", 404);
        if (input.action === "reply") {
          if (listing.status !== "OPEN")
            throw new PlatformError("마감된 글이에요.");
          const content = text(input.content, 2, 1000);
          await tx.hubReply.create({
            data: { listingId: params.id, authorId: user.id, content },
          });
          if (listing.authorId !== user.id)
            await tx.message.create({
              data: {
                type: "SYSTEM",
                title: `새 답글: ${listing.title.slice(0, 40)}`,
                preview: content.slice(0, 200),
                senderId: user.id,
                recipientId: listing.authorId,
              },
            });
          return { message: "답글을 남겼어요!" };
        }
        if (input.action === "save") {
          const existing = await tx.savedListing.findUnique({
            where: {
              userId_listingId: { userId: user.id, listingId: params.id },
            },
          });
          if (existing)
            await tx.savedListing.delete({
              where: {
                userId_listingId: { userId: user.id, listingId: params.id },
              },
            });
          else
            await tx.savedListing.create({
              data: { userId: user.id, listingId: params.id },
            });
          return {
            message: existing ? "보관함에서 뺐어요." : "내 보관함에 담았어요.",
          };
        }
        if (listing.authorId !== user.id)
          throw new PlatformError("작성자만 변경할 수 있어요.", 403);
        if (input.action === "promote") {
          if (listing.status !== "OPEN")
            throw new PlatformError("열린 글만 홍보할 수 있어요.");
          if (listing.featuredUntil && listing.featuredUntil > new Date())
            throw new PlatformError("이미 추천 영역에 노출 중이에요.");
          await changePoints(
            tx,
            user.id,
            -100,
            "허브 24시간 추천 노출",
            `${user.id}:${key}`,
          );
          const promoted = await tx.hubListing.updateMany({
            where: {
              id: params.id,
              status: "OPEN",
              OR: [
                { featuredUntil: null },
                { featuredUntil: { lte: new Date() } },
              ],
            },
            data: { featuredUntil: new Date(Date.now() + 86_400_000) },
          });
          if (!promoted.count)
            throw new PlatformError("이미 추천 노출이 시작됐어요.", 409);
          return {
            message:
              "100P로 24시간 추천 영역에 올렸어요. 실제 광고비 결제는 없어요.",
          };
        }
        if (input.action === "status") {
          if (!["OPEN", "CLOSED"].includes(String(input.status)))
            throw new PlatformError("상태를 확인해주세요.");
          await tx.hubListing.update({
            where: { id: params.id },
            data: { status: String(input.status) },
          });
          return { message: "모집 상태를 변경했어요." };
        }
        if (input.action === "edit") {
          await tx.hubListing.update({
            where: { id: params.id },
            data: {
              title: text(input.title, 3, 100),
              content: text(input.content, 10, 6000),
              link: safeLink(input.link),
              budget:
                typeof input.budget === "string"
                  ? input.budget.slice(0, 100)
                  : listing.budget,
              schedule:
                typeof input.schedule === "string"
                  ? input.schedule.slice(0, 120)
                  : listing.schedule,
            },
          });
          return { message: "글을 수정했어요." };
        }
        throw new PlatformError("알 수 없는 행동이에요.");
      }),
    );
  });
