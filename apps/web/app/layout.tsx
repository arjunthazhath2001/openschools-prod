import "@repo/ui/styles.css";
import "./globals.css";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import UserSync from "./components/UserSync";
import PageTransition from "./components/PageTransition";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OpenSchools",
  description: "Practice questions for every student",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      signInFallbackRedirectUrl="/practice"
      signUpFallbackRedirectUrl="/practice"
      appearance={{
        layout: {
          unsafe_disableDevelopmentModeWarnings: true,
        },
      }}
    >
      <html lang="en" suppressHydrationWarning>
        <body className={geist.className}>
          <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

          {/* ContentSquare — heatmaps & session replay */}
          <Script
            src="https://t.contentsquare.net/uxa/505f150605190.js"
            strategy="lazyOnload"
          />

          {/* Google Analytics */}
          <Script
            src="https://www.googletagmanager.com/gtag/js?id=G-9ZT9CEFE61"
            strategy="lazyOnload"
          />
          <Script id="google-analytics" strategy="lazyOnload">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-9ZT9CEFE61');
          `}</Script>
          <UserSync />
          <PageTransition>{children}</PageTransition>
        </body>
      </html>
    </ClerkProvider>
  );
}
