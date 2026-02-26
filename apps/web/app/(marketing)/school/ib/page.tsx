import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "IB — International Baccalaureate | OpenSchools",
  description:
    "Everything you need to know about IB — founded in 1968, recognized in 150+ countries, 5,500+ World Schools globally. PYP, MYP, Diploma Programme and Career-related Programme. Browse IB classes and subjects on OpenSchools.",
};

/* ─── Types ───────────────────────────────────────────────── */

type Grade = { slug: string; name: string };

/* ─── Data fetching ───────────────────────────────────────── */

async function getIbGrades(): Promise<Grade[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
    const res = await fetch(`${apiUrl}/academic/school/boards/ib/grades`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

/* ─── Static content ──────────────────────────────────────── */

const STATS = [
  { value: "5,500+",  label: "Schools worldwide" },
  { value: "1.9M+",  label: "Students worldwide" },
  { value: "150+",   label: "Countries" },
  { value: "1968",   label: "Founded" },
];

const GOVERNANCE = [
  { label: "Full Name",       value: "International Baccalaureate Organization (IBO)" },
  { label: "Founded",         value: "1968" },
  { label: "Headquarters",    value: "Geneva, Switzerland" },
  { label: "Type",            value: "Non-profit international educational foundation" },
  { label: "Global Offices",  value: "Geneva, Washington D.C., The Hague, Singapore" },
];

const RESPONSIBILITIES = [
  "Designing curriculum frameworks for all four programs",
  "Setting global assessment standards and grading",
  "Authorizing IB World Schools worldwide",
  "Accreditation, quality assurance, and school reviews",
];

const INDIA_PRESENCE = [
  { state: "Maharashtra",  cities: "Mumbai, Pune" },
  { state: "Karnataka",    cities: "Bangalore" },
  { state: "Delhi NCR",    cities: "Delhi, Gurgaon, Noida" },
  { state: "Tamil Nadu",   cities: "Chennai" },
  { state: "Telangana",    cities: "Hyderabad" },
  { state: "Gujarat",      cities: "Ahmedabad, Surat" },
  { state: "Haryana",      cities: "Gurgaon, Faridabad" },
  { state: "West Bengal",  cities: "Kolkata" },
];

const GLOBAL_REGIONS = [
  "USA", "UK", "Canada", "Australia",
  "Germany", "France", "Netherlands", "Switzerland",
  "Singapore", "UAE", "Japan", "South Africa",
];

const CURRICULUM_LEVELS = [
  { label: "PYP",  range: "Ages 3–12",  desc: "Primary Years Programme — foundation of inquiry-based learning across all subjects" },
  { label: "MYP",  range: "Ages 11–16", desc: "Middle Years Programme — interdisciplinary approach connecting learning to real-world contexts" },
  { label: "DP",   range: "Ages 16–19", desc: "Diploma Programme — the most globally recognized pre-university qualification" },
  { label: "CP",   range: "Ages 16–19", desc: "Career-related Programme — combines DP courses with career and practical skills" },
];

const WHY_IB = [
  { title: "International university admissions",   desc: "IB is accepted by 5,500+ universities globally, including top institutions in the USA, UK, Canada, and Australia." },
  { title: "Holistic development",                  desc: "Not exam-focused. IB develops intellectual, personal, emotional, and social skills through integrated learning." },
  { title: "Global mobility",                       desc: "Ideal for internationally mobile families — a consistent curriculum recognized everywhere in the world." },
  { title: "Critical thinking & research skills",   desc: "The Extended Essay and TOK develop independent research and philosophical reasoning at an undergraduate level." },
  { title: "Strong internal assessment",            desc: "IA components reduce dependence on a single high-stakes exam. Performance is assessed across the full program." },
  { title: "University credit exemptions",          desc: "High IB scores (6–7) often earn direct course credit at universities, reducing degree duration and cost." },
];

const INTERESTING_FACTS = [
  "IB was originally created in 1968 for children of diplomats and internationally mobile families.",
  "IB students must complete CAS — Creativity, Activity, Service — as a mandatory core requirement.",
  "The Extended Essay (EE) is a 4,000-word independent research paper, equivalent to undergraduate work.",
  "IB is one of the most academically rigorous pre-university programs available globally.",
  "Universities in the USA and UK frequently grant advanced standing or credit for high IB DP scores.",
  "The maximum IB DP score is 45 points — combining 7 per subject and bonus points from core components.",
];

const COMPARISON = [
  { feature: "Governance",           ib: "International (IBO)",   cbse: "Govt of India",           icse: "CISCE",                state: "State Govt" },
  { feature: "Curriculum",           ib: "Inquiry-based",         cbse: "NCERT-based structured",  icse: "Extensive & detailed", state: "Varies by state" },
  { feature: "Exam focus",           ib: "Analytical / global",   cbse: "Entrance-aligned",        icse: "Descriptive",          state: "Regional focus" },
  { feature: "Global recognition",   ib: "Very High",             cbse: "Moderate",                icse: "Moderate",             state: "Limited" },
  { feature: "Internal assessment",  ib: "Strong",                cbse: "Moderate",                icse: "Strong",               state: "Limited" },
];

const CAREER_PATHWAYS = [
  { path: "International Universities",  exam: "Top global admissions" },
  { path: "Medicine Abroad",             exam: "UCAT / BMAT / MCAT" },
  { path: "Engineering Abroad",          exam: "SAT / ACT / A Levels" },
  { path: "Liberal Arts",                exam: "International universities" },
  { path: "Research Careers",            exam: "Doctoral programs" },
  { path: "Business & Economics",        exam: "Global MBA programs" },
  { path: "Policy & Global Affairs",     exam: "International organizations" },
  { path: "Finance & Consulting",        exam: "Analytical disciplines" },
];

/* ─── Shared style helpers ────────────────────────────────── */

const sectionTitle = (text: string) => (
  <h2
    style={{
      fontSize: "clamp(1.5rem, 3.5vw, 2.1rem)",
      fontWeight: 700,
      color: "#fff",
      marginBottom: "0.6rem",
    }}
  >
    {text}
  </h2>
);

const sectionSub = (text: string) => (
  <p style={{ color: "rgba(147,197,253,0.7)", marginBottom: "2.5rem", fontSize: "0.97rem", lineHeight: 1.6 }}>
    {text}
  </p>
);

/* ─── Page ────────────────────────────────────────────────── */

export default async function IbPage() {
  const grades = await getIbGrades();

  return (
    <main style={{ background: "#000", minHeight: "100vh", color: "#fff" }}>

      {/* ─── Hero ─────────────────────────────────────────── */}
      <section
        style={{
          position: "relative",
          minHeight: "60vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "7rem 1.5rem 5rem",
          overflow: "hidden",
          background: "#000",
        }}
      >
        <DottedGlowBackground
          gap={20}
          radius={1.5}
          color="rgba(147,197,253,0.7)"
          glowColor="rgba(96,165,250,0.95)"
          opacity={0.5}
          speedMin={0.3}
          speedMax={0.7}
          speedScale={0.6}
        />

        <div style={{ position: "relative", zIndex: 10, textAlign: "center", maxWidth: 820 }}>
          {/* Breadcrumb */}
          <nav style={{ marginBottom: "1.5rem" }}>
            <span style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.85rem" }}>
              <Link href="/school" style={{ color: "rgba(96,165,250,0.8)", textDecoration: "none" }}>
                School
              </Link>
              {" / "}
              IB
            </span>
          </nav>

          <CanvasText
            text="IB"
            className="text-6xl sm:text-7xl font-bold"
            colors={[
              "rgba(255,255,255,1)",
              "rgba(255,255,255,1)",
              "rgba(255,255,255,1)",
              "rgba(255,255,255,1)",
              "rgba(255,255,255,1)",
              "rgba(255,255,255,1)",
            ]}
          />

          <p
            style={{
              fontSize: "clamp(1rem, 2.5vw, 1.2rem)",
              color: "#fff",
              lineHeight: 1.75,
              marginBottom: "2.5rem",
              maxWidth: 660,
              margin: "0 auto 2.5rem",
            }}
          >
            A globally recognized education framework developed in Geneva. 5,500+ World Schools, recognized in 150+ countries, designed for research, critical thinking, and international university admissions.
          </p>

          {/* Stats */}
          <div
            style={{
              display: "flex",
              gap: "2rem",
              justifyContent: "center",
              flexWrap: "wrap",
              marginBottom: "2.5rem",
            }}
          >
            {STATS.map(({ value, label }) => (
              <div key={label} style={{ textAlign: "center" }}>
                <p style={{ fontSize: "1.9rem", fontWeight: 800, color: "#fff", lineHeight: 1 }}>{value}</p>
                <p style={{ fontSize: "0.75rem", color: "rgba(147,197,253,0.6)", textTransform: "uppercase", letterSpacing: "0.08em", marginTop: "0.3rem" }}>{label}</p>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href="/sign-in"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.8rem 1.75rem",
                borderRadius: "0.5rem",
                fontWeight: 700,
                fontSize: "0.95rem",
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 24px rgba(37,99,235,0.45)",
                color: "#fff",
                textDecoration: "none",
              }}
            >
              Start Practising <ArrowRight size={16} />
            </Link>
            <a
              href="#browse-classes"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "0.8rem 1.75rem",
                borderRadius: "0.5rem",
                fontWeight: 600,
                fontSize: "0.95rem",
                border: "1px solid rgba(96,165,250,0.35)",
                color: "rgba(147,197,253,0.9)",
                textDecoration: "none",
              }}
            >
              Browse Classes
            </a>
          </div>
        </div>
      </section>

      {/* ─── Overview & Governance ─────────────────────────── */}
      <section style={{ background: "#000", padding: "5rem 1.5rem" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(480px, 1fr))", gap: "3.5rem" }}>

            {/* Left — description */}
            <div>
              {sectionTitle("About IB")}
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                The International Baccalaureate (IB) is a globally recognized education framework designed to develop intellectual, personal, emotional, and social skills in students. It is widely regarded as one of the most academically rigorous and internationally accepted school curricula in the world.
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, fontSize: "0.97rem" }}>
                Unlike CBSE or ICSE, IB is not an Indian board. It is an international education foundation headquartered in Geneva, Switzerland. Schools must be formally authorized by the IBO to offer IB programs.
              </p>

              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginTop: "2rem", marginBottom: "0.85rem" }}>
                The IBO is responsible for:
              </h3>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {RESPONSIBILITIES.map((r) => (
                  <li key={r} style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem", color: "rgba(255,255,255,0.72)", fontSize: "0.92rem" }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#60A5FA", marginTop: "0.42rem", flexShrink: 0 }} />
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            {/* Right — governance facts */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.15rem", marginBottom: "1.25rem" }}>
                Establishment & Governance
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {GOVERNANCE.map(({ label, value }) => (
                  <div
                    key={label}
                    style={{
                      padding: "1rem 1.25rem",
                      background: "rgba(37,99,235,0.06)",
                      border: "1px solid rgba(37,99,235,0.2)",
                      borderRadius: "0.6rem",
                    }}
                  >
                    <p style={{ color: "rgba(147,197,253,0.55)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.3rem" }}>{label}</p>
                    <p style={{ color: "#fff", fontWeight: 500, fontSize: "0.92rem" }}>{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Presence in India & Abroad ────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Presence in India & Worldwide")}
          {sectionSub("200+ IB World Schools in India, concentrated in major metropolitan cities. Present in 150+ countries with 5,500+ schools globally.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "2.5rem" }}>

            {/* India by state */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                IB in India — States with Strong Presence
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                {INDIA_PRESENCE.map(({ state, cities }) => (
                  <div
                    key={state}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      padding: "0.7rem 1rem",
                      background: "#000",
                      border: "1px solid rgba(37,99,235,0.2)",
                      borderRadius: "0.5rem",
                    }}
                  >
                    <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.85rem", fontWeight: 600 }}>{state}</span>
                    <span style={{ color: "#60A5FA", fontSize: "0.75rem", marginTop: "0.15rem" }}>{cities}</span>
                  </div>
                ))}
              </div>
              <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.8rem", marginTop: "1rem", lineHeight: 1.5 }}>
                IB schools in India are primarily premium private institutions serving globally oriented families.
              </p>
            </div>

            {/* Global */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                Global Presence — 150+ Countries
              </h3>
              <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.87rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
                IB World Schools span every continent. Students worldwide access the same rigorous curriculum and globally standardized assessments.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {GLOBAL_REGIONS.map((country) => (
                  <span
                    key={country}
                    style={{
                      padding: "0.35rem 0.85rem",
                      borderRadius: "999px",
                      background: "rgba(37,99,235,0.12)",
                      border: "1px solid rgba(37,99,235,0.3)",
                      color: "rgba(147,197,253,0.85)",
                      fontSize: "0.8rem",
                      fontWeight: 500,
                    }}
                  >
                    {country}
                  </span>
                ))}
                <span
                  style={{
                    padding: "0.35rem 0.85rem",
                    borderRadius: "999px",
                    background: "rgba(37,99,235,0.06)",
                    border: "1px solid rgba(37,99,235,0.2)",
                    color: "rgba(147,197,253,0.5)",
                    fontSize: "0.8rem",
                  }}
                >
                  + 138 more
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Curriculum & Examinations ─────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Curriculum & Academic Structure")}
          {sectionSub("IB offers four programs spanning ages 3 to 19, all built on inquiry-based and interdisciplinary learning.")}

          {/* Programs */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1rem", marginBottom: "3.5rem" }}>
            {CURRICULUM_LEVELS.map((level, i) => (
              <div
                key={level.label}
                style={{
                  background: "#000",
                  border: "1px solid rgba(37,99,235,0.25)",
                  borderRadius: "0.75rem",
                  padding: "1.5rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.75rem" }}>
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: "rgba(37,99,235,0.2)",
                      border: "1px solid rgba(96,165,250,0.35)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: "#60A5FA",
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span style={{ color: "#60A5FA", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{level.range}</span>
                </div>
                <p style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "0.5rem" }}>{level.label}</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>{level.desc}</p>
              </div>
            ))}
          </div>

          {/* DP Subject Groups + Assessment */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "2rem" }}>

            {/* DP Subject Groups */}
            <div
              style={{
                background: "#000",
                border: "1px solid rgba(37,99,235,0.25)",
                borderRadius: "0.75rem",
                padding: "1.75rem",
              }}
            >
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "1.25rem" }}>
                IB Diploma Subject Groups
              </h3>
              <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.83rem", lineHeight: 1.5, marginBottom: "1rem" }}>
                Students choose 6 subjects — 3 at Higher Level (HL), 3 at Standard Level (SL):
              </p>
              {[
                { name: "Studies in Language & Literature",  desc: "First language and literature analysis" },
                { name: "Language Acquisition",              desc: "Second or additional language learning" },
                { name: "Individuals & Societies",           desc: "History, Geography, Economics, Psychology" },
                { name: "Sciences",                          desc: "Biology, Chemistry, Physics, Computer Science" },
                { name: "Mathematics",                       desc: "Analysis & Approaches or Applications" },
                { name: "Arts",                              desc: "Visual Arts, Music, Theatre, Film" },
              ].map(({ name, desc }) => (
                <div key={name} style={{ marginBottom: "0.85rem" }}>
                  <p style={{ color: "rgba(147,197,253,0.9)", fontWeight: 600, fontSize: "0.88rem", marginBottom: "0.2rem" }}>{name}</p>
                  <p style={{ color: "rgba(147,197,253,0.55)", fontSize: "0.8rem", lineHeight: 1.4 }}>{desc}</p>
                </div>
              ))}
            </div>

            {/* Core Components + Grading */}
            <div
              style={{
                background: "#000",
                border: "1px solid rgba(37,99,235,0.25)",
                borderRadius: "0.75rem",
                padding: "1.75rem",
              }}
            >
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "1.25rem" }}>
                Core Components & Grading
              </h3>
              <div style={{ marginBottom: "1.25rem" }}>
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>Mandatory Core (all DP students)</p>
                {[
                  "Extended Essay (EE) — 4,000-word independent research paper",
                  "Theory of Knowledge (TOK) — critical thinking and philosophy",
                  "CAS — Creativity, Activity, Service community engagement",
                ].map((item) => (
                  <div key={item} style={{ display: "flex", alignItems: "flex-start", gap: "0.55rem", marginBottom: "0.4rem" }}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#60A5FA", marginTop: "0.45rem", flexShrink: 0 }} />
                    <p style={{ color: "rgba(147,197,253,0.65)", fontSize: "0.83rem" }}>{item}</p>
                  </div>
                ))}
              </div>
              <div style={{ marginBottom: "1.25rem" }}>
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>Grading System</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>Each subject graded 1–7. Maximum total: 45 points. Core components contribute additional bonus points. Not percentage-based.</p>
              </div>
              <h4 style={{ color: "rgba(255,255,255,0.7)", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.6rem" }}>Assessment methods:</h4>
              {[
                "Internal assessments — projects and presentations",
                "External written examinations",
                "Essay-based and research submissions",
              ].map((r) => (
                <div key={r} style={{ display: "flex", alignItems: "flex-start", gap: "0.55rem", marginBottom: "0.4rem" }}>
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#60A5FA", marginTop: "0.45rem", flexShrink: 0 }} />
                  <p style={{ color: "rgba(147,197,253,0.65)", fontSize: "0.83rem" }}>{r}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Why IB ────────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={14} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Why IB Is Popular")}
          {sectionSub("Preferred by globally oriented families, research-minded students, and those targeting international universities.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
            {WHY_IB.map(({ title, desc }) => (
              <div
                key={title}
                style={{
                  background: "#000",
                  border: "1px solid rgba(37,99,235,0.25)",
                  borderRadius: "0.75rem",
                  padding: "1.5rem",
                }}
              >
                <p style={{ color: "#93C5FD", fontWeight: 700, fontSize: "0.97rem", marginBottom: "0.6rem" }}>{title}</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.87rem", lineHeight: 1.65 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Interesting Facts ─────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={12} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Less-Known Facts About IB")}
          {sectionSub("Six things most students and parents don't know about the International Baccalaureate.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
            {INTERESTING_FACTS.map((fact, i) => (
              <div
                key={i}
                style={{
                  background: "#000",
                  border: "1px solid rgba(37,99,235,0.2)",
                  borderRadius: "0.75rem",
                  padding: "1.5rem",
                  display: "flex",
                  gap: "1rem",
                  alignItems: "flex-start",
                }}
              >
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    color: "#60A5FA",
                    background: "rgba(37,99,235,0.15)",
                    border: "1px solid rgba(96,165,250,0.3)",
                    borderRadius: "0.3rem",
                    padding: "0.2rem 0.5rem",
                    flexShrink: 0,
                    marginTop: "0.1rem",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p style={{ color: "rgba(147,197,253,0.8)", fontSize: "0.88rem", lineHeight: 1.65 }}>{fact}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Comparison Table ──────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={12} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("IB vs Other Boards")}
          {sectionSub("How IB compares against CBSE, ICSE, and State Boards.")}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr>
                  {["Feature", "IB", "CBSE", "ICSE", "State Boards"].map((col, ci) => (
                    <th
                      key={col}
                      style={{
                        padding: "0.85rem 1.1rem",
                        textAlign: "left",
                        background: ci === 1 ? "rgba(37,99,235,0.18)" : "rgba(37,99,235,0.07)",
                        borderBottom: "1px solid rgba(37,99,235,0.3)",
                        color: ci === 1 ? "#93C5FD" : "rgba(147,197,253,0.6)",
                        fontWeight: 700,
                        fontSize: "0.8rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.feature} style={{ borderBottom: "1px solid rgba(37,99,235,0.1)" }}>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(255,255,255,0.75)", fontWeight: 500 }}>{row.feature}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "#93C5FD", fontWeight: 600, background: "rgba(37,99,235,0.06)" }}>{row.ib}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.cbse}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.icse}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.state}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── Career Pathways ───────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={12} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Career Pathways After IB")}
          {sectionSub("IB graduates are well-represented in top universities globally and are highly sought after in research, policy, and analytical disciplines.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
            {CAREER_PATHWAYS.map(({ path, exam }) => (
              <div
                key={path}
                style={{
                  background: "#000",
                  border: "1px solid rgba(37,99,235,0.22)",
                  borderRadius: "0.7rem",
                  padding: "1.25rem",
                }}
              >
                <p style={{ color: "#fff", fontWeight: 600, fontSize: "0.95rem", marginBottom: "0.4rem" }}>{path}</p>
                <p style={{ color: "#60A5FA", fontSize: "0.78rem", fontWeight: 500 }}>{exam}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Browse Classes ────────────────────────────────── */}
      <section id="browse-classes" style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={14} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Browse IB Classes")}
          {sectionSub(
            grades.length
              ? `${grades.length} classes available. Select a class to see its subjects and syllabus.`
              : "Classes and subjects will appear here once added to the system."
          )}

          {grades.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1.1rem" }}>
              {grades.map((grade) => (
                <Link
                  key={grade.slug}
                  href={`/school/ib/${grade.slug}`}
                  style={{ textDecoration: "none" }}
                >
                  <div
                    style={{
                      background: "#000",
                      border: "1px solid rgba(37,99,235,0.25)",
                      borderRadius: "0.75rem",
                      padding: "1.6rem 1.4rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      cursor: "pointer",
                      transition: "border-color 0.2s, background 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(96,165,250,0.5)";
                      (e.currentTarget as HTMLElement).style.background = "rgba(37,99,235,0.08)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(37,99,235,0.25)";
                      (e.currentTarget as HTMLElement).style.background = "#000";
                    }}
                  >
                    <div>
                      <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.7rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>IB</p>
                      <p style={{ color: "#fff", fontWeight: 600, fontSize: "1rem" }}>{grade.name}</p>
                    </div>
                    <ArrowRight size={16} color="rgba(96,165,250,0.6)" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div
              style={{
                border: "1px solid rgba(37,99,235,0.2)",
                borderRadius: "0.75rem",
                padding: "3rem",
                textAlign: "center",
                color: "rgba(147,197,253,0.5)",
                fontSize: "0.95rem",
              }}
            >
              Classes are being added to the system. Check back soon.
            </div>
          )}
        </div>
      </section>

      {/* ─── CTA ───────────────────────────────────────────── */}
      <section
        style={{
          background: "linear-gradient(to bottom, #000 0%, #030D1B 100%)",
          padding: "5rem 1.5rem",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <h2 style={{ fontSize: "clamp(1.5rem, 4vw, 2.25rem)", fontWeight: 700, color: "#fff", marginBottom: "1rem" }}>
            Start practising IB today
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Select your class above, pick a subject, and access curriculum-aligned practice questions designed to help you excel — whether for IB assessments or international university admissions.
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href="/sign-in"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.85rem 2rem",
                borderRadius: "0.5rem",
                fontWeight: 700,
                fontSize: "1rem",
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 32px rgba(37,99,235,0.5)",
                color: "#fff",
                textDecoration: "none",
              }}
            >
              Start Practising <ArrowRight size={16} />
            </Link>
            <Link
              href="/school"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "0.85rem 2rem",
                borderRadius: "0.5rem",
                fontWeight: 600,
                fontSize: "1rem",
                border: "1px solid rgba(96,165,250,0.35)",
                color: "rgba(147,197,253,0.9)",
                textDecoration: "none",
              }}
            >
              Explore Other Boards
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
