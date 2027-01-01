import type { Metadata } from "next";

// This route currently renders the same example profile for every slug.
// Do not advertise duplicate example profiles as indexable public content.
export const metadata: Metadata = {
  alternates: { canonical: null },
  openGraph: null,
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
