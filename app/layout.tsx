import "./globals.css";

export const metadata = {
  title: "Grace N Growth",
  description: "Practical digital resources for families, learning, and growth.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#f7f3ea] text-[#1f2937] antialiased">
        <header className="sticky top-0 z-50 border-b border-[#d9d1c3] bg-[#f7f3ea]/90 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a href="/" className="text-2xl font-semibold tracking-tight text-[#264653]">
              Grace N Growth
            </a>

            <div className="flex items-center gap-6 text-sm font-medium text-[#4b5563]">
              <a href="/" className="hover:text-[#264653]">
                Home
              </a>
              <a href="/products" className="hover:text-[#264653]">
                Products
              </a>
              <a href="/about" className="hover:text-[#264653]">
                About
              </a>
              <a href="/newsletter" className="hover:text-[#264653]">
                Newsletter
              </a>
            </div>
          </nav>
        </header>

        {children}

        <footer className="mt-20 border-t border-[#d9d1c3] bg-[#efe8dc]">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-[#6b7280] md:flex-row md:items-center md:justify-between">
            <p>© 2026 Grace N Growth. All rights reserved.</p>
            <div className="flex gap-5">
              <a href="/products" className="hover:text-[#264653]">
                Shop
              </a>
              <a href="/about" className="hover:text-[#264653]">
                About
              </a>
              <a href="/newsletter" className="hover:text-[#264653]">
                Newsletter
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}