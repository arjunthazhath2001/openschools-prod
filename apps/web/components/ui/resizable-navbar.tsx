"use client";

import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "framer-motion";
import React, { useRef, useState } from "react";

/* ── Types ─────────────────────────────────────────────────── */
interface NavbarProps      { children: React.ReactNode; className?: string }
interface NavBodyProps     { children: React.ReactNode; className?: string; visible?: boolean }
interface NavItemsProps    { items: { name: string; link: string }[]; className?: string; onItemClick?: () => void }
interface MobileNavProps   { children: React.ReactNode; className?: string; visible?: boolean }
interface MobileNavHeaderProps { children: React.ReactNode; className?: string }
interface MobileNavMenuProps   { children: React.ReactNode; className?: string; isOpen: boolean; onClose: () => void }

/* ── Navbar wrapper — detects scroll, passes `visible` down ─ */
export const Navbar = ({ children, className }: NavbarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 80);
  });

  return (
    <motion.div
      ref={ref}
      className={cn("fixed inset-x-0 top-0 z-50 w-full", className)}
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ visible?: boolean }>, { visible })
          : child,
      )}
    </motion.div>
  );
};

/* ── NavBody — the desktop bar that shrinks into a pill ─────── */
export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(16px)" : "none",
        boxShadow: visible
          ? "0 0 0 1px rgba(255,255,255,0.07), 0 8px 32px rgba(0,0,0,0.5)"
          : "none",
        // KEY: shrink to 40% (not fit-content!) so NavItems can sit in the middle
        width: visible ? "40%" : "100%",
        y:     visible ? 12 : 0,
      }}
      transition={{ type: "spring", stiffness: 200, damping: 50 }}
      // KEY: minWidth ensures the pill is never too narrow for logo + links + buttons
      style={{ minWidth: "860px" }}
      className={cn(
        "relative z-[60] mx-auto hidden w-full max-w-6xl flex-row items-center justify-between self-start px-4 py-2 lg:flex",
        visible
          ? "rounded-full bg-[rgba(3,10,22,0.88)] border border-[rgba(255,255,255,0.08)]"
          : "bg-transparent",
        className,
      )}
    >
      {children}
    </motion.div>
  );
};

/* ── NavItems — flex-1 centred, no absolute positioning ────── */
export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "hidden flex-1 flex-row items-center justify-center gap-0.5 lg:flex",
        className,
      )}
    >
      {items.map((item, idx) => (
        <a
          key={`link-${idx}`}
          href={item.link}
          onMouseEnter={() => setHovered(idx)}
          onClick={onItemClick}
          className="relative px-3 py-1.5 text-[13px] text-white/80 hover:text-white transition-smooth whitespace-nowrap"
        >
          {hovered === idx && (
            <motion.div
              layoutId="hovered"
              className="absolute inset-0 h-full w-full rounded-full bg-[var(--card-hover)]"
            />
          )}
          <span className="relative z-20">{item.name}</span>
        </a>
      ))}
    </div>
  );
};

/* ── MobileNav ──────────────────────────────────────────────── */
export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(16px)" : "none",
        boxShadow: visible
          ? "0 0 0 1px rgba(255,255,255,0.07), 0 8px 32px rgba(0,0,0,0.5)"
          : "none",
        width:        visible ? "92%" : "100%",
        borderRadius: visible ? "16px" : "0px",
        paddingLeft:  visible ? "16px" : "16px",
        paddingRight: visible ? "16px" : "16px",
        y:            visible ? 12 : 0,
      }}
      transition={{ type: "spring", stiffness: 200, damping: 50 }}
      className={cn(
        "relative z-50 mx-auto flex w-full flex-col items-center justify-between px-0 py-2 lg:hidden",
        visible ? "bg-[rgba(3,10,22,0.88)] border border-[rgba(255,255,255,0.08)]" : "bg-transparent",
        className,
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({ children, className }: MobileNavHeaderProps) => (
  <div className={cn("flex w-full flex-row items-center justify-between", className)}>
    {children}
  </div>
);

export const MobileNavMenu = ({ children, className, isOpen }: MobileNavMenuProps) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className={cn(
          "absolute inset-x-0 top-16 z-50 flex w-full flex-col items-start gap-1 rounded-2xl px-4 py-4",
          "bg-[#030D1B] border border-[rgba(255,255,255,0.08)] shadow-[0_8px_32px_rgba(0,0,0,0.5)]",
          className,
        )}
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

export const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) =>
  isOpen
    ? <X size={20} className="text-[var(--foreground)] cursor-pointer" onClick={onClick} />
    : <Menu size={20} className="text-[var(--foreground)] cursor-pointer" onClick={onClick} />;

/* ── NavbarButton ───────────────────────────────────────────── */
export const NavbarButton = ({
  href,
  as: Tag = "a",
  children,
  className,
  variant = "primary",
  ...props
}: {
  href?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "dark" | "gradient";
} & (React.ComponentPropsWithoutRef<"a"> | React.ComponentPropsWithoutRef<"button">)) => {
  const base =
    "px-3.5 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer hover:-translate-y-0.5 transition duration-200 inline-block text-center whitespace-nowrap";

  const variants = {
    primary:   "bg-white text-black shadow-sm",
    secondary: "bg-transparent text-[var(--muted)] hover:text-[var(--foreground)]",
    dark:      "bg-[var(--card-bg)] text-[var(--foreground)] border border-[var(--card-border)]",
    gradient:  "bg-gradient-to-b from-blue-500 to-blue-700 text-white",
  };

  return (
    <Tag href={href} className={cn(base, variants[variant], className)} {...props}>
      {children}
    </Tag>
  );
};
