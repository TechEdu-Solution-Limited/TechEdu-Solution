import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Package Estimator | TechEdu Solution",
  description: "Estimate the services you need.",
  alternates: { canonical: "/tools/package-estimator/start" },
  openGraph: { url: "/tools/package-estimator/start", title: "Package Estimator | TechEdu Solution", description: "Estimate the services you need." },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
