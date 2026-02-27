"use client";

import React from "react";

interface MarqueeProps {
  children: React.ReactNode;
  speed?: number; // seconds for one full cycle
  pauseOnHover?: boolean;
  className?: string;
}

export function InfiniteMarquee({
  children,
  speed = 40,
  pauseOnHover = true,
  className = "",
}: MarqueeProps) {
  return (
    <div className={`overflow-hidden w-full ${className}`}>
      <style>{`
        @keyframes marquee-scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .marquee-track {
          display: flex;
          width: max-content;
          animation: marquee-scroll ${speed}s linear infinite;
        }
        .marquee-track:hover {
          animation-play-state: ${pauseOnHover ? "paused" : "running"};
        }
      `}</style>
      <div className="marquee-track">
        {/* Render twice for seamless loop */}
        <div className="flex">{children}</div>
        <div className="flex" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}
