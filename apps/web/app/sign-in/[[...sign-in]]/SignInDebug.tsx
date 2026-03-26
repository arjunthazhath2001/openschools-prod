"use client";

import { SignIn } from "@clerk/nextjs";
import { useEffect, useRef } from "react";

// Stamp set at module evaluation time — as early as client JS can run
const MODULE_EVAL_TS = Date.now();

function NavTimings() {
  useEffect(() => {
    const nav = performance.getEntriesByType(
      "navigation"
    )[0] as PerformanceNavigationTiming | undefined;
    if (!nav) return;

    console.group("[sign-in] Navigation timing breakdown");
    console.log("DNS lookup        :", (nav.domainLookupEnd - nav.domainLookupStart).toFixed(0), "ms");
    console.log("TCP connect       :", (nav.connectEnd - nav.connectStart).toFixed(0), "ms");
    console.log("TLS handshake     :", nav.secureConnectionStart > 0 ? (nav.connectEnd - nav.secureConnectionStart).toFixed(0) + " ms" : "n/a");
    console.log("TTFB              :", (nav.responseStart - nav.requestStart).toFixed(0), "ms");
    console.log("Response download :", (nav.responseEnd - nav.responseStart).toFixed(0), "ms");
    console.log("DOM interactive   :", nav.domInteractive.toFixed(0), "ms");
    console.log("DOM complete      :", nav.domComplete.toFixed(0), "ms");
    console.log("Load event end    :", nav.loadEventEnd.toFixed(0), "ms");
    console.groupEnd();
  }, []);
  return null;
}

function ResourceTimings() {
  useEffect(() => {
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const interesting = entries.filter(
      (e) =>
        e.name.includes("clerk") ||
        e.name.includes("ibb.co") ||
        e.name.includes("fonts.google") ||
        e.name.includes("fonts.gstatic")
    );

    if (interesting.length === 0) {
      console.log("[sign-in] No Clerk/imgbb/Google Fonts resources found yet — they may load later");
    } else {
      console.group("[sign-in] Key resource load times");
      for (const e of interesting) {
        const duration = e.duration.toFixed(0);
        const label = e.name.length > 80 ? e.name.slice(0, 77) + "…" : e.name;
        console.log(`${duration}ms  ${label}`);
      }
      console.groupEnd();
    }

    // Also log a PerformanceObserver to catch Clerk resources that load after mount
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
        if (
          entry.name.includes("clerk") ||
          entry.name.includes("ibb.co") ||
          entry.name.includes("fonts.google") ||
          entry.name.includes("fonts.gstatic")
        ) {
          console.log(
            `[sign-in] Late resource: ${entry.duration.toFixed(0)}ms  ${entry.name.slice(0, 100)}`
          );
        }
      }
    });
    observer.observe({ type: "resource", buffered: false });
    return () => observer.disconnect();
  }, []);
  return null;
}

export function SignInTimingWrapper() {
  const mountedAt = useRef<number | null>(null);
  if (mountedAt.current === null) {
    // Set on first render (client-side)
    mountedAt.current = Date.now();
    console.log(
      "[sign-in] ① Module evaluated at:",
      MODULE_EVAL_TS,
      `| First render: +${Date.now() - MODULE_EVAL_TS}ms after module eval`
    );
  }

  useEffect(() => {
    const now = Date.now();
    console.log(
      "[sign-in] ② useEffect (mounted) — Clerk widget should be visible now.",
      `Δ from first render: +${now - mountedAt.current!}ms`
    );

    // Check if Clerk iframe / form is actually in the DOM
    const clerkRoot = document.querySelector(".cl-rootBox, .cl-signIn-root, [data-clerk-sign-in]");
    if (clerkRoot) {
      console.log("[sign-in] ✓ Clerk root element found in DOM");
    } else {
      console.warn("[sign-in] ✗ Clerk root element NOT found — widget may still be loading");

      // Watch for it to appear
      const mo = new MutationObserver(() => {
        const el = document.querySelector(".cl-rootBox, .cl-signIn-root, [data-clerk-sign-in]");
        if (el) {
          console.log(
            `[sign-in] ③ Clerk widget appeared in DOM at +${Date.now() - mountedAt.current!}ms from first render`
          );
          mo.disconnect();
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }
  }, []);

  return (
    <>
      <NavTimings />
      <ResourceTimings />
      <SignIn
        appearance={{
          variables: { colorPrimary: "#2563eb" },
          elements: {
            rootBox: "w-full",
            card: "rounded-2xl shadow-[0_32px_80px_rgba(0,0,0,0.35)]",
          },
        }}
      />
    </>
  );
}
