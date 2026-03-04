import { SignIn } from "@clerk/nextjs";
import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  weight: ["700"],
});

export default function SignInPage() {
  return (
    <div className="flex min-h-screen">
      {/* ── Left: OpenSchools branding — white ──────────────── */}
      <div className="hidden lg:flex flex-1 flex-col items-center justify-center relative overflow-hidden bg-white">
        <div className="relative z-10 text-center px-10">
          {/* Logo */}
          <img
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            alt="OpenSchools"
            className="w-28 h-28 mx-auto mb-6 object-contain"
          />

          <h1
            className={`${inter.className} text-4xl font-bold text-gray-900 mb-4`}
            style={{ letterSpacing: "0.02em" }}
          >
            OpenSchools
          </h1>

          <p className="text-gray-500 text-base leading-relaxed max-w-sm mx-auto">
            Infinite practice questions for CBSE, ICSE, IB, IGCSE, State Boards, NEET, JEE, CAT, IELTS, CA, ACCA, BTech, BCom, MTech, MCom, BBA semester exams, and more.
          </p>

          <div className="mt-10 flex flex-col gap-3 text-gray-400 text-sm">
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-500">✦</span>
              <span>Unlimited practice questions</span>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-500">✦</span>
              <span>Video explanations in 4 languages</span>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-500">✦</span>
              <span>Community comments &amp; discussions</span>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-500">✦</span>
              <span>Teach, upload, garner audience and earn</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right: Clerk Sign-In widget — blue glossy ───────── */}
      <div
        className="flex flex-1 min-h-screen items-center justify-center p-4 sm:p-8 relative overflow-hidden"
        style={{
          background: "linear-gradient(160deg, #3b82f6 0%, #2563eb 60%, #1d4ed8 100%)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
        }}
      >
        {/* Gloss overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 55%)",
          }}
        />
        <div className="relative z-10 w-full max-w-sm">
          <SignIn
            appearance={{
              variables: {
                colorPrimary: "#2563eb",
              },
              elements: {
                rootBox: "w-full",
                card: "rounded-2xl shadow-[0_32px_80px_rgba(0,0,0,0.35)]",
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}
