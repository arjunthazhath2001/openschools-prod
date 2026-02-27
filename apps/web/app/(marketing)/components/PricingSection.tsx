import { ShootingStars } from "@/components/ui/shooting-stars";
import { StarsBackground } from "@/components/ui/stars-background";

// ─── Swap img URLs once you have actual book cover images ─────────────────────
type QBItem = { name: string; subject: string; price: string; img: string };

const QB_COLUMN_1: QBItem[] = [
  { name: "Arihant",       subject: "Mathematics",   price: "₹399", img: "" },
  { name: "Oswaal",        subject: "Physics",        price: "₹449", img: "" },
  { name: "S Chand",       subject: "Chemistry",      price: "₹349", img: "" },
  { name: "MTG",           subject: "Biology",        price: "₹499", img: "" },
  { name: "Full Marks",    subject: "English",        price: "₹299", img: "" },
];

const QB_COLUMN_2: QBItem[] = [
  { name: "Oswaal",        subject: "Social Science", price: "₹425", img: "" },
  { name: "Arihant",       subject: "Physics",        price: "₹375", img: "" },
  { name: "MTG",           subject: "Mathematics",    price: "₹550", img: "" },
  { name: "S Chand",       subject: "Biology",        price: "₹320", img: "" },
  { name: "Lakhmir Singh", subject: "Chemistry",      price: "₹480", img: "" },
];

const QB_COLUMN_3: QBItem[] = [
  { name: "Full Marks",    subject: "Mathematics",    price: "₹350", img: "" },
  { name: "R D Sharma",    subject: "Mathematics",    price: "₹599", img: "" },
  { name: "Arihant",       subject: "Chemistry",      price: "₹425", img: "" },
  { name: "Oswaal",        subject: "Biology",        price: "₹399", img: "" },
  { name: "MTG",           subject: "Physics",        price: "₹475", img: "" },
];

function QBCard({ name, subject, price, img }: QBItem) {
  return (
    <div
      className="rounded-xl px-4 py-4 mb-3 shrink-0"
      style={{
        background: "rgba(10,18,50,0.85)",
        border: "1px solid rgba(59,130,246,0.2)",
        boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
      }}
    >
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt={name} className="w-full h-24 object-cover rounded-lg mb-3" />
      ) : (
        <div
          className="w-full h-24 rounded-lg flex items-center justify-center text-3xl mb-3"
          style={{ background: "rgba(37,99,235,0.12)", border: "1px solid rgba(59,130,246,0.2)" }}
        >
          📚
        </div>
      )}
      <p className="text-[12px] font-bold text-white leading-tight">{name}</p>
      <p className="text-[11px] mt-0.5" style={{ color: "rgba(147,197,253,0.6)" }}>{subject}</p>
      <p className="text-[12px] font-semibold mt-2" style={{ color: "#f87171" }}>Costs {price}</p>
    </div>
  );
}

function ScrollCol({
  items,
  direction,
  duration = "30s",
}: {
  items: QBItem[];
  direction: "up" | "down";
  duration?: string;
}) {
  const doubled = [...items, ...items];
  return (
    <div className="relative flex-1 min-w-0 overflow-hidden">
      <div
        className="absolute inset-x-0 top-0 h-16 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to bottom, #060d2e, transparent)" }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-16 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to top, #060d2e, transparent)" }}
      />
      <div
        className="flex flex-col"
        style={{
          animation: `${direction === "up" ? "qb-scroll-up" : "qb-scroll-down"} ${duration} linear infinite`,
        }}
      >
        {doubled.map((item, i) => (
          <QBCard key={i} {...item} />
        ))}
      </div>
    </div>
  );
}

export default function PricingSection() {
  return (
    <section className="py-24 overflow-hidden relative" style={{ background: "#060d2e" }}>
      <style>{`
        @keyframes qb-scroll-up {
          0%   { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes qb-scroll-down {
          0%   { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
      `}</style>

      <StarsBackground />
      <ShootingStars count={6} />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* ── Left: scrolling question-bank cards ── */}
          <div className="h-[500px] overflow-hidden flex gap-3">
            <ScrollCol items={QB_COLUMN_1} direction="up"   duration="32s" />
            <ScrollCol items={QB_COLUMN_2} direction="down" duration="26s" />
            <ScrollCol items={QB_COLUMN_3} direction="up"   duration="30s" />
          </div>

          {/* ── Right: text ── */}
          <div>
            <p
              className="text-xs font-bold uppercase tracking-widest mb-4"
              style={{ color: "rgba(96,165,250,0.7)" }}
            >
              Affordable · Comprehensive · Exam-Ready
            </p>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-white mb-5">
              Say No to{" "}
              <span style={{ color: "#60a5fa" }}>Expensive</span>{" "}
              Question Banks
            </h2>
            <p className="text-base leading-relaxed" style={{ color: "rgba(147,197,253,0.7)" }}>
              2,000+ curated questions per subject — every board, every grade.
              Stop paying hundreds of rupees for a single book. Get everything in one place.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}
