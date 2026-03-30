import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "OpenSchools — Practice Questions for Every Exam";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "linear-gradient(135deg, #0a0a0f 0%, #0d1117 50%, #0a0f1a 100%)",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "80px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Accent line */}
        <div
          style={{
            width: 64,
            height: 4,
            background: "linear-gradient(90deg, #3b82f6, #6366f1)",
            borderRadius: 2,
            marginBottom: 32,
          }}
        />

        {/* Brand name */}
        <div
          style={{
            fontSize: 56,
            fontWeight: 800,
            color: "#ffffff",
            lineHeight: 1.1,
            marginBottom: 20,
            letterSpacing: "-1px",
          }}
        >
          OpenSchools
        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: 28,
            color: "#94a3b8",
            fontWeight: 400,
            lineHeight: 1.4,
            maxWidth: 700,
            marginBottom: 48,
          }}
        >
          Practice questions for CBSE, ICSE, JEE, NEET, UPSC, CAT &amp; more.
        </div>

        {/* Pills */}
        <div style={{ display: "flex", gap: 12 }}>
          {["JEE", "NEET", "UPSC", "CAT", "CBSE", "ICSE"].map((label) => (
            <div
              key={label}
              style={{
                background: "rgba(59,130,246,0.15)",
                border: "1px solid rgba(59,130,246,0.3)",
                borderRadius: 999,
                padding: "8px 20px",
                fontSize: 18,
                color: "#60a5fa",
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Domain */}
        <div
          style={{
            position: "absolute",
            bottom: 48,
            right: 80,
            fontSize: 20,
            color: "#475569",
            fontWeight: 500,
          }}
        >
          openschools.space
        </div>
      </div>
    ),
    { ...size }
  );
}
