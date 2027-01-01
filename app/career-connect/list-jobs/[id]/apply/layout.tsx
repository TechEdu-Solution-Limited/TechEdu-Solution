import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: null },
  openGraph: null,
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
