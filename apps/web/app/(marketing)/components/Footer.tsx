import Link from "next/link";
import { Instagram } from "lucide-react";
import { StarsBackground } from "@/components/ui/stars-background";

// ─── SEO sitemap data ─────────────────────────────────────────────────────────
// Add new subjects/boards here as the platform grows.

const BASE = "/school/cbse/class-12/accountancy";

const SEO_SECTIONS = [
  {
    heading: "CBSE Class 12 Accountancy",
    links: [
      { href: BASE,                               label: "CBSE Class 12 Accountancy"                         },
      { href: `${BASE}/syllabus`,                 label: "CBSE Class 12 Accountancy Syllabus"                },
      { href: `${BASE}/chapters`,                 label: "CBSE Class 12 Accountancy Chapters"                },
      { href: `${BASE}/important-questions`,      label: "CBSE Class 12 Accountancy Important Questions"     },
      { href: `${BASE}/revision-notes`,           label: "CBSE Class 12 Accountancy Revision Notes"         },
      { href: `${BASE}/sample-papers`,            label: "CBSE Class 12 Accountancy Sample Papers"          },
      { href: `${BASE}/previous-year-papers`,     label: "CBSE Class 12 Accountancy Previous Year Papers"   },
    ],
  },
  {
    heading: "Reference Book Solutions",
    links: [
      { href: `${BASE}/ncert-solutions`,          label: "NCERT Solutions Class 12 Accountancy"             },
      { href: `${BASE}/ts-grewal-solutions`,      label: "T.S. Grewal Solutions Class 12 Accountancy"       },
      { href: `${BASE}/dk-goel-solutions`,        label: "D.K. Goel Solutions Class 12 Accountancy"         },
      { href: `${BASE}/ts-grewal-ch-1-not-for-profit`,   label: "TS Grewal Chapter 1 — Not-for-Profit Organisations" },
      { href: `${BASE}/ts-grewal-ch-2-fundamentals`,     label: "TS Grewal Chapter 2 — Fundamentals of Partnership"  },
      { href: `${BASE}/ts-grewal-ch-3-goodwill`,         label: "TS Grewal Chapter 3 — Goodwill"                     },
      { href: `${BASE}/ts-grewal-ch-4-change-in-ratio`,  label: "TS Grewal Chapter 4 — Change in Profit Sharing Ratio" },
      { href: `${BASE}/ts-grewal-ch-5-admission`,        label: "TS Grewal Chapter 5 — Admission of a Partner"       },
    ],
  },
  {
    heading: "T.S. Grewal Solutions — All Chapters",
    links: [
      { href: `${BASE}/ts-grewal-ch-6-retirement`,       label: "TS Grewal Chapter 6 — Retirement & Death of a Partner" },
      { href: `${BASE}/ts-grewal-ch-7-dissolution`,      label: "TS Grewal Chapter 7 — Dissolution of Partnership"    },
      { href: `${BASE}/ts-grewal-ch-8-share-capital`,    label: "TS Grewal Chapter 8 — Share Capital"                 },
      { href: `${BASE}/ts-grewal-ch-9-debentures`,       label: "TS Grewal Chapter 9 — Issue & Redemption of Debentures" },
      { href: `${BASE}/ts-grewal-ch-10-cash-flow`,       label: "TS Grewal Chapter 10 — Cash Flow Statement"          },
    ],
  },
];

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

      {/* ── SEO sitemap section ── */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-12 pb-8 border-b border-white/10">
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-6" style={{ color: "rgba(147,197,253,0.4)" }}>
          Study Resources
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          {SEO_SECTIONS.map(({ heading, links }) => (
            <div key={heading}>
              <p className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(147,197,253,0.6)" }}>
                {heading}
              </p>
              <ul className="space-y-1.5">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-[12px] leading-snug transition-colors hover:text-white"
                      style={{ color: "rgba(147,197,253,0.45)" }}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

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
            href="https://www.instagram.com/the_quiz_india_show/"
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
