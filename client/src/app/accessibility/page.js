import Link from "next/link";

export default function AccessibilityPage() {
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl rounded-lg bg-white p-8 shadow-md">
        <h1 className="mb-4 text-4xl font-bold text-[var(--coffee-brown)]">
          Accessibility
        </h1>
        <p className="mb-6 leading-relaxed text-gray-700">
          Wild Bean Coffee wants people with disabilities to be able to use
          wildbeancoffeeshop.com, including with a keyboard, a screen reader, or
          other assistive technology. If a page, form, or order flow gets in
          your way, contact us and we will help you complete it another way.
        </p>
        <p className="mb-6 leading-relaxed text-gray-700">
          Email{" "}
          <a
            href="mailto:info@wildbeancoffeeshop.com"
            className="text-[var(--lime-green-ink)] underline hover:text-[var(--lime-green-ink-dark)]"
          >
            info@wildbeancoffeeshop.com
          </a>{" "}
          or call{" "}
          <a
            href="tel:+12272807062"
            className="text-[var(--lime-green-ink)] underline hover:text-[var(--lime-green-ink-dark)]"
          >
            +1 227-280-7062
          </a>
          . The cafe is at 1532 Rockville Pike, Rockville, MD 20852.
        </p>
        <Link
          href="/"
          className="text-[var(--lime-green-ink)] font-medium underline hover:text-[var(--lime-green-ink-dark)]"
        >
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
