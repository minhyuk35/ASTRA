const assert = require("node:assert/strict");

const base = process.env.ASTRA_SMOKE_URL || "http://localhost:3000";
let checks = 0;

async function request(path, expectedStatus, options = {}) {
  const response = await fetch(new URL(path, base), {
    ...options,
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  });
  assert.equal(
    response.status,
    expectedStatus,
    `${options.method || "GET"} ${path}`,
  );
  checks++;
  return response;
}

async function checkLocalWrites() {
  const { PrismaClient } = require("@prisma/client");
  const { randomUUID } = require("node:crypto");
  const { getDatabaseMode, getDatabaseUrl } = require("./db-config.cjs");
  assert.equal(getDatabaseMode(), "local");
  assert.ok(
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname),
  );
  const prisma = new PrismaClient({ datasourceUrl: getDatabaseUrl() });
  const id = `local-smoke-${randomUUID()}`;
  const token = randomUUID();
  try {
    // Temporary, unprivileged session tests authenticated SQLite writes without
    // requiring external OAuth credentials. It is removed with the fixture.
    await prisma.user.create({ data: { id, handle: id, nickname: id } });
    await prisma.session.create({
      data: {
        userId: id,
        sessionToken: token,
        expires: new Date(Date.now() + 60_000),
      },
    });
    const post = await (
      await request("/api/posts", 201, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `next-auth.session-token=${token}`,
        },
        body: JSON.stringify({
          title: "Local database smoke test",
          content: "Temporary fixture",
          category: "FREE",
        }),
      })
    ).json();
    assert.equal(post.authorId, id);
    const persisted = await prisma.post.findUnique({ where: { id: post.id } });
    assert.equal(persisted.content, "Temporary fixture");
    const author = await prisma.user.findUnique({ where: { id } });
    assert.equal(
      author.points,
      5,
      "Posting and its point reward must commit together",
    );
    await request(`/api/posts/${post.id}`, 200);
  } finally {
    await prisma.user.deleteMany({ where: { id } });
    await prisma.$disconnect();
  }
}

async function main() {
  for (const page of [
    "/",
    "/board",
    "/guilds",
    "/announcements",
    "/cosmos",
    "/moneylab",
    "/moneylab/shop",
    "/auth/login",
  ]) {
    await request(page, 200);
  }
  const posts = await (await request("/api/posts", 200)).json();
  assert.ok(Array.isArray(posts.posts));
  if (posts.posts[0]) await request(`/api/posts/${posts.posts[0].id}`, 200);
  const guilds = await (await request("/api/guilds", 200)).json();
  assert.ok(Array.isArray(guilds.guilds));
  assert.equal(guilds.myGuild, null);
  if (guilds.guilds[0])
    await request(`/api/guilds/${guilds.guilds[0].slug}`, 200);
  const announcements = await (await request("/api/announcements", 200)).json();
  assert.ok(Array.isArray(announcements));
  if (announcements[0])
    await request(`/api/announcements/${announcements[0].id}`, 200);
  for (const path of [
    "/api/ranking",
    "/api/planet-nodes",
    "/api/space-notes",
    "/api/shop",
  ]) {
    assert.ok(Array.isArray(await (await request(path, 200)).json()), path);
  }
  const roles = await (await request("/api/shop/discord-roles", 200)).json();
  assert.equal(roles.linked, false);
  assert.ok(Array.isArray(roles.items));
  const session = await (await request("/api/auth/session", 200)).json();
  assert.ok(!session.user, "Guests must not receive a fabricated account");
  for (const path of [
    "/api/profile",
    "/api/messenger",
    "/api/admin/users",
    "/api/discord-points",
  ]) {
    await request(path, 401);
  }
  for (const path of [
    "/api/posts",
    "/api/guilds",
    "/api/shop",
    "/api/shop/discord-roles",
    "/api/space-notes",
    "/api/discord-points",
  ]) {
    await request(path, 401, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  }
  if (process.env.ASTRA_SMOKE_LOCAL_WRITES === "1") await checkLocalWrites();
  console.log(`Passed ${checks} access and database checks at ${base}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
