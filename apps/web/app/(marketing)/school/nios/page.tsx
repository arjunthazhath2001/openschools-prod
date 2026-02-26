import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "NIOS — National Institute of Open Schooling | OpenSchools",
  description:
    "Everything you need to know about NIOS — the world's largest open schooling system, governed by the Ministry of Education, India. Flexible Secondary and Senior Secondary education with on-demand exams. Browse NIOS classes and subjects on OpenSchools.",
};

/* ─── Types ───────────────────────────────────────────────── */

type Grade = { slug: string; name: string };

/* ─── Data fetching ───────────────────────────────────────── */

async function getNiosGrades(): Promise<Grade[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
    const res = await fetch(`${apiUrl}/academic/school/boards/nios/grades`, {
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
  { value: "World's Largest", label: "Open school system" },
  { value: "2,000+",          label: "Accredited study centres" },
  { value: "1989",            label: "Established" },
  { value: "Class 10 & 12",   label: "Levels offered" },
];

const GOVERNANCE = [
  { label: "Full Name",           value: "National Institute of Open Schooling" },
  { label: "Established",         value: "1989 (as National Open School)" },
  { label: "Renamed NIOS",        value: "2002" },
  { label: "Headquarters",        value: "Noida, Uttar Pradesh, India" },
  { label: "Governing Authority", value: "Ministry of Education, Government of India" },
  { label: "Type",                value: "Government National Open Board" },
];

const RESPONSIBILITIES = [
  "Conducting Secondary and Senior Secondary public examinations",
  "Operating the On-Demand Examination System (ODES) for flexible scheduling",
  "Accrediting study centres and learner support institutions across India",
  "Issuing certifications equivalent to CBSE and State Boards",
];

const INDIA_PRESENCE = [
  { state: "Uttar Pradesh",   cities: "Noida (HQ), Lucknow, Agra" },
  { state: "Delhi NCR",       cities: "Delhi, Gurgaon, Faridabad" },
  { state: "Maharashtra",     cities: "Mumbai, Pune, Nagpur" },
  { state: "Rajasthan",       cities: "Jaipur, Jodhpur" },
  { state: "Madhya Pradesh",  cities: "Bhopal, Indore" },
  { state: "Bihar",           cities: "Patna, Gaya" },
  { state: "Tamil Nadu",      cities: "Chennai, Coimbatore" },
  { state: "Karnataka",       cities: "Bangalore, Mysore" },
];

const INTERNATIONAL_PRESENCE = [
  "UAE", "Nepal", "Kuwait", "Bahrain", "Canada", "Oman",
];

const ACADEMIC_LEVELS = [
  {
    label: "Open Basic Education — Level A",
    range: "Equivalent to Class 3",
    desc: "Designed for adult learners and those outside formal schooling. Covers basic literacy and numeracy.",
  },
  {
    label: "Open Basic Education — Level B",
    range: "Equivalent to Class 5",
    desc: "Builds on Level A with expanded subject coverage. Primarily for adult and non-formal learners.",
  },
  {
    label: "Open Basic Education — Level C",
    range: "Equivalent to Class 8",
    desc: "Upper primary level for non-formal learners. Provides foundation for Secondary enrollment.",
  },
  {
    label: "Secondary Course",
    range: "Equivalent to Class 10",
    desc: "The primary NIOS offering. Students choose a minimum of 5 subjects. Minimum age: 14 years.",
  },
  {
    label: "Senior Secondary Course",
    range: "Equivalent to Class 12",
    desc: "Full secondary qualification with Science, Commerce, and Humanities streams. Minimum age: 15–16 years.",
  },
  {
    label: "Vocational Courses",
    range: "All levels",
    desc: "Skill-based vocational programs in IT, agriculture, health care, business, and other trades.",
  },
];

const WHY_NIOS = [
  { title: "Complete schedule flexibility",       desc: "No fixed timetable or compulsory attendance. Students study at their own pace — ideal for working professionals, athletes, and artists." },
  { title: "On-Demand Examination System",        desc: "NIOS offers ODES — students can appear for exams when they are ready, not on a fixed calendar date shared by all students." },
  { title: "Second-chance education",             desc: "NIOS provides a recognized path for school dropouts and students who couldn't continue in regular schools to complete their Class 10 or 12 certification." },
  { title: "Legally equivalent certification",   desc: "NIOS certificates are recognized by UGC, AICTE, state governments, and universities across India — equivalent to CBSE and State Board qualifications." },
  { title: "Support for national athletes",       desc: "NIOS is the preferred board for nationally ranked athletes, performing artists, and competitive exam aspirants who cannot commit to regular school hours." },
  { title: "Flexible subject combinations",       desc: "Students are not locked into fixed streams. Subject combinations across Science, Commerce, and Humanities can be customized based on career goals." },
];

const INTERESTING_FACTS = [
  "NIOS is officially the world's largest open schooling system, with lakhs of students enrolled annually across India and abroad.",
  "Students can accumulate credits over multiple exam sessions — there is no mandatory requirement to clear all subjects in a single sitting.",
  "NIOS certificates are accepted by JEE Main, and NIOS students may be eligible for NEET if eligibility criteria are met — same as CBSE students.",
  "NIOS was originally launched as the National Open School (NOS) in 1989 and renamed the National Institute of Open Schooling in 2002.",
  "NIOS operates in several countries including UAE, Nepal, Kuwait, and Bahrain — primarily serving Indian expatriates and distance learners abroad.",
  "NIOS does not offer KG, LKG, UKG, or primary schooling — it is focused exclusively on Secondary (Class 10) and Senior Secondary (Class 12) education.",
];

const COMPARISON = [
  { feature: "Governance",         nios: "Ministry of Education, India", cbse: "Govt of India (CBSE)", icse: "CISCE",               state: "State Govt" },
  { feature: "Attendance",         nios: "Not required",                 cbse: "75% mandatory",        icse: "Mandatory",            state: "Mandatory" },
  { feature: "Exam Flexibility",   nios: "On-demand / twice yearly",     cbse: "Fixed annual",          icse: "Fixed annual",         state: "Fixed annual" },
  { feature: "KG & Primary",       nios: "Not available",                cbse: "Yes",                   icse: "Yes",                  state: "Yes" },
  { feature: "Levels Offered",     nios: "Class 10 & 12",                cbse: "KG to Class 12",        icse: "KG to Class 12",       state: "KG to Class 12" },
  { feature: "Best For",           nios: "Flexible learners",            cbse: "Structured schooling",  icse: "Academic depth",       state: "Regional curriculum" },
];

const CAREER_PATHWAYS = [
  { path: "Undergraduate Degrees",   exam: "Valid for university admissions" },
  { path: "Engineering (JEE)",       exam: "JEE Main eligibility met" },
  { path: "Medicine (NEET)",         exam: "NEET eligibility (criteria apply)" },
  { path: "Government Jobs",         exam: "Recognized for public employment" },
  { path: "Vocational Careers",      exam: "Skill-based certification" },
  { path: "Private Universities",    exam: "Accepted by most institutions" },
  { path: "Competitive Exams",       exam: "SSC, Railways, Banking" },
  { path: "Higher Diploma Programs", exam: "Polytechnic & ITI admissions" },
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

export default async function NiosPage() {
  const grades = await getNiosGrades();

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
              NIOS
            </span>
          </nav>

          <CanvasText
            text="NIOS"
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
            The world&apos;s largest open schooling system, governed by the Ministry of Education. Flexible Class 10 and Class 12 education with on-demand examinations — built for learners who need freedom, not fixed schedules.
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
              {sectionTitle("About NIOS")}
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                The National Institute of Open Schooling (NIOS) is a government-recognized national board that provides flexible and open learning opportunities primarily at the Secondary (Class 10) and Senior Secondary (Class 12) levels. NIOS is the world&apos;s largest open schooling system, established under the Ministry of Education, Government of India.
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, marginBottom: "1.25rem", fontSize: "0.97rem" }}>
                Unlike CBSE or ICSE, NIOS does not operate as a traditional classroom-based school system. There is no mandatory attendance, no fixed exam schedule, and no rigid stream structure. Students learn at their own pace and appear for examinations when they are ready — through the unique On-Demand Examination System (ODES).
              </p>
              <p style={{ color: "rgba(255,255,255,0.72)", lineHeight: 1.8, fontSize: "0.97rem" }}>
                NIOS certifications are legally equivalent to other recognized boards and are accepted by UGC, AICTE, state governments, and universities across India, making them valid for higher education and government employment.
              </p>

              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginTop: "2rem", marginBottom: "0.85rem" }}>
                NIOS is responsible for:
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
          {sectionSub("2,000+ accredited study centres across India. NIOS operates regionally through a network of learner support institutions spanning all states and union territories.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "2.5rem" }}>

            {/* India by state */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                NIOS in India — Key Regional Centres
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
                Study centres are spread across all 28 states and union territories. Students can enrol from any location in India.
              </p>
            </div>

            {/* International */}
            <div>
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "1.25rem" }}>
                International Presence
              </h3>
              <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.87rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
                NIOS operates in several countries outside India, primarily serving Indian expatriates and distance learners who need a recognized Indian qualification while living abroad.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
                {INTERNATIONAL_PRESENCE.map((country) => (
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

              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1rem", marginBottom: "0.85rem" }}>
                Recognised by
              </h3>
              {["University Grants Commission (UGC)", "All India Council for Technical Education (AICTE)", "State Education Departments", "Universities across India"].map((body) => (
                <div key={body} style={{ display: "flex", alignItems: "flex-start", gap: "0.55rem", marginBottom: "0.4rem" }}>
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#60A5FA", marginTop: "0.45rem", flexShrink: 0 }} />
                  <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.83rem" }}>{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Academic Structure ─────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Academic Structure & Programs")}
          {sectionSub("NIOS offers education from Open Basic Education through to Senior Secondary level, designed for learners at different stages outside the formal school system.")}

          {/* Levels */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem", marginBottom: "3.5rem" }}>
            {ACADEMIC_LEVELS.map((level, i) => (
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

          {/* Subjects + Examination */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "2rem" }}>

            {/* Subject Offerings */}
            <div
              style={{
                background: "#000",
                border: "1px solid rgba(37,99,235,0.25)",
                borderRadius: "0.75rem",
                padding: "1.75rem",
              }}
            >
              <h3 style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "0.5rem" }}>
                Subject Offerings
              </h3>
              <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.83rem", lineHeight: 1.5, marginBottom: "1rem" }}>
                Flexible selection across Secondary and Senior Secondary levels:
              </p>
              {[
                { name: "Secondary (Class 10)",    desc: "English / Hindi, Mathematics, Science, Social Science, Economics, Business Studies, Psychology, Data Entry Operations, Home Science" },
                { name: "Senior Secondary — Science",    desc: "Physics, Chemistry, Biology, Mathematics, Computer Science, Environmental Science" },
                { name: "Senior Secondary — Commerce",   desc: "Accountancy, Economics, Business Studies, Mathematics" },
                { name: "Senior Secondary — Humanities", desc: "Political Science, History, Sociology, Geography, Psychology" },
                { name: "Vocational Courses",            desc: "IT & Computer skills, Agriculture, Health Care, Business & Finance, and other trade courses" },
              ].map(({ name, desc }) => (
                <div key={name} style={{ marginBottom: "0.85rem" }}>
                  <p style={{ color: "rgba(147,197,253,0.9)", fontWeight: 600, fontSize: "0.88rem", marginBottom: "0.2rem" }}>{name}</p>
                  <p style={{ color: "rgba(147,197,253,0.55)", fontSize: "0.8rem", lineHeight: 1.4 }}>{desc}</p>
                </div>
              ))}
            </div>

            {/* Examination System */}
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
                <p style={{ color: "#60A5FA", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>On-Demand Examination System (ODES)</p>
                <p style={{ color: "rgba(147,197,253,0.7)", fontSize: "0.85rem", lineHeight: 1.6 }}>Students appear for exams when they are ready — not on a fixed calendar. Public exams are also conducted twice yearly. Grades are awarded on a percentage basis, with certificates recognized nationwide.</p>
              </div>
              <h4 style={{ color: "rgba(255,255,255,0.7)", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.6rem" }}>Key features of the exam system:</h4>
              {[
                "Public examinations conducted twice a year (April and October)",
                "On-Demand Examination System — appear when ready",
                "Credit accumulation — pass subjects over multiple sessions",
                "No mandatory classroom attendance required",
                "Percentage-based grading, certificates equivalent to CBSE",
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

      {/* ─── Why NIOS ──────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem" }}>
        <BackgroundRippleEffect rows={14} cols={28} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          {sectionTitle("Why NIOS Is Popular")}
          {sectionSub("Preferred by students who need flexibility — working professionals, national-level athletes, artists, school dropouts, and competitive exam aspirants.")}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
            {WHY_NIOS.map(({ title, desc }) => (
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
          {sectionTitle("Less-Known Facts About NIOS")}
          {sectionSub("Six things most students and parents don't know about the National Institute of Open Schooling.")}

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
          {sectionTitle("NIOS vs Other Boards")}
          {sectionSub("How NIOS compares against CBSE, ICSE, and State Boards — key differences in structure, flexibility, and recognition.")}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr>
                  {["Feature", "NIOS", "CBSE", "ICSE", "State Boards"].map((col, ci) => (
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
                    <td style={{ padding: "0.85rem 1.1rem", color: "#93C5FD", fontWeight: 600, background: "rgba(37,99,235,0.06)" }}>{row.nios}</td>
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
          {sectionTitle("Career Pathways After NIOS")}
          {sectionSub("NIOS certificates are valid for higher education, competitive exams, government employment, and professional courses across India.")}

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
          {sectionTitle("Browse NIOS Classes")}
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
                  href={`/school/nios/${grade.slug}`}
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
                      <p style={{ color: "rgba(147,197,253,0.5)", fontSize: "0.7rem", marginBottom: "0.3rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>NIOS</p>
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
            Start practising NIOS today
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Select your class above, pick a subject, and access curriculum-aligned practice questions designed to help you excel — whether for NIOS Secondary, Senior Secondary, or beyond.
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
