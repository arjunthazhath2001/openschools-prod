"use client";
import React, { useRef, useState } from "react";
import { CometCard } from "@/components/ui/comet-card";
import { IconArrowNarrowLeft, IconArrowNarrowRight } from "@tabler/icons-react";

const COMET_IMG =
  "https://images.unsplash.com/photo-1505506874110-6a7a69069a08?q=80&w=800&auto=format&fit=crop";

/* Each title is written as JSX to guarantee exactly 3 lines */
const SLIDES: { step: string; title: React.ReactNode }[] = [
  {
    step: "Step 01",
    title: <>Pick a question<br />that you can<br />teach well</>,
  },
  {
    step: "Step 02",
    title: <>Record your screen<br />as you explain<br />the solution</>,
  },
  {
    step: "Step 03",
    title: <>Upload the video<br />to your dashboard<br />and wait for review</>,
  },
  {
    step: "Step 04",
    title: <>Your video gets<br />featured on our<br />YouTube channel</>,
  },
  {
    step: "Step 05",
    title: <>Top creators get<br />featured for home<br />tutoring &amp; classes</>,
  },
  {
    step: "Step 06",
    title: <>Set your own prices<br />for students<br />to choose from</>,
  },
  {
    step: "Step 07",
    title: <>Zero commission —<br />students pick<br />the best teacher</>,
  },
];

function StepCard({ step, title }: { step: string; title: React.ReactNode }) {
  return (
    <CometCard rotateDepth={14} translateDepth={16}>
      <div
        className="w-52 cursor-pointer select-none rounded-2xl p-2"
        style={{ background: "#ffffff" }}
      >
        {/* Image area */}
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={COMET_IMG}
            alt={step}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover contrast-75 opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          {/* Text — always 3 lines */}
          <div className="absolute inset-0 flex flex-col justify-end p-4 gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
              {step}
            </span>
            <p className="text-[13px] font-semibold text-white leading-snug">
              {title}
            </p>
          </div>
        </div>

        {/* Slim footer — just the step number */}
        <div className="flex items-center justify-end px-2 py-2">
          <span className="text-[10px] font-mono text-gray-400">
            {step.replace("Step ", "#")}
          </span>
        </div>
      </div>
    </CometCard>
  );
}

export default function TeacherCarousel() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanLeft(scrollLeft > 0);
    setCanRight(scrollLeft < scrollWidth - clientWidth - 4);
  };

  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -240 : 240, behavior: "smooth" });
  };

  return (
    <div className="w-full">
      <style>{`.comet-scroll::-webkit-scrollbar{display:none}`}</style>
      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="comet-scroll flex gap-3 overflow-x-auto py-6 px-1"
        style={{ scrollbarWidth: "none" }}
      >
        {SLIDES.map((s) => (
          <div key={s.step} className="shrink-0">
            <StepCard step={s.step} title={s.title} />
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-3 pl-1">
        <button
          onClick={() => scroll("left")}
          disabled={!canLeft}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 transition-colors"
        >
          <IconArrowNarrowLeft className="h-5 w-5 text-white" />
        </button>
        <button
          onClick={() => scroll("right")}
          disabled={!canRight}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 transition-colors"
        >
          <IconArrowNarrowRight className="h-5 w-5 text-white" />
        </button>
      </div>
    </div>
  );
}
