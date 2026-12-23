import { prisma } from "@/lib/prisma";
import {
  dayKey,
  PlatformError,
  changePoints,
  communityEvent,
  once,
  transaction,
} from "@/lib/platform";

import { QUESTS } from "@/lib/activity-catalog";
export { QUESTS } from "@/lib/activity-catalog";
export async function activitySnapshot(userId: string) {
  const day = dayKey();
  const since = new Date(`${day}T00:00:00+09:00`);
  const [claims, memories, posts, listings, user, ledger] = await Promise.all([
    prisma.activityClaim.findMany({
      where: { userId, key: { startsWith: `daily:${day}:` } },
      select: { key: true },
    }),
    prisma.petMemory.findMany({
      where: {
        userId,
        createdAt: { gte: since },
        kind: { in: ["FEED", "PLAY", "EXPLORE"] },
      },
      select: { kind: true },
    }),
    prisma.post.count({
      where: { authorId: userId, createdAt: { gte: since } },
    }),
    prisma.hubListing.count({
      where: { authorId: userId, createdAt: { gte: since } },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { points: true } }),
    prisma.pointLedger.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);
  const claimed = new Set(claims.map((c) => c.key));
  return {
    authenticated: true,
    day,
    points: user?.points ?? 0,
    checkedIn: claimed.has(`daily:${day}:checkin`),
    bonusClaimed: claimed.has(`daily:${day}:bonus`),
    ledger,
    quests: QUESTS.map((quest) => ({
      ...quest,
      progress:
        quest.key === "post"
          ? Math.min(posts, 1)
          : quest.key === "hub"
            ? Math.min(listings, 1)
            : Number(memories.some((m) => m.kind.toLowerCase() === quest.key)),
      claimed: claimed.has(`daily:${day}:${quest.key}`),
    })),
  };
}
export async function claimActivity(userId: string, action: string) {
  const day = dayKey();
  if (!["checkin", "bonus", ...QUESTS.map((q) => q.key)].includes(action))
    throw new PlatformError("퀘스트를 선택해주세요.");
  const state = await activitySnapshot(userId);
  if (
    action !== "checkin" &&
    action !== "bonus" &&
    !state.quests.find((q) => q.key === action)?.progress
  )
    throw new PlatformError("먼저 활동을 완료해주세요.");
  if (action === "bonus" && !state.quests.every((q) => q.claimed))
    throw new PlatformError("일일 퀘스트 보상을 모두 받은 뒤 받을 수 있어요.");
  return transaction((tx) =>
    once(tx, userId, `daily:${day}:${action}`, async () => {
      const reward =
        action === "checkin"
          ? 100
          : action === "bonus"
            ? 150
            : QUESTS.find((q) => q.key === action)!.reward;
      await changePoints(
        tx,
        userId,
        reward,
        action === "checkin"
          ? "일일 출석"
          : action === "bonus"
            ? "일일 퀘스트 완주"
            : "일일 퀘스트",
        `${userId}:daily:${day}:${action}`,
      );
      if (action === "checkin") {
        await tx.attendance.upsert({
          where: {
            userId_date: { userId, date: new Date(`${day}T00:00:00Z`) },
          },
          create: {
            userId,
            date: new Date(`${day}T00:00:00Z`),
            points: reward,
          },
          update: {},
        });
        await tx.petInventory.upsert({
          where: { userId_itemKey: { userId, itemKey: "star-kibble" } },
          create: { userId, itemKey: "star-kibble", quantity: 1 },
          update: { quantity: { increment: 1 } },
        });
      }
      if (action === "bonus")
        await communityEvent(
          tx,
          userId,
          "QUEST_COMPLETE",
          "오늘의 모든 항해 임무를 완수했어요",
          "/quests",
        );
      return {
        message: `${reward}P${action === "checkin" ? "와 사료 1개" : ""}를 받았어요!`,
      };
    }),
  );
}
