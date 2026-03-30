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
  metadataBase: new URL("https://openschools.space"),
  title: "OpenSchools — Practice Questions for CBSE, ICSE, IB, IGCSE, JEE, NEET, CAT & More",
  description: "Practice questions for CBSE, ICSE, IB, IGCSE, JEE, NEET, CAT, IELTS, MTech, BCom, BTech, MCom, BBA, and MBA exams. Chapter-wise questions for school, college, and competitive exam students.",
  alternates: {
    canonical: "https://openschools.space",
  },
  icons: {
    icon: "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png",
    apple: "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png",
  },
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
        elements: {
          // Center the sign-in modal card vertically in the viewport on all screen sizes.
          modalContent: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          },
        },
      }}
    >
      <html lang="en" suppressHydrationWarning>
        <body className={geist.className}>
          <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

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
          {/* Microsoft Clarity */}
          <Script id="microsoft-clarity" strategy="lazyOnload">{`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "vqzfg8cdia");
          `}</Script>

          {/* Organization schema — site-wide */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Organization",
                name: "OpenSchools",
                url: "https://openschools.space",
                logo: "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png",
                description:
                  "Practice questions for CBSE, ICSE, IB, IGCSE, JEE, NEET, CAT, and more exam types.",
              }),
            }}
          />

          <UserSync />
          <PageTransition>{children}</PageTransition>
        </body>
      </html>
    </ClerkProvider>
  );
}
