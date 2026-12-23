import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  api,
  body,
  dayKey,
  PlatformError,
  text,
  transaction,
} from "@/lib/platform";
async function operator() {
  const session = await getServerSession(authOptions);
  if (session?.user && ["ADMIN", "MANAGER"].includes(session.user.role))
    return session.user;
  if (await isAdminAuthenticated())
    return { id: "admin-cookie", role: "ADMIN", nickname: "운영진" };
  throw new PlatformError("운영진 전용 공간이에요.", 403);
}
export const GET = () =>
  api(async () => {
    await operator();
    const [tickets, reports, quota] = await Promise.all([
      prisma.supportTicket.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { user: { select: { nickname: true, handle: true } } },
      }),
      prisma.communityReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { reporter: { select: { nickname: true, handle: true } } },
      }),
      prisma.aIQuota.findUnique({ where: { key: `global:${dayKey()}` } }),
    ]);
    return { tickets, reports, quota };
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    await operator();
    const input = await body(req);
    const id = text(input.id, 1, 100);
    if (input.action === "report-close") {
      await prisma.communityReport.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
      return { message: "신고를 확인 완료로 처리했어요." };
    }
    if (input.action === "ticket-reply") {
      const reply = text(input.reply, 2, 2000);
      await transaction(async (tx) => {
        const ticket = await tx.supportTicket.update({
          where: { id },
          data: { reply, status: "RESOLVED" },
        });
        await tx.message.create({
          data: {
            type: "SYSTEM",
            recipientId: ticket.userId,
            title: `운영팀 답변: ${ticket.subject}`,
            preview: reply.slice(0, 500),
          },
        });
      });
      return { message: "문의에 답변하고 쪽지로 알렸어요." };
    }
    throw new PlatformError("처리 방식을 선택해주세요.");
  });
