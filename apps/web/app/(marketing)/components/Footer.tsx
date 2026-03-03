import Link from "next/link";
import { Instagram } from "lucide-react";
import { StarsBackground } from "@/components/ui/stars-background";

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
      className="relative border-t border-white/10 overflow-hidden"
      style={{ background: "#060d2e" }}
    >
      <StarsBackground />

      {/* ── Main grid ── */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-14 pb-8 grid grid-cols-2 md:grid-cols-5 gap-10">

        {/* Brand column — spans 1 extra col on md */}
        <div className="col-span-2 md:col-span-1 flex flex-col gap-3">
          <Link href="/" className="flex items-center gap-1.5 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
              alt="OpenSchools"
              className="h-7 w-7 object-contain"
            />
            <span className="text-sm font-bold text-white">OpenSchools</span>
          </Link>
          <p className="text-[13px] leading-relaxed" style={{ color: "rgba(147,197,253,0.65)" }}>
            Practice questions for every student — school boards to competitive
            exams and beyond.
          </p>
          <p className="text-[12px] mt-1" style={{ color: "rgba(147,197,253,0.4)" }}>
            © {new Date().getFullYear()} OpenSchools.
          </p>
          <a
            href="https://www.instagram.com/openschools.space/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 w-fit mt-1 transition-colors hover:text-white"
            style={{ color: "rgba(147,197,253,0.5)" }}
          >
            <Instagram size={15} />
            <span className="text-[12px]">Follow us on Instagram</span>
          </a>
        </div>

        {/* Link columns */}
        {COLUMNS.map(({ heading, links }) => (
          <div key={heading} className="flex flex-col gap-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white mb-0.5">
              {heading}
            </p>
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-[13px] transition-colors w-fit hover:text-white"
                style={{ color: "rgba(147,197,253,0.55)" }}
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>

      {/* ── Watermark wordmark ── */}
      <div className="relative z-10 select-none pointer-events-none overflow-hidden" aria-hidden>
        <p
          className="text-center font-black leading-none whitespace-nowrap"
          style={{
            fontSize: "clamp(72px, 12vw, 175px)",
            letterSpacing: "-0.035em",
            backgroundImage:
              "linear-gradient(to bottom, #060d2e 0%, rgba(255,255,255,0.12) 100%)",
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
