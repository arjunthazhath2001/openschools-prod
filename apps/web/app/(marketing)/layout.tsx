import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

export const metadata: Metadata = {
  title: "OpenSchools — Practice Questions for Every Student",
  description:
    "Practice exam questions for CBSE, ICSE, JEE, NEET, and more. Track your progress, save favourites, and learn from the best.",
  alternates: {
    canonical: "https://openschools.space",
  },
};

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Warm up the connection to the image CDN before any image requests */}
      <link rel="preconnect" href="https://i.ibb.co" />
      <link rel="dns-prefetch" href="https://i.ibb.co" />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
