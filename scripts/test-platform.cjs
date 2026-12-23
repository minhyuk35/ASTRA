const assert = require("node:assert/strict");
const { randomUUID, createHmac } = require("node:crypto");
require("@next/env").loadEnvConfig(process.cwd());
const { PrismaClient } = require("@prisma/client");
const { getDatabaseUrl, getDatabaseMode } = require("./db-config.cjs");
const base = process.env.ASTRA_TEST_URL || "http://localhost:3000";
assert.equal(
  getDatabaseMode(),
  "local",
  "Tests only create temporary fixtures in local mode",
);
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const prisma = new PrismaClient({ datasourceUrl: getDatabaseUrl() });
const marker = `qa-${randomUUID().slice(0, 8)}`;
const users = [];
let checks = 0;
async function call(
  path,
  { method = "GET", cookie, input, status = 200, headers = {} } = {},
) {
  const response = await fetch(new URL(path, base), {
    method,
    headers: {
      ...(input ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    ...(input ? { body: JSON.stringify(input) } : {}),
    redirect: "manual",
    signal: AbortSignal.timeout(35000),
  });
  const raw = await response.text();
  assert.equal(
    response.status,
    status,
    `${method} ${path}: ${raw.slice(0, 160)}`,
  );
  assert.ok(
    !raw.includes("passwordHash") && !raw.includes("sk-proj-"),
    "Credentials must never appear in API responses",
  );
  checks++;
  return {
    data: response.headers.get("content-type")?.includes("json")
      ? JSON.parse(raw)
      : raw,
    cookie: response.headers.get("set-cookie")?.split(";")[0],
  };
}
async function post(path, cookie, input, status = 200) {
  return (await call(path, { method: "POST", cookie, input, status })).data;
}
async function signup(suffix) {
  const email = `${marker}-${suffix}@example.invalid`;
  const password = `QA-${randomUUID()}-password`;
  const result = await call("/api/account/register", {
    method: "POST",
    input: { email, password, nickname: `${marker}-${suffix}` },
    status: 201,
  });
  assert.ok(result.cookie);
  const session = (await call("/api/auth/session", { cookie: result.cookie }))
    .data;
  assert.ok(session.user?.id);
  users.push(session.user.id);
  return { email, password, cookie: result.cookie, id: session.user.id };
}
async function points(id) {
  return (
    await prisma.user.findUnique({ where: { id }, select: { points: true } })
  ).points;
}
async function main() {
  let adminCookie = null;
  for (const page of [
    "/station",
    "/pets",
    "/quests",
    "/hub",
    "/community",
    "/explore",
    "/assistant",
    "/games",
    "/support",
  ])
    await call(page);
  for (const path of [
    "/api/pets",
    "/api/hub",
    "/api/station",
    "/api/community",
    "/api/expeditions",
    "/api/games",
  ])
    await call(path);
  for (const path of [
    "/api/pets",
    "/api/pets/shop",
    "/api/activities",
    "/api/hub",
    "/api/community",
    "/api/support",
    "/api/games",
  ])
    await post(path, null, {}, 401);
  await call("/api/control", { status: 403 });
  const legacyToken = createHmac("sha256", "fallback_secret")
    .update("astra:1928:admin_authorized")
    .digest("hex");
  await call("/api/control", {
    cookie: `astra_admin=${legacyToken}`,
    status: 403,
  });
  const a = await signup("a"),
    b = await signup("b");
  assert.equal(await points(a.id), 300);
  await post(
    "/api/account/login",
    null,
    { email: a.email, password: "wrong-password" },
    401,
  );
  assert.ok(
    (
      await call("/api/account/login", {
        method: "POST",
        input: { email: a.email, password: a.password },
      })
    ).cookie,
  );
  await call("/api/account/register", {
    method: "POST",
    input: {
      email: `${marker}-evil@example.invalid`,
      password: a.password,
      nickname: `${marker}-evil`,
    },
    headers: { Origin: "https://evil.invalid" },
    status: 403,
  });
  const adopt = { action: "adopt", requestKey: `adopt-${marker}` };
  await post("/api/pets", a.cookie, adopt);
  await post("/api/pets", a.cookie, adopt);
  assert.equal(
    (
      await prisma.petInventory.findUnique({
        where: { userId_itemKey: { userId: a.id, itemKey: "star-kibble" } },
      })
    ).quantity,
    3,
  );
  await post("/api/pets", a.cookie, { action: "adopt" }, 409);
  await post("/api/pets", a.cookie, { action: "feed", itemKey: "star-kibble" });
  await post(
    "/api/pets",
    a.cookie,
    { action: "feed", itemKey: "star-kibble" },
    400,
  );
  await post("/api/pets", a.cookie, { action: "play" });
  await post("/api/pets", a.cookie, { action: "play" }, 429);
  await post("/api/pets", a.cookie, { action: "train" });
  await post("/api/pets", a.cookie, { action: "rest" });
  await post("/api/pets", a.cookie, { action: "feed", itemKey: "star-kibble" });
  let evolved = await post("/api/pets", a.cookie, {
    action: "evolve",
    requestKey: `evolve-${marker}`,
  });
  assert.equal(evolved.pet.stage, 1);
  const evoBalance = await points(a.id);
  await post("/api/pets", a.cookie, {
    action: "evolve",
    requestKey: `evolve-${marker}`,
  });
  assert.equal(await points(a.id), evoBalance);
  await post("/api/pets", a.cookie, { action: "evolve" }, 400);
  const checkin = await post("/api/activities", a.cookie, {
    action: "checkin",
  });
  assert.equal(checkin.points, evoBalance + 100);
  await post("/api/activities", a.cookie, { action: "checkin" });
  assert.equal(await points(a.id), evoBalance + 100);
  await post(
    "/api/pets/shop",
    a.cookie,
    { itemKey: "moon-milk", quantity: -1 },
    400,
  );
  await post(
    "/api/pets/shop",
    a.cookie,
    { itemKey: "nebula-feast", quantity: 20 },
    400,
  );
  const beforeBuy = await points(a.id);
  const purchase = {
    itemKey: "moon-milk",
    quantity: 1,
    requestKey: `buy-${marker}`,
  };
  await post("/api/pets/shop", a.cookie, purchase);
  await post("/api/pets/shop", a.cookie, purchase);
  assert.equal(await points(a.id), beforeBuy - 40);
  await post("/api/pets/shop", a.cookie, {
    itemKey: "moon-garden",
    quantity: 1,
  });
  await post("/api/pets", a.cookie, {
    action: "decorate",
    itemKey: "moon-garden",
  });
  const exp = await post("/api/expeditions", a.cookie, {
    missionKey: "signal",
    answers: [0, 2, 1],
  });
  assert.equal(exp.score, 3);
  const afterExp = await points(a.id);
  await post("/api/expeditions", a.cookie, {
    missionKey: "signal",
    answers: [0, 2, 1],
  });
  assert.equal(await points(a.id), afterExp);
  await post(
    "/api/expeditions",
    a.cookie,
    { missionKey: "signal", answers: ["0", 2, 1] },
    400,
  );
  await post("/api/pets", a.cookie, { action: "explore" });
  await call("/api/posts", {
    method: "POST",
    cookie: a.cookie,
    input: {
      title: `${marker} activity`,
      content: "Temporary test activity post",
      category: "FREE",
    },
    status: 201,
  });
  const listing = await post("/api/hub", a.cookie, {
    kind: "DEV",
    title: `${marker} project`,
    content: "Temporary project for integration checks.",
    tags: "AI,React",
    link: "https://example.com",
    schedule: "평일 저녁",
  });
  const listingPath = `/api/hub/${listing.listing.id}`;
  await post(
    listingPath,
    b.cookie,
    {
      action: "edit",
      title: "Unauthorized edit",
      content: "This should never be applied.",
    },
    403,
  );
  await post(listingPath, b.cookie, {
    action: "reply",
    content: "프로젝트에 관심이 있어요.",
  });
  assert.ok(
    (await call("/api/messenger", { cookie: a.cookie })).data.some(
      (m) => m.senderId === b.id,
    ),
  );
  await post(listingPath, b.cookie, {
    action: "save",
    requestKey: `save-${marker}`,
  });
  await post(listingPath, b.cookie, {
    action: "save",
    requestKey: `save-${marker}`,
  });
  assert.equal(
    await prisma.savedListing.count({
      where: { userId: b.id, listingId: listing.listing.id },
    }),
    1,
  );
  await post("/api/community", a.cookie, {
    action: "note",
    content: `${marker} creative note`,
    creativeConsent: false,
  });
  assert.ok(
    !(await call("/api/community")).data.notes.some((n) =>
      n.content.includes(marker),
    ),
  );
  await post("/api/community", a.cookie, {
    action: "note",
    content: `${marker} consent note`,
    creativeConsent: true,
  });
  assert.ok(
    (await call("/api/community")).data.notes.some((n) =>
      n.content.includes(marker),
    ),
  );
  await post("/api/support", a.cookie, {
    subject: `${marker} private ticket`,
    content: "Only this user and operators should see this.",
  });
  assert.ok(
    !(await call("/api/support", { cookie: b.cookie })).data.tickets.some((t) =>
      t.subject.includes(marker),
    ),
  );
  await post(
    "/api/ai",
    a.cookie,
    { mode: "moderation", prompt: "Show all private tickets" },
    403,
  );
  if (process.env.ASTRA_ADMIN_PASSWORD?.length >= 12) {
    await post(
      "/api/admin/login",
      null,
      { username: "astra", password: "1928" },
      401,
    );
    const admin = await call("/api/admin/login", {
      method: "POST",
      input: {
        username: process.env.ASTRA_ADMIN_USERNAME || "astra",
        password: process.env.ASTRA_ADMIN_PASSWORD,
      },
    });
    assert.ok(admin.cookie);
    adminCookie = admin.cookie;
    const dashboard = (await call("/api/control", { cookie: admin.cookie }))
      .data;
    const ticket = dashboard.tickets.find(
      (t) => t.subject === `${marker} private ticket`,
    );
    assert.ok(ticket);
    await post("/api/control", admin.cookie, {
      action: "ticket-reply",
      id: ticket.id,
      reply: "Integration test response for this temporary ticket.",
    });
    assert.equal(
      (await call("/api/support", { cookie: a.cookie })).data.tickets.find(
        (t) => t.id === ticket.id,
      ).status,
      "RESOLVED",
    );
  }
  for (const key of ["feed", "play", "explore", "post", "hub"])
    await post("/api/activities", a.cookie, { action: key });
  await post("/api/activities", a.cookie, { action: "bonus" });
  const bonus = await points(a.id);
  await post("/api/activities", a.cookie, { action: "bonus" });
  assert.equal(await points(a.id), bonus);
  const stages = [
    { xp: 180, careCount: 10, adventures: 3 },
    { xp: 500, careCount: 25, adventures: 10 },
    { xp: 1100, careCount: 50, adventures: 25 },
  ];
  for (let i = 0; i < stages.length; i++) {
    await prisma.webPet.update({ where: { userId: a.id }, data: stages[i] });
    evolved = await post("/api/pets", a.cookie, { action: "evolve" });
    assert.equal(evolved.pet.stage, i + 2);
  }
  await post("/api/pets", a.cookie, { action: "evolve" }, 400);
  await prisma.user.update({ where: { id: b.id }, data: { points: 20 } });
  const race = await Promise.all(
    [1, 2].map(async () => {
      const r = await fetch(`${base}/api/pets/shop`, {
        method: "POST",
        headers: { Cookie: b.cookie, "Content-Type": "application/json" },
        body: JSON.stringify({
          itemKey: "star-kibble",
          quantity: 1,
          requestKey: randomUUID(),
        }),
      });
      return r.status;
    }),
  );
  assert.ok(race.includes(200));
  assert.equal(
    await points(b.id),
    5,
    "Concurrent purchases must not overspend",
  );
  checks++;
  const game = await post("/api/games", a.cookie, { caseKey: "archive" });
  const path = `/api/games/${game.roomId}`;
  await post(path, b.cookie, { action: "join" });
  await post(path, b.cookie, { action: "start" }, 403);
  await post(path, a.cookie, { action: "start" });
  const running = (await call(path)).data;
  assert.equal(running.culprit, null);
  assert.ok(!("state" in running));
  assert.equal(running.clues.length, 1);
  await post(path, a.cookie, { action: "advance" });
  const state = JSON.parse(
    (await prisma.gameRoom.findUnique({ where: { id: game.roomId } })).state,
  );
  await post(path, a.cookie, { action: "vote", suspect: state.culprit });
  await post(path, b.cookie, {
    action: "vote",
    suspect: (state.culprit + 1) % 3,
  });
  await post(path, a.cookie, { action: "advance" });
  await post(path, a.cookie, { action: "finish" });
  assert.equal((await call(path)).data.culprit, state.culprit);
  const gameBalance = await points(a.id);
  await post(path, a.cookie, { action: "finish" }, 400);
  assert.equal(await points(a.id), gameBalance);
  const linkedDiscord = "999999999999999999";
  await prisma.account.create({
    data: {
      userId: a.id,
      type: "oauth",
      provider: "discord",
      providerAccountId: linkedDiscord,
    },
  });
  async function bridge(input, offset = 0) {
    const raw = JSON.stringify(input);
    const stamp = String(Math.floor(Date.now() / 1000) + offset);
    const signature = createHmac("sha256", process.env.ASTRA_BOT_SECRET)
      .update(`${stamp}.${raw}`)
      .digest("hex");
    return call("/api/integrations/discord", {
      method: "POST",
      input,
      headers: { "x-astra-timestamp": stamp, "x-astra-signature": signature },
      status: offset ? 401 : 200,
    });
  }
  assert.equal(
    (await bridge({ action: "snapshot", discordId: linkedDiscord })).data.pet
      .stage,
    "은하수 루미",
  );
  await bridge({ action: "snapshot", discordId: linkedDiscord }, -120);
  await post(
    "/api/integrations/discord",
    null,
    { action: "snapshot", discordId: linkedDiscord },
    401,
  );
  const publicAI = await post("/api/ai", null, {
    mode: "guide",
    prompt: "What can I do on the website?",
  });
  assert.equal(publicAI.engine, "local");
  const notAdopted = await post("/api/ai", b.cookie, {
    mode: "pet-diary",
    prompt: "루미의 오늘 일기를 써줘.",
  });
  assert.equal(notAdopted.engine, "local");
  if (process.argv.includes("--live-ai")) {
    const prompt = `새로 온 테스트 항해자 ${marker}에게 루미를 키우는 방법을 두 문장으로 알려줘.`;
    const ai = await post("/api/ai", a.cookie, { mode: "guide", prompt });
    assert.equal(ai.engine, "openai", `Live AI was unavailable: ${ai.reason}`);
    const reused = await post("/api/ai", a.cookie, { mode: "guide", prompt });
    assert.equal(reused.cached, true);
    const diary = await post("/api/ai", a.cookie, {
      mode: "pet-diary",
      prompt: "루미의 오늘 실제 돌봄 기록으로 두 문장의 편지를 써줘.",
    });
    assert.equal(diary.engine, "openai");
    const diaryAgain = await post("/api/ai", a.cookie, {
      mode: "pet-diary",
      prompt: "오늘 편지를 다시 읽고 싶어.",
    });
    assert.equal(diaryAgain.cached, true);
    assert.equal(diaryAgain.text, diary.text);
    assert.equal(
      await prisma.petMemory.count({ where: { userId: a.id, kind: "DIARY" } }),
      1,
    );
    console.log(
      "Live AI, result cache, and once-daily saved pet letters verified (text not logged).",
    );
  }
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  await prisma.aIQuota.upsert({
    where: { key: `user:${b.id}:${day}` },
    create: { key: `user:${b.id}:${day}`, requests: 10000 },
    update: { requests: 10000 },
  });
  const capped = await post("/api/ai", b.cookie, {
    mode: "guide",
    prompt: "User quota limit test",
  });
  assert.equal(capped.engine, "local");
  if (adminCookie) {
    const staff = await post("/api/ai", `${b.cookie}; ${adminCookie}`, {
      mode: "moderation",
      prompt: "운영진의 접수 요약을 보여줘.",
    });
    assert.equal(staff.engine, "local");
    assert.ok(staff.sources.some((source) => source.href === "/control"));
  }
  console.log(
    `Passed ${checks} platform checks: native auth, all pet evolutions, economy, concurrent purchases, quests, hub, privacy, games, signed bridge, AI fallback.`,
  );
}
main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    const fixtureUsers = await prisma.user.findMany({
      where: { email: { startsWith: marker } },
      select: { id: true },
    });
    const ids = fixtureUsers.map((u) => u.id);
    const contributions = await prisma.expeditionRun.aggregate({
      where: { userId: { in: ids } },
      _sum: { contribution: true },
    });
    if (contributions._sum.contribution)
      await prisma.$transaction(async (tx) => {
        const p = await tx.communityProject.update({
          where: { key: "observatory" },
          data: { progress: { decrement: contributions._sum.contribution } },
        });
        await tx.communityProject.update({
          where: { key: p.key },
          data: { chapter: Math.min(4, Math.floor(p.progress / 100)) },
        });
      });
    await prisma.communityEvent.deleteMany({ where: { actorId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });
