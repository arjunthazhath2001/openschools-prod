import Link from "next/link";
import { ArrowRight, CheckCircle } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

/** Returns "2025-26", "2026-27", etc. based on India's April–March academic year. */
function academicYear(): string {
  const now = new Date();
  const y = now.getFullYear();
  // Jan–Mar = tail of the previous academic year (e.g. March 2026 → "2025-26")
  const start = now.getMonth() <= 2 ? y - 1 : y;
  return `${start}-${String(start + 1).slice(2)}`;
}

export function generateMetadata(): Metadata {
  const ay = academicYear();
  return {
    title: `Competitive Exams in India ${ay} — JEE, NEET, UPSC, CAT, GATE | OpenSchools`,
    description:
      "Free practice questions for JEE, NEET, UPSC, CAT, GATE & SSC. Compare eligibility, selection rates, and syllabus for every major competitive exam in India. Start preparing free.",
    alternates: {
      canonical: "https://openschools.space/comp-exams",
    },
    openGraph: {
      title: `Competitive Exams in India ${ay} — JEE, NEET, UPSC, CAT, GATE`,
      description:
        "Free practice questions for JEE, NEET, UPSC, CAT, GATE & SSC. Compare eligibility, selection rates, and syllabus for every major competitive exam in India.",
      type: "website",
    },
  };
}

/* ─── Static data ────────────────────────────────────────── */

const STATS = [
  { value: "2M+", label: "NEET registrations" },
  { value: "1.3M+", label: "JEE Main registrations" },
  { value: "~0.1%", label: "UPSC selection rate" },
  { value: "6+", label: "Exam categories" },
];

const CATEGORIES = [
  {
    label: "01",
    name: "Higher Education Entrance",
    range: "UG & PG Admissions",
    desc: "Entrance exams for undergraduate and postgraduate professional programs — engineering, medicine, law, design, and management.",
    examples: ["JEE Main / Advanced", "NEET UG", "CLAT", "NID / NIFT", "GATE"],
  },
  {
    label: "02",
    name: "Civil Services & Recruitment",
    range: "Government Jobs",
    desc: "Standardised tests for central and state government jobs — from administrative services to clerical and technical posts.",
    examples: ["UPSC CSE", "State PSCs", "SSC CGL", "RRB NTPC"],
  },
  {
    label: "03",
    name: "Postgraduate & Research",
    range: "PG Admissions & Fellowships",
    desc: "Entrance exams for M.Tech admissions, PhD eligibility, lectureship, and Junior Research Fellowships.",
    examples: ["GATE", "UGC-NET", "CSIR-NET"],
  },
  {
    label: "04",
    name: "Management & Professional",
    range: "MBA & Specialised Programs",
    desc: "Entrance tests for top business schools and flagship MBA programs across India.",
    examples: ["CAT", "XAT", "SNAP", "MAT"],
  },
  {
    label: "05",
    name: "Professional Certification",
    range: "Licensing & Qualification",
    desc: "Nationally recognised certification and licensing exams for professional practice in chartered accountancy, law, company secretaryship, and medicine.",
    examples: ["CA (ICAI)", "CS (ICSI)", "ICWA / CMA", "Bar exams"],
  },
  {
    label: "06",
    name: "State-Level Exams",
    range: "State Government & Admissions",
    desc: "Each state conducts its own recruitment and entrance tests — teacher eligibility tests, state PSCs, police, and state CET counselling.",
    examples: ["State TET / PTET", "State PSCs", "State Police", "State CET"],
  },
];

const MAJOR_EXAMS = [
  {
    id: "jee-main",
    name: "JEE Main",
    purpose: "Engineering UG gateway",
    registrants: "~1.3 million",
    badge: "Engineering",
    desc: "Conducted by NTA twice a year. Gateway to NITs, IIITs, and centrally funded technical institutions — and the qualifying exam for JEE Advanced.",
    tags: ["~1.3M registrants", "Qualifies for JEE Advanced", "NITs / IIITs", "NTA conducted"],
    selectionNote: "~200–300k qualify for JEE Advanced depending on cutoff",
    href: "/comp-exams/jee",
  },
  {
    id: "jee-advanced",
    name: "JEE Advanced",
    purpose: "IIT admission",
    registrants: "~0.19 million eligible",
    badge: "Engineering",
    desc: "The final barrier to IIT admission. Only JEE Main qualifiers are eligible. With approximately 16,000 IIT seats against 180–200k eligible candidates, it is among the most selective exams in the world.",
    tags: ["~16k IIT seats", "~180–200k eligible", "JEE Main qualifiers only", "Highly selective"],
    selectionNote: "~9% of eligible candidates secure IIT seats",
    href: "/comp-exams/jee-advanced",
  },
  {
    id: "neet",
    name: "NEET UG",
    purpose: "Medical UG admissions",
    registrants: "~2.0+ million",
    badge: "Medical",
    desc: "The single national entrance test for MBBS, BDS, AYUSH, and nursing admissions across India. The number of qualified candidates significantly exceeds available MBBS seats.",
    tags: ["2M+ registrants", "MBBS / BDS / AYUSH", "NTA conducted", "Seats << qualifiers"],
    selectionNote: "Qualified pool far exceeds available MBBS seats nationwide",
    href: "/comp-exams/neet",
  },
  {
    id: "upsc",
    name: "UPSC CSE",
    purpose: "Civil services — IAS, IPS, IFS",
    registrants: "~0.8–1.0 million prelims",
    badge: "Civil Services",
    desc: "India's most prestigious public examination. Three stages — Prelims, Mains, and Interview. Final selections are typically under 1,000, making it among the most competitive exams globally.",
    tags: ["3-stage process", "IAS / IPS / IFS", "~700–1,000 final selections", "~0.1% selection rate"],
    selectionNote: "Effective selection rate ~0.1% or lower",
    href: "/comp-exams/upsc",
  },
  {
    id: "ssc",
    name: "SSC CGL",
    purpose: "Central government recruitment",
    registrants: "1–3 million per drive",
    badge: "Government Jobs",
    desc: "Staff Selection Commission conducts CGL for Group B and C central government posts. Multi-million registrations make it one of India's largest recruitment exams by volume.",
    tags: ["1–3M registrations", "Group B & C posts", "Multiple tiers", "Central Govt"],
    selectionNote: "Selection rate well under 1% vs registrations",
    href: "/comp-exams/ssc",
  },
  {
    id: "gate",
    name: "GATE",
    purpose: "M.Tech admissions & PSU recruitment",
    registrants: "~100k–170k appeared",
    badge: "Engineering PG",
    desc: "Graduate Aptitude Test in Engineering is used for M.Tech admissions and recruitment by major Public Sector Undertakings including ONGC, IOCL, NTPC, BHEL, and DRDO.",
    tags: ["M.Tech admissions", "PSU recruitment", "29 papers", "ONGC / IOCL / NTPC"],
    selectionNote: "Top GATE scorers recruited by PSUs; IIT M.Tech seats are selective",
    href: "/comp-exams/gate",
  },
  {
    id: "cat",
    name: "CAT",
    purpose: "IIM & top MBA admissions",
    registrants: "~300k registered",
    badge: "Management",
    desc: "Common Admission Test conducted by IIMs on rotation. High scorers gain shortlists at IIMs and hundreds of top B-schools — India's most prestigious management entrance.",
    tags: ["~300k registrants", "IIM shortlists", "Top B-schools", "Rotational conducting body"],
    selectionNote: "IIM seats highly competitive; strong scores open multiple B-school doors",
    href: "/comp-exams/cat",
  },
];

const SELECTION_ROWS = [
  { exam: "UPSC CSE", registrants: "~0.8–1.0M prelims", selected: "~700–1,000", rate: "~0.1%" },
  { exam: "JEE Advanced", registrants: "~180–200k eligible", selected: "~16,000 IIT seats", rate: "~9% of eligible" },
  { exam: "JEE Main → NITs", registrants: "~1.3M", selected: "~50,000 NIT seats", rate: "~4% of registrants" },
  { exam: "NEET UG → MBBS", registrants: "~2M+", selected: "~100,000 MBBS seats", rate: "~5% of registrants" },
  { exam: "SSC CGL", registrants: "1–3M per drive", selected: "Low thousands", rate: "<1%" },
  { exam: "GATE (IIT M.Tech)", registrants: "~100–170k appeared", selected: "Selective per institute", rate: "Varies" },
  { exam: "CAT (IIMs)", registrants: "~300k", selected: "~5,000 IIM seats", rate: "~1.5% for IIMs" },
];

const CAREER_PATHS = [
  {
    title: "Government Administration",
    desc: "UPSC / State PSC qualifiers join the IAS, IPS, IFS, and state cadres — policy making, district administration, and senior public service roles.",
  },
  {
    title: "Public Sector Undertakings",
    desc: "GATE qualifiers are recruited by ONGC, IOCL, NTPC, BHEL, and DRDO for stable, well-compensated engineering careers in India's largest public enterprises.",
  },
  {
    title: "Healthcare",
    desc: "NEET qualifiers pursue MBBS and subsequent PG medical education, leading to clinical practice, hospital administration, and research careers.",
  },
  {
    title: "Management & Corporate",
    desc: "CAT qualifiers gain entry to IIMs and top B-schools, opening doors to consulting, finance, product management, and corporate leadership.",
  },
  {
    title: "Higher Education & Research",
    desc: "GATE / UGC-NET / CSIR-NET qualifiers pursue M.Tech, PhD programs, lectureships, and research positions in universities and national labs.",
  },
  {
    title: "Central & State Government Jobs",
    desc: "SSC, RRB, and state exam qualifiers join clerical, inspectorate, audit, customs, railways, police, and departmental government roles.",
  },
];

const PREP_FACTORS = [
  {
    title: "Choose your exam early",
    desc: "UPSC, JEE, NEET, and CAT each demand distinct syllabi and timelines — commit to a target before building a study plan",
  },
  {
    title: "Understand the syllabus",
    desc: "Official syllabi from NTA, UPSC, SSC, and IIMs are the ground truth — start there before choosing resources",
  },
  {
    title: "Know the selection stages",
    desc: "Most exams have multiple tiers — prelims, mains, interview — with different subject patterns at each stage",
  },
  {
    title: "Practice previous papers",
    desc: "Solving past papers is the single most effective preparation method across all competitive exams",
  },
  {
    title: "Track official cutoffs",
    desc: "Cutoffs vary by category, year, and difficulty — calibrate your target score against historical data",
  },
  {
    title: "Manage the long game",
    desc: "Most competitive exam journeys span 1–3 years; consistent daily preparation outperforms intense short bursts",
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
          India's Competitive Exam Ecosystem
        </span>

        <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight leading-tight text-white">
          Millions compete.{" "}
          <CanvasText
            text="Few are chosen."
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
          Every year, tens of millions of Indians register for competitive exams — from engineering and medicine
          entrances to civil services and management. Understanding each exam is the first step to cracking it.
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
            href="#exams"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.8)",
            }}
          >
            Explore exams
          </Link>
        </div>

      </div>
    </section>
  );
}

function ExamCategories() {
  return (
    <section className="py-20 px-4" style={{ background: "#000" }}>
      <div className="max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Categories
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Six types of competitive exams
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map(({ label, name, range, desc, examples }) => (
            <div
              key={label}
              className="flex flex-col gap-3 p-5 rounded-2xl"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span className="text-[11px] font-mono font-bold" style={{ color: "rgba(37,99,235,0.8)" }}>
                {label}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-white">{name}</span>
                <span className="text-[12px] font-semibold text-blue-400">{range}</span>
              </div>
              <p className="text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                {desc}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                {examples.map((e) => (
                  <span
                    key={e}
                    className="text-[10px] px-2 py-0.5 rounded-md"
                    style={{
                      background: "rgba(37,99,235,0.1)",
                      color: "#93C5FD",
                      border: "1px solid rgba(37,99,235,0.2)",
                    }}
                  >
                    {e}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function MajorExams() {
  return (
    <section id="exams" className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Major National Exams
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">The exams that define careers</h2>
          <p className="text-[14px] mt-1 max-w-xl" style={{ color: "rgba(255,255,255,0.5)" }}>
            Registration and selection figures are typical recent estimates. Verify year-specific data at official portals — NTA, UPSC, SSC, GATE, and IIMs.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          {MAJOR_EXAMS.map((e) => (
            <div
              key={e.id}
              className="flex flex-col lg:flex-row lg:items-start gap-6 p-6 rounded-2xl"
              style={{
                background: "#000",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex flex-col gap-3 lg:w-64 shrink-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[20px] font-bold text-white">{e.name}</span>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: "rgba(37,99,235,0.12)",
                      color: "#60A5FA",
                      border: "1px solid rgba(37,99,235,0.3)",
                    }}
                  >
                    {e.badge}
                  </span>
                </div>
                <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {e.purpose}
                </span>
                <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {e.registrants} registrants
                </span>
              </div>

              <div className="flex flex-col gap-4 flex-1">
                <p className="text-[14px] leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
                  {e.desc}
                </p>
                <div className="flex flex-wrap gap-2">
                  {e.tags.map((t) => (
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
                <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                  <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.3)" }}>
                    {e.selectionNote}
                  </span>
                  <Link
                    href={e.href}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Explore <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function SelectionRates() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            At a glance
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Selection rates across exams</h2>
          <p className="text-[14px] max-w-xl mx-auto mt-1" style={{ color: "rgba(255,255,255,0.5)" }}>
            Typical recent figures. Actual numbers vary year to year — consult official portals for current data.
          </p>
        </div>

        <div
          className="overflow-x-auto rounded-2xl"
          style={{ border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <table className="w-full text-[13px] min-w-[580px]" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "rgba(255,255,255,0.05)",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <th className="text-left py-3.5 px-5 font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Exam
                </th>
                <th className="text-center py-3.5 px-4 font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Registrants
                </th>
                <th className="text-center py-3.5 px-4 font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Selected / Seats
                </th>
                <th className="text-right py-3.5 px-5 font-semibold text-white">
                  Rate
                </th>
              </tr>
            </thead>
            <tbody>
              {SELECTION_ROWS.map((row, i) => (
                <tr
                  key={row.exam}
                  style={{
                    background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                    borderBottom: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <td className="py-3.5 px-5 font-semibold text-white">{row.exam}</td>
                  <td className="py-3.5 px-4 text-center" style={{ color: "rgba(255,255,255,0.55)" }}>{row.registrants}</td>
                  <td className="py-3.5 px-4 text-center" style={{ color: "rgba(255,255,255,0.55)" }}>{row.selected}</td>
                  <td className="py-3.5 px-5 text-right font-semibold text-blue-400">{row.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </section>
  );
}

function CareerPaths() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Career Outcomes
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Where qualifiers go</h2>
          <p className="text-[14px] mt-1 max-w-xl" style={{ color: "rgba(255,255,255,0.5)" }}>
            Clearing a competitive exam opens a defined career pathway. Each exam is a gateway to a specific professional ecosystem.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {CAREER_PATHS.map(({ title, desc }) => (
            <div
              key={title}
              className="flex flex-col gap-3 p-6 rounded-2xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <span className="text-[16px] font-semibold text-white">{title}</span>
              <p className="text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                {desc}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function PrepGuide() {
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
          <div className="flex flex-col gap-5 flex-1">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
                Preparation
              </span>
              <h2 className="text-3xl font-bold text-white">
                How to approach competitive exams
              </h2>
            </div>
            <p className="text-[14px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              India's competitive exam ecosystem fuels a massive coaching and edtech industry. Success consistently
              favours consistent daily effort over last-minute cramming — and starts with choosing the right
              exam for your goals.
            </p>
            <ul className="flex flex-col gap-2.5">
              {[
                "Official syllabus is the ground truth — start there",
                "Past papers are the most effective preparation tool",
                "Multiple exam tiers demand different strategies per stage",
                "Track cutoffs by category and year to calibrate targets",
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
              href="/practice"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold w-fit text-white"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 20px rgba(37,99,235,0.4)",
              }}
            >
              Start Practising <ArrowRight size={13} />
            </Link>
          </div>

          <div className="flex flex-col gap-4 lg:max-w-[320px] w-full">
            {PREP_FACTORS.map(({ title, desc }) => (
              <div
                key={title}
                className="flex flex-col gap-1.5 p-4 rounded-xl"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <span className="text-[13px] font-semibold text-white">{title}</span>
                <p className="text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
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
          Find your exam.
          <br />
          Practice your subjects.
        </h2>
        <p className="text-[15px]" style={{ color: "rgba(255,255,255,0.5)" }}>
          Pick your target exam, find your subject, and practise curated questions — free forever.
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
export default function CompExamsPage() {
  return (
    <>
      <Hero />
      <ExamCategories />
      <MajorExams />
      <SelectionRates />
      <CareerPaths />
      <PrepGuide />
      <CTA />
    </>
  );
}
