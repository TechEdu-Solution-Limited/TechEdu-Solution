import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const canonical = `/career-connect/list-jobs/${encodeURIComponent(id)}`;
  return {
    title: "Job Details | TechEdu Solution",
    description: "View job details on CareerConnect.",
    alternates: { canonical },
    openGraph: { url: canonical, title: "Job Details | TechEdu Solution", description: "View job details on CareerConnect." },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
