"use client";

import Link from "next/link";
import { useCookieConsent } from "@/contexts/CookieConsentContext";
import { youtubeEmbedUrl } from "@/lib/privacy/cookieConsent";

// No iframe, thumbnail, preconnect or third-party script exists before consent.
export default function ConsentVideo({ videoId, title }: { videoId: string; title: string }) {
  const { consent, openSettings } = useCookieConsent();
  const src = youtubeEmbedUrl(consent, videoId);

  if (!src) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gray-100 p-4 text-center text-gray-900">
        <p className="font-semibold">{title}</p>
        <p className="text-sm">Allow external media to play this YouTube video.</p>
        <button type="button" onClick={openSettings} className="rounded-lg bg-[#0D1140] px-4 py-2 text-sm font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D1140]">
          Cookie settings
        </button>
        <Link href="/cookie-policy" className="text-xs underline text-[#011F72]">About external media</Link>
      </div>
    );
  }

  return (
    <iframe
      src={src}
      title={title}
      className="h-full w-full border-0"
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
    />
  );
}
