import { NextRequest } from "next/server";
import {
  api,
  body,
  changePoints,
  currentUser,
  integer,
  once,
  PlatformError,
  requestKey,
  transaction,
} from "@/lib/platform";
import { PET_ITEMS } from "@/lib/pet-catalog";
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    const item = PET_ITEMS.find((i) => i.key === input.itemKey);
    if (!item) throw new PlatformError("상품을 찾을 수 없어요.");
    const quantity = integer(
      input.quantity ?? 1,
      1,
      item.kind === "DECORATION" ? 1 : 20,
    );
    const key = `purchase:${requestKey(input.requestKey)}`;
    return transaction((tx) =>
      once(tx, user.id, key, async () => {
        const existing = await tx.petInventory.findUnique({
          where: { userId_itemKey: { userId: user.id, itemKey: item.key } },
        });
        if (item.kind === "DECORATION" && existing?.quantity)
          throw new PlatformError("이미 보유한 방이에요.");
        await changePoints(
          tx,
          user.id,
          -item.price * quantity,
          `${item.name} ${quantity}개 구매`,
          `${user.id}:${key}`,
        );
        if (item.kind === "DECORATION") {
          // The unique key also prevents two concurrent first purchases.
          await tx.petInventory.create({
            data: { userId: user.id, itemKey: item.key, quantity: 1 },
          });
        } else
          await tx.petInventory.upsert({
            where: { userId_itemKey: { userId: user.id, itemKey: item.key } },
            create: { userId: user.id, itemKey: item.key, quantity },
            update: { quantity: { increment: quantity } },
          });
        const balance = await tx.user.findUnique({
          where: { id: user.id },
          select: { points: true },
        });
        return {
          message: `${item.name} 구매 완료!`,
          points: balance?.points ?? 0,
        };
      }),
    );
  });
export const GET = () => api(async () => ({ items: PET_ITEMS }));
