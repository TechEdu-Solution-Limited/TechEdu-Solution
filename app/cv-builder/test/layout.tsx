import type { Metadata } from "next";

// Internal template preview, not the public CV builder landing page.
export const metadata: Metadata = {
  alternates: { canonical: null },
  openGraph: null,
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
