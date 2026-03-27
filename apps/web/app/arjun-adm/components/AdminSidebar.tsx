"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  {
    label: "Users",
    href: "/arjun-adm/users",
    soon: false,
  },
  {
    label: "Students",
    href: "/arjun-adm/students",
    soon: false,
  },
  {
    label: "Teachers",
    href: "/arjun-adm/teachers",
    soon: false,
  },
  {
    label: "Documents",
    href: "/arjun-adm/documents",
    soon: false,
  },
  {
    label: "Blog",
    href: "/arjun-adm/blog",
    soon: false,
  },
  {
    label: "SEO Pages",
    href: "/arjun-adm/seo-pages",
    soon: false,
  },
  {
    label: "SEO Sub-pages",
    href: "/arjun-adm/seo-sub-pages",
    soon: false,
  },
  {
    label: "Books",
    href: "/arjun-adm/books",
    soon: false,
  },
  {
    label: "Purchases",
    href: "/arjun-adm/purchases",
    soon: false,
  },
  {
    label: "Interests",
    href: "/arjun-adm/interests",
    soon: false,
  },
  {
    label: "Question Generator",
    href: "/arjun-adm/question-generator",
    soon: false,
  },
  {
    label: "Paper Generator",
    href: "/arjun-adm/paper-generator",
    soon: false,
  },
  {
    label: "Marketing Paper",
    href: "/arjun-adm/marketing-paper",
    soon: false,
  },
  {
    label: "Question Moderation",
    href: "/arjun-adm/question-moderation",
    soon: true,
  },
  {
    label: "Database Control",
    href: "/arjun-adm",
    soon: false,
    children: [
      { label: "Geography",            href: "/arjun-adm/countries" },
      { label: "Institution Structure", href: "/arjun-adm/institutions" },
      { label: "Higher Education",     href: "/arjun-adm/higher-education" },
      { label: "Competitive Exams",    href: "/arjun-adm/competitive-exams" },
      { label: "Academic Structure",   href: "/arjun-adm/academic-structure" },
      { label: "Languages",            href: "/arjun-adm/languages" },
      { label: "Syllabi",              href: "/arjun-adm/syllabi" },
      { label: "Questions",            href: "/arjun-adm/questions" },
    ],
  },
];

function HamburgerIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <aside className="w-12 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col items-center py-4">
        <button
          onClick={() => setOpen(true)}
          className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          aria-label="Open menu"
        >
          <HamburgerIcon />
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-64 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-800 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
            OpenSchools
          </p>
          <h1 className="text-lg font-bold text-white mt-0.5">Admin Panel</h1>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          aria-label="Close menu"
        >
          <HamburgerIcon />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {NAV.map((item) => {
          const isParentActive = pathname.startsWith(item.href);

          if (item.soon) {
            return (
              <div
                key={item.href}
                className="flex items-center justify-between px-3 py-2.5 rounded-md text-gray-600 cursor-default mb-1"
              >
                <span className="text-sm">{item.label}</span>
                <span className="text-xs bg-gray-800 text-gray-600 px-1.5 py-0.5 rounded">
                  Soon
                </span>
              </div>
            );
          }

          return (
            <div key={item.href} className="mb-1">
              <Link
                href={item.href}
                className={`flex items-center px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isParentActive
                    ? "bg-gray-800 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
              {item.children && isParentActive && (
                <div className="ml-3 mt-1 space-y-0.5">
                  {item.children.map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className={`block px-3 py-2 rounded-md text-sm transition-colors ${
                        pathname === sub.href
                          ? "bg-blue-600 text-white font-medium"
                          : "text-gray-500 hover:bg-gray-800 hover:text-white"
                      }`}
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="px-6 py-4 border-t border-gray-800">
        <p className="text-xs text-gray-600">Admin access only</p>
      </div>
    </aside>
  );
}
