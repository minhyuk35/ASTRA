import { PrismaClient } from "@prisma/client";
import { getDatabaseUrl } from "../../scripts/db-config.cjs";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({
    datasourceUrl: getDatabaseUrl(),
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
