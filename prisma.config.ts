
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";
import { getDatabaseMode, getDatabaseUrl } from "./scripts/db-config.cjs";

loadEnvConfig(process.cwd());
// Prisma 6 still resolves schema env() values during validation, even when
// datasource.url is supplied by config.
process.env.DATABASE_URL = getDatabaseUrl();
if (getDatabaseMode() === "postgres") process.env.DIRECT_URL ||= process.env.DATABASE_URL;

export default defineConfig({
  schema: getDatabaseMode() === "local" ? "prisma/local/schema.prisma" : "prisma/schema.prisma",
  migrations: {
    path: getDatabaseMode() === "local" ? "prisma/local/migrations" : "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: getDatabaseUrl({ direct: true }),
  },
});
