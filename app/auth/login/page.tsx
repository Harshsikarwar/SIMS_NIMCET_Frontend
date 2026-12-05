import type { Metadata } from "next";
import Login from "@/components/Login/Login";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your SIMS Raipur NIMCET preparation account.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginPage() {
  return (
    <div>
      <Login />
    </div>
  );
}