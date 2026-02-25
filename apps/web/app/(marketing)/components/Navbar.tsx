"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

const NAV_LINKS = [
  { href: "/school",      label: "School"            },
  { href: "/comp-exams",  label: "Competitive Exams" },
  { href: "/higher-ed",   label: "Higher Education"  },
  { href: "/teach-earn",  label: "Teach & Earn"      },
  { href: "/blog",        label: "Blog"              },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50 border-b border-[var(--card-border)]"
      style={{ background: "var(--sidebar-bg)", backdropFilter: "blur(20px)" }}
    >
      <nav className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5 shrink-0">
          <img
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            alt="OpenSchools"
            className="h-8 w-8 object-contain"
          />
          <span className="text-sm font-bold text-[var(--foreground)]">OpenSchools</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-0.5 flex-1 justify-center">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-3 py-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] rounded-lg hover:bg-[var(--card-hover)] transition-smooth"
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="hidden sm:block px-3 py-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth rounded-lg hover:bg-[var(--card-hover)]">
                Sign In
              </button>
            </SignInButton>
            <Link
              href="/practice"
              className="px-3.5 py-1.5 rounded-lg text-[13px] font-semibold text-white"
              style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
            >
              Get Started
            </Link>
          </SignedOut>

          <SignedIn>
            <Link
              href="/dashboard"
              className="hidden sm:block px-3.5 py-1.5 rounded-lg text-[13px] font-semibold text-white"
              style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
            >
              Dashboard
            </Link>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-1.5 rounded-lg hover:bg-[var(--card-hover)] text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-[var(--card-border)] px-4 py-3 flex flex-col gap-0.5">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-3 py-2 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] rounded-lg hover:bg-[var(--card-hover)] transition-smooth"
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[var(--card-border)] mt-2 flex gap-2">
            <SignedOut>
              <SignInButton mode="modal">
                <button className="flex-1 px-3 py-2 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] rounded-lg hover:bg-[var(--card-hover)] transition-smooth text-center">
                  Sign In
                </button>
              </SignInButton>
              <Link
                href="/practice"
                className="flex-1 px-3 py-2 rounded-lg text-[13px] font-semibold text-white text-center"
                style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
                onClick={() => setOpen(false)}
              >
                Get Started
              </Link>
            </SignedOut>
            <SignedIn>
              <Link
                href="/dashboard"
                className="flex-1 px-3 py-2 rounded-lg text-[13px] font-semibold text-white text-center"
                style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
                onClick={() => setOpen(false)}
              >
                Dashboard
              </Link>
            </SignedIn>
          </div>
        </div>
      )}
    </header>
  );
}
