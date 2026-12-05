import type { Metadata } from "next";
import ForgotPassword from "@/components/ForgotPassword/ForgotPassword";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your SIMS Raipur account password.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ForgotPasswordPage() {
  return (
    <div>
      <ForgotPassword />
    </div>
  );
}