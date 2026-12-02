import type { Metadata } from "next";
import Signup from "@/components/Signup/Signup";

export const metadata: Metadata = {
  title: "Sign Up",
  description: "Create a SIMS Raipur account to access NIMCET CBT test series.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SignupPage() {
  return <Signup />;
}