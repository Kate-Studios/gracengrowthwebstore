"use client";

import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  const handleSignUp = async () => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      setMessage(`Account created: ${result.user.email}`);
    } catch (error: any) {
      setMessage(error.message);
    }
  };

  const handleLogin = async () => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      setMessage(`Logged in: ${result.user.email}`);
    } catch (error: any) {
      setMessage(error.message);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setMessage(`Google login: ${result.user.email}`);
    } catch (error: any) {
      setMessage(error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setMessage("Logged out");
    } catch (error: any) {
      setMessage(error.message);
    }
  };

  const handleBuy = async () => {
    try {
      console.log("Buy button clicked");

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: "land-checklist",
          email: user?.email || "test@example.com",
        }),
      });

      console.log("Response status:", res.status);

      const data = await res.json();
      console.log("Response data:", data);

      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || "Checkout failed");
        setMessage(data.error || "Checkout failed");
      }
    } catch (err: any) {
      console.error("handleBuy error:", err);
      alert("Something went wrong");
      setMessage(err.message || "Something went wrong");
    }
  };

  return (
    <main>
      <section className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="grid items-center gap-14 md:grid-cols-2">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">
              Practical digital resources
            </p>

            <h1 className="mb-6 text-5xl font-semibold leading-tight tracking-tight md:text-6xl">
              Simple tools for
              <span className="block">growth, learning,</span>
              and real life.
            </h1>

            <p className="mb-8 max-w-xl text-lg leading-8 text-gray-600">
              Grace N Growth offers thoughtful digital products designed to be
              useful, beautiful, and easy to use in everyday life.
            </p>

            <div className="flex flex-wrap gap-4">
              <a
                href="/products"
                className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
              >
                Shop Products
              </a>

              <a
                href="/newsletter"
                className="rounded-full border border-black/10 px-6 py-3 text-sm font-medium"
              >
                Join Newsletter
              </a>

              <button
                type="button"
                onClick={handleBuy}
                className="rounded-full bg-green-600 px-6 py-3 text-sm font-medium text-white"
              >
                Buy Test Product
              </button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-black/5 bg-gray-100 p-8">
            <div className="flex min-h-[420px] items-center justify-center">
              <p className="text-gray-400">Add product image here</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-black/5 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 md:grid-cols-3">
          <div className="rounded-3xl border p-8">
            <h3 className="mb-3 text-xl font-semibold">Thoughtful</h3>
            <p className="text-gray-600">
              Resources made with clarity and purpose.
            </p>
          </div>

          <div className="rounded-3xl border p-8">
            <h3 className="mb-3 text-xl font-semibold">Simple</h3>
            <p className="text-gray-600">
              Clean and easy-to-use products.
            </p>
          </div>

          <div className="rounded-3xl border p-8">
            <h3 className="mb-3 text-xl font-semibold">Practical</h3>
            <p className="text-gray-600">
              Designed for real everyday use.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-24">
        <div className="rounded-[2rem] border border-black/5 bg-white p-8 shadow-sm">
          <p className="mb-2 text-sm uppercase text-gray-500">Account</p>
          <h2 className="mb-6 text-3xl font-semibold">
            Login or create an account
          </h2>

          {user ? (
            <p className="mb-4 text-green-600">Logged in as: {user.email}</p>
          ) : (
            <p className="mb-4 text-gray-500">Not logged in</p>
          )}

          <div className="space-y-4">
            {!user && (
              <>
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border px-4 py-3"
                />

                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border px-4 py-3"
                />

                <div className="flex flex-wrap gap-3">
                  <button onClick={handleSignUp} className="bg-black text-white px-6 py-3 rounded-full">
                    Sign Up
                  </button>

                  <button onClick={handleLogin} className="border px-6 py-3 rounded-full">
                    Log In
                  </button>

                  <button onClick={handleGoogleLogin} className="border px-6 py-3 rounded-full">
                    Google Sign-In
                  </button>
                </div>
              </>
            )}

            {user && (
              <button onClick={handleLogout} className="border px-6 py-3 rounded-full">
                Log Out
              </button>
            )}

            {message && <p className="text-sm text-gray-600">{message}</p>}
          </div>
        </div>
      </section>
    </main>
  );
}