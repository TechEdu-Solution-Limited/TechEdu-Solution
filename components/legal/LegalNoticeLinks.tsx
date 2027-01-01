import Link from "next/link";

interface LegalNoticeLinksProps {
  includeTerms?: boolean;
  className?: string;
}

// Open legal notices in a separate tab so in-progress forms are not lost.
export default function LegalNoticeLinks({
  includeTerms = false,
  className = "text-sm text-gray-700",
}: LegalNoticeLinksProps) {
  const linkClass = "text-[#011F72] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <p className={className}>
      Read our{" "}
      <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className={linkClass}>
        Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
      </Link>
      {includeTerms && (
        <>
          {" and "}
          <Link href="/terms-conditions" target="_blank" rel="noopener noreferrer" className={linkClass}>
            Terms &amp; Conditions<span className="sr-only"> (opens in a new tab)</span>
          </Link>
        </>
      )}
      .
    </p>
  );
}
