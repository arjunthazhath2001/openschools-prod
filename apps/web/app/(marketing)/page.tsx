import Link from "next/link";
import {
  BookOpen,
  Trophy,
  Heart,
  Zap,
  Target,
  Users,
  PenTool,
  BarChart3,
  ArrowRight,
  CheckCircle,
  GraduationCap,
  Layers,
} from "lucide-react";

/* ─── Section: Hero ─────────────────────────────────────────── */
function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Dot-grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(37,99,235,0.18) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 50%, black 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 50%, black 40%, transparent 100%)",
        }}
      />
      {/* Blue glow blob */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse, rgba(37,99,235,0.12) 0%, transparent 70%)",
        }}
      />

      <div className="relative max-w-3xl mx-auto px-4 pt-[86px] pb-20 flex flex-col items-center text-center gap-6">
        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-[1.1] text-[var(--foreground)]">
          Practice Questions
          <br />
          <span className="gradient-text">for Every Student.</span>
        </h1>

        {/* Sub-headline */}
        <p className="text-[17px] text-[var(--muted)] leading-relaxed max-w-xl">
          From CBSE to JEE to university exams — access thousands of curated
          practice questions, track your progress on the leaderboard, and
          never miss a topic again.
        </p>

        {/* CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-semibold text-white"
            style={{
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
              boxShadow: "0 0 24px rgba(37,99,235,0.35)",
            }}
          >
            Start Practicing
            <ArrowRight size={14} />
          </Link>
          <Link
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-medium text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth"
            style={{
              background: "var(--card-bg)",
              border: "1px solid var(--card-border)",
            }}
          >
            How it works
          </Link>
        </div>

        {/* Stats */}
        <div
          className="flex flex-wrap justify-center gap-x-8 gap-y-2 mt-6 pt-6"
          style={{ borderTop: "1px solid var(--card-border)" }}
        >
          {[
            { value: "10,000+", label: "Practice Questions" },
            { value: "20+",     label: "Subjects"           },
            { value: "Free",    label: "Always"             },
          ].map(({ value, label }) => (
            <div key={label} className="flex flex-col items-center gap-0.5">
              <span className="text-[18px] font-bold text-[var(--foreground)]">{value}</span>
              <span className="text-[12px] text-[var(--muted)]">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Section: For Students ─────────────────────────────────── */
const STUDENT_FEATURES = [
  {
    icon: Layers,
    title:  "Practice by Board & Subject",
    body:   "Choose your board (CBSE, ICSE, state boards), grade, subject, and chapter — then dive straight into relevant questions.",
    color:  "#3B82F6",
  },
  {
    icon: Target,
    title:  "Multiple Question Types",
    body:   "MCQ, short answer, long answer — with marks, difficulty level, and chapter tags so you always know what you're practising.",
    color:  "#8B5CF6",
  },
  {
    icon: Trophy,
    title:  "Leaderboard & Progress",
    body:   "Track your performance and see how you stack up against other students on a live leaderboard.",
    color:  "#F59E0B",
  },
  {
    icon: Heart,
    title:  "Save Favourite Questions",
    body:   "Like and save questions you want to revisit. Build your own personalised revision list.",
    color:  "#EF4444",
  },
];

function ForStudents() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-20">
      {/* Header */}
      <div className="flex flex-col gap-2 mb-10">
        <span className="text-[12px] font-semibold uppercase tracking-widest text-blue-400">
          For Students
        </span>
        <h2 className="text-3xl font-bold text-[var(--foreground)]">
          Everything you need to ace your exams.
        </h2>
        <p className="text-[15px] text-[var(--muted)] max-w-xl">
          Structured practice that matches your exact curriculum — no
          irrelevant content, no wasted time.
        </p>
      </div>

      {/* Feature grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STUDENT_FEATURES.map(({ icon: Icon, title, body, color }) => (
          <div
            key={title}
            className="glass rounded-2xl p-5 flex flex-col gap-3 hover:scale-[1.02] transition-smooth"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${color}18`, border: `1px solid ${color}28` }}
            >
              <Icon size={16} style={{ color }} />
            </div>
            <h3 className="text-[14px] font-semibold text-[var(--foreground)]">{title}</h3>
            <p className="text-[13px] text-[var(--muted)] leading-relaxed">{body}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="mt-8 flex items-center gap-4">
        <Link
          href="/practice"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold text-white"
          style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
        >
          <BookOpen size={13} />
          Start Practising Free
        </Link>
        <span className="text-[12px] text-[var(--muted)]">No sign-up required to browse</span>
      </div>
    </section>
  );
}

/* ─── Section: Exam Coverage ────────────────────────────────── */
const EXAMS = [
  { label: "CBSE",       sub: "Class 6–12"            },
  { label: "ICSE",       sub: "Class 6–12"            },
  { label: "JEE Mains",  sub: "Engineering"           },
  { label: "JEE Advanced", sub: "IITs"               },
  { label: "NEET",       sub: "Medical"               },
  { label: "UPSC",       sub: "Civil Services"        },
  { label: "CAT",        sub: "MBA"                   },
  { label: "GATE",       sub: "Postgraduate"          },
  { label: "State Boards", sub: "All major states"   },
  { label: "University", sub: "Semester exams"        },
];

function ExamCoverage() {
  return (
    <section
      className="py-16"
      style={{ background: "rgba(37,99,235,0.03)", borderTop: "1px solid var(--card-border)", borderBottom: "1px solid var(--card-border)" }}
    >
      <div className="max-w-6xl mx-auto px-4 flex flex-col items-center gap-8 text-center">
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold uppercase tracking-widest text-blue-400">
            Exam Coverage
          </span>
          <h2 className="text-3xl font-bold text-[var(--foreground)]">
            One platform. Every exam.
          </h2>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          {EXAMS.map(({ label, sub }) => (
            <div
              key={label}
              className="flex flex-col items-center px-4 py-2.5 rounded-xl"
              style={{
                background: "var(--card-bg)",
                border: "1px solid var(--card-border)",
              }}
            >
              <span className="text-[13px] font-semibold text-[var(--foreground)]">{label}</span>
              <span className="text-[11px] text-[var(--muted)]">{sub}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Section: For Teachers ─────────────────────────────────── */
const TEACHER_FEATURES = [
  {
    icon: PenTool,
    title: "Create & Upload Questions",
    body:  "Write and submit practice questions for any subject, grade, or exam type. Your content reaches thousands of students.",
  },
  {
    icon: BarChart3,
    title: "Track Engagement",
    body:  "See how many students are practising your questions, which ones they love, and where they struggle.",
  },
  {
    icon: GraduationCap,
    title: "Build Your Reputation",
    body:  "Get credited for every question. Build a profile that showcases your teaching expertise.",
  },
  {
    icon: Users,
    title: "Earn Rewards",
    body:  "Quality contributions are rewarded. The more students benefit from your questions, the more you earn.",
  },
];

function ForTeachers() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left: text */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-widest text-purple-400">
              For Teachers
            </span>
            <h2 className="text-3xl font-bold text-[var(--foreground)]">
              Share your knowledge.
              <br />
              Earn while you teach.
            </h2>
            <p className="text-[15px] text-[var(--muted)] leading-relaxed">
              Join educators who are already creating high-quality practice
              content and making a real difference for students across India.
            </p>
          </div>

          <ul className="flex flex-col gap-2.5">
            {[
              "Submit questions for any board, grade, or exam",
              "Get credited and build your teaching profile",
              "Earn rewards based on student engagement",
              "Help students across India prepare smarter",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle size={15} className="text-purple-400 mt-0.5 shrink-0" />
                <span className="text-[14px] text-[var(--muted)]">{item}</span>
              </li>
            ))}
          </ul>

          <Link
            href="/teach-earn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold w-fit"
            style={{
              background: "rgba(139,92,246,0.10)",
              border: "1px solid rgba(139,92,246,0.25)",
              color: "#C4B5FD",
            }}
          >
            Learn about Teach & Earn
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* Right: feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TEACHER_FEATURES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="glass rounded-2xl p-4 flex flex-col gap-2"
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background: "rgba(139,92,246,0.12)",
                  border: "1px solid rgba(139,92,246,0.2)",
                }}
              >
                <Icon size={14} className="text-purple-400" />
              </div>
              <h3 className="text-[13px] font-semibold text-[var(--foreground)]">{title}</h3>
              <p className="text-[12px] text-[var(--muted)] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Section: How It Works ─────────────────────────────────── */
function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Choose your exam",
      body:  "Pick your board, grade, subject, and chapter — or jump straight to a competitive exam like JEE or NEET.",
    },
    {
      n: "02",
      title: "Practice questions",
      body:  "Work through curated questions with full details: marks, difficulty, type, and chapter tagging.",
    },
    {
      n: "03",
      title: "Track & improve",
      body:  "Save favourites, climb the leaderboard, and build a consistent practice habit that actually works.",
    },
  ];

  return (
    <section id="how-it-works" className="py-20" style={{ borderTop: "1px solid var(--card-border)" }}>
      <div className="max-w-4xl mx-auto px-4 flex flex-col items-center gap-10 text-center">
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold uppercase tracking-widest text-blue-400">
            How It Works
          </span>
          <h2 className="text-3xl font-bold text-[var(--foreground)]">
            Simple. Focused. Effective.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {steps.map(({ n, title, body }) => (
            <div
              key={n}
              className="glass rounded-2xl p-6 flex flex-col gap-3 text-left"
            >
              <span
                className="text-[11px] font-bold tabular-nums"
                style={{ color: "#3B82F6" }}
              >
                {n}
              </span>
              <h3 className="text-[15px] font-semibold text-[var(--foreground)]">{title}</h3>
              <p className="text-[13px] text-[var(--muted)] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Section: Final CTA ────────────────────────────────────── */
function FinalCTA() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-20">
      <div
        className="relative overflow-hidden rounded-3xl px-8 py-14 flex flex-col items-center text-center gap-5"
        style={{
          background: "linear-gradient(135deg, rgba(37,99,235,0.15) 0%, rgba(37,99,235,0.05) 100%)",
          border: "1px solid rgba(37,99,235,0.2)",
        }}
      >
        {/* Background glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(37,99,235,0.12) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            maskImage: "radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%)",
          }}
        />

        <h2 className="relative text-4xl font-bold text-[var(--foreground)]">
          Ready to practise smarter?
        </h2>
        <p className="relative text-[16px] text-[var(--muted)] max-w-md">
          Join students across India who are already using OpenSchools to
          prepare better — for free.
        </p>
        <Link
          href="/practice"
          className="relative inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-semibold text-white mt-2"
          style={{
            background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
            boxShadow: "0 0 28px rgba(37,99,235,0.4)",
          }}
        >
          <Zap size={14} fill="white" />
          Get Started — It&apos;s Free
        </Link>
      </div>
    </section>
  );
}

/* ─── Page ──────────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <>
      <Hero />
      <ForStudents />
      <ExamCoverage />
      <ForTeachers />
      <HowItWorks />
      <FinalCTA />
    </>
  );
}
