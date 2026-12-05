import type { Metadata } from "next";
import HeroBanner from "@/components/HeroBanner/HeroBanner";
import NimcetOverview from "@/components/NimcetOverview/NimcetOverview";
import NimcetOfferings from "@/components/NimcetGuideComponents/NimcetOfferings/NimcetOfferings";
import TestSeriesCatalog from "@/components/TestSeriesCatalog/TestSeriesCatalog";
import ExploreSubjects from "@/components/ExploreSubjects/ExploreSubjects";
import { SITE_NAME, SITE_URL } from "@/utils/site";
import AboutSIMS from "@/components/AboutSIMS/AboutSIMS";

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} | NIMCET Preparation & CBT Test Series`,
  },
  description:
    "Crack NIMCET for NIT MCA admissions with SIMS Raipur. Practice on an exam-style CBT test series, explore subjects, and prepare for NIMCET 2027.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
    title: `${SITE_NAME} | NIMCET Preparation & CBT Test Series`,
    description:
      "Crack NIMCET for NIT MCA admissions with SIMS Raipur. Practice on an exam-style CBT test series and explore the full syllabus.",
  },
};

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "NIMCET preparation platform and CBT mock test series by SIMS Raipur for NIT MCA entrance aspirants.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HeroBanner />
      <NimcetOverview />
      <NimcetOfferings />
      <AboutSIMS/>
      <TestSeriesCatalog />
      <ExploreSubjects />
    </>
  );
}
