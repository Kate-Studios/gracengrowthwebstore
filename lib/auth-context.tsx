"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  onIdTokenChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  type User,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  emailVerified: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerified(firebaseUser?.emailVerified ?? false);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );
  }

  async function signUp(email: string, password: string) {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );

    try {
      await sendEmailVerification(credential.user);
    } catch {
      // The account exists even if email delivery fails.
      // The verification page will allow another attempt.
      console.warn("Initial verification email could not be sent.");
    }
  }

  async function logOut() {
    await signOut(auth);
  }

  async function resetPassword(email: string) {
    await sendPasswordResetEmail(
      auth,
      email.trim().toLowerCase()
    );
  }

  async function resendVerification() {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("You must sign in first.");
    }

    await currentUser.reload();

    if (!currentUser.emailVerified) {
      await sendEmailVerification(currentUser);
    } else {
      await currentUser.getIdToken(true);
      setEmailVerified(true);
    }
  }

  async function refreshUser(): Promise<boolean> {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setUser(null);
      setEmailVerified(false);
      return false;
    }

    await currentUser.reload();
    await currentUser.getIdToken(true);

    setUser(currentUser);
    setEmailVerified(currentUser.emailVerified);

    return currentUser.emailVerified;
  }

  async function getIdToken(): Promise<string | null> {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      return null;
    }

    return currentUser.getIdToken();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        emailVerified,
        signIn,
        signUp,
        logOut,
        resetPassword,
        resendVerification,
        refreshUser,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider"
    );
  }

  return context;
}