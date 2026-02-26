import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "ICSE — Indian Certificate of Secondary Education | OpenSchools",
  description:
    "Everything you need to know about ICSE — conducted by CISCE, established 1958. 3,000+ affiliated schools, strong English foundation, detailed curriculum. Browse ICSE classes and subjects on OpenSchools.",
};

/* ─── Types ───────────────────────────────────────────────── */

type Grade = { slug: string; name: string };

/* ─── Data fetching ───────────────────────────────────────── */

async function getIcseGrades(): Promise<Grade[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
    const res = await fetch(`${apiUrl}/academic/school/boards/icse/grades`, {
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
  { value: "Class 10", label: "ICSE Examination" },
  { value: "Class 12", label: "ISC Examination" },
];

const GOVERNANCE = [
  { label: "Full Name",           value: "Council for the Indian School Certificate Examinations" },
  { label: "Established",         value: "1958" },
  { label: "Headquarters",        value: "New Delhi, India" },
  { label: "Type",                value: "Private National Board (recognized by Government of India)" },
  { label: "Head",                value: "Chief Executive and Secretary (appointed by the Council)" },
];

const RESPONSIBILITIES = [
  "Designing curriculum frameworks for ICSE and ISC",
  "Conducting ICSE (Class 10) and ISC (Class 12) examinations",
  "Affiliation and inspection of schools",
  "Academic standards and reforms",
];

const INTERNATIONAL_COUNTRIES = [
  "UAE", "Singapore", "Indonesia", "Bahrain", "Qatar", "Kuwait",
];

const STATE_DISTRIBUTION = [
  { state: "Maharashtra",      count: "300+" },
  { state: "Karnataka",        count: "250+" },
  { state: "Uttar Pradesh",    count: "200+" },
  { state: "West Bengal",      count: "200+" },
  { state: "Tamil Nadu",       count: "150+" },
  { state: "Kerala",           count: "150+" },
  { state: "Delhi",            count: "150+" },
  { state: "Telangana",        count: "100+" },
];

const CURRICULUM_LEVELS = [
  { label: "Primary",          range: "Classes 1–5",  desc: "School-level foundation curriculum — literacy, numeracy, and languages" },
  { label: "Middle",           range: "Classes 6–8",  desc: "Comprehensive subject coverage across sciences, humanities, and arts" },
  { label: "Secondary",        range: "Classes 9–10", desc: "ICSE Board Examination — detailed subjects across three groups" },
  { label: "Senior Secondary", range: "Classes 11–12", desc: "ISC Board Examination — stream specialization with in-depth coverage" },
];

const WHY_ICSE = [
  { title: "Strong English foundation",     desc: "ICSE places greater emphasis on English language proficiency than almost any other Indian board." },
  { title: "Detailed academic foundation",  desc: "In-depth subject coverage builds stronger conceptual understanding for higher education." },
  { title: "Balanced arts & sciences",      desc: "The curriculum gives equal weight to science, humanities, and arts — developing well-rounded students." },
  { title: "International higher education", desc: "ICSE graduates are well-prepared for universities abroad, particularly for liberal arts and professional programs." },
  { title: "Holistic academic exposure",    desc: "Project work, internal assessments, and elective subjects ensure students are assessed beyond rote learning." },
  { title: "Premium private school network", desc: "ICSE schools are predominantly English-medium private institutions with strong infrastructure and outcomes." },
];

const INTERESTING_FACTS = [
  "ICSE was originally designed to meet global academic standards — it draws heavily from the Cambridge curriculum philosophy.",
  "ICSE places more emphasis on internal project work than most other Indian boards, contributing significantly to the final score.",
  "The ICSE grading system is percentage-based but differs slightly from CBSE in how internal and external marks are combined.",
  "West Bengal and Karnataka historically have among the strongest ICSE school networks in India.",
  "ICSE is known for rigorous evaluation standards — its detailed answer-writing expectations make students strong in written communication.",
  "Despite being a private board, ICSE degrees are fully recognized by all Indian universities and government institutions.",
];

const COMPARISON = [
  { feature: "Governing body",             icse: "CISCE (Private)",      cbse: "Central Govt",              state: "State Govt",      ib: "International" },
  { feature: "English focus",              icse: "Very strong",          cbse: "Moderate",                  state: "Varies",          ib: "Strong" },
  { feature: "Syllabus depth",             icse: "Detailed",             cbse: "Structured",                state: "Varies",          ib: "Inquiry-based" },
  { feature: "Competitive exam alignment", icse: "Moderate",             cbse: "Strong (JEE/NEET/CUET)",    state: "State-level",     ib: "International" },
  { feature: "Global recognition",         icse: "Moderate",             cbse: "Moderate",                  state: "Limited",         ib: "High" },
];

const CAREER_PATHWAYS = [
  { path: "ISC (Class 11–12)",      exam: "Continue under CISCE" },
  { path: "Humanities & Law",       exam: "CLAT / NLU" },
  { path: "Commerce & CA",          exam: "CA Foundation / IPCC" },
  { path: "Liberal Arts",           exam: "DU / Ashoka / JNU" },
  { path: "Engineering",            exam: "JEE Main & Advanced" },
  { path: "Medical",                exam: "NEET UG" },
  { path: "International Study",    exam: "A-Levels / IB / SAT" },
  { path: "Management",             exam: "CAT / GMAT" },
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

export default async function IcsePage() {
  const grades = await getIcseGrades();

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
              ICSE
            </span>
          </nav>

          <CanvasText
            text="ICSE"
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
            India's most detail-oriented private school board. 3,000+ affiliated schools, strong English foundation, and deep subject coverage under CISCE.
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
              {sectionTitle("About ICSE")}
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                The Indian Certificate of Secondary Education (ICSE) is a nationally recognized Class 10 board examination conducted by the <strong style={{ color: "#93C5FD" }}>Council for the Indian School Certificate Examinations (CISCE)</strong> — a private national education board established in 1958.
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                ICSE is specifically the <strong style={{ color: "#93C5FD" }}>Class 10 public examination</strong>. The same council also conducts the <strong style={{ color: "#93C5FD" }}>ISC (Indian School Certificate)</strong> for Class 12. Schools under this council are commonly referred to as ICSE schools.
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, fontSize: "0.97rem" }}>
                ICSE is known for its detailed syllabus, strong English language foundation, and balanced emphasis on sciences, humanities, and arts.
              </p>

              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginTop: "2rem", marginBottom: "0.85rem" }}>
                The council is responsible for:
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
          {sectionSub("2,700–3,000+ schools concentrated in urban and semi-urban India, with limited but growing international presence.")}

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
                ICSE (via CISCE) operates in a select number of international schools, primarily serving Indian communities in the Middle East and Southeast Asia. International presence is much smaller compared to CBSE or IB.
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
          {sectionSub("ICSE follows a comprehensive curriculum with strong subject depth across all academic levels.")}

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
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "1.25rem" }}>
                Subjects Offered (Classes 9–10)
              </h3>
              {[
                { group: "Group I — Compulsory", subjects: "English, Second Language, History & Civics, Geography" },
                { group: "Group II — Core",      subjects: "Mathematics, Science (Physics, Chemistry, Biology), Economics, Commercial Studies" },
                { group: "Group III — Electives", subjects: "Computer Applications, Art, Environmental Science, Physical Education, Technical Drawing, Performing Arts" },
              ].map(({ group, subjects }) => (
                <div key={group} style={{ marginBottom: "1rem" }}>
                  <p style={{ color: "rgba(147,197,253,0.9)", fontWeight: 600, fontSize: "0.92rem", marginBottom: "0.25rem" }}>{group}</p>
                  <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.83rem", lineHeight: 1.5 }}>{subjects}</p>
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
                Examination & Evaluation Pattern
              </h3>
              <div style={{ marginBottom: "1.25rem" }}>
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>ICSE — Class 10 Board Examination</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>Combination of written board exams and internal assessments. Significant weightage to project work.</p>
              </div>
              <div style={{ marginBottom: "1.5rem" }}>
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>ISC — Class 12 Board Examination</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>Stream-based deep specialization. Critical for university admissions in India and abroad.</p>
              </div>
              <h4 style={{ color: "rgba(255,255,255,0.7)", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.6rem" }}>Key characteristics:</h4>
              {[
                "Analytical and descriptive question patterns",
                "Focus on conceptual clarity over rote memorization",
                "Internal project work carries significant marks",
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

      {/* ─── Why ICSE ──────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={14} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Why ICSE Is Popular")}
          {sectionSub("Preferred by parents seeking strong English proficiency and detailed academic preparation for their children.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
            {WHY_ICSE.map(({ title, desc }) => (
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
          {sectionTitle("Less-Known Facts About ICSE")}
          {sectionSub("Six things most students and parents don't know about India's most detailed school board.")}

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
          {sectionTitle("ICSE vs Other Boards")}
          {sectionSub("How ICSE compares against CBSE, State Boards, and International Baccalaureate.")}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr>
                  {["Feature", "ICSE", "CBSE", "State Boards", "IB"].map((col, ci) => (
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
                    <td style={{ padding: "0.85rem 1.1rem", color: "#93C5FD", fontWeight: 600, background: "rgba(37,99,235,0.06)" }}>{row.icse}</td>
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
          {sectionTitle("Career Pathways After ICSE")}
          {sectionSub("ICSE's strong academic foundation opens doors to a wide range of streams and international pathways.")}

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
          {sectionTitle("Browse ICSE Classes")}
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
                  href={`/school/icse/${grade.slug}`}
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
                      <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.7rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>ICSE</p>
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
            Start practising ICSE today
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Select your class above, pick a subject, and access curriculum-aligned practice questions designed to build the analytical depth that ICSE demands.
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
