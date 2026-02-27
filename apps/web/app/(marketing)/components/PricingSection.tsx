import { InfiniteMarquee } from "@/components/ui/infinite-marquee";
import Link from "next/link";

// ─── Swap these image URLs once you have the actual subject images ───────────
const SUBJECT_CARDS = [
  { subject: "Mathematics",        board: "CBSE",  img: "" },
  { subject: "Physics",            board: "CBSE",  img: "" },
  { subject: "Chemistry",          board: "CBSE",  img: "" },
  { subject: "Biology",            board: "CBSE",  img: "" },
  { subject: "English",            board: "CBSE",  img: "" },
  { subject: "Social Science",     board: "CBSE",  img: "" },
  { subject: "Mathematics",        board: "ICSE",  img: "" },
  { subject: "Physics",            board: "ICSE",  img: "" },
  { subject: "Chemistry",          board: "ICSE",  img: "" },
  { subject: "Economics",          board: "CBSE",  img: "" },
  { subject: "Accountancy",        board: "CBSE",  img: "" },
  { subject: "Computer Science",   board: "CBSE",  img: "" },
];

function SubjectCard({ subject, board, img }: { subject: string; board: string; img: string }) {
  return (
    <div
      className="relative flex-shrink-0 mx-3 overflow-hidden"
      style={{
        width: "200px",
        height: "240px",
        borderRadius: "1rem",
        border: "1px solid rgba(59,130,246,0.25)",
        background: img ? "transparent" : "rgba(15,23,42,0.9)",
      }}
    >
      {/* Background image */}
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={img}
          alt={subject}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Gradient overlay */}
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9) 40%, rgba(0,0,0,0.3) 100%)" }}
      />

      {/* Placeholder icon when no image */}
      {!img && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
            style={{ background: "rgba(37,99,235,0.2)", border: "1px solid rgba(59,130,246,0.3)" }}
          >
            📚
          </div>
        </div>
      )}

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <span
          className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-2"
          style={{ background: "rgba(37,99,235,0.4)", color: "#93c5fd", border: "1px solid rgba(59,130,246,0.4)" }}
        >
          {board}
        </span>
        <p className="text-white font-semibold text-sm leading-tight">{subject}</p>
        <p className="text-[11px] mt-1" style={{ color: "rgba(147,197,253,0.7)" }}>2,000+ questions</p>
      </div>
    </div>
  );
}

export default function PricingSection() {
  return (
    <section className="py-24 overflow-hidden" style={{ background: "#000" }}>
      {/* ── Heading ── */}
      <div className="max-w-4xl mx-auto px-4 text-center mb-14">
        <p
          className="text-xs font-bold uppercase tracking-widest mb-4"
          style={{ color: "rgba(96,165,250,0.8)" }}
        >
          Affordable · Comprehensive · Exam-Ready
        </p>
        <h2
          className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-white mb-6"
        >
          Say No to{" "}
          <span style={{ color: "#ef4444" }}>Expensive</span>{" "}
          Question Banks
        </h2>
        <p className="text-lg" style={{ color: "rgba(147,197,253,0.75)" }}>
          2,000+ carefully curated questions per subject — every board, every grade.
          <br className="hidden sm:block" />
          One subscription. Unlimited practice.
        </p>
      </div>

      {/* ── Marquee rows ── */}
      <InfiniteMarquee speed={35} pauseOnHover className="mb-4">
        {SUBJECT_CARDS.map((c, i) => (
          <SubjectCard key={i} {...c} />
        ))}
      </InfiniteMarquee>

      <InfiniteMarquee speed={50} pauseOnHover>
        {[...SUBJECT_CARDS].reverse().map((c, i) => (
          <SubjectCard key={i} {...c} />
        ))}
      </InfiniteMarquee>

      {/* ── Pricing CTA ── */}
      <div className="max-w-xl mx-auto px-4 mt-16 text-center">
        <div
          className="rounded-2xl p-8"
          style={{
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(59,130,246,0.3)",
            backdropFilter: "blur(12px)",
          }}
        >
          <p className="text-sm font-medium mb-2" style={{ color: "rgba(147,197,253,0.7)" }}>
            Full access · All subjects · All boards
          </p>
          <div className="flex items-end justify-center gap-2 mb-1">
            <span className="text-5xl font-black text-white">₹700</span>
            <span className="text-lg mb-2" style={{ color: "rgba(147,197,253,0.6)" }}>/year</span>
          </div>
          <p className="text-xs mb-6" style={{ color: "rgba(147,197,253,0.45)" }}>
            That&apos;s less than ₹2 per day
          </p>
          <Link
            href="/sign-up"
            className="inline-flex items-center justify-center w-full py-3.5 rounded-xl text-white font-semibold text-base transition-opacity hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #1d4ed8, #2563eb)" }}
          >
            Start Practicing Free →
          </Link>
          <p className="text-xs mt-3" style={{ color: "rgba(147,197,253,0.4)" }}>
            Free tier available · No credit card required
          </p>
        </div>
      </div>
    </section>
  );
}
