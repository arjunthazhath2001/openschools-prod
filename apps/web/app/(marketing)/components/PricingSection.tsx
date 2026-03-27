import { ShootingStars } from "@/components/ui/shooting-stars";
import { StarsBackground } from "@/components/ui/stars-background";

// ─── Swap img URLs once you have actual book cover images ─────────────────────
type QBItem = { name: string; subject: string; price: string; img: string };

const QB_COLUMN_1: QBItem[] = [
  { name: "Book 1",  subject: "", price: "", img: "https://i.ibb.co/pBxgD2z9/81-Ny-Ypj-D-KL-AC-UF1000-1000-QL80.jpg" },
  { name: "Book 2",  subject: "", price: "", img: "https://i.ibb.co/Kxrzv95D/71-Xm6-AWn59-L.jpg" },
  { name: "Book 3",  subject: "", price: "", img: "https://i.ibb.co/6JWJJfyC/71dk-IU1-AGWL-AC-UF1000-1000-QL80.jpg" },
  { name: "Book 4",  subject: "", price: "", img: "https://i.ibb.co/cK8RsnH9/Untitled-3-4.jpg" },
  { name: "Book 5",  subject: "", price: "", img: "https://i.ibb.co/YBXHy4sM/drishti-upsc-civil-services-examination-previous-years-994178-s.jpg" },
];

const QB_COLUMN_2: QBItem[] = [
  { name: "Book 6",  subject: "", price: "", img: "https://i.ibb.co/PGrKVJm8/2021-ncert-ques-bank-maths-9789355550361-scaled.jpg" },
  { name: "Book 7",  subject: "", price: "", img: "https://i.ibb.co/kVGvPM6W/1-Title-Front-c5287768-76f5-4262-a82a-371a429858c5-1024x.webp" },
  { name: "Book 8",  subject: "", price: "", img: "https://i.ibb.co/1JrBqsdd/81nwqv-TZt-L-SL1500.webp" },
  { name: "Book 9",  subject: "", price: "", img: "https://i.ibb.co/60p5XbRg/71-Ct5-KJIua-L-AC-UL900-SR615-900.jpg" },
  { name: "Book 10", subject: "", price: "", img: "https://i.ibb.co/nVYkjpG/errorless-45-previous-years-iit-jee-advanced-1978-2022-jee-main-2013-2022-mathematics-chapterwise-to.webp" },
];

const QB_COLUMN_3: QBItem[] = [
  { name: "Book 11", subject: "", price: "", img: "https://i.ibb.co/Q71PB0Jp/images.jpg" },
  { name: "Book 12", subject: "", price: "", img: "https://i.ibb.co/vxzt0DXS/Psychology-Question-Bank-Cover.webp" },
  { name: "Book 13", subject: "", price: "", img: "https://i.ibb.co/rRTLDC5G/9789360231101-question-bank-maths-cl-12.webp" },
  { name: "Book 14", subject: "", price: "", img: "https://i.ibb.co/My2c8927/2867-5343.jpg" },
  { name: "Book 15", subject: "", price: "", img: "https://i.ibb.co/nVYkjpG/errorless-45-previous-years-iit-jee-advanced-1978-2022-jee-main-2013-2022-mathematics-chapterwise-to.webp" },
];

function QBCard({ name, img }: Pick<QBItem, "name" | "img">) {
  return img ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={img}
      alt={name}
      loading="eager"
      fetchPriority="high"
      className="w-full h-44 object-cover object-top rounded-2xl mb-3 shrink-0"
      style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}
    />
  ) : (
    <div
      className="w-full h-44 rounded-2xl flex items-center justify-center text-3xl mb-3 shrink-0"
      style={{
        background: "rgba(10,18,50,0.85)",
        border: "1px solid rgba(59,130,246,0.2)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
      }}
    >
      📚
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
              100% Free · Built on Demand · For Every Student
            </p>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-white mb-5">
              A{" "}
              <span style={{ color: "#60a5fa" }}>Free</span>{" "}
              Question Bank — Built When You Ask
            </h2>
            <p className="text-base leading-relaxed mb-6" style={{ color: "rgba(147,197,253,0.7)" }}>
              Our goal is a completely free question bank for every subject, every board, every grade.
              Questions are created when enough students and teachers request them — so your voice matters.
              Find your subject and tell us you need it. It&apos;s free.
            </p>
            <p className="text-sm font-medium" style={{ color: "rgba(96,165,250,0.9)" }}>
              → Browse a subject page and click &quot;I need questions&quot; to register your demand.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}
