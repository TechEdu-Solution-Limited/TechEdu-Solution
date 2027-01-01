import type { Metadata } from "next";
import CopyrightAndTermsContent from "@/components/legal/CopyrightAndTermsContent";

export const metadata: Metadata = {
  title: "Copyright & Licensing – TechEdu Solution Limited",
  description: "Copyright notice, intellectual property, training material terms of use and licensing information.",
  alternates: { canonical: "/copyright-and-licensing" },
  openGraph: { url: "/copyright-and-licensing", title: "Copyright and Licensing | TechEdu Solution Ltd" },
};

export default function CopyrightAndLicensingPage() {
  return <CopyrightAndTermsContent />;
}
