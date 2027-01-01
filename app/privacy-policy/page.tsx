import Link from "next/link";

// REVIEW BLOCKER: Replace this holding page with the final approved public
// privacy notice before merging. No draft policy or internal handover is published.
export default function PrivacyPolicyPage() {
  return (
    <main>
      <header className="mx-auto px-4 md:px-16 pt-36 pb-16 text-center bg-[#0D1140] text-white">
        <h1 className="text-4xl md:text-5xl font-extrabold">Privacy Policy</h1>
        <p className="mt-4 text-lg text-gray-200">TechEdu Solution Ltd</p>
      </header>
      <section className="max-w-3xl mx-auto px-4 py-12 md:py-20 text-gray-900 space-y-6">
        <h2 className="text-2xl font-semibold text-[#011F72]">Privacy notice awaiting publication</h2>
        <p>Our updated privacy notice is awaiting final approval.</p>
        <p>
          For questions about privacy or how your information is handled, contact{" "}
          <a className="text-[#011F72] underline break-all" href="mailto:info@techedusolution.com">
            info@techedusolution.com
          </a>.
        </p>
        <p>
          You can also reach us through our{" "}
          <Link className="text-[#011F72] underline" href="/contact">contact page</Link>.
        </p>
        <p>
          Looking for our intellectual property terms? See{" "}
          <Link className="text-[#011F72] underline" href="/copyright-and-licensing">
            Copyright &amp; Licensing
          </Link>.
        </p>
      </section>
    </main>
  );
}
