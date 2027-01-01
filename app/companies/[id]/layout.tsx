import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const canonical = `/companies/${encodeURIComponent(id)}`;
  return {
    title: "Company Profile | TechEdu Solution",
    description: "View a company profile on TechEdu Solution.",
    alternates: { canonical },
    openGraph: { url: canonical, title: "Company Profile | TechEdu Solution", description: "View a company profile on TechEdu Solution." },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
