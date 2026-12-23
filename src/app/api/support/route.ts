import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  api,
  body,
  currentUser,
  limit,
  PlatformError,
  text,
} from "@/lib/platform";
export const GET = () =>
  api(async () => {
    const user = await currentUser();
    return {
      tickets: await prisma.supportTicket.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    };
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    await limit(`support:${user.id}`, 5, 3600);
    if (input.action === "report") {
      const targetType = text(input.targetType, 1, 20);
      const targetId = text(input.targetId, 1, 100);
      if (
        targetType !== "LISTING" ||
        !(await prisma.hubListing.findUnique({ where: { id: targetId } }))
      )
        throw new PlatformError("신고 대상을 확인해주세요.");
      await prisma.communityReport.create({
        data: {
          reporterId: user.id,
          targetType,
          targetId,
          reason: text(input.reason, 5, 1000),
        },
      });
      return { message: "신고를 접수했어요. 운영진만 내용을 볼 수 있어요." };
    }
    await prisma.supportTicket.create({
      data: {
        userId: user.id,
        subject: text(input.subject, 3, 100),
        content: text(input.content, 5, 3000),
      },
    });
    return { message: "비공개 문의를 접수했어요." };
  });
