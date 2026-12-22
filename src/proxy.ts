import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PATHS = ["/dashboard", "/transactions", "/categories", "/goals", "/budgets", "/settings"];

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (path.startsWith("/api")) {
    if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) {
      return NextResponse.json({ error: "Origem não permitida" }, { status: 403 });
    }
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  if (isProtected && !req.cookies.has("session_token")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
