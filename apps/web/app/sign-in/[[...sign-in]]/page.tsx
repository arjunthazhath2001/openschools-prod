import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen">
      {/* ── Left: Professor Dog ─────────────────────────────── */}
      <div
        className="hidden lg:flex flex-1 flex-col items-center justify-center relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #3730a3 50%, #1d4ed8 100%)" }}
      >
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "radial-gradient(circle at 20% 80%, #60a5fa 0%, transparent 50%), radial-gradient(circle at 80% 20%, #a78bfa 0%, transparent 50%)" }}
        />

        <div className="relative z-10 text-center px-10">
          {/* Professor Dog image — replace src with your actual image */}
          <div className="w-56 h-56 mx-auto mb-8 rounded-3xl overflow-hidden shadow-2xl"
            style={{ border: "3px solid rgba(255,255,255,0.2)" }}
          >
            {/* Replace this img with your Professor Dog image */}
            <div className="w-full h-full flex items-center justify-center text-9xl"
              style={{ background: "rgba(255,255,255,0.08)" }}
            >
              🐶
            </div>
          </div>

          <h1 className="text-4xl font-bold text-white mb-3" style={{ fontFamily: "Georgia, serif" }}>
            Professor Dog
          </h1>
          <p className="text-blue-200 text-lg leading-relaxed max-w-xs mx-auto">
            Your trusted study companion — ready to help you ace every exam.
          </p>

          <div className="mt-10 flex flex-col gap-3 text-blue-100 text-sm">
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-300">✦</span>
              <span>Unlimited practice questions</span>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-300">✦</span>
              <span>Video explanations in 4 languages</span>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <span className="text-blue-300">✦</span>
              <span>Community comments & discussions</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right: Clerk Sign-In widget ─────────────────────── */}
      <div className="flex flex-1 items-center justify-center p-8 bg-white">
        <SignIn
          appearance={{
            elements: {
              rootBox: "w-full max-w-sm",
              card: "shadow-none border-0 p-0",
            },
          }}
        />
      </div>
    </div>
  );
}
