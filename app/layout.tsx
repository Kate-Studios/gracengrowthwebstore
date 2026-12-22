import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/lib/auth-context";

export const metadata = {
  title: "Grace N Growth",
  description: "Practical digital resources for families, learning, and growth.",
};

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${plusJakarta.variable} font-sans`}>
        <AuthProvider>
          <header className="sticky top-0 z-50 border-b border-stone-300 bg-cream-100/90 backdrop-blur">
            <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
              <a href="/" className="text-2xl font-semibold tracking-tight text-stone-900">
                Grace N Growth
              </a>

              <div className="flex items-center gap-6 text-sm font-medium text-stone-800">
                <a href="/" className="hover:text-blue-500">
                  Home
                </a>
                <a href="/products" className="hover:text-blue-500">
                  Products
                </a>
                <a href="/about" className="hover:text-blue-500">
                  About
                </a>
                <a href="/newsletter" className="hover:text-blue-500">
                  Newsletter
                </a>
              </div>
            </nav>
          </header>

          {children}

          <footer className="mt-20 border-t border-stone-300 bg-stone-200">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-stone-700 md:flex-row md:items-center md:justify-between">
              <p>© 2026 Grace N Growth. All rights reserved.</p>
              <div className="flex gap-5">
                <a href="/products" className="hover:text-blue-500">
                  Shop
                </a>
                <a href="/about" className="hover:text-blue-500">
                  About
                </a>
                <a href="/newsletter" className="hover:text-blue-500">
                  Newsletter
                </a>
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}