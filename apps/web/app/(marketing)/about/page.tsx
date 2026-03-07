import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About | OpenSchools",
  description:
    "Why we built OpenSchools — our thesis on AI, education, and the disruption of India's question bank market.",
};

export default function AboutPage() {
  return (
    <div className="flex" style={{ background: "var(--background)" }}>

      {/* ── Left: sticky image — stays pinned while scrolling, lifts when parent ends ── */}
      <div className="hidden lg:flex lg:w-1/2 shrink-0 sticky top-0 h-screen self-start flex-col justify-end">
        <img
          src="https://res.cloudinary.com/dnque9ctb/image/upload/v1772905147/download_2_px4lb2.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.18) 55%, transparent 100%)" }}
        />
        <div className="relative z-10 px-10 pb-14">
          <p className="text-xs font-semibold tracking-widest uppercase text-blue-300 mb-3">
            Our Mission
          </p>
          <h1 className="text-4xl font-bold text-white leading-tight mb-5" style={{ textShadow: "0 2px 16px rgba(0,0,0,0.6)" }}>
            About OpenSchools
          </h1>
          <ul className="space-y-3">
            {[
              "AI-powered, syllabus-aligned practice for every student",
              "Democratising access to high-quality educational content",
              "A merit-based platform for teachers who deserve more reach",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-white/85">
                <span className="mt-0.5 text-blue-300 text-base leading-none">★</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Right: scrollable content ── */}
      <div className="w-full lg:w-1/2 px-6 md:px-12 pb-20" style={{ paddingTop: "96px" }}>

        {/* Mobile heading */}
        <div className="lg:hidden mb-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-blue-400 mb-1">Our Mission</p>
          <h1 className="text-2xl font-bold text-white">About OpenSchools</h1>
        </div>

        <div className="max-w-xl space-y-10 text-[var(--muted-foreground)]">

          {/* Section 1 */}
          <section>
            <h2 className="text-lg font-bold text-white mb-3">The problem with question banks</h2>
            <p className="text-sm leading-relaxed mb-3">
              Every year, millions of Indian students spend ₹400–₹600 per subject on physical question banks — books that recycle the same questions with minor numerical changes, go out of date the moment a syllabus changes, and end up in the bin after one academic year.
            </p>
            <p className="text-sm leading-relaxed">
              The publishers who produce them have not fundamentally changed their model in decades. Errors remain uncorrected. Marking schemes lag. And students have no real alternative — so they keep buying.
            </p>
          </section>

          {/* Section 2 */}
          <section>
            <h2 className="text-lg font-bold text-white mb-3">Our core bet</h2>
            <p className="text-sm leading-relaxed mb-3">
              The cost of generating intelligent, domain-specific text has collapsed. Large language models, when given properly structured context — real question papers, solved examples, board-aligned marking schemes — can produce unlimited, accurate, syllabus-aligned practice questions at near-zero marginal cost.
            </p>
            <p className="text-sm leading-relaxed mb-4">
              That changes everything. If supply is infinite and cost approaches zero, then the ₹400–₹600 static book model is not just inefficient — it is obsolete.
            </p>
            <blockquote
              className="border-l-2 border-blue-500 pl-4 italic text-sm leading-relaxed text-white/70"
            >
              "If intelligent, domain-specific content generation has become extremely cheap, then the high-cost, static, error-prone Indian question bank market is vulnerable to disruption."
            </blockquote>
          </section>

          {/* Section 3 */}
          <section>
            <h2 className="text-lg font-bold text-white mb-3">Why AI hasn't replaced books yet</h2>
            <p className="text-sm leading-relaxed mb-3">
              Generic AI tools fail here for a specific reason: they lack structured domain context. School board marking schemes (CBSE, ICSE, IB, IGCSE) change annually, college syllabi vary by university, and competitive exam question formats follow precise, evolving patterns — 2-mark, 5-mark, case-based, assertion-reasoning. Without that context baked in, AI produces plausible-sounding but structurally wrong questions.
            </p>
            <p className="text-sm leading-relaxed">
              Most students also lack the prompting skills to extract quality output from raw AI tools, and token limits prevent uploading large documents repeatedly. OpenSchools eliminates all of that friction. Students just select a topic and practice — the context injection and quality control happen invisibly in the background.
            </p>
          </section>

          {/* Section 4 */}
          <section>
            <h2 className="text-lg font-bold text-white mb-3">What we are building</h2>
            <p className="text-sm leading-relaxed mb-4">
              A platform where practice is dynamic, personalised, and infinite — not static and gated behind a print run.
            </p>
            <ul className="space-y-2.5">
              {[
                { title: "Structured AI context", body: "High-quality question papers and domain examples feed our generation pipelines for Accountancy, Physics, Chemistry, and more — mark-wise, board-aligned, and formatted correctly." },
                { title: "No complexity for students", body: "No PDF uploads. No long prompts. No token anxiety. Select a topic, select a marks category, and practice." },
                { title: "Infinite variants", body: "Generate, regenerate, and explore questions endlessly. The supply does not run out." },
                { title: "Community scrutiny", body: "Questions are public. Students report errors. Teachers review. The community collectively improves quality — whether the mistake came from AI or a human author." },
              ].map(({ title, body }) => (
                <li key={title} className="flex items-start gap-3 text-sm leading-relaxed">
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                  <span><span className="font-semibold text-white">{title}. </span>{body}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 5 */}
          <section>
            <h2 className="text-lg font-bold text-white mb-3">The teaching layer</h2>
            <p className="text-sm leading-relaxed mb-3">
              There are brilliant teachers across India — in small towns, in villages — whose students swear by them. They are not famous YouTubers. They are not on Instagram. They simply teach exceptionally well, and almost no one beyond their immediate classroom knows it.
            </p>
            <p className="text-sm leading-relaxed mb-3">
              Current EdTech selects for production quality and social media reach — not pedagogical depth. OpenSchools aims to invert that. Our teacher layer gives educators a simple interface to record, publish, and reach students — with visibility earned through the quality of their explanations, not the size of their following.
            </p>
            <p className="text-sm leading-relaxed">
              If a teacher's explanation performs well, they gain distribution. Great teaching finds its audience — regardless of geography, fame, or studio setup.
            </p>
          </section>

          {/* Section 6 */}
          <section>
            <h2 className="text-lg font-bold text-white mb-3">The disruption we are chasing</h2>
            <p className="text-sm leading-relaxed mb-4">
              We are not building another EdTech subscription. We are making a structural bet that education shifts from <strong className="text-white">static printed scarcity</strong> to <strong className="text-white">dynamic digital abundance</strong> — and that a well-built platform with the right domain context and community layer can be the infrastructure that delivers it.
            </p>
            <blockquote
              className="border-l-2 border-blue-500 pl-4 italic text-sm leading-relaxed text-white/70"
            >
              "Practice becomes personalized, infinite, and continuously improving. The hidden teachers get found. The student who could only afford one book a year now has unlimited."
            </blockquote>
          </section>

          {/* Footer note */}
          <p className="text-xs text-[var(--muted-foreground)] pt-2 border-t border-[var(--card-border)]">
            Questions or thoughts? Write to us at{" "}
            <a href="mailto:founder@openschools.space" className="text-blue-400 hover:underline">
              founder@openschools.space
            </a>
          </p>

        </div>
      </div>
    </div>
  );
}
