import type { Metadata } from "next";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Practice | OpenSchools",
  description: "Practice questions by chapter, marks, and difficulty.",
};

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      {children}
    </>
  );
}
