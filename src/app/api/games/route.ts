import { NextRequest } from "next/server";
import { randomInt } from "crypto";
import { prisma } from "@/lib/prisma";
import { CASES, type GameState } from "@/lib/game-catalog";
import {
  api,
  body,
  currentUser,
  limit,
  PlatformError,
  requestKey,
  once,
  transaction,
} from "@/lib/platform";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => ({
    rooms: await prisma.gameRoom.findMany({
      orderBy: { createdAt: "desc" },
      take: 24,
      select: {
        id: true,
        title: true,
        status: true,
        round: true,
        createdAt: true,
        host: { select: { nickname: true, handle: true } },
        _count: { select: { participants: true } },
      },
    }),
    cases: CASES,
  }));
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    await limit(`new-game:${user.id}`, 5, 3600);
    const story = CASES.find((c) => c.key === input.caseKey);
    if (!story) throw new PlatformError("사건을 선택해주세요.");
    return transaction((tx) =>
      once(tx, user.id, `game:${requestKey(input.requestKey)}`, async () => {
        const state: GameState = {
          caseKey: story.key,
          culprit: randomInt(3),
          votes: {},
          chat: [],
        };
        const room = await tx.gameRoom.create({
          data: {
            hostId: user.id,
            title: story.title,
            state: JSON.stringify(state),
            participants: { create: { userId: user.id } },
          },
        });
        return { roomId: room.id, message: "사건 수첩을 열었어요." };
      }),
    );
  });
