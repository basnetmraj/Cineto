"use client";
// ============================================================
// OAuth callback landing page.
// Google/Facebook redirect here after login. Supabase's client
// library automatically parses the auth tokens from the URL
// and stores the session — we just need to wait a moment then
// send the user back to the home page.
// ============================================================
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    // Give supabase-js a moment to parse the session from the URL hash,
    // then redirect home. onAuthStateChange in Navbar will pick up the
    // logged-in state automatically once the session is set.
    supabase.auth.getSession().then(() => {
      router.replace("/");
    });
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[60vh] text-slateui">
      <p>Signing you in...</p>
    </div>
  );
}
