// ============================================================
// Supabase client — used on the frontend for auth (Google,
// Facebook OAuth, WhatsApp OTP session handling) and for
// reading data directly where convenient (RLS keeps it safe).
// ============================================================
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loudly in dev so misconfiguration is obvious.
  console.warn(
    "[Cineto] Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY env vars."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

/** Sign in with Google OAuth (redirects back to /auth/callback). */
export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
}

/** Sign in with Facebook OAuth. */
export async function signInWithFacebook() {
  return supabase.auth.signInWithOAuth({
    provider: "facebook",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
}

/** Sign out the current user (Google / Facebook / WhatsApp all share this). */
export async function signOut() {
  return supabase.auth.signOut();
}

/**
 * Upload an image file to the Supabase Storage 'posters' bucket and
 * return its public URL. Used by the admin "Add Content" form for
 * featured images (movie/series posters, episode stills).
 *
 * IMPORTANT: this requires a public storage bucket named 'posters' to
 * exist in your Supabase project — create it once via Supabase
 * dashboard → Storage → New bucket → name it 'posters' → Public bucket.
 */
export async function uploadImage(file, folder = "posters") {
  const ext = file.name.split(".").pop();
  const fileName = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("posters").upload(fileName, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("posters").getPublicUrl(fileName);
  return data.publicUrl;
}
