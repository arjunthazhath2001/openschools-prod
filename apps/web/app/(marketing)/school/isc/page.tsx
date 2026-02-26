import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "ISC — Indian School Certificate (Class 12) | OpenSchools",
  description:
    "Everything you need to know about ISC — the Class 12 board examination conducted by CISCE. 3,000+ affiliated schools, strong English focus, Science, Commerce, and Humanities streams. Browse ISC classes and subjects on OpenSchools.",
};

/* ─── Types ───────────────────────────────────────────────── */

type Grade = { slug: string; name: string };

/* ─── Data fetching ───────────────────────────────────────── */

async function getIscGrades(): Promise<Grade[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
    const res = await fetch(`${apiUrl}/academic/school/boards/isc/grades`, {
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
  { value: "3,000+",   label: "Schools in India" },
  { value: "1958",     label: "Established" },
  { value: "3",        label: "Academic Streams" },
  { value: "Class 12", label: "ISC Examination" },
];

const GOVERNANCE = [
  { label: "Conducted by",   value: "Council for the Indian School Certificate Examinations (CISCE)" },
  { label: "Established",    value: "1958" },
  { label: "Headquarters",   value: "New Delhi, India" },
  { label: "Type",           value: "Private national board recognized by Government of India" },
];

const RESPONSIBILITIES = [
  "Designing curriculum for Classes 9–12",
  "Conducting ICSE (Class 10) and ISC (Class 12) examinations",
  "School affiliation, inspection, and accreditation",
  "Maintaining academic standards and examination integrity",
];

const STATE_DISTRIBUTION = [
  { state: "Maharashtra",   count: "400+" },
  { state: "West Bengal",   count: "300+" },
  { state: "Karnataka",     count: "250+" },
  { state: "Delhi NCR",     count: "200+" },
  { state: "Uttar Pradesh", count: "200+" },
  { state: "Tamil Nadu",    count: "150+" },
  { state: "Kerala",        count: "150+" },
  { state: "Telangana",     count: "100+" },
];

const INTERNATIONAL_COUNTRIES = [
  "UAE", "Singapore", "Indonesia", "Bahrain", "Kuwait",
];

const CURRICULUM_LEVELS = [
  { label: "Foundation",  range: "Classes 1–8",  desc: "School-level curriculum under CISCE-affiliated institutions" },
  { label: "ICSE",        range: "Classes 9–10", desc: "Indian Certificate of Secondary Education — CISCE Class 10 board examination" },
  { label: "ISC Year 1",  range: "Class 11",     desc: "Stream selection and senior secondary foundation — Science, Commerce, or Humanities" },
  { label: "ISC Year 2",  range: "Class 12",     desc: "ISC board examination — theory, practicals, and project submissions" },
];

const WHY_ISC = [
  { title: "Strong English proficiency",        desc: "English is compulsory across all streams. ISC develops exceptional written communication through essay-based, analytical examination papers." },
  { title: "In-depth curriculum",               desc: "Detailed syllabus coverage builds deep conceptual understanding, preparing students for analytical academic disciplines." },
  { title: "Balanced evaluation",               desc: "Theory exams combined with practicals and project work reduce dependence on a single high-stakes test, rewarding consistent effort." },
  { title: "Humanities & commerce strength",    desc: "Particularly well-suited for law, economics, liberal arts, and business streams. Among the strongest senior secondary humanities programs in India." },
  { title: "International university prep",     desc: "ISC's analytical and essay-based assessment style aligns well with application requirements for global universities in the UK, USA, and Canada." },
  { title: "Elite school network",              desc: "Many of India's most prominent private schools are CISCE-affiliated, maintaining consistently high institutional and academic standards." },
];

const INTERESTING_FACTS = [
  "ISC was designed to meet academic standards comparable to international senior secondary programs like A Levels.",
  "It places significantly greater emphasis on project work compared to most other Indian boards.",
  "Humanities and literature streams are particularly strong and well-structured under ISC.",
  "Many of India's elite metropolitan schools — including some of the country's oldest institutions — are ISC-affiliated.",
  "English is compulsory for all ISC students, regardless of stream, creating exceptional language proficiency.",
  "ISC papers are typically long-form, descriptive, and analytical — unlike MCQ-heavy formats, training students to articulate and reason.",
];

const COMPARISON = [
  { feature: "Governing Body",             isc: "CISCE",            cbse: "Govt of India",      state: "State Govt",  ib: "International" },
  { feature: "English Focus",              isc: "Very Strong",      cbse: "Moderate",            state: "Varies",      ib: "Strong" },
  { feature: "Syllabus Depth",             isc: "Detailed",         cbse: "Structured",          state: "Varies",      ib: "Inquiry-based" },
  { feature: "Competitive Exam Alignment", isc: "Moderate",         cbse: "Strong (JEE/NEET)",   state: "State-level", ib: "International" },
  { feature: "International Recognition",  isc: "Moderate",         cbse: "Moderate",            state: "Limited",     ib: "Very High" },
];

const CAREER_PATHWAYS = [
  { path: "Engineering",           exam: "JEE Main & Advanced" },
  { path: "Medicine",              exam: "NEET UG" },
  { path: "Law",                   exam: "CLAT" },
  { path: "Chartered Accountancy", exam: "CA Foundation / IPCC" },
  { path: "Liberal Arts",          exam: "University programs" },
  { path: "Economics & Business",  exam: "Economics Honours / MBA" },
  { path: "International Study",   exam: "SAT / IELTS / TOEFL" },
  { path: "Civil Services",        exam: "UPSC CSE" },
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

export default async function IscPage() {
  const grades = await getIscGrades();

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
              ISC
            </span>
          </nav>

          <CanvasText
            text="ISC"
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
            The Class 12 board examination conducted by CISCE. Known for academic depth, strong English proficiency, and a balanced evaluation system combining theory, practicals, and project work.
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
              {sectionTitle("About ISC")}
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                The Indian School Certificate (ISC) is the Class 12 board examination conducted by the Council for the Indian School Certificate Examinations (CISCE). ISC is not a separate board — schools are affiliated to CISCE, which conducts both ICSE at Class 10 and ISC at Class 12.
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, fontSize: "0.97rem" }}>
                ISC is recognized for its academically rigorous curriculum, strong emphasis on English language proficiency, and a balanced evaluation system that combines written examinations, internal assessments, practical work, and project submissions.
              </p>

              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginTop: "2rem", marginBottom: "0.85rem" }}>
                CISCE is responsible for:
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
          {sectionTitle("Presence in India & Abroad")}
          {sectionSub("2,500–3,000+ CISCE-affiliated schools across India, primarily private English-medium institutions.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "2.5rem" }}>

            {/* State distribution */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                State-wise Distribution (Approximate)
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                {STATE_DISTRIBUTION.map(({ state, count }) => (
                  <div
                    key={state}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.7rem 1rem",
                      background: "#000",
                      border: "1px solid rgba(37,99,235,0.2)",
                      borderRadius: "0.5rem",
                    }}
                  >
                    <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.85rem" }}>{state}</span>
                    <span style={{ color: "#60A5FA", fontWeight: 700, fontSize: "0.85rem" }}>{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* International */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                International Presence
              </h3>
              <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.87rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
                CISCE-affiliated schools operate in a small number of countries outside India, primarily serving Indian diaspora communities. International presence is limited compared to IB or Cambridge.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {INTERNATIONAL_COUNTRIES.map((country) => (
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
                  + Middle East regions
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
          {sectionSub("CISCE-affiliated schools follow a continuous curriculum from Classes 1–12, culminating in the ISC board examination.")}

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

          {/* Streams + Examination */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "2rem" }}>

            {/* Streams */}
            <div
              style={{
                background: "#000",
                border: "1px solid rgba(37,99,235,0.25)",
                borderRadius: "0.75rem",
                padding: "1.75rem",
              }}
            >
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "1.25rem" }}>
                Streams in Classes 11–12
              </h3>
              {[
                { name: "Science",    desc: "Physics, Chemistry, Mathematics, Biology, Computer Science — JEE / NEET pathway" },
                { name: "Commerce",   desc: "Accountancy, Economics, Business Studies, Mathematics — CA / MBA pathway" },
                { name: "Humanities", desc: "History, Political Science, Sociology, Psychology, Literature — Law / Civil Services pathway" },
              ].map(({ name, desc }) => (
                <div key={name} style={{ marginBottom: "1rem" }}>
                  <p style={{ color: "rgba(147,197,253,0.9)", fontWeight: 600, fontSize: "0.92rem", marginBottom: "0.25rem" }}>{name}</p>
                  <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.83rem", lineHeight: 1.5 }}>{desc}</p>
                </div>
              ))}
              <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.8rem", marginTop: "1rem", lineHeight: 1.5 }}>
                English is compulsory for all ISC students across every stream.
              </p>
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
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>ISC — Class 12 Board Examination</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>Annual national-level board exam. Percentage-based, with theory and practical components. Papers are descriptive and analytical in nature.</p>
              </div>
              <h4 style={{ color: "rgba(255,255,255,0.7)", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.6rem" }}>Assessment components:</h4>
              {[
                "Written board examinations",
                "Internal assessments (school-conducted)",
                "Practical examinations for Science subjects",
                "Project work — significant weightage",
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

      {/* ─── Why ISC ───────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={14} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Why ISC Is Popular")}
          {sectionSub("Preferred by students aiming for analytical disciplines, law, humanities, and international higher education.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
            {WHY_ISC.map(({ title, desc }) => (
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
          {sectionTitle("Less-Known Facts About ISC")}
          {sectionSub("Six things most students and parents don't know about the Indian School Certificate.")}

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
          {sectionTitle("ISC vs Other Boards")}
          {sectionSub("How ISC compares against CBSE, State Boards, and the International Baccalaureate.")}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr>
                  {["Feature", "ISC", "CBSE", "State Boards", "IB"].map((col, ci) => (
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
                    <td style={{ padding: "0.85rem 1.1rem", color: "#93C5FD", fontWeight: 600, background: "rgba(37,99,235,0.06)" }}>{row.isc}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.cbse}</td>
                    <td style={{ padding: "0.85rem 1.1rem", color: "rgba(147,197,253,0.75)" }}>{row.state}</td>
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
          {sectionTitle("Career Pathways After ISC")}
          {sectionSub("ISC's analytical foundation and strong English base create excellent pathways into law, humanities, international study, and competitive examinations.")}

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
          {sectionTitle("Browse ISC Classes")}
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
                  href={`/school/isc/${grade.slug}`}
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
                      <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.7rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>ISC</p>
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
            Start practising ISC today
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Select your class above, pick a subject, and access curriculum-aligned practice questions designed to help you score higher — whether for board examinations or competitive entrances.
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
