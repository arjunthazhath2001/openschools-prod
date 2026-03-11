"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function GlowingStarsBackgroundCard({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [mouseEnter, setMouseEnter] = useState(false);

  return (
    <div
      onMouseEnter={() => setMouseEnter(true)}
      onMouseLeave={() => setMouseEnter(false)}
      className={cn(
        "bg-[linear-gradient(110deg,#0a1628,45%,#0d2040,55%,#0a1628)] p-4 max-w-md max-h-[20rem] h-full w-full rounded-xl relative overflow-hidden",
        className
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <Illustration mouseEnter={mouseEnter} />
      </div>
      <div className="px-2 pb-6">{children}</div>
    </div>
  );
}

export function GlowingStarsTitle({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <h2 className={cn("font-bold text-2xl text-white", className)}>
      {children}
    </h2>
  );
}

export function GlowingStarsDescription({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <p className={cn("text-base text-white/60 max-w-[16rem]", className)}>
      {children}
    </p>
  );
}

export const Illustration = ({ mouseEnter }: { mouseEnter: boolean }) => {
  const stars = 108;
  const columns = 18;

  const [glowingStars, setGlowingStars] = useState<number[]>([]);
  const highlightedStars = useRef<number[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      highlightedStars.current = Array.from({ length: 5 }, () =>
        Math.floor(Math.random() * stars)
      );
      setGlowingStars([...highlightedStars.current]);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="h-48 p-1 w-full"
      style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: "1px" }}
    >
      {Array.from({ length: stars }, (_, i) => (
        <div key={`star-${i}`} className="relative flex items-center justify-center">
          <Star />
          <AnimatePresence mode="wait">
            {glowingStars.includes(i) && (
              <motion.div
                key={`glow-${i}`}
                initial={{ opacity: 0, scale: 1 }}
                animate={{ opacity: mouseEnter ? 1 : 0.6, scale: mouseEnter ? 1.2 : 1 }}
                exit={{ opacity: 0, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
                className="absolute inset-0 w-full h-full"
              >
                <Glow />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
};

const Star = () => (
  <div className="w-[1px] h-[1px] rounded-full bg-white/20" />
);

const Glow = () => (
  <div className="w-full h-full rounded-full bg-blue-400 shadow-[0_0_8px_2px_rgba(96,165,250,0.5)]" />
);
