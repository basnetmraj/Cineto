// ============================================================
// Login page — Google OAuth, Facebook OAuth, and WhatsApp OTP.
// Guests can skip and continue browsing without an account.
// ============================================================
"use client";
import { useState } from "react";
import Link from "next/link";
import { signInWithGoogle, signInWithFacebook } from "../../lib/supabaseClient";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");

  const sendOtp = async () => {
    setError("");
    try {
      const res = await fetch(`${API_BASE}/auth/whatsapp/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (!res.ok) throw new Error("Failed to send OTP");
      setOtpSent(true);
    } catch (e) {
      setError(e.message);
    }
  };

  const verifyOtp = async () => {
    setError("");
    try {
      const res = await fetch(`${API_BASE}/auth/whatsapp/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp }),
      });
      if (!res.ok) throw new Error("Invalid OTP");
      const { access_token } = await res.json();
      // Backend issues a Supabase-compatible session token; store & redirect.
      localStorage.setItem("cineto_wa_token", access_token);
      window.location.href = "/";
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold mb-2 text-center">Welcome to Cineto</h1>
      <p className="text-slateui text-sm text-center mb-8">
        Sign in to rate movies & series and get AI-personalized recommendations.
      </p>

      <div className="space-y-3">
        <button
          onClick={signInWithGoogle}
          className="w-full bg-white text-obsidian font-semibold py-2.5 rounded-full hover:bg-slate-100 transition-colors"
        >
          Continue with Google
        </button>
        <button
          onClick={signInWithFacebook}
          className="w-full bg-[#1877F2] text-white font-semibold py-2.5 rounded-full hover:opacity-90 transition-opacity"
        >
          Continue with Facebook
        </button>
      </div>

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-obsidian-lighter" />
        <span className="text-slateui text-xs">OR</span>
        <div className="flex-1 h-px bg-obsidian-lighter" />
      </div>

      {/* WhatsApp OTP */}
      <div className="space-y-3">
        <input
          type="tel"
          placeholder="WhatsApp number (+977...)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full bg-obsidian-light rounded-full px-4 py-2.5 outline-none border border-obsidian-lighter focus:border-gold"
        />
        {!otpSent ? (
          <button
            onClick={sendOtp}
            className="w-full bg-crimson hover:bg-crimson-light text-white font-semibold py-2.5 rounded-full transition-colors"
          >
            Send OTP via WhatsApp
          </button>
        ) : (
          <>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full bg-obsidian-light rounded-full px-4 py-2.5 outline-none border border-obsidian-lighter focus:border-gold"
            />
            <button
              onClick={verifyOtp}
              className="w-full bg-gold hover:bg-gold-light text-obsidian font-semibold py-2.5 rounded-full transition-colors"
            >
              Verify & Sign In
            </button>
          </>
        )}
      </div>

      {error && <p className="text-crimson text-sm text-center mt-4">{error}</p>}

      <p className="text-center text-slateui text-sm mt-8">
        <Link href="/" className="hover:text-gold">Continue browsing as guest →</Link>
      </p>
    </div>
  );
}
