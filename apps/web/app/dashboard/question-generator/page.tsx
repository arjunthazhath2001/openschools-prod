"use client";

const CDN = "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets";

export default function QuestionGeneratorPage() {
  return (
    <div className="flex-1 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <img src={`${CDN}/Magic%20wand/3D/magic_wand_3d.png`} alt="Question Generator" width={36} height={36} draggable={false} />
          <div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">Question Generator</h1>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">AI-powered question generation</p>
          </div>
        </div>

        <div
          className="rounded-2xl p-12 flex flex-col items-center justify-center text-center"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
        >
          <img src={`${CDN}/Magic%20wand/3D/magic_wand_3d.png`} alt="" width={52} height={52} draggable={false} className="opacity-40 mb-3" />
          <p className="text-sm font-medium text-[var(--foreground)]">Coming soon</p>
          <p className="text-[12px] text-[var(--muted)] mt-1">AI question generation is on its way!</p>
        </div>
      </div>
    </div>
  );
}
