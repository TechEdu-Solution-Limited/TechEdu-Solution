import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CV Samples | TechEdu Solution",
  description: "Explore CV templates and samples.",
  alternates: { canonical: "/tools/cv-builder/samples" },
  openGraph: { url: "/tools/cv-builder/samples", title: "CV Samples | TechEdu Solution", description: "Explore CV templates and samples." },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
