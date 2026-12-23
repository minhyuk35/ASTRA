import { NextRequest } from "next/server";
import { api, body, currentUser, text } from "@/lib/platform";
import { activitySnapshot, claimActivity, QUESTS } from "@/lib/activities";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => {
    try {
      const user = await currentUser();
      return activitySnapshot(user.id);
    } catch (error) {
      if ((error as { status?: number }).status === 401)
        return {
          authenticated: false,
          quests: QUESTS.map((q) => ({ ...q, progress: 0, claimed: false })),
          points: 0,
          ledger: [],
        };
      throw error;
    }
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    return {
      ...(await claimActivity(user.id, text(input.action, 1, 20))),
      ...(await activitySnapshot(user.id)),
    };
  });
