import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — OpenSchools",
  description: "Terms and conditions governing use of the OpenSchools platform.",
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

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen" style={{ background: "#060d2e" }}>
      <div className="max-w-3xl mx-auto px-6 py-20">

        <p className="text-xs uppercase tracking-widest mb-4" style={{ color: "rgba(147,197,253,0.4)" }}>
          Legal
        </p>
        <h1 className="text-4xl font-bold text-white mb-2">Terms of Service</h1>
        <p className="text-sm mb-12" style={{ color: "rgba(147,197,253,0.4)" }}>
          Effective date: {EFFECTIVE_DATE}
        </p>

        <Section title="1. Acceptance of Terms">
          <p>
            By accessing or using OpenSchools (&quot;Platform&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) at openschools.space,
            you agree to be bound by these Terms of Service (&quot;Terms&quot;). If you do not agree to these Terms, you
            must not use the Platform. These Terms apply to all visitors, students, teachers, and any other users.
          </p>
        </Section>

        <Section title="2. Description of Service">
          <p>
            OpenSchools is an AI-powered practice question bank serving students and teachers across multiple
            educational segments in India and internationally, including:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong className="text-white">School students (Classes 6–12)</strong> — covering CBSE, ICSE, IB,
            IGCSE, and State Board syllabi.</li>
            <li><strong className="text-white">Competitive exam aspirants</strong> — covering JEE, NEET, and other
            entrance examinations.</li>
            <li><strong className="text-white">University / Higher Education students</strong> — covering syllabi
            of major affiliating universities across India.</li>
          </ul>
          <p>
            The Platform provides structured, curated practice questions, leaderboards, performance tracking,
            teacher tools, and subscription-based access to premium content.
          </p>
        </Section>

        <Section title="3. Eligibility">
          <p>
            You must be at least 11 years old (or have verifiable parental consent if younger) to use the Platform.
            By registering, you confirm that the information you provide is accurate and that you will keep it
            up to date.
          </p>
        </Section>

        <Section title="4. Accounts">
          <p>
            You are responsible for maintaining the confidentiality of your account credentials and for all activity
            that occurs under your account. You agree to notify us immediately of any unauthorised use of your
            account at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-400 hover:underline">{CONTACT_EMAIL}</a>.
          </p>
        </Section>

        <Section title="5. Intellectual Property and Content Ownership">
          <p>
            <strong className="text-white">Platform content.</strong> All questions, answer explanations, topic
            structures, design elements, and other content made available on the Platform by OpenSchools are the
            intellectual property of OpenSchools or its licensors and are protected by applicable copyright and
            intellectual property laws.
          </p>
          <p>
            <strong className="text-white">AI-generated questions.</strong> Questions on the Platform are generated
            using artificial intelligence under the direction and curation of OpenSchools. The resulting content
            is owned by OpenSchools. Where a teacher uses OpenSchools tools to commission generation of questions
            for their own syllabus, those questions remain the intellectual property of OpenSchools unless a
            separate written agreement states otherwise.
          </p>
          <p>
            <strong className="text-white">Prohibited redistribution.</strong> You may not copy, reproduce,
            distribute, publish, sell, sublicense, or otherwise exploit any content from the Platform — including
            individual questions, question sets, answer keys, or any portion thereof — in any form or by any
            means, without the prior written approval of OpenSchools. Unauthorised redistribution or sale of
            Platform content will be treated as copyright infringement and may result in civil and/or criminal
            legal action without further notice.
          </p>
        </Section>

        <Section title="6. Acceptable Use">
          <p>You agree not to:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Use the Platform for any unlawful purpose or in violation of these Terms.</li>
            <li>Scrape, crawl, or systematically download content from the Platform by automated means.</li>
            <li>Attempt to reverse-engineer, decompile, or extract the Platform&apos;s source code or question
            database.</li>
            <li>Impersonate any person or entity, or misrepresent your affiliation with any person or entity.</li>
            <li>Interfere with or disrupt the integrity or performance of the Platform.</li>
            <li>Share your account credentials with others or allow multiple users to access the Platform under
            a single account.</li>
          </ul>
        </Section>

        <Section title="7. Subscriptions and Payments">
          <p>
            Certain features of the Platform require a paid subscription. Subscription fees are charged in advance
            on a periodic basis. All payments are processed securely through Razorpay. Fees are
            non-refundable except where required by applicable law or at our sole discretion.
          </p>
          <p>
            We reserve the right to change subscription pricing at any time. Any pricing changes will be
            communicated to active subscribers before taking effect.
          </p>
        </Section>

        <Section title="8. Termination">
          <p>
            We reserve the right to suspend or terminate your account at any time, with or without notice, if we
            believe you have violated these Terms or engaged in conduct harmful to other users or the Platform.
            Upon termination, your right to access the Platform immediately ceases.
          </p>
        </Section>

        <Section title="9. Disclaimer of Warranties">
          <p>
            The Platform is provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind,
            either express or implied. We do not warrant that the Platform will be uninterrupted, error-free, or
            free of viruses or other harmful components. Questions are generated with care but we do not guarantee
            the accuracy, completeness, or suitability of any content for any particular purpose.
          </p>
        </Section>

        <Section title="10. Limitation of Liability">
          <p>
            To the maximum extent permitted by law, OpenSchools shall not be liable for any indirect, incidental,
            special, consequential, or punitive damages arising from your use of, or inability to use, the
            Platform — including loss of data, loss of profits, or loss of goodwill — even if we have been advised
            of the possibility of such damages.
          </p>
        </Section>

        <Section title="11. Governing Law">
          <p>
            These Terms shall be governed by and construed in accordance with the laws of India. Any disputes
            arising under or in connection with these Terms shall be subject to the exclusive jurisdiction of
            the courts located in India.
          </p>
        </Section>

        <Section title="12. Changes to These Terms">
          <p>
            We may update these Terms from time to time. We will notify you of material changes by posting the
            revised Terms on this page with an updated effective date. Your continued use of the Platform after
            the revised Terms are posted constitutes your acceptance of the changes.
          </p>
        </Section>

        <Section title="13. Contact Us">
          <p>
            If you have any questions about these Terms, please contact us at:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-400 hover:underline">{CONTACT_EMAIL}</a>
          </p>
        </Section>

      </div>
    </div>
  );
}
