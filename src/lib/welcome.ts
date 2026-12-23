import type { Prisma } from "@prisma/client";

export async function grantWelcome(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const reference = `welcome:${userId}`;
  if (await tx.pointLedger.findUnique({ where: { reference } })) return;
  await tx.user.update({
    where: { id: userId },
    data: { points: { increment: 300 } },
  });
  await tx.pointLedger.create({
    data: { userId, amount: 300, reason: "첫 항해 지원금", reference },
  });
}
