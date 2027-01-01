import { Metadata } from "next";
import { SITE_ORIGIN, HOME_OPEN_GRAPH, getSiteVerification } from "@/lib/metadata/site";
import { Rubik, Poppins } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import Footer from "@/components/Footer";
import StickyCTA from "@/components/HomePage/StickyCTA";
import { RoleProvider } from "@/contexts/RoleContext";
import { CartProvider } from "@/contexts/CartContext";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { ProfileProvider } from "@/contexts/ProfileContext";
import CookieConsent from "@/components/CookieConsent";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ThemeProvider } from "next-themes";
import InternetCheck from "@/utils/internetCheck";

const rubik = Rubik({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  style: ["normal"],
  preload: true,
});

// const poppins = Poppins({
//   subsets: ["latin"],
//   weight: ["300", "400", "500", "600", "700", "800", "900"],
//   style: ["normal"],
//   preload: true,
// });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "TechEdu Solution Limited - Empowering Education & Career Growth",
  description:
    "Transform your academic and professional journey with TechEdu Solution Limited. Access personalized mentorship, scholarship guidance, CV building tools, and data-driven career development solutions.",
  keywords: [
    "education technology",
    "career development",
    "scholarship guidance",
    "academic mentorship",
    "professional training",
    "CV builder",
    "career growth",
    "graduate hiring",
    "training consultants",
    "CareerConnect",
  ],
  openGraph: HOME_OPEN_GRAPH,
  twitter: {
    card: "summary_large_image",
    title: "TechEdu Solution Limited - Empowering Education & Career Growth",
    description:
      "Transform your academic and professional journey with TechEdu Solution Limited. Access personalized mentorship, scholarship guidance, CV building tools, and data-driven career development solutions.",
    images: ["/og-image.jpg"],
    creator: "@techedusolution",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: getSiteVerification({
    google: process.env.GOOGLE_SITE_VERIFICATION,
    yandex: process.env.YANDEX_SITE_VERIFICATION,
    yahoo: process.env.YAHOO_SITE_VERIFICATION,
  }),
  authors: [{ name: "TechEdu Solution Limited" }],
  creator: "TechEdu Solution Limited",
  publisher: "TechEdu Solution Limited",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  category: "Education Technology",
  classification: "Business",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${rubik.className} antialiased`}>
        {/* <ThemeProvider attribute="class" defaultTheme="system" enableSystem> */}
        <RoleProvider>
          <CartProvider>
            <CookieConsentProvider>
              <ProfileProvider>
                <Header />
                <StickyCTA />
                {children}
                <InternetCheck />
                <Footer />
                <CookieConsent />
                <ToastContainer
                  position="top-right"
                  autoClose={3000}
                  hideProgressBar={false}
                  newestOnTop={false}
                  closeOnClick
                  rtl={false}
                  pauseOnFocusLoss
                  draggable
                  pauseOnHover
                  theme="light"
                />
              </ProfileProvider>
            </CookieConsentProvider>
          </CartProvider>
        </RoleProvider>
        {/* </ThemeProvider> */}
      </body>
    </html>
  );
}
