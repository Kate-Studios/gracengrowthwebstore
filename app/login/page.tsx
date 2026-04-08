"use client";

// app/login/page.tsx
// Grace N Growth — Login / Sign Up page
// Fixed: import path changed from "../lib/firebase" to "@/lib/firebase"
// Styled to match the premium cream aesthetic of the store.

import { useState } from "react";
import { auth, googleProvider } from "@/lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import Link from "next/link";

type Mode = "login" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      setMessage({ text: `Welcome! Account created for ${result.user.email}`, type: "success" });
    } catch (error: any) {
      setMessage({ text: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      setMessage({ text: `Welcome back, ${result.user.email}`, type: "success" });
    } catch (error: any) {
      setMessage({ text: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setMessage({ text: `Signed in as ${result.user.email}`, type: "success" });
    } catch (error: any) {
      setMessage({ text: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await signOut(auth);
      setMessage({ text: "You've been signed out.", type: "success" });
    } catch (error: any) {
      setMessage({ text: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = mode === "login" ? handleLogin : handleSignUp;

  return (
    <div
      className="min-h-screen bg-[#F7F4EF] flex items-center justify-center px-4"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');`}</style>

      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-[#EDE9E1] border border-[#D8D6D0] flex items-center justify-center text-xl shadow-sm">
              ✦
            </div>
            <span className="text-sm font-semibold text-[#2C2B28] tracking-tight">Grace N Growth</span>
            <span className="text-[10px] font-light text-[#8C8A84] tracking-widest uppercase">Faith-based resources</span>
          </Link>
        </div>

        {/* Card */}
        <div className="bg-white border border-[#D8D6D0] rounded-2xl shadow-[0_2px_16px_rgba(44,43,40,0.07)] overflow-hidden">

          {/* Mode tabs */}
          <div className="grid grid-cols-2 border-b border-[#D8D6D0]">
            {(["login", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setMessage(null); }}
                className={`py-3.5 text-xs font-semibold tracking-wide uppercase transition-colors ${
                  mode === m
                    ? "bg-[#F7F4EF] text-[#2C2B28] border-b-2 border-[#2C2B28]"
                    : "bg-white text-[#8C8A84] hover:text-[#5A5955]"
                }`}
              >
                {m === "login" ? "Log In" : "Sign Up"}
              </button>
            ))}
          </div>

          <div className="p-7">
            <h1 className="text-xl font-bold text-[#2C2B28] tracking-tight mb-1">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-xs font-light text-[#8C8A84] mb-6">
              {mode === "login"
                ? "Sign in to access your downloads and orders."
                : "Create an account to manage your purchases."}
            </p>

            {/* Fields */}
            <div className="flex flex-col gap-3 mb-4">
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-[#F7F4EF] border border-[#D8D6D0] rounded-xl px-4 py-3 text-sm font-light text-[#2C2B28] placeholder-[#B0AEA8] focus:outline-none focus:border-[#7BA7BC] focus:shadow-[0_0_0_3px_rgba(123,167,188,0.12)] transition-all"
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-[#F7F4EF] border border-[#D8D6D0] rounded-xl px-4 py-3 text-sm font-light text-[#2C2B28] placeholder-[#B0AEA8] focus:outline-none focus:border-[#7BA7BC] focus:shadow-[0_0_0_3px_rgba(123,167,188,0.12)] transition-all"
              />
            </div>

            {/* Primary action */}
            <button
              onClick={handleSubmit}
              disabled={loading || !email || !password}
              className="w-full bg-[#2C2B28] text-[#F7F4EF] text-sm font-semibold py-3 rounded-xl transition-all duration-200 mb-4 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_0_1px_rgba(44,43,40,0.1),0_0_16px_rgba(123,167,188,0.15)] hover:shadow-[0_0_0_1px_rgba(44,43,40,0.15),0_0_20px_rgba(123,167,188,0.25),0_4px_12px_rgba(44,43,40,0.18)] hover:-translate-y-px"
            >
              {loading ? "Please wait…" : mode === "login" ? "Log In" : "Create Account"}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-[#EDE9E1]" />
              <span className="text-xs font-light text-[#B0AEA8]">or</span>
              <div className="flex-1 h-px bg-[#EDE9E1]" />
            </div>

            {/* Google */}
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-[#F7F4EF] border border-[#D8D6D0] text-[#2C2B28] text-sm font-medium py-3 rounded-xl flex items-center justify-center gap-2.5 hover:bg-[#EDE9E1] hover:border-[#B0AEA8] transition-all duration-200 disabled:opacity-50 mb-6"
            >
              {/* Google "G" icon */}
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            {/* Sign out */}
            <button
              onClick={handleLogout}
              disabled={loading}
              className="w-full text-xs font-light text-[#B0AEA8] hover:text-[#5A5955] transition-colors py-1 disabled:opacity-50"
            >
              Sign out of current account
            </button>
          </div>
        </div>

        {/* Feedback message */}
        {message && (
          <div
            className={`mt-4 px-4 py-3 rounded-xl text-sm font-light text-center border ${
              message.type === "success"
                ? "bg-[#EBF3EE] border-[#C2D9CB] text-[#4A7A5C]"
                : "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Back to store */}
        <p className="text-center text-xs font-light text-[#8C8A84] mt-6">
          <Link href="/" className="hover:text-[#2C2B28] transition-colors underline underline-offset-2">
            ← Back to store
          </Link>
        </p>
      </div>
    </div>
  );
}
