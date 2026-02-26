import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "IGCSE — International General Certificate of Secondary Education | OpenSchools",
  description:
    "Everything you need to know about IGCSE — conducted by Cambridge Assessment International Education, recognized in 160+ countries, 10,000+ schools worldwide. Grade 10 equivalent with flexible subject choices. Browse IGCSE classes and subjects on OpenSchools.",
};

/* ─── Types ───────────────────────────────────────────────── */

type Grade = { slug: string; name: string };

/* ─── Data fetching ───────────────────────────────────────── */

async function getIgcseGrades(): Promise<Grade[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
    const res = await fetch(`${apiUrl}/academic/school/boards/igcse/grades`, {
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
  { value: "10,000+",  label: "Schools worldwide" },
  { value: "160+",     label: "Countries" },
  { value: "1988",     label: "Introduced" },
  { value: "Grade 10", label: "Equivalent" },
];

const GOVERNANCE = [
  { label: "Conducted by",        value: "Cambridge Assessment International Education (CAIE)" },
  { label: "Parent Organization", value: "University of Cambridge" },
  { label: "Introduced",          value: "1988" },
  { label: "Headquarters",        value: "Cambridge, United Kingdom" },
  { label: "Type",                value: "International examination board" },
];

const RESPONSIBILITIES = [
  "Designing curriculum frameworks and syllabi",
  "Conducting IGCSE and A Level examinations globally",
  "Accrediting Cambridge International Schools",
  "Setting internationally benchmarked assessment standards",
];

const INDIA_PRESENCE = [
  { state: "Maharashtra",  cities: "Mumbai, Pune" },
  { state: "Karnataka",    cities: "Bangalore" },
  { state: "Tamil Nadu",   cities: "Chennai" },
  { state: "Telangana",    cities: "Hyderabad" },
  { state: "Delhi NCR",    cities: "Delhi, Noida, Gurgaon" },
  { state: "Gujarat",      cities: "Ahmedabad, Surat" },
  { state: "West Bengal",  cities: "Kolkata" },
  { state: "Rajasthan",    cities: "Jaipur" },
];

const GLOBAL_REGIONS = [
  "UK", "USA", "Canada", "Australia",
  "UAE", "Singapore", "South Africa", "Germany",
  "France", "Netherlands", "Malaysia", "Kenya",
];

const CURRICULUM_LEVELS = [
  { label: "Cambridge Primary",       range: "Ages 5–11",  desc: "Foundation learning in English, Mathematics, and Science under the Cambridge framework" },
  { label: "Lower Secondary",         range: "Ages 11–14", desc: "Cambridge Lower Secondary — builds core knowledge and prepares students for IGCSE" },
  { label: "IGCSE Year 1",            range: "Grade 9",    desc: "Subject selection begins. Coursework and internal assessments commence" },
  { label: "IGCSE Year 2",            range: "Grade 10",   desc: "IGCSE examinations — the internationally recognized qualification, sat in May/June or Oct/Nov" },
];

const WHY_IGCSE = [
  { title: "International university admissions",  desc: "IGCSE is recognized by universities in 160+ countries, including the UK, USA, Canada, Australia, and the UAE." },
  { title: "Flexible subject choices",             desc: "No rigid stream divisions — students choose subjects based on interest and career goals, unlike fixed Science/Commerce/Arts tracks." },
  { title: "Strong conceptual foundation",         desc: "Emphasis on application, analysis, and real-world problem solving rather than rote memorization develops lasting academic skills." },
  { title: "Globally transferable qualification",  desc: "IGCSE is recognized worldwide, making it the ideal choice for internationally mobile families and globally-oriented students." },
  { title: "Smooth pathway to A-Levels or IB",    desc: "IGCSE provides the natural academic foundation for Cambridge AS & A Levels or the IB Diploma Programme." },
  { title: "Diverse assessment methods",           desc: "Coursework, practicals, oral assessments, and written exams develop a broader range of skills beyond single-format testing." },
];

const INTERESTING_FACTS = [
  "IGCSE was introduced in 1988 as an international alternative to the UK GCSE, designed specifically for globally mobile students.",
  "Students can sit IGCSE exams in two sessions annually — May/June or October/November — offering exam scheduling flexibility.",
  "It is one of the most widely taken secondary qualifications in the world, available in 160+ countries.",
  "Coursework components can significantly impact final grades, rewarding consistent academic effort throughout the year.",
  "IGCSE allows subject-level flexibility rarely seen in Indian boards — students build their own subject combination.",
  "High-scoring IGCSE students often receive advanced placement or recognition when applying to international universities.",
];

const COMPARISON = [
  { feature: "Governance",         igcse: "Cambridge (UK)",         cbse: "Govt of India",      icse: "CISCE",         ib: "International (IBO)" },
  { feature: "Curriculum",         igcse: "Flexible",               cbse: "Structured",         icse: "Detailed",      ib: "Inquiry-based" },
  { feature: "Streams",            igcse: "No rigid streams",       cbse: "Science/Commerce/Arts", icse: "Stream (11–12)", ib: "Interdisciplinary" },
  { feature: "Global Recognition", igcse: "Very High",              cbse: "Moderate",           icse: "Moderate",      ib: "Very High" },
  { feature: "Assessment Style",   igcse: "Application-based",      cbse: "Exam-focused",       icse: "Descriptive",   ib: "Research-based" },
];

const CAREER_PATHWAYS = [
  { path: "Cambridge A Levels",       exam: "Top international universities" },
  { path: "IB Diploma",               exam: "Global university admissions" },
  { path: "Engineering Abroad",       exam: "SAT / A Level pathway" },
  { path: "Medicine Abroad",          exam: "UCAT / BMAT / A Levels" },
  { path: "Liberal Arts",             exam: "International universities" },
  { path: "Business & Economics",     exam: "Global programs" },
  { path: "Research Careers",         exam: "International doctoral programs" },
  { path: "International Study",      exam: "160+ country options" },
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

export default async function IgcsePage() {
  const grades = await getIgcseGrades();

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
              IGCSE
            </span>
          </nav>

          <CanvasText
            text="IGCSE"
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
            The internationally recognized Grade 10 qualification conducted by Cambridge Assessment International Education. Flexible subject choices, globally accepted, and the natural gateway to A-Levels and the IB Diploma.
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
              {sectionTitle("About IGCSE")}
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                The International General Certificate of Secondary Education (IGCSE) is a globally recognized secondary school qualification offered by Cambridge Assessment International Education (CAIE), part of the University of Cambridge. IGCSE is equivalent to Class 10 in the Indian system and is widely accepted by universities and institutions worldwide.
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, fontSize: "0.97rem" }}>
                Unlike CBSE or ICSE, IGCSE does not impose rigid stream divisions. Students select subjects based on their academic interests and career goals, typically choosing 5–14 subjects from a broad range of disciplines. The qualification is designed to develop analytical thinking, independent learning, and global awareness.
              </p>

              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginTop: "2rem", marginBottom: "0.85rem" }}>
                Cambridge is responsible for:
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
          {sectionSub("600–700+ Cambridge-affiliated schools in India, primarily in metropolitan cities. Present in 160+ countries with 10,000+ schools globally.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "2.5rem" }}>

            {/* India by state */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                IGCSE in India — States with Strong Presence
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
                IGCSE schools in India are mostly premium private institutions serving globally oriented families.
              </p>
            </div>

            {/* Global */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                Global Presence — 160+ Countries
              </h3>
              <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.87rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
                Cambridge International Schools span every continent. IGCSE is taken by millions of students annually, making it one of the most widely used secondary qualifications in the world.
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
                  + 148 more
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
          {sectionSub("Cambridge schools follow a continuous progression from Primary through Lower Secondary to IGCSE, emphasizing conceptual understanding at every stage.")}

          {/* Levels */}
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

          {/* Subject Groups + Examination */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "2rem" }}>

            {/* Subject Groups */}
            <div
              style={{
                background: "#000",
                border: "1px solid rgba(37,99,235,0.25)",
                borderRadius: "0.75rem",
                padding: "1.75rem",
              }}
            >
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "0.5rem" }}>
                Subject Groups
              </h3>
              <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.83rem", lineHeight: 1.5, marginBottom: "1rem" }}>
                No rigid streams — students choose 5–14 subjects from:
              </p>
              {[
                { name: "English",          desc: "First Language, Second Language, Literature" },
                { name: "Mathematics",      desc: "Core and Extended levels available" },
                { name: "Sciences",         desc: "Physics, Chemistry, Biology, Combined Science" },
                { name: "Humanities",       desc: "History, Geography, Economics, Global Perspectives" },
                { name: "Business & ICT",   desc: "Business Studies, Computer Science, Accounting" },
                { name: "Languages & Arts", desc: "Foreign Languages, Visual Art, Drama, Music" },
              ].map(({ name, desc }) => (
                <div key={name} style={{ marginBottom: "0.85rem" }}>
                  <p style={{ color: "rgba(147,197,253,0.9)", fontWeight: 600, fontSize: "0.88rem", marginBottom: "0.2rem" }}>{name}</p>
                  <p style={{ color: "rgba(147,197,253,0.55)", fontSize: "0.8rem", lineHeight: 1.4 }}>{desc}</p>
                </div>
              ))}
            </div>

            {/* Examinations */}
            <div
              style={{
                background: "#000",
                border: "1px solid rgba(37,99,235,0.25)",
                borderRadius: "0.75rem",
                padding: "1.75rem",
              }}
            >
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "1.25rem" }}>
                Examination & Evaluation
              </h3>
              <div style={{ marginBottom: "1.25rem" }}>
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>IGCSE — Grade 10 Examination</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>Sat in May/June or October/November sessions. Graded A*–G (traditional) or 9–1 scale. Internationally benchmarked standards.</p>
              </div>
              <h4 style={{ color: "rgba(255,255,255,0.7)", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.6rem" }}>Assessment components:</h4>
              {[
                "Written examinations (primary component)",
                "Coursework and portfolio submissions",
                "Oral assessments for language subjects",
                "Practical examinations for sciences",
                "Project-based components",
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

      {/* ─── Why IGCSE ─────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={14} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Why IGCSE Is Popular")}
          {sectionSub("Preferred by globally oriented students, families planning international education, and those targeting universities abroad.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
            {WHY_IGCSE.map(({ title, desc }) => (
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
          {sectionTitle("Less-Known Facts About IGCSE")}
          {sectionSub("Six things most students and parents don't know about the International General Certificate of Secondary Education.")}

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
          {sectionTitle("IGCSE vs Other Boards")}
          {sectionSub("How IGCSE compares against CBSE, ICSE, and the International Baccalaureate.")}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr>
                  {["Feature", "IGCSE", "CBSE", "ICSE", "IB"].map((col, ci) => (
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
                    <td style={{ padding: "0.85rem 1.1rem", color: "#93C5FD", fontWeight: 600, background: "rgba(37,99,235,0.06)" }}>{row.igcse}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.cbse}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.icse}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.ib}</td>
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
          {sectionTitle("Career Pathways After IGCSE")}
          {sectionSub("IGCSE serves as the foundation for A-Levels, IB, and international university admission pathways across 160+ countries.")}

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
          {sectionTitle("Browse IGCSE Classes")}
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
                  href={`/school/igcse/${grade.slug}`}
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
                      <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.7rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>IGCSE</p>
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
            Start practising IGCSE today
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Select your class above, pick a subject, and access curriculum-aligned practice questions designed to help you excel — whether for IGCSE examinations or international university admissions.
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
