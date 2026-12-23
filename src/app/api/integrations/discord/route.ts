import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { petSnapshot, petAction } from "@/lib/pets";
import { askAI } from "@/lib/ai";
import { PET_STAGES } from "@/lib/pet-catalog";
import { api, limit, PlatformError, text } from "@/lib/platform";
export const POST = (req: NextRequest) =>
  api(async () => {
    const secret = process.env.ASTRA_BOT_SECRET;
    if (!secret) throw new PlatformError("봇 연결이 설정되지 않았어요.", 503);
    const raw = await req.text();
    if (Buffer.byteLength(raw) > 16000)
      throw new PlatformError("요청이 너무 커요.", 413);
    const timestamp = req.headers.get("x-astra-timestamp") ?? "";
    const signature = req.headers.get("x-astra-signature") ?? "";
    const expected = createHmac("sha256", secret)
      .update(`${timestamp}.${raw}`)
      .digest("hex");
    if (
      !/^\d{10,13}$/.test(timestamp) ||
      Math.abs(Date.now() - Number(timestamp) * 1000) > 60_000 ||
      !/^[a-f0-9]{64}$/.test(signature) ||
      !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
    )
      throw new PlatformError("봇 인증에 실패했어요.", 401);
    let input: Record<string, unknown>;
    try {
      input = JSON.parse(raw);
    } catch {
      throw new PlatformError("요청을 확인해주세요.");
    }
    await limit("discord-bridge", 100);
    if (input.action === "game-finished") {
      const externalId = `discord:${text(input.eventId, 1, 100)}`;
      const title = text(input.title, 1, 100);
      const detail = text(input.summary, 1, 2500);
      await prisma.communityEvent.upsert({
        where: { externalId },
        create: {
          kind: "GAME_FINISHED",
          title,
          detail,
          source: "DISCORD",
          externalId,
          href: "/assistant",
          visibility: "PUBLIC",
        },
        update: {},
      });
      return { message: "공개된 게임 종료 기록을 연결했어요." };
    }
    const discordId = text(input.discordId, 10, 24);
    if (!/^\d+$/.test(discordId))
      throw new PlatformError("Discord 계정을 확인해주세요.");
    const account = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: "discord",
          providerAccountId: discordId,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            handle: true,
            points: true,
            role: true,
          },
        },
      },
    });
    if (!account)
      throw new PlatformError(
        "웹 프로필에서 Discord를 연결한 뒤 이용해주세요.",
        404,
      );
    const user = account.user;
    if (input.action === "pet-action") {
      if (
        ![
          "adopt",
          "feed",
          "play",
          "rest",
          "train",
          "explore",
          "evolve",
        ].includes(String(input.petAction))
      )
        throw new PlatformError("지원하지 않는 펫 행동이에요.");
      return petAction(user.id, {
        action: input.petAction,
        itemKey: input.itemKey ?? "star-kibble",
        requestKey: text(input.requestKey, 8, 80),
      });
    }
    if (input.action === "guide") {
      await limit(`ai:${user.id}`, 6);
      return askAI("guide", text(input.prompt, 1, 1500), user);
    }
    if (input.action !== "snapshot")
      throw new PlatformError("지원하지 않는 봇 요청이에요.");
    const snapshot = await petSnapshot(user.id);
    return {
      nickname: user.nickname ?? user.handle,
      points: user.points,
      pet: snapshot.pet
        ? {
            name: snapshot.pet.name,
            stage: PET_STAGES[snapshot.pet.stage].name,
            xp: snapshot.pet.xp,
            hunger: snapshot.pet.hunger,
            happiness: snapshot.pet.happiness,
            energy: snapshot.pet.energy,
          }
        : null,
    };
  });
