"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCookieConsent } from "@/contexts/CookieConsentContext";

export default function CookieConsent() {
  const { ready, consent, settingsOpen, savePreferences, openSettings, closeSettings } = useCookieConsent();
  const [externalMedia, setExternalMedia] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (settingsOpen) {
      setExternalMedia(consent?.externalMedia ?? false);
      headingRef.current?.focus();
    }
  }, [settingsOpen, consent?.externalMedia]);

  if (!ready || (consent && !settingsOpen)) return null;

  const actionClass = "w-full sm:w-auto rounded-lg border border-[#0D1140] bg-[#0D1140] px-4 py-2 font-medium text-white hover:bg-[#28356f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D1140]";

  return (
    <section aria-labelledby="cookie-consent-heading" className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-4">
      <div className="mx-auto max-w-4xl max-h-[75dvh] overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 sm:p-6 shadow-2xl text-gray-900">
        <h2 id="cookie-consent-heading" ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-[#0D1140]">
          {settingsOpen ? "Cookie settings" : "Your privacy choices"}
        </h2>
        <p className="mt-2 text-sm">
          We use storage to support services you request, such as signing in and using your basket.
          Optional external video players are blocked unless you allow them. You can change your choice at any time.
        </p>
        <p className="mt-2 text-sm">
          Read our <Link href="/cookie-policy" className="underline font-medium text-[#011F72]">Cookie Policy</Link>
          {" "}and <Link href="/privacy-policy" className="underline font-medium text-[#011F72]">Privacy Policy</Link>.
        </p>

        {settingsOpen && (
          <fieldset className="mt-4 space-y-3 rounded-lg border border-gray-200 p-3">
            <legend className="px-1 text-sm font-semibold">Storage choices</legend>
            <div>
              <p className="font-medium">Required service storage — always active when needed</p>
              <p className="text-sm text-gray-600">Account sessions, basket, payment and the consent choice itself.</p>
            </div>
            <label className="flex items-start gap-3 border-t border-gray-200 pt-3">
              <input
                type="checkbox"
                checked={externalMedia}
                onChange={(event) => setExternalMedia(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-[#0D1140]"
              />
              <span>
                <span className="block font-medium">External media (optional)</span>
                <span className="block text-sm text-gray-600">Allow YouTube embedded videos. The provider may access browser storage and receive device and usage information.</span>
              </span>
            </label>
          </fieldset>
        )}

        <div className="mt-4 flex flex-col flex-wrap gap-2 sm:flex-row">
          <button type="button" className={actionClass} onClick={() => savePreferences({ externalMedia: false })}>Reject optional</button>
          <button type="button" className={actionClass} onClick={() => savePreferences({ externalMedia: true })}>Accept all</button>
          {settingsOpen ? (
            <>
              <button type="button" className={actionClass} onClick={() => savePreferences({ externalMedia })}>Save preferences</button>
              {consent && (
                <button type="button" className="rounded-lg px-4 py-2 underline text-[#0D1140]" onClick={closeSettings}>Cancel</button>
              )}
            </>
          ) : (
            <button type="button" className="rounded-lg px-4 py-2 underline text-[#0D1140] focus-visible:outline focus-visible:outline-2" onClick={openSettings}>Manage settings</button>
          )}
        </div>
      </div>
    </section>
  );
}
