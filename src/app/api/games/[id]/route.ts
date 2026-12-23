import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CASES, SUSPECTS, cluesFor, type GameState } from "@/lib/game-catalog";
import {
  api,
  body,
  changePoints,
  communityEvent,
  currentUser,
  dayKey,
  integer,
  limit,
  once,
  PlatformError,
  requestKey,
  text,
  transaction,
} from "@/lib/platform";
type Context = { params: { id: string } };
export const GET = (_req: NextRequest, { params }: Context) =>
  api(async () => {
    const session = await getServerSession(authOptions);
    const room = await prisma.gameRoom.findUnique({
      where: { id: params.id },
      include: {
        participants: {
          include: {
            user: { select: { id: true, nickname: true, handle: true } },
          },
        },
      },
    });
    if (!room) throw new PlatformError("사건을 찾을 수 없어요.", 404);
    const state = JSON.parse(room.state) as GameState;
    const myId = session?.user?.id;
    return {
      id: room.id,
      title: room.title,
      status: room.status,
      round: room.round,
      description: CASES.find((c) => c.key === state.caseKey)?.description,
      isHost: room.hostId === myId,
      joined: room.participants.some((p) => p.userId === myId),
      authenticated: !!myId,
      participants: room.participants.map((p) => p.user),
      suspects: SUSPECTS,
      clues: cluesFor(state.culprit).slice(0, room.round),
      chat: state.chat,
      myVote: myId ? (state.votes[myId] ?? null) : null,
      votesCast: Object.keys(state.votes).length,
      culprit: room.status === "FINISHED" ? state.culprit : null,
      result: room.result,
    };
  });
export const POST = (req: NextRequest, { params }: Context) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    await limit(`game-action:${user.id}`, 30);
    const key = `room:${params.id}:${requestKey(input.requestKey)}`;
    return transaction((tx) =>
      once(tx, user.id, key, async () => {
        const room = await tx.gameRoom.findUnique({
          where: { id: params.id },
          include: {
            participants: {
              include: {
                user: { select: { id: true, nickname: true, handle: true } },
              },
            },
          },
        });
        if (!room) throw new PlatformError("사건을 찾을 수 없어요.", 404);
        const state = JSON.parse(room.state) as GameState;
        const joined = room.participants.some((p) => p.userId === user.id);
        const isHost = room.hostId === user.id;
        if (input.action === "join") {
          if (room.status !== "LOBBY")
            throw new PlatformError("시작하기 전 방에 참여해주세요.");
          if (room.participants.length >= 8)
            throw new PlatformError("최대 8명까지 참여할 수 있어요.");
          await tx.gameParticipant.upsert({
            where: { roomId_userId: { roomId: params.id, userId: user.id } },
            create: { roomId: params.id, userId: user.id },
            update: {},
          });
          const joinedRoom = await tx.gameRoom.updateMany({
            where: { id: room.id, version: room.version, status: "LOBBY" },
            data: { version: { increment: 1 } },
          });
          if (!joinedRoom.count)
            throw new PlatformError(
              "방 상태가 바뀌었어요. 다시 시도해주세요.",
              409,
            );
          return { message: "추리단에 합류했어요." };
        }
        if (!joined) throw new PlatformError("먼저 사건에 참여해주세요.", 403);
        if (room.status === "FINISHED")
          throw new PlatformError("이미 종료된 사건이에요.");
        let status = room.status;
        let round = room.round;
        let result = room.result;
        let message = "";
        if (input.action === "chat") {
          state.chat.push({
            name: user.nickname ?? user.handle ?? "항해자",
            content: text(input.content, 1, 300),
          });
          state.chat = state.chat.slice(-40);
          message = "이야기를 남겼어요.";
        } else if (input.action === "start" || input.action === "advance") {
          if (!isHost)
            throw new PlatformError("방장만 단서를 열 수 있어요.", 403);
          if (input.action === "start" && status !== "LOBBY")
            throw new PlatformError("이미 시작했어요.");
          if (input.action === "advance" && status !== "RUNNING")
            throw new PlatformError("먼저 사건을 시작해주세요.");
          if (round >= 3)
            throw new PlatformError(
              "모든 단서를 확인했어요. 투표 후 사건을 마무리해주세요.",
            );
          status = "RUNNING";
          round++;
          message = `${round}번째 단서가 열렸어요.`;
        } else if (input.action === "vote") {
          if (status !== "RUNNING" || round < 2)
            throw new PlatformError("두 번째 단서부터 추리할 수 있어요.");
          state.votes[user.id] = integer(input.suspect, 0, 2);
          message = "추리를 기록했어요. 종료 전에는 변경할 수 있어요.";
        } else if (input.action === "finish") {
          if (!isHost)
            throw new PlatformError("방장만 사건을 종료할 수 있어요.", 403);
          if (round < 3 || !Object.keys(state.votes).length)
            throw new PlatformError(
              "세 단서를 모두 열고 한 명 이상 추리를 남겨주세요.",
            );
          status = "FINISHED";
          const culprit = SUSPECTS[state.culprit];
          result = `사건: ${room.title}\n정답: ${culprit.name} (${culprit.role})\n근거: ${cluesFor(state.culprit).join(" ")}\n추리 기록:\n${room.participants.map((p) => `${p.user.nickname ?? p.user.handle}: ${state.votes[p.userId] !== undefined ? SUSPECTS[state.votes[p.userId]].name : "미참여"}`).join("\n")}`;
          for (const participant of room.participants) {
            if (state.votes[participant.userId] === undefined) continue;
            const id = participant.userId;
            await once(tx, id, `game-reward:${dayKey()}`, async () => {
              const reward = state.votes[id] === state.culprit ? 35 : 20;
              await changePoints(
                tx,
                id,
                reward,
                "별빛 추리 일일 보상",
                `${id}:game-reward:${dayKey()}`,
              );
              return { reward };
            });
          }
          await communityEvent(
            tx,
            user.id,
            "GAME_FINISHED",
            `${room.title} 사건 해결`,
            `/games/${room.id}`,
            `추리단 ${room.participants.length}명, 공개 단서 3개`,
          );
          message = "사건을 해결했어요. 보상은 하루 한 번만 지급돼요.";
        } else throw new PlatformError("행동을 선택해주세요.");
        const updated = await tx.gameRoom.updateMany({
          where: { id: room.id, version: room.version },
          data: {
            state: JSON.stringify(state),
            status,
            round,
            result,
            version: { increment: 1 },
          },
        });
        if (!updated.count)
          throw new PlatformError(
            "다른 추리가 먼저 도착했어요. 다시 시도해주세요.",
            409,
          );
        return { message };
      }),
    );
  });
