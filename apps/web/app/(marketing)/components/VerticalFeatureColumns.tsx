/* Vertical infinite-scroll review cards */

type Review = { stars: 4 | 5; text: string; name: string; tag: string };

const COLUMN_1: Review[] = [
  { stars: 5, text: "I can now filter questions by chapter and difficulty. Been getting exactly the tough questions I need for JEE prep.", name: "Aryan S.", tag: "JEE Aspirant" },
  { stars: 5, text: "No more paying ₹3,000 for question banks. OpenSchools has everything I need, completely free.", name: "Priya N.", tag: "Class 12, CBSE" },
  { stars: 4, text: "Before your board exam, practising here is an absolute must. The questions are spot on.", name: "Rohit M.", tag: "Class 10, CBSE" },
  { stars: 5, text: "I love that questions come with marks and difficulty tags. Really helps plan study sessions.", name: "Sneha I.", tag: "Class 11, ICSE" },
  { stars: 4, text: "Our tuition teacher recommended this and now our whole class uses it every evening.", name: "Kavya R.", tag: "Class 9" },
];

const COLUMN_2: Review[] = [
  { stars: 5, text: "Virtually infinite problems to solve. I've been coming back every single day for two months straight.", name: "Meera P.", tag: "Class 12, State Board" },
  { stars: 4, text: "Contest mode with my classmates makes studying actually fun. We compete every weekend.", name: "Rajan P.", tag: "Class 11" },
  { stars: 5, text: "My tuition teacher uses this to generate question papers. Saves him hours every week.", name: "Divya K.", tag: "Class 10" },
  { stars: 5, text: "The leaderboard pushed me to practise more. I went from rank 120 to rank 14 in a month.", name: "Ananya J.", tag: "Class 12, CBSE" },
  { stars: 5, text: "Video explanations in Hindi are a game changer. I finally understand concepts properly.", name: "Rahul G.", tag: "Class 11" },
];

const COLUMN_3: Review[] = [
  { stars: 5, text: "As a teacher, the question paper generator saves me so much time. A brilliant tool for educators.", name: "Mrs. Lakshmi D.", tag: "School Teacher" },
  { stars: 4, text: "Sharing my leaderboard card on Instagram got me 200 likes. My friends all signed up after.", name: "Sana K.", tag: "Class 12" },
  { stars: 5, text: "Covers everything from CBSE to NEET. I switched from three different apps to just this one.", name: "Deepak N.", tag: "NEET Aspirant" },
  { stars: 5, text: "I scored 92% in my boards after practising here every day. Couldn't have done it without this.", name: "Karthik M.", tag: "Class 12" },
  { stars: 4, text: "Even my university semester exams are covered here. Didn't expect that — very impressed.", name: "Pooja V.", tag: "B.Com Student" },
];

function Stars({ count }: { count: 4 | 5 }) {
  return (
    <div className="flex gap-0.5 mb-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{ color: i <= count ? "#FBBF24" : "rgba(255,255,255,0.15)", fontSize: "12px", lineHeight: 1 }}
        >
          ★
        </span>
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div
      className="rounded-xl px-4 py-4 mb-3 shrink-0"
      style={{
        background: "var(--card-bg)",
        border: "1px solid var(--card-border)",
        boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
      }}
    >
      <Stars count={review.stars} />
      <p className="text-[12px] italic leading-relaxed mb-3" style={{ color: "rgba(255,255,255,0.75)" }}>
        &ldquo;{review.text}&rdquo;
      </p>
      <div>
        <p className="text-[11px] font-semibold" style={{ color: "rgba(255,255,255,0.90)" }}>
          {review.name}
        </p>
        <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.35)" }}>
          {review.tag}
        </p>
      </div>
    </div>
  );
}

function ScrollCol({
  items,
  direction,
  duration = "28s",
}: {
  items: Review[];
  direction: "up" | "down";
  duration?: string;
}) {
  const doubled = [...items, ...items];
  return (
    <div className="relative flex-1 min-w-0 overflow-hidden">
      {/* Top fade */}
      <div
        className="absolute inset-x-0 top-0 h-12 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to bottom, var(--background), transparent)" }}
      />
      {/* Bottom fade */}
      <div
        className="absolute inset-x-0 bottom-0 h-12 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to top, var(--background), transparent)" }}
      />
      <div
        className="flex flex-col"
        style={{
          animation: `${direction === "up" ? "v-scroll-up" : "v-scroll-down"} ${duration} linear infinite`,
        }}
      >
        {doubled.map((r, i) => (
          <ReviewCard key={i} review={r} />
        ))}
      </div>
    </div>
  );
}

export default function VerticalFeatureColumns() {
  return (
    <>
      <style>{`
        @keyframes v-scroll-up {
          0%   { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes v-scroll-down {
          0%   { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
      `}</style>

      <div className="flex gap-3 h-[500px] overflow-hidden">
        <ScrollCol items={COLUMN_1} direction="up"   duration="30s" />
        <ScrollCol items={COLUMN_2} direction="down" duration="25s" />
        <ScrollCol items={COLUMN_3} direction="up"   duration="28s" />
      </div>
    </>
  );
}
