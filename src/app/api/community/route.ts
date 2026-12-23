import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  api,
  body,
  changePoints,
  communityEvent,
  currentUser,
  limit,
  once,
  PlatformError,
  requestKey,
  text,
  transaction,
} from "@/lib/platform";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => {
    const session = await getServerSession(authOptions);
    const [events, people, notes] = await Promise.all([
      prisma.communityEvent.findMany({
        where: { visibility: "PUBLIC" },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { actor: { select: { nickname: true, handle: true } } },
      }),
      prisma.user.findMany({
        where: { handle: { not: null } },
        take: 30,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          nickname: true,
          handle: true,
          bio: true,
          image: true,
          pet: { select: { name: true, stage: true } },
          guild: { select: { guild: { select: { name: true, slug: true } } } },
        },
      }),
      prisma.spaceNote.findMany({
        where: { creativeConsent: true },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, content: true, createdAt: true },
      }),
    ]);
    return {
      events,
      people,
      notes,
      authenticated: !!session?.user?.id,
      currentUserId: session?.user?.id ?? null,
    };
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    await limit(`community:${user.id}`, 12, 600);
    const key = `community:${requestKey(input.requestKey)}`;
    return transaction((tx) =>
      once(tx, user.id, key, async () => {
        if (input.action === "note") {
          const content = text(input.content, 3, 150);
          const consent = input.creativeConsent === true;
          await changePoints(
            tx,
            user.id,
            -30,
            "우주 편지",
            `${user.id}:${key}`,
          );
          await tx.spaceNote.create({
            data: {
              authorId: user.id,
              content,
              creativeConsent: consent,
              posX: Math.random() * 80 + 10,
              posY: Math.floor(Math.random() * 3000) + 100,
            },
          });
          return {
            message: consent
              ? "공동 창작에 사용할 수 있는 우주 편지를 띄웠어요."
              : "우주 편지를 띄웠어요. 공동 창작에는 사용되지 않아요.",
          };
        }
        if (input.action === "message") {
          const recipientId = text(input.recipientId, 1, 100);
          if (recipientId === user.id)
            throw new PlatformError("다른 항해자에게 인사해보세요.");
          if (!(await tx.user.findUnique({ where: { id: recipientId } })))
            throw new PlatformError("항해자를 찾지 못했어요.", 404);
          const content = text(input.content, 2, 800);
          await tx.message.create({
            data: {
              type: "SYSTEM",
              senderId: user.id,
              recipientId,
              title: `${user.nickname ?? user.handle ?? "항해자"}님의 인사`,
              preview: content,
            },
          });
          return { message: "비공개 쪽지를 보냈어요." };
        }
        if (input.action === "intro") {
          const bio = text(input.bio, 2, 300);
          await tx.user.update({ where: { id: user.id }, data: { bio } });
          return { message: "프로필 소개를 저장했어요." };
        }
        throw new PlatformError("활동을 선택해주세요.");
      }),
    );
  });
