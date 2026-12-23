import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { api } from "@/lib/platform";
import { petSnapshot } from "@/lib/pets";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => {
    const session = await getServerSession(authOptions);
    const [users, listings, pets, project, events, spotlight, pet] =
      await Promise.all([
        prisma.user.count(),
        prisma.hubListing.count({ where: { status: "OPEN" } }),
        prisma.webPet.count(),
        prisma.communityProject.findUnique({ where: { key: "observatory" } }),
        prisma.communityEvent.findMany({
          where: { visibility: "PUBLIC" },
          take: 5,
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true, href: true, createdAt: true },
        }),
        prisma.hubListing.findMany({
          where: { status: "OPEN" },
          take: 3,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            kind: true,
            tags: true,
            content: true,
          },
        }),
        session?.user?.id ? petSnapshot(session.user.id) : null,
      ]);
    return {
      authenticated: !!session?.user?.id,
      nickname: session?.user?.nickname ?? session?.user?.handle ?? null,
      users,
      listings,
      pets,
      project: project ?? { chapter: 0, progress: 0 },
      events,
      spotlight,
      pet: pet?.pet ?? null,
      points: pet?.points ?? 0,
    };
  });
