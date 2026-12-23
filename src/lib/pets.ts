import { prisma } from "@/lib/prisma";
import {
  ACTION_COOLDOWNS,
  PET_ITEMS,
  PET_STAGES,
  clampStat,
  liveStats,
} from "@/lib/pet-catalog";
import {
  PlatformError,
  changePoints,
  communityEvent,
  once,
  requestKey,
  text,
  transaction,
  type Tx,
} from "@/lib/platform";

export async function petSnapshot(userId: string) {
  const [stored, inventory, memories, user] = await Promise.all([
    prisma.webPet.findUnique({ where: { userId } }),
    prisma.petInventory.findMany({ where: { userId } }),
    prisma.petMemory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { points: true } }),
  ]);
  const pet = stored ? liveStats(stored) : null;
  const next = pet ? PET_STAGES[pet.stage + 1] : null;
  return {
    pet,
    inventory,
    memories,
    points: user?.points ?? 0,
    next: next ?? null,
    canEvolve: !!(
      pet &&
      next &&
      pet.xp >= next.xp &&
      pet.careCount >= next.care &&
      pet.adventures >= next.adventures
    ),
    items: PET_ITEMS,
    stages: PET_STAGES,
    cooldowns: ACTION_COOLDOWNS,
  };
}

async function memory(tx: Tx, userId: string, kind: string, content: string) {
  await tx.petMemory.create({ data: { userId, kind, content } });
}

export async function petAction(
  userId: string,
  input: Record<string, unknown>,
) {
  const action = text(input.action, 1, 20);
  const key = `pet:${requestKey(input.requestKey)}`;
  return transaction((tx) =>
    once(tx, userId, key, async () => {
      if (action === "adopt") {
        if (await tx.webPet.findUnique({ where: { userId } }))
          throw new PlatformError("이미 함께하는 루미가 있어요.", 409);
        await tx.webPet.create({
          data: { userId, name: input.name ? text(input.name, 1, 20) : "루미" },
        });
        await tx.petInventory.upsert({
          where: { userId_itemKey: { userId, itemKey: "star-kibble" } },
          create: { userId, itemKey: "star-kibble", quantity: 3 },
          update: { quantity: { increment: 3 } },
        });
        await memory(
          tx,
          userId,
          "ADOPT",
          "작은 별의 알을 만났어요. 세 번의 보살핌으로 첫 부화를 준비해봐요.",
        );
        await communityEvent(
          tx,
          userId,
          "PET_ADOPT",
          "새로운 별여우와 첫 만남",
          "/pets",
        );
        return { message: "루미의 알과 사료 3개를 받았어요!" };
      }
      const stored = await tx.webPet.findUnique({ where: { userId } });
      if (!stored) throw new PlatformError("먼저 루미를 입양해주세요.");
      const pet = liveStats(stored);
      const now = new Date();
      let message = "";
      let data: Record<string, string | number | Date> = {
        hunger: pet.hunger,
        happiness: pet.happiness,
        energy: pet.energy,
        lastTickAt: now,
      };
      if (action === "feed") {
        const item = PET_ITEMS.find(
          (i) => i.key === input.itemKey && i.kind === "FOOD",
        );
        if (!item) throw new PlatformError("먹이를 선택해주세요.");
        if (pet.hunger >= 95)
          throw new PlatformError("지금은 배가 불러요. 놀거나 탐험해봐요.");
        const used = await tx.petInventory.updateMany({
          where: { userId, itemKey: item.key, quantity: { gte: 1 } },
          data: { quantity: { decrement: 1 } },
        });
        if (!used.count)
          throw new PlatformError("먹이가 없어요. 상점에서 구매해주세요.");
        data = {
          ...data,
          hunger: clampStat(pet.hunger + item.hunger),
          happiness: clampStat(pet.happiness + item.happiness),
          energy: clampStat(pet.energy + item.energy),
          xp: pet.xp + item.xp,
          careCount: pet.careCount + 1,
        };
        message = `${item.name}를 맛있게 먹었어요. 성장 +${item.xp}!`;
      } else if (["play", "train", "rest", "explore"].includes(action)) {
        const kind = action as keyof typeof ACTION_COOLDOWNS;
        const lastKey = {
          play: "lastPlayAt",
          train: "lastTrainAt",
          rest: "lastRestAt",
          explore: "lastExploreAt",
        }[kind] as
          | "lastPlayAt"
          | "lastTrainAt"
          | "lastRestAt"
          | "lastExploreAt";
        const last = pet[lastKey];
        const seconds = last
          ? Math.ceil(
              (ACTION_COOLDOWNS[kind] * 1000 -
                (now.getTime() - last.getTime())) /
                1000,
            )
          : 0;
        if (seconds > 0)
          throw new PlatformError(`${seconds}초 뒤 다시 할 수 있어요.`, 429);
        const cost = { play: 8, train: 12, rest: 0, explore: 18 }[kind];
        if (pet.energy < cost)
          throw new PlatformError("에너지가 부족해요. 쉬거나 우유를 먹어봐요.");
        if (kind === "explore" && pet.stage === 0)
          throw new PlatformError("부화한 뒤 함께 탐험할 수 있어요.");
        const xp = { play: 8, train: 14, rest: 3, explore: 20 }[kind];
        data = {
          ...data,
          [lastKey]: now,
          xp: pet.xp + xp,
          careCount: pet.careCount + 1,
          hunger: clampStat(pet.hunger - (kind === "rest" ? 0 : 8)),
          energy: clampStat(pet.energy - cost + (kind === "rest" ? 40 : 0)),
          happiness: clampStat(
            pet.happiness + (kind === "play" ? 18 : kind === "train" ? -3 : 5),
          ),
        };
        message = {
          play: "별빛 공을 쫓아 폴짝! 친밀한 시간이 쌓였어요.",
          train: "작은 별자리 훈련을 마쳤어요!",
          rest: "달빛 아래 편안히 쉬었어요. 에너지 +40!",
          explore: "작은 운석을 발견했어요! 25P와 성장 20을 얻었어요.",
        }[kind];
        if (kind === "explore") {
          data.adventures = pet.adventures + 1;
          await changePoints(tx, userId, 25, "루미 탐험", `${userId}:${key}`);
        }
      } else if (action === "evolve") {
        const next = PET_STAGES[pet.stage + 1];
        if (!next) throw new PlatformError("이미 최종 진화한 별의 수호자예요.");
        if (
          pet.xp < next.xp ||
          pet.careCount < next.care ||
          pet.adventures < next.adventures
        )
          throw new PlatformError("성장·보살핌·탐험 조건을 더 채워주세요.");
        data = { ...data, stage: pet.stage + 1, energy: 100, happiness: 100 };
        message = `${next.name}(으)로 진화했어요! 함께한 시간이 새로운 빛이 되었어요.`;
        await changePoints(
          tx,
          userId,
          (pet.stage + 1) * 50,
          "루미 진화 축하",
          `${userId}:evolution:${pet.stage + 1}`,
        );
        await communityEvent(
          tx,
          userId,
          "PET_EVOLVE",
          `${pet.name}, ${next.name}(으)로 진화`,
          "/pets",
        );
      } else if (action === "rename") {
        data.name = text(input.name, 1, 20);
        message = `이제 ${data.name}(이)라고 불러주세요.`;
      } else if (action === "decorate") {
        const itemKey = text(input.itemKey, 1, 40);
        if (itemKey !== "observatory") {
          if (
            !PET_ITEMS.some((i) => i.key === itemKey && i.kind === "DECORATION")
          )
            throw new PlatformError("방을 선택해주세요.");
          const owned = await tx.petInventory.findUnique({
            where: { userId_itemKey: { userId, itemKey } },
          });
          if (!owned?.quantity)
            throw new PlatformError("아직 구매하지 않은 방이에요.");
        }
        data.habitat = itemKey;
        message = "루미의 방을 꾸몄어요!";
      } else throw new PlatformError("알 수 없는 행동이에요.");
      const updated = await tx.webPet.updateMany({
        where: { userId, version: stored.version },
        data: { ...data, version: { increment: 1 } },
      });
      if (!updated.count)
        throw new PlatformError(
          "다른 행동이 처리 중이에요. 다시 시도해주세요.",
          409,
        );
      await memory(tx, userId, action.toUpperCase(), message);
      return { message };
    }),
  );
}
