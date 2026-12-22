// ============================================
// components/ui/Navbar.tsx
// Site navigation
// Shows different links based on auth state
// ============================================

"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "./Button";

interface NavbarProps {
  isAuthenticated?: boolean;
}

export function Navbar({ isAuthenticated = false }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="border-b border-gray-200 bg-white sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href="/" className="font-bold text-xl text-gray-900 tracking-tight">
            Your Store
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/products"
              className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
            >
              Products
            </Link>
            <Link
              href="/about"
              className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
            >
              About
            </Link>
            <Link
              href="/newsletter"
              className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
            >
              Newsletter
            </Link>
          </div>

          {/* Auth buttons */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button variant="primary" size="sm">
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link href="/products">
                  <Button variant="primary" size="sm">
                    Browse Products
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {menuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden py-4 border-t border-gray-100 flex flex-col gap-4">
            <Link
              href="/products"
              className="text-gray-600 hover:text-gray-900 text-sm font-medium"
              onClick={() => setMenuOpen(false)}
            >
              Products
            </Link>
            <Link
              href="/about"
              className="text-gray-600 hover:text-gray-900 text-sm font-medium"
              onClick={() => setMenuOpen(false)}
            >
              About
            </Link>
            <Link
              href="/newsletter"
              className="text-gray-600 hover:text-gray-900 text-sm font-medium"
              onClick={() => setMenuOpen(false)}
            >
              Newsletter
            </Link>
            {isAuthenticated ? (
              <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
                <Button variant="primary" size="sm" fullWidth>
                  Dashboard
                </Button>
              </Link>
            ) : (
              <Link href="/login" onClick={() => setMenuOpen(false)}>
                <Button variant="primary" size="sm" fullWidth>
                  Log in
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
