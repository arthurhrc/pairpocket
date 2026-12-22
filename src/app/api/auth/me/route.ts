import { NextResponse } from "next/server";
import { authedRoute } from "@/lib/api";

export const GET = authedRoute(async (_req, { user }) => {
  const { id, name, email, avatarUrl, coupleId } = user;
  return NextResponse.json({ id, name, email, avatarUrl, coupleId });
});
