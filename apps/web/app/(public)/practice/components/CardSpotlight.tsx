"use client";

import { useRef, useState } from "react";

interface Props {
  children: React.ReactNode;
  className?: string;
  selected?: boolean;
  onClick?: () => void;
}

export function CardSpotlight({ children, className = "", selected = false, onClick }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos]       = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      className={`relative rounded-2xl overflow-hidden transition-all ${onClick ? "cursor-pointer" : ""} ${className}`}
      style={{
        background: "#111",
        border: selected ? "1.5px solid #3B82F6" : "1px solid rgba(255,255,255,0.08)",
        boxShadow: selected ? "0 0 0 1px rgba(59,130,246,0.3)" : "none",
      }}
    >
      {/* spotlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: visible ? 1 : 0,
          background: `radial-gradient(350px circle at ${pos.x}px ${pos.y}px, rgba(59,130,246,0.13), transparent 65%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
