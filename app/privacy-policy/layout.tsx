import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy – TechEdu Solution Limited",
  description: "Contact TechEdu Solution Ltd for privacy enquiries while the updated notice awaits approval.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: { url: "/privacy-policy", title: "Privacy Policy | TechEdu Solution Ltd" },
  // Remove noindex after the final approved privacy notice is published.
  robots: { index: false, follow: true },
};

export default function PrivacyPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
