import type { Metadata } from "next";
import Link from "next/link";
import CookieSettingsButton from "@/components/legal/CookieSettingsButton";

export const metadata: Metadata = {
  alternates: { canonical: "/cookie-policy" },
  openGraph: { url: "/cookie-policy", title: "Cookie Policy | TechEdu Solution Ltd" },
  title: "Cookie Policy | TechEdu Solution Ltd",
  description: "Information about browser storage, external media and your cookie choices on TechEdu Solution.",
};

const firstPartyCookies = [
  ["token", "Maintain your signed-in session", "Up to 2 days"],
  ["refreshToken", "Renew your signed-in session", "Up to 7 days"],
  ["userData", "Remember account and role information", "Up to 7 days"],
  ["userId", "Continue account onboarding", "Up to 7 days"],
];

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-gray-800 sm:px-6 sm:py-16">
      <h1 className="mb-5 text-3xl font-bold text-[#0D1140] md:text-4xl">Cookie Policy</h1>
      <div className="space-y-8 leading-relaxed">
        <p>TechEdu Solution Ltd uses cookies and similar browser storage to provide website features. This notice explains the storage implemented in our website and how to manage optional external media.</p>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#0D1140]">Your choices</h2>
          <p>Required storage supports services you request, such as your account, basket and payments. Optional YouTube players are blocked until you allow external media. You can reject optional storage, accept it or update your choice at any time.</p>
          <CookieSettingsButton className="inline-block rounded-lg border border-[#0D1140] px-4 py-2 font-semibold text-[#0D1140]" />
          <p>We remember your choice in this browser for up to 180 days. Changing your choice stops the website loading optional players again and removes any active player. We cannot delete storage already set directly by a third-party domain; your browser offers controls for clearing site data.</p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#0D1140]">First-party cookies</h2>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">First-party cookies and configured lifetimes</caption>
              <thead className="bg-gray-100">
                <tr><th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Purpose</th><th scope="col" className="p-3">Lifetime</th></tr>
              </thead>
              <tbody>
                {firstPartyCookies.map(([name, purpose, duration]) => (
                  <tr key={name} className="border-t border-gray-200">
                    <th scope="row" className="p-3 font-medium">{name}</th><td className="p-3">{purpose}</td><td className="p-3">{duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#0D1140]">Other browser storage</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong>Consent:</strong> techedu.cookie-consent (local storage, choice expires after 180 days).</li>
            <li><strong>Basket and checkout:</strong> cart (local storage), checkout.selection, checkout.preview and checkout.mode (session storage). These remember the items and options you select. checkout.pendingPayment stores the payment reference, basket item ID and whether confirmation is awaited, so checkout can verify the payment outcome before another attempt. It is kept for the browser tab session unless cleared when the matching payment is confirmed or fails. It does not store card details or the payment client secret.</li>
            <li><strong>CV builder and dashboard features:</strong> local storage can contain CV drafts, template preferences, onboarding completion, job drafts and recruitment workspace data. These support the features you use and may remain on the device until cleared or replaced; avoid using a shared browser for sensitive information.</li>
          </ul>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#0D1140]">Third-party services</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong>YouTube (optional):</strong> embedded videos use privacy-enhanced mode and load only after permission. Google may still receive device and playback information and use its own storage. <a href="https://policies.google.com/privacy" className="underline text-[#011F72]">Google privacy information</a>.</li>
            <li><strong>Stripe (payment):</strong> the card payment interface loads when you start a payment, even if optional media is rejected. Stripe may use payment security and fraud-prevention technology. Its documented cookies include __stripe_mid, __stripe_sid and m; actual cookies and their lifetimes depend on the payment flow and browser. <a href="https://stripe.com/gb/legal/cookies-policy" className="underline text-[#011F72]">Stripe Cookie Policy</a>.</li>
            <li><strong>Google sign-in, Firebase Storage and EmailJS:</strong> service integrations for sign-in, files and enquiries respectively. The providers may process data when you use the related service.</li>
          </ul>
          <p>The frontend currently contains no configured general-purpose website analytics or advertising pixel. Third-party storage and hosting or backend cookies can vary by browser and service configuration.</p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#0D1140]">More information</h2>
          <p>See our <Link href="/privacy-policy" className="underline text-[#011F72]">Privacy Policy</Link> for information about personal data. For questions, contact <a href="mailto:info@techedusolution.com" className="break-all underline text-[#011F72]">info@techedusolution.com</a>.</p>
        </section>
      </div>
    </main>
  );
}
