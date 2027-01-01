import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Talent Directory | TechEdu Solution",
  description: "Explore the CareerConnect talent directory.",
  alternates: { canonical: "/career-connect/talents" },
  openGraph: { url: "/career-connect/talents", title: "Talent Directory | TechEdu Solution", description: "Explore the CareerConnect talent directory." },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
