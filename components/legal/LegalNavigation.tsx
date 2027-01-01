import Link from "next/link";

export default function LegalNavigation({ className = "" }: { className?: string }) {
  const links = [
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/terms-conditions", label: "Terms & Conditions" },
    { href: "/copyright-and-licensing", label: "Copyright & Licensing" },
    { href: "/contact#registered-company-information", label: "Company information" },
  ];
  return (
    <nav aria-label="Legal information" className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-xs ${className}`}>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {label}<span className="sr-only"> (opens in a new tab)</span>
        </Link>
      ))}
    </nav>
  );
}
