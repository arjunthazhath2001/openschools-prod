import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — OpenSchools",
  description: "How OpenSchools collects, uses, and protects your personal information.",
};

const EFFECTIVE_DATE = "1 March 2025";
const CONTACT_EMAIL  = "founder@openschools.space";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-lg font-semibold text-white mb-3">{title}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed" style={{ color: "rgba(147,197,253,0.7)" }}>
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen" style={{ background: "#060d2e" }}>
      <div className="max-w-3xl mx-auto px-6 py-20">

        <p className="text-xs uppercase tracking-widest mb-4" style={{ color: "rgba(147,197,253,0.4)" }}>
          Legal
        </p>
        <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
        <p className="text-sm mb-12" style={{ color: "rgba(147,197,253,0.4)" }}>
          Effective date: {EFFECTIVE_DATE}
        </p>

        <Section title="1. Introduction">
          <p>
            OpenSchools (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) operates the website openschools.space and its associated
            services (collectively, the &quot;Platform&quot;). This Privacy Policy explains what information we collect,
            how we use it, and the choices you have.
          </p>
          <p>
            By using the Platform you agree to the collection and use of information in accordance with this policy.
          </p>
        </Section>

        <Section title="2. Information We Collect">
          <p><strong className="text-white">Account information.</strong> When you create an account we collect your
          name, email address, and any profile details you choose to provide (such as your school, class, or role).</p>
          <p><strong className="text-white">Usage data.</strong> We automatically record information about how you
          interact with the Platform — questions attempted, study time, chapters visited, subscription status, and
          similar activity data — to power features such as leaderboards, progress tracking, and personalised
          recommendations.</p>
          <p><strong className="text-white">Device and technical data.</strong> We may collect your IP address,
          browser type, operating system, and referring URLs to help us diagnose issues and improve performance.</p>
          <p><strong className="text-white">Cookies.</strong> We use cookies and similar technologies to keep you
          signed in and to understand how the Platform is used. You can disable cookies in your browser settings,
          but some features may not function correctly as a result.</p>
        </Section>

        <Section title="3. How We Use Your Information">
          <p>We use the information we collect to:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Provide, maintain, and improve the Platform.</li>
            <li>Personalise your learning experience and recommend relevant content.</li>
            <li>Process subscription payments and manage your account.</li>
            <li>Display leaderboard rankings and performance statistics.</li>
            <li>Send you service-related communications (e.g., account alerts, updates).</li>
            <li>Detect, investigate, and prevent fraudulent or unauthorised activity.</li>
            <li>Comply with applicable legal obligations.</li>
          </ul>
        </Section>

        <Section title="4. AI-Generated Content">
          <p>
            OpenSchools uses artificial intelligence to generate practice questions across subjects and syllabi.
            The questions generated on the Platform are curated, reviewed, and made available to users as part of
            the service. We do not use your personal responses to questions to train third-party AI models without
            your explicit consent.
          </p>
        </Section>

        <Section title="5. Sharing of Information">
          <p>
            We do not sell, rent, or trade your personal information to third parties for their marketing purposes.
            We may share information with:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong className="text-white">Service providers</strong> who assist us in operating the Platform
            (e.g., authentication, payment processing, cloud hosting, analytics) and who are contractually required
            to protect your data.</li>
            <li><strong className="text-white">Legal authorities</strong> when required by law or to protect the
            rights and safety of OpenSchools and its users.</li>
          </ul>
        </Section>

        <Section title="6. Data Retention">
          <p>
            We retain your personal data for as long as your account is active or as needed to provide the service.
            You may request deletion of your account and associated data at any time by contacting us at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-400 hover:underline">{CONTACT_EMAIL}</a>.
            Certain data may be retained for legitimate legal or operational purposes after deletion.
          </p>
        </Section>

        <Section title="7. Security">
          <p>
            We take reasonable technical and organisational measures to protect your information against unauthorised
            access, alteration, disclosure, or destruction. However, no method of transmission over the internet is
            100% secure, and we cannot guarantee absolute security.
          </p>
        </Section>

        <Section title="8. Children's Privacy">
          <p>
            The Platform is intended for students from Class 6 onwards (approximately 11 years and above). We do not
            knowingly collect personal information from children under 13 without verifiable parental consent. If you
            believe a child under 13 has provided us with personal information, please contact us immediately.
          </p>
        </Section>

        <Section title="9. Changes to This Policy">
          <p>
            We may update this Privacy Policy from time to time. We will notify you of significant changes by posting
            the new policy on this page with an updated effective date. Your continued use of the Platform after
            changes are posted constitutes your acceptance of those changes.
          </p>
        </Section>

        <Section title="10. Contact Us">
          <p>
            If you have any questions or concerns about this Privacy Policy, please contact us at:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-400 hover:underline">{CONTACT_EMAIL}</a>
          </p>
        </Section>

      </div>
    </div>
  );
}
