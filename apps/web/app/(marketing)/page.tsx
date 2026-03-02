import Link from "next/link";
import { ArrowRight, CheckCircle } from "lucide-react";
import { AsciiArt } from "@/components/ui/ascii-art";
import { CanvasText } from "@/components/ui/canvas-text";
import VerticalFeatureColumns from "./components/VerticalFeatureColumns";
import TeacherCarousel from "./components/TeacherCarousel";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";
import { StarsBackground } from "@/components/ui/stars-background";
import PricingSection from "./components/PricingSection";

/* ─── Replace with your image URL once hosted ───────────────── */
const HERO_IMAGE = "https://res.cloudinary.com/dnque9ctb/image/upload/f_auto,q_auto/v1772441598/wmremove-transformed-Picsart-AiImageEnhancer_djf0c7";

/* ─── Section: Hero ─────────────────────────────────────────── */
function Hero() {
  return (
    <section className="relative min-h-[92vh] flex flex-col items-center justify-center overflow-hidden">

      {/* ── Background image ── */}
      {HERO_IMAGE && (
        <>
          {/* Preload kicks off the fetch before CSS/JS even runs */}
          <link rel="preload" as="image" href={HERO_IMAGE} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMAGE}
            alt=""
            aria-hidden
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        </>
      )}

      {/* ── Dark overlay ── */}
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.55)" }} />

      {/* ── Bottom fade into page background ── */}
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to bottom, transparent 50%, #030D1B 100%)" }}
      />


      {/* ── Content ── */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 pt-24 pb-28 flex flex-col items-center text-center gap-6">

        {/* Headline — always 2 lines */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.1]">
          <span className="block font-normal text-white/85">
            The future of question
          </span>
          <span className="block">
            <span className="font-normal text-white/85">banks </span>
            <span className="font-bold text-white">is here.</span>
          </span>
        </h1>

        {/* Sub-headline */}
        <p className="text-[17px] text-white/60 leading-relaxed max-w-xl">
          From CBSE to JEE to university exams — practice curated questions,
          track your leaderboard rank, and never miss a topic again.
        </p>

        {/* CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-semibold text-white"
            style={{
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
              boxShadow: "0 0 24px rgba(37,99,235,0.45)",
            }}
          >
            Start Practicing
            <ArrowRight size={14} />
          </Link>
          <Link
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-medium text-white/70 hover:text-white transition-smooth"
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.14)",
              backdropFilter: "blur(8px)",
            }}
          >
            How it works
          </Link>
        </div>

      </div>
    </section>
  );
}

/* ─── Section: ASCII + Content ──────────────────────────────── */
function AsciiSection() {
  return (
    <section className="relative py-20 overflow-hidden" style={{ background: "#060d2e" }}>
      <StarsBackground />
      <div className="relative z-10 max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

          {/* Left — binary ASCII art of the logo */}
          <AsciiArt
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            resolution={80}
            charset="binary"
            color="#2563EB"
            inverted
            animated={false}
            objectFit="contain"
            className="mx-auto w-full aspect-square rounded-xl bg-neutral-950"
          />

          {/* Right — three vertical scrolling feature columns */}
          <VerticalFeatureColumns />

        </div>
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
    <section className="py-20" style={{ background: "#000000" }}>
      <div className="max-w-6xl mx-auto px-4 flex flex-col items-center gap-10 text-center">

        {/* Heading with canvas-animated "Every exam." */}
        <div className="flex flex-col gap-3">
<h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-white">
            One platform.{" "}
            <CanvasText
              text="Every exam."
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
          </h2>
        </div>

        {/* Exam tags */}
        <div className="flex flex-wrap justify-center gap-2.5">
          {EXAMS.map(({ label, sub }) => (
            <div
              key={label}
              className="flex flex-col items-center px-4 py-2.5 rounded-xl"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <span className="text-[13px] font-semibold text-white">{label}</span>
              <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.45)" }}>{sub}</span>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

/* ─── Section: For Teachers ─────────────────────────────────── */
function ForTeachers() {
  return (
    <section className="py-20" style={{ background: "#000000" }}>
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          {/* Left: text */}
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-[12px] font-semibold uppercase tracking-widest text-blue-400">
                For Teachers
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight text-white">
                Share your knowledge,
                <br />
                get featured, and earn.
              </h2>
            </div>

            <ul className="flex flex-col gap-3">
              {[
                "Teach in your language of choice",
                "Get featured and earn rewards based on student engagement",
                "Get opportunities for personal home tutoring & online classes",
                "Conduct last-minute doubt sessions with students of your choice",
                "Help students across India prepare smarter",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle size={15} className="text-blue-400 mt-0.5 shrink-0" />
                  <span className="text-[14px]" style={{ color: "rgba(255,255,255,0.65)" }}>{item}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/teach-earn"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold w-fit text-white"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 1px 0 rgba(255,255,255,0.25) inset, 0 -1px 0 rgba(0,0,0,0.2) inset, 0 4px 12px rgba(37,99,235,0.35)",
              }}
            >
              Learn about Teach &amp; Earn
              <ArrowRight size={13} />
            </Link>
          </div>

          {/* Right: teacher journey carousel */}
          <div>
            <TeacherCarousel />
          </div>

        </div>
      </div>
    </section>
  );
}

/* ─── Section: How It Works ─────────────────────────────────── */
/* ─── Section: Product Demo ─────────────────────────────────── */
/* Set PRODUCT_VIDEO to your demo video URL to show a video instead of a screenshot.
   Leave empty ("") to fall back to the screenshot.                                  */
const PRODUCT_VIDEO      = "";
const PRODUCT_SCREENSHOT = "https://i.ibb.co/s9RwvNtW/hjj.png";

function ProductDemo() {
  return (
    <ContainerScroll
      titleComponent={
        <div className="flex flex-col items-center gap-4 mb-10">
          <span className="text-[12px] font-semibold uppercase tracking-widest text-blue-400">
            See It In Action
          </span>
          <h2 className="text-4xl sm:text-5xl font-bold text-white leading-tight">
            Practice the way{" "}
            <CanvasText
              text="toppers do."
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
          </h2>
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-semibold text-white mt-2"
            style={{
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
              boxShadow: "0 0 24px rgba(37,99,235,0.4)",
            }}
          >
            Start for free
            <ArrowRight size={14} />
          </Link>
        </div>
      }
    >
      {PRODUCT_VIDEO ? (
        <video
          src={PRODUCT_VIDEO}
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover object-top"
        />
      ) : PRODUCT_SCREENSHOT ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={PRODUCT_SCREENSHOT}
          alt="OpenSchools product screenshot"
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center rounded-2xl"
          style={{ background: "#111" }}>
          <p className="text-[13px]" style={{ color: "rgba(255,255,255,0.15)" }}>
            — screenshot goes here —
          </p>
        </div>
      )}
    </ContainerScroll>
  );
}

/* ─── Page ──────────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <>
      <Hero />
      <PricingSection />
      <ExamCoverage />
      <AsciiSection />
      <ForTeachers />
      <ProductDemo />
    </>
  );
}
