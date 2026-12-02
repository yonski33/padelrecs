// "Continue with Google" (owner 2026-12-02): sends the player to Google through Supabase Auth. Google comes back to
// /auth/confirm with a code (the same page the email link uses), which signs them in and returns them to `next`.
import { createClient } from "../../../../lib/supabase/server";
import { siteOrigin } from "../../../../lib/site-url";
import { safeNext } from "../../../../lib/thread/account-session";
import { googleSignIn } from "../../../../lib/thread/google-signin";

export async function GET(request: Request) {
  const origin = siteOrigin(request.url), next = safeNext(new URL(request.url).searchParams.get("next"));
  const failed = () => Response.redirect(`${origin}/account?signin=failed${next !== "/account" ? `&next=${encodeURIComponent(next)}` : ""}`, 303);
  if (!(await googleSignIn())) return failed();
  const client = await createClient(); if (!client) return failed();
  const { data, error } = await client.auth.signInWithOAuth({ provider: "google", options: {
    redirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } } });
  if (error || !data?.url) { console.error("Google sign-in start failed", error?.status, error?.message); return failed(); }
  return new Response(null, { status: 303, headers: { Location: data.url, "Cache-Control": "no-store" } });
}
