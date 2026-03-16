import type { Metadata } from "next";
import Script from "next/script";
import NoCopy from "./components/NoCopy";

export const metadata: Metadata = {
  title: "Practice | OpenSchools",
  description: "Practice questions by chapter, marks, and difficulty.",
};

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NoCopy />
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="practice-no-copy">{children}</div>
    </>
  );
}
