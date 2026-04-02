export default function Home() {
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
                className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition hover:opacity-90"
              >
                Shop Products
              </a>

              <a
                href="/newsletter"
                className="rounded-full border border-black/10 bg-white px-6 py-3 text-sm font-medium transition hover:bg-gray-50"
              >
                Join Newsletter
              </a>
            </div>
          </div>

          <div className="rounded-[2rem] border border-black/5 bg-gradient-to-br from-white to-gray-100 p-8 shadow-sm">
            <div className="flex min-h-[420px] items-center justify-center rounded-[1.5rem] border border-dashed border-black/10 bg-white">
              <p className="max-w-xs text-center text-sm leading-6 text-gray-400">
                Add a product mockup, worksheet preview, or brand image here.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-black/5 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 md:grid-cols-3">
          <div className="rounded-3xl border border-black/5 bg-[#fcfcfb] p-8 shadow-sm">
            <h3 className="mb-3 text-xl font-semibold">Thoughtful</h3>
            <p className="leading-7 text-gray-600">
              Resources made with clarity, purpose, and real usefulness in mind.
            </p>
          </div>

          <div className="rounded-3xl border border-black/5 bg-[#fcfcfb] p-8 shadow-sm">
            <h3 className="mb-3 text-xl font-semibold">Simple</h3>
            <p className="leading-7 text-gray-600">
              Clean, easy-to-use digital products without clutter or confusion.
            </p>
          </div>

          <div className="rounded-3xl border border-black/5 bg-[#fcfcfb] p-8 shadow-sm">
            <h3 className="mb-3 text-xl font-semibold">Practical</h3>
            <p className="leading-7 text-gray-600">
              Designed for everyday use, not just to look nice on a screen.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">
              Featured
            </p>
            <h2 className="text-3xl font-semibold tracking-tight">
              Start with a simple favorite
            </h2>
          </div>

          <a href="/products" className="text-sm font-medium text-gray-600 hover:text-black">
            View all products
          </a>
        </div>

        <div className="rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm md:p-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex min-h-[280px] items-center justify-center rounded-[1.5rem] bg-gray-50">
              <p className="text-sm text-gray-400">Featured product preview</p>
            </div>

            <div className="flex flex-col justify-center">
              <h3 className="mb-3 text-3xl font-semibold">
                Oklahoma Land Deal Checklist
              </h3>
              <p className="mb-5 leading-7 text-gray-600">
                A practical checklist to help evaluate land deals clearly and
                confidently.
              </p>
              <p className="mb-6 text-2xl font-semibold">$19.00</p>

              <div className="flex gap-4">
                <a
                  href="/products/oklahoma-land-deal-checklist"
                  className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
                >
                  View Product
                </a>
                <a
                  href="/products"
                  className="rounded-full border border-black/10 px-6 py-3 text-sm font-medium"
                >
                  Browse More
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}