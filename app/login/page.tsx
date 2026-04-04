"use client";

import { useState } from "react";
import { auth, googleProvider } from "../lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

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

  return (
    <div style={{ maxWidth: "400px", margin: "50px auto", textAlign: "center" }}>
      <h1>Login</h1>

      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ width: "100%", padding: "10px", marginBottom: "10px" }}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ width: "100%", padding: "10px", marginBottom: "10px" }}
      />

      <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={handleSignUp}>Sign Up</button>
        <button onClick={handleLogin}>Log In</button>
        <button onClick={handleGoogleLogin}>Google Sign-In</button>
        <button onClick={handleLogout}>Log Out</button>
      </div>

      {message && <p style={{ marginTop: "20px" }}>{message}</p>}
    </div>
  );
}