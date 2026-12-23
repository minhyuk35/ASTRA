import { NextRequest } from "next/server";
import { webAuth } from "@/lib/web-auth";
export const POST = (req: NextRequest) => webAuth(req, false);
