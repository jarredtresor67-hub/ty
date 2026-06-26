import React from "react";
import { motion } from "framer-motion";

/**
 * JanaWave — abstract AI assistant visualizer (violet + gold premium).
 */
export default function JanaWave({ size = 160, active = false, tone = "light" }) {
  const isDark = tone === "dark";
  const dot = "#D4AF37";        // gold
  const accent = "#7C3AED";     // violet
  const ring = isDark ? "rgba(212,175,55,0.18)" : "rgba(124,58,237,0.14)";
  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
      aria-hidden="true"
      data-testid="jana-wave"
    >
      {active && [0, 0.5, 1].map((d, i) => (
        <span
          key={i}
          className="absolute inset-0 rounded-full animate-pulse-ring"
          style={{ background: ring, animationDelay: `${d}s` }}
        />
      ))}
      <div
        className="absolute inset-0 rounded-full flex items-center justify-center overflow-hidden"
        style={{
          background: isDark
            ? "radial-gradient(circle at 30% 30%, #1F1235 0%, #0B0612 70%)"
            : "radial-gradient(circle at 30% 30%, #FFFFFF 0%, #F5F3FF 100%)",
          boxShadow: isDark
            ? "0 0 0 1px rgba(212,175,55,0.25), 0 30px 60px -20px rgba(124,58,237,0.4), inset 0 0 60px rgba(124,58,237,0.15)"
            : "0 0 0 1px #EDE9FE, 0 30px 60px -25px rgba(124,58,237,0.35), inset 0 0 40px rgba(212,175,55,0.08)",
        }}
      >
        {/* rotating gold ring */}
        <div
          className="absolute rounded-full pointer-events-none animate-spin-slow"
          style={{
            width: size * 0.85,
            height: size * 0.85,
            background: `conic-gradient(from 0deg, transparent 0deg, ${dot}40 90deg, transparent 180deg, ${accent}40 270deg, transparent 360deg)`,
            opacity: active ? 0.6 : 0.3,
          }}
        />
        <div className="flex items-end gap-1.5 relative z-10" style={{ height: size * 0.4 }}>
          {[0.55, 0.85, 1, 0.7, 0.4, 0.8, 1, 0.6, 0.5].map((h, i) => (
            <motion.span
              key={i}
              className="rounded-full"
              style={{
                width: size * 0.035,
                height: `${h * 100}%`,
                background: i % 2 === 0 ? dot : accent,
                boxShadow: `0 0 8px ${i % 2 === 0 ? dot : accent}`,
              }}
              animate={active ? {
                scaleY: [h, h * 0.4 + Math.random() * 0.8, h],
              } : { scaleY: h }}
              transition={{ duration: 0.6 + i * 0.05, repeat: active ? Infinity : 0, ease: "easeInOut" }}
            />
          ))}
        </div>
      </div>
      <span
        className="absolute top-2 right-2 inline-block w-2 h-2 rounded-full"
        style={{ background: active ? "#FBBF24" : "#A8A29E", boxShadow: active ? "0 0 0 4px rgba(251,191,36,0.25)" : "none" }}
      />
    </div>
  );
}
