// components/ConditionalHeader.tsx
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Footer from "@/components/Footer/Footer";

export default function ConditionalFooter() {
  const pathname = usePathname();
  const [cbtFullscreen, setCbtFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setCbtFullscreen(
        document.documentElement.getAttribute("data-cbt-fullscreen") === "true"
      );
    };
    sync();
    window.addEventListener("cbt-fullscreen-changed", sync);
    return () => window.removeEventListener("cbt-fullscreen-changed", sync);
  }, []);

  if (pathname.startsWith("/auth") || cbtFullscreen) {
    return null;
  }

  return <Footer />;
}