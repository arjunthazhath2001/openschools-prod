"use client";

import { usePathname } from "next/navigation";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // key change causes React to unmount+remount the div, restarting the CSS animation.
  // Pure CSS opacity fade — no movement, no framer-motion.
  return (
    <div key={pathname} className="page-fade-in">
      {children}
    </div>
  );
}
