import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { askAI } from "@/lib/ai";
import { AI_MODES } from "@/lib/ai-catalog";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { api, body, limit, text } from "@/lib/platform";
export const POST = (req: NextRequest) =>
  api(async () => {
    const session = await getServerSession(authOptions);
    const input = await body(req);
    if (session?.user) await limit(`ai:${session.user.id}`, 6);
    else await limit("ai:guest", 40);
    const mode = text(input.mode, 1, 30);
    const adminOverride =
      mode === "moderation" && (await isAdminAuthenticated());
    const actor = adminOverride
      ? {
          id: session?.user?.id ?? "staff-cookie",
          role: "ADMIN",
          nickname: session?.user?.nickname ?? "운영진",
        }
      : (session?.user ?? null);
    return askAI(mode, text(input.prompt, 1, 1500), actor);
  });
export const GET = () =>
  api(async () => ({
    modes: AI_MODES,
    configured: !!process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
  }));
