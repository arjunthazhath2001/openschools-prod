import Link from "next/link";
import { ArrowRight, CheckCircle } from "lucide-react";
import { CanvasText } from "@/components/ui/canvas-text";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Higher Education in India — UG, PG, PhD & Universities | OpenSchools",
  description:
    "Comprehensive guide to higher education in India. Explore universities, colleges, disciplines, and degree pathways — UG, PG, and doctoral programs across 70,000+ institutions.",
};

/* ─── Static data ────────────────────────────────────────── */

const STATS = [
  { value: "45M+", label: "Students enrolled" },
  { value: "70,000+", label: "Higher Ed Institutions" },
  { value: "1,189", label: "Universities" },
  { value: "29.5%", label: "Gross Enrollment Ratio" },
];

const PATHWAY = [
  {
    label: "Undergraduate",
    range: "3–4 years",
    desc: "Foundation of higher education — BA, B.Com, BSc, BTech, MBBS, and professional degrees",
  },
  {
    label: "Postgraduate",
    range: "1–2 years",
    desc: "Advanced specialisation — MA, M.Com, MSc, MBA, MTech, and research-oriented programs",
  },
  {
    label: "Doctoral",
    range: "3–6 years",
    desc: "Research and scholarship — PhD programs across universities and institutes of national importance",
  },
];

const INSTITUTION_TYPES = [
  {
    id: "central",
    name: "Central Universities",
    count: "Established by Acts of Parliament",
    badge: "Government",
    desc: "Funded and regulated directly by the Central Government. Set standards for higher education nationally. Include institutions like JNU, BHU, and Hyderabad Central University.",
    tags: ["Act of Parliament", "Central funding", "National mandate"],
  },
  {
    id: "state",
    name: "State Universities",
    count: "Largest in number",
    badge: "Public & Private",
    desc: "Established by State Legislature. State Public Universities are government-funded; State Private Universities are privately funded but state-recognised. Together they form the backbone of India's university system.",
    tags: ["State Legislature", "Affiliated colleges", "Largest category"],
  },
  {
    id: "deemed",
    name: "Deemed-to-be Universities",
    count: "UGC Granted",
    badge: "Autonomous",
    desc: "Institutions granted university status by UGC for demonstrated academic excellence. Can offer degrees independently and design their own curriculum without affiliation to another university.",
    tags: ["UGC granted", "Academic autonomy", "Degree-awarding"],
  },
  {
    id: "ini",
    name: "Institutes of National Importance",
    count: "IITs, NITs, AIIMS, IIMs, IISERs",
    badge: "Apex Institutions",
    desc: "Declared by an Act of Parliament. India's premier institutions in engineering, medicine, and management. Admission is highly competitive and governed by national entrance exams.",
    tags: ["IITs / NITs", "AIIMS / IIMs", "IISERs", "Research excellence"],
  },
];

const COLLEGE_TYPES = [
  {
    title: "Affiliated Colleges",
    count: "~45,000+",
    desc: "Follow curriculum prescribed by their parent university. Examinations and degrees are awarded by the university. The majority of colleges in India fall into this category.",
  },
  {
    title: "Autonomous Colleges",
    count: "1,000+ growing",
    desc: "Granted academic autonomy by UGC. Can design their own curriculum and conduct examinations. Degrees are still awarded under the parent university.",
  },
  {
    title: "Constituent Colleges",
    count: "University-governed",
    desc: "Directly governed and managed by a university, forming an integral part of the university's academic structure.",
  },
];

const DISCIPLINES = [
  {
    id: "arts",
    name: "Arts & Humanities",
    desc: "Largest overall enrollment segment. Includes BA, MA, social sciences, languages, history, and political science.",
    tags: ["BA / MA", "Social Sciences", "Languages", "History"],
  },
  {
    id: "commerce",
    name: "Commerce & Management",
    desc: "Major stream in both UG and PG. Includes B.Com, M.Com, BBA, and MBA — among the most popular professional programs.",
    tags: ["B.Com / M.Com", "BBA / MBA", "Finance", "Management"],
  },
  {
    id: "science",
    name: "Science",
    desc: "Includes BSc and MSc programs across physics, chemistry, biology, mathematics, and computer science. Strong presence in state and central universities.",
    tags: ["BSc / MSc", "Physics", "Chemistry", "Biology"],
  },
  {
    id: "engineering",
    name: "Engineering & Technology",
    desc: "Approximately 1 million engineering graduates annually. Offered through IITs, NITs, IIITs, state engineering colleges, and private institutions.",
    tags: ["BTech / MTech", "IITs / NITs", "~1M graduates/year", "AICTE regulated"],
  },
  {
    id: "medical",
    name: "Medical & Allied Health",
    desc: "Includes MBBS, BDS, nursing, pharmacy, and paramedical courses. Regulated by the National Medical Commission and allied bodies.",
    tags: ["MBBS / BDS", "Nursing", "Pharmacy", "Paramedical"],
  },
];

const STATS_TABLE = [
  { category: "Total HEIs", value: "70,000+" },
  { category: "Universities", value: "~1,189" },
  { category: "Colleges", value: "45,000+" },
  { category: "Standalone Institutions", value: "12,000+" },
  { category: "Total Students", value: "45+ Million" },
  { category: "GER (Gross Enrollment Ratio)", value: "29.5%" },
  { category: "Engineering Graduates per Year", value: "~1 Million" },
  { category: "International Students", value: "~47,000" },
];

const CHOOSING_FACTORS = [
  {
    title: "Academic goals",
    desc: "Research-oriented vs professional or industry-focused programs",
  },
  {
    title: "Institution type",
    desc: "Central university, state college, INI, or autonomous institution",
  },
  {
    title: "Degree level",
    desc: "Undergraduate, postgraduate, or doctoral pathway",
  },
  {
    title: "Discipline",
    desc: "Arts, science, engineering, commerce, medicine, or management",
  },
  {
    title: "Geographic preference",
    desc: "Home state university vs national institutions with admission tests",
  },
  {
    title: "Entrance exams",
    desc: "JEE, NEET, CUET, CAT, GATE, or state-level entrance requirements",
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
          India's Higher Education System
        </span>

        <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight leading-tight text-white">
          One country.{" "}
          <CanvasText
            text="Endless pathways."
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
          India has one of the largest higher education ecosystems in the world — serving over 45 million
          students across more than 70,000 institutions, regulated by UGC, AICTE, and NAAC.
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
            href="#institutions"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.8)",
            }}
          >
            Explore institutions
          </Link>
        </div>

      </div>
    </section>
  );
}

function Pathway() {
  return (
    <section className="py-20 px-4" style={{ background: "#000" }}>
      <div className="max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Academic Pathway
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Three levels of higher education
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PATHWAY.map(({ label, range, desc }, i) => (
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

function InstitutionalLandscape() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Institutional Landscape
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">70,000+ institutions across India</h2>
          <p className="text-[14px] mt-1 max-w-xl" style={{ color: "rgba(255,255,255,0.5)" }}>
            India's higher education system spans universities, colleges, and standalone institutions — each serving distinct academic purposes.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          {INSTITUTION_TYPES.map((b) => (
            <div
              key={b.id}
              className="flex flex-col lg:flex-row lg:items-start gap-6 p-6 rounded-2xl"
              style={{
                background: "#000",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex flex-col gap-3 lg:w-64 shrink-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[20px] font-bold text-white">{b.name}</span>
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
                  {b.count}
                </span>
              </div>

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
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function CollegeTypes() {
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
                College Structure
              </span>
              <h2 className="text-3xl font-bold text-white">
                How colleges are organised
              </h2>
            </div>
            <p className="text-[14px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              The Indian higher education system largely operates through an affiliation model.
              A single university may have 100–800 affiliated colleges under it, enabling
              centralised degree regulation with decentralised college-level teaching.
            </p>
            <ul className="flex flex-col gap-2.5">
              {[
                "45,000+ affiliated colleges nationwide",
                "1,000+ autonomous colleges under NEP reforms",
                "Degrees awarded by the parent university",
                "Large state universities affiliate hundreds of colleges",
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
              href="/higher-ed/colleges"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold w-fit text-white"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 20px rgba(37,99,235,0.4)",
              }}
            >
              Browse colleges <ArrowRight size={13} />
            </Link>
          </div>

          <div className="flex flex-col gap-4 lg:max-w-[320px] w-full">
            {COLLEGE_TYPES.map(({ title, count, desc }) => (
              <div
                key={title}
                className="flex flex-col gap-1.5 p-4 rounded-xl"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[14px] font-semibold text-white">{title}</span>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: "rgba(37,99,235,0.12)",
                      color: "#60A5FA",
                      border: "1px solid rgba(37,99,235,0.25)",
                    }}
                  >
                    {count}
                  </span>
                </div>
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

function Disciplines() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Academic Disciplines
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">What students study</h2>
          <p className="text-[14px] mt-1 max-w-xl" style={{ color: "rgba(255,255,255,0.5)" }}>
            India's higher education spans a wide range of disciplines — from arts and sciences to engineering and medicine.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {DISCIPLINES.map((d) => (
            <div
              key={d.id}
              className="flex flex-col gap-4 p-6 rounded-2xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <span className="text-[18px] font-bold text-white">{d.name}</span>
              <p className="text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                {d.desc}
              </p>
              <div className="flex flex-wrap gap-2">
                {d.tags.map((t) => (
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
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

function KeyStats() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            At a glance
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Higher education by the numbers</h2>
        </div>

        <div
          className="overflow-x-auto rounded-2xl"
          style={{ border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <table className="w-full text-[13px] min-w-[480px]" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "rgba(255,255,255,0.05)",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <th className="text-left py-3.5 px-5 font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Category
                </th>
                <th className="text-right py-3.5 px-5 font-semibold text-white">
                  2025–26 Estimate
                </th>
              </tr>
            </thead>
            <tbody>
              {STATS_TABLE.map((row, i) => (
                <tr
                  key={row.category}
                  style={{
                    background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                    borderBottom: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <td className="py-3.5 px-5 font-medium" style={{ color: "rgba(255,255,255,0.55)" }}>
                    {row.category}
                  </td>
                  <td className="py-3.5 px-5 text-right font-semibold text-blue-400">
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </section>
  );
}

function ChoosingPath() {
  return (
    <section className="relative py-20 px-4 overflow-hidden" style={{ background: "#000" }}>
      <BackgroundRippleEffect rows={16} cols={28} cellSize={52} />
      <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-10">

        <div className="flex flex-col gap-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">
            Making the right choice
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">How to choose your path</h2>
          <p
            className="text-[14px] max-w-xl mx-auto mt-1"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            Every higher education journey is different. Your choice should align with your academic goals, discipline, and long-term career objectives.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHOOSING_FACTORS.map(({ title, desc }) => (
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
          Find your university.
          <br />
          Practice your subjects.
        </h2>
        <p className="text-[15px]" style={{ color: "rgba(255,255,255,0.5)" }}>
          Explore higher education pathways and practise curated questions — free forever.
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
export default function HigherEdPage() {
  return (
    <>
      <Hero />
      <Pathway />
      <InstitutionalLandscape />
      <CollegeTypes />
      <Disciplines />
      <KeyStats />
      <ChoosingPath />
      <CTA />
    </>
  );
}
