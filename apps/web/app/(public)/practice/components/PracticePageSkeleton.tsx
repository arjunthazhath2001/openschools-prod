export default function PracticePageSkeleton() {
  return (
    <div className="flex gap-6 max-w-6xl mx-auto w-full">

      {/* ── Main question column ── */}
      <div className="flex-1 min-w-0 space-y-3">

        {/* Top bar */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <div className="skeleton w-12 h-7 rounded-md" />
            <div className="skeleton w-8 h-5 rounded-md" />
            <div className="skeleton w-16 h-5 rounded-md" />
            <div className="skeleton w-14 h-5 rounded-md" />
          </div>
          <div className="hidden md:block skeleton w-32 h-8 rounded-full" />
          <div className="hidden md:flex items-center gap-1">
            <div className="skeleton w-20 h-7 rounded-lg" />
          </div>
        </div>

        {/* Breadcrumb row */}
        <div className="flex items-center justify-between gap-2">
          <div className="skeleton w-52 h-3 rounded" />
          <div className="skeleton w-24 h-5 rounded-md" />
        </div>

        {/* Content card */}
        <div
          className="rounded-xl glass p-5 space-y-3"
          style={{ minHeight: "calc(100dvh - 200px)" }}
        >
          <div className="skeleton w-full h-4 rounded" />
          <div className="skeleton w-11/12 h-4 rounded" />
          <div className="skeleton w-4/5 h-4 rounded" />
          <div className="skeleton w-full h-4 rounded mt-6" />
          <div className="skeleton w-3/4 h-4 rounded" />
          <div className="skeleton w-5/6 h-4 rounded" />
          <div className="skeleton w-2/3 h-4 rounded mt-6" />
          <div className="skeleton w-full h-4 rounded" />
          <div className="skeleton w-4/5 h-4 rounded" />
        </div>
      </div>

      {/* ── Right aside — only visible at xl ── */}
      <aside className="hidden xl:flex xl:flex-col w-80 shrink-0 gap-4 pt-2">

        {/* VideoPanel skeleton */}
        <div
          className="rounded-[17px] p-px"
          style={{
            background: "linear-gradient(to bottom left, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 28%, rgba(255,255,255,0.03) 55%, transparent 80%)",
            boxShadow: "0 2px 12px rgba(0,0,0,0.08), 0 0 0 0.5px rgba(0,0,0,0.06)",
          }}
        >
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: "var(--card-solid)" }}
          >
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center gap-2.5"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
            >
              <div className="skeleton w-7 h-7 rounded-lg shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton w-32 h-3 rounded" />
                <div className="skeleton w-20 h-2.5 rounded" />
              </div>
              <div className="skeleton w-8 h-4 rounded-full shrink-0" />
            </div>
            {/* 2×2 language button grid */}
            <div className="p-3 grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
                  style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
                >
                  <div className="skeleton w-6 h-6 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton w-14 h-3 rounded" />
                    <div className="skeleton w-10 h-2 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CommentsPanel skeleton */}
        <div
          className="rounded-xl glass border border-[var(--card-border)] overflow-hidden"
        >
          <div className="px-3 pt-3 pb-2 space-y-2.5">
            <div className="skeleton w-full h-3 rounded" />
            <div className="skeleton w-full h-3 rounded" />
            <div className="skeleton w-3/4 h-3 rounded" />
            <div className="skeleton w-full h-3 rounded" />
            <div className="skeleton w-5/6 h-3 rounded" />
          </div>
          <div className="flex items-center justify-between px-2.5 py-2 mt-1" style={{ borderTop: "1px solid var(--card-border)" }}>
            <div className="flex gap-1.5">
              <div className="skeleton w-8 h-5 rounded-lg" />
              <div className="skeleton w-5 h-5 rounded-lg" />
            </div>
            <div className="skeleton w-6 h-6 rounded-lg" />
          </div>
        </div>

      </aside>
    </div>
  );
}
