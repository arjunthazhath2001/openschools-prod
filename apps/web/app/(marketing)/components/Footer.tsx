import Link from "next/link";

const COLUMNS = [
  {
    heading: "Students",
    links: [
      { href: "/school",     label: "School Exams"      },
      { href: "/comp-exams", label: "Competitive Exams" },
      { href: "/higher-ed",  label: "Higher Education"  },
      { href: "/practice",   label: "Start Practising"  },
    ],
  },
  {
    heading: "Platform",
    links: [
      { href: "/teach-earn", label: "Teach & Earn" },
      { href: "/what-we-do", label: "What We Do"   },
      { href: "/blog",       label: "Blog"         },
    ],
  },
  {
    heading: "Legal",
    links: [
      { href: "/privacy",  label: "Privacy Policy"   },
      { href: "/terms",    label: "Terms of Service" },
    ],
  },
  {
    heading: "Account",
    links: [
      { href: "/sign-up",   label: "Sign Up"   },
      { href: "/sign-in",   label: "Sign In"   },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
];

export default function Footer() {
  return (
    <footer
      className="border-t border-[var(--card-border)] overflow-hidden"
      style={{ background: "var(--background)" }}
    >
      {/* ── Main grid ── */}
      <div className="max-w-6xl mx-auto px-6 pt-14 pb-8 grid grid-cols-2 md:grid-cols-5 gap-10">

        {/* Brand column — spans 1 extra col on md */}
        <div className="col-span-2 md:col-span-1 flex flex-col gap-3">
          <Link href="/" className="flex items-center gap-1.5 w-fit">
            <img
              src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
              alt="OpenSchools"
              className="h-7 w-7 object-contain"
            />
            <span className="text-sm font-bold text-[var(--foreground)]">OpenSchools</span>
          </Link>
          <p className="text-[13px] text-[var(--muted)] leading-relaxed">
            Practice questions for every student — school boards to competitive
            exams and beyond.
          </p>
          <p className="text-[12px] text-[var(--muted)] mt-1">
            © {new Date().getFullYear()} OpenSchools.
          </p>
        </div>

        {/* Link columns */}
        {COLUMNS.map(({ heading, links }) => (
          <div key={heading} className="flex flex-col gap-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--foreground)] mb-0.5">
              {heading}
            </p>
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-[13px] text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth w-fit"
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>

      {/* ── Watermark wordmark ── */}
      {/* overflow-hidden clips horizontal edges only — no mask so the full */}
      {/* letter height (including descenders) is always visible.            */}
      <div className="select-none pointer-events-none overflow-hidden" aria-hidden>
        <p
          className="text-center font-black leading-none whitespace-nowrap"
          style={{
            fontSize: "clamp(72px, 12vw, 175px)",
            letterSpacing: "-0.035em",
            /* gradient: darker at top → slightly lighter at bottom */
            backgroundImage:
              "linear-gradient(to bottom, #030D1B 0%, rgba(255,255,255,0.18) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          OpenSchools
        </p>
      </div>
    </footer>
  );
}
