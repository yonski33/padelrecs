// "Sign in with Google" from Google's own button on our page (owner 2026-12-02): the button hands the page a Google ID token,
// the page posts it here with the nonce it made, and Supabase checks it (signInWithIdToken) and sets the session cookies.
import { z } from "zod";
import { createClient } from "../../../../lib/supabase/server";
import { googleClientId } from "../../../../lib/thread/google-signin";
import { afterSignIn } from "../../../../lib/thread/account-signin";
import { createLimiter, clientIp } from "../../../../lib/rate-limit";
import { json, foreign } from "../../thread-device";

const perIp = createLimiter({ limit: 20, windowMs: 60 * 60_000 });
const body = z.object({ credential: z.string().min(20).max(4096), nonce: z.string().min(16).max(128) });

export async function POST(request: Request) {
  if (!(await googleClientId())) return json({ error: "Not here." }, 404);
  if (foreign(request)) return json({ error: "Sign in from the site, please." }, 403);
  if (!perIp.hit(clientIp(request))) return json({ error: "Too many tries. Wait a bit, then try again." }, 429);
  let parsed; try { parsed = body.safeParse(await request.json()); } catch { return json({ error: "Invalid request." }, 400); }
  if (!parsed.success) return json({ error: "Google sign-in didn't work. Try again?" }, 400);
  const client = await createClient(); if (!client) return json({ error: "Sign-in isn't set up here." }, 503);
  const { data, error } = await client.auth.signInWithIdToken({ provider: "google", token: parsed.data.credential, nonce: parsed.data.nonce });
  if (error || !data.user) { console.error("Google id-token sign-in failed", error?.status, error?.message); return json({ error: "Google sign-in didn't work. Try again?" }, 401); }
  await afterSignIn(data.user.id);
  return json({ status: "ok" });
}
