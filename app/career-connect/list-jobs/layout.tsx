import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Job Listings | TechEdu Solution",
  description: "Browse job opportunities on CareerConnect.",
  alternates: { canonical: "/career-connect/list-jobs" },
  openGraph: { url: "/career-connect/list-jobs", title: "Job Listings | TechEdu Solution", description: "Browse job opportunities on CareerConnect." },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
