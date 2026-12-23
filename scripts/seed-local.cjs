const { PrismaClient } = require("@prisma/client");
const { getDatabaseMode, getDatabaseUrl } = require("./db-config.cjs");

if (getDatabaseMode() !== "local") throw new Error("Local sample data only.");
const prisma = new PrismaClient({ datasourceUrl: getDatabaseUrl() });

async function main() {
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { id: "local-preview-user" },
      update: {},
      create: {
        id: "local-preview-user",
        nickname: "로컬 샘플",
        handle: "local-preview",
      },
    });
    await tx.announcement.upsert({
      where: { id: "local-preview-notice" },
      update: {},
      create: {
        id: "local-preview-notice",
        title: "[로컬 샘플] ASTRA에 오신 것을 환영합니다",
        summary: "로그인 없이 게시판, 길드, 공지와 상점을 둘러보세요.",
        content:
          "이 공지는 로컬 SQLite 실행을 확인하기 위한 샘플입니다.\n실제 서버의 데이터가 아니며, 기존 원격 DB 데이터는 자동으로 복사되지 않습니다.",
        authorName: "로컬 미리보기",
        pinned: true,
      },
    });
    await tx.post.upsert({
      where: { id: "local-preview-post" },
      update: {},
      create: {
        id: "local-preview-post",
        authorId: user.id,
        title: "[로컬 샘플] 비회원도 게시글을 읽을 수 있어요",
        content:
          "로컬 DB에 저장된 샘플 게시글입니다. 글쓰기, 구매, 개인 쪽지는 로그인 후 이용할 수 있습니다.",
      },
    });
    await tx.guild.upsert({
      where: { slug: "local-preview" },
      update: {},
      create: {
        name: "로컬 샘플 길드",
        slug: "local-preview",
        description: "실제 멤버가 없는 로컬 화면 확인용 길드입니다.",
      },
    });
  });
  console.log(
    "Local sample announcement, post and guild are ready (safe to rerun).",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
