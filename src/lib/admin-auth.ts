import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getAuthSecret } from "../../scripts/db-config.cjs";

export const ADMIN_COOKIE = "astra_admin";

export function getAdminToken(): string {
  const secret = getAuthSecret();
  if (!secret || !process.env.ASTRA_ADMIN_PASSWORD)
    throw new Error("Admin authentication is not configured.");
  const credentialVersion = createHash("sha256")
    .update(process.env.ASTRA_ADMIN_PASSWORD)
    .digest("hex");
  return createHmac("sha256", secret)
    .update(
      `astra:admin:v2:${process.env.ASTRA_ADMIN_USERNAME || "astra"}:${credentialVersion}`,
    )
    .digest("hex");
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!process.env.ASTRA_ADMIN_PASSWORD) return false;
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(getAdminToken()));
}
