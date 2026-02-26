import Link from "next/link";
import { ArrowRight, CheckCircle } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "School Education in India — CBSE, ICSE, IB & State Boards | OpenSchools",
  description:
    "Comprehensive guide to school education in India. Compare CBSE, ICSE, IB, Cambridge and state boards. Understand curriculum structures, exam patterns, and how to choose the right board.",
};

/* ─── Static data ────────────────────────────────────────── */

const STATS = [
  { value: "250M+", label: "Students enrolled" },
  { value: "1.5M+", label: "Schools nationwide" },
  { value: "30+", label: "State boards" },
  { value: "4", label: "Education levels" },
];

const LEVELS = [
  {
    label: "Primary",
    range: "Classes 1–5",
    desc: "Foundation stage — literacy, numeracy, and basic sciences",
  },
  {
    label: "Upper Primary",
    range: "Classes 6–8",
    desc: "Core subjects — science, social studies, and languages",
  },
  {
    label: "Secondary",
    range: "Classes 9–10",
    desc: "Board exams begin — CBSE Class 10, ICSE, and State Boards",
  },
  {
    label: "Senior Secondary",
    range: "Classes 11–12",
    desc: "Stream selection — Science, Commerce, and Humanities",
  },
];

const NATIONAL_BOARDS = [
  {
    id: "cbse",
    name: "CBSE",
    full: "Central Board of Secondary Education",
    est: "1962",
    schools: "27,000+",
    medium: "English & Hindi",
    badge: "Most Popular",
    desc: "Governed by the Government of India, CBSE follows the NCERT curriculum. It is the most widely adopted national board and is strongly aligned with JEE, NEET, and CUET — the top national competitive examinations.",
    tags: ["JEE / NEET aligned", "NCERT curriculum", "English & Hindi", "Accepted nationally"],
    href: "/school/cbse",
  },
  {
    id: "cisce",
    name: "ICSE / ISC",
    full: "Council for the Indian School Certificate Examinations (CISCE)",
    est: "1958",
    schools: "2,500–3,000+",
    medium: "English",
    badge: "Detail-Oriented",
    desc: "CISCE conducts ICSE (Class 10) and ISC (Class 12). Known for deep subject coverage, strong English language emphasis, and project-based internal assessments. The curriculum develops well-rounded analytical ability.",
    tags: ["ICSE (Class 10)", "ISC (Class 12)", "English medium", "Strong language focus"],
    href: "/school/icse",
    href2: "/school/isc",
  },
  {
    id: "nios",
    name: "NIOS",
    full: "National Institute of Open Schooling",
    est: "1989",
    schools: "Nationwide study centres",
    medium: "Multiple languages",
    badge: "Flexible",
    desc: "NIOS provides open and distance learning for students who need flexible education pathways — including working professionals, athletes, and learners in remote or underserved areas across India.",
    tags: ["Open schooling", "Distance learning", "Flexible schedule", "Multi-language"],
    href: "/school/nios",
  },
];

const INTERNATIONAL_BOARDS = [
  {
    id: "cambridge",
    name: "Cambridge / IGCSE",
    full: "Cambridge Assessment International Education (CAIE)",
    schools: "600–700",
    badge: "Global Recognition",
    desc: "Offers IGCSE (Grade 10 equivalent) and A Levels (Grades 11–12 equivalent). Emphasises analytical thinking and application-based learning. Widely recognised for university admissions globally.",
    tags: ["IGCSE (Gr. 10)", "A Levels (Gr. 11–12)", "Global universities", "Analytical focus"],
    href: "/school/igcse",
  },
  {
    id: "ib",
    name: "IB",
    full: "International Baccalaureate",
    schools: "200+",
    badge: "Inquiry-Based",
    desc: "Founded in 1968 in Geneva. Offers PYP, MYP, and the Diploma Programme (DP). Core DP components include the Extended Essay, Theory of Knowledge (TOK), and CAS (Creativity, Activity, Service).",
    tags: ["PYP / MYP / DP", "Extended Essay", "Theory of Knowledge", "CAS"],
    href: "/school/ib",
  },
];

const STATE_BOARDS_LIST = [
  "Maharashtra",
  "Tamil Nadu",
  "Karnataka",
  "Uttar Pradesh",
  "Gujarat",
  "West Bengal",
  "Kerala",
  "Andhra Pradesh",
  "Telangana",
  "Rajasthan",
  "Bihar",
  "Punjab",
  "& 20+ more",
];

const COMPARISON_ROWS = [
  {
    feature: "Governance",
    cbse: "Central Govt",
    cisce: "Private Council",
    state: "State Govt",
    cambridge: "International",
    ib: "International",
  },
  {
    feature: "Curriculum",
    cbse: "Structured",
    cisce: "Detail-focused",
    state: "Regional",
    cambridge: "Analytical",
    ib: "Inquiry-based",
  },
  {
    feature: "Global Recognition",
    cbse: "Moderate",
    cisce: "Moderate",
    state: "Limited",
    cambridge: "High",
    ib: "Very High",
  },
  {
    feature: "Competitive Exams",
    cbse: "Strong (JEE/NEET)",
    cisce: "Moderate",
    state: "State-level",
    cambridge: "International",
    ib: "International",
  },
  {
    feature: "Schools in India",
    cbse: "27,000+",
    cisce: "2,500+",
    state: "100,000+",
    cambridge: "600–700",
    ib: "200+",
  },
];

const CHOICE_FACTORS = [
  {
    title: "Academic goals",
    desc: "National universities vs international admissions",
  },
  {
    title: "Exam preparation",
    desc: "JEE / NEET alignment vs global university prep",
  },
  {
    title: "Language preference",
    desc: "English, Hindi, or regional language medium",
  },
  {
    title: "Regional accessibility",
    desc: "School availability in your city or town",
  },
  {
    title: "Budget",
    desc: "International boards typically cost significantly more",
  },
  {
    title: "Learning style",
    desc: "Structured and exam-focused vs research and inquiry-based",
  },
];

/* ─── Sections ──────────────────────────────────────────── */

function Hero() {
  return (
    <section className="relative pt-32 pb-24 px-4 overflow-hidden" style={{ background: "#000" }}>
      <DottedGlowBackground
        gap={20}
        radius={1.5}
        color="rgba(147,197,253,0.7)"
        glowColor="rgba(96,165,250,0.95)"
        opacity={0.7}
        speedMin={0.3}
        speedMax={0.9}
        speedScale={1}
      />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center text-center gap-6">

        <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
          India's School Education System
        </span>

        <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight leading-tight text-white">
          One country.{" "}
          <CanvasText
            text="Many boards."
            backgroundClassName="bg-blue-600 dark:bg-blue-700"
            colors={[
              "rgba(0,153,255,1)",
              "rgba(0,153,255,0.9)",
              "rgba(0,153,255,0.8)",
              "rgba(0,153,255,0.7)",
              "rgba(0,153,255,0.6)",
              "rgba(0,153,255,0.5)",
              "rgba(0,153,255,0.4)",
              "rgba(0,153,255,0.3)",
              "rgba(0,153,255,0.2)",
              "rgba(0,153,255,0.1)",
            ]}
            lineGap={4}
            animationDuration={20}
            curveIntensity={55}
          />
        </h1>

        <p className="text-[16px] max-w-2xl leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
          India has one of the largest school education systems in the world — serving over 250 million
          students across more than 1.5 million schools, regulated by national, state, and international boards.
        </p>

        <div className="flex flex-wrap justify-center gap-3 mt-4">
          {STATS.map(({ value, label }) => (
            <div
              key={label}
              className="flex flex-col items-center px-6 py-3 rounded-xl"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span className="text-[24px] font-bold text-white leading-none">{value}</span>
              <span className="text-[11px] mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>{label}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-3 mt-2">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold text-white"
            style={{
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
              boxShadow: "0 0 24px rgba(37,99,235,0.45)",
            }}
          >
            Start Practising <ArrowRight size={14} />
          </Link>
          <Link
            href="#national-boards"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.8)",
            }}
          >
            Explore boards
          </Link>
        </div>

      </div>
    </section>
  );
}

function EducationLevels() {
  return (
    <section className="py-20 px-4" style={{ background: "#000" }}>
      <div className="max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Structure
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Four stages of school education
          </h2>
        </div>

        {/* Stage cards with connecting line */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LEVELS.map(({ label, range, desc }, i) => (
            <div
              key={label}
              className="flex flex-col gap-3 p-5 rounded-2xl"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span
                className="text-[11px] font-mono font-bold"
                style={{ color: "rgba(37,99,235,0.8)" }}
              >
                0{i + 1}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-white">{label}</span>
                <span className="text-[12px] font-semibold text-blue-400">{range}</span>
              </div>
              <p className="text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                {desc}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function NationalBoards() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            National Boards
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Recognised across India</h2>
          <p className="text-[14px] mt-1 max-w-xl" style={{ color: "rgba(255,255,255,0.5)" }}>
            National boards operate across all states and follow standardised curricula recognised everywhere in India.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          {NATIONAL_BOARDS.map((b) => (
            <div
              key={b.id}
              className="flex flex-col lg:flex-row lg:items-start gap-6 p-6 rounded-2xl"
              style={{
                background: "#000",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              {/* Left column — identity */}
              <div className="flex flex-col gap-3 lg:w-64 shrink-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[22px] font-bold text-white">{b.name}</span>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: "rgba(37,99,235,0.12)",
                      color: "#60A5FA",
                      border: "1px solid rgba(37,99,235,0.3)",
                    }}
                  >
                    {b.badge}
                  </span>
                </div>
                <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {b.full}
                </span>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
                    Est. {b.est}
                  </span>
                  <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
                    {b.schools} schools
                  </span>
                  <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
                    {b.medium}
                  </span>
                </div>
              </div>

              {/* Right column — details */}
              <div className="flex flex-col gap-4 flex-1">
                <p className="text-[14px] leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
                  {b.desc}
                </p>
                <div className="flex flex-wrap gap-2">
                  {b.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[11px] px-2.5 py-1 rounded-lg"
                      style={{
                        background: "rgba(255,255,255,0.05)",
                        color: "rgba(255,255,255,0.5)",
                        border: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-4">
                  <Link
                    href={b.href}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-400 hover:text-blue-300 transition-colors w-fit"
                  >
                    {(b as any).href2 ? "Explore ICSE (Class 10)" : `Explore ${b.name} curriculum`} <ArrowRight size={13} />
                  </Link>
                  {(b as any).href2 && (
                    <Link
                      href={(b as any).href2}
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-400 hover:text-blue-300 transition-colors w-fit"
                    >
                      Explore ISC (Class 12) <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function StateBoards() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto">
        <div
          className="flex flex-col lg:flex-row gap-10 items-start p-8 rounded-2xl"
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          {/* Left */}
          <div className="flex flex-col gap-5 flex-1">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
                State Boards
              </span>
              <h2 className="text-3xl font-bold text-white">
                The backbone of Indian education
              </h2>
            </div>
            <p className="text-[14px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              Each Indian state has its own education board responsible for curriculum and examinations
              within that state. State boards collectively account for the majority of all schools in India,
              with curricula aligned to regional languages and local higher education systems.
            </p>
            <ul className="flex flex-col gap-2.5">
              {[
                "100,000+ affiliated schools across India",
                "Instruction in regional and state languages",
                "Aligned with state university admissions",
                "30+ recognised boards nationwide",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle size={14} className="text-blue-400 mt-0.5 shrink-0" />
                  <span className="text-[13px]" style={{ color: "rgba(255,255,255,0.6)" }}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/school/state"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold w-fit text-white"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 20px rgba(37,99,235,0.4)",
              }}
            >
              Browse state boards <ArrowRight size={13} />
            </Link>
          </div>

          {/* Right — state name chips */}
          <div className="flex flex-wrap gap-2 lg:max-w-[280px]">
            {STATE_BOARDS_LIST.map((s) => (
              <span
                key={s}
                className="text-[12px] px-3 py-1.5 rounded-lg"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  color: "rgba(255,255,255,0.55)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function InternationalBoards() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            International Boards
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Globally recognised curricula</h2>
          <p className="text-[14px] mt-1 max-w-xl" style={{ color: "rgba(255,255,255,0.5)" }}>
            Offered by private and international schools, these boards open doors to universities worldwide.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {INTERNATIONAL_BOARDS.map((b) => (
            <div
              key={b.id}
              className="flex flex-col gap-5 p-6 rounded-2xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[20px] font-bold text-white">{b.name}</span>
                  <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.35)" }}>
                    {b.full}
                  </span>
                </div>
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 mt-0.5"
                  style={{
                    background: "rgba(37,99,235,0.12)",
                    color: "#60A5FA",
                    border: "1px solid rgba(37,99,235,0.3)",
                  }}
                >
                  {b.badge}
                </span>
              </div>

              <p className="text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                {b.desc}
              </p>

              <div className="flex flex-wrap gap-2">
                {b.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] px-2.5 py-1 rounded-lg"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      color: "rgba(255,255,255,0.5)",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.3)" }}>
                  {b.schools} schools in India
                </span>
                <Link
                  href={b.href}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Explore <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function ComparisonTable() {
  const cols = ["CBSE", "ICSE / ISC", "State Boards", "Cambridge", "IB"];

  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            At a glance
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Board comparison</h2>
        </div>

        <div
          className="overflow-x-auto rounded-2xl"
          style={{ border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <table className="w-full text-[13px] min-w-[640px]" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "rgba(255,255,255,0.05)",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <th className="text-left py-3.5 px-5 font-semibold w-40" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Feature
                </th>
                {cols.map((h) => (
                  <th key={h} className="text-center py-3.5 px-4 font-semibold text-white">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row, i) => (
                <tr
                  key={row.feature}
                  style={{
                    background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                    borderBottom: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <td className="py-3.5 px-5 font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
                    {row.feature}
                  </td>
                  {[row.cbse, row.cisce, row.state, row.cambridge, row.ib].map((val, j) => (
                    <td
                      key={j}
                      className="py-3.5 px-4 text-center"
                      style={{ color: "rgba(255,255,255,0.7)" }}
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </section>
  );
}

function ChoosingABoard() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Making the right choice
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">How to choose a board</h2>
          <p
            className="text-[14px] max-w-xl mx-auto mt-1"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            Each board provides a valid academic pathway. Selection should align with the student's
            long-term educational objectives.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHOICE_FACTORS.map(({ title, desc }) => (
            <div
              key={title}
              className="flex flex-col gap-2 p-5 rounded-2xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <span className="text-[14px] font-semibold text-white">{title}</span>
              <span className="text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                {desc}
              </span>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="py-24 px-4" style={{ background: "linear-gradient(to bottom, #000 0%, #030D1B 100%)" }}>
      <div className="max-w-3xl mx-auto flex flex-col items-center text-center gap-5">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
          Start today
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
          Find your board.
          <br />
          Practice your subjects.
        </h2>
        <p className="text-[15px]" style={{ color: "rgba(255,255,255,0.5)" }}>
          Pick your board, find your subject, and practise curated questions — free forever.
        </p>
        <Link
          href="/practice"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold text-white mt-2"
          style={{
            background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
            boxShadow: "0 0 24px rgba(37,99,235,0.45)",
          }}
        >
          Start Practising <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}

/* ─── Page ──────────────────────────────────────────────── */
export default function SchoolPage() {
  return (
    <>
      <Hero />
      <EducationLevels />
      <NationalBoards />
      <StateBoards />
      <InternationalBoards />
      <ComparisonTable />
      <ChoosingABoard />
      <CTA />
    </>
  );
}
