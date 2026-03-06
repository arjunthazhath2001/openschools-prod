"use client";

import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  label:       string;
  value:       string;
  options:     { value: string; label: string }[];
  onChange:    (v: string) => void;
  placeholder?: string;
  disabled?:   boolean;
};

export default function Dropdown({ label, value, options, onChange, placeholder = "All", disabled = false }: Props) {
  const [isOpen,  setIsOpen]  = useState(false);
  const [search,  setSearch]  = useState("");
  const ref       = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Auto-focus search when dropdown opens — skip on touch devices to prevent
  // the mobile keyboard from popping up uninvited every time a dropdown opens.
  useEffect(() => {
    if (isOpen && searchRef.current) {
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (!isTouch) searchRef.current.focus();
    }
    if (!isOpen) setSearch("");
  }, [isOpen]);

  const filtered      = search.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;
  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs glass text-[var(--foreground)] transition-smooth focus:outline-none focus:ring-1 focus:ring-blue-500/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <div className="min-w-0 text-left">
          <p className="text-[9px] uppercase tracking-wider text-[var(--muted)] font-medium leading-tight">{label}</p>
          <p className={`text-xs truncate ${value ? "" : "text-[var(--muted)]"}`}>{selectedLabel}</p>
        </div>
        <ChevronDown size={14} className={`shrink-0 ml-1 text-[var(--muted)] transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-1 rounded-lg border border-[var(--card-border)] overflow-hidden"
            style={{ background: "var(--dropdown-bg)", backdropFilter: "blur(20px)" }}
          >
            <div
              className="flex items-center gap-1.5 px-2.5 py-2 border-b border-[var(--card-border)]"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <Search size={11} className="text-[var(--muted)] shrink-0" />
              <input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="flex-1 bg-transparent outline-none text-xs text-[var(--foreground)] placeholder:text-[var(--muted)]"
              />
            </div>
            <ul className="py-0.5 max-h-44 overflow-y-auto">
              {!search.trim() && (
                <li>
                  <button
                    type="button"
                    onClick={() => { onChange(""); setIsOpen(false); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs text-left hover:bg-[var(--card-hover)] transition-smooth cursor-pointer text-[var(--muted)]"
                  >
                    <span className="flex-1">{placeholder}</span>
                    {value === "" && <Check size={12} className="text-blue-400" />}
                  </button>
                </li>
              )}
              {filtered.length === 0 && (
                <li className="px-2.5 py-2 text-xs text-[var(--muted)] text-center">No results</li>
              )}
              {filtered.map((o) => (
                <li key={o.value}>
                  <button
                    type="button"
                    onClick={() => { onChange(o.value); setIsOpen(false); }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-left hover:bg-[var(--card-hover)] transition-smooth cursor-pointer text-[var(--foreground)]"
                  >
                    <span className="flex-1">{o.label}</span>
                    {value === o.value && <Check size={12} className="text-blue-400" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
