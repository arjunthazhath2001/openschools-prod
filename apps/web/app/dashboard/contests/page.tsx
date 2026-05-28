"use client";

const CDN = "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets";

export default function ContestsPage() {
  return (
    <div className="flex-1 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <img src={`${CDN}/Crossed%20swords/3D/crossed_swords_3d.png`} alt="Contests" width={36} height={36} draggable={false} />
          <div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">Contests</h1>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">Compete in timed practice contests</p>
          </div>
        </div>

        <div
          className="rounded-2xl p-12 flex flex-col items-center justify-center text-center"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
        >
          <img src={`${CDN}/Crossed%20swords/3D/crossed_swords_3d.png`} alt="" width={52} height={52} draggable={false} className="opacity-40 mb-3" />
          <p className="text-sm font-medium text-[var(--foreground)]">Coming soon</p>
          <p className="text-[12px] text-[var(--muted)] mt-1">Contests are being built. Stay tuned!</p>
        </div>
      </div>
    </div>
  );
}
