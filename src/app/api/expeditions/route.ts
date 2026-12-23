import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MISSIONS, CHAPTERS } from "@/lib/expeditions";
import { liveStats } from "@/lib/pet-catalog";
import {
  api,
  body,
  changePoints,
  communityEvent,
  currentUser,
  dayKey,
  integer,
  once,
  PlatformError,
  transaction,
} from "@/lib/platform";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => {
    const session = await getServerSession(authOptions);
    const day = dayKey();
    const [project, runs, totalRuns] = await Promise.all([
      prisma.communityProject.findUnique({ where: { key: "observatory" } }),
      session?.user?.id
        ? prisma.expeditionRun.findMany({
            where: { userId: session.user.id, day },
          })
        : [],
      prisma.expeditionRun.count(),
    ]);
    return {
      day,
      project: project ?? { progress: 0, chapter: 0 },
      chapters: CHAPTERS,
      totalRuns,
      authenticated: !!session?.user?.id,
      missions: MISSIONS.map((mission) => ({
        ...mission,
        questions: mission.questions.map(
          ({ answer: _answer, ...question }) => question,
        ),
        completed: runs.find((r) => r.missionKey === mission.key) ?? null,
      })),
    };
  });
export const POST = (req: NextRequest) =>
  api(async () => {
    const user = await currentUser();
    const input = await body(req);
    const mission = MISSIONS.find((m) => m.key === input.missionKey);
    if (!mission) throw new PlatformError("탐험을 선택해주세요.");
    if (
      !Array.isArray(input.answers) ||
      input.answers.length !== mission.questions.length
    )
      throw new PlatformError("세 질문에 모두 답해주세요.");
    const answers = input.answers.map((v) => integer(v, 0, 2));
    const score = answers.reduce(
      (sum, answer, i) => sum + Number(answer === mission.questions[i].answer),
      0,
    );
    const day = dayKey();
    return transaction((tx) =>
      once(tx, user.id, `mission:${day}:${mission.key}`, async () => {
        const stored = await tx.webPet.findUnique({
          where: { userId: user.id },
        });
        if (!stored || stored.stage === 0)
          throw new PlatformError("루미를 부화시킨 뒤 함께 탐험해주세요.");
        const pet = liveStats(stored);
        if (pet.energy < mission.energy)
          throw new PlatformError("루미의 에너지가 부족해요. 쉬었다 와주세요.");
        const reward = Math.floor(mission.reward * (0.4 + score * 0.2));
        const contribution = Math.max(
          3,
          Math.floor((mission.contribution * score) / 3),
        );
        const changed = await tx.webPet.updateMany({
          where: { userId: user.id, version: stored.version },
          data: {
            energy: pet.energy - mission.energy,
            hunger: Math.max(0, pet.hunger - 5),
            happiness: Math.min(100, pet.happiness + 5),
            xp: { increment: 20 + score * 5 },
            adventures: { increment: 1 },
            careCount: { increment: 1 },
            lastTickAt: new Date(),
            version: { increment: 1 },
          },
        });
        if (!changed.count)
          throw new PlatformError("다른 행동이 진행 중이에요.", 409);
        await changePoints(
          tx,
          user.id,
          reward,
          mission.title,
          `${user.id}:mission:${day}:${mission.key}`,
        );
        await tx.expeditionRun.create({
          data: {
            userId: user.id,
            missionKey: mission.key,
            day,
            score,
            contribution,
            reward,
          },
        });
        const project = await tx.communityProject.upsert({
          where: { key: "observatory" },
          create: { key: "observatory", progress: contribution },
          update: { progress: { increment: contribution } },
        });
        const chapter = Math.min(4, Math.floor(project.progress / 100));
        await tx.communityProject.update({
          where: { key: project.key },
          data: { chapter },
        });
        await tx.petMemory.create({
          data: { userId: user.id, kind: "EXPEDITION", content: mission.story },
        });
        await communityEvent(
          tx,
          user.id,
          "EXPEDITION",
          `${mission.title} 탐험 완료`,
          "/explore",
          `공동 복구 +${contribution}, ${score}/3개 해결`,
        );
        return {
          message: `${score}/3개 해결! ${reward}P와 공동 기여 ${contribution}을 얻었어요.`,
          story: mission.story,
          score,
          reward,
          contribution,
          correctAnswers: mission.questions.map((q) => q.answer),
          chapter: CHAPTERS[chapter],
        };
      }),
    );
  });
