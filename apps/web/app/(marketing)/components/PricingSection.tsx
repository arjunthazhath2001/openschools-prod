import { InfiniteMarquee } from "@/components/ui/infinite-marquee";
import { ShootingStars } from "@/components/ui/shooting-stars";
import { StarsBackground } from "@/components/ui/stars-background";
import Link from "next/link";

// ─── Swap img URLs once you have the actual subject images ───────────────────
const SUBJECT_CARDS = [
  { subject: "Mathematics",      board: "CBSE", img: "" },
  { subject: "Physics",          board: "CBSE", img: "" },
  { subject: "Chemistry",        board: "CBSE", img: "" },
  { subject: "Biology",          board: "CBSE", img: "" },
  { subject: "English",          board: "ICSE", img: "" },
  { subject: "Social Science",   board: "CBSE", img: "" },
];

function SubjectCard({ subject, board, img }: { subject: string; board: string; img: string }) {
  return (
    <div
      className="relative flex-shrink-0 mx-3 overflow-hidden"
      style={{
        width: "180px",
        height: "220px",
        borderRadius: "1rem",
        border: "1px solid rgba(59,130,246,0.3)",
        background: img ? "transparent" : "rgba(15,23,42,0.95)",
      }}
    >
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt={subject} className="absolute inset-0 w-full h-full object-cover" />
      )}
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to top, rgba(0,0,10,0.92) 40%, rgba(0,0,10,0.25) 100%)" }}
      />
      {!img && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: "rgba(37,99,235,0.2)", border: "1px solid rgba(59,130,246,0.3)" }}
          >
            📚
          </div>
        </div>
      )}
      <div className="absolute bottom-0 left-0 right-0 p-3.5">
        <span
          className="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-full mb-1.5"
          style={{ background: "rgba(37,99,235,0.45)", color: "#93c5fd", border: "1px solid rgba(59,130,246,0.4)" }}
        >
          {board}
        </span>
        <p className="text-white font-semibold text-sm leading-tight">{subject}</p>
        <p className="text-[10px] mt-0.5" style={{ color: "rgba(147,197,253,0.65)" }}>2,000+ questions</p>
      </div>
    </div>
  );
}

export default function PricingSection() {
  return (
    <section className="py-24 overflow-hidden relative" style={{ background: "#060d2e" }}>
      <StarsBackground />
      <ShootingStars />

      {/* ── Heading ── */}
      <div className="relative z-10 max-w-3xl mx-auto px-4 text-center mb-12">
        <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "rgba(96,165,250,0.7)" }}>
          Affordable · Comprehensive · Exam-Ready
        </p>
        <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-white mb-5">
          Say No to{" "}
          <span style={{ color: "#60a5fa" }}>Expensive</span>{" "}
          Question Banks
        </h2>
        <p className="text-base" style={{ color: "rgba(147,197,253,0.7)" }}>
          2,000+ curated questions per subject — every board, every grade.
        </p>
      </div>

      {/* ── Marquee ── */}
      <div className="relative z-10">
      <InfiniteMarquee speed={30} pauseOnHover={false}>
        {SUBJECT_CARDS.map((c, i) => (
          <SubjectCard key={i} {...c} />
        ))}
      </InfiniteMarquee>
      </div>

      {/* ── Pricing strip ── */}
      <div className="relative z-10 max-w-2xl mx-auto px-4 mt-12 flex flex-col sm:flex-row items-center justify-between gap-6"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(59,130,246,0.2)",
          borderRadius: "1rem",
          padding: "1.5rem 2rem",
        }}
      >
        <div>
          <p className="text-white font-bold text-2xl">
            ₹700<span className="text-base font-normal ml-1" style={{ color: "rgba(147,197,253,0.6)" }}>/year</span>
          </p>
          <p className="text-xs mt-0.5" style={{ color: "rgba(147,197,253,0.45)" }}>
            All subjects · All boards · Less than ₹2/day
          </p>
        </div>
        <Link
          href="/sign-up"
          className="flex-shrink-0 inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-90 whitespace-nowrap"
          style={{ background: "linear-gradient(135deg, #1d4ed8, #2563eb)" }}
        >
          Start Practicing Free →
        </Link>
      </div>

    </section>
  );
}
