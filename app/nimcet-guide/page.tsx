

import type { Metadata } from "next";
import NimcetAbout from "@/components/NimcetGuideComponents/NimcetAbout/NimcetAbout";
import NimcetSyllabus from "@/components/NimcetGuideComponents/NimcetSyllabus/NimcetSyllabus";
import NimcetOfferings from "@/components/NimcetGuideComponents/NimcetOfferings/NimcetOfferings";
import NimcetOverview from "@/components/NimcetOverview/NimcetOverview";

export const metadata: Metadata = {
  title: "NIMCET Guide & Syllabus",
  description:
    "Complete NIMCET exam guide by SIMS Raipur: what NIMCET is, NIT MCA admissions, detailed subject-wise syllabus (Mathematics, Logical Reasoning, Computer Awareness, English), and preparation offerings.",
  alternates: {
    canonical: "/nimcet-guide",
  },
  openGraph: {
    url: "/nimcet-guide",
    title: "NIMCET Guide & Syllabus | SIMS Raipur",
    description:
      "Explore the complete NIMCET exam overview, subject-wise syllabus, and preparation programmes by SIMS Raipur.",
  },
};

export default function NimcetGuidePage() {
  return (
    <>
      <NimcetOverview />
      <NimcetSyllabus />
      <NimcetOfferings />
    </>
  );
}
