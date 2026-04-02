export default function NewsletterPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-16 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-4xl font-bold">Newsletter</h1>
        <p className="mb-6 text-lg text-gray-600">
          Join the newsletter to get updates on new products, helpful resources,
          and special offers.
        </p>

        <form className="flex max-w-md flex-col gap-4">
          <input
            type="email"
            placeholder="Enter your email"
            className="rounded-lg border px-4 py-3"
          />
          <button className="rounded-lg bg-black px-6 py-3 text-white">
            Subscribe
          </button>
        </form>
      </div>
    </main>
  );
}