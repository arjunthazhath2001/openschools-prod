"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Lock } from "lucide-react";
import Link from "next/link";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function AuthGateModal({ open, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="glass rounded-3xl p-8 max-w-sm w-full border border-[var(--card-border)] text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Icon */}
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
              style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.2)" }}
            >
              <Lock size={26} className="text-blue-400" />
            </div>

            {/* Copy */}
            <h2 className="text-lg font-semibold text-[var(--foreground)] mb-2">
              Sign in to continue
            </h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed mb-7">
              You&apos;ve explored 5 free questions. Sign in to practice unlimited questions, like, comment, and more.
            </p>

            {/* Actions */}
            <div className="space-y-2.5">
              <Link
                href="/sign-in"
                className="block w-full py-3 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold transition-smooth"
              >
                Sign in to practice more
              </Link>
              <button
                onClick={onClose}
                className="w-full py-3 rounded-2xl glass border border-[var(--card-border)] text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth cursor-pointer"
              >
                Maybe later
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
