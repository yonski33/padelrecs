import "server-only";
// "Continue with Google" (owner 2026-12-02, PickleballRecs forum). The button shows only on the forum sites and only once Google
// is turned on in that site's Supabase project (its public /auth/v1/settings says so), so the code can ship before the setup.
import { forumSite } from "./sites";
import { niche } from "../niche";

export async function googleSignIn(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!forumSite(niche.id) || !url || !key) return false;
  try {
    const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 600 } });
    if (!r.ok) return false;
    const b = await r.json() as { external?: { google?: boolean } };
    return b.external?.google === true;
  } catch { return false; }
}

/** The site's Google web client ID (public, not a secret: it sits in every page that shows the button). With one, the sign-in
 *  page shows Google's own button (Google Identity Services) on our domain, so Google's screen names pickleballrecs.com
 *  instead of the Supabase address (owner 2026-12-02). It must also be in Supabase's Google "Client IDs" list. Empty = the
 *  redirect button (/api/account/google). */
const CLIENT_IDS: Record<string, string> = { pickleball: "494273714928-9fjtdocsiqj08r1pb3h79hbm2f6bco12.apps.googleusercontent.com" };
export async function googleClientId(): Promise<string | null> {
  const id = CLIENT_IDS[niche.id]?.trim();
  return id && (await googleSignIn()) ? id : null;
}
