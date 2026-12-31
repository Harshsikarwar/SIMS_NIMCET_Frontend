
import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import ConditionalHeader from "@/components/ConditionalHeader/ConditionalHeader";
import ConditionalFooter from "@/components/ConditionalFooter/ConditionalFooter";
import { SITE_NAME, SITE_URL } from "@/utils/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | NIMCET Preparation & CBT Test Series`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Prepare for NIMCET with SIMS Raipur. Take full-length CBT mock tests on an exam-style interface and explore the complete NIMCET syllabus and study guide.",
  keywords: [
    "NIMCET",
    "NIMCET preparation",
    "NIMCET CBT test series",
    "NIMCET mock test",
    "NIMCET syllabus",
    "MCA entrance exam",
    "SIMS Raipur",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | NIMCET Preparation & CBT Test Series`,
    description:
      "Prepare for NIMCET with SIMS Raipur. Take full-length CBT mock tests on an exam-style interface and explore the complete NIMCET syllabus and study guide.",
    images: [
      {
        url: "/images/nimcet.png",
        alt: "SIMS Raipur NIMCET Preparation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | NIMCET Preparation & CBT Test Series`,
    description:
      "Prepare for NIMCET with SIMS Raipur. Full-length CBT mock tests and complete NIMCET guide.",
    images: ["/images/nimcet.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <ConditionalHeader />
        </Suspense>
        {children}
        <Suspense fallback={null}>
          <ConditionalFooter />
        </Suspense>
      </body>
    </html>
  );
}
