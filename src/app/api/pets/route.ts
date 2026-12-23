import { NextRequest } from "next/server";
import { api, body, currentUser, limit } from "@/lib/platform";
import { petAction, petSnapshot } from "@/lib/pets";
import { PET_ITEMS, PET_STAGES } from "@/lib/pet-catalog";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => {
    try {
      const user = await currentUser();
      return { ...(await petSnapshot(user.id)), authenticated: true };
    } catch (error) {
      if ((error as { status?: number }).status === 401)
        return {
          authenticated: false,
          pet: null,
          items: PET_ITEMS,
          stages: PET_STAGES,
          inventory: [],
          memories: [],
          points: 0,
        };
      throw error;
    }
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    await limit(`pet:${user.id}`, 30);
    const result = await petAction(user.id, await body(req));
    return { ...result, ...(await petSnapshot(user.id)), authenticated: true };
  });
