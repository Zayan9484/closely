import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // A Paddle notification sent to the wrong path (e.g. the bare tunnel URL)
  // would otherwise get the page's 200 and show as "Delivered" in Paddle
  // while no handler ran. Fail it loudly instead. The real route,
  // /api/webhooks/paddle, is excluded from this proxy by the matcher below.
  if (request.method === "POST" && request.headers.has("paddle-signature")) {
    return Response.json(
      { error: "not_found", hint: "Paddle webhooks go to /api/webhooks/paddle" },
      { status: 404 }
    );
  }
  return updateSession(request);
}

export const config = {
  // Skip static files, images and webhooks (no session; never redirected to
  // login); everything else gets a session refresh.
  matcher: ["/((?!_next/static|_next/image|api/webhooks/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
