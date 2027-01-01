import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const { updateSession, checkAdminAccess } = vi.hoisted(() => ({
  updateSession: vi.fn(),
  checkAdminAccess: vi.fn(),
}));

vi.mock("@/lib/supabase/middleware", () => ({ updateSession, checkAdminAccess }));
vi.mock("next-intl/middleware", () => ({ default: () => () => NextResponse.next() }));
vi.mock("@/i18n/routing", () => ({ routing: {} }));

import { middleware } from "@/middleware";

const SESSION = "sb-abc-auth-token.0=token";

function request(path: string, cookie?: string, method = "GET") {
  return new NextRequest(`https://powerplay.kr${path}`, { method, headers: cookie ? { cookie } : {} });
}

describe("middleware session handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateSession.mockResolvedValue({ supabaseResponse: NextResponse.next(), user: null, supabase: {} });
    checkAdminAccess.mockResolvedValue(false);
  });

  it.each(["/ko/match/1", "/en/mypage", "/ko/clubs"])("skips Supabase for logged-out visits to %s", async (path) => {
    await middleware(request(path, "sb-abc-auth-token-code-verifier=x; theme=dark"));
    expect(updateSession).not.toHaveBeenCalled();
  });

  it.each(["/ko/clubs", "/en/clubs/1", "/ko/clubs/1/card", "/ko/rinks/1", "/ko/find-club"])(
    "skips Supabase for logged-in views of the cookie-free page %s",
    async (path) => {
      await middleware(request(path, SESSION));
      expect(updateSession).not.toHaveBeenCalled();
    }
  );

  it.each([["/ko/mypage", "GET"], ["/ko/match/1", "GET"], ["/ko/clubs/1", "POST"]])(
    "refreshes the session for logged-in %s (%s)",
    async (path, method) => {
      await middleware(request(path, SESSION, method));
      expect(updateSession).toHaveBeenCalledOnce();
    }
  );

  it.each([undefined, SESSION])("always runs the admin check on admin routes (cookie: %s)", async (cookie) => {
    for (const path of ["/ko/admin", "/ko/admin/clubs", "/ko/admin/rinks/1/edit"]) {
      const response = await middleware(request(path, cookie));
      expect(response.headers.get("location")).toBe("https://powerplay.kr/ko");
    }
    expect(checkAdminAccess).toHaveBeenCalledTimes(3);
  });
});
