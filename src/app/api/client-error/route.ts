import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, parseBody, route } from "@/lib/api";
import { recordError } from "@/lib/error-log";

const schema = z.object({ path: z.string().startsWith("/").max(500), message: z.string().max(1000) });

/** Recebe os erros que quebram uma página no navegador. */
export const POST = route(async (req) => {
  await enforceRateLimit(req, "client_error", 5);
  const { path, message } = await parseBody(req, schema);
  await recordError("client", path, new Error(message));
  return new NextResponse(null, { status: 204 });
});
