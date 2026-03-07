import type { Metadata } from "next";
import Script from "next/script";
import Navbar from "@/app/(marketing)/components/Navbar";

export const metadata: Metadata = {
  title: "Paper Generator | OpenSchools",
  description: "Generate custom question papers instantly. First paper free.",
};

export default function PaperGeneratorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Navbar />
      {children}
    </>
  );
}
