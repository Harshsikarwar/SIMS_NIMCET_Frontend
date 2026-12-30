import type { Metadata } from "next";
import EnquiryForm from "@/components/EnquiryForm/EnquiryForm";

export const metadata: Metadata = {
  title: "Enquiry | SIMS Raipur",
  description: "Contact easily with SIMS to know more about NIMCET course.",
};

export default function Enquiry() {
  return (
    <main className="min-h-screen bg-[#ffe3c3] px-4 py-10 text-[#171717] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <EnquiryForm/>
      </div>
    </main>
  );
}
