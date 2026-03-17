"use client";

import { useState } from "react";
import Link from "next/link";
import { Instagram, Mail } from "lucide-react";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import {
  Navbar,
  NavBody,
  NavItems,
  NavbarButton,
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
} from "@/components/ui/resizable-navbar";

const NAV_ITEMS = [
  { name: "School",            link: "/school"      },
  { name: "Competitive Exams", link: "/comp-exams"  },
  { name: "Higher Education",  link: "/higher-ed"   },
  { name: "About",             link: "/about"       },
  { name: "Blog",              link: "/blog"        },
];

function Logo() {
  return (
    <Link href="/" className="relative z-20 flex items-center gap-1.5 shrink-0">
      <img
        src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
        alt="OpenSchools"
        className="h-8 w-8 object-contain"
      />
      <span className="text-sm font-bold text-[var(--foreground)]">OpenSchools</span>
    </Link>
  );
}

export default function MarketingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Navbar>
      {/* ── Desktop ── */}
      <NavBody>
        <Logo />
        <NavItems items={NAV_ITEMS} />
        <div className="relative z-20 flex items-center gap-2">
          <a href="https://www.instagram.com/the_quiz_india_show/" target="_blank" rel="noopener noreferrer"
            className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
            title="Follow us on Instagram">
            <Instagram size={17} />
          </a>
          <a href="https://mail.google.com/mail/?view=cm&to=founder@openschools.space" target="_blank" rel="noopener noreferrer"
            className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
            title="founder@openschools.space">
            <Mail size={17} />
          </a>
          <SignedOut>
            <NavbarButton href="/sign-in" variant="secondary">Sign In</NavbarButton>
            <NavbarButton href="/practice" variant="gradient">Get Started</NavbarButton>
          </SignedOut>
          <SignedIn>
            <NavbarButton href="/dashboard" variant="gradient">Dashboard</NavbarButton>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </NavBody>

      {/* ── Mobile ── */}
      <MobileNav>
        <MobileNavHeader>
          <Logo />
          <MobileNavToggle isOpen={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)} />
        </MobileNavHeader>

        <MobileNavMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)}>
          {NAV_ITEMS.map(({ name, link }) => (
            <Link
              key={link}
              href={link}
              onClick={() => setMobileOpen(false)}
              className="w-full px-2 py-2 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth rounded-lg hover:bg-[var(--card-hover)]"
            >
              {name}
            </Link>
          ))}
          <div className="w-full pt-3 mt-1 border-t border-[var(--card-border)] flex gap-2">
            <SignedOut>
              <Link
                href="/sign-in"
                onClick={() => setMobileOpen(false)}
                className="flex-1 px-3 py-2 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] rounded-lg hover:bg-[var(--card-hover)] transition-smooth text-center"
              >
                Sign In
              </Link>
              <Link
                href="/practice"
                onClick={() => setMobileOpen(false)}
                className="flex-1 px-3 py-2 rounded-lg text-[13px] font-semibold text-white text-center bg-gradient-to-b from-blue-500 to-blue-700"
              >
                Get Started
              </Link>
            </SignedOut>
            <SignedIn>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex-1 px-3 py-2 rounded-lg text-[13px] font-semibold text-white text-center bg-gradient-to-b from-blue-500 to-blue-700"
              >
                Dashboard
              </Link>
            </SignedIn>
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
