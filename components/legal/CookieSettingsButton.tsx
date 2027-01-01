"use client";

import { useCookieConsent } from "@/contexts/CookieConsentContext";

export default function CookieSettingsButton({ className = "" }: { className?: string }) {
  const { openSettings } = useCookieConsent();
  return (
    <button
      type="button"
      onClick={openSettings}
      className={`underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
    >
      Cookie settings
    </button>
  );
}
